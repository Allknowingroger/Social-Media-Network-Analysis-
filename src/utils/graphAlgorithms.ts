import { NetworkNode, NetworkEdge, GraphMetrics } from "../types";

/**
 * Calculates shortest paths from a source node to all other nodes using Breadth-First Search
 * Returns a map of nodeID -> distance, and a map of nodeID -> parent list for shortest paths
 */
function bfsShortestPaths(
  nodes: NetworkNode[],
  edges: NetworkEdge[],
  sourceId: string
): { distances: Record<string, number>; pathsCount: Record<string, number>; predecessors: Record<string, string[]> } {
  const distances: Record<string, number> = {};
  const pathsCount: Record<string, number> = {};
  const predecessors: Record<string, string[]> = {};
  
  // Create adjacency list
  const adj: Record<string, string[]> = {};
  nodes.forEach(n => {
    adj[n.id] = [];
    distances[n.id] = -1;
    pathsCount[n.id] = 0;
    predecessors[n.id] = [];
  });
  
  edges.forEach(e => {
    // Treat connections as undirected for standard general flow distance metrics
    adj[e.source]?.push(e.target);
    adj[e.target]?.push(e.source);
  });
  
  const queue: string[] = [sourceId];
  distances[sourceId] = 0;
  pathsCount[sourceId] = 1;
  
  while (queue.length > 0) {
    const u = queue.shift()!;
    
    adj[u].forEach(v => {
      // Path discovery
      if (distances[v] === -1) {
        distances[v] = distances[u] + 1;
        pathsCount[v] = pathsCount[u];
        predecessors[v].push(u);
        queue.push(v);
      } else if (distances[v] === distances[u] + 1) {
        pathsCount[v] += pathsCount[u];
        predecessors[v].push(u);
      }
    });
  }
  
  return { distances, pathsCount, predecessors };
}

/**
 * Calculates Degree, Closeness, and Betweenness centralities, and assigns cluster IDs
 */
