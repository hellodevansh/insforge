import Limrun from "@limrun/api";

export async function createLimrunSession() {
  if (!process.env.LIM_API_KEY) {
    return { mode: "demo" as const };
  }
  const lim = new Limrun({ apiKey: process.env.LIM_API_KEY });
  const instance = await lim.iosInstances.create({
    wait: true,
    reuseIfExists: true,
    metadata: { labels: { project: "summon-stage" } },
    spec: {
      model: "iphone",
      inactivityTimeout: "5h",
      hardTimeout: "6h",
      initialAssets: [{
        kind: "App",
        source: "AssetName",
        assetName: "appstore/Expo-Go-55-iOS-latest.tar.gz",
        launchMode: "ForegroundIfRunning"
      }]
    }
  });
  return {
    mode: "live" as const,
    id: instance.metadata.id,
    webrtcUrl: instance.status.endpointWebSocketUrl,
    token: instance.status.token,
    openUrl: process.env.EXPO_PROJECT_URL
      ?? (process.env.PUBLIC_STUDIO_URL ? `${process.env.PUBLIC_STUDIO_URL}/live/stage` : undefined)
  };
}
