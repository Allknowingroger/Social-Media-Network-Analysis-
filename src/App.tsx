import React, { useState, useEffect, useMemo } from "react";
import { NetworkNode, NetworkEdge, GraphMetrics, ProfileAnalysisResult, PostAnalysisResult, CaseStudyStep } from "./types";
import { calculateNetworkMetrics } from "./utils/graphAlgorithms";
import NetworkGraph from "./components/NetworkGraph";
import NetworkStats from "./components/NetworkStats";
import { 
  ShieldAlert, 
  Users, 
  Bot, 
  Search, 
  Activity, 
  FileText, 
  Layers, 
  Settings, 
  AlertTriangle, 
  CheckCircle2, 
  Plus, 
  Trash2, 
  Sparkles, 
  Globe2, 
  RefreshCw, 
  Download, 
  TrendingUp, 
  Flame,
  UserX,
  FileSpreadsheet,
  GraduationCap,
  User,
  Building2
} from "lucide-react";

// Initial Datasets
const PRESET_VIPER_GHOST_NODES: NetworkNode[] = [
  { id: "viper_coordinator", label: "ViperShadow", type: "bot", followers: 12400, following: 32, postsCount: 1540, coordinationScore: 88, suspicionDetails: "Suspiciously high retweet-to-original-post ratio. Extremely repetitive linguistic patterns." },
  { id: "node_bot_alpha", label: "AlphaEcho4", type: "bot", followers: 1500, following: 40, postsCount: 890, coordinationScore: 92, suspicionDetails: "Automated retweets of @ViperShadow within 12 seconds of posting." },
  { id: "node_bot_beta", label: "DeltaEcho9", type: "bot", followers: 1800, following: 35, postsCount: 1100, coordinationScore: 95, suspicionDetails: "Stylistic fingerprint overlaps other bots by 94%." },
  { id: "node_compromised", label: "CitizenJohn", type: "compromised", followers: 45000, following: 820, postsCount: 12400, coordinationScore: 65, suspicionDetails: "Verified account compromised. Suddenly changed activity profile to amplify ViperShadow claims." },
  { id: "node_user_charley", label: "CharleyNews", type: "user", followers: 3200, following: 1200, postsCount: 310, coordinationScore: 12, suspicionDetails: "Standard human reader. Organic interactions." },
  { id: "node_user_dana", label: "DanaFactCheck", type: "user", followers: 18500, following: 620, postsCount: 4500, coordinationScore: 5, suspicionDetails: "Fact-checking outlet actively documenting and refuting artificial narratives." },
  { id: "node_org", label: "GlobalOSINT", type: "organization", followers: 95000, following: 280, postsCount: 18200, coordinationScore: 8, suspicionDetails: "Trusted OSINT intelligence network monitoring covert operations." },
];

const PRESET_VIPER_GHOST_EDGES: NetworkEdge[] = [
  { id: "e1", source: "node_bot_alpha", target: "viper_coordinator", type: "retweets", weight: 3 },
  { id: "e2", source: "node_bot_beta", target: "viper_coordinator", type: "retweets", weight: 4 },
  { id: "e3", source: "node_compromised", target: "viper_coordinator", type: "retweets", weight: 2 },
  { id: "e4", source: "node_user_charley", target: "node_compromised", type: "follows", weight: 1 },
  { id: "e5", source: "node_user_dana", target: "viper_coordinator", type: "mentions", weight: 2 },
  { id: "e6", source: "node_org", target: "node_user_dana", type: "follows", weight: 1 },
  { id: "e7", source: "node_org", target: "viper_coordinator", type: "mentions", weight: 1 },
  { id: "e8", source: "node_bot_alpha", target: "node_bot_beta", type: "mentions", weight: 2 },
];

const PRESET_CIVIC_NODES: NetworkNode[] = [
  { id: "civic_hub", label: "MetroCivicInfo", type: "organization", followers: 15400, following: 820, postsCount: 4100, coordinationScore: 10, suspicionDetails: "Official municipality forum." },
  { id: "organic_1", label: "AliceGreen", type: "user", followers: 980, following: 430, postsCount: 1200, coordinationScore: 8, suspicionDetails: "Organic active transit organizer." },
  { id: "organic_2", label: "BobTransit", type: "user", followers: 1450, following: 890, postsCount: 3400, coordinationScore: 12, suspicionDetails: "Local transit policy enthusiast." },
  { id: "organic_3", label: "CarolParks", type: "user", followers: 1220, following: 700, postsCount: 890, coordinationScore: 5, suspicionDetails: "Urban landscape designer." },
  { id: "organic_4", label: "DaveBikes", type: "user", followers: 560, following: 200, postsCount: 180, coordinationScore: 6, suspicionDetails: "Local bicyclist advocate." },
];

const PRESET_CIVIC_EDGES: NetworkEdge[] = [
  { id: "c1", source: "organic_1", target: "civic_hub", type: "mentions", weight: 1 },
  { id: "c2", source: "organic_2", target: "civic_hub", type: "mentions", weight: 2 },
  { id: "c3", source: "organic_3", target: "civic_hub", type: "mentions", weight: 1 },
  { id: "c4", source: "organic_1", target: "organic_2", type: "follows", weight: 1 },
  { id: "c5", source: "organic_2", target: "organic_3", type: "follows", weight: 1 },
  { id: "c6", source: "organic_3", target: "organic_1", type: "follows", weight: 1 },
  { id: "c7", source: "organic_4", target: "organic_1", type: "follows", weight: 1 },
];

// Content analysis click-to-load preset samples
const SAMPLE_PROFILES_CONTENT: Record<string, { handle: string; feed: string }> = {
  viper_coordinator: {
    handle: "ViperShadow",
    feed: `POST 1: [URGENT] High-alert! Central Power Grid firmware is completely compromised. Total blackout incoming within hours. Stay in your homes! #BlackoutPanic
POST 2: Media and government agencies are covering up the absolute failure of metro energy modules. Protect your family immediately. #BlackoutPanic
POST 3: Repetitive firmware errors detected on main switchboards. Verified reports incoming. Grid failure is fully locked in. Avoid public routes. #BlackoutPanic`
  },
  node_user_dana: {
    handle: "DanaFactCheck",
    feed: `POST 1: Fact check: Energy distribution systems are operating normal with 100% capacity. Brief firmware test concluded at 14:04 with zero customer disruption. Ignore fraudulent rumors.
POST 2: Forensic research reveals #BlackoutPanic was mass-spammed by automated accounts originating in coordinated server-farms to spread panic. Details to follow.
POST 3: Remember to inspect source verification metadata before sharing high-sentiment grid alerts. Stay objective and factual.`
  },
  anon_campaign: {
    handle: "AnonRally",
    feed: `POST 1: Mobilize on the civic squares immediately! Do not trust the local transportation grid. It is an organized state trap!
POST 2: Main station shutdown is being prepared. Stand together. Coordinate off-grid radios. No compromises! #CivicAction
POST 3: High-capacity channels indicate active blockades. Stand fast, protect local transit rings.`
  }
};

