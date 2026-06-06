"use client";

import { RemoteControl } from "@limrun/ui";
import { useEffect, useState } from "react";

type Session = { mode: "demo" | "live"; id?: string; webrtcUrl?: string; token?: string; openUrl?: string; error?: string };

export function LimrunPhone() {
  const [session, setSession] = useState<Session>();
  useEffect(() => {
    fetch("/api/limrun/session", { method: "POST" })
      .then((response) => response.json())
      .then(setSession)
      .catch(() => setSession({ mode: "demo" }));
  }, []);
  if (!session || session.mode !== "live" || !session.webrtcUrl || !session.token) return null;
  return (
    <div className="limrun-live">
      <RemoteControl url={session.webrtcUrl} token={session.token} openUrl={session.openUrl} />
    </div>
  );
}
