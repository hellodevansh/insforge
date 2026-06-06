# Summon

Summon turns a natural-language product idea into an immediately interactive
native app, remembers the user's Product DNA with Memoir, and hands the validated
application to Devin for permanent source generation.

## Run locally

```bash
cp .env.example apps/studio/.env.local
cp .env.example apps/runtime/.env
npm install
npm run dev
```

In another terminal:

```bash
npm run dev:runtime
```

The Studio works without credentials using deterministic generation and local
persistence. Add sponsor credentials to activate Vercel AI Gateway, Limrun, and
Devin. Initialize Memoir with:

```bash
uv python install 3.12
uv tool install memoir-ai --python 3.12
npm run memoir:init
```

Apply `migrations/001_summon.sql` to the linked InsForge project for the
production data model.

For a judging-day Limrun session, expose Studio with a Cloudflare quick tunnel,
set `PUBLIC_STUDIO_URL` to that URL, and select **Limrun iPhone** in Studio. The
live phone opens `/live/stage`, acknowledges each rendered version, and follows
new generations automatically.

## Demo flow

1. Ask for any safe mobile app.
2. Answer two product questions.
3. Watch the app appear and interact with it.
4. Request a natural-language transformation.
5. Show Product DNA being remembered.
6. Start Devin to create the permanent standalone source.