export function calculateNetworkMetrics(
  nodes: NetworkNode[],
  edges: NetworkEdge[]
): Record<string, GraphMetrics> {
  const metrics: Record<string, GraphMetrics> = {};
  const N = nodes.length;
  
  // Pre-populate
  nodes.forEach(n => {
    metrics[n.id] = {
      degreeCentrality: 0,
      closenessCentrality: 0,
      betweennessCentrality: 0,
      clusterId: 0,
      riskScore: 0
    };
  });
  
  if (N <= 1) return metrics;
  
  // 1. DEGREE CENTRALITY
  // degree = count of adjacent edges / (N - 1)
  const degrees: Record<string, number> = {};
  nodes.forEach(n => { degrees[n.id] = 0; });
  edges.forEach(e => {
    if (degrees[e.source] !== undefined) degrees[e.source]++;
    if (degrees[e.target] !== undefined) degrees[e.target]++;
  });
  
  nodes.forEach(n => {
    metrics[n.id].degreeCentrality = degrees[n.id] / (N - 1);
  });
  
  // 2. CLOSENESS CENTRALITY
  // closeness = (N - 1) / (sum of shortest path distances to all other nodes)
  nodes.forEach(n => {
    const { distances } = bfsShortestPaths(nodes, edges, n.id);
    let reachableCount = 0;
    let sumDistances = 0;
    
    Object.keys(distances).forEach(targetId => {
      const d = distances[targetId];
      if (d > 0) { // skip self (d = 0) and unreachable (d = -1)
        reachableCount++;
        sumDistances += d;
      }
    });
    
    if (sumDistances > 0) {
      // Standard formula: reachableCount / sumDistances multiplied by fraction of total reachable nodes
      // to penalize isolated nodes
      metrics[n.id].closenessCentrality = (reachableCount / sumDistances) * (reachableCount / (N - 1));
    } else {
      metrics[n.id].closenessCentrality = 0;
    }
  });
  
  // 3. BETWEENNESS CENTRALITY - Brandes' Fast Algorithm for Unweighted Graphs
  const betweenness: Record<string, number> = {};
  nodes.forEach(n => { betweenness[n.id] = 0; });
  
  nodes.forEach(s => {
    const stack: string[] = [];
    const predecessors: Record<string, string[]> = {};
    const pathsCount: Record<string, number> = {};
    const distances: Record<string, number> = {};
    
    // Adj list
    const adj: Record<string, string[]> = {};
    nodes.forEach(n => {
      adj[n.id] = [];
      distances[n.id] = -1;
      pathsCount[n.id] = 0;
      predecessors[n.id] = [];
    });
    
    edges.forEach(e => {
      adj[e.source]?.push(e.target);
      adj[e.target]?.push(e.source);
    });
    
    // BFS from s
    const queue: string[] = [s.id];
    distances[s.id] = 0;
    pathsCount[s.id] = 1;
    
    while (queue.length > 0) {
      const u = queue.shift()!;
      stack.push(u);
      
      adj[u].forEach(v => {
        if (distances[v] === -1) {
          distances[v] = distances[u] + 1;
          queue.push(v);
        }
        if (distances[v] === distances[u] + 1) {
          pathsCount[v] += pathsCount[u];
          predecessors[v].push(u);
        }
      });
    }
    
    // Accumulation
    const delta: Record<string, number> = {};
    nodes.forEach(n => { delta[n.id] = 0; });
    
    while (stack.length > 0) {
      const w = stack.pop()!;
      predecessors[w].forEach(v => {
        delta[v] += (pathsCount[v] / pathsCount[w]) * (1 + delta[w]);
      });
      if (w !== s.id) {
        betweenness[w] += delta[w];
      }
    }
  });
  
  // Normalize betweenness centrality by dividing by (N-1)*(N-2) for undirected graph
  const normalizationFactor = (N > 2) ? (N - 1) * (N - 2) : 1;
  nodes.forEach(n => {
    // divide by 2 because undirected paths are counted twice in Brandes algorithm (s->t and t->s)
    metrics[n.id].betweennessCentrality = betweenness[n.id] / (normalizationFactor * 2);
  });
  
  // 4. COMMUNITY DETECTION (Label Propagation Algorithm)
  // Simple Label Propagation algorithm: Assign unique label, iterate and nodes match majority neighbor labels
  const labels: Record<string, number> = {};
  nodes.forEach((n, idx) => {
    labels[n.id] = idx;
  });
  
  const adj: Record<string, string[]> = {};
  nodes.forEach(n => { adj[n.id] = []; });
  edges.forEach(e => {
    adj[e.source]?.push(e.target);
    adj[e.target]?.push(e.source);
  });
  
  // Run label propagation for 5 iterations
  for (let iter = 0; iter < 5; iter++) {
    // Shuffle nodes list to ensure stochastic convergence (pseudo-shuffled)
    const shuffledNodes = [...nodes].sort(() => (iter % 2 === 0 ? 1 : -1));
    
    shuffledNodes.forEach(n => {
      const neighbors = adj[n.id];
      if (neighbors.length === 0) return;
      
      // Count frequency of labels
      const counts: Record<number, number> = {};
      neighbors.forEach(nbr => {
        const lbl = labels[nbr];
        counts[lbl] = (counts[lbl] || 0) + 1;
      });
      
      // Select label with max weight
      let maxLabel = labels[n.id];
      let maxCount = 0;
      Object.keys(counts).forEach(lblStr => {
        const lbl = parseInt(lblStr, 10);
        if (counts[lbl] > maxCount) {
          maxCount = counts[lbl];
          maxLabel = lbl;
        }
      });
      
      labels[n.id] = maxLabel;
    });
  }
  
  // Normalize cluster ID to sequential integers [0, 1, 2...]
  const uniqueLabels = Array.from(new Set(Object.values(labels)));
  nodes.forEach(n => {
    metrics[n.id].clusterId = uniqueLabels.indexOf(labels[n.id]);
  });
  
  // 5. CALCULATE RISK SCORE
  // Risk score is compiled from node coordinationScore, degreeCentrality (amplification power)
  // and type of node
  nodes.forEach(n => {
    const typeModifier = n.type === "bot" ? 90 : n.type === "compromised" ? 60 : n.type === "organization" ? 15 : 10;
    const baseC = metrics[n.id].degreeCentrality * 40 + metrics[n.id].betweennessCentrality * 60;
    const risk = Math.min(100, Math.max(0, Math.round(n.coordinationScore * 0.4 + typeModifier * 0.4 + baseC)));
    metrics[n.id].riskScore = risk;
  });
  
  return metrics;
}
