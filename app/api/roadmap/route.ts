
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type RoadmapNode = {
  id: string;
  type: "current" | "gap" | "project";
  title: string;
  description: string;
  category: string;
  duration: string;
  position: {
    x: number;
    y: number;
  };
};

type Roadmap = {
  summary: string;
  nodes: RoadmapNode[];
  edges: string[][];
};

const demo = (role: string, skills: string[]): Roadmap => ({
  summary: `A practical learning path toward ${role}, building on ${
    skills.length ? skills.join(", ") : "your starting point"
  }.`,
  nodes: [
    {
      id: "current",
      type: "current",
      title: "Your current toolkit",
      description: skills.length
        ? skills.join(" · ")
        : "Starting point — add skills as you learn.",
      category: "Foundation",
      duration: "Already have",
      position: { x: 0, y: 150 },
    },
    {
      id: "fundamentals",
      type: "gap",
      title: "Core foundations",
      description:
        "Strengthen the fundamentals and learn the concepts used every day in this role.",
      category: "Skill gap",
      duration: "1–2 weeks",
      position: { x: 300, y: 40 },
    },
    {
      id: "tools",
      type: "gap",
      title: "Role-specific tools",
      description:
        "Get comfortable with the key tools, workflows and professional terminology.",
      category: "Skill gap",
      duration: "2–3 weeks",
      position: { x: 300, y: 270 },
    },
    {
      id: "build1",
      type: "project",
      title: "Guided mini project",
      description:
        "Create a small, focused project that applies your new foundations.",
      category: "Project",
      duration: "1 week",
      position: { x: 620, y: 40 },
    },
    {
      id: "advanced",
      type: "gap",
      title: "Advanced practice",
      description:
        "Explore accessibility, quality, collaboration and real-world constraints.",
      category: "Skill gap",
      duration: "2–3 weeks",
      position: { x: 620, y: 270 },
    },
    {
      id: "portfolio",
      type: "project",
      title: "Portfolio-ready project",
      description:
        "Build and document a polished end-to-end project. Explain your decisions and trade-offs.",
      category: "Milestone",
      duration: "2–4 weeks",
      position: { x: 940, y: 150 },
    },
  ],
  edges: [
    ["current", "fundamentals"],
    ["current", "tools"],
    ["fundamentals", "build1"],
    ["tools", "advanced"],
    ["build1", "portfolio"],
    ["advanced", "portfolio"],
  ],
});

export function parseJsonOutput(text: string): any {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Try extracting JSON if Gemini adds extra text.
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("Gemini did not return valid JSON.");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

function getInteractionText(payload: any): string {
  const steps = Array.isArray(payload?.steps)
    ? payload.steps
    : [];

  const texts = steps.flatMap((step: any) => {
    if (step?.type !== "model_output") return [];

    if (!Array.isArray(step.content)) return [];

    return step.content
      .filter(
        (part: any) =>
          part?.type === "text" &&
          typeof part.text === "string"
      )
      .map((part: any) => part.text);
  });

  if (texts.length) {
    return texts.join("\n");
  }

  if (typeof payload?.output_text === "string") {
    return payload.output_text;
  }

  throw new Error("Gemini returned an empty response.");
}

export function validateRoadmap(data: any): Roadmap  {
  if (
    !data ||
    typeof data.summary !== "string" ||
    !Array.isArray(data.nodes) ||
    !Array.isArray(data.edges)
  ) {
    throw new Error("Invalid roadmap structure returned by Gemini.");
  }

  const validNodes: RoadmapNode[] = data.nodes.filter(
    (node: any) =>
      node &&
      typeof node.id === "string" &&
      ["current", "gap", "project"].includes(node.type) &&
      typeof node.title === "string" &&
      typeof node.description === "string" &&
      node.position &&
      Number.isFinite(node.position.x) &&
      Number.isFinite(node.position.y)
  );

  const validIds = new Set(validNodes.map((node) => node.id));

  const validEdges: string[][] = data.edges
    .filter(
      (edge: any) =>
        Array.isArray(edge) &&
        edge.length === 2 &&
        typeof edge[0] === "string" &&
        typeof edge[1] === "string" &&
        validIds.has(edge[0]) &&
        validIds.has(edge[1]) &&
        edge[0] !== edge[1]
    )
    .map((edge: string[]) => [edge[0], edge[1]]);

  if (validNodes.length < 2) {
    throw new Error("Gemini returned insufficient roadmap nodes.");
  }

  return {
    summary: data.summary,
    nodes: validNodes,
    edges: validEdges,
  };
}

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getRetryDelay(response: Response, attempt: number) {
  const retryAfter = response.headers.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);

    if (Number.isFinite(seconds)) {
      return Math.min(seconds * 1000, 10000);
    }
  }

  return Math.min(1000 * 2 ** attempt, 8000);
}

