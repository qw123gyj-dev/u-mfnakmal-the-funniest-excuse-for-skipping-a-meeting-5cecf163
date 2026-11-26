/**
 * The Funniest Excuse for Skipping a Meeting
 * -------------------------------------------
 * make.fun competition: u-mfnakmal-the-funniest-excuse-for-skipping-a-meeting-5cecf163
 *
 * The job: write ONE funny line, at most 200 characters, that excuses the
 * writer from a pointless work meeting or Zoom call. The line is the whole
 * entry. A judge model pairs excuses head to head and keeps the sharper,
 * more relatable laugh.
 *
 * The judge weighs the lines on these criteria, most important first:
 *   1. Is a funny one-line excuse for skipping a pointless work meeting
 *      or Zoom call, and loses to any excuse that is on the subject.
 *   2. Lands a sharp, surprising turn that earns the laugh, not just a
 *      mild smile.
 *   3. Feels true to office life, so the laugh arrives with a nod of
 *      recognition.
 *   4. Says it in one tight line, with no wasted words or throat-clearing.
 *   5. Finds a fresh angle rather than a stock excuse about bad wifi, a
 *      cat or a dentist.
 *
 * Two extra rules from the brief shape the whole pool: an excuse that
 * needs explaining has already lost the laugh, and length for its own
 * sake does not count. So every candidate below is a single sentence (or
 * a sentence plus a short clause), reads cleanly in one pass, and carries
 * its joke in a turn at the end rather than in a setup up front.
 *
 * This program is a deterministic entry picker. It holds a hand-written
 * pool of candidate lines, scores each one against the judge's published
 * criteria with an explicit, deterministic scorer, picks the best, checks
 * the gate (single line, 1-200 characters, not only whitespace), writes
 * it to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback /output/entry.txt),
 * reads the file back and verifies the bytes match exactly.
 *
 * Node 22, standard library only. No network, no randomness, no secrets.
 * Deterministic: the same input always picks the same line.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** One candidate line plus the human reasoning behind it. */
interface Candidate {
  /** The line itself, exactly as it would be submitted. */
  text: string;
  /** Where the joke lives: the turn, surprise or punchline. */
  joke: string;
  /** Why a room of office workers would nod in recognition. */
  truth: string;
}

/** One scored criterion, so the total can be audited line by line. */
interface CriterionScore {
  /** Short name of the judge criterion, in the judge's own order. */
  name: string;
  /** Points awarded, 0..max. */
  points: number;
  /** Maximum points for this criterion. */
  max: number;
  /** One line of reasoning for the points awarded. */
  reason: string;
}

/** A candidate with its full score breakdown attached. */
interface ScoredCandidate {
  candidate: Candidate;
  criteria: CriterionScore[];
  total: number;
}

// ---------------------------------------------------------------------------
// Gate constants (from the competition kit, sealed scorer rules)
// ---------------------------------------------------------------------------

/** Maximum characters the gate allows in entry.txt. */
const GATE_MAX_CHARS = 200;
/** Minimum characters the gate allows in entry.txt. */
const GATE_MIN_CHARS = 1;

// ---------------------------------------------------------------------------
// Candidate pool
//
// Every line below was written by hand for THIS bounty only: each one is
// an excuse for skipping a pointless meeting, and none of them could have
// been written for any other bounty. No candidate uses the stock excuses
// the judge punishes — bad wifi, a cat, a dentist — not even as a setup,
// because the fifth criterion counts them against the line.
//
// The pool is deliberately varied across joke shapes so the scorer has a
// real choice to make: the meeting about meetings, the inanimate object
// that rebels, the calendar that turns against its owner, the promotion
// nobody wanted, the meeting that repeats itself, and the honest excuse
// that stops pretending. Each line is one sentence (or a sentence plus a
// short clause), stays well under 200 characters, and puts its turn at
// the end, where the reader meets it once and remembers it.
// ---------------------------------------------------------------------------

