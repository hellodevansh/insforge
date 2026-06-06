# Whose Turn

Standalone React Native (Expo) app exported by Devin from Summon app
`b82fa444-d365-40e6-b0f5-ec3c5985f104`, generated from the validated `AppSpec`
served at `/api/live/stage`.

## Product DNA

> Our friend group of six keeps losing track of who chose dinner. Record who
> picked last and show whose turn it is next.

The person who has picked the fewest times is always "next", so the rotation
stays fair without anyone keeping score in their head.

## Screens

- **Tonight** — Highlights the next picker and the full rotation ordered by pick
  count. Tap **Picked!** on a diner to record the restaurant they chose; their
  pick count increments and the rotation re-sorts.
- **Roster** — Add or remove members of the group.
- **Stats** — A picks-per-person bar chart plus the most recent restaurant each
  person chose.

## Behavior

State and rotation logic live in `src/store.ts`. `nextPicker` returns the diner
with the fewest picks (ties resolve to the first in the list). Recording a pick
increments `picks` and stores `lastPick`, which keeps the rotation honest.

## Run locally

```bash
npm install
npm run start   # expo start
```

## Checks

```bash
npm run typecheck
npm run test
```
