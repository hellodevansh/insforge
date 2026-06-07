"use client";

import { useEffect, useMemo, useState } from "react";
import type { AppSpec, ExtractedMemory } from "@summon/contracts";
import { BuildingScreen } from "@/components/BuildingScreen";
import { DiscoveryView } from "@/components/DiscoveryView";
import { LandingView } from "@/components/LandingView";
import { ReadyStage } from "@/components/ReadyStage";
import { StudioBackdrop } from "@/components/StudioBackdrop";
import { StudioHeader } from "@/components/StudioHeader";
import { examplePrompts, pickSessionExamples, type ExamplePrompt } from "@/lib/example-prompts";
import { discoveryProgress } from "@/lib/discovery";
import { applyStudioTheme, DEFAULT_STUDIO_THEME, pickSessionStudioTheme, type StudioTheme } from "@/lib/studio-atmosphere";
import type { AppRecord, DevinExport, SummonApp } from "@/lib/types";

type StudioPhase = "landing" | "discovery" | "summoning" | "ready";

type DevinProgress = {
  sessionId: string;
  sessionUrl?: string;
  status: string;
  pullRequestUrl?: string;
  structuredOutput?: Record<string, unknown>;
  steps?: Array<{ label: string; state: "done" | "active" | "pending" }>;
};

