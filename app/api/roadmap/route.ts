import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type RoadmapNode = {
  id: string;
  type: "current" | "gap" | "project";
  title: string;
  description: string;
  category: string;
  duration: string;
  position: { x: number; y: number };
};

const demo = (role: string, skills: string[]) => ({
  summary: `A practical path toward ${role}, building on ${skills.length ? skills.join(", ") : "your starting point"}.`,
  nodes: [
    { id:"current", type:"current" as const, title:"Your current toolkit", description:skills.length ? skills.join(" · ") : "Starting point — add skills as you learn", category:"Foundation", duration:"Already have", position:{x:0,y:150} },
    { id:"fundamentals", type:"gap" as const, title:"Core foundations", description:"Strengthen the fundamentals and learn the concepts used every day in this role.", category:"Skill gap", duration:"1–2 weeks", position:{x:300,y:40} },
    { id:"tools", type:"gap" as const, title:"Role-specific tools", description:"Get comfortable with the key tools, workflows and professional terminology.", category:"Skill gap", duration:"2–3 weeks", position:{x:300,y:270} },
    { id:"build1", type:"project" as const, title:"Guided mini project", description:"Create a small, focused project that applies your new foundations.", category:"Project", duration:"1 week", position:{x:620,y:40} },
    { id:"advanced", type:"gap" as const, title:"Advanced practice", description:"Explore accessibility, quality, collaboration and real-world constraints.", category:"Skill gap", duration:"2–3 weeks", position:{x:620,y:270} },
    { id:"portfolio", type:"project" as const, title:"Portfolio-ready project", description:"Build and document a polished end-to-end project. Explain your decisions and trade-offs.", category:"Milestone", duration:"2–4 weeks", position:{x:940,y:150} }
  ],
  edges:[["current","fundamentals"],["current","tools"],["fundamentals","build1"],["tools","advanced"],["build1","portfolio"],["advanced","portfolio"]]
});

function parseJsonOutput(text: string) {
  const cleaned = text.trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  return JSON.parse(cleaned);
}

function getInteractionText(payload: any): string {
  // Interactions API returns generated text in a model_output step.
  const steps = Array.isArray(payload?.steps) ? payload.steps : [];
  const modelOutput = steps.filter((step: any) => step?.type === "model_output");
  const texts = modelOutput.flatMap((step: any) =>
    Array.isArray(step?.content)
      ? step.content.filter((part: any) => part?.type === "text" && typeof part?.text === "string").map((part: any) => part.text)
      : []
  );
  if (texts.length) return texts.join("\n");

  // Defensive fallback for compatible response variants.
  if (typeof payload?.output_text === "string") return payload.output_text;
  throw new Error("Gemini returned an empty response. Please try again.");
}

export async function POST(req: NextRequest) {
  try {
    const { role, skills } = await req.json();
    if (!role || !Array.isArray(skills)) {
      return NextResponse.json({ error:"Please provide a target role and skills." }, { status:400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ ...demo(role, skills), mode:"demo" });
    }

    // Gemini 3.5 Flash-Lite uses Google's Interactions API.
    // Use the bare model ID here (not the legacy "models/" prefix).
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const prompt = `You are a thoughtful career-learning guide. Create a practical learning roadmap for this target role: ${role}.
The user's existing skills are: ${skills.join(", ") || "Not specified"}.
Recommendations are learning guidance, never guarantees of employment.

Return ONLY a valid JSON object with these keys: "summary", "nodes", and "edges".
Create 5-8 nodes in a directed acyclic learning graph. Each node must contain:
- id: unique short string
- type: exactly "current", "gap", or "project"
- title: concise title
- description: actionable explanation
- category: short label
- duration: realistic estimate
- position: object with numeric x and y
Use x positions around 0, 300, 620, 940 and y positions around 40, 150, 270. Include one current node, several gap nodes, and at least two project nodes.
"edges" must be an array of [sourceId, targetId] pairs that reference existing node IDs.
Do not include markdown fences or text outside the JSON object.`;

    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        model,
        input: prompt,
        store: false
      })
    });

    const payload = await response.json();
    if (!response.ok) {
      const message = payload?.error?.message || `Gemini request failed (${response.status}).`;
      return NextResponse.json({ error:message }, { status:response.status });
    }

    const generatedText = getInteractionText(payload);
    const parsed = parseJsonOutput(generatedText) as {
      summary?: string;
      nodes?: RoadmapNode[];
      edges?: string[][];
    };

    if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges) || typeof parsed.summary !== "string") {
      throw new Error("Gemini returned an invalid roadmap structure. Please try again.");
    }

    const validNodes = parsed.nodes.filter((node) =>
      node &&
      typeof node.id === "string" &&
      ["current","gap","project"].includes(node.type) &&
      typeof node.title === "string" &&
      typeof node.description === "string" &&
      node.position &&
      Number.isFinite(node.position.x) &&
      Number.isFinite(node.position.y)
    );
    const validIds = new Set(validNodes.map((node) => node.id));
    const validEdges = parsed.edges
      .filter((edge) => Array.isArray(edge) && edge.length >= 2 && validIds.has(edge[0]) && validIds.has(edge[1]))
      .map((edge) => [edge[0], edge[1]]);

    if (!validNodes.length) throw new Error("Gemini did not return any usable roadmap nodes.");

    return NextResponse.json({
      summary: parsed.summary,
      nodes: validNodes,
      edges: validEdges,
      mode:"ai"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to generate roadmap.";
    return NextResponse.json({ error:message }, { status:500 });
  }
}
