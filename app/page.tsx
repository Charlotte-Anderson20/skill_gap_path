"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleHelp,
  Code2,
  Compass,
  GraduationCap,
  Lightbulb,
  Menu,
  Plus,
  Search,
  Sparkles,
  Target,
  WandSparkles,
  X,
} from "lucide-react";

import type { RoadmapNode } from "@/components/Roadmap";

const Roadmap = dynamic(() => import("@/components/Roadmap"), {
  ssr: false,
  loading: () => (
    <div className="graph-loading">Preparing your learning map…</div>
  ),
});

const roles = [
  "Frontend Developer",
  "UI/UX Designer",
  "Data Analyst",
  "AI Engineer",
  "Backend Developer",
  "Product Designer",
  "Full-stack Developer",
  "Cybersecurity Analyst",
];

type Plan = {
  summary: string;
  nodes: RoadmapNode[];
  edges: string[][];
  mode?: "ai" | "demo";
};

export default function Home() {
  const [role, setRole] = useState("Frontend Developer");
  const [skills, setSkills] = useState(["HTML & CSS", "JavaScript", "Figma"]);
  const [skillInput, setSkillInput] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const [selected, setSelected] = useState<RoadmapNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  // Close the detail drawer when Escape is pressed
  useEffect(() => {
    if (!selected) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selected]);

  const addSkill = () => {
    const s = skillInput.trim();

    if (s && !skills.some((x) => x.toLowerCase() === s.toLowerCase())) {
      setSkills([...skills, s]);
    }

    setSkillInput("");
  };

  const generate = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/roadmap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role, skills }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      setPlan(data);
      setCompleted([]);
      setSelected(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not create your roadmap."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggle = useCallback(
    (id: string) =>
      setCompleted((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      ),
    []
  );

  const progress = plan?.nodes.length
    ? Math.round(
        (completed.length /
          Math.max(1, plan.nodes.filter((n) => n.type !== "current").length)) *
          100
      )
    : 0;

  const milestones =
    plan?.nodes.filter((n) => n.type !== "current").length || 0;

  return (
    <main className="app">
      {/* MOBILE BACKDROP */}
      {mobileMenu && (
        <div
          className="mobile-backdrop"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation menu"
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <Compass size={21} />
          </div>
          <span>
            pathfinder<span className="brand-dot">.</span>
          </span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav aria-label="Main navigation">
          <button
            type="button"
            className="nav-item active"
            aria-current="page"
            onClick={() => setMobileMenu(false)}
          >
            <Target size={18} />
            Skill roadmap
          </button>

          <button
            type="button"
            className="nav-item"
            aria-disabled="true"
            onClick={() => setMobileMenu(false)}
          >
            <BookOpen size={18} />
            Learning library
            <span className="soon">Soon</span>
          </button>

          <button
            type="button"
            className="nav-item"
            aria-disabled="true"
            onClick={() => setMobileMenu(false)}
          >
            <BriefcaseBusiness size={18} />
            Career insights
            <span className="soon">Soon</span>
          </button>
        </nav>

        <div className="side-card">
          <div className="side-card-icon">
            <Lightbulb size={18} />
          </div>
          <strong>Small steps, big growth.</strong>
          <p>Build skills through focused learning and hands-on projects.</p>
        </div>

        <div className="sidebar-bottom">
          <div className="avatar">JD</div>
          <div>
            <strong>My learning space</strong>
            <span>Personal workspace</span>
          </div>
          <ChevronDown size={16} />
        </div>
      </aside>

      {/* MAIN AREA */}
      <section className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenu}
          >
            {mobileMenu ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="crumb">
            Workspace <span>/</span> <b>Skill roadmap</b>
          </div>

          <div className="top-actions">
            <button className="icon-button" aria-label="Search">
              <Search size={18} />
            </button>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={18} />
              <i />
            </button>

            <div className="top-avatar">JD</div>
          </div>
        </header>

        <div className="content">
          {/* WELCOME */}
          <div className="welcome-row">
            <div>
              <div className="eyebrow">
                <Sparkles size={14} />
                YOUR NEXT CHAPTER STARTS HERE
              </div>

              <h1>
                Find your path<span>.</span>
              </h1>

              <p className="subtitle">
                Turn the skills you have into the skills you need — one step at
                a time.
              </p>
            </div>

            <div className="date-pill">
              <span className="live-dot" />
              Your growth journey
            </div>
          </div>

          {/* BUILDER GRID */}
          <div className="builder-grid">
            {/* SETUP PANEL */}
            <section className="panel setup-panel">
              <div className="panel-heading">
                <div className="heading-icon violet">
                  <Target size={18} />
                </div>

                <div>
                  <h2>Build your roadmap</h2>
                  <p>Tell us where you want to go.</p>
                </div>

                <span className="step-tag">01</span>
              </div>

              <label className="field-label">TARGET ROLE</label>

              <div className="select-wrap">
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  {roles.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
                <ChevronDown size={17} />
              </div>

              <div className="field-row">
                <label className="field-label">SKILLS YOU ALREADY HAVE</label>
                <span className="optional">Be honest — every skill counts</span>
              </div>

              <div className="skill-list">
                {skills.map((s) => (
                  <span className="skill-chip" key={s}>
                    {s}
                    <button
                      aria-label={`Remove ${s}`}
                      onClick={() => setSkills(skills.filter((x) => x !== s))}
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}

                {!skills.length && (
                  <span className="empty-skills">
                    Add a skill to get started
                  </span>
                )}
              </div>

              <div className="add-skill">
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addSkill())
                  }
                  placeholder="e.g. React, SQL, wireframing…"
                />

                <button onClick={addSkill} aria-label="Add skill">
                  <Plus size={17} />
                </button>
              </div>

              <button
                className="generate-button"
                onClick={generate}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Building your path…
                  </>
                ) : (
                  <>
                    <WandSparkles size={17} />
                    Generate my learning path
                    <ArrowRight size={17} />
                  </>
                )}
              </button>

              {error && <p className="error-text">{error}</p>}

              <p className="privacy-note">
                <span>
                  <Check size={12} />
                </span>
                Your skills stay private to your workspace.
              </p>
            </section>

            {/* SNAPSHOT PANEL */}
            <section className="panel snapshot-panel">
              <div className="panel-heading">
                <div className="heading-icon peach">
                  <GraduationCap size={19} />
                </div>

                <div>
                  <h2>Your growth snapshot</h2>
                  <p>A little progress adds up.</p>
                </div>
              </div>

              <div className="snapshot-hero">
                <div>
                  <span className="snapshot-label">YOUR TARGET</span>
                  <h3>{role}</h3>
                  <p>{skills.length} skills in your toolkit</p>
                </div>

                <div className="target-orb">
                  <Target size={26} />
                </div>
              </div>

              <div className="snapshot-stats">
                <div>
                  <span className="stat-icon lavender">
                    <BookOpen size={16} />
                  </span>
                  <strong>{milestones || "—"}</strong>
                  <small>Learning steps</small>
                </div>

                <div>
                  <span className="stat-icon mint">
                    <Check size={16} />
                  </span>
                  <strong>{completed.length}</strong>
                  <small>Completed</small>
                </div>

                <div>
                  <span className="stat-icon peach-bg">
                    <Sparkles size={16} />
                  </span>
                  <strong>{progress}%</strong>
                  <small>Progress</small>
                </div>
              </div>

              <div className="progress-block">
                <div className="progress-copy">
                  <span>Roadmap progress</span>
                  <b>{progress}%</b>
                </div>

                <div className="progress-track">
                  <div style={{ width: `${progress}%` }} />
                </div>
              </div>

              <div className="snapshot-foot">
                <span className="sparkle-small">
                  <Sparkles size={14} />
                </span>
                {plan
                  ? "Your learning path is ready to explore."
                  : "Your personalized path is one click away."}
              </div>
            </section>
          </div>

          {/* ROADMAP */}
          <section className="roadmap-section">
            <div className="roadmap-heading">
              <div>
                <div className="eyebrow">
                  <WandSparkles size={14} />
                  YOUR PERSONALIZED MAP
                </div>

                <h2>
                  From here to <span>what’s next</span>
                </h2>

                <p>
                  {plan
                    ? plan.summary
                    : "Your learning journey will appear here, connecting what you know to what you’ll learn next."}
                </p>
              </div>

              <div className="map-actions">
                <span
                  className={`mode-pill ${
                    plan?.mode === "ai" ? "ai" : "sample"
                  }`}
                >
                  <span />
                  {plan?.mode === "ai"
                    ? "AI generated"
                    : plan
                    ? "Sample roadmap"
                    : "Awaiting roadmap"}
                </span>
              </div>
            </div>

            <div className="graph-card">
              {plan ? (
                <>
                  <div className="graph-toolbar">
                    <div className="legend">
                      <span>
                        <i className="legend-dot green" />
                        You know
                      </span>

                      <span>
                        <i className="legend-dot purple" />
                        Skill to build
                      </span>

                      <span>
                        <i className="legend-dot orange" />
                        Project milestone
                      </span>
                    </div>

                    <button
                      className="reset-button"
                      onClick={() => {
                        setCompleted([]);
                        setSelected(null);
                      }}
                    >
                      Reset progress
                    </button>
                  </div>

                  <Roadmap
                    nodes={plan.nodes}
                    edges={plan.edges}
                    completed={completed}
                    onToggle={toggle}
                    onSelect={setSelected}
                  />
                </>
              ) : (
                <div className="empty-map">
                  <div className="empty-illustration">
                    <div className="orbit orbit-one" />
                    <div className="orbit orbit-two" />

                    <div className="center-star">
                      <Sparkles size={28} />
                    </div>

                    <span className="float-node node-a">
                      <Code2 size={16} />
                    </span>

                    <span className="float-node node-b">
                      <BookOpen size={16} />
                    </span>

                    <span className="float-node node-c">
                      <Target size={16} />
                    </span>
                  </div>

                  <h3>Your roadmap is waiting to take shape</h3>

                  <p>
                    Choose a role, add your current skills, and let’s connect
                    the dots.
                  </p>

                  <button onClick={generate} disabled={loading}>
                    {loading ? "Creating your map…" : "Create my roadmap"}
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>

            <div className="disclaimer">
              <CircleHelp size={15} />
              <span>
                Career guidance, not a promise of employment. Use this roadmap
                as a starting point and compare it with current role
                requirements.
              </span>
            </div>
          </section>

          {/* NODE DETAILS */}
          {selected && (
            <div className="detail-backdrop" onClick={() => setSelected(null)}>
              <div
                className="detail-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="detail-title"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  className="detail-close"
                  onClick={() => setSelected(null)}
                  aria-label="Close detail panel"
                >
                  <X size={18} />
                </button>

                <span className={`detail-kicker ${selected.type}`}>
                  {selected.category}
                </span>

                <h3 id="detail-title">{selected.title}</h3>

                <p>{selected.description}</p>

                <div className="detail-meta">
                  <span>Suggested time</span>
                  <b>{selected.duration}</b>
                </div>

                {selected.type !== "current" && (
                  <button
                    type="button"
                    className="detail-done"
                    onClick={() => toggle(selected.id)}
                  >
                    {completed.includes(selected.id)
                      ? "Mark as in progress"
                      : "Mark as completed"}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* FOOTER */}
          <footer>
            <span>Made for curious minds.</span>
            <b>
              Powered by <strong>Codyza.</strong>
            </b>
          </footer>
        </div>
      </section>
    </main>
  );
}
