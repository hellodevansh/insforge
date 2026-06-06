import type { AppComponent, AppSpec } from "@summon/contracts";

export type AppField = AppSpec["collections"][number]["fields"][number];

/**
 * The validated AppSpec that this standalone app was generated from.
 *
 * Summon Studio served this exact spec at `/api/live/stage` for app
 * `b55546e7-ec40-45c3-8471-120db2b18e52`. It is embedded here verbatim so the
 * app is fully standalone (no Studio backend required at runtime) while keeping
 * the generated theme, copy, and product DNA as the single source of truth.
 */
export const appSpec = {
  version: 1,
  metadata: {
    name: "Dinner Dibs",
    tagline: "Six friends, one fair rotation for who picks dinner.",
    emojiIcon: "🍽️"
  },
  theme: {
    mode: "light",
    primary: "#FF6B4A",
    accent: "#2E7DFF",
    background: "#FFF7F2",
    surface: "#FFFFFF",
    text: "#241A16",
    radius: "soft"
  },
  collections: [
    {
      id: "members",
      label: "Crew",
      fields: [
        { id: "name", label: "Name", type: "text", placeholder: "Friend's name", required: true },
        { id: "emoji", label: "Avatar", type: "text", placeholder: "🙂", required: false }
      ]
    },
    {
      id: "picks",
      label: "Dinners",
      fields: [
        { id: "picker", label: "Who picked", type: "select", options: ["Ana", "Ben", "Cara", "Dev", "Esha", "Finn"], required: true },
        { id: "meal", label: "What / where", type: "text", placeholder: "e.g. Thai on Main St", required: true },
        { id: "note", label: "Note", type: "text", placeholder: "Anything to remember?", required: false }
      ]
    }
  ],
  navigation: {
    type: "tabs",
    initialScreenId: "home",
    tabs: [
      { screenId: "home", label: "Up Next", icon: "🍽️" },
      { screenId: "log", label: "Log Pick", icon: "＋" },
      { screenId: "history", label: "History", icon: "🕘" }
    ]
  },
  screens: [
    {
      id: "home",
      title: "Dinner Dibs",
      components: [
        { id: "hero", type: "hero", title: "Whose turn is it?", body: "Six friends, one rotation. Never argue about who picks dinner again.", emoji: "🍽️" },
        { id: "nextUp", type: "card", title: "Up next", body: "Log a dinner to start the rotation." },
        { id: "logged", type: "stat", title: "Dinners logged", value: "{{collections.picks.count}}" },
        { id: "crew", type: "recordList", title: "The crew", collection: "members", emptyText: "Add your friends to start the rotation." }
      ]
    },
    {
      id: "log",
      title: "Log a pick",
      components: [
        { id: "intro", type: "text", title: "Log tonight's pick", body: "Record who chose dinner so the rotation stays fair." },
        { id: "form", type: "form", collection: "picks", actionId: "logPick", fields: ["picker", "meal", "note"] }
      ]
    },
    {
      id: "history",
      title: "History",
      components: [
        { id: "timeline", type: "timeline", title: "Recent dinners", collection: "picks", emptyText: "No dinners logged yet." },
        { id: "chart", type: "barChart", title: "Picks per friend", collection: "picks" }
      ]
    }
  ],
  actions: [
    { id: "logPick", type: "createRecord", label: "Log this pick", collection: "picks" },
    { id: "addMember", type: "createRecord", label: "Add friend", collection: "members" },
    { id: "removePick", type: "deleteRecord", label: "Undo pick", collection: "picks" }
  ],
  seedData: {
    members: [
      { id: "ana", name: "Ana", emoji: "🦊", order: 1 },
      { id: "ben", name: "Ben", emoji: "🐻", order: 2 },
      { id: "cara", name: "Cara", emoji: "🐱", order: 3 },
      { id: "dev", name: "Dev", emoji: "🐼", order: 4 },
      { id: "esha", name: "Esha", emoji: "🦉", order: 5 },
      { id: "finn", name: "Finn", emoji: "🐧", order: 6 }
    ],
    picks: [
      { id: "p1", picker: "Ana", meal: "Ramen on 5th", note: "Everyone loved it", at: 1 },
      { id: "p2", picker: "Ben", meal: "Taco Tuesday", note: "Ben's classic", at: 2 },
      { id: "p3", picker: "Cara", meal: "Sushi night", note: "Splurge", at: 3 }
    ]
  },
  demoSteps: [
    { label: "See whose turn it is next", screenId: "home" },
    { label: "Log tonight's pick", screenId: "log", actionId: "logPick" },
    { label: "Review the dinner history", screenId: "history" }
  ]
} satisfies AppSpec;

/** Look up a generated component by screen + id, widened to the contract type. */
export function findComponent(screenId: string, componentId: string): AppComponent | undefined {
  return appSpec.screens
    .find((screen) => screen.id === screenId)
    ?.components.find((component) => component.id === componentId);
}

/** Look up a generated collection field by collection + id. */
export function findField(collectionId: string, fieldId: string): AppField | undefined {
  return appSpec.collections
    .find((collection) => collection.id === collectionId)
    ?.fields.find((field) => field.id === fieldId);
}

export const productDna = [
  "Record who picked dinner last and show whose turn it is next for a friend group of six.",
  "Small group sharing a recurring ritual: six friends rotating who chooses dinner."
];
