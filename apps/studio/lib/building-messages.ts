/** Rotating quips shown while Summon builds the app — never shown in the product itself. */
export const BUILDING_BITES = [
  "Teaching buttons what they're supposed to do…",
  "Negotiating with the empty states…",
  "Convincing tabs they aren't all called Home…",
  "Arguing with generic copy. Generic copy is losing.",
  "Wireframing in a parallel universe. Results incoming.",
  "Bribing the color palette to be distinctive…",
  "Making sure every list starts empty on purpose.",
  "Checking that rotate actually rotates something.",
  "Explaining to the AI what your group actually meant.",
  "Polishing the thing you'll tap first.",
  "Removing three decorative buttons that nobody asked for.",
  "Naming screens like a human, not a template.",
  "Syncing workflow steps to real thumbs…",
  "Almost there. The app is putting on its shoes.",
  "Forging navigation that makes sense after one glance.",
  "Locking requirements into pixels…",
  "Your app is warming up. Don't refresh — magic in progress.",
  "Turning 'we always forget' into 'we always know'…",
  "One more pass. We like this one.",
  "Summoning something your group will actually open."
];

export function pickBuildingBite(seed: number) {
  return BUILDING_BITES[Math.abs(seed) % BUILDING_BITES.length];
}
