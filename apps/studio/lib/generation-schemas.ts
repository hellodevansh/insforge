/** OpenRouter-compatible JSON schemas + generation constraints. */

export const interviewSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    questions: {
      type: "array",
      items: { type: "string" }
    }
  },
  required: ["questions"]
} as const;

export const productBriefGenerationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    oneSentencePromise: { type: "string" },
    targetUser: { type: "string" },
    primaryWorkflow: { type: "array", items: { type: "string" } },
    visualDirection: { type: "string" },
    requiredCapabilities: { type: "array", items: { type: "string" } },
    mockedCapabilities: { type: "array", items: { type: "string" } }
  },
  required: [
    "name",
    "oneSentencePromise",
    "targetUser",
    "primaryWorkflow",
    "visualDirection",
    "requiredCapabilities",
    "mockedCapabilities"
  ]
} as const;

export const appSpecGenerationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    version: { type: "integer", enum: [1] },
    metadata: {
      type: "object",
      additionalProperties: false,
      properties: {
        name: { type: "string" },
        tagline: { type: "string" },
        emojiIcon: { type: "string" }
      },
      required: ["name", "tagline", "emojiIcon"]
    },
    theme: {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["light", "dark"] },
        primary: { type: "string" },
        accent: { type: "string" },
        background: { type: "string" },
        surface: { type: "string" },
        text: { type: "string" },
        radius: { type: "string", enum: ["sharp", "soft", "round"] }
      },
      required: ["mode", "primary", "accent", "background", "surface", "text", "radius"]
    },
    collections: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          label: { type: "string" },
          fields: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                id: { type: "string" },
                label: { type: "string" },
                type: { type: "string", enum: ["text", "number", "boolean", "select"] },
                placeholder: { type: "string" },
                options: { type: "array", items: { type: "string" } },
                required: { type: "boolean" }
              },
              required: ["id", "label", "type", "placeholder"]
            }
          }
        },
        required: ["id", "label", "fields"]
      }
    },
    navigation: {
      type: "object",
      additionalProperties: false,
      properties: {
        type: { type: "string", enum: ["tabs", "stack"] },
        initialScreenId: { type: "string" },
        tabs: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              screenId: { type: "string" },
              label: { type: "string" },
              icon: { type: "string" }
            },
            required: ["screenId", "label", "icon"]
          }
        }
      },
      required: ["type", "initialScreenId"]
    },
    screens: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          title: { type: "string" },
          components: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              properties: {
                id: { type: "string" },
                type: {
                  type: "string",
                  enum: ["hero", "text", "stat", "card", "recordList", "form", "button", "progress", "barChart", "timeline", "aiResult", "emptyState"]
                },
                title: { type: "string" },
                body: { type: "string" },
                emoji: { type: "string" },
                value: { type: "string" },
                collection: { type: "string" },
                field: { type: "string" },
                fields: { type: "array", items: { type: "string" } },
                actionId: { type: "string" },
                emptyText: { type: "string" }
              },
              required: ["id", "type"]
            }
          }
        },
        required: ["id", "title", "components"]
      }
    },
    actions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          id: { type: "string" },
          type: {
            type: "string",
            enum: ["navigate", "back", "createRecord", "updateRecord", "deleteRecord", "incrementField", "toggleField", "runAI", "showToast", "openUrl", "mockIntegration"]
          },
          label: { type: "string" },
          target: { type: "string" },
          collection: { type: "string" },
          field: { type: "string" }
        },
        required: ["id", "type"]
      }
    },
    seedData: {
      type: "object",
      additionalProperties: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: {
            oneOf: [
              { type: "string" },
              { type: "number" },
              { type: "boolean" }
            ]
          }
        }
      }
    },
    demoSteps: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          label: { type: "string" },
          screenId: { type: "string" },
          actionId: { type: "string" }
        },
        required: ["label", "screenId"]
      }
    }
  },
  required: ["version", "metadata", "theme", "collections", "navigation", "screens", "actions", "seedData", "demoSteps"]
} as const;

export const APP_SPEC_GENERATION_RULES = `
Technical constraints:
- Maximum 4 screens, 4 collections, 30 total components.
- seedData must be an empty object {} — never preload demo records.
- Hex colors only (#RRGGBB). High contrast text on surfaces.
- Every screenId in navigation must exist in screens.
- Every actionId on form/button must exist in actions.
- seedData keys must match collection ids.
- If navigation.type is tabs, use the tab count from the design mandate (2 or 4 — never default to 3).
- If navigation.type is stack, omit tabs or leave tabs empty.
- Every form field must include a domain-specific placeholder string.
- Follow the design mandate mode, palette, navigation type, and radius exactly.
`;

export const applicationGenerationSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    brief: productBriefGenerationSchema,
    spec: appSpecGenerationSchema
  },
  required: ["brief", "spec"]
} as const;
