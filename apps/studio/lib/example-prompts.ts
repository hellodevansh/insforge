export type ExamplePrompt = {
  emoji: string;
  title: string;
  hint: string;
  prompt: string;
  category?: "group" | "sports";
};

/** Group rituals & custom rules — real friction, no off-the-shelf app fits. */
export const groupExamplePrompts: ExamplePrompt[] = [
  {
    emoji: "🎲",
    title: "House rules scorer",
    hint: "Mutating rules · rounds · disputed points",
    prompt: "Scorekeeper for our board game nights — we change house rules every session. Capture the rules, log rounds, and settle disputed points.",
    category: "group"
  },
  {
    emoji: "🍽",
    title: "Dinner rotation",
    hint: "Who picked last · whose turn next",
    prompt: "Our friend group of six keeps losing track of who chose dinner. Record who picked last and show whose turn it is next.",
    category: "group"
  },
  {
    emoji: "🚗",
    title: "Carpool turns",
    hint: "Who drove · who's up · recurring ride",
    prompt: "We carpool to the same weekly thing. Track who drove last, who's scheduled next, and when someone swaps out.",
    category: "group"
  },
  {
    emoji: "🧹",
    title: "Chore rotation",
    hint: "Custom tasks · fair turns · done or not",
    prompt: "Roommate chore wheel with our actual tasks — not a generic list. Rotate turns, mark done, see what's overdue.",
    category: "group"
  },
  {
    emoji: "♠️",
    title: "Poker night ledger",
    hint: "Buy-ins · rebuys · settle at end",
    prompt: "Home poker game tracker — buy-ins, rebuys, and who owes what at the end of the night, using our house rules.",
    category: "group"
  },
  {
    emoji: "📖",
    title: "Book club queue",
    hint: "Pick order · host · who read it",
    prompt: "Our book club rotates who picks and who hosts. Track the queue, past picks, and who finished the current book.",
    category: "group"
  }
];

/** Sports & team logistics — lineups, subs, runs, league side bets. */
export const sportsExamplePrompts: ExamplePrompt[] = [
  {
    emoji: "⚽",
    title: "Saturday lineup",
    hint: "Positions · starters · subs",
    prompt: "Youth soccer coach lineup picker for Saturday games — 11 starters with positions (GK, defense, mid, forward), bench subs, and mark who played last week.",
    category: "sports"
  },
  {
    emoji: "🏀",
    title: "Pickup runs",
    hint: "Who's in · court fee · waitlist",
    prompt: "Weekly pickup basketball at the park — track who's confirmed, who's on the waitlist, who paid court fees, and whose turn it is to bring the ball.",
    category: "sports"
  },
  {
    emoji: "🥎",
    title: "Softball batting order",
    hint: "Lineup · innings · subs",
    prompt: "Rec league softball team — set batting order before each game, log subs and innings played, and rotate who sits so everyone gets fair time.",
    category: "sports"
  },
  {
    emoji: "🏈",
    title: "Fantasy side bets",
    hint: "Weekly props · who paid · standings",
    prompt: "Friend-group fantasy football side bet tracker — log weekly prop bets, buy-ins, who paid, and running standings through the season.",
    category: "sports"
  },
  {
    emoji: "🏃",
    title: "Run club miles",
    hint: "Pace groups · weekly total · done",
    prompt: "Neighborhood run club — sign up for Saturday long run pace groups, log miles for the week, and mark runs complete.",
    category: "sports"
  },
  {
    emoji: "🎾",
    title: "Tennis ladder",
    hint: "Rank · challenge · match result",
    prompt: "Club tennis ladder — track player rank, who challenged whom, match scores, and who moves up or down after each week.",
    category: "sports"
  }
];

export const examplePrompts: ExamplePrompt[] = [
  ...groupExamplePrompts,
  ...sportsExamplePrompts
];

const FEATURED_SPORTS_TITLE = "Saturday lineup";

function hashSeed(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return hash;
}

/** Rotate landing suggestions — always surface the lineup demo plus a mixed set. */
export function pickSessionExamples(seed?: string, count = 6): ExamplePrompt[] {
  const sessionSeed = seed ?? `${Date.now()}`;
  const lineup = sportsExamplePrompts.find((example) => example.title === FEATURED_SPORTS_TITLE)!;
  const pool = examplePrompts.filter((example) => example.title !== FEATURED_SPORTS_TITLE);

  const start = hashSeed(sessionSeed) % pool.length;
  const picked: ExamplePrompt[] = [lineup];
  for (let offset = 0; picked.length < count && offset < pool.length; offset += 1) {
    const candidate = pool[(start + offset) % pool.length];
    if (!picked.some((example) => example.title === candidate.title)) {
      picked.push(candidate);
    }
  }
  return picked.slice(0, count);
}

/** Copy-paste demos for sports — same prompts as suggestions, grouped for docs/scripts. */
export const sportsDemoPrompts = sportsExamplePrompts.map((example) => example.prompt);
