// AUTO-CAPTURED from the Summon Studio live stage endpoint
// (GET /api/live/stage) for Summon app 3585559b-8907-4aa6-9133-f034de277fd5.
//
// This is the validated AppSpec that defined the interactive runtime. It is kept
// here verbatim so the standalone app preserves the generated theme, metadata,
// and product DNA. The hand-written screens in src/screens implement the real
// product workflow described by this spec and the captured Product DNA.

export const SOURCE_APP_ID = "3585559b-8907-4aa6-9133-f034de277fd5";

export interface AppSpecTheme {
  mode: "light" | "dark";
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  radius: "sharp" | "soft" | "round";
}

export interface AppSpecMetadata {
  name: string;
  tagline: string;
  emojiIcon: string;
}

export interface AppSpec {
  version: number;
  metadata: AppSpecMetadata;
  theme: AppSpecTheme;
  [key: string]: unknown;
}

export const appSpec: AppSpec = {
  "version": 1,
  "metadata": {
    "name": "Our Friend Group Of",
    "tagline": "A focused mobile experience for our friend group of six keeps losing track of who chose dinner. record who picked last and show whose turn i",
    "emojiIcon": "⚡"
  },
  "theme": {
    "mode": "dark",
    "primary": "#7DE2FF",
    "accent": "#FF6BD6",
    "background": "#080A0F",
    "surface": "#151925",
    "text": "#F7F8FF",
    "radius": "round"
  },
  "collections": [
    {
      "id": "items",
      "label": "Moments",
      "fields": [
        {
          "id": "title",
          "label": "Moment",
          "type": "text",
          "placeholder": "Add a moment",
          "required": true
        },
        {
          "id": "note",
          "label": "Details",
          "type": "text",
          "placeholder": "What makes this matter?",
          "required": false
        },
        {
          "id": "score",
          "label": "Impact",
          "type": "number",
          "required": true
        },
        {
          "id": "done",
          "label": "Complete",
          "type": "boolean",
          "required": false
        }
      ]
    }
  ],
  "navigation": {
    "type": "tabs",
    "initialScreenId": "home",
    "tabs": [
      {
        "screenId": "home",
        "label": "Now",
        "icon": "⚡"
      },
      {
        "screenId": "create",
        "label": "Create",
        "icon": "＋"
      },
      {
        "screenId": "pulse",
        "label": "Pulse",
        "icon": "↗"
      }
    ]
  },
  "screens": [
    {
      "id": "home",
      "title": "Our Friend Group Of",
      "components": [
        {
          "id": "hero",
          "type": "hero",
          "title": "A focused mobile experience for our friend group of six keeps losing track of who chose dinner. record who picked last…",
          "body": "Built for People who need this in the moment.",
          "emoji": "⚡"
        },
        {
          "id": "stat",
          "type": "stat",
          "title": "Active moments",
          "value": "{{collections.items.count}}"
        },
        {
          "id": "list",
          "type": "recordList",
          "title": "What needs attention",
          "collection": "items",
          "emptyText": "Your first moment is waiting."
        }
      ]
    },
    {
      "id": "create",
      "title": "Create a moment",
      "components": [
        {
          "id": "context",
          "type": "text",
          "title": "Make something happen",
          "body": "The first magical moment is instantly seeing whose turn it is to pick dinner tonight.. Optimize for a small group of six friends sharing a recurring dinner ritual."
        },
        {
          "id": "form",
          "type": "form",
          "collection": "items",
          "actionId": "createItem",
          "fields": [
            "title",
            "note",
            "score"
          ]
        }
      ]
    },
    {
      "id": "pulse",
      "title": "Live pulse",
      "components": [
        {
          "id": "progress",
          "type": "progress",
          "title": "Momentum",
          "value": 64
        },
        {
          "id": "chart",
          "type": "barChart",
          "title": "Impact building",
          "collection": "items"
        },
        {
          "id": "timeline",
          "type": "timeline",
          "title": "Recent activity",
          "collection": "items",
          "emptyText": "Activity will appear here."
        }
      ]
    }
  ],
  "actions": [
    {
      "id": "createItem",
      "type": "createRecord",
      "label": "Create moment",
      "collection": "items"
    },
    {
      "id": "toggleItem",
      "type": "toggleField",
      "label": "Mark complete",
      "collection": "items",
      "field": "done"
    }
  ],
  "seedData": {
    "items": [
      {
        "id": "spark",
        "title": "First moment",
        "note": "Open the app",
        "score": 8,
        "done": false
      },
      {
        "id": "signal",
        "title": "Make it visible",
        "note": "See the most important state",
        "score": 5,
        "done": false
      }
    ]
  },
  "demoSteps": [
    {
      "label": "See the app understand the moment",
      "screenId": "home"
    },
    {
      "label": "Create a moment",
      "screenId": "create",
      "actionId": "createItem"
    },
    {
      "label": "Watch the live pulse respond",
      "screenId": "pulse"
    }
  ]
} as const;
