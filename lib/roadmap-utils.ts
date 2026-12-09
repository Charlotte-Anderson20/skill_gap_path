
export type RoadmapNode = {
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

export type Roadmap = {
  summary: string;
  nodes: RoadmapNode[];
  edges: string[][];
};

export function parseJsonOutput(text: string): any {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1 || end <= start) {
      throw new Error("Gemini did not return valid JSON.");
    }

    return JSON.parse(cleaned.slice(start, end + 1));
  }
}

export function validateRoadmap(data: any): Roadmap {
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
