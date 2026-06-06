import { appSpecSchema, productBriefSchema, type AppSpec, type ExtractedMemory, type ProductBrief } from "@summon/contracts";
import { zodToJsonSchema } from "zod-to-json-schema";

const gatewayUrl = "https://ai-gateway.vercel.sh/v1/chat/completions";

async function generateWithGateway<T>(name: string, schema: unknown, prompt: string): Promise<T | undefined> {
  if (!process.env.AI_GATEWAY_API_KEY) return undefined;
  try {
    const response = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.AI_GATEWAY_MODEL ?? "anthropic/claude-sonnet-4.6",
        messages: [
          {
            role: "system",
            content: "You are Summon, an exceptional mobile product designer. Return only valid JSON matching the supplied schema. Make bold, useful products."
          },
          { role: "user", content: prompt }
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name, strict: true, schema }
        }
      })
    });
    if (!response.ok) return undefined;
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    return content ? JSON.parse(content) as T : undefined;
  } catch {
    return undefined;
  }
}

function intentFromPrompt(prompt: string) {
  return prompt
    .replace(/^(i want|please)\s+/i, "")
    .replace(/^(build|make|create)\s+(me\s+)?(an?\s+)?app\s*(that|where|for|to)?\s*/i, "")
    .replace(/^an?\s+app\s*(that|where|for|to)?\s*/i, "")
    .trim();
}

function titleFromPrompt(prompt: string) {
  const intent = intentFromPrompt(prompt);
  if (/plant/i.test(intent)) return "Plant Hotline";
  if (/chore|roommate/i.test(intent)) return "ChoreQuest";
  if (/meet|network|person/i.test(intent)) return "RoomLink";
  if (/food|restaurant|eat/i.test(intent)) return "Table";
  const words = intent
    .replace(/[^\w\s]/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 4);
  return words.map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ") || "Summoned App";
}

function truncate(value: string, limit: number) {
  return value.length <= limit ? value : `${value.slice(0, limit - 1).trim()}…`;
}

export async function createInterview(prompt: string) {
  const fallback = [
    "What should the first magical moment feel like for the person using this?",
    "Should Summon optimize the first version for personal use or collaboration?"
  ];
  const generated = await generateWithGateway<{ questions: string[] }>(
    "summon_interview",
    {
      type: "object",
      additionalProperties: false,
      properties: {
        questions: { type: "array", minItems: 1, maxItems: 3, items: { type: "string" } }
      },
      required: ["questions"]
    },
    `The user wants: "${prompt}". Ask exactly two short, insightful product questions that materially change the application.`
  );
  return generated?.questions?.slice(0, 3) ?? fallback;
}

function fallbackBrief(prompt: string, answers: string): ProductBrief {
  const name = titleFromPrompt(prompt);
  const intent = intentFromPrompt(prompt);
  const isPlant = /plant/i.test(prompt);
  const isChore = /chore|roommate/i.test(prompt);
  const isNetworking = /meet|network|person|room/i.test(prompt);
  const promise = isPlant
    ? "Your plants have notes. None of them are polite."
    : isChore
      ? "Turn shared chores into multiplayer boss battles."
      : isNetworking
        ? "Find the one person in the room you need to meet."
        : `A focused mobile experience for ${intent.toLowerCase()}.`;
  const targetUser = isPlant
    ? "Plant parents who want healthier plants and honest feedback"
    : isChore
      ? "Housemates who want chores to feel fair and fun"
      : isNetworking
        ? "People who want one meaningful connection, not twenty shallow ones"
        : "People who need this in the moment";
  return productBriefSchema.parse({
    name,
    oneSentencePromise: truncate(promise, 180),
    targetUser,
    primaryWorkflow: ["Open the app", "See the most important state", "Add or complete an item", "Watch the app respond"],
    visualDirection: /playful|fun|absurd|dramatic/i.test(`${prompt} ${answers}`)
      ? "Playful, cinematic, high-contrast, and expressive"
      : "Polished, bold, and immediately understandable",
    requiredCapabilities: ["Persistent records", "Fast primary action", "Clear progress"],
    mockedCapabilities: []
  });
}