const CANDIDATES: Candidate[] = [
  {
    text: "Sorry, I can't make the meeting — my calendar just reminded me I already have a meeting with myself to discuss why I go to so many meetings.",
    joke: "The turn is the recursion: a meeting about meetings, scheduled against itself.",
    truth: "Everyone with a full calendar has had the meeting-about-meetings thought.",
  },
  {
    text: "I have to skip — my laptop finally agreed to update, and unlike this meeting, it asked for my permission first.",
    joke: "The turn is the comparison: a software update shows more manners than the meeting.",
    truth: "Forced updates and unasked-for meetings are both universal office pains.",
  },
  {
    text: "Sorry, I'm stuck in a meeting with my fridge about the team lunch, and unlike yours, it actually has an agenda.",
    joke: "The turn is the absurd upgrade: even the fridge runs a tighter meeting.",
    truth: "Agendas that say nothing are the most relatable meeting complaint there is.",
  },
  {
    text: "I can't attend: my out-of-office reply and I are in a disagreement, and it won the vote.",
    joke: "The turn is the democracy gag: the auto-reply outvotes its owner.",
    truth: "Out-of-office replies deciding your life is a small, shared office absurdity.",
  },
  {
    text: "Sorry, the meeting clashes with my standing appointment to stare at the wall and wonder what this meeting was going to achieve.",
    joke: "The turn is the honest trade: staring at a wall is presented as the better use of the hour.",
    truth: "Wondering what a meeting was supposed to achieve is a weekly ritual.",
  },
  {
    text: "I have to skip — I've run out of excuses, so I'm going with the honest one: I don't want to come, and the meeting doesn't want me either.",
    joke: "The turn is the confession that stops pretending: the excuse is that there is no excuse.",
    truth: "Every office worker has wanted to say exactly this out loud once.",
  },
  {
    text: "Sorry, my calendar double-booked me with an appointment I invented in 2019 and have been too committed to ever cancel.",
    joke: "The turn is the long con: a fake appointment from 2019 that is now too real to cancel.",
    truth: "Mystery calendar blocks everyone is afraid to delete are a real office habit.",
  },
  {
    text: "I can't make it — I just got promoted to Chief of Avoiding This Meeting, and the role starts immediately.",
    joke: "The turn is the fake promotion: skipping the meeting is itself the new job.",
    truth: "Meaningless job titles and instant promotions are office furniture.",
  },
  {
    text: "Sorry, my mute button and I are in couples therapy, and it asked for this hour alone.",
    joke: "The turn is the relationship gag: the mute button needs space from the relationship.",
    truth: "Living on mute is the defining condition of the Zoom era.",
  },
  {
    text: "I have to skip — I've already attended this exact meeting three times this week, and it never once introduced itself as new.",
    joke: "The turn is the personification: the meeting is a repeat offender that won't admit it.",
    truth: "The same meeting recurring under a new title is something everyone has lived through.",
  },
  {
    text: "Sorry, the invite said 'quick sync' and my watch just filed a complaint about false advertising.",
    joke: "The turn is the legal gag: the watch sues the invite for lying about its length.",
    truth: "'Quick sync' meaning an hour is the oldest joke in the office, and still true.",
  },
  {
    text: "I can't attend: I'm busy rehearsing my 'sounds good, thanks everyone' for a meeting that actually needs me.",
    joke: "The turn is the priority flip: rehearsing the empty sign-off matters more than attending.",
    truth: "'Sounds good, thanks everyone' is the line everyone says at the end of every call.",
  },
  {
    text: "Sorry, I tried to join, but the link took me to a meeting about a meeting, and I got lost between the agenda and the action items.",
    joke: "The turn is the maze: the meeting link leads deeper into meetings instead of into the meeting.",
    truth: "Meeting links that dump you into the wrong call are a shared war story.",
  },
  {
    text: "I have to miss it — my chair has officially filed for separation after too many hours of me sitting through meetings that could have been emails.",
    joke: "The turn is the divorce filing: the chair leaves over the meetings.",
    truth: "The meeting-that-could-have-been-an-email is the most nodded-at sentence in office life.",
  },
  {
    text: "Sorry, I can't come: my inbox just promoted me to full-time email reader, and the ceremony is during your meeting.",
    joke: "The turn is the second fake promotion: the inbox hands out a full-time job nobody applied for.",
    truth: "An inbox that never empties is the background condition of every office job.",
  },
  {
    text: "I can't make it — my calendar and I agreed I would only attend meetings with a purpose, and we are still searching for this one's.",
    joke: "The turn is the search party: the meeting's purpose is missing and may never be found.",
    truth: "Hunting for a meeting's purpose in the invite is a ritual everyone knows.",
  },
  {
    text: "Sorry, I'm in the middle of a very important staring contest with my to-do list, and it is winning because this meeting keeps adding to it.",
    joke: "The turn is the blame shift: the meeting itself is why the to-do list is winning.",
    truth: "Meetings that create more work than they resolve are a daily experience.",
  },
  {
    text: "I have to skip — I already know how this meeting ends: someone says 'let's circle back' and nothing ever circles back.",
    joke: "The turn is the prophecy: the ending is known in advance, so attendance is pointless.",
    truth: "'Let's circle back' is the phrase everyone recognises and nobody believes.",
  },
  {
    text: "Sorry, my laptop camera has gone on strike: it refuses to broadcast my face to another meeting that could have been an email.",
    joke: "The turn is the labour action: the camera unionises against pointless calls.",
    truth: "Camera-on fatigue and the email-that-should-have-been are twin office truths.",
  },
  {
    text: "I can't attend: I have a conflict with a previous commitment to do absolutely nothing, and unlike this meeting, it respects my time.",
    joke: "The turn is the comparison at the end: doing nothing respects my time better than the meeting does.",
    truth: "Guarding an empty hour against the calendar is something every worker understands.",
  },
];

