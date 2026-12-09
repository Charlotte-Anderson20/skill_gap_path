
import { describe, it, expect, afterEach } from "vitest";
import { POST } from "./route";

import {
  parseJsonOutput,
  validateRoadmap,
} from "../../../lib/roadmap-utils";

describe("parseJsonOutput", () => {
  it("parses valid JSON", () => {
    const input = '{"summary":"Test roadmap","nodes":[],"edges":[]}';

    expect(parseJsonOutput(input)).toEqual({
      summary: "Test roadmap",
      nodes: [],
      edges: [],
    });
  });

  it("parses JSON inside Markdown code fences", () => {
    const input = `
\`\`\`json
{
  "summary": "Test roadmap",
  "nodes": [],
  "edges": []
}
\`\`\`
`;

    expect(parseJsonOutput(input).summary).toBe("Test roadmap");
  });

  it("extracts JSON when extra text surrounds it", () => {
    const input = `
Here is your roadmap:
{"summary":"Extracted roadmap","nodes":[],"edges":[]}
Hope this helps!
`;

    expect(parseJsonOutput(input).summary).toBe(
      "Extracted roadmap"
    );
  });

  it("throws an error when JSON is invalid", () => {
    expect(() => parseJsonOutput("This is not JSON")).toThrow(
      "Gemini did not return valid JSON."
    );
  });
});

describe("validateRoadmap", () => {
  const validRoadmap = {
    summary: "A test learning roadmap",
    nodes: [
      {
        id: "current",
        type: "current",
        title: "Current skills",
        description: "Your existing skills",
        category: "Foundation",
        duration: "Already have",
        position: { x: 0, y: 150 },
      },
      {
        id: "fundamentals",
        type: "gap",
        title: "Core foundations",
        description: "Learn the fundamentals",
        category: "Skill gap",
        duration: "2 weeks",
        position: { x: 300, y: 40 },
      },
      {
        id: "project",
        type: "project",
        title: "Mini project",
        description: "Build a small project",
        category: "Project",
        duration: "1 week",
        position: { x: 620, y: 150 },
      },
    ],
    edges: [
      ["current", "fundamentals"],
      ["fundamentals", "project"],
    ],
  };

  it("accepts a valid roadmap", () => {
    const result = validateRoadmap(validRoadmap);

    expect(result.summary).toBe("A test learning roadmap");
    expect(result.nodes).toHaveLength(3);
    expect(result.edges).toHaveLength(2);
  });

  it("rejects a missing summary", () => {
    const invalid = {
      ...validRoadmap,
      summary: undefined,
    };

    expect(() => validateRoadmap(invalid)).toThrow(
      "Invalid roadmap structure returned by Gemini."
    );
  });

  it("rejects missing nodes or edges", () => {
    expect(() =>
      validateRoadmap({
        summary: "Test",
        nodes: [],
      })
    ).toThrow("Invalid roadmap structure returned by Gemini.");
  });

  it("rejects a roadmap with fewer than two valid nodes", () => {
    const invalid = {
      summary: "Incomplete roadmap",
      nodes: [validRoadmap.nodes[0]],
      edges: [],
    };

    expect(() => validateRoadmap(invalid)).toThrow(
      "Gemini returned insufficient roadmap nodes."
    );
  });

  it("filters out invalid nodes", () => {
    const input = {
      ...validRoadmap,
      nodes: [
        ...validRoadmap.nodes,
        {
          id: "invalid",
          type: "unknown",
          title: "Invalid node",
          description: "Should be filtered",
          position: { x: 100, y: 100 },
        },
      ],
    };

    const result = validateRoadmap(input);

    expect(result.nodes).toHaveLength(3);
    expect(
      result.nodes.some((node) => node.id === "invalid")
    ).toBe(false);
  });

  it("filters edges that reference nonexistent nodes", () => {
    const input = {
      ...validRoadmap,
      edges: [
        ["current", "fundamentals"],
        ["current", "missing-node"],
      ],
    };

    const result = validateRoadmap(input);

    expect(result.edges).toEqual([
      ["current", "fundamentals"],
    ]);
  });

  it("filters self-referencing edges", () => {
    const input = {
      ...validRoadmap,
      edges: [
        ["current", "current"],
        ["current", "fundamentals"],
      ],
    };

    const result = validateRoadmap(input);

    expect(result.edges).toEqual([
      ["current", "fundamentals"],
    ]);
  });
});

describe("POST /api/roadmap", () => {
  const originalApiKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  });

  function createRequest(body) {
    return new Request("http://localhost/api/roadmap", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  it("returns a demo roadmap when no API key is configured", async () => {
    delete process.env.GEMINI_API_KEY;

    const request = createRequest({
      role: "Frontend Developer",
      skills: ["HTML", "CSS", "JavaScript"],
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.mode).toBe("demo");
    expect(data.summary).toContain("Frontend Developer");
    expect(data.nodes.length).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(data.edges)).toBe(true);
  });

  it("returns 400 when the target role is missing", async () => {
    const request = createRequest({
      skills: ["HTML", "CSS"],
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe(
      "Please provide a target role and skills."
    );
  });

  it("returns 400 when skills are missing", async () => {
    const request = createRequest({
      role: "Frontend Developer",
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe(
      "Please provide a target role and skills."
    );
  });

  it("returns 400 when the target role is too long", async () => {
    const request = createRequest({
      role: "A".repeat(151),
      skills: ["HTML", "CSS"],
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe("Target role is too long.");
  });

  it("accepts an empty skills array", async () => {
    delete process.env.GEMINI_API_KEY;

    const request = createRequest({
      role: "Web Developer",
      skills: [],
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.mode).toBe("demo");
    expect(data.summary).toContain("Web Developer");
  });
});
