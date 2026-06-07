"use client";

import { useEffect, useState } from "react";
import { BUILDING_BITES } from "@/lib/building-messages";

type BuildingScreenProps = {
  appName?: string;
  tagline?: string;
  error?: string;
  onRetry?: () => void;
  onBack?: () => void;
};

export function BuildingScreen({ appName, tagline, error, onRetry, onBack }: BuildingScreenProps) {
  const [biteIndex, setBiteIndex] = useState(0);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    const rotate = setInterval(() => {
      setFade(false);
      setTimeout(() => {
        setBiteIndex((current) => (current + 1) % BUILDING_BITES.length);
        setFade(true);
      }, 260);
    }, 2800);
    return () => clearInterval(rotate);
  }, []);

  return (
    <section className="summon-stage" aria-live="polite" aria-busy="true">
      <div className="summon-stage-glow" />
      <div className="summon-stage-inner flow-in">
        <div className="summon-rings" aria-hidden>
          <div className="summon-ring summon-ring-1" />
          <div className="summon-ring summon-ring-2" />
          <div className="summon-core"><span>S</span></div>
        </div>

        <p className="summon-stage-eyebrow">Requirements locked · building in the dark</p>
        <h2 className="summon-stage-title">{appName?.trim() || "Your app"}</h2>
        {tagline && <p className="summon-stage-tagline">{tagline}</p>}

        <div className="summon-stage-track">
          <div className="summon-stage-track-fill" />
        </div>

        <blockquote className={`summon-bite ${fade ? "summon-bite-visible" : ""}`}>
          {BUILDING_BITES[biteIndex]}
        </blockquote>

        <ol className="summon-phases">
          <li className="done">Understood the workflow</li>
          <li className="done">Named what gets tracked</li>
          <li className="active">Forging screens & actions</li>
          <li>Reveal on the stage</li>
        </ol>

        {error && (
          <div className="summon-error-wrap">
            <p className="summon-error" role="alert">{error}</p>
            <div className="summon-error-actions">
              {onRetry && (
                <button type="button" className="summon-retry" onClick={onRetry}>Try again</button>
              )}
              {onBack && (
                <button type="button" className="summon-back" onClick={onBack}>Back to questions</button>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
