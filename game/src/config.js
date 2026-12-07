// Coal City Derby — every tuning number, team identity and pitch
// measurement the match, physics and renderer share. One edit here
// rebalances the whole game; no rule below depends on the screen size.
export const VIEW = { width: 1280, height: 720 };

export const PITCH = { x: 96, y: 96, width: 1088, height: 528 };
export const PITCH_CX = PITCH.x + PITCH.width / 2;
export const PITCH_CY = PITCH.y + PITCH.height / 2;
export const GOAL = { depth: 26, mouth: 150 };

export const STEP = 1 / 60;
export const MATCH_SECONDS = 180;

export const HOME = {
  name: 'Emene Rovers',
  short: 'EME',
  shirt: '#1f9d4d',
  shorts: '#f4f6f2',
  socks: '#1f9d4d',
  trim: '#ffffff',
  keeper: '#e8b10c',
  attack: 1, // home attacks the right-hand goal
};

export const AWAY = {
  name: 'Coal City Athletic',
  short: 'COA',
  shirt: '#f2a007',
  shorts: '#232323',
  socks: '#f2a007',
  trim: '#232323',
  keeper: '#c94f6d',
  attack: -1, // away attacks the left-hand goal
};

export const TEAMS = [HOME, AWAY];

// Formation anchors, as fractions of the pitch from the team's own goal
// line. Five a side: a keeper, two defenders, two forwards.
export const FORMATION = [
  { role: 'gk', x: 0.05, y: 0.5 },
  { role: 'df', x: 0.26, y: 0.26 },
  { role: 'df', x: 0.26, y: 0.74 },
  { role: 'fw', x: 0.52, y: 0.34 },
  { role: 'fw', x: 0.52, y: 0.66 },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 225,
  sprintSpeed: 325,
  accel: 2600,
  staminaMax: 100,
  staminaDrain: 34, // per second while sprinting
  staminaRecover: 16, // per second while not sprinting
  staminaMinSprint: 12, // need this much to start a sprint
  controlRadius: 20, // how close a player must be to take a loose ball
  tackleRadius: 22,
  tackleCooldown: 0.55,
};

export const BALL = {
  radius: 8,
  friction: 0.42, // per second, ground roll
  airFriction: 0.12,
  gravity: 620, // pulls the ball's height back to the grass
  passSpeed: 540,
  shootSpeed: 780,
  shootLift: 300,
  dribbleOffset: 17, // ball sits this far ahead of its carrier
  maxSpeed: 950,
};

export const AI = {
  pressRadius: 320, // opponents inside this of the ball carrier press
  shootRange: 330, // inside this of the goal, a carrier shoots
  shootChance: 0.55, // per second in range
  passChance: 0.35, // per second when pressed
  supportShift: 0.22, // how far teammates drift toward the ball
  keeperRush: 130, // ball closer than this and the keeper charges
  keeperLine: 26, // how far off the line the keeper stands
};

export const PALETTE = {
  grassA: '#3d9b4f',
  grassB: '#379147',
  line: '#f4f6f2',
  stand: '#2b2f38',
  standRoof: '#20242d',
  crowdDot: ['#f2c94c', '#e5534b', '#4fc3f7', '#f4f6f2', '#f2a007', '#c94f6d'],
  hud: '#10131a',
  hudEdge: '#f4f6f2',
  text: '#f4f6f2',
  muted: '#aab3c0',
  banner: '#f2c94c',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** A tiny deterministic generator so crowd and confetti look the same every run. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}
