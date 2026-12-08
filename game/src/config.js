// Shared constants for the whole game: canvas size, pitch geometry, the two clubs,
// kit colours and every tuning knob. Nothing here draws or holds mutable state.
export const VIEW = { width: 1280, height: 720 };

// The playing surface sits inside the stands and beneath the scoreboard ribbon.
export const PITCH = {
  left: 44, top: 116, right: 1236, bottom: 668,
  width: 1192, height: 552, centreX: 640, centreY: 392,
  goalTop: 312, goalBottom: 472, goalHalf: 80,
  penaltyDepth: 104, sixYardDepth: 44, penaltySpot: 76,
  cornerArc: 14,
};

export const TEAMS = [
  {
    id: 0, name: 'COBALT', full: 'Cobalt Harbour',
    kit: '#3a78e8', kitDark: '#1f4fa8', trim: '#dcecff', skin: '#f2c9a2',
  },
  {
    id: 1, name: 'EMBER', full: 'Ember Athletic',
    kit: '#ef6a30', kitDark: '#b84218', trim: '#ffe4c6', skin: '#c78a60',
  },
];

// Roles and their home positions, as fractions of the pitch, for both sides.
export const FORMATION = [
  { role: 'gk', number: 1, fx: 0.045, fy: 0.50 },
  { role: 'df', number: 4, fx: 0.22, fy: 0.24 },
  { role: 'df', number: 5, fx: 0.22, fy: 0.76 },
  { role: 'mf', number: 8, fx: 0.44, fy: 0.50 },
  { role: 'fw', number: 9, fx: 0.62, fy: 0.50 },
];

export const RULES = {
  step: 1 / 60,
  halfSeconds: 105,        // real seconds per half; the clock prints a 45-minute half
  matchMinutes: 45,
  playerSpeed: 176,        // pixels per second at full stamina
  sprintFactor: 1.42,
  staminaDrain: 0.42,      // per second while sprinting
  staminaRecover: 0.16,    // per second otherwise
  tackleRange: 22,
  trapRange: 18,
  passSpeed: 520,
  shotSpeed: 700,
  friction: 1.9,
};

export const COLOURS = {
  sky: '#101a2c',
  grassA: '#2f7a44',
  grassB: '#286c3c',
  line: '#eaf7ee',
  net: 'rgba(232,244,240,0.55)',
  frame: '#f4fbf6',
  stand: '#16233a',
  standSeat: '#203454',
  hud: '#101a2c',
  hudLine: '#3a5578',
  text: '#f4f8ff',
  muted: '#9fb3ce',
  gold: '#ffcf5c',
  ball: '#ffffff',
  ballMark: '#1a2233',
  shadow: 'rgba(6,14,24,0.35)',
};
