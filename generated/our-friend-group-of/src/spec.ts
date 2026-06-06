import type { AppSpec } from "@summon/contracts";

/**
 * Validated AppSpec captured from Summon Studio at /api/live/stage for app
 * c409cec5-e84a-4719-9e15-fc1c6d941b83. This is the contract the standalone
 * source below implements; it is kept verbatim for provenance and tests.
 */
export const appSpec: AppSpec = {
  version: 1,
  metadata: {
    name: "Our Friend Group Of",
    tagline:
      "A focused mobile experience for our friend group of six keeps losing track of who chose dinner. record who picked last and show whose turn i",
    emojiIcon: "⚡"
  },
  theme: {
    mode: "light",
    primary: "#126BFF",
    accent: "#FF5C8A",
    background: "#F3F5FA",
    surface: "#FFFFFF",
    text: "#101424",
    radius: "soft"
  },
  collections: [
    {
      id: "items",
      label: "Moments",
      fields: [
        { id: "title", label: "Moment", type: "text", placeholder: "Add a moment", required: true },
        { id: "note", label: "Details", type: "text", placeholder: "What makes this matter?", required: false },
        { id: "score", label: "Impact", type: "number", required: true },
        { id: "done", label: "Complete", type: "boolean", required: false }
      ]
    }
  ],
  navigation: {
    type: "tabs",
    initialScreenId: "home",
    tabs: [
      { screenId: "home", label: "Now", icon: "⚡" },
      { screenId: "create", label: "Create", icon: "＋" },
      { screenId: "pulse", label: "Pulse", icon: "↗" }
    ]
  },
  screens: [
    {
      id: "home",
      title: "Our Friend Group Of",
      components: [
        {
          id: "hero",
          type: "hero",
          title:
            "A focused mobile experience for our friend group of six keeps losing track of who chose dinner. record who picked last…",
          body: "Built for People who need this in the moment.",
          emoji: "⚡"
        },
        { id: "stat", type: "stat", title: "Active moments", value: "{{collections.items.count}}" },
        {
          id: "list",
          type: "recordList",
          title: "What needs attention",
          collection: "items",
          emptyText: "Your first moment is waiting."
        }
      ]
    },
    {
      id: "create",
      title: "Create a moment",
      components: [
        {
          id: "context",
          type: "text",
          title: "Make something happen",
          body: "It should instantly show whose turn it is to pick dinner.. Optimize for collaboration across our group of six friends."
        },
        { id: "form", type: "form", collection: "items", actionId: "createItem", fields: ["title", "note", "score"] }
      ]
    },
    {
      id: "pulse",
      title: "Live pulse",
      components: [
        { id: "progress", type: "progress", title: "Momentum", value: 64 },
        { id: "chart", type: "barChart", title: "Impact building", collection: "items" },
        {
          id: "timeline",
          type: "timeline",
          title: "Recent activity",
          collection: "items",
          emptyText: "Activity will appear here."
        }
      ]
    }
  ],
  actions: [
    { id: "createItem", type: "createRecord", label: "Create moment", collection: "items" },
    { id: "toggleItem", type: "toggleField", label: "Mark complete", collection: "items", field: "done" }
  ],
  seedData: {
    items: [
      { id: "spark", title: "First moment", note: "Open the app", score: 8, done: false },
      { id: "signal", title: "Make it visible", note: "See the most important state", score: 5, done: false }
    ]
  },
  demoSteps: [
    { label: "See the app understand the moment", screenId: "home" },
    { label: "Create a moment", screenId: "create", actionId: "createItem" },
    { label: "Watch the live pulse respond", screenId: "pulse" }
  ]
};

/**
 * Product DNA remembered by Summon Memoir for this app. Preserved so the
 * standalone source keeps the same intent that shaped the generated AppSpec.
 */
export const productDNA = [
  "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.",
  "It should instantly show whose turn it is to pick dinner.",
  "Optimize for collaboration across our group of six friends."
];