function fallbackSpec(brief: ProductBrief, prompt: string, answers: string, memories: ExtractedMemory[]): AppSpec {
  const dark = /dark|night|dramatic/i.test(`${prompt} ${answers} ${memories.map((m) => m.content).join(" ")}`);
  const playful = /playful|fun|funny|absurd|dramatic|game/i.test(`${prompt} ${answers} ${memories.map((m) => m.content).join(" ")}`);
  const noun = /plant/i.test(prompt) ? "complaint" : /chore|task/i.test(prompt) ? "quest" : /meet|network/i.test(prompt) ? "connection" : "moment";
  const emoji = /plant/i.test(prompt) ? "🌱" : /food|restaurant/i.test(prompt) ? "🍜" : /chore|task/i.test(prompt) ? "⚔️" : /meet|network/i.test(prompt) ? "✨" : "⚡";
  const name = brief.name.slice(0, 40);
  const seedItems = /plant/i.test(prompt)
    ? [
        { id: "fern", title: "Fern filed a complaint", note: "Three dry days. Zero apologies.", score: 9, done: false },
        { id: "monstera", title: "Monstera's final warning", note: "That dark corner is not a personality.", score: 7, done: false }
      ]
    : [
        { id: "spark", title: `First ${noun}`, note: brief.primaryWorkflow[0], score: 8, done: false },
        { id: "signal", title: "Make it visible", note: brief.primaryWorkflow[1], score: 5, done: false }
      ];
  return appSpecSchema.parse({
    version: 1,
    metadata: {
      name,
      tagline: brief.oneSentencePromise.slice(0, 140),
      emojiIcon: emoji
    },
    theme: dark
      ? { mode: "dark", primary: playful ? "#B8FF6A" : "#7DE2FF", accent: "#FF6BD6", background: "#080A0F", surface: "#151925", text: "#F7F8FF", radius: "round" }
      : { mode: "light", primary: playful ? "#5B35F5" : "#126BFF", accent: "#FF5C8A", background: "#F3F5FA", surface: "#FFFFFF", text: "#101424", radius: "soft" },
    collections: [{
      id: "items",
      label: `${noun[0].toUpperCase()}${noun.slice(1)}s`,
      fields: [
        { id: "title", label: `${noun[0].toUpperCase()}${noun.slice(1)}`, type: "text", placeholder: `Add a ${noun}`, required: true },
        { id: "note", label: "Details", type: "text", placeholder: "What makes this matter?" },
        { id: "score", label: "Impact", type: "number", required: true },
        { id: "done", label: "Complete", type: "boolean" }
      ]
    }],
    navigation: {
      type: "tabs",
      initialScreenId: "home",
      tabs: [
        { screenId: "home", label: "Now", icon: emoji },
        { screenId: "create", label: "Create", icon: "＋" },
        { screenId: "pulse", label: "Pulse", icon: "↗" }
      ]
    },
    screens: [
      {
        id: "home",
        title: name,
        components: [
          { id: "hero", type: "hero", emoji, title: truncate(brief.oneSentencePromise, 120), body: `Built for ${brief.targetUser}.` },
          { id: "stat", type: "stat", title: `Active ${noun}s`, value: "{{collections.items.count}}" },
          { id: "list", type: "recordList", title: "What needs attention", collection: "items", emptyText: `Your first ${noun} is waiting.` }
        ]
      },
      {
        id: "create",
        title: `Create a ${noun}`,
        components: [
          { id: "context", type: "text", title: "Make something happen", body: answers.slice(0, 260) || "Add what matters and let the app turn it into motion." },
          { id: "form", type: "form", collection: "items", fields: ["title", "note", "score"], actionId: "createItem" }
        ]
      },
      {
        id: "pulse",
        title: "Live pulse",
        components: [
          { id: "progress", type: "progress", title: "Momentum", value: 64 },
          { id: "chart", type: "barChart", title: "Impact building", collection: "items" },
          { id: "timeline", type: "timeline", title: "Recent activity", collection: "items", emptyText: "Activity will appear here." }
        ]
      }
    ],
    actions: [
      { id: "createItem", type: "createRecord", collection: "items", label: `Create ${noun}` },
      { id: "toggleItem", type: "toggleField", collection: "items", field: "done", label: "Mark complete" }
    ],
    seedData: {
      items: seedItems
    },
    demoSteps: [
      { label: "See the app understand the moment", screenId: "home" },
      { label: `Create a ${noun}`, screenId: "create", actionId: "createItem" },
      { label: "Watch the live pulse respond", screenId: "pulse" }
    ]
  });
}

export async function generateApplication(prompt: string, answers: string, memories: ExtractedMemory[]) {
  const memoryText = memories.map((memory) => `- ${memory.content}`).join("\n");
  const generatedBrief = await generateWithGateway<ProductBrief>(
    "summon_product_brief",
    zodToJsonSchema(productBriefSchema, { target: "openApi3" }),
    `Create a concise product brief.\nRequest: ${prompt}\nAnswers: ${answers}\nKnown preferences:\n${memoryText || "- none"}`
  );
  const brief = productBriefSchema.safeParse(generatedBrief).success
    ? productBriefSchema.parse(generatedBrief)
    : fallbackBrief(prompt, answers);

  const generatedSpec = await generateWithGateway<AppSpec>(
    "summon_app_spec",
    zodToJsonSchema(appSpecSchema, { target: "openApi3" }),
    `Create an AppSpec for this product brief: ${JSON.stringify(brief)}.
Only use supported components and actions from the JSON schema. Make it visually memorable, genuinely useful, and immediately understandable.
Known preferences:\n${memoryText || "- none"}`
  );
  const parsed = appSpecSchema.safeParse(generatedSpec);
  return { brief, spec: parsed.success ? parsed.data : fallbackSpec(brief, prompt, answers, memories) };
}
