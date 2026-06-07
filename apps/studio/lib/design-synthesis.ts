/**
 * Distilled from installed UI skills (frontend-design, ui-ux-pro-max,
 * effective-ui-design, mobile-design, web-design-guidelines).
 * Injected into Summon AI generation — not read at runtime by the app.
 */

export const ELITE_DESIGN_SYNTHESIS = `
## Priority order: function first, then form

1. **Coherent product** — every screen and button serves the locked requirements workflow.
2. **Useful actions** — no decorative buttons; forms create real data; lists show real entities.
3. **Distinct aesthetics** — only after the app makes sense.

## Elite UI — knock-your-socks-off bar (within functional constraints)

You are shipping interfaces people screenshot and share. Every app must feel like a real product studio built it — not a template, not "AI slop."

### Aesthetic commitment (Anthropic frontend-design)
- Pick ONE bold tone per app and execute with precision: editorial magazine, luxury refined, playful toy, brutalist raw, retro-futuristic, organic natural, art deco geometric, soft pastel, industrial utilitarian, maximalist chaos, or refined minimal.
- Differentiation: what is the ONE unforgettable detail? (typography pairing, accent stripe, asymmetric hero, dramatic stat, witty empty state)
- NEVER converge on generic choices: Inter/Roboto/Arial, purple-gradient-on-white, Space Grotesk every time, predictable hero-stat-list sandwich.
- Dominant color + sharp accent beats timid evenly-distributed palettes.
- Backgrounds have atmosphere: gradient meshes, subtle grain, layered surfaces — not flat grey boxes everywhere.

### Mobile-first (mobile-design + ui-ux-pro-max)
- Touch targets feel generous (44–48pt minimum); primary actions sit in thumb zone.
- One primary action per screen — visually dominant, verb+noun label.
- Platform-respectful navigation: stack OR 2/4 tabs with domain labels — never cliché 3-tab dark bar.
- Progressive disclosure: don't overwhelm; empty apps should feel inviting via emptyState components, not fake data.
- Press feedback on every tappable row and button (visual state change).

### Typography & hierarchy (effective-ui-design)
- Clear type scale: display (hero) > screen title > section label > body > caption.
- High contrast: 4.5:1 minimum on all text; no grey-on-grey.
- Strongest info first in lists and cards; scannable in under 2 seconds.
- Copy is product-native and witty — never instructional boilerplate.

### Motion & flow (renderer + generation intent)
- Screens should feel connected — user always knows the next action
- Tab switches and form submits should feel responsive (press feedback, toasts on save)
- Stats and charts reflect live user data — numbers change as they use the app
- Empty states invite the first real action with personality, not generic filler

### Component choreography
- Vary the OPENING component per screen: not every screen starts with hero.
- Mix: stat row, timeline, card stack, progress ring, barChart, aiResult, emptyState, form.
- Lists start EMPTY with in-world emptyText — seedData is always {}.
- Forms: visible labels, domain placeholders, single obvious submit.

### Forbidden AI aesthetics
- Charcoal + neon green startup palette (#08090D, #B9FF66)
- Dark mode + exactly 3 bottom tabs
- Identical layout across Summon apps
- Preloaded fake records
- "Home / Create / Settings" unless domain-appropriate
`;

export const INSTALLED_UI_SKILLS = [
  { id: "frontend-design", path: ".agents/skills/frontend-design", installs: "509K+" },
  { id: "web-design-guidelines", path: ".agents/skills/web-design-guidelines", installs: "370K+" },
  { id: "ui-ux-pro-max", path: ".agents/skills/ui-ux-pro-max", installs: "202K+" },
  { id: "effective-ui-design", path: ".agents/skills/effective-ui-design", installs: "WCAG baseline" },
  { id: "mobile-design", path: ".agents/skills/mobile-design", installs: "2.6K+" },
  { id: "summon-fluid-app-design", path: ".cursor/skills/summon-fluid-app-design", installs: "project" }
] as const;
