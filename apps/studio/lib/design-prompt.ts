/**
 * Fluid mobile UX rules for AppSpec generation.
 * Derived from effective-ui-design (WCAG, hierarchy, spacing, copy) and Summon runtime constraints.
 */

export const FLUID_APP_DESIGN_RULES = `
## Fluid UX — every app is a new product

You are designing a REAL shipped mobile app, not filling a template. Two Summon apps must never share the same information architecture, tab names, screen purposes, or component layout.

### Forbidden (never do these)
- Generic tab labels: "Home", "Create", "Pulse", "Now", "Settings" unless the product domain genuinely uses that word
- Generic screen ids: home / create / pulse unless unavoidable — prefer domain ids (e.g. garden, filing_booth, boss_raid)
- Copy-paste layouts: hero + stat + recordList on every screen
- Placeholder copy: "Lorem ipsum", "Add details", "Untitled", "Make something happen", "Your first X is waiting"
- Reusing the same 3-screen formula for every app
- Generic collection named "items" unless the product is literally about items
- Fields named title / note / score unless that matches the domain
- Default "startup dark mode + 3 bottom tabs + neon accent" — this is overused; follow the design mandate instead
- Summon studio colors (#08090D, #B9FF66) or similar charcoal+neon-green combos

### Required (always do these)
- Follow the per-build design mandate (mode, navigation type, tab count, palette, radius, layout archetype)
- Derive navigation from the product workflow (stack OR 2/4 tabs — avoid exactly 3 dark tabs)
- Name every tab, screen, and action in the product's voice
- Design 2–4 screens with DISTINCT jobs — no duplicate-purpose screens
- Use 4–8 components per screen, varied types: hero, stat, card, recordList, form, button, progress, barChart, timeline, aiResult, emptyState
- Write field labels and placeholders in-domain ("Grievance", "Drama level", not "Title", "Details")
- **Start empty**: seedData must be {} — no preloaded records; lists show emptyState/emptyText until the user creates data
- Theme: pick mode + 6 hex colors that match visualDirection (high contrast text 4.5:1 on surfaces)
- radius: sharp = editorial/serious, soft = consumer, round = playful
- One clear primary action per screen; verb+noun button labels ("File complaint", "Start raid")
- emptyText on lists must be in-world ("No complaints yet — suspiciously peaceful")

### Visual hierarchy
- Hero: one bold promise, short supporting line — not instructions
- Stats: domain-specific metrics with {{collections.X.count}} bindings ONLY on stat.value — never in body/title/emptyText
- aiResult: static guidance only — use recordList for anything that changes with user data
- Cards and lists: scannable; strongest info first
- Forms: only fields needed for the core loop; helpful placeholders

### Component variety examples (mix, don't repeat one pattern)
- Social app: feed timeline + profile stat + friend card grid
- Game: progress + barChart + boss card list
- Utility: stat row + quick-action buttons + recent timeline
- Creative tool: aiResult + form + gallery recordList
`;

export const PRODUCT_BRIEF_DESIGN_RULES = `
Include visualDirection with specific personality (e.g. "Neon arcade dark mode with chunky type" not "modern and clean").
primaryWorkflow steps must be user-facing actions in the product's language, not engineering steps.
`;