async function generateWithGemini(
  apiKey: string,
  prompt: string
): Promise<{ roadmap: Roadmap; model: string }> {
  const primaryModel =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

  // Try the configured model first, then fallback models.
 const models = Array.from(
  new Set([
    primaryModel,
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
  ])
);
  let lastError = "Unable to generate roadmap.";

  for (const model of models) {
    // Retry temporary server errors and rate limits.
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/interactions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
              model,
              input: prompt,
              store: false,
            }),
            signal: AbortSignal.timeout(45000),
          }
        );

        const payload = await response.json().catch(() => ({}));

        if (!response.ok) {
          const message =
            payload?.error?.message ||
            `Gemini request failed (${response.status}).`;

          lastError = message;

          const temporaryError = [
            429,
            500,
            502,
            503,
            504,
          ].includes(response.status);

          if (temporaryError && attempt < 2) {
            await sleep(getRetryDelay(response, attempt));
            continue;
          }

          // Try the next model if this model is unavailable.
          break;
        }

        const generatedText = getInteractionText(payload);
        const parsed = parseJsonOutput(generatedText);
        const roadmap = validateRoadmap(parsed);

        return {
          roadmap,
          model,
        };
      } catch (error) {
        lastError =
          error instanceof Error
            ? error.message
            : "Unknown Gemini error.";

        if (attempt < 2) {
          await sleep(1000 * 2 ** attempt);
          continue;
        }
      }
    }
  }

  throw new Error(lastError);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const role =
      typeof body?.role === "string" ? body.role.trim() : "";

    const skills = Array.isArray(body?.skills)
      ? body.skills
          .filter((skill: unknown) => typeof skill === "string")
          .map((skill: string) => skill.trim())
          .filter(Boolean)
          .slice(0, 30)
      : null;

    if (!role || !skills) {
      return NextResponse.json(
        {
          error: "Please provide a target role and skills.",
        },
        { status: 400 }
      );
    }

    if (role.length > 150) {
      return NextResponse.json(
        { error: "Target role is too long." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Demo mode when no API key is configured.
    if (!apiKey) {
      return NextResponse.json({
        ...demo(role, skills),
        mode: "demo",
      });
    }

    const prompt = `
You are an expert career-learning advisor.

Create a practical, personalized learning roadmap for this target role:
${role}

The user's existing skills:
${skills.length ? skills.join(", ") : "Not specified"}

Your task:
1. Identify the most important missing skills.
2. Recommend practical learning steps.
3. Include hands-on projects.
4. Progress from beginner foundations to job-ready portfolio work.
5. Make the roadmap realistic and actionable.

Return ONLY a valid JSON object.

Required structure:
{
  "summary": "A short personalized roadmap summary",
  "nodes": [
    {
      "id": "unique-id",
      "type": "current",
      "title": "Short title",
      "description": "Actionable explanation",
      "category": "Foundation",
      "duration": "1-2 weeks",
      "position": {
        "x": 0,
        "y": 150
      }
    }
  ],
  "edges": [
    ["source-id", "target-id"]
  ]
}

Rules:
- Generate 5 to 8 nodes.
- Include exactly one current node.
- Include several gap nodes.
- Include at least two project nodes.
- Node types must be "current", "gap", or "project".
- Every node must have a unique ID.
- Every edge must reference existing node IDs.
- The graph must be directed and acyclic.
- Use x positions around 0, 300, 620, 940.
- Use y positions around 40, 150, 270.
- Use realistic learning durations.
- Keep descriptions concise but useful.
- Do not include markdown fences.
- Do not include explanations outside the JSON.
- Recommendations are learning guidance, not employment guarantees.
`;

    try {
      const result = await generateWithGemini(apiKey, prompt);

      return NextResponse.json({
        ...result.roadmap,
        mode: "ai",
      });
    } catch (error) {
      console.error(
        "Gemini roadmap generation failed:",
        error
      );

      // Keep the application working even if Gemini is unavailable.
      return NextResponse.json({
        ...demo(role, skills),
        mode: "demo",
        warning:
          "AI is temporarily busy. A demo roadmap is being displayed instead. Please try again later.",
      });
    }
  } catch (error) {
    console.error("Roadmap API error:", error);

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate roadmap.",
      },
      { status: 500 }
    );
  }
}
