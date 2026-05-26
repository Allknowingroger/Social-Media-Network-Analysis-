import React, { useRef, useEffect, useState, useMemo } from "react";
import { NetworkNode, NetworkEdge, GraphMetrics } from "../types";
import { 
  Bot, 
  User, 
  Building2, 
  UserX, 
  Play, 
  Pause, 
  RotateCcw, 
  Sliders, 
  MousePointerClick,
  Info,
  Flame,
  Zap,
  RefreshCw,
  Filter
} from "lucide-react";

interface NetworkGraphProps {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
  onNodeSelect: (node: NetworkNode | null) => void;
  selectedNode: NetworkNode | null;
  metrics: Record<string, GraphMetrics>;
  onUpdateCoordinates: (nodes: NetworkNode[]) => void;
}

export default function NetworkGraph({
  nodes,
  edges,
  onNodeSelect,
  selectedNode,
  metrics,
  onUpdateCoordinates,
}: NetworkGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 450 });
  const [isSimulating, setIsSimulating] = useState(true);
  
  // Physics parameters state
  const [repulsion, setRepulsion] = useState(120); // Coulomb factor
  const [linkDistance, setLinkDistance] = useState(80); // Rest length of springs
  const [gravity, setGravity] = useState(0.05); // Gravity pull to center
  const [damping, setDamping] = useState(0.85); // Velocity damping (friction)

  // Dragging state
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // SVG Pan & Zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1.0);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Hovered Edge states for highlights and relationship tooltips
  const [hoveredEdge, setHoveredEdge] = useState<NetworkEdge | null>(null);
  const [hoveredEdgeCoords, setHoveredEdgeCoords] = useState<{ x: number; y: number } | null>(null);

  // Graph visual filters state
  const [activeControlTab, setActiveControlTab] = useState<"physics" | "filters">("physics");
  const [filterTypes, setFilterTypes] = useState<Record<string, boolean>>({
    bot: true,
    compromised: true,
    organization: true,
    user: true,
  });
  const [filterMinCoord, setFilterMinCoord] = useState(0);
  const [filterMinFollowers, setFilterMinFollowers] = useState(0);

  // Narrative Propagation Simulation engine state
  const [simulationActive, setSimulationActive] = useState(false);
  const [simIsPlaying, setSimIsPlaying] = useState(false);
  const [infectedNodes, setInfectedNodes] = useState<Set<string>>(new Set());
  const [simSeedNode, setSimSeedNode] = useState<string | null>(null);
  const [simStep, setSimStep] = useState(0);
  const [simCoverage, setSimCoverage] = useState(0);
  const [simLog, setSimLog] = useState<string[]>([]);

  // Simulation handlers
  const handleStartSim = (seedId: string) => {
    setSimulationActive(true);
    setSimSeedNode(seedId);
    setInfectedNodes(new Set([seedId]));
    setSimStep(0);
    setSimCoverage(Math.round((1 / nodes.length) * 100));
    setSimLog([`[Tick 0] Cognitive campaign seeded @${nodes.find(n => n.id === seedId)?.label || seedId}`]);
  };

  const handleStepSim = () => {
    if (!simSeedNode) return;
    
    const nextInfected = new Set(infectedNodes);
    let newlyInfectedCount = 0;
    const tempLog: string[] = [];
    
    // Find all uninfected nodes adjacent to an infected node
    nodes.forEach(node => {
      if (nextInfected.has(node.id) || node.isQuarantined) return; // skip quarantined profiles from spreading
      
      const isNeighborInfected = Array.from(nextInfected).some(infId => {
        return edges.some(e => 
          (e.source === infId && e.target === node.id) || 
          (e.target === infId && e.source === node.id)
        );
      });
      
      if (isNeighborInfected) {
        nextInfected.add(node.id);
        newlyInfectedCount++;
        tempLog.push(`@${node.label} compromised/exposed`);
      }
    });
    
    if (newlyInfectedCount === 0) {
      setSimLog(prev => [...prev, `[Tick ${simStep + 1}] System stabilized (No new exposures)`]);
      setSimIsPlaying(false);
    } else {
      const coverage = Math.round((nextInfected.size / nodes.length) * 100);
      setSimStep(s => s + 1);
      setInfectedNodes(nextInfected);
      setSimCoverage(coverage);
      setSimLog(prev => [
        ...prev, 
        `[Tick ${simStep + 1}] Exposed +${newlyInfectedCount} nodes. (${coverage}% total graph coverage)`,
        ...tempLog.map(line => `  → ${line}`)
      ]);
      if (coverage >= 100) {
        setSimIsPlaying(false);
      }
    }
  };

  const handleResetSim = () => {
    setSimulationActive(false);
    setSimIsPlaying(false);
    setInfectedNodes(new Set());
    setSimSeedNode(null);
    setSimStep(0);
    setSimCoverage(0);
    setSimLog([]);
  };

  // Autoplay propagation interval
  useEffect(() => {
    if (!simIsPlaying || !simulationActive) return;
    const interval = setInterval(() => {
      handleStepSim();
    }, 1200);
    return () => clearInterval(interval);
  }, [simIsPlaying, simulationActive, infectedNodes, simSeedNode]);

  // Handle container resizing
  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setDimensions({
          width: entry.contentRect.width || 600,
          height: entry.contentRect.height || 450,
        });
      }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Initialize nodes coordinates near center if not already set
  useEffect(() => {
    const initialized = nodes.map((node) => {
      const copy = { ...node };
      if (copy.x === undefined || copy.y === undefined) {
        copy.x = dimensions.width / 2 + (Math.random() - 0.5) * 150;
        copy.y = dimensions.height / 2 + (Math.random() - 0.5) * 150;
        copy.vx = 0;
        copy.vy = 0;
      }
      return copy;
    });
    
    const hasChanges = nodes.some(n => n.x === undefined || n.y === undefined);
    if (hasChanges) {
      onUpdateCoordinates(initialized);
    }
  }, [nodes.length]);

  // Main force-directed physics engine loop
  useEffect(() => {
    if (!isSimulating) return;

    let animFrame: number;
    const step = () => {
      const nodesCopy = nodes.map(n => ({
        ...n,
        x: n.x ?? (dimensions.width / 2 + (Math.random() - 0.5) * 50),
        y: n.y ?? (dimensions.height / 2 + (Math.random() - 0.5) * 50),
        vx: n.vx ?? 0,
        vy: n.vy ?? 0,
      }));

      const N = nodesCopy.length;
      if (N === 0) return;

      // 1. Repulsion (Coulomb's Law)
      // Every node repels every other node
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const u = nodesCopy[i];
          const v = nodesCopy[j];
          
          const dx = u.x - v.x;
          const dy = u.y - v.y;
          const r2 = dx * dx + dy * dy + 0.1; // avoid divide by zero
          const r = Math.sqrt(r2);
          
          if (r < 400) { // cut-off to speed up
            // Force strength = repulsion / r^2
            const force = (repulsion * 15) / r2;
            const fx = (dx / r) * force;
            const fy = (dy / r) * force;
            
            u.vx += fx;
            u.vy += fy;
            v.vx -= fx;
            v.vy -= fy;
          }
        }
      }

      // 2. Attraction Force (Hooke's Law for connections)
      edges.forEach((edge) => {
        const sourceNode = nodesCopy.find(n => n.id === edge.source);
        const targetNode = nodesCopy.find(n => n.id === edge.target);

        if (sourceNode && targetNode) {
          const dx = targetNode.x - sourceNode.x;
          const dy = targetNode.y - sourceNode.y;
          const r = Math.sqrt(dx * dx + dy * dy) || 0.1;
          
          // Stress force = (r - restLength) * stiffness
          // weight of edges increases stiffness
          const stiffness = 0.05 * (edge.weight || 1);
          const force = (r - linkDistance) * stiffness;
          const fx = (dx / r) * force;
          const fy = (dy / r) * force;

          sourceNode.vx += fx;
          sourceNode.vy += fy;
          targetNode.vx -= fx;
          targetNode.vy -= fy;
        }
      });

      // 3. Centering force / Gravity
      const cx = dimensions.width / 2;
      const cy = dimensions.height / 2;
      nodesCopy.forEach((node) => {
        if (node.id === draggedNodeId) return; // ignore physics for active dragged node

        const dx = cx - node.x;
        const dy = cy - node.y;
        
        node.vx += dx * gravity;
        node.vy += dy * gravity;
      });

      // 4. Update coordinates with friction
      const updated = nodesCopy.map((node) => {
        if (node.id === draggedNodeId) {
          // keep velocity zero if dragged
          return {
            ...node,
            vx: 0,
            vy: 0
          };
        }
        
        const nextVx = (node.vx ?? 0) * damping;
        const nextVy = (node.vy ?? 0) * damping;
        
        // Cap speed
        const speed = Math.sqrt(nextVx * nextVx + nextVy * nextVy);
        const maxSpeed = 12;
        const scale = speed > maxSpeed ? maxSpeed / speed : 1.0;

        return {
          ...node,
          vx: nextVx * scale,
          vy: nextVy * scale,
          x: node.x + nextVx * scale,
          y: node.y + nextVy * scale,
        };
      });

      // Check for structural update bounds
      const changed = updated.some(
        (n, idx) => 
          Math.abs(n.x - (nodes[idx]?.x ?? 0)) > 0.05 || 
          Math.abs(n.y - (nodes[idx]?.y ?? 0)) > 0.05
      );

      if (changed) {
        onUpdateCoordinates(updated);
      }
      
      animFrame = requestAnimationFrame(step);
    };

    animFrame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animFrame);
  }, [nodes, edges, isSimulating, repulsion, linkDistance, gravity, damping, draggedNodeId, dimensions]);

  // Handle pointer down on a node to drag
  const handleNodePointerDown = (e: React.PointerEvent, nodeId: string) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture(e.pointerId);
    setDraggedNodeId(nodeId);
    
    const node = nodes.find(n => n.id === nodeId);
    if (node) {
      onNodeSelect(node);
    }
  };

  // Drag movement
  const handlePointerMove = (e: React.PointerEvent) => {
    if (draggedNodeId) {
      const containerRect = containerRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      // Translate client coordinate back through SVG zoom & pan
      const rawX = e.clientX - containerRect.left;
      const rawY = e.clientY - containerRect.top;
      
      const svgX = (rawX - pan.x) / zoom;
      const svgY = (rawY - pan.y) / zoom;

      const updated = nodes.map(n => {
        if (n.id === draggedNodeId) {
          return {
            ...n,
            x: svgX,
            y: svgY,
            vx: 0,
            vy: 0
          };
        }
        return n;
      });
      onUpdateCoordinates(updated);
    } else if (isPanning) {
      const dx = e.clientX - panStart.x;
      const dy = e.clientY - panStart.y;
      setPan({
        x: pan.x + dx,
        y: pan.y + dy
      });
      setPanStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (draggedNodeId) {
      setDraggedNodeId(null);
    }
    if (isPanning) {
      setIsPanning(false);
    }
  };

  // Filter nodes & edges for rendering
  const filteredNodes = useMemo(() => {
    return nodes.filter(node => {
      if (!filterTypes[node.type]) return false;
      if (node.coordinationScore < filterMinCoord) return false;
      if (node.followers < filterMinFollowers) return false;
      return true;
    });
  }, [nodes, filterTypes, filterMinCoord, filterMinFollowers]);

  const filteredNodeIds = useMemo(() => new Set(filteredNodes.map(n => n.id)), [filteredNodes]);

  const filteredEdges = useMemo(() => {
    return edges.filter(edge => filteredNodeIds.has(edge.source) && filteredNodeIds.has(edge.target));
  }, [edges, filteredNodeIds]);

  // Map representation of adjacent nodes for highlights
  const adjacencyMap = useMemo(() => {
    const map: Record<string, Set<string>> = {};
    filteredNodes.forEach(n => { map[n.id] = new Set<string>(); });
    filteredEdges.forEach(e => {
      if (map[e.source]) map[e.source].add(e.target);
      if (map[e.target]) map[e.target].add(e.source);
    });
    return map;
  }, [filteredNodes, filteredEdges]);

  // Is node highlighted
  const isNodeDimmed = (nodeId: string) => {
    if (hoveredEdge) {
      return nodeId !== hoveredEdge.source && nodeId !== hoveredEdge.target;
    }
    if (!selectedNode && !hoveredNodeId) return false;
    
    const activeId = hoveredNodeId || selectedNode?.id;
    if (!activeId) return false;
    if (activeId === nodeId) return false;
    
    // Check if connected
    return !adjacencyMap[activeId]?.has(nodeId);
  };

  // Is edge highlighted
  const isEdgeDimmed = (edge: NetworkEdge) => {
    if (hoveredEdge) {
      return edge.id !== hoveredEdge.id;
    }
    if (!selectedNode && !hoveredNodeId) return false;
    const activeId = hoveredNodeId || selectedNode?.id;
    if (!activeId) return false;
    return edge.source !== activeId && edge.target !== activeId;
  };

  // Reset positioning & zoom parameters
  const handleResetLayout = () => {
    const freshNodes = nodes.map((node, i) => ({
      ...node,
      x: dimensions.width / 2 + Math.sin(i) * 120,
      y: dimensions.height / 2 + Math.cos(i) * 120,
      vx: 0,
      vy: 0
    }));
    onUpdateCoordinates(freshNodes);
    setPan({ x: 0, y: 0 });
    setZoom(1.0);
  };

  // Node Color styles based on type
  const getNodeColor = (type: string, theme: "border" | "fill" | "text" | "glow") => {
    switch (type) {
      case "bot":
        if (theme === "fill") return "fill-rose-500 bg-rose-500";
        if (theme === "border") return "stroke-rose-600 border-rose-600";
        if (theme === "text") return "text-rose-400";
        return "shadow-rose-500/30";
      case "compromised":
        if (theme === "fill") return "fill-amber-500 bg-amber-500";
        if (theme === "border") return "stroke-amber-600 border-amber-600";
        if (theme === "text") return "text-amber-400";
        return "shadow-amber-500/30";
      case "organization":
        if (theme === "fill") return "fill-sky-500 bg-sky-500";
        if (theme === "border") return "stroke-sky-600 border-sky-600";
        if (theme === "text") return "text-sky-400";
        return "shadow-sky-500/30";
      case "user":
      default:
        if (theme === "fill") return "fill-emerald-500 bg-emerald-500";
        if (theme === "border") return "stroke-emerald-600 border-emerald-600";
        if (theme === "text") return "text-emerald-400";
        return "shadow-emerald-500/30";
    }
  };

  // Render node icon in-place
  const renderNodeIcon = (type: string, size = 16) => {
    switch (type) {
      case "bot":
        return <Bot size={size} className="text-white" />;
      case "compromised":
        return <UserX size={size} className="text-white" />;
      case "organization":
        return <Building2 size={size} className="text-white" />;
      case "user":
      default:
        return <User size={size} className="text-white" />;
    }
  };

  // Start back on double click SVG to start panning
  const handleSvgMouseDown = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsPanning(true);
      setPanStart({ x: e.clientX, y: e.clientY });
    }
  };

  const communityColors = [
    "stroke-sky-400 text-sky-400 bg-sky-950/40",
    "stroke-emerald-400 text-emerald-400 bg-emerald-950/40",
    "stroke-fuchsia-400 text-fuchsia-400 bg-fuchsia-950/40",
    "stroke-amber-400 text-amber-400 bg-amber-950/40",
    "stroke-pink-400 text-pink-400 bg-pink-950/40",
    "stroke-indigo-400 text-indigo-400 bg-indigo-950/40"
  ];

  const hoveredSourceNode = hoveredEdge ? nodes.find(n => n.id === hoveredEdge.source) : null;
  const hoveredTargetNode = hoveredEdge ? nodes.find(n => n.id === hoveredEdge.target) : null;

  return (
    <div className="relative border border-slate-800 rounded-xl bg-slate-950 overflow-hidden flex flex-col h-full" id="network-simulator-card">
      {/* Simulation Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <h3 className="font-display font-medium text-sm text-slate-200">Interactive Social Graph Model</h3>
        </div>

        <div className="flex items-center gap-2">
          {/* Pause / Resume Forces */}
          <button
            onClick={() => setIsSimulating(!isSimulating)}
            className={`p-1.5 rounded-lg border transition-all duration-200 ${
              isSimulating 
                ? "bg-amber-950/40 text-amber-400 border-amber-800/60 hover:bg-amber-950/75" 
                : "bg-emerald-950/40 text-emerald-400 border-emerald-800/60 hover:bg-emerald-950/75"
            }`}
            title={isSimulating ? "Pause Forces Simulation" : "Resume Forces Simulation"}
            id="simulation-toggle-btn"
          >
            {isSimulating ? <Pause size={14} /> : <Play size={14} />}
          </button>

          {/* Reset positions */}
          <button
            onClick={handleResetLayout}
            className="p-1.5 rounded-lg border bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700 hover:text-white transition-all duration-200"
            title="Reset Network Coordinates"
            id="reset-layout-btn"
          >
            <RotateCcw size={14} />
          </button>

          {/* Zoom In / Out Simple */}
          <button
            onClick={() => setZoom(z => Math.max(0.4, z - 0.1))}
            className="px-2 py-0.5 text-xs rounded border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
            title="Zoom Out"
          >
            -
          </button>
          <span className="text-[10px] font-mono text-slate-500 w-8 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(z => Math.min(2.5, z + 0.1))}
            className="px-2 py-0.5 text-xs rounded border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800"
            title="Zoom In"
          >
            +
          </button>
        </div>
      </div>

      {/* Main Physics Sandbox Drawing Area */}
      <div 
        ref={containerRef}
        className={`flex-1 relative cursor-grab select-none overflow-hidden ${isPanning ? "cursor-grabbing" : ""}`}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onMouseDown={handleSvgMouseDown}
        id="graph-simulation-canvas-container"
      >
        {nodes.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <Info className="text-slate-600 mb-2 animate-bounce" size={28} />
            <p className="text-sm">No agent nodes in current campaign simulation.</p>
            <p className="text-xs text-slate-600 mt-1">Use the right side-panel to inject artificial bot profiles or load structured OSINT case files.</p>
          </div>
        ) : filteredNodes.length === 0 ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 p-6 text-center">
            <Sliders className="text-slate-600 mb-2 animate-pulse" size={28} />
            <p className="text-sm font-semibold">All Profiles Filtered Out</p>
            <p className="text-xs text-slate-600 mt-1">Adjust your Coordination Score, Followers, or Profile Type filters on the top-left panel.</p>
          </div>
        ) : (
          <svg
            className="absolute inset-0 w-full h-full"
            style={{ touchAction: "none" }}
          >
            {/* SVG Markers for Directed Edges (Mentions / Retweets) */}
            <defs>
              <marker
                id="arrow-standard"
                viewBox="0 0 10 10"
                refX="22"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
              </marker>
              <marker
                id="arrow-active"
                viewBox="0 0 10 10"
                refX="22"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
              </marker>
            </defs>

            {/* Transform Container supporting Pan & Zoom */}
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              
              {/* 1. EDGES / LINK LINES */}
              <g id="graph-edges-group">
                {filteredEdges.map((edge) => {
                  const src = nodes.find(n => n.id === edge.source);
                  const tgt = nodes.find(n => n.id === edge.target);
                  if (!src || !tgt) return null;

                  const isDimmed = isEdgeDimmed(edge);
                  const isTargetSelected = selectedNode?.id === edge.target || hoveredNodeId === edge.target;
                  const isSourceSelected = selectedNode?.id === edge.source || hoveredNodeId === edge.source;
                  const isEdgeHovered = hoveredEdge?.id === edge.id;
                  const isActive = isTargetSelected || isSourceSelected || isEdgeHovered;

                  // Narrative propagation styles
                  const isSourceInfected = simulationActive && infectedNodes.has(edge.source);
                  const isTargetInfected = simulationActive && infectedNodes.has(edge.target);
                  const isEdgeInfected = isSourceInfected && isTargetInfected;
                  const isEdgeSpreading = isSourceInfected !== isTargetInfected;

                  const calculatedStyles = isEdgeHovered
                    ? "stroke-sky-400 stroke-[3.5] animate-pulse"
                    : isEdgeInfected
                      ? "stroke-rose-500 stroke-[2.5] stroke-dasharray-[5,5] animate-pulse"
                      : isEdgeSpreading
                        ? "stroke-amber-500 stroke-[2] stroke-dasharray-[3,3]"
                        : isActive 
                          ? "stroke-sky-400 stroke-[2.5]" 
                          : edge.type === "retweets" 
                            ? "stroke-rose-800/60 stroke-[1.5]" 
                            : edge.type === "mentions"
                              ? "stroke-amber-700/60 stroke-[1.5]"
                              : "stroke-slate-850 stroke-[1.2]";

                  return (
                    <g key={edge.id}>
                      {/* Visible connection line */}
                      <line
                        x1={src.x}
                        y1={src.y}
                        x2={tgt.x}
                        y2={tgt.y}
                        className={`transition-opacity transition-all duration-300 ${calculatedStyles}`}
                        style={{ opacity: isDimmed ? 0.08 : 0.8 }}
                        markerEnd={isActive || isEdgeInfected ? "url(#arrow-active)" : "url(#arrow-standard)"}
                      />
                      {/* Interactive broad overlay for easy hover selection */}
                      <line
                        x1={src.x}
                        y1={src.y}
                        x2={tgt.x}
                        y2={tgt.y}
                        stroke="transparent"
                        strokeWidth={10}
                        className="cursor-pointer"
                        onPointerOver={(e) => {
                          setHoveredEdge(edge);
                          const rect = containerRef.current?.getBoundingClientRect();
                          if (rect) {
                            setHoveredEdgeCoords({
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top
                            });
                          }
                        }}
                        onPointerMove={(e) => {
                          const rect = containerRef.current?.getBoundingClientRect();
                          if (rect) {
                            setHoveredEdgeCoords({
                              x: e.clientX - rect.left,
                              y: e.clientY - rect.top
                            });
                          }
                        }}
                        onPointerOut={() => {
                          setHoveredEdge(null);
                          setHoveredEdgeCoords(null);
                        }}
                      />
                    </g>
                  );
                })}
              </g>

              {/* Helper Cluster boundaries for community detection visuals */}
              {/* 2. NODES */}
              <g id="graph-nodes-group">
                {filteredNodes.map((node) => {
                  const nodeX = node.x ?? 0;
                  const nodeY = node.y ?? 0;
                  const isDimmed = isNodeDimmed(node.id);
                  const isTarget = selectedNode?.id === node.id || hoveredNodeId === node.id;
                  const nodeMetrics = metrics[node.id];
                  
                  // Visual size proportional to Degree Centrality / influence or Default
                  const baseRadius = 16;
                  const radiusScale = nodeMetrics ? (nodeMetrics.degreeCentrality * 12) : 0;
                  const radius = baseRadius + radiusScale;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${nodeX}, ${nodeY})`}
                      className="cursor-pointer select-none"
                      onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                      onPointerOver={() => setHoveredNodeId(node.id)}
                      onPointerOut={() => setHoveredNodeId(null)}
                      style={{ 
                        opacity: isDimmed ? 0.25 : 1,
                        transition: "opacity 300ms overflow"
                      }}
                      id={`node-group-${node.id}`}
                    >
                      {/* Infection Glowing Pulsing Halo */}
                      {simulationActive && infectedNodes.has(node.id) && (
                        <circle
                          r={radius + 8}
                          className="fill-none stroke-rose-500 stroke-[3px] animate-pulse"
                        />
                      )}

                      {/* Community Halo / Cluster background ring */}
                      {nodeMetrics && !node.isQuarantined && (
                        <circle
                          r={radius + 6}
                          className={`fill-none stroke-2 stroke-dashed opacity-45 duration-300 ${
                            communityColors[nodeMetrics.clusterId % communityColors.length].split(" ")[0]
                          }`}
                        />
                      )}

                      {/* Selected Node Pulsing Under-glow */}
                      {isTarget && (
                        <circle
                          r={radius + 10}
                          className="fill-sky-500/10 stroke-sky-400/30 stroke-1 animate-ping"
                        />
                      )}

                      {/* Main Node Circle */}
                      <circle
                        r={radius}
                        className={`stroke-2 transition-all duration-300 ${
                          node.isQuarantined 
                            ? "fill-slate-800 stroke-slate-500" 
                            : getNodeColor(node.type, "fill")
                        } ${
                          isTarget 
                            ? "stroke-white stroke-[3px]" 
                            : node.isQuarantined
                              ? "stroke-rose-500/40"
                              : getNodeColor(node.type, "border")
                        }`}
                        id={`node-circle-${node.id}`}
                      />

                      {/* Quarantined diagonal striking slash line */}
                      {node.isQuarantined && (
                        <line
                          x1={-11}
                          y1={-11}
                          x2={11}
                          y2={11}
                          className="stroke-rose-600 stroke-[2.5px] opacity-80"
                        />
                      )}

                      {/* Centered Icon depending on User Type */}
                      <g transform="translate(-8, -8)" className={node.isQuarantined ? "opacity-30" : ""}>
                        {renderNodeIcon(node.type, 16)}
                      </g>

                      {/* Handle Text Label */}
                      <text
                        y={radius + 16}
                        textAnchor="middle"
                        className={`text-[9px] font-medium tracking-tight font-sans drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] fill-slate-300 transition-colors duration-150 ${
                          isTarget ? "fill-sky-400 font-bold text-[10px]" : ""
                        } ${node.isQuarantined ? "fill-slate-500 font-normal" : ""}`}
                      >
                        {node.isQuarantined ? `[OFFLINE] @${node.label}` : `@${node.label}`}
                      </text>

                      {/* Small visual high-risk badge */}
                      {nodeMetrics && nodeMetrics.riskScore > 75 && (
                        <circle
                          cx={radius - 4}
                          cy={-radius + 4}
                          r={5}
                          className="fill-rose-600 stroke-white stroke-[1px]"
                          title="High Coordination Disinformation Risk"
                        />
                      )}
                    </g>
                  );
                })}
              </g>

            </g>
          </svg>
        )}

        {/* Floating Controls Cabinet (Physics Parameters & Target Filters Tabbed Panel) */}
        <div className="absolute top-4 left-4 bg-slate-900/95 backdrop-blur-md p-3 border border-slate-800 rounded-lg text-slate-300 text-xs w-52 shadow-xl select-none flex flex-col gap-2 z-10 pointer-events-auto">
          {/* Tabs header */}
          <div className="flex border-b border-slate-800 pb-1 mb-1 justify-between items-center text-slate-450 text-[10px] font-bold uppercase tracking-wider">
            <button 
              onClick={() => setActiveControlTab("physics")}
              className={`flex items-center gap-1 pb-1 px-1 border-b-2 transition-all ${
                activeControlTab === "physics" ? "border-sky-400 text-slate-100" : "border-transparent hover:text-slate-200"
              }`}
            >
              <Sliders size={11} />
              <span>Physics</span>
            </button>
            <button 
              onClick={() => setActiveControlTab("filters")}
              className={`flex items-center gap-1 pb-1 px-1 border-b-2 transition-all ${
                activeControlTab === "filters" ? "border-sky-400 text-slate-100" : "border-transparent hover:text-slate-200"
              }`}
            >
              <Filter size={11} />
              <span>Filters</span>
            </button>
          </div>

          {activeControlTab === "physics" ? (
            <div className="flex flex-col gap-2">
              {/* Repulsion */}
              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Node Spacing</span>
                  <span>{repulsion} px</span>
                </div>
                <input
                  type="range"
                  min="30"
                  max="300"
                  value={repulsion}
                  onChange={(e) => setRepulsion(Number(e.target.value))}
                  className="w-full accent-sky-400 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Link distance */}
              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Link Stretch</span>
                  <span>{linkDistance} px</span>
                </div>
                <input
                  type="range"
                  min="40"
                  max="200"
                  value={linkDistance}
                  onChange={(e) => setLinkDistance(Number(e.target.value))}
                  className="w-full accent-sky-400 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Gravity strength */}
              <div className="flex flex-col gap-0.5">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Center Pull</span>
                  <span>{gravity.toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="0.25"
                  step="0.01"
                  value={gravity}
                  onChange={(e) => setGravity(Number(e.target.value))}
                  className="w-full accent-sky-400 h-1 bg-slate-800 rounded"
                />
              </div>

              {/* Friction / Damping */}
              <div className="flex flex-col gap-0.5 pb-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Inertia Friction</span>
                  <span>{damping.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="0.98"
                  step="0.02"
                  value={damping}
                  onChange={(e) => setDamping(Number(e.target.value))}
                  className="w-full accent-sky-400 h-1 bg-slate-800 rounded"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {/* Type Category Checkboxes */}
              <div className="flex flex-col gap-1Box">
                <span className="text-[9px] font-bold text-slate-550 uppercase block mb-0.5">Visible Type</span>
                <div className="grid grid-cols-2 gap-1 text-[9px] md:text-[10px]">
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={filterTypes.user}
                      onChange={(e) => setFilterTypes(t => ({ ...t, user: e.target.checked }))}
                      className="accent-emerald-500 rounded"
                    />
                    <span className="text-emerald-400">Users</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={filterTypes.bot}
                      onChange={(e) => setFilterTypes(t => ({ ...t, bot: e.target.checked }))}
                      className="accent-rose-500 rounded"
                    />
                    <span className="text-rose-400">Bots</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={filterTypes.compromised}
                      onChange={(e) => setFilterTypes(t => ({ ...t, compromised: e.target.checked }))}
                      className="accent-amber-500 rounded"
                    />
                    <span className="text-amber-400">Comp</span>
                  </label>
                  <label className="flex items-center gap-1 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={filterTypes.organization}
                      onChange={(e) => setFilterTypes(t => ({ ...t, organization: e.target.checked }))}
                      className="accent-sky-500 rounded"
                    />
                    <span className="text-sky-400">Orgs</span>
                  </label>
                </div>
              </div>

              {/* Min Coordination Slider */}
              <div className="flex flex-col gap-0.5 mt-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Min Co-ord Score</span>
                  <span>{filterMinCoord}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={filterMinCoord}
                  onChange={(e) => setFilterMinCoord(Number(e.target.value))}
                  className="w-full accent-amber-400 h-1 bg-slate-850 rounded"
                />
              </div>

              {/* Min Followers Slider */}
              <div className="flex flex-col gap-0.5 mt-1">
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Min Followers</span>
                  <span>{filterMinFollowers >= 1000 ? `${(filterMinFollowers / 1000).toFixed(0)}k` : filterMinFollowers}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100000"
                  step="5000"
                  value={filterMinFollowers}
                  onChange={(e) => setFilterMinFollowers(Number(e.target.value))}
                  className="w-full accent-emerald-400 h-1 bg-slate-850 rounded"
                />
              </div>
            </div>
          )}

          <div className="text-[9px] text-slate-555 flex items-center gap-1 mt-0.5 pt-1.5 border-t border-slate-800">
            <MousePointerClick size={10} className="text-sky-500/70" />
            <span>Drag nodes or empty-space canvas</span>
          </div>
        </div>

        {/* Epidemic/Narrative Propagation Campaign Simulator Drawer */}
        <div className="absolute top-4 right-4 bg-slate-900/90 backdrop-blur-md p-3 border border-slate-800 rounded-lg text-slate-300 text-xs w-60 shadow-xl select-none flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 font-medium border-b border-slate-800 pb-1.5 mb-1 text-slate-200 justify-between">
            <div className="flex items-center gap-1.5">
              <Flame size={13} className="text-rose-500" />
              <span>Cognitive Spread Test</span>
            </div>
            {simulationActive && (
              <span className="bg-rose-500/20 text-rose-400 text-[9px] font-mono font-bold px-1.5 py-0.2 rounded border border-rose-500/30 animate-pulse">
                Exposing
              </span>
            )}
          </div>

          {!simulationActive ? (
            <div className="flex flex-col gap-1.5 p-1 text-slate-400">
              <p className="text-[10px] leading-relaxed">
                Study disinformation epidemics. Choose any seed account to start an influence cascade test.
              </p>
              
              <div className="flex flex-col gap-1">
                <span className="text-[8px] font-mono uppercase text-slate-500">Seed Node Selection</span>
                <select 
                  className="bg-slate-855 border border-slate-800 text-slate-200 py-1 px-1.5 rounded text-[10px] outline-none"
                  value={selectedNode?.id || ""}
                  onChange={(e) => {
                    const match = nodes.find(n => n.id === e.target.value);
                    if (match) onNodeSelect(match);
                  }}
                >
                  <option value="">-- Click on a node --</option>
                  {nodes.map(n => (
                    <option key={n.id} value={n.id}>@{n.label} ({n.type})</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => selectedNode && handleStartSim(selectedNode.id)}
                disabled={!selectedNode}
                className="mt-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white rounded text-[11px] font-medium py-1.5 px-2 flex items-center justify-center gap-1 transition-colors"
              >
                <Zap size={11} />
                Seed Disinfo Campaign
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              <div className="grid grid-cols-2 gap-1.5 bg-slate-950/50 p-1.5 rounded border border-slate-800 font-mono text-[10px]">
                <div>
                  <span className="text-[8px] text-slate-500 block uppercase">Steps</span>
                  <span className="font-bold text-slate-200">Tick {simStep}</span>
                </div>
                <div>
                  <span className="text-[8px] text-slate-500 block uppercase">Exposure</span>
                  <span className="font-bold text-rose-450">{simCoverage}%</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-rose-500 h-full rounded-full transition-all duration-300"
                  style={{ width: `${simCoverage}%` }}
                />
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setSimIsPlaying(!simIsPlaying)}
                  className={`flex-1 rounded text-[10px] font-medium py-1 flex items-center justify-center gap-1 transition-colors ${
                    simIsPlaying 
                      ? "bg-amber-600 hover:bg-amber-700 text-white font-bold" 
                      : "bg-emerald-600 hover:bg-emerald-700 text-white"
                  }`}
                >
                  {simIsPlaying ? (
                    <>
                      <Pause size={10} />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play size={10} />
                      <span>Autoplay</span>
                    </>
                  )}
                </button>
                <button
                  onClick={handleStepSim}
                  disabled={simIsPlaying}
                  className="bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white rounded text-[10px] p-1 px-2.5 flex items-center justify-center font-medium transition-colors"
                  title="Single step propagation iteration"
                >
                  Step
                </button>
                <button
                  onClick={handleResetSim}
                  className="px-2 bg-slate-800 hover:bg-slate-705 rounded text-[10px] font-medium text-slate-400 hover:text-white flex items-center justify-center"
                  title="Abate/Reset Simulation"
                >
                  <RefreshCw size={10} />
                </button>
              </div>

              {/* Live console logs */}
              <div className="flex flex-col gap-0.5 mt-1 border-t border-slate-800 pt-1.5">
                <span className="text-[8px] font-mono uppercase text-slate-500">Propagation Telemetry</span>
                <div className="bg-slate-950/75 p-1 px-1.5 rounded border border-slate-800 font-mono text-[9px] text-slate-300 h-24 overflow-y-auto flex flex-col gap-0.5 scrollbar-thin">
                  {simLog.map((log, index) => (
                    <div key={index} className="truncate select-text text-left">
                      {log}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Legend Overlay on bottom left */}
        <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur-md px-2.5 py-1.5 border border-slate-800 rounded-lg text-slate-400 text-[10px] flex gap-3 shadow-md">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Organic User</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>Automated Bot</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Compromised</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />
            <span>Org Unit</span>
          </div>
        </div>

        {/* Hovered Edge Information Tooltip */}
        {hoveredEdge && hoveredEdgeCoords && hoveredSourceNode && hoveredTargetNode && (
          <div 
            className="absolute bg-slate-900 border border-slate-800 p-3 rounded-lg shadow-2xl text-slate-200 text-xs flex flex-col gap-1.5 w-52 pointer-events-none transition-all duration-75 z-45 font-sans"
            style={{ 
              left: Math.min(dimensions.width - 220, Math.max(10, hoveredEdgeCoords.x + 15)), 
              top: Math.min(dimensions.height - 120, Math.max(10, hoveredEdgeCoords.y + 15)) 
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-0.5">
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 font-bold">Relationship</span>
              <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono leading-none font-bold ${
                hoveredEdge.type === "retweets" 
                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" 
                  : hoveredEdge.type === "mentions"
                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              }`}>
                {hoveredEdge.type.toUpperCase()}
              </span>
            </div>
            
            <div className="text-[11px] leading-tight text-slate-350 flex flex-col gap-1">
              <div className="flex items-center gap-1.5 font-mono truncate">
                <span className="text-slate-500 text-[10px] w-9">Source:</span>
                <span className="text-white font-bold truncate">@{hoveredSourceNode.label}</span>
              </div>
              <div className="flex items-center gap-1.5 font-mono truncate">
                <span className="text-slate-500 text-[10px] w-9">Target:</span>
                <span className="text-white font-bold truncate">@{hoveredTargetNode.label}</span>
              </div>
            </div>

            <div className="mt-1 pt-1.5 border-t border-slate-800 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Interact Weight:</span>
              <span className="font-mono font-bold text-sky-400 bg-sky-950/40 px-1.5 rounded">{hoveredEdge.weight}</span>
            </div>
            {/* Craft indicator progress bar */}
            <div className="w-full bg-slate-950 h-1.5 rounded overflow-hidden mt-0.5">
              <div 
                className={`h-full opacity-90 ${
                  hoveredEdge.type === "retweets" 
                    ? "bg-rose-500" 
                    : hoveredEdge.type === "mentions"
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                }`}
                style={{ width: `${Math.min(100, (hoveredEdge.weight / 10) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
