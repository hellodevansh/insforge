import { generateApplication } from "../apps/studio/lib/generator.ts";

const cases = [
  {
    prompt: "Make an app where plants complain about their owners",
    answers: "Automatically. Make it funny but genuinely useful, with no signup."
  },
  {
    prompt: "Turn roommate chores into multiplayer boss battles",
    answers: "Competitive but fair. No signup. Make chores feel like a game."
  }
];

for (const { prompt, answers } of cases) {
  const { brief, spec } = await generateApplication(prompt, answers, []);
  const pasted = [prompt, answers].some((text) =>
    JSON.stringify(spec).toLowerCase().includes(answers.slice(0, 30).toLowerCase())
  );
  console.log("\n---");
  console.log("prompt:", prompt.slice(0, 50));
  console.log("name:", spec.metadata.name);
  console.log("tagline:", spec.metadata.tagline);
  console.log("collections:", spec.collections.map((c) => c.id).join(", "));
  console.log("PASTED USER TEXT:", pasted ? "YES (bad)" : "NO (good)");
}