export default function Home() {
  const [theme, setTheme] = useState<StudioTheme>(DEFAULT_STUDIO_THEME);
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [refinement, setRefinement] = useState("");
  const [app, setApp] = useState<SummonApp>();
  const [sessionActive, setSessionActive] = useState(false);
  const [pendingTitle, setPendingTitle] = useState("");
  const [globalMemories, setGlobalMemories] = useState<ExtractedMemory[]>([]);
  const [devinProgress, setDevinProgress] = useState<DevinProgress>();
  const [busy, setBusy] = useState(false);
  const [summoning, setSummoning] = useState(false);
  const [error, setError] = useState("");
  const [showLimrun, setShowLimrun] = useState(false);
  const [sessionExamples, setSessionExamples] = useState<ExamplePrompt[]>(examplePrompts.slice(0, 6));

  useEffect(() => {
    const sessionTheme = pickSessionStudioTheme();
    setTheme(sessionTheme);
    applyStudioTheme(sessionTheme);
    setSessionExamples(pickSessionExamples(sessionTheme.id));
  }, []);

  const activeSpec = useMemo<AppSpec | undefined>(
    () => app?.versions.find((version) => version.version === app.activeVersion)?.spec,
    [app]
  );

  const discoveryComplete = app?.discovery?.complete === true;
  const interviewProgress = app?.discovery ? discoveryProgress(app.discovery) : undefined;
  const isReady = app?.status === "ready";

  const phase = useMemo<StudioPhase>(() => {
    if (!sessionActive) return "landing";
    if (summoning || app?.status === "building") return "summoning";
    if (busy && !isReady) return "summoning";
    if (
      app?.status === "interviewing"
      && !discoveryComplete
      && ((app.questions?.length ?? 0) > 0 || Boolean(error))
    ) {
      return "discovery";
    }
    if (isReady && app && activeSpec) return "ready";
    if (isReady && app) return "summoning";
    if (sessionActive) return "summoning";
    return "landing";
  }, [sessionActive, summoning, app, discoveryComplete, isReady, busy, error, activeSpec]);

  useEffect(() => {
    if (!app?.id) return;
    if (!summoning && app.status !== "building") return;
    const timer = setInterval(async () => {
      const response = await fetch(`/api/apps/${app.id}`, { cache: "no-store" });
      if (response.ok) {
        const data = await response.json() as SummonApp & { globalMemories?: ExtractedMemory[] };
        setApp(data);
        if (data.globalMemories) setGlobalMemories(data.globalMemories);
        if (data.status === "ready") {
          setSummoning(false);
          setBusy(false);
          setError("");
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [app?.id, app?.status, summoning]);

  useEffect(() => {
    const sessionId = app?.devin?.sessionId;
    if (!sessionId || sessionId.startsWith("demo-")) return;
    let active = true;
    async function poll() {
      const response = await fetch(`/api/devin/${sessionId}`, { cache: "no-store" });
      if (!response.ok || !active) return;
      const progress = await response.json() as DevinProgress;
      setDevinProgress(progress);
      setApp((current) => current ? {
        ...current,
        devin: {
          ...current.devin,
          sessionId: progress.sessionId,
          sessionUrl: progress.sessionUrl ?? current.devin?.sessionUrl,
          status: progress.status,
          pullRequestUrl: progress.pullRequestUrl ?? current.devin?.pullRequestUrl,
          structuredOutput: progress.structuredOutput ?? current.devin?.structuredOutput
        } satisfies DevinExport
      } : current);
    }
    void poll();
    const timer = setInterval(() => void poll(), 5000);
    return () => { active = false; clearInterval(timer); };
  }, [app?.devin?.sessionId]);

  function finishRequest(data: SummonApp & { buildError?: string; error?: string; globalMemories?: ExtractedMemory[] }, ok: boolean) {
    if (data?.id) {
      if (data.globalMemories) setGlobalMemories(data.globalMemories);
      setApp((current) => current ? { ...current, ...data } : data);
    }
    if (!ok || data.buildError) {
      setError(data.buildError ?? data.error ?? "Something interrupted the summon.");
      setSummoning(false);
      setBusy(false);
      return data?.id ? data : undefined;
    }
    if (data.status === "ready") {
      setSummoning(false);
      setError("");
    } else if (data.status === "interviewing" && (data.questions?.length ?? 0) > 0) {
      setSummoning(false);
    }
    setBusy(false);
    return data;
  }

  async function post(url: string, body: unknown) {
    setBusy(true);
    setSummoning(true);
    setError("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 120_000);
    try {
      const response = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      let data: SummonApp & { buildError?: string; error?: string; globalMemories?: ExtractedMemory[] };
      try {
        data = await response.json();
      } catch {
        setError("Summon lost the response — try again.");
        setSummoning(false);
        setBusy(false);
        return undefined;
      }
      return finishRequest(data, response.ok);
    } catch (error) {
      const timedOut = error instanceof DOMException && error.name === "AbortError";
      setError(timedOut
        ? "Summon timed out — try again or add a bit more detail."
        : "Network error — is the studio still running?");
      setSummoning(false);
      setBusy(false);
      return undefined;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function retrySummon() {
    setError("");
    if (app?.status === "interviewing" && !discoveryComplete) {
      if (answer.trim()) await discover();
      else if (app.questions.length) setSummoning(false);
      return;
    }
    if (app?.status === "ready" && refinement.trim()) {
      await refine();
      return;
    }
    if (app?.id && app.discovery?.complete) {
      setSummoning(true);
      setBusy(true);
      try {
        const response = await fetch(`/api/apps/${app.id}/build`, { method: "POST" });
        const data = await response.json();
        finishRequest(data, response.ok);
      } catch {
        setError("Retry failed — check your connection.");
        setSummoning(false);
        setBusy(false);
      }
      return;
    }
    if (prompt.trim()) await begin();
  }

  function backToDiscovery() {
    setSummoning(false);
    setBusy(false);
    setError("");
  }

  async function begin() {
    if (!prompt.trim()) return;
    setSessionActive(true);
    setPendingTitle(prompt.trim().slice(0, 80));
    await post("/api/apps", { prompt });
  }

  async function discover() {
    if (!app || !answer.trim()) return;
    await post(`/api/apps/${app.id}/discover`, { answer });
    setAnswer("");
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
    if (response.ok) {
      setApp((current) => current ? { ...current, devin } : current);
      if (devin.sessionId) setDevinProgress({ ...devin, steps: [] });
    } else {
      setError(devin.error ?? "Unable to start Devin.");
    }
    setBusy(false);
  }

  function updateRecords(records: AppRecord[]) {
    setApp((current) => current ? { ...current, records } : current);
  }

  function resetSession() {
    setSessionActive(false);
    setApp(undefined);
    setPrompt("");
    setAnswer("");
    setRefinement("");
    setSummoning(false);
    setBusy(false);
    setError("");
    setPendingTitle("");
    setShowLimrun(false);
    sessionStorage.removeItem("summon-studio-theme");
    const fresh = pickSessionStudioTheme();
    setTheme(fresh);
    applyStudioTheme(fresh);
  }

  const headerMode = phase === "summoning" ? "summoning" : phase === "ready" ? "live" : "idle";
  const buildingSummary = app?.discovery?.summary ?? app?.discovery?.requirements?.coreJob ?? pendingTitle;
  const buildingName = app?.name && app.name !== "Untitled idea" ? app.name : pendingTitle || "Your app";

  return (
    <main className="studio-shell">
      <StudioBackdrop theme={theme} />
      <StudioHeader
        mode={headerMode}
        themeName={theme.name}
        showReset={sessionActive}
        onReset={resetSession}
      />

      {phase === "landing" && (
        <div className="studio-main">
          <LandingView
            prompt={prompt}
            busy={busy}
            examples={sessionExamples}
            onPrompt={setPrompt}
            onBegin={() => void begin()}
          />
        </div>
      )}

      {phase === "discovery" && app && (
        <div className="studio-main">
          <DiscoveryView
            prompt={app.prompt}
            appName={app.name}
            questions={app.questions}
            turns={app.discovery?.turns ?? []}
            progress={interviewProgress}
            answer={answer}
            busy={busy}
            error={error}
            onAnswer={setAnswer}
            onContinue={() => void discover()}
          />
        </div>
      )}

      {phase === "summoning" && (
        <BuildingScreen
          appName={buildingName}
          tagline={buildingSummary}
          error={error}
          onRetry={() => void retrySummon()}
          onBack={
            app?.status === "interviewing" && (app.questions?.length ?? 0) > 0
              ? backToDiscovery
              : undefined
          }
        />
      )}

      {phase === "ready" && app && (
        <div className="studio-main">
          <ReadyStage
            appId={app.id}
            appName={app.name}
            prompt={app.prompt}
            spec={activeSpec}
            records={app.records}
            activeVersion={app.activeVersion}
            refinement={refinement}
            busy={busy}
            showLimrun={showLimrun}
            onRefinement={setRefinement}
            onTransform={() => void refine()}
            onToggleLimrun={() => setShowLimrun((current) => !current)}
            onRecords={updateRecords}
            onExport={() => void exportWithDevin()}
            devin={app.devin}
            error={error}
          />
        </div>
      )}
    </main>
  );
}
