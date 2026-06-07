"use client";

import { useEffect, useState } from "react";
import type { AppSpec } from "@summon/contracts";
import { PhonePreview } from "@/components/PhonePreview";
import { LimrunPhone } from "@/components/LimrunPhone";
import type { AppRecord } from "@/lib/types";

type Props = {
  appId: string;
  appName: string;
  prompt: string;
  spec?: AppSpec;
  records: AppRecord[];
  activeVersion: number;
  refinement: string;
  busy: boolean;
  showLimrun: boolean;
  onRefinement: (value: string) => void;
  onTransform: () => void;
  onToggleLimrun: () => void;
  onRecords: (records: AppRecord[]) => void;
  onExport: () => void;
  devin?: { sessionUrl?: string; pullRequestUrl?: string };
  error?: string;
};

export function ReadyStage({
  appId,
  appName,
  prompt,
  spec,
  records,
  activeVersion,
  refinement,
  busy,
  showLimrun,
  onRefinement,
  onTransform,
  onToggleLimrun,
  onRecords,
  onExport,
  devin,
  error
}: Props) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
    const t = window.setTimeout(() => setRevealed(true), 80);
    return () => window.clearTimeout(t);
  }, [activeVersion, spec?.metadata.name]);

  return (
    <div className="ready-stage">
      <div className="ready-copy flow-in">
        <p className="ready-eyebrow">It exists</p>
        <h2 className="ready-title">{spec?.metadata.name ?? appName}</h2>
        <p className="ready-tagline">{spec?.metadata.tagline}</p>
        <p className="ready-prompt-muted">{prompt}</p>

        <div className="ready-transform">
          <input
            value={refinement}
            onChange={(event) => onRefinement(event.target.value)}
            placeholder="Change anything…"
            onKeyDown={(event) => { if (event.key === "Enter") onTransform(); }}
          />
          <button type="button" onClick={onTransform} disabled={busy || !refinement.trim()}>Transform</button>
        </div>
        <p className="ready-version">Version {activeVersion} · tap the phone — it&apos;s real</p>
        {error && <p className="ready-error" role="alert">{error}</p>}
      </div>

      <div className={`ready-phone-wrap ${revealed ? "ready-phone-revealed" : ""}`}>
        <div className="ready-phone-glow" />
        <div className="ready-phone-toolbar">
          <span><i className="live-dot" /> Live preview</span>
          <button type="button" onClick={onToggleLimrun}>{showLimrun ? "Studio" : "Device"}</button>
        </div>
        <div className="ready-phone-stage">
          {showLimrun ? (
            <LimrunPhone />
          ) : (
            <PhonePreview appId={appId} spec={spec} records={records} onRecords={onRecords} />
          )}
        </div>
        {!devin?.sessionUrl && (
          <button type="button" className="ready-export" onClick={onExport}>
            Make it permanent with Devin →
          </button>
        )}
        {devin?.sessionUrl && (
          <a className="ready-export" href={devin.sessionUrl} target="_blank" rel="noreferrer">
            Watch Devin build source →
          </a>
        )}
      </div>
    </div>
  );
}