const INITIAL_STEPS: CaseStudyStep[] = [
  { id: 1, title: "Graph Discovery", subtitle: "Spot the Bot", description: "Explore the live social graph, inspect agent properties, and click on nodes to identify the main coordinator of the campaign.", instructions: "Click on Node 'ViperShadow' to inspect its properties.", status: "active" },
  { id: 2, title: "Centrality Forensics", subtitle: "Analyze Bridges", description: "Identify which user acts as the highest bridge (highest betweenness) allowing disinformation to pass into the organic citizen network.", instructions: "Check the Analysis metrics table to see which node has the highest Betweenness Centrality.", status: "locked" },
  { id: 3, title: "AI Attribution Engine", subtitle: "Linguistic Fingerprint", description: "Use Gemini to analyze the linguistic signatures of the suspect feed and compile standard intelligence briefings.", instructions: "With ViperShadow selected, click 'Execute Gemini Deep Analysis' to generate a forensic report.", status: "locked" }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<"simulator" | "attribution" | "about">("simulator");
  const [currentScenario, setCurrentScenario] = useState<"viper_ghost" | "civic">("viper_ghost");
  
  // Graph state variables
  const [nodes, setNodes] = useState<NetworkNode[]>(PRESET_VIPER_GHOST_NODES);
  const [edges, setEdges] = useState<NetworkEdge[]>(PRESET_VIPER_GHOST_EDGES);
  const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null);

  // Calculated Metrics
  const metrics = useMemo(() => {
    // Quarantine Simulation: sever all input/outbound relationship links from defanged accounts
    const quarantinedIds = new Set(nodes.filter(n => n.isQuarantined).map(n => n.id));
    const activeEdges = edges.filter(
      e => !quarantinedIds.has(e.source) && !quarantinedIds.has(e.target)
    );
    return calculateNetworkMetrics(nodes, activeEdges);
  }, [nodes, edges]);

  // Sync selected node layout parameters
  const activeNodeWithCoords = useMemo(() => {
    if (!selectedNode) return null;
    return nodes.find(n => n.id === selectedNode.id) || selectedNode;
  }, [selectedNode, nodes]);

  // Scenario Loader
  const handleLoadScenario = (scenario: "viper_ghost" | "civic") => {
    setCurrentScenario(scenario);
    if (scenario === "viper_ghost") {
      setNodes(PRESET_VIPER_GHOST_NODES);
      setEdges(PRESET_VIPER_GHOST_EDGES);
      setSelectedNode(PRESET_VIPER_GHOST_NODES[0]);
    } else {
      setNodes(PRESET_CIVIC_NODES);
      setEdges(PRESET_CIVIC_EDGES);
      setSelectedNode(PRESET_CIVIC_NODES[0]);
    }
    // Update case walkthrough positions
    setCaseSteps(prev => prev.map((step, idx) => ({
      ...step,
      status: idx === 0 ? "active" : "locked"
    })));
  };

  // Add Custom Node fields
  const [newNodeLabel, setNewNodeLabel] = useState("");
  const [newNodeType, setNewNodeType] = useState<"user" | "bot" | "organization" | "compromised">("bot");
  
  // Add Custom Edge fields
  const [newEdgeSource, setNewEdgeSource] = useState("");
  const [newEdgeTarget, setNewEdgeTarget] = useState("");
  const [newEdgeType, setNewEdgeType] = useState<"follows" | "mentions" | "retweets">("follows");

  // Forensics text analysis pane fields
  const [customFeedText, setCustomFeedText] = useState("");
  const [aiAnalysisResult, setAiAnalysisResult] = useState<ProfileAnalysisResult | null>(null);
  const [isAnalyzingFeed, setIsAnalyzingFeed] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  // Post / Campaign sandbox fields
  const [campaignText, setCampaignText] = useState("WARNING: Sudden state agency lock-ins detected on Sector-9 terminals! Mass data extraction is happening now. Do not authenticate! #GridLeaks");
  const [postAnalysisResult, setPostAnalysisResult] = useState<PostAnalysisResult | null>(null);
  const [isAnalyzingPost, setIsAnalyzingPost] = useState(false);
  const [postError, setPostError] = useState("");

  // Step-by-Step interactive guide state
  const [caseSteps, setCaseSteps] = useState<CaseStudyStep[]>(INITIAL_STEPS);

  // Set default selection
  useEffect(() => {
    if (nodes.length > 0 && !selectedNode) {
      setSelectedNode(nodes[0]);
    }
  }, [nodes]);

  // Handle step-by-step completions
  useEffect(() => {
    if (!selectedNode) return;
    
    // Step 1 check
    if (caseSteps[0].status === "active" && selectedNode.id === "viper_coordinator") {
      setCaseSteps(prev => prev.map((step, idx) => {
        if (idx === 0) return { ...step, status: "completed" };
        if (idx === 1) return { ...step, status: "active" };
        return step;
      }));
    }
    
    // Step 2 check (highest betweenness is "node_compromised" or "node_user_dana" depending on setup)
    // Betweenness of node_compromised is high since it bridges the bots to CitizenJohn and Charley News
    if (caseSteps[1].status === "active" && selectedNode.id === "node_compromised") {
      setCaseSteps(prev => prev.map((step, idx) => {
        if (idx === 1) return { ...step, status: "completed" };
        if (idx === 2) return { ...step, status: "active" };
        return step;
      }));
    }
  }, [selectedNode]);

  // Load feed preset text when selectedNode changes
  useEffect(() => {
    if (selectedNode) {
      const preset = SAMPLE_PROFILES_CONTENT[selectedNode.id] || SAMPLE_PROFILES_CONTENT[selectedNode.type] || { feed: `POST 1: Hello from @${selectedNode.label}. Organic daily update.\nPOST 2: Enjoying a peaceful weekend reading OSINT journals.\nPOST 3: Let's focus on collaborative network science.` };
      setCustomFeedText(preset.feed);
      setAiAnalysisResult(null);
      setAnalysisError("");
    }
  }, [selectedNode]);

  // Handler for adding custom profile node
  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNodeLabel.trim()) return;
    
    const cleanId = "custom_" + newNodeLabel.toLowerCase().trim().replace(/[^a-z0-9]/g, "_");
    
    // check duplicate
    if (nodes.some(n => n.id === cleanId)) {
      alert("A node with this label/ID already exists inside the active workspace!");
      return;
    }

    const nextNode: NetworkNode = {
      id: cleanId,
      label: newNodeLabel.trim(),
      type: newNodeType,
      followers: Math.floor(Math.random() * 8000) + 100,
      following: Math.floor(Math.random() * 900) + 50,
      postsCount: Math.floor(Math.random() * 2000) + 10,
      coordinationScore: newNodeType === "bot" ? 90 : newNodeType === "compromised" ? 55 : 5,
      suspicionDetails: "Manually injected analyst custom node.",
      x: undefined, // let coordinate physics place it
      y: undefined
    };

    setNodes(prev => [...prev, nextNode]);
    setNewNodeLabel("");
    setSelectedNode(nextNode);
  };

  // Handler for adding custom linkage connection
  const handleAddEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEdgeSource || !newEdgeTarget) return;
    if (newEdgeSource === newEdgeTarget) {
      alert("Cannot connect a profile to itself!");
      return;
    }

    // check duplicate edge
    const edgeId = `e_custom_${newEdgeSource}_${newEdgeTarget}`;
    if (edges.some(e => (e.source === newEdgeSource && e.target === newEdgeTarget) || (e.source === newEdgeTarget && e.target === newEdgeSource))) {
      alert("These profiles are already connected!");
      return;
    }

    const nextEdge: NetworkEdge = {
      id: edgeId,
      source: newEdgeSource,
      target: newEdgeTarget,
      type: newEdgeType,
      weight: 1
    };

    setEdges(prev => [...prev, nextEdge]);
  };

  // Handler for removing a node
  const handleRemoveNode = (nodeId: string) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setEdges(prev => prev.filter(e => e.source !== nodeId && e.target !== nodeId));
    if (selectedNode?.id === nodeId) {
      setSelectedNode(null);
    }
  };

  // Run Gemini Profile Forensics analysis
  const handleAnalyzeFeed = async () => {
    if (!customFeedText.trim()) return;
    
    setIsAnalyzingFeed(true);
    setAnalysisError("");
    setAiAnalysisResult(null);

    try {
      const response = await fetch("/api/analyze-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: selectedNode?.label || "Anonymous",
          content: customFeedText,
          mode: "profile"
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to conduct network linguistic analysis");
      }

      const report: ProfileAnalysisResult = await response.json();
      setAiAnalysisResult(report);

      // Advance case step 3 if this was selectedNode with ViperShadow
      if (selectedNode?.id === "viper_coordinator") {
        setCaseSteps(prev => prev.map((step, idx) => {
          if (idx === 2) return { ...step, status: "completed" };
          return step;
        }));
      }
    } catch (err: any) {
      console.error(err);
      setAnalysisError(err.message || "An unexpected error occurred during API fetch.");
    } finally {
      setIsAnalyzingFeed(false);
    }
  };

  // Run Gemini Single Campaign attribution analysis
  const handleAnalyzeCampaignText = async () => {
    if (!campaignText.trim()) return;

    setIsAnalyzingPost(true);
    setPostError("");
    setPostAnalysisResult(null);

    try {
      const response = await fetch("/api/analyze-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: campaignText,
          mode: "campaign"
        })
      });

      if (!response.ok) {
        const errJson = await response.json();
        throw new Error(errJson.error || "Failed to analyze disinformation campaigns");
      }

      const report: PostAnalysisResult = await response.json();
      setPostAnalysisResult(report);
    } catch (err: any) {
      console.error(err);
      setPostError(err.message || "An unexpected connection issue occurred.");
    } finally {
      setIsAnalyzingPost(false);
    }
  };

  // Handle coordinates update from physics simulator
  const handleUpdateCoordinates = (nextNodes: NetworkNode[]) => {
    setNodes(nextNodes);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 font-sans flex flex-col antialiased">
      {/* Top Professional Banner */}
      <header className="bg-slate-900 text-white border-b border-slate-800 shadow-sm px-6 py-4.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/10 rounded-lg border border-sky-500/30 text-sky-400">
              <ShieldAlert size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-lg md:text-xl tracking-tight text-white">
                  SOCMINT Analyst Workspace
                </h1>
                <span className="bg-sky-500/20 text-sky-300 text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border border-sky-450/30">
                  Version 2.4 (Active Sandbox)
                </span>
              </div>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Social Media Intelligence & Graphic Structural Forensics Engine fueled by Gemini 1.5/3.5
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 self-start md:self-auto">
            <button
              onClick={() => setActiveTab("simulator")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-250 flex items-center gap-1.5 ${
                activeTab === "simulator"
                  ? "bg-sky-500 text-white shadow-md shadow-sky-500/20"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              }`}
              id="tab-btn-simulator"
            >
              <Activity size={13} />
              <span>Network Graph & Simulator</span>
            </button>
            <button
              onClick={() => setActiveTab("attribution")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-250 flex items-center gap-1.5 ${
                activeTab === "attribution"
                  ? "bg-sky-500 text-white shadow-md shadow-sky-500/20"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              }`}
              id="tab-btn-attribution"
            >
              <FileSpreadsheet width={13} height={13} />
              <span>Attribution Sandbox</span>
            </button>
            <button
              onClick={() => setActiveTab("about")}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-250 flex items-center gap-1.5 ${
                activeTab === "about"
                  ? "bg-sky-500 text-white shadow-md shadow-sky-500/20"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
              }`}
              id="tab-btn-about"
            >
              <GraduationCap size={14} />
              <span>OSINT Handbook</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-6 py-6 flex flex-col gap-6">
        
        {/* Banner Alert if GEMINI Secret is empty */}
        <div className="bg-sky-50 border-l-4 border-sky-500 p-3 rounded-r-lg text-xs text-slate-700 flex items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-sky-600 animate-pulse" />
            <div>
              <span className="font-bold text-sky-850">Linguistic Forensics Enabled:</span> The Gemini backend allows real-time linguistic styling attribution on targeted social profiles. Connect any social feed in the analyzer to isolate coordinated bots.
            </div>
          </div>
          <div className="text-[10px] text-slate-400 font-mono hidden md:block">
            Endpoint STATUS: ACTIVE
          </div>
        </div>

        {/* Tab content 1: Interactive SNA Simulator */}
        {activeTab === "simulator" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-tab-simulator">
            
            {/* Left Hand: Walkthrough Scenarios & Sandbox Modifiers (4 cols) */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              
              {/* Scenario Preset Selector */}
              <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-xs flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">OSINT Target Scenario</span>
                  <span className="bg-slate-100 px-2 py-0.5 text-[10px] font-mono rounded text-slate-600">Case Presets</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <button
                    onClick={() => handleLoadScenario("viper_ghost")}
                    className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                      currentScenario === "viper_ghost"
                        ? "border-rose-400 bg-rose-50/40 text-rose-950 shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-750"
                    }`}
                    id="scenario-viper-ghost-btn"
                  >
                    <span className="text-xs font-bold leading-none flex items-center gap-1">
                      <Bot size={12} className={currentScenario === "viper_ghost" ? "text-rose-500" : "text-slate-500"} />
                      VIPER-GHOST
                    </span>
                    <span className="text-[10px] text-slate-500 select-none">Coordinated Bot Cascade</span>
                  </button>

                  <button
                    onClick={() => handleLoadScenario("civic")}
                    className={`p-2.5 rounded-lg border text-left flex flex-col gap-1 transition-all ${
                      currentScenario === "civic"
                        ? "border-emerald-400 bg-emerald-50/40 text-emerald-950 shadow-xs"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-750"
                    }`}
                    id="scenario-civic-btn"
                  >
                    <span className="text-xs font-bold leading-none flex items-center gap-1">
                      <Globe2 size={12} className={currentScenario === "civic" ? "text-emerald-500" : "text-slate-500"} />
                      CIVIC-TRANSIT
                    </span>
                    <span className="text-[10px] text-slate-500 select-none">Organic Engagement</span>
                  </button>
                </div>
              </div>

              {/* Case Walkthrough Steps Checklist */}
              <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-xs flex flex-col gap-3">
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <FileText size={15} className="text-sky-500" />
                  <h3 className="font-display font-bold text-sm text-slate-800">Operation Investigation Guide</h3>
                </div>

                <div className="flex flex-col gap-3.5 mt-1">
                  {caseSteps.map((step) => (
                    <div 
                      key={step.id} 
                      className={`flex gap-3 relative transition-all duration-300 ${
                        step.status === "locked" ? "opacity-45 select-none" : ""
                      }`}
                    >
                      {/* Step Indicator Connector Line */}
                      {step.id < caseSteps.length && (
                        <div className="absolute left-[9px] top-6 bottom-[-20px] w-0.5 bg-slate-100" />
                      )}

                      {/* Check badge */}
                      <div className="mt-0.5">
                        {step.status === "completed" ? (
                          <div className="w-5 h-5 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 size={12} />
                          </div>
                        ) : step.status === "active" ? (
                          <div className="w-5 h-5 rounded-full bg-sky-50 border border-sky-450 text-sky-600 flex items-center justify-center font-mono text-[10px] font-bold animate-pulse">
                            {step.id}
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full bg-slate-100 border border-slate-200 text-slate-400 flex items-center justify-center font-mono text-[10px]">
                            {step.id}
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-1">
                          <h4 className="text-xs font-bold text-slate-800 leading-tight">{step.title}</h4>
                          <span className={`text-[9px] font-mono uppercase font-bold tracking-wider ${
                            step.status === "completed" ? "text-emerald-600" : step.status === "active" ? "text-sky-600 animate-pulse" : "text-slate-400"
                          }`}>
                            {step.status}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-none mt-0.5">{step.subtitle}</p>
                        <p className="text-[10px] text-slate-400 mt-1 lines-clamp-2">{step.description}</p>
                        {step.status === "active" && (
                          <div className="mt-1.5 p-1 px-2 border border-sky-100 bg-sky-50/65 rounded text-[10px] text-sky-850 font-medium">
                            {step.instructions}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Sandbox Modifies (Add Custom Agent/Link) */}
              <div className="bg-white border border-slate-200 rounded-xl p-4.5 shadow-xs flex flex-col gap-4">
                <div className="flex items-center gap-1.5 border-b border-slate-110 pb-2">
                  <Settings size={14} className="text-slate-500" />
                  <h3 className="font-display font-medium text-xs uppercase tracking-wider text-slate-500">Workspace Sandbox Tools</h3>
                </div>

                {/* 1. Add Profile Node */}
                <form onSubmit={handleAddNode} className="flex flex-col gap-2">
                  <span className="text-[10px] text-slate-450 font-bold block leading-none">Inject Artificial Agent Account</span>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Username (e.g. BotNetHero)"
                      value={newNodeLabel}
                      onChange={(e) => setNewNodeLabel(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-lg text-xs px-2.5 py-1.5 focus:outline-none focus:border-slate-350"
                      id="input-new-node-username"
                    />
                    <select
                      value={newNodeType}
                      onChange={(e: any) => setNewNodeType(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg text-xs px-1.5 py-1.5 focus:outline-none"
                      id="select-new-node-type"
                    >
                      <option value="bot">Bot</option>
                      <option value="user">User</option>
                      <option value="compromised">Compromised</option>
                      <option value="organization">Organization</option>
                    </select>
                    <button
                      type="submit"
                      className="bg-slate-900 text-white rounded-lg p-1.5 hover:bg-slate-800 transition-colors flex items-center justify-center shrink-0"
                      title="Inject Agent Node"
                      id="btn-add-custom-node"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </form>

                {/* 2. Add Relationship Linkage */}
                <form onSubmit={handleAddEdge} className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[10px] text-slate-450 font-bold block leading-none">Establish Social Relationship Link</span>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newEdgeSource}
                      onChange={(e) => setNewEdgeSource(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg text-xs p-1.5"
                      id="select-edge-source"
                    >
                      <option value="">-- Source --</option>
                      {nodes.map(n => (
                        <option key={n.id} value={n.id}>@{n.label}</option>
                      ))}
                    </select>

                    <select
                      value={newEdgeTarget}
                      onChange={(e) => setNewEdgeTarget(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg text-xs p-1.5"
                      id="select-edge-target"
                    >
                      <option value="">-- Target --</option>
                      {nodes.map(n => (
                        <option key={n.id} value={n.id}>@{n.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <select
                      value={newEdgeType}
                      onChange={(e: any) => setNewEdgeType(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-200 rounded-lg text-xs p-1.5"
                      id="select-edge-type"
                    >
                      <option value="follows">Follows</option>
                      <option value="mentions">Mentions</option>
                      <option value="retweets">Retweets</option>
                    </select>
                    <button
                      type="submit"
                      disabled={!newEdgeSource || !newEdgeTarget}
                      className="bg-slate-900 text-white rounded-lg px-3 hover:bg-slate-800 disabled:opacity-40 transition-colors flex items-center gap-1 text-xs"
                      id="btn-add-custom-link"
                    >
                      <Plus size={12} />
                      Link
                    </button>
                  </div>
                </form>
              </div>

            </div>

            {/* Middle & Right Content: Physics Sandbox, Node Details, & Detailed Metrics Table (8 cols) */}
            <div className="lg:col-span-8 flex flex-col gap-6">
              
              {/* Physics Sandbox & Selected Inspector Split Panel */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[480px]">
                
                {/* 1. Physics Sandbox Graph (8 cols on layout or 7) */}
                <div className="md:col-span-7 lg:col-span-8 h-[480px]">
                  <NetworkGraph 
                    nodes={nodes}
                    edges={edges}
                    onNodeSelect={setSelectedNode}
                    selectedNode={selectedNode}
                    metrics={metrics}
                    onUpdateCoordinates={handleUpdateCoordinates}
                  />
                </div>

                {/* 2. Target Inspector Pane (4 cols layout or 5) */}
                <div className="md:col-span-5 lg:col-span-4 flex flex-col h-[480px] bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
                  <div className="bg-slate-900 text-white p-3.5 border-b border-indigo-950 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-1.5">
                      <Search size={14} className="text-sky-400" />
                      <span className="font-display font-medium text-xs uppercase tracking-wider text-slate-300">Target Profiler</span>
                    </div>
                    {selectedNode && (
                      <button 
                        onClick={() => handleRemoveNode(selectedNode.id)}
                        className="text-slate-400 hover:text-rose-400 transition-colors"
                        title="De-authenticate, remove node from simulator"
                        id="btn-remove-selected-node"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  {/* Inspector Body Scroll */}
                  <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                    {!selectedNode ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 text-center py-10">
                        <Users size={32} className="text-slate-200 mb-2 animate-pulse" />
                        <p className="text-xs font-medium">No target node selected.</p>
                        <p className="text-[10px] text-slate-400 mt-1 px-4">Interactive click on any avatar element in the social network sandbox to fetch forensic attributes.</p>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-3.5" id="target-inspector-body">
                        
                        {/* Profile Identifier Header */}
                        <div className="flex items-start gap-2.5">
                          <div className={`p-3 rounded-xl shrink-0 text-white ${
                            selectedNode.type === "bot" ? "bg-rose-500" :
                            selectedNode.type === "compromised" ? "bg-amber-500" :
                            selectedNode.type === "organization" ? "bg-sky-500" : "bg-emerald-500"
                          }`}>
                            {selectedNode.type === "bot" && <Bot size={22} />}
                            {selectedNode.type === "compromised" && <UserX size={22} />}
                            {selectedNode.type === "organization" && <Building2 size={22} />}
                            {selectedNode.type === "user" && <User size={22} />}
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-display font-bold text-slate-900 leading-none text-base break-words">
                              @{selectedNode.label}
                            </h4>
                            <span className="text-[9px] font-mono font-bold tracking-wider uppercase mt-1 inline-block bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                              {selectedNode.type} profile
                            </span>
                          </div>
                        </div>

                        {/* Network Size Stats */}
                        <div className="grid grid-cols-3 gap-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100 font-mono text-center">
                          <div>
                            <span className="text-[8px] uppercase tracking-wider text-slate-400 block">Followers</span>
                            <span className="text-xs font-bold text-slate-800">{selectedNode.followers.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase tracking-wider text-slate-400 block">Following</span>
                            <span className="text-xs font-bold text-slate-800">{selectedNode.following.toLocaleString()}</span>
                          </div>
                          <div>
                            <span className="text-[8px] uppercase tracking-wider text-slate-400 block">Posts</span>
                            <span className="text-xs font-bold text-slate-800">{selectedNode.postsCount.toLocaleString()}</span>
                          </div>
                        </div>

                        {/* Calculated SNA Centralities on the Selected Node */}
                        {metrics[selectedNode.id] && (
                          <div className="border border-slate-200 rounded-lg p-2.5 flex flex-col gap-2">
                            <div className="text-[10px] uppercase tracking-wider text-slate-450 font-bold border-b border-slate-100 pb-1">
                              Calculated Network Centrality
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2 text-center text-slate-700">
                              <div className="p-1 rounded bg-slate-50 border border-slate-100">
                                <span className="text-[8px] block text-slate-400" title="Degree Centrality represents direct connection volume">Degree</span>
                                <span className="text-[11px] font-mono font-bold">{metrics[selectedNode.id].degreeCentrality.toFixed(3)}</span>
                              </div>
                              <div className="p-1 rounded bg-slate-50 border border-slate-100">
                                <span className="text-[8px] block text-slate-400" title="Closeness Centrality reflects speed of spreading influence">Closeness</span>
                                <span className="text-[11px] font-mono font-bold">{metrics[selectedNode.id].closenessCentrality.toFixed(3)}</span>
                              </div>
                              <div className="p-1 rounded bg-slate-50 border border-slate-100">
                                <span className="text-[8px] block text-slate-400" title="Betweenness Centrality spots bridge, choke points & key propagators">Betweenness</span>
                                <span className="text-[11px] font-mono font-bold">{metrics[selectedNode.id].betweennessCentrality.toFixed(3)}</span>
                              </div>
                            </div>

                            {/* Risk score pill meter */}
                            <div className="mt-1.5 flex items-center justify-between bg-slate-50 p-1 px-2 border border-slate-100 rounded">
                              <span className="text-[9px] text-slate-500 font-medium">Coordination Disinfo Risk:</span>
                              <div className="flex items-center gap-1">
                                <span className="text-[11px] font-mono font-bold text-slate-800">
                                  {metrics[selectedNode.id].riskScore}%
                                </span>
                                <div className="w-16 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full ${
                                      metrics[selectedNode.id].riskScore > 75 ? "bg-rose-500" :
                                      metrics[selectedNode.id].riskScore > 40 ? "bg-amber-500" : "bg-emerald-500"
                                    }`}
                                    style={{ width: `${metrics[selectedNode.id].riskScore}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Internal Forensic Notes */}
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] uppercase tracking-wider text-slate-450 font-bold">Forensic Incident History</span>
                          <p className="text-[11px] leading-normal text-slate-600 italic bg-amber-50/55 p-2 rounded border border-amber-100">
                            {selectedNode.suspicionDetails}
                          </p>
                        </div>

                        {/* Proactive Counter-Disinformation Interventions */}
                        <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/70 flex flex-col gap-2.5">
                          <div className="text-[10px] uppercase tracking-wider text-slate-450 font-bold border-b border-slate-100 pb-1 flex justify-between items-center">
                            <span>OSINT Forensic Panel</span>
                            <span className="text-[9px] text-indigo-650 font-semibold font-mono">Modifiers</span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            {/* Quarantine status toggle button */}
                            <button
                              onClick={() => {
                                if (!selectedNode) return;
                                const currentStatus = !!selectedNode.isQuarantined;
                                const updated = nodes.map(n => 
                                  n.id === selectedNode.id 
                                    ? { ...n, isQuarantined: !currentStatus } 
                                    : n
                                );
                                setNodes(updated);
                                setSelectedNode({ ...selectedNode, isQuarantined: !currentStatus });
                              }}
                              className={`w-full text-xs font-semibold rounded-lg py-1.5 px-3 flex items-center justify-center gap-1.5 transition-colors border ${
                                selectedNode.isQuarantined 
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" 
                                  : "bg-rose-550 text-white border-rose-600 hover:bg-rose-700 shadow-sm"
                              }`}
                            >
                              {selectedNode.isQuarantined ? (
                                <>
                                  <Users size={12} className="text-emerald-500 shrink-0" />
                                  <span>Restore / De-quarantine Account</span>
                                </>
                              ) : (
                                <>
                                  <UserX size={12} className="text-white opacity-90 shrink-0" />
                                  <span>Quarantine / Defang Account</span>
                                </>
                              )}
                            </button>
                          </div>

                          {/* Profile parameter modifiers */}
                          <div className="grid grid-cols-2 gap-2 mt-0.5">
                            {/* Coordination score input modifier */}
                            <div className="flex flex-col gap-1">
                              <span className="text-[8px] uppercase tracking-wider text-slate-400 block font-bold leading-none">Co-ord Score</span>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="range"
                                  min="0"
                                  max="100"
                                  step="5"
                                  value={selectedNode.coordinationScore}
                                  onChange={(e) => {
                                    if (!selectedNode) return;
                                    const score = Number(e.target.value);
                                    const updated = nodes.map(n => 
                                      n.id === selectedNode.id 
                                        ? { ...n, coordinationScore: score } 
                                        : n
                                    );
                                    setNodes(updated);
                                    setSelectedNode({ ...selectedNode, coordinationScore: score });
                                  }}
                                  className="w-full h-1 accent-indigo-600 rounded bg-slate-200 cursor-pointer"
                                />
                                <span className="text-[10px] font-mono font-bold w-6 text-right leading-none shrink-0">{selectedNode.coordinationScore}%</span>
                              </div>
                            </div>

                            {/* Followers input modifier */}
                            <div className="flex flex-col gap-1">
                              <span className="text-[8px] uppercase tracking-wider text-slate-400 block font-bold leading-none">Modify Followers</span>
                              <input
                                type="number"
                                min="0"
                                max="1000000"
                                step="1000"
                                value={selectedNode.followers}
                                onChange={(e) => {
                                  if (!selectedNode) return;
                                  const count = Number(e.target.value);
                                  const updated = nodes.map(n => 
                                    n.id === selectedNode.id 
                                      ? { ...n, followers: count } 
                                      : n
                                  );
                                  setNodes(updated);
                                  setSelectedNode({ ...selectedNode, followers: count });
                                }}
                                className="bg-white border border-slate-200 rounded py-0.5 px-1 font-mono text-[9px] w-full text-slate-850"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Content text feed input target for Gemini Forensics Analyzer */}
                        <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-wider text-slate-450 font-bold flex items-center gap-1">
                              <FileText size={10} />
                              Source Feed Log ({customFeedText.split("\n").filter(Boolean).length} posts)
                            </span>
                            <button
                              onClick={() => {
                                const preset = SAMPLE_PROFILES_CONTENT[selectedNode!.id] || SAMPLE_PROFILES_CONTENT[selectedNode!.type];
                                if (preset) setCustomFeedText(preset.feed);
                              }}
                              className="text-[9px] text-sky-600 hover:text-sky-800 font-medium header-link"
                            >
                              Reset Feed
                            </button>
                          </div>
                          
                          <textarea
                            value={customFeedText}
                            onChange={(e) => setCustomFeedText(e.target.value)}
                            className="bg-slate-50 border border-slate-200 rounded-lg p-2 text-[10px] font-mono h-24 text-slate-700 focus:outline-none focus:border-slate-350 resize-y"
                            placeholder="Insert social tweets/posts feed metadata here for Gemini-powered Forensic attribution..."
                          />

                          {/* Execute Deep Analysis Button */}
                          <button
                            onClick={handleAnalyzeFeed}
                            disabled={isAnalyzingFeed || !customFeedText.trim()}
                            className="w-full bg-slate-900 text-white rounded-lg py-2 px-3 text-xs font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                            id="execute-gemini-attribution-btn"
                          >
                            {isAnalyzingFeed ? (
                              <>
                                <RefreshCw className="animate-spin text-sky-450" size={13} />
                                <span>Decrypting Linguistic Profile...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="text-sky-400" size={13} />
                                <span>Execute Gemini Profile Analysis</span>
                              </>
                            )}
                          </button>
                        </div>

                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* SECTION: Deep Attribution Report Display after API results */}
              {aiAnalysisResult && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm animate-fadeIn" id="gemini-forensic-report-section">
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-200 pb-3.5 mb-4 gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1 px-2.5 bg-sky-100 text-sky-700 text-xs font-mono font-bold rounded-lg border border-sky-305">
                        GEMINI INTEL REPORT
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-sm text-slate-900 mt-1 sm:mt-0">
                          Forensic Linguistic Attribution Profiler
                        </h3>
                        <p className="text-[10px] text-slate-450">Metadata Target: @{aiAnalysisResult.handle}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto">
                      <span className="text-xs text-slate-500 font-sans">Attributed Trust Authentic:</span>
                      <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                        aiAnalysisResult.trustScore > 75 ? "bg-emerald-100 text-emerald-800" :
                        aiAnalysisResult.trustScore > 45 ? "bg-amber-100 text-amber-800" : "bg-rose-100 text-rose-800"
                      }`}>
                        {aiAnalysisResult.trustScore}/100
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Linguistic fingerprint breakdown (7 cols) */}
                    <div className="md:col-span-7 flex flex-col gap-4">
                      
                      <div className="grid grid-cols-2 gap-3.5">
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">Vocabulary Richness</span>
                          <span className="text-xs font-display font-medium text-slate-800 mt-0.5 block">{aiAnalysisResult.linguisticProfile.vocabularyRichness}</span>
                        </div>
                        <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                          <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide">Sentence Complexity</span>
                          <span className="text-xs font-display font-medium text-slate-800 mt-0.5 block">{aiAnalysisResult.linguisticProfile.sentenceComplexity}</span>
                        </div>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-450 uppercase block tracking-wider pb-1.5 border-b border-slate-150 mb-1.5">Linguistic Nuances & Stylistic Patterns</span>
                        <p className="text-xs text-slate-705 leading-relaxed font-sans">{aiAnalysisResult.linguisticProfile.stylisticNuances}</p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-455 uppercase block tracking-wider pb-1.5 border-b border-slate-150 mb-1.5">Punctuation & Syntax Habits</span>
                        <p className="text-xs text-slate-705 leading-relaxed font-sans">{aiAnalysisResult.linguisticProfile.punctuationHabits}</p>
                      </div>

                      <div className="bg-slate-900 text-white p-3.5 rounded-lg border border-slate-800">
                        <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block mb-1">Formal Intelligence Verdict</span>
                        <p className="text-xs text-slate-300 leading-relaxed italic">"{aiAnalysisResult.verdict}"</p>
                      </div>

                    </div>

                    {/* Automation Signals, Tactics, Coordinated Risks (5 cols) */}
                    <div className="md:col-span-5 flex flex-col gap-4">
                      
                      {/* Automation signals */}
                      <div className="border border-slate-200 rounded-lg p-3.5">
                        <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block mb-2 font-display">Spotted Automation Signatures</span>
                        <div className="flex flex-col gap-2">
                          {aiAnalysisResult.automationSignals.length === 0 ? (
                            <span className="text-xs text-slate-450 italic">Zero definitive automated syntactical triggers spotted.</span>
                          ) : (
                            aiAnalysisResult.automationSignals.map((sig, i) => (
                              <div key={i} className="flex items-start gap-2 text-xs text-slate-750">
                                <AlertTriangle size={14} className="text-rose-500 shrink-0 mt-0.5" />
                                <span>{sig}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Tactics indicators */}
                      <div className="border border-slate-200 rounded-lg p-3.5">
                        <span className="text-[10px] font-bold text-amber-500 uppercase tracking-wider block mb-2 font-display">Influence & Manipulation Tactics</span>
                        <div className="flex flex-wrap gap-1.5">
                          {aiAnalysisResult.influenceTactics.length === 0 ? (
                            <span className="text-xs text-slate-450 italic">No coordinated psychological pacing spotted.</span>
                          ) : (
                            aiAnalysisResult.influenceTactics.map((tac, i) => (
                              <span key={i} className="bg-amber-50 text-amber-800 border border-amber-200 rounded text-[10px] px-2 py-0.5 font-medium">
                                {tac}
                              </span>
                            ))
                          )}
                        </div>
                      </div>

                      {/* Coordination risk */}
                      <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50/50">
                        <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block mb-2">Coordination & Synergized Campaign Risk</span>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs uppercase ${
                            aiAnalysisResult.coordinationRisk === "High" ? "bg-rose-500 text-white" :
                            aiAnalysisResult.coordinationRisk === "Medium" ? "bg-amber-500 text-white" : "bg-emerald-500 text-white"
                          }`}>
                            {aiAnalysisResult.coordinationRisk} RISK
                          </span>
                          <p className="text-xs text-slate-600 line-clamp-3 leading-normal">
                            {aiAnalysisResult.coordinationAnalysis}
                          </p>
                        </div>
                      </div>

                    </div>

                  </div>
                </div>
              )}

              {/* Analysis errors */}
              {analysisError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-3 text-xs">
                  <AlertTriangle size={16} className="text-rose-500 shrink-0" />
                  <div>
                    <span className="font-bold">Linguistic decryption failed:</span> {analysisError}. Please confirm your <strong>GEMINI_API_KEY</strong> is configured in the Secrets panel in AI Studio UI.
                  </div>
                </div>
              )}

              {/* Quantitative Core Charts Dashboard */}
              <NetworkStats nodes={nodes} metrics={metrics} />

              {/* Master SNA Quantitative Matrix Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-2.5 gap-2">
                  <div className="flex items-center gap-1.5">
                    <Activity size={15} className="text-slate-500" />
                    <h3 className="font-display font-bold text-sm text-slate-900">Social Network Quantitative Matrix</h3>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Calculated in realtime for {nodes.length} nodes & {edges.length} linkages
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 min-w-[500px]">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 font-mono">
                      <tr>
                        <th className="py-2.5 px-3">Profile Account</th>
                        <th className="py-2.5 px-2">Type</th>
                        <th className="py-2.5 px-2 text-center">Degree Cent.</th>
                        <th className="py-2.5 px-2 text-center font-bold">Closeness Cent.</th>
                        <th className="py-2.5 px-2 text-center text-sky-800">Betweenness Cent.</th>
                        <th className="py-2.5 px-2 text-center">Community Cluster</th>
                        <th className="py-2.5 px-3 text-right">Inc. Risk Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {nodes.map((node) => {
                        const nodeMetrics = metrics[node.id];
                        const isSelected = selectedNode?.id === node.id;
                        
                        return (
                          <tr 
                            key={node.id}
                            onClick={() => setSelectedNode(node)}
                            className={`hover:bg-slate-50 cursor-pointer transition-colors ${
                              isSelected ? "bg-sky-50/50 hover:bg-sky-50" : ""
                            }`}
                            id={`metrics-row-${node.id}`}
                          >
                            <td className="py-2 px-3 font-medium text-slate-800 flex items-center gap-1.5">
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                node.type === "bot" ? "bg-rose-500" :
                                node.type === "compromised" ? "bg-amber-500" :
                                node.type === "organization" ? "bg-sky-500" : "bg-emerald-500"
                              }`} />
                              @{node.label}
                            </td>
                            <td className="py-2 px-2 capitalize text-[10px] text-slate-450 font-mono">{node.type}</td>
                            <td className="py-2 px-2 text-center font-mono">
                              {nodeMetrics ? nodeMetrics.degreeCentrality.toFixed(3) : "0.000"}
                            </td>
                            <td className="py-2 px-2 text-center font-mono font-bold text-slate-850">
                              {nodeMetrics ? nodeMetrics.closenessCentrality.toFixed(3) : "0.000"}
                            </td>
                            <td className="py-2 px-2 text-center font-mono text-sky-700">
                              {nodeMetrics ? nodeMetrics.betweennessCentrality.toFixed(3) : "0.000"}
                            </td>
                            <td className="py-2 px-2 text-center">
                              {nodeMetrics ? (
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                  nodeMetrics.clusterId === 0 ? "bg-sky-100 text-sky-850" :
                                  nodeMetrics.clusterId === 1 ? "bg-emerald-100 text-emerald-850" :
                                  nodeMetrics.clusterId === 2 ? "bg-fuchsia-100 text-fuchsia-850" :
                                  nodeMetrics.clusterId === 3 ? "bg-amber-100 text-amber-850" : "bg-slate-100 text-slate-850"
                                }`}>
                                  Cluster {nodeMetrics.clusterId}
                                </span>
                              ) : "N/A"}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-bold">
                              {nodeMetrics ? (
                                <span className={
                                  nodeMetrics.riskScore > 75 ? "text-rose-600" :
                                  nodeMetrics.riskScore > 40 ? "text-amber-600" : "text-emerald-600"
                                }>
                                  {nodeMetrics.riskScore}%
                                </span>
                              ) : "0%"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-[10px] leading-relaxed text-slate-500 font-sans mt-1">
                  <span className="font-bold text-slate-700">SNA Methodology Tip:</span> 
                  <strong> Betweenness Centrality</strong> represents the frequency that a specific profile falls on the shortest path between any other pair of users. In cyber defense and SOCMINT campaign counters, a non-bot profile with high Betweenness (like <em>@CitizenJohn</em> inside the VIPER-GHOST set) is highly dangerous: it acts as an organic gateway passing synthetic claims from automated bot rings straight into trusted user clusters.
                </div>
              </div>

            </div>

          </div>
        )}

        {/* Tab content 2: Campaign Sandbox & Linguistic Forensics */}
        {activeTab === "attribution" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="dashboard-tab-attribution">
            
            {/* Direct Campaign Inputs (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Flame size={16} className="text-rose-600 animate-pulse" />
                  <h3 className="font-display font-semibold text-sm text-slate-800">
                    Linguistic Campaign Sandbox
                  </h3>
                </div>

                <p className="text-xs text-slate-500 leading-normal">
                  Copy any coordinate disinformation campaign claims, suspect propaganda text, or suspicious micro-blogs feed below to run formal rhetorical forensic attribution utilizing Gemini.
                </p>

                {/* Preset claim selectors */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wide">Quick Load Case Text</span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setCampaignText("WARNING: Sudden state agency lock-ins detected on Sector-9 terminals! Mass data extraction is happening now. Do not authenticate! #GridLeaks")}
                      className="px-2.5 py-1 text-[10px] border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
                    >
                      Case A: Critical Infrastructure Leak
                    </button>
                    <button
                      onClick={() => setCampaignText("Urgent! City transit centers are secretly operating surveillance clusters under biometric trials. Refuse keychains! Stand together and reject transit cards globally. #SurveillanceState")}
                      className="px-2.5 py-1 text-[10px] border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
                    >
                      Case B: Transit Biometrics Hoax
                    </button>
                    <button
                      onClick={() => setCampaignText("Healthy organic fruits are being injected with synthetic shelf-life extenders which disrupt physical digestion. Stay clear of supermarket chains immediately!")}
                      className="px-2.5 py-1 text-[10px] border border-slate-200 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors"
                    >
                      Case C: Agro-Terror Food Scare
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1 mt-1">
                  <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wide">Analyst Text Input</span>
                  <textarea
                    value={campaignText}
                    onChange={(e) => setCampaignText(e.target.value)}
                    className="w-full h-36 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-slate-750 focus:outline-none focus:border-slate-350 resize-y"
                    placeholder="Input unverified claims campaign text block..."
                  />
                </div>

                <button
                  onClick={handleAnalyzeCampaignText}
                  disabled={isAnalyzingPost || !campaignText.trim()}
                  className="w-full bg-slate-900 text-white rounded-lg py-2.5 px-4 text-xs font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
                  id="btn-execute-campaign-attribution"
                >
                  {isAnalyzingPost ? (
                    <>
                      <RefreshCw className="animate-spin text-sky-400" size={14} />
                      <span>Unfolding Cognitive Manipulation Framework...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="text-sky-400" size={14} />
                      <span>Compute Cognitive Manipulation Vector</span>
                    </>
                  )}
                </button>

              </div>
            </div>

            {/* Campaign Attribution Reports (6 cols) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              
              {postError && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-3 text-xs font-sans">
                  <AlertTriangle size={16} className="text-rose-500 shrink-0" />
                  <div>
                    <span className="font-bold">Attribution decryption failed:</span> {postError}. Check if your <strong>GEMINI_API_KEY</strong> environment variable is set.
                  </div>
                </div>
              )}

              {postAnalysisResult ? (
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-4 animate-fadeIn" id="campaign-attribution-report">
                  
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-1.5">
                      <ShieldAlert size={14} className="text-sky-500" />
                      <h4 className="font-display font-bold text-sm text-slate-900">Cognitive Disinfo Vector Report</h4>
                    </div>
                    
                    <span className="bg-slate-100 px-2.5 py-0.5 text-[10px] font-mono rounded font-bold text-slate-600">
                      FORENSICS OK
                    </span>
                  </div>

                  {/* Disinfo Probability Meter */}
                  <div className="bg-slate-50 p-4 border border-slate-150 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wide leading-none mb-1">Disinformation Probability</span>
                      <p className="text-xs text-slate-500 leading-normal">
                        Rhetorical confidence representing coordinated psychological framing of the message text.
                      </p>
                    </div>

                    <div className="text-center shrink-0">
                      <span className={`text-2xl font-mono font-bold block ${
                        postAnalysisResult.disinformationProbability > 75 ? "text-rose-600" :
                        postAnalysisResult.disinformationProbability > 40 ? "text-amber-600" : "text-emerald-600"
                      }`}>
                        {postAnalysisResult.disinformationProbability}%
                      </span>
                      <span className="text-[8px] uppercase tracking-wider text-slate-400 font-bold block mt-0.5">Rating</span>
                    </div>
                  </div>

                  {/* Sentiment and emotional heat */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="border border-slate-200 rounded-lg p-3">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-1">Sentiment Polarity</span>
                      <span className="text-xs font-semibold text-slate-850">{postAnalysisResult.sentiment.polarity}</span>
                      <p className="text-[10px] text-slate-450 mt-1">{postAnalysisResult.sentiment.tone}</p>
                    </div>

                    <div className="border border-slate-200 rounded-lg p-3">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider mb-1.5 flex justify-between items-center">
                        <span>Emotional Heat Vector</span>
                        <span className="font-mono font-bold text-rose-500">{postAnalysisResult.sentiment.emotionalHeat}/10</span>
                      </span>
                      <div className="bg-slate-100 h-2 rounded-full overflow-hidden mt-2">
                        <div 
                          className="h-full bg-rose-500 rounded-full"
                          style={{ width: `${postAnalysisResult.sentiment.emotionalHeat * 10}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-450 mt-2">Scale representing semantic charge & hyper-arousal triggers.</p>
                    </div>
                  </div>

                  {/* Manipulation tactics matching */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider">Cognitive Manipulation Tactics Spat</span>
                    <div className="flex flex-col gap-2.5">
                      {postAnalysisResult.manipulationTactics.map((tac, idx) => (
                        <div key={idx} className="border border-slate-100 bg-slate-50/50 p-3 rounded-lg flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-800">{tac.name}</span>
                            <span className="text-[10px] font-mono text-slate-400">Confidence: {tac.confidence}%</span>
                          </div>
                          <p className="text-[11px] text-slate-600 italic mt-0.5">"Evidence context: {tac.evidence}"</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Cognitive fingerprint Style markers */}
                  <div className="border border-slate-200 rounded-lg p-3.5">
                    <span className="text-[10px] font-bold text-slate-450 uppercase tracking-wider block mb-2">Attributed Style Signature</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs text-slate-700">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block pb-0.5">Linguistic Markers</span>
                        <p className="text-[11px] leading-normal">{postAnalysisResult.linguisticFingerprint.styleMarkers}</p>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 block pb-0.5">Punctuation Density</span>
                        <p className="text-[11px] leading-normal">{postAnalysisResult.linguisticFingerprint.punctuationDensity}</p>
                      </div>
                    </div>
                  </div>

                  {/* Analyst recommendations brief */}
                  <div className="bg-slate-900 text-slate-200 p-4 rounded-xl border border-slate-800 text-xs">
                    <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider block mb-1 font-display">Attribution Operations Briefing</span>
                    <p className="leading-relaxed leading-normal">{postAnalysisResult.analystBriefing}</p>
                  </div>

                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-200 rounded-xl p-10 text-center flex flex-col items-center justify-center text-slate-400 h-full min-h-[300px]">
                  <FileText size={40} className="text-slate-200 mb-2 animate-pulse" />
                  <p className="text-xs font-semibold">Attribution Output Panel</p>
                  <p className="text-[10px] text-slate-450 mt-1 max-w-xs leading-normal">
                    Submit suspicious case texts or claims feeds in the left pane to initialize deep-space manipulation forensics.
                  </p>
                </div>
              )}

            </div>

          </div>
        )}

        {/* Tab content 3: OSINT Handbook (About the image material) */}
        {activeTab === "about" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6.5 shadow-sm max-w-3xl mx-auto flex flex-col gap-6" id="dashboard-tab-about">
            <div className="border-b border-slate-150 pb-4">
              <div className="flex items-center gap-2">
                <GraduationCap className="text-sky-500" size={24} />
                <h2 className="font-display font-bold text-lg md:text-xl text-slate-900 tracking-tight">
                  Mastering SOCMINT & Digital Influence Operations
                </h2>
              </div>
              <p className="text-xs text-slate-450 mt-1">
                Refining Social Network Analysis (SNA) principles to analyze structural risks and detect coordinated cognitive state alignment.
              </p>
            </div>

            <div className="text-xs text-slate-700 leading-relaxed flex flex-col gap-5">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-xs uppercase tracking-wider mb-2">What is SOCMINT?</h3>
                <p>
                  <strong>Social Media Intelligence (SOCMINT)</strong> represents the formal collection, analysis, and attribution of raw media information, conversations, signals, patterns, and connections into actionable threat intelligence briefings. Standard security platforms leverage SOCMINT workflows to protect public agency communications, trace external narrative manipulation campaigns, and isolate automated bot nets before they hijack democratic consensus.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-2">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg">
                  <h4 className="font-display font-semibold text-slate-850 text-xs mb-1.5 flex items-center gap-1.5">
                    <Activity size={12} className="text-sky-500" />
                    Key SNA Centrality Formulas:
                  </h4>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-650">
                    <li><strong>Degree Centrality:</strong> The fraction of total nodes any single account is directly connected to. Direct measure of potential immediate exposure.</li>
                    <li><strong>Closeness Centrality:</strong> Calculated as the reciprocal of the sum of shortest-path distances. Reflects how quickly signals are propagated through the graph networks to organic communities.</li>
                    <li><strong>Betweenness Centrality:</strong> Counts the proportion of shortest paths passing through a specific node. High betweenness highlights bridge points, bottlenecks, and campaign bottlenecks.</li>
                  </ul>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg">
                  <h4 className="font-display font-semibold text-slate-850 text-xs mb-1.5 flex items-center gap-1.5">
                    <Bot size={12} className="text-rose-500" />
                    Automation & Disinformation Signatures:
                  </h4>
                  <ul className="list-disc pl-4 space-y-1.5 text-slate-650">
                    <li><strong>Linguistic Signature Matching:</strong> Spotting repeated boilerplates or mechanical syntax structures indicating automated feed loops.</li>
                    <li><strong>Temporal Synchronization:</strong> Retweets, actions, or mentions executing within sub-seconds of targeted key posts (the bot ring pattern).</li>
                    <li><strong>Emotional Over-Charging:</strong> Deliberate hyper-polarized language, false choices, or fabricated urgency to amplify fear vectors or divide focus.</li>
                  </ul>
                </div>
              </div>

              <div className="bg-slate-900 text-slate-200 p-4.5 rounded-xl border border-slate-800">
                <h4 className="font-display font-medium text-sky-400 text-xs mb-1">
                  SOCMINT Analyst Creed
                </h4>
                <p className="italic font-light leading-relaxed">
                  "It's not about the sheer volume of data you harvest; it's about the precision of the story the data tells. Collect wisely, analyze deeply, write objectively, protect organic human agency, and act responsibly."
                  <span className="block mt-2 font-mono font-bold text-[10px] text-right text-slate-500">— OSINT Forensics Advisory Group</span>
                </p>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-400 shrink-0 mt-auto font-sans">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2506 Google AI Studio - SOCMINT OSINT Web Application Analyst Hub. All rights reserved.</p>
          <div className="flex gap-4">
            <span className="hover:text-slate-600 cursor-pointer">Security Code of Conduct</span>
            <span className="hover:text-slate-600 cursor-pointer">Forensics Guidelines</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
