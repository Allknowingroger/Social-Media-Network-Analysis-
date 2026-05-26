export interface NetworkNode {
  id: string;
  label: string;
  type: "user" | "bot" | "organization" | "compromised";
  followers: number;
  following: number;
  postsCount: number;
  coordinationScore: number; // 0 to 100
  suspicionDetails: string;
  isQuarantined?: boolean;
  
  // physics variables
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number;
  fy?: number;
  isDraft?: boolean;
}

export interface NetworkEdge {
  id: string;
  source: string; // node ID
  target: string; // node ID
  type: "follows" | "mentions" | "retweets";
  weight: number;
}

export interface GraphMetrics {
  degreeCentrality: number;
  closenessCentrality: number;
  betweennessCentrality: number;
  clusterId: number;
  riskScore: number;
}

export interface ProfileAnalysisResult {
  handle: string;
  trustScore: number;
  linguisticProfile: {
    vocabularyRichness: string;
    stylisticNuances: string;
    punctuationHabits: string;
    sentenceComplexity: string;
  };
  automationSignals: string[];
  influenceTactics: string[];
  coordinationAnalysis: string;
  coordinationRisk: "High" | "Medium" | "Low";
  verdict: string;
}

export interface PostAnalysisResult {
  sentiment: {
    polarity: string;
    tone: string;
    emotionalHeat: number; // 0 to 10
  };
  manipulationTactics: Array<{
    name: string;
    confidence: number;
    evidence: string;
  }>;
  linguisticFingerprint: {
    styleMarkers: string;
    punctuationDensity: string;
    coherenceRating: string;
  };
  disinformationProbability: number;
  analystBriefing: string;
}

export interface CaseStudyStep {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  instructions: string;
  status: "locked" | "active" | "completed";
}
