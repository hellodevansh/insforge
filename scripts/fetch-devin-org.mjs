import fs from "node:fs";
import path from "node:path";

const envPath = path.resolve("apps/studio/.env.local");
const env = fs.readFileSync(envPath, "utf8");
const key = env.match(/^DEVIN_API_KEY=(.+)$/m)?.[1]?.trim();
if (!key) {
  console.error("DEVIN_API_KEY missing in apps/studio/.env.local");
  process.exit(1);
}

const response = await fetch("https://api.devin.ai/v3/self", {
  headers: { Authorization: `Bearer ${key}` }
});
if (!response.ok) {
  console.error(`Devin API returned ${response.status}`);
  process.exit(1);
}

const data = await response.json();
const orgId = data.org_id;
if (!orgId) {
  console.error("No org_id on service user. Check Devin Settings → Service users for your organization ID.");
  process.exit(1);
}

const next = env.includes("DEVIN_ORG_ID=")
  ? env.replace(/^DEVIN_ORG_ID=.*$/m, `DEVIN_ORG_ID=${orgId}`)
  : `${env.trim()}\nDEVIN_ORG_ID=${orgId}\n`;

fs.writeFileSync(envPath, next.endsWith("\n") ? next : `${next}\n`);
console.log(`DEVIN_ORG_ID set to ${orgId}`);