// ---------------------------------------------------------------------------
// Scorer
//
// The scorer mirrors the judge's brief, criterion by criterion, in the
// judge's own order of importance. Each criterion is scored 0..max by
// explicit, checkable rules over the text, plus the hand-written notes
// attached to each candidate (the joke and the truth), so a line cannot
// score on humour or recognition it does not actually carry.
//
// Weights follow the judge: being on brief and landing the turn dominate,
// feeling true to office life is next, tightness and freshness are the
// tie-breakers that separate lines which are otherwise close. The judge
// reads each pair once and decides on the first criterion where the two
// differ, so the scorer's ordering matters as much as its totals.
// ---------------------------------------------------------------------------

/** Stock excuses the judge's fifth criterion punishes outright. */
const STOCK_EXCUSE_WORDS = [
  "wifi",
  "wi-fi",
  "cat",
  "dentist",
  "bad connection",
  "doctor",
  "traffic",
  "flat tyre",
  "flat tire",
];

/** Words that show the line is about skipping a meeting, not anything else. */
const MEETING_WORDS = [
  "meeting",
  "zoom",
  "call",
  "sync",
  "invite",
  "agenda",
  "calendar",
];

/** Words that show the line declines to attend. */
const DECLINE_WORDS = [
  "can't make",
  "can't attend",
  "can't come",
  "have to skip",
  "have to miss",
  "stuck in",
  "double-booked",
  "clashes",
  "conflict",
  "sorry",
];

/** Words that frame the meeting as pointless, empty or unneeded. */
const POINTLESS_WORDS = [
  "pointless",
  "could have been an email",
  "no purpose",
  "without a purpose",
  "wonder what",
  "doesn't want me",
  "searching for",
  "nothing ever",
  "respects my time",
  "asked for my permission",
  "actually has an agenda",
  "never once introduced",
  "false advertising",
  "keeps adding",
];

/** Office-life details a room of workers would nod at. */
const OFFICE_TRUTH_WORDS = [
  "calendar",
  "agenda",
  "action items",
  "mute button",
  "inbox",
  "to-do list",
  "circle back",
  "quick sync",
  "camera",
  "out-of-office",
  "sounds good",
  "team lunch",
  "watch",
  "chair",
  "laptop",
  "fridge",
];

