import { z } from "zod";

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const bindingValue = z.union([z.string(), z.number(), z.boolean()]);

export const productBriefSchema = z.object({
  name: z.string().min(1).max(40),
  oneSentencePromise: z.string().min(1).max(180),
  targetUser: z.string().min(1).max(120),
  primaryWorkflow: z.array(z.string()).min(1).max(6),
  visualDirection: z.string().min(1).max(280),
  requiredCapabilities: z.array(z.string()).max(8),
  mockedCapabilities: z.array(z.string()).max(5)
});

export const themeSchema = z.object({
  mode: z.enum(["light", "dark"]),
  primary: color,
  accent: color,
  background: color,
  surface: color,
  text: color,
  radius: z.enum(["sharp", "soft", "round"])
});

export const fieldSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  type: z.enum(["text", "number", "boolean", "select"]),
  placeholder: z.string().max(80).optional(),
  options: z.array(z.string()).max(8).optional(),
  required: z.boolean().default(false)
});

export const collectionSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  fields: z.array(fieldSchema).min(1).max(8)
});

export const actionSchema = z.object({
  id: z.string().min(1).max(40),
  type: z.enum([
    "navigate",
    "back",
    "createRecord",
    "updateRecord",
    "deleteRecord",
    "incrementField",
    "toggleField",
    "runAI",
    "showToast",
    "openUrl",
    "mockIntegration"
  ]),
  label: z.string().max(80).optional(),
  target: z.string().max(80).optional(),
  collection: z.string().max(40).optional(),
  field: z.string().max(40).optional(),
  value: bindingValue.optional(),
  prompt: z.string().max(500).optional()
});

const baseComponent = z.object({
  id: z.string().min(1).max(40),
  type: z.enum([
    "hero",
    "text",
    "stat",
    "card",
    "recordList",
    "form",
    "button",
    "progress",
    "barChart",
    "timeline",
    "aiResult",
    "emptyState"
  ]),
  title: z.string().max(120).optional(),
  body: z.string().max(500).optional(),
  emoji: z.string().max(8).optional(),
  value: bindingValue.optional(),
  collection: z.string().max(40).optional(),
  actionId: z.string().max(40).optional(),
  fields: z.array(z.string()).max(8).optional(),
  emptyText: z.string().max(180).optional(),
  color: color.optional()
});

export const screenSchema = z.object({
  id: z.string().min(1).max(40),
  title: z.string().min(1).max(80),
  components: z.array(baseComponent).min(1).max(12)
});

export const appSpecSchema = z.object({
  version: z.literal(1),
  metadata: z.object({
    name: z.string().min(1).max(40),
    tagline: z.string().min(1).max(140),
    emojiIcon: z.string().min(1).max(8)
  }),
  theme: themeSchema,
  collections: z.array(collectionSchema).max(4),
  navigation: z.object({
    type: z.enum(["tabs", "stack"]),
    initialScreenId: z.string(),
    tabs: z.array(z.object({
      screenId: z.string(),
      label: z.string().max(30),
      icon: z.string().max(8)
    })).max(4).optional()
  }),
  screens: z.array(screenSchema).min(1).max(4),
  actions: z.array(actionSchema).max(16),
  seedData: z.record(z.array(z.record(z.unknown())).max(8)),
  demoSteps: z.array(z.object({
    label: z.string().max(100),
    screenId: z.string(),
    actionId: z.string().optional()
  })).max(6)
}).superRefine((spec, context) => {
  const componentCount = spec.screens.reduce((total, screen) => total + screen.components.length, 0);
  if (componentCount > 30) {
    context.addIssue({ code: "custom", message: "AppSpec cannot contain more than 30 components" });
  }
  const bytes = new TextEncoder().encode(JSON.stringify(spec)).length;
  if (bytes > 50_000) {
    context.addIssue({ code: "custom", message: "AppSpec cannot exceed 50 KB" });
  }
});

