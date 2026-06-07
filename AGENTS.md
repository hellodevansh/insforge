# AGENTS.md

<!-- INSFORGE:START -->
## InsForge backend

This project uses [InsForge](https://insforge.dev): an all-in-one, open-source Postgres-based backend (BaaS) that gives this app a database, authentication, file storage, edge functions, realtime, an AI model gateway, and payments through one platform.

- **Project:** **oss-project** (API base `https://a4dvk79d.us-east.insforge.app`)
- **Skills:** these InsForge skills are installed for supported coding agents. Reach for them before implementing any InsForge feature instead of guessing the API:
  - `insforge`: app code with the `@insforge/sdk` client (database CRUD, auth, storage, edge functions, realtime, AI, email, and Stripe payments).
  - `insforge-cli`: backend and infrastructure via the `insforge` CLI (projects, SQL, migrations, RLS policies, storage buckets, functions, secrets, payment setup, schedules, deploys).
  - `insforge-debug`: diagnosing failures (SDK/HTTP errors, RLS denials, auth and OAuth issues) and running security or performance audits.
  - `insforge-integrations`: wiring external auth providers (Clerk, Auth0, WorkOS, Better Auth, etc.) for JWT-based RLS, or the OKX x402 payment facilitator.
  - `find-skills`: discovering additional skills on demand.
- **Credentials:** app code reads keys from `.env.local`; the CLI reads `.insforge/project.json`. Never hardcode or commit keys.

Key patterns:

- Database inserts take an array: `insert([{ ... }])`.
- Reference users with `auth.users(id)`; use `auth.uid()` in RLS policies.
- For storage uploads, persist both the returned `url` and `key`.
<!-- INSFORGE:END -->

## Summon app generation

When generating or reviewing AppSpec, product briefs, or mobile UI, read skills in this order:

| Skill | Path | Role |
|-------|------|------|
| **summon-fluid-app-design** | `.cursor/skills/summon-fluid-app-design/` | Bespoke apps, empty start, no templates |
| **frontend-design** | `.agents/skills/frontend-design/` | Bold aesthetics, anti–AI-slop (509K+ installs) |
| **ui-ux-pro-max** | `.agents/skills/ui-ux-pro-max/` | 50+ styles, palettes, UX guidelines (202K+ installs) |
| **web-design-guidelines** | `.agents/skills/web-design-guidelines/` | Vercel a11y/UX audit rules (370K+ installs) |
| **effective-ui-design** | `.agents/skills/effective-ui-design/` | WCAG, 8pt grid, typography, contrast |
| **mobile-design** | `.agents/skills/mobile-design/` | Touch-first, thumb zone, platform patterns |

- Cursor rule: `.cursor/rules/ui-design.mdc` (auto-applies on UI file edits)
- Synthesized generation rules: `apps/studio/lib/design-synthesis.ts` → injected via `ai.ts` / `generator.ts`
- Per-build variety: `apps/studio/lib/design-diversity.ts`

Install more skills: `npx skills find <query>` then `npx skills add owner/repo@skill -y`