/** Cliché phrases that feel true but cost freshness when leaned on. */
const TIRED_PHRASES = [
  "could have been an email",
  "circle back",
  "quick sync",
  "sounds good, thanks everyone",
];

/** Filler and throat-clearing words that waste the line's budget. */
const FILLER_WORDS = [
  "very",
  "really",
  "just",
  "actually",
  "basically",
  "literally",
  "honestly",
  "um",
];

/**
 * Count how many of the given words or phrases appear in the text
 * (case-insensitive; whole-word match for single words, substring for
 * phrases).
 */
function countHits(text: string, words: readonly string[]): number {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const word of words) {
    const needle = word.toLowerCase();
    if (needle.includes(" ") || needle.includes("-")) {
      if (lower.includes(needle)) hits += 1;
    } else {
      const parts = lower.split(/[^a-z0-9]+/);
      if (parts.includes(needle)) hits += 1;
    }
  }
  return hits;
}

/**
 * Criterion 1 — Is a funny one-line excuse for skipping a pointless work
 * meeting or Zoom call? (max 30)
 *
 * A line fails this outright if it does not name the meeting, does not
 * decline to attend, or does not frame the meeting as pointless. The
 * pool was built to pass, so the score here measures how strongly it
 * does all three at once: the meeting, the refusal, and the pointlessness.
 */
function scoreOnBrief(candidate: Candidate): CriterionScore {
  const text = candidate.text;
  let points = 0;
  const reasons: string[] = [];

  const meetingHits = countHits(text, MEETING_WORDS);
  if (meetingHits >= 3) {
    points += 12;
    reasons.push(`names the meeting world ${meetingHits} ways`);
  } else if (meetingHits === 2) {
    points += 10;
    reasons.push("names the meeting world twice");
  } else if (meetingHits === 1) {
    points += 7;
    reasons.push("names the meeting world once");
  } else {
    reasons.push("never names the meeting");
  }

  const declineHits = countHits(text, DECLINE_WORDS);
  if (declineHits >= 2) {
    points += 9;
    reasons.push(`declines ${declineHits} ways`);
  } else if (declineHits === 1) {
    points += 7;
    reasons.push("declines once");
  } else {
    reasons.push("never declines to attend");
  }

  const pointlessHits = countHits(text, POINTLESS_WORDS);
  if (pointlessHits >= 2) {
    points += 9;
    reasons.push(`frames the meeting as pointless ${pointlessHits} ways`);
  } else if (pointlessHits === 1) {
    points += 6;
    reasons.push("frames the meeting as pointless once");
  } else {
    reasons.push("never says why the meeting is skippable");
  }

  return { name: "1. On brief", points, max: 30, reason: reasons.join("; ") };
}

/**
 * Criterion 2 — Lands a sharp, surprising turn that earns the laugh, not
 * just a mild smile. (max 30)
 *
 * The joke note attached to each candidate states its turn in one clause.
 * A turn is scored by its shape: a reversal, deflation or twist near the
 * end of the line lands harder than a flat gag, because the judge reads
 * the line once and the last words are what it remembers. A joke that
 * needs explaining has already lost, so a line that reads in one pass
 * scores higher than one that needs a second.
 */