export const extractedMemorySchema = z.object({
  path: z.string().regex(/^(preferences\.(visual|product|interaction|technical)|requirements\.[a-zA-Z0-9_-]+|rejections\.[a-zA-Z0-9_-]+|lessons\.generation)\.[a-zA-Z0-9_.-]+$/),
  content: z.string().min(1).max(300),
  confidence: z.number().min(0).max(1),
  action: z.enum(["remember", "forget"])
});

export type ProductBrief = z.infer<typeof productBriefSchema>;
export type AppSpec = z.infer<typeof appSpecSchema>;
export type AppAction = z.infer<typeof actionSchema>;
export type AppComponent = z.infer<typeof baseComponent>;
export type ExtractedMemory = z.infer<typeof extractedMemorySchema>;

export const fixtureSpecs: Record<string, AppSpec> = {
  plants: appSpecSchema.parse({
    version: 1,
    metadata: {
      name: "Leaf Me Alone",
      tagline: "Your plants finally have a voice.",
      emojiIcon: "🌱"
    },
    theme: {
      mode: "dark",
      primary: "#83F28F",
      accent: "#F9E076",
      background: "#08130C",
      surface: "#14251A",
      text: "#F4FFF5",
      radius: "round"
    },
    collections: [{
      id: "plants",
      label: "Plants",
      fields: [
        { id: "name", label: "Plant name", type: "text", required: true },
        { id: "mood", label: "Mood", type: "select", options: ["Thriving", "Thirsty", "Dramatic"], required: true },
        { id: "water", label: "Water level", type: "number", required: true }
      ]
    }],
    navigation: {
      type: "tabs",
      initialScreenId: "home",
      tabs: [
        { screenId: "home", label: "Garden", icon: "🌿" },
        { screenId: "add", label: "New plant", icon: "➕" }
      ]
    },
    screens: [
      {
        id: "home",
        title: "Garden hotline",
        components: [
          { id: "hero", type: "hero", emoji: "🪴", title: "Your plants have complaints.", body: "They have been holding this in for weeks." },
          { id: "count", type: "stat", title: "Voices in your garden", value: "{{collections.plants.count}}" },
          { id: "list", type: "recordList", collection: "plants", title: "Latest complaints", emptyText: "Suspiciously quiet." }
        ]
      },
      {
        id: "add",
        title: "Introduce a plant",
        components: [
          { id: "intro", type: "text", title: "Who needs representation?", body: "Add a plant and let it speak its truth." },
          { id: "form", type: "form", collection: "plants", fields: ["name", "mood", "water"], actionId: "addPlant" }
        ]
      }
    ],
    actions: [
      { id: "addPlant", type: "createRecord", collection: "plants", label: "Let it speak" }
    ],
    seedData: {
      plants: [
        { id: "monstera", name: "Monstera", mood: "Dramatic", water: 22 },
        { id: "fern", name: "Fernando", mood: "Thirsty", water: 11 }
      ]
    },
    demoSteps: [
      { label: "Meet the garden", screenId: "home" },
      { label: "Give a plant a voice", screenId: "add", actionId: "addPlant" }
    ]
  })
};

export {
  discoveryAnswerText,
  formatRequirementsForGeneration,
  productRequirementsSchema,
  type DiscoveryState,
  type InterviewTurn,
  type ProductRequirements
} from "./discovery";

export {
  hasAnyBinding,
  hasInvalidBindings,
  hasUnsupportedCopyBinding,
  isValidStatBinding,
  resolveBindingValue,
  resolveBindings,
  sanitizeCopyField,
  sanitizeSpecCopy,
  type BindingRecord
} from "./bindings";

export {
  applyRecordAction,
  isClientSideAction,
  resolveRecordTapAction,
  resolveScreen,
  resolveScreenId,
  sanitizeRecordPayload,
  type AppRecord as RuntimeAppRecord
} from "./action-runtime";

export {
  canNavigateBack,
  listScreenForCollection,
  nextNavigationStack,
  popNavigationStack,
  resolveBackTarget,
  screenIsReachableViaTabs,
  screensNeedingBackButton,
  stackAfterCreateRecord,
  tabScreenIds
} from "./navigation-runtime";
