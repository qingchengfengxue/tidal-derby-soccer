// Shared constants for Tidal Derby v6. All coordinates are logical 1280x720 pixels.

export const VIEW = { width: 1280, height: 720 };

// v6: a regulation-shaped 11-a-side pitch inside a full stadium bowl. The inset
// left/right and top/bottom margins are the painted stands, so the play surface
// itself keeps a recognisable 2.2:1 broadcast aspect.
export const PITCH = {
  left: 96,
  top: 130,
  right: 1184,
  bottom: 618,
  width: 1088,
  height: 488,
  centreX: 640,
  centreY: 374,
  goalTop: 289,
  goalBottom: 459,
  penaltyDepth: 118,
  sixYardDepth: 52,
  penaltySpot: 84,
  cornerArc: 14,
};

export const TEAMS = [
  {
    name: 'Cobalt Harbour',
    short: 'COB',
    kit: '#2f7bff',
    kitDark: '#1b4fae',
    trim: '#eaf5ff',
    skin: '#f2c9a2',
    keeper: '#ffd257',
    names: ['HALDEN', 'RUSSO', 'LINDE', 'BASTION', 'ANCHOR', 'PIVOT', 'ENGINE', 'MARLOW', 'SABLE', 'BLADE', 'FINCH'],
  },
  {
    name: 'Ember Athletic',
    short: 'EMB',
    kit: '#ff5a36',
    kitDark: '#b8331c',
    trim: '#ffe9cf',
    skin: '#c78a60',
    keeper: '#68e39b',
    names: ['ROURKE', 'TALLA', 'MENDOZA', 'SORIA', 'BRANN', 'KIRBY', 'DANTE', 'PICO', 'VALEN', 'NORTH', 'ARLO'],
  },
];

// Fallback shape: a complete 4-3-3 eleven. The three switchable v6 shapes live
// in features.js so the source outline shows one clear job per file.
export const FORMATION = [
  { role: 'gk', number: 1, short: 'HALDEN', x: 0.06, y: 0.50 },
  { role: 'df', number: 2, short: 'RUSSO', x: 0.20, y: 0.18 },
  { role: 'df', number: 4, short: 'BASTION', x: 0.22, y: 0.40 },
  { role: 'df', number: 5, short: 'ANCHOR', x: 0.22, y: 0.60 },
  { role: 'df', number: 3, short: 'LINDE', x: 0.20, y: 0.82 },
  { role: 'mf', number: 6, short: 'PIVOT', x: 0.42, y: 0.28 },
  { role: 'mf', number: 8, short: 'ENGINE', x: 0.46, y: 0.50 },
  { role: 'mf', number: 10, short: 'MARLOW', x: 0.42, y: 0.72 },
  { role: 'fw', number: 7, short: 'SABLE', x: 0.68, y: 0.20 },
  { role: 'fw', number: 9, short: 'BLADE', x: 0.74, y: 0.50 },
  { role: 'fw', number: 11, short: 'FINCH', x: 0.68, y: 0.80 },
];

export const CUP = {
  name: 'HARBOR CUP',
  stage: 'GROUP A · MATCHDAY 1',
  trophy: 'HARBOR CUP CHAMPIONS',
};

// v6 HUD bands: scoreboard, packed terraces, six live stat cells and ticker.
export const HUD = {
  scoreHeight: 86,
  dataTop: 646,
  dataHeight: 46,
  tickerTop: 692,
  tickerHeight: 28,
  minimap: { x: 984, y: 444, width: 190, height: 158 },
};

export const FEATURES = [
  'HARBOR CUP',
  '11-a-side',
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
