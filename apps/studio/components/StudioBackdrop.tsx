"use client";

import type { StudioTheme } from "@/lib/studio-atmosphere";

type Props = { theme: StudioTheme };

export function StudioBackdrop({ theme }: Props) {
  return (
    <div className="studio-backdrop" aria-hidden>
      <div className="studio-grain" />
      <div className="studio-orb studio-orb-a" style={{ background: theme.orbA }} />
      <div className="studio-orb studio-orb-b" style={{ background: theme.orbB }} />
      <div className="studio-orb studio-orb-c" />
      <div className="studio-vignette" />
      <div className="studio-gridlines" />
    </div>
  );
}
