import { LiveRuntime } from "@/components/LiveRuntime";

export default async function LiveRuntimePage({ params }: { params: Promise<{ sessionKey: string }> }) {
  const { sessionKey } = await params;
  return <LiveRuntime sessionKey={sessionKey} />;
}
