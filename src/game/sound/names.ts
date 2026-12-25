/** Every effect by name, so the game can ask for one without carrying the code that makes it. */
const WALK = ["foot.wood", "foot.stone", "foot.metal", "foot.asphalt", "foot.curb", "foot.stripe", "foot.grass", "foot.water"] as const;
const PLACE = ["door", "sit", "stand", "hide", "drip", "pour", "cups", "clank", "bird", "page", "tick"] as const;
const MENU = ["click", "ok", "warn", "talk", "catch", "report", "miss", "period", "chime", "squelch"] as const;
const CAB = [
  "start", "win", "lose", "token", "tock", "no", "good", "great",
  "pistol", "smg", "carbine", "rifle", "ak", "bolt", "shotgun", "lmg", "blue", "pump", "reload", "ready", "empty", "knife", "throw", "clink", "boom",
  "groan", "snarl", "thud", "drop", "hurt", "howl", "bark", "yelp", "crack", "hammer", "doorway", "till", "sip", "heart", "round", "roundend", "power", "powerup", "spin", "bench", "steam", "puff",
  "putt", "knock", "kettle", "cup", "splash", "sand",
  "roll", "pin", "crash", "gutter", "sweep", "strike",
  "cast", "plop", "nibble", "bite", "reel", "runs", "snap",
  "dig", "water", "fill", "cut", "shoo", "munch",
  "stamp", "slide", "step", "count", "alarm", "peg", "gate", "bin", "core", "lift",
] as const;
const VOICE = ["voice.mabel", "voice.holt", "voice.colt", "voice.elena", "voice.tommy", "voice.marcus", "voice.priya", "voice.jordan", "voice.player", "voice.kid", "voice.narrator"] as const;

/** In the order they're made: what a menu needs, then the building, then the arcade. */
export const NAMES = [...MENU, ...WALK, ...PLACE, ...VOICE, ...CAB] as const;
export type EffectName = (typeof NAMES)[number];
export const isEffect = (s: string): s is EffectName => (NAMES as readonly string[]).includes(s);
