import React from "react";
import { NetworkNode, GraphMetrics } from "../types";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  CartesianGrid
} from "recharts";
import { Activity, TrendingUp, Sparkles, PieChart as PieIcon, BarChart3 } from "lucide-react";

interface NetworkStatsProps {
  nodes: NetworkNode[];
  metrics: Record<string, GraphMetrics>;
}

export default function NetworkStats({ nodes, metrics }: NetworkStatsProps) {
  // 1. Prepare Centrality Comparison Data
  const centralityData = React.useMemo(() => {
    return nodes.map((node) => {
      const nodeMetrics = metrics[node.id] || {
        degreeCentrality: 0,
        closenessCentrality: 0,
        betweennessCentrality: 0,
        riskScore: 0,
      };

      return {
        name: `@${node.label}`,
        "Degree Cent.": parseFloat(nodeMetrics.degreeCentrality.toFixed(3)),
        "Closeness Cent.": parseFloat(nodeMetrics.closenessCentrality.toFixed(3)),
        "Betweenness Cent.": parseFloat(nodeMetrics.betweennessCentrality.toFixed(3)),
        "Risk Score": nodeMetrics.riskScore,
        type: node.type,
      };
    }).sort((a, b) => b["Degree Cent."] - a["Degree Cent."]);
  }, [nodes, metrics]);

  // 2. Prepare Community Cluster Data
  const clusterData = React.useMemo(() => {
    const counts: Record<number, number> = {};
    nodes.forEach((node) => {
      const nodeMetrics = metrics[node.id];
      if (nodeMetrics) {
        const cId = nodeMetrics.clusterId;
        counts[cId] = (counts[cId] || 0) + 1;
      }
    });

    return Object.keys(counts).map((clusterIdStr) => {
      const id = parseInt(clusterIdStr, 10);
      return {
        name: `Cluster ${id}`,
        value: counts[id],
        clusterId: id,
      };
    });
  }, [nodes, metrics]);

  // 3. Prepare Risk profile by node type
  const riskTypeData = React.useMemo(() => {
    const types = ["bot", "compromised", "user", "organization"];
    const results = types.map((type) => {
      const typeNodes = nodes.filter((n) => n.type === type);
      if (typeNodes.length === 0) {
        return {
          name: type === "user" ? "Organic" : type === "organization" ? "Org Unit" : type.charAt(0).toUpperCase() + type.slice(1),
          "Avg Risk": 0,
          "Profile Count": 0,
        };
      }
      const sumRisk = typeNodes.reduce((acc, curr) => {
        const m = metrics[curr.id];
        return acc + (m ? m.riskScore : curr.coordinationScore);
      }, 0);

      return {
        name: type === "user" ? "Organic" : type === "organization" ? "Org Unit" : type.charAt(0).toUpperCase() + type.slice(1),
        "Avg Risk": Math.round(sumRisk / typeNodes.length),
        "Profile Count": typeNodes.length,
      };
    });
    return results;
  }, [nodes, metrics]);

  const CLUSTER_COLORS = ["#0284c7", "#10b981", "#d946ef", "#f59e0b", "#ec4899", "#6366f1"];
  const TYPE_COLORS = {
    Bot: "#f43f5e",
    Compromised: "#f59e0b",
    Organic: "#10b981",
    "Org Unit": "#0284c7"
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 border border-slate-800 p-3 rounded-lg shadow-xl text-xs font-sans text-slate-200">
          <p className="font-bold text-slate-150 mb-1">{label}</p>
          {payload.map((item: any) => (
            <p key={item.name} className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color || item.fill }} />
              <span className="text-slate-400">{item.name}:</span>
              <span className="font-mono font-bold text-white">{item.value}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (nodes.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-6" id="network-quantitative-stats-container">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Chart 1: Centrality Comparative Spectrum */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col h-[320px]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2 mb-3">
            <BarChart3 size={15} className="text-sky-500" />
            <div>
              <h4 className="font-display font-medium text-xs uppercase tracking-wider text-slate-500">Centrality Spectrum Map</h4>
              <p className="text-[10px] text-slate-400">Comparing agent structural indices side-by-side</p>
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={centralityData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 9, fill: "#64748b" }} domain={[0, 1]} />
                <Tooltip content={<CustomTooltip />} />
                <Legend tick={{ fontSize: 9 }} wrapperStyle={{ fontSize: "9px", paddingTop: "5px" }} />
                <Bar dataKey="Degree Cent." fill="#0ea5e9" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Betweenness Cent." fill="#d946ef" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Disinformation Risk Density by Profile Type */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col h-[320px]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2 mb-3">
            <TrendingUp size={15} className="text-rose-500" />
            <div>
              <h4 className="font-display font-medium text-xs uppercase tracking-wider text-slate-500">Risk Profile Intensity</h4>
              <p className="text-[10px] text-slate-400">Average Disinfo coordination risk metrics</p>
            </div>
          </div>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskTypeData} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#64748b" }} />
                <YAxis tick={{ fontSize: 10, fill: "#64748b" }} domain={[0, 100]} unit="%" />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Avg Risk" radius={[4, 4, 0, 0]}>
                  {riskTypeData.map((entry, index) => {
                    const color = TYPE_COLORS[entry.name as keyof typeof TYPE_COLORS] || "#10b981";
                    return <Cell key={`cell-${index}`} fill={color} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Cluster Size & Echo Chambers */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col h-[320px]">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2 mb-3">
            <PieIcon size={15} className="text-emerald-500" />
            <div>
              <h4 className="font-display font-medium text-xs uppercase tracking-wider text-slate-500">Echo Chamber Segmentation</h4>
              <p className="text-[10px] text-slate-400">Modularity-based active community divisions</p>
            </div>
          </div>
          <div className="flex-grow flex items-center justify-center min-h-0">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={clusterData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {clusterData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CLUSTER_COLORS[index % CLUSTER_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* Visual Legend */}
            <div className="w-1/2 flex flex-col gap-1.5 pl-4 text-[10px] text-slate-600 font-sans">
              <p className="font-bold text-slate-700 uppercase tracking-wide text-[9px] mb-1">Detected Chambers</p>
              {clusterData.map((entry, idx) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <div 
                    className="w-2.5 h-2.5 rounded-full shrink-0" 
                    style={{ backgroundColor: CLUSTER_COLORS[idx % CLUSTER_COLORS.length] }} 
                  />
                  <span className="truncate">{entry.name}:</span>
                  <span className="font-mono font-bold text-slate-900">{entry.value} profiles</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