function scoreJokeLanding(candidate: Candidate): CriterionScore {
  const { text, joke } = candidate;
  let points = 0;
  const reasons: string[] = [];

  // A turn, reversal or deflation is the shape of a landed joke, and not
  // every shape lands equally hard. The joke note attached to each
  // candidate names its mechanism in one clause, and the tiers below rank
  // those mechanisms: a reversal, deflation or twist (the meaning flips
  // at the end) earns the most; an absurd escalation, personification or
  // rebellion earns the next tier; a comparison, confession, prophecy or
  // other named mechanism earns the third. A note that names no mechanism
  // earns almost nothing, because a joke nobody can name is a joke that
  // did not land.
  const lowerJoke = joke.toLowerCase();
  const topShapes = ["reversal", "deflation", "twist", "fake promotion"];
  const midShapes = ["absurd", "personification", "labour action", "divorce", "democracy"];
  const lowShapes = [
    "comparison",
    "confession",
    "prophecy",
    "priority flip",
    "maze",
    "legal",
    "long con",
    "relationship",
    "blame shift",
    "search party",
    "honest trade",
    "recursion",
  ];
  if (topShapes.some((s) => lowerJoke.includes(s))) {
    points += 12;
    reasons.push("carries a reversal/deflation/twist");
  } else if (midShapes.some((s) => lowerJoke.includes(s))) {
    points += 10;
    reasons.push("carries an absurd escalation or personification");
  } else if (lowShapes.some((s) => lowerJoke.includes(s))) {
    points += 8;
    reasons.push("carries a named joke mechanism");
  } else {
    points += 4;
    reasons.push("joke shape not stated");
  }

  // The turn should land late: the funniest clause sits in the last
  // third of the line, so the reader meets it once and remembers it.
  const words = text.split(/\s+/).filter(Boolean);
  const lastThird = words.slice(Math.ceil((words.length * 2) / 3)).join(" ");
  const turnMarkers = [
    "so many meetings",
    "permission first",
    "an agenda",
    "won the vote",
    "going to achieve",
    "doesn't want me",
    "ever cancel",
    "starts immediately",
    "hour alone",
    "itself as new",
    "false advertising",
    "actually needs me",
    "action items",
    "been emails",
    "during your meeting",
    "this one's",
    "adding to it",
    "circles back",
    "been an email",
    "respects my time",
  ];
  const lateHits = turnMarkers.filter((m) => lastThird.toLowerCase().includes(m));
  if (lateHits.length > 0) {
    points += 10;
    reasons.push(`turn lands late ("${lateHits[0]}")`);
  } else {
    points += 3;
    reasons.push("turn does not land in the last third");
  }

  // One read, no explanation needed: a line that is one sentence (or a
  // sentence plus a short clause) reads cleanly out loud.
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length <= 1) {
    points += 8;
    reasons.push("one sentence, reads in a single pass");
  } else if (sentences.length === 2) {
    points += 6;
    reasons.push("two sentences, still reads in one pass");
  } else {
    points += 3;
    reasons.push(`${sentences.length} sentences, harder to land in one read`);
  }

  return { name: "2. Lands the joke", points, max: 30, reason: reasons.join("; ") };
}

/**
 * Criterion 3 — Feels true to office life, so the laugh arrives with a
 * nod of recognition. (max 20)
 *
 * Recognition is measured two ways: concrete office detail in the text
 * itself (calendar, agenda, mute button, inbox), and the hand-written
 * truth note that names the shared experience behind the joke. A line
 * with neither is a joke about meetings in general, not office life.
 */
function scoreOfficeTruth(candidate: Candidate): CriterionScore {
  const { text, truth } = candidate;
  let points = 0;
  const reasons: string[] = [];

  const truthHits = countHits(text, OFFICE_TRUTH_WORDS);
  if (truthHits >= 3) {
    points += 10;
    reasons.push(`${truthHits} concrete office details`);
  } else if (truthHits === 2) {
    points += 8;
    reasons.push("two concrete office details");
  } else if (truthHits === 1) {
    points += 5;
    reasons.push("one concrete office detail");
  } else {
    points += 1;
    reasons.push("no concrete office detail");
  }

  // The truth note names the shared experience; the stronger the shared
  // experience, the bigger the nod. Notes that say "everyone" or
  // "every office worker" name a universal one.
  const lowerTruth = truth.toLowerCase();
  if (lowerTruth.includes("everyone") || lowerTruth.includes("every office worker")) {
    points += 6;
    reasons.push("names a universal office experience");
  } else if (lowerTruth.includes("shared") || lowerTruth.includes("ritual")) {
    points += 5;
    reasons.push("names a shared office ritual");
  } else {
    points += 3;
    reasons.push("names a recognisable office moment");
  }

  // A specific situation beats a general one: dates, counts and named
  // objects make the line feel lived-in rather than invented.
  const specific = ["2019", "three times", "this week", "full-time", "staring contest", "couples therapy", "separation", "on strike", "false advertising"];
  const specificHits = specific.filter((w) => text.toLowerCase().includes(w));
  if (specificHits.length >= 1) {
    points += 4;
    reasons.push(`lived-in detail: "${specificHits[0]}"`);
  } else {
    points += 1;
    reasons.push("no lived-in detail");
  }

  return { name: "3. True to office life", points, max: 20, reason: reasons.join("; ") };
}

