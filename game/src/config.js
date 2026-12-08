// Shared constants for Tidal Derby. All coordinates are logical 1280x720 pixels.

export const VIEW = { width: 1280, height: 720 };

export const PITCH = {
  left: 44,
  top: 116,
  right: 1236,
  bottom: 668,
  width: 1192,
  height: 552,
  centreX: 640,
  centreY: 392,
  goalTop: 312,
  goalBottom: 472,
  penaltyDepth: 104,
  sixYardDepth: 44,
  penaltySpot: 76,
  cornerArc: 14,
};

export const TEAMS = [
  {
    name: 'Cobalt Harbour',
    short: 'COB',
    kit: '#3a78e8',
    trim: '#dcecff',
    skin: '#f2c9a2',
  },
  {
    name: 'Ember Athletic',
    short: 'EMB',
    kit: '#ef6a30',
    trim: '#ffe4c6',
    skin: '#c78a60',
  },
];

// Fractional positions are measured from each team's own goal line.
export const FORMATION = [
  { role: 'gk', number: 1, x: 0.08, y: 0.5 },
  { role: 'df', number: 4, x: 0.26, y: 0.3 },
  { role: 'df', number: 5, x: 0.26, y: 0.7 },
  { role: 'mf', number: 8, x: 0.5, y: 0.5 },
  { role: 'fw', number: 9, x: 0.72, y: 0.5 },
];

export const RULES = {
  step: 1 / 60,
  halfSeconds: 105,
  matchMinutes: 45,
  playerSpeed: 176,
  sprintFactor: 1.42,
  staminaDrain: 0.42,
  staminaRecover: 0.16,
  tackleRange: 22,
  trapRange: 18,
  passSpeed: 520,
  shotSpeed: 700,
  friction: 1.9,
};

export const COLOURS = {
  grassLight: '#2f8f4e',
  grassDark: '#298047',
  line: 'rgba(255,255,255,0.86)',
  net: 'rgba(232,244,255,0.55)',
  standBlue: '#17386f',
  standOrange: '#773318',
  hud: '#0b1b2b',
  hudText: '#eaf4ff',
  ball: '#ffffff',
  shadow: 'rgba(0,0,0,0.26)',
  gold: '#ffd257',
};
