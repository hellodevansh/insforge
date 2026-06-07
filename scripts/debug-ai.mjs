import { zodToJsonSchema } from "zod-to-json-schema";
import { productBriefSchema, appSpecSchema } from "@summon/contracts";

async function test(name, schema, user) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.PUBLIC_STUDIO_URL ?? "https://summon.local"
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_CHAT_MODEL ?? "anthropic/claude-sonnet-4.6",
      messages: [
        { role: "system", content: "You are Summon. Return only valid JSON." },
        { role: "user", content: user }
      ],
      response_format: { type: "json_schema", json_schema: { name, strict: true, schema } }
    })
  });
  const text = await res.text();
  console.log(name, "status", res.status, text.slice(0, 400));
}

await test(
  "brief",
  zodToJsonSchema(productBriefSchema, { target: "openApi3" }),
  "Create product brief for plants complaining app"
);
await test(
  "spec",
  zodToJsonSchema(appSpecSchema, { target: "openApi3" }),
  "Create AppSpec for a plant complaints app with funny tone"
);
