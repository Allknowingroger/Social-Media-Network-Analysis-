import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
app.use(express.json());

const PORT = 3000;

// Lazy initialization of Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// REST Api for Analysing Social Media Content/Profile
app.post("/api/analyze-content", async (req, res) => {
  try {
    const { handle, content, mode } = req.body;
    
    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: "Content is required for analysis." });
      return;
    }
    
    const ai = getGeminiClient();
    
    let systemInstruction = "";
    let userPrompt = "";
    
    if (mode === "profile") {
      systemInstruction = `You are an expert Social Media Intelligence (SOCMINT) Forensics and OSINT Analyst.
Analyze the provided user feed/profile posts for:
1. Linguistic Signature (vocabulary richness, average sentence structure complexity, stylistic nuances, unique punctuation habits).
2. Bot/Automation Indicators (lack of personal sentiment variation, structural repetitions, temporal posting patterns, repetitive spam-like structure).
3. Digital Influence Tactics (emotional manipulation, coordinated narratives, amplification of high-sentiment trigger terms).
4. Trust Score and Coordination Suspicions (on a scale 0-100, where 100 means fully authentic and organic, 0 means highly automated / artificial bot agent). Give detailed justifications.

Respond STRICTLY in JSON according to this schema:
{
  "handle": "string, echo back the handle analyzed or 'anonymous'",
  "trustScore": "number, 0-100 indicating authenticity/organic score",
  "linguisticProfile": {
    "vocabularyRichness": "string (e.g. High, Medium, Low)",
    "stylisticNuances": "string description",
    "punctuationHabits": "string description",
    "sentenceComplexity": "string description"
  },
  "automationSignals": [
    "array of spotted automation factors, e.g. 'Highly repetitive syntactical boilerplate'"
  ],
  "influenceTactics": [
    "array of influence techniques detected, e.g. 'Hashtag hijacking', 'Emotional hyper-charge'"
  ],
  "coordinationAnalysis": "string analysis of potential coordination",
  "coordinationRisk": "string (High, Medium, Low)",
  "verdict": "string, formal analyst verdict summarizing findings"
}`;

      userPrompt = `Analyze this profile feed with posts:
Handle: @${handle || "AnonymousAgent"}
Feed Data: 
"""
${content}
"""`;
    } else {
      // mode is single post or keyword campaign analysis
      systemInstruction = `You are an expert SOCMINT disinformation and propaganda analyst.
Analyze the provided social media campaign or post text to detect:
1. Forensic Attribution Indicators (lexical patterns, syntactic styles, syntactic markers).
2. Cognitive Manipulation Tactics (hyper-emotional charging, divide-and-conquer rhetoric, logic-fallacies, fake-consensus).
3. Narrative Coherence (is it aligning with typical known automated narrative profiles).
4. Sentiment Vector (polarity, tone, emotional heat).

Respond STRICTLY in JSON according to this schema:
{
  "sentiment": {
    "polarity": "string (e.g., Strongly Polarized, Neutral, Positive, etc.)",
    "tone": "string description",
    "emotionalHeat": "number from 0 to 10"
  },
  "manipulationTactics": [
    {
      "name": "string tactic name (e.g., Emotional Polarization, False Flagging)",
      "confidence": "number from 0 to 100",
      "evidence": "string matching evidence quote from text"
    }
  ],
  "linguisticFingerprint": {
    "styleMarkers": "string description",
    "punctuationDensity": "string (e.g., High overuse of exclamation marks, standard, etc.)",
    "coherenceRating": "string"
  },
  "disinformationProbability": "number, 0 to 100 percentage",
  "analystBriefing": "string, formal detailed analyst briefing"
}`;

      userPrompt = `Analyze the following social media post text/campaign:
Campaign Text:
"""
${content}
"""`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.1,
        responseMimeType: "application/json",
      }
    });

    const jsonText = response.text || "{}";
    const data = JSON.parse(jsonText);
    res.json(data);
  } catch (error: any) {
    console.error("Gemini SOCMINT Analysis Error:", error);
    res.status(500).json({ error: error.message || "An error occurred during Gemini SOCMINT analysis." });
  }
});

// Start function handling dev vs production Vite setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Dynamic import vite so esbuild doesn't struggle bundling it
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SOCMINT Analyzer Server running on http://localhost:${PORT}`);
  });
}

startServer();