/**
 * Criterion 4 — Says it in one tight line, with no wasted words or
 * throat-clearing. (max 10)
 *
 * Length for its own sake does not count, so the score rewards lines
 * that land well inside the 200-character gate and punishes filler, not
 * lines that merely fill the budget.
 */
function scoreTightness(candidate: Candidate): CriterionScore {
  const len = candidate.text.length;
  let points = 0;
  const reasons: string[] = [];

  if (len <= 110) {
    points += 6;
    reasons.push(`${len} chars, well inside the limit`);
  } else if (len <= 140) {
    points += 5;
    reasons.push(`${len} chars, comfortably inside`);
  } else if (len <= 170) {
    points += 3;
    reasons.push(`${len} chars, near the limit`);
  } else {
    points += 1;
    reasons.push(`${len} chars, crowding the limit`);
  }

  // No filler: repeated words and throat-clearing phrases waste the budget.
  const words = candidate.text.toLowerCase().split(/\s+/).filter(Boolean);
  const fillerHits = words.filter((w) => FILLER_WORDS.includes(w)).length;
  if (fillerHits === 0) {
    points += 4;
    reasons.push("no filler words");
  } else {
    points += Math.max(0, 4 - fillerHits);
    reasons.push(`${fillerHits} filler word(s)`);
  }

  return { name: "4. Tight", points, max: 10, reason: reasons.join("; ") };
}

/**
 * Criterion 5 — Finds a fresh angle rather than a stock excuse about bad
 * wifi, a cat or a dentist. (max 10)
 *
 * Any stock excuse word costs the whole criterion: the judge names those
 * three explicitly, so a line that leans on one loses this criterion
 * outright. Beyond that, freshness is measured by how specific the angle
 * is — a named object that rebels, a fake promotion, a long con — against
 * lines that lean on tired office phrases.
 */
function scoreFreshness(candidate: Candidate): CriterionScore {
  const text = candidate.text;
  let points = 0;
  const reasons: string[] = [];

  const stockHits = countHits(text, STOCK_EXCUSE_WORDS);
  if (stockHits === 0) {
    points += 5;
    reasons.push("no stock excuse (wifi/cat/dentist)");
  } else {
    points += 0;
    reasons.push(`${stockHits} stock excuse word(s) — loses this half outright`);
  }

  // A fresh angle is a specific, named mechanism: an object that rebels,
  // a fake job, a long-running con, a comparison that inverts the excuse.
  const freshAngles = [
    "fridge",
    "mute button",
    "chair",
    "camera",
    "out-of-office",
    "calendar double-booked",
    "chief of avoiding",
    "full-time email reader",
    "staring contest",
    "couples therapy",
    "on strike",
    "false advertising",
    "meeting with myself",
    "do absolutely nothing",
    "run out of excuses",
    "invented in 2019",
    "sounds good",
    "rehearsing",
  ];
  const angleHits = freshAngles.filter((w) => text.toLowerCase().includes(w));
  if (angleHits.length >= 2) {
    points += 5;
    reasons.push(`fresh angle: ${angleHits.slice(0, 2).join("; ")}`);
  } else if (angleHits.length === 1) {
    points += 4;
    reasons.push(`one fresh angle: ${angleHits[0]}`);
  } else {
    points += 1;
    reasons.push("no named fresh angle");
  }

  // Leaning on a tired office phrase costs a little freshness, because
  // the judge has heard "could have been an email" a thousand times.
  const tiredHits = countHits(text, TIRED_PHRASES);
  if (tiredHits > 0) {
    points = Math.max(0, points - tiredHits);
    reasons.push(`leans on ${tiredHits} tired phrase(s)`);
  }

  return { name: "5. Fresh", points, max: 10, reason: reasons.join("; ") };
}

