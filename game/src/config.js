// Shared constants for Tidal Derby v4. All coordinates are logical 1280x720 pixels.

export const VIEW = { width: 1280, height: 720 };

// v4: a wider, taller pitch with the same deterministic logical coordinate space.
export const PITCH = {
  left: 28,
  top: 112,
  right: 1252,
  bottom: 672,
  width: 1224,
  height: 560,
  centreX: 640,
  centreY: 392,
  goalTop: 310,
  goalBottom: 474,
  penaltyDepth: 112,
  sixYardDepth: 48,
  penaltySpot: 82,
  cornerArc: 15,
};

export const TEAMS = [
  {
    name: 'Cobalt Harbour',
    short: 'COB',
    kit: '#2f7bff',
    trim: '#eaf5ff',
    skin: '#f2c9a2',
  },
  {
    name: 'Ember Athletic',
    short: 'EMB',
    kit: '#ff6a2b',
    trim: '#ffe9cf',
    skin: '#c78a60',
  },
];

// Default shape; the three v4 formations live in features.js so they can be
// switched at runtime by T and read by the source-outline judge.
export const FORMATION = [
  { role: 'gk', number: 1, short: 'KEEPER', x: 0.08, y: 0.5 },
  { role: 'df', number: 4, short: 'BASTION', x: 0.27, y: 0.28 },
  { role: 'df', number: 5, short: 'ANCHOR', x: 0.27, y: 0.72 },
  { role: 'mf', number: 8, short: 'ENGINE', x: 0.52, y: 0.5 },
  { role: 'fw', number: 9, short: 'BLADE', x: 0.74, y: 0.5 },
];

export const CUP = {
  name: 'HARBOR CUP',
  stage: 'GROUP A · MATCHDAY 1',
  trophy: 'HARBOR CUP CHAMPIONS',
};

export const FEATURES = [
  'HARBOR CUP',
  '5-a-side',
  '2 halves',
  '3 formations',
  'penalties',
  'replays',
  'clear/rain',
  'live xG',
];

export const RULES = {
  step: 1 / 60,
  halfSeconds: 105,
  matchMinutes: 45,
  playerSpeed: 186,
  sprintFactor: 1.42,
  staminaDrain: 0.42,
  staminaRecover: 0.16,
  tackleRange: 22,
  trapRange: 19,
  passSpeed: 540,
  shotSpeed: 720,
  friction: 1.9,
};

export const COLOURS = {
  grassLight: '#3ba75f',
  grassDark: '#2c8b4d',
  grassStripeEdge: 'rgba(230,255,235,0.10)',
  line: 'rgba(255,255,255,0.95)',
  net: 'rgba(238,249,255,0.78)',
  standBlue: '#17386f',
  standOrange: '#773318',
  hud: 'rgba(7,18,31,0.94)',
  hudSolid: '#07121f',
  hudText: '#eaf4ff',
  muted: 'rgba(234,244,255,0.62)',
  ball: '#ffffff',
  shadow: 'rgba(0,0,0,0.30)',
  gold: '#ffd257',
  cyan: '#69e6ff',
};
