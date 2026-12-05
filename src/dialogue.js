// Everything the characters say. Edit freely: the game picks it up on reload.
// Level lines: the number matches a digit (1-9) placed in that level's map in levels.js.

export const NAME = "Rawenti";

// The game stays locked behind a countdown until this moment (her computer's local time).
// Format: "YYYY-MM-DDTHH:MM:SS" with no timezone. The secret word to skip the lock while testing is PREVIEW_KEY in main.js.
export const UNLOCK_AT = "2026-12-06T00:00:00";
// Said on the countdown screen, in a loop. "who" is "him" or "her".
export const LOCKED_LINES = [
  { who: "him", text: `Hey ${NAME}! No peeking!` },
  { who: "her", text: "He's right. Even I'm not allowed in yet." },
  { who: "him", text: "Come back at midnight :)" },
  { who: "her", text: "Patience, birthday girl... I know, it's hard." },
];
export const AGE = 22;

export const TITLE = "Happy Birthday!";
export const END_TITLE = `Happy Birthday, ${NAME}!`;
export const END_SUBTITLE = "Here's to many more levels together.";

// Said at the very start of level 1, one after another.
export const INTRO = [
  "Oh hi! Are you the one controlling me now?",
  "Okay. Be gentle. I trip on flat floors.",
  "He's waiting for me somewhere... let's go find him!",
];

export const LEVEL_LINES = [
  // 1. Good Morning Meadow
  {
    1: "Arrows to walk, space to jump. Even I can do it. Probably.",
    2: `Ooh, a heart! Grab them all, he'd want that. And candles too, there are ${AGE}. Don't do the math on why.`,
    3: "Is that platform safe? What if it isn't? What if... okay, jumping.",
    4: "A heart door! Doors always know where to go.",
  },
  // 2. Overthinking Hills
  {
    1: "These little clouds are my thoughts. Don't touch them, they're LOUD.",
    5: "New move! Press DOWN in the air for my Booty Bump. Try it on that gift box.",
    2: "Did I reply to his message? Did I say 'ok' or 'okay'? Does he think I'm mad??",
    3: "Stop. Breathe. Collect hearts. Overthink later.",
    4: "See? Nothing bad happened. My brain was wrong again.",
  },
  // 3. Clumsy Canyon
  {
    1: "Lots of gaps here. My natural enemy.",
    2: "If I fall, it was on purpose. For the content.",
    3: "Good news: my butt is a built-in cushion. Bad news: it still lands first.",
    4: "Look at us! Not falling! Mostly!",
  },
  // 4. Sky of Hearts
  {
    1: "Moving platforms?! Who approved this?",
    2: "Don't look down. Okay, I looked. Why did I look.",
    3: "Fun fact: this jeans size was a group decision. My butt voted twice.",
    4: "Is it weird that I miss him even inside a video game?",
  },
  // 5. Almost Home
  {
    1: "I can feel it... he's close. My heart is doing the jumpy thing.",
    2: `${AGE} already... I still trip like I'm 5. Do I look okay? Don't answer, just jump.`,
    3: "I see him!!! Act cool. Act cool.",
  },
];

// Reactions: one is picked at random.
export const FALL = [
  "Ow. That was graceful, right?",
  "I meant to do that.",
  "The floor moved. I swear.",
  "Clumsy? Me? Never. ...Okay, a little.",
  "My butt broke the fall. Thank you, butt.",
];

export const WORRY_HIT = [
  "Ugh, that thought again!",
  "Nope! Not today, anxiety.",
  "That cloud says I left the stove on.",
  "Too much thinking. Rebooting...",
];

export const BOOTY_BUMP = [
  "Behold. My secret weapon.",
  "Physics? Never heard of her. I have THIS.",
  "That cloud just got bumped out of my head.",
  "Sorry, box. You were in the way of greatness.",
];

// Candle pickups: n = how many found so far.
export function candleLine(n) {
  if (n === 1) return `Candle 1 of ${AGE}! Only ${AGE - 1} more years to go.`;
  if (n === Math.floor(AGE / 2)) return `Halfway to ${AGE}! I feel wiser already.`;
  if (n === AGE) return `${AGE} of ${AGE}! I'm officially the oldest I've ever been.`;
  if (n % 4 === 0) return "Is it a candle or a tiny fire hazard? Both.";
  return null; // no line for the others, just the counter
}

export const ALL_HEARTS = "All the hearts! He's going to be so proud.";

export const IDLE = [
  "Hello? Are you still there? Did I do something wrong?",
  "I'll just stand here... looking cute... waiting.",
];

// Ending cutscene. "who" is "her" or "him". Special steps are handled in main.js.
export const ENDING = {
  greet: { who: "him", text: `There you are, ${NAME}. Took you long enough.` },
  reply: { who: "her", text: "You waited for me!" },
  // -> butt pat + boop
  shocked: { who: "her", text: "HEY!! ...okay, that was a little funny." },
  cheeky: { who: "him", text: "Couldn't resist. Best butt in the whole game." },
  lucky: { who: "her", text: "You're SO lucky I love you." },
  wish: { who: "him", text: "Luckiest guy in the whole game. Now, birthday girl... make a wish." },
  // -> cake, she blows out the candles
  allCandles: { who: "her", text: `All ${AGE}! Even my wish is overachieving.` },
  someCandles: { who: "her", text: "Made a wish. Not telling you. Okay maybe later." },
  // -> kiss
};
