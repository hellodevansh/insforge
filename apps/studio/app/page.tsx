"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppSpec } from "@summon/contracts";
import { PhonePreview } from "@/components/PhonePreview";
import { LimrunPhone } from "@/components/LimrunPhone";
import type { AppRecord, SummonApp } from "@/lib/types";

const examples = [
  "Turn roommate chores into multiplayer boss battles",
  "Make an app where plants complain about their owners",
  "Help this room find the most valuable person to meet"
];

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [answers, setAnswers] = useState("");
  const [refinement, setRefinement] = useState("");
  const [app, setApp] = useState<SummonApp>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showLimrun, setShowLimrun] = useState(false);

  const activeSpec = useMemo<AppSpec | undefined>(
    () => app?.versions.find((version) => version.version === app.activeVersion)?.spec,
    [app]
  );

  useEffect(() => {
    if (!app?.id || !busy) return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/apps/${app.id}`, { cache: "no-store" });
      if (response.ok) setApp(await response.json());
    }, 1000);
    return () => clearInterval(timer);
  }, [app?.id, busy]);

  async function post(url: string, body: unknown) {
    setBusy(true);
    setError("");
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Something interrupted the summon.");
      setBusy(false);
      return undefined;
    }
    setApp((current) => current ? { ...current, ...data } : data);
    setBusy(false);
    return data;
  }

  async function begin() {
    if (!prompt.trim()) return;
    await post("/api/apps", { prompt });
  }

  async function build() {
    if (!app) return;
    await post(`/api/apps/${app.id}/build`, { answers });
  }

  async function refine() {
    if (!app || !refinement.trim()) return;
    await post(`/api/apps/${app.id}/refine`, { request: refinement });
    setRefinement("");
  }

  async function exportWithDevin() {
    if (!app) return;
    setBusy(true);
    const response = await fetch(`/api/apps/${app.id}/export`, { method: "POST" });
    const devin = await response.json();
    if (response.ok) setApp((current) => current ? { ...current, devin } : current);
    else setError(devin.error ?? "Unable to start Devin.");
    setBusy(false);
  }

  function updateRecords(records: AppRecord[]) {
    setApp((current) => current ? { ...current, records } : current);
  }

  const isReady = app?.status === "ready";

  return (
    <main className="studio-shell">
      <header className="topbar">
        <div className="brand"><span>S</span><strong>Summon</strong><em>the app that contains every app</em></div>
        <div className="top-status"><i /> native runtime ready</div>
      </header>

      <section className="studio-grid">
        <div className="conversation-panel">
          <div className="eyebrow">DESCRIBE SOFTWARE. WATCH IT BECOME REAL.</div>
          <h1>{app ? app.name : "What should I make?"}</h1>
          {!app && <p className="lede">Ask for anything. Summon will understand the product, remember your taste, and create an interactive native app.</p>}

          <div className="conversation">
            {!app ? (
              <>
                <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Make an app that..." autoFocus />
                <button className="summon-button" onClick={() => void begin()} disabled={busy || !prompt.trim()}>
                  <span>{busy ? "Understanding..." : "Summon app"}</span><b>⌘ ↵</b>
                </button>
                <div className="example-list">
                  {examples.map((example) => <button key={example} onClick={() => setPrompt(example)}>{example}</button>)}
                </div>
              </>
            ) : (
              <>
                <div className="message user-message">{app.prompt}</div>
                {app.status === "interviewing" && (
                  <div className="interview-card">
                    <span>Two quick product decisions</span>
                    {app.questions.map((question, index) => <p key={question}><b>{index + 1}</b>{question}</p>)}
                    <textarea value={answers} onChange={(event) => setAnswers(event.target.value)} placeholder="Answer naturally, or tell Summon to surprise you..." />
                    <button className="summon-button" onClick={() => void build()} disabled={busy}>
                      {busy ? "Creating your app..." : "Build it now"}
                    </button>
                  </div>
                )}
                {isReady && (
                  <>
                    <div className="message summon-message">
                      <span>Ready now</span>
                      <strong>{activeSpec?.metadata.tagline}</strong>
                      <small>Interactive native app • version {app.activeVersion}</small>
                    </div>
                    <div className="refine-box">
                      <input value={refinement} onChange={(event) => setRefinement(event.target.value)} placeholder="Change anything..." onKeyDown={(event) => { if (event.key === "Enter") void refine(); }} />
                      <button onClick={() => void refine()} disabled={busy || !refinement.trim()}>Transform</button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>

          {app && (
            <div className="lower-grid">
              <section className="dna-card">
                <div className="section-title"><span>Product DNA</span><b>powered by Memoir</b></div>
                {app.memories.filter((memory) => memory.path.startsWith("preferences.")).length ? app.memories.filter((memory) => memory.path.startsWith("preferences.")).map((memory) => (
                  <p key={memory.path}><i>✓</i>{memory.content}</p>
                )) : <p className="muted">Summon is learning what you value.</p>}
              </section>
              <section className="timeline-card">
                <div className="section-title"><span>Creation trace</span><b>live</b></div>
                {app.events.slice(-6).map((event) => <p key={event.id}><i />{event.message}</p>)}
                {busy && <p><i className="pulse" />Working through the next transformation</p>}
              </section>
            </div>
          )}
        </div>

        <aside className="preview-panel">
          <div className="preview-top">
            <div><span className="live-dot" /> LIVE NATIVE APP</div>
            <button onClick={() => setShowLimrun((current) => !current)}>{showLimrun ? "Studio preview" : "Limrun iPhone"}</button>
          </div>
          <div className="phone-stage">
            {showLimrun ? <LimrunPhone /> : <PhonePreview appId={app?.id} spec={activeSpec} records={app?.records} onRecords={updateRecords} />}
          </div>
          {isReady && (
            <div className="permanent-card">
              <div>
                <span>Permanent source</span>
                <strong>{app.devin ? "Devin is engineering your standalone app" : "Make this app yours"}</strong>
                <small>{app.devin?.sessionUrl ? "A real coding agent is writing and testing the source." : "Devin will write, test, and open the pull request."}</small>
              </div>
              {app.devin?.sessionUrl
                ? <a href={app.devin.sessionUrl} target="_blank">Watch Devin ↗</a>
                : <button onClick={() => void exportWithDevin()}>Start Devin</button>}
            </div>
          )}
          {error && <div className="error-banner">{error}</div>}
        </aside>
      </section>
    </main>
  );
}
