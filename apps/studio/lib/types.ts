import type { AppSpec, ExtractedMemory, ProductBrief } from "@summon/contracts";

export type BuildEvent = {
  id: string;
  phase: string;
  status: "pending" | "active" | "done" | "error";
  message: string;
  createdAt: string;
};

export type AppRecord = {
  id: string;
  collection: string;
  data: Record<string, unknown>;
};

export type DevinExport = {
  sessionId?: string;
  sessionUrl?: string;
  status: string;
  pullRequestUrl?: string;
  structuredOutput?: Record<string, unknown>;
};

export type SummonApp = {
  id: string;
  sessionKey: string;
  prompt: string;
  name: string;
  status: "interviewing" | "building" | "ready" | "error";
  questions: string[];
  discovery?: import("@summon/contracts").DiscoveryState;
  brief?: ProductBrief;
  activeVersion: number;
  versions: Array<{ version: number; spec: AppSpec; changeRequest?: string }>;
  records: AppRecord[];
  events: BuildEvent[];
  memories: ExtractedMemory[];
  renderedVersion?: number;
  devin?: DevinExport;
  createdAt: string;
  updatedAt: string;
};

export type StoreState = {
  apps: SummonApp[];
  globalMemories: ExtractedMemory[];
};