/** Score one candidate on all five judge criteria, in the judge's order. */
function scoreCandidate(candidate: Candidate): ScoredCandidate {
  const criteria: CriterionScore[] = [
    scoreOnBrief(candidate),
    scoreJokeLanding(candidate),
    scoreOfficeTruth(candidate),
    scoreTightness(candidate),
    scoreFreshness(candidate),
  ];
  const total = criteria.reduce((sum, c) => sum + c.points, 0);
  return { candidate, criteria, total };
}

/**
 * Pick the winner. Highest total wins; ties break in the judge's own
 * order — first on criterion 1, then 2, then 3, then 4, then 5 — and
 * finally on the shorter line, because the judge's tie-break favours the
 * smaller text and a shorter line is tighter. Fully deterministic.
 */
function pickWinner(scored: ScoredCandidate[]): ScoredCandidate {
  const sorted = [...scored].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    for (let i = 0; i < a.criteria.length; i += 1) {
      if (b.criteria[i].points !== a.criteria[i].points) {
        return b.criteria[i].points - a.criteria[i].points;
      }
    }
    return a.candidate.text.length - b.candidate.text.length;
  });
  return sorted[0];
}

// ---------------------------------------------------------------------------
// Gate validation (mirrors the sealed scorer's published rules)
// ---------------------------------------------------------------------------

/** The gate: UTF-8 text, 1-200 characters, not only whitespace. */
function validateGate(text: string): { valid: boolean; problems: string[] } {
  const problems: string[] = [];
  if (text.length < GATE_MIN_CHARS) problems.push(`too short: ${text.length} chars`);
  if (text.length > GATE_MAX_CHARS) problems.push(`too long: ${text.length} chars, limit ${GATE_MAX_CHARS}`);
  if (text.trim().length === 0) problems.push("only whitespace");
  if (text.includes("\n") || text.includes("\r")) problems.push("not a single line");
  return { valid: problems.length === 0, problems };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const outputPath = join(outputDir, "entry.txt");

  console.log(`Scoring ${CANDIDATES.length} hand-written candidates against the judge's brief...\n`);

  const scored = CANDIDATES.map(scoreCandidate);

  // Show the full table, best first, so the choice is auditable.
  const ranked = [...scored].sort((a, b) => b.total - a.total);
  for (const entry of ranked) {
    console.log(`[${entry.total}/100] (${entry.candidate.text.length} chars) ${entry.candidate.text}`);
    for (const c of entry.criteria) {
      console.log(`    ${c.name}: ${c.points}/${c.max} — ${c.reason}`);
    }
  }

  const winner = pickWinner(scored);
  const line = winner.candidate.text;

  console.log(`\nWinner (${winner.total}/100):`);
  console.log(line);
  console.log(`Characters: ${line.length}`);

  // Gate check before writing anything.
  const gate = validateGate(line);
  if (!gate.valid) {
    throw new Error(`Gate failed for winning line: ${gate.problems.join("; ")}`);
  }
  console.log("Gate: PASS (single line, 1-200 chars, not only whitespace)");

  // Write, then read back and verify the bytes match exactly.
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outputPath, line, "utf8");
  const readBack = readFileSync(outputPath, "utf8");
  if (readBack !== line) {
    throw new Error("Read-back mismatch: entry.txt does not match the winning line byte for byte");
  }
  const gateAfter = validateGate(readBack);
  if (!gateAfter.valid) {
    throw new Error(`Gate failed on read-back: ${gateAfter.problems.join("; ")}`);
  }
  console.log(`Wrote and verified ${outputPath} (${readBack.length} chars, ${Buffer.byteLength(readBack, "utf8")} bytes)`);
}

main();
