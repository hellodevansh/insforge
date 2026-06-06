"use client";

import { useEffect, useState } from "react";
import type { AppSpec } from "@summon/contracts";
import type { AppRecord } from "@/lib/types";
import { PhonePreview } from "./PhonePreview";

type LivePayload = {
  status: "waiting" | "ready";
  appId?: string;
  version?: number;
  spec?: AppSpec;
  records?: AppRecord[];
};

export function LiveRuntime({ sessionKey }: { sessionKey: string }) {
  const [live, setLive] = useState<LivePayload>({ status: "waiting" });

  useEffect(() => {
    let active = true;
    async function refresh() {
      const response = await fetch(`/api/live/${sessionKey}`, { cache: "no-store" });
      if (!response.ok || !active) return;
      const next = await response.json() as LivePayload;
      setLive(next);
    }
    void refresh();
    const timer = setInterval(() => void refresh(), 2_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [sessionKey]);

  useEffect(() => {
    if (live.status !== "ready" || !live.appId || !live.version) return;
    void fetch(`/api/apps/${live.appId}/rendered`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: live.version, renderer: "limrun-web-runtime" })
    });
  }, [live.appId, live.status, live.version]);

  return (
    <div className="live-runtime">
      <PhonePreview
        bare
        appId={live.appId}
        spec={live.spec}
        records={live.records}
        onRecords={(records) => setLive((current) => ({ ...current, records }))}
      />
    </div>
  );
}
