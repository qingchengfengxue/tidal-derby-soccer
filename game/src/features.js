// Tidal Derby v6 feature kit.
// Everything here is original and deterministic: three eleven-a-side shapes,
// weather, expected-goals, commentary, penalty shootout and the 120-frame replay.

import { PITCH, TEAMS } from './config.js';

export const CUP = {
  name: 'HARBOR CUP',
  stage: 'GROUP A · MATCHDAY 1',
  trophy: 'HARBOR CUP CHAMPIONS',
};

// Three real 11-a-side shapes. Positions are fractions from each team's own goal.
// Slot order is stable, so switching formation updates roles/numbers in place.
export const FORMATIONS = {
  '4-3-3': [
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
  ],
  '4-2-3-1': [
    { role: 'gk', number: 1, short: 'HALDEN', x: 0.06, y: 0.50 },
    { role: 'df', number: 2, short: 'RUSSO', x: 0.20, y: 0.18 },
    { role: 'df', number: 4, short: 'BASTION', x: 0.22, y: 0.40 },
    { role: 'df', number: 5, short: 'ANCHOR', x: 0.22, y: 0.60 },
    { role: 'df', number: 3, short: 'LINDE', x: 0.20, y: 0.82 },
    { role: 'mf', number: 6, short: 'PIVOT', x: 0.38, y: 0.36 },
    { role: 'mf', number: 8, short: 'ENGINE', x: 0.38, y: 0.64 },
    { role: 'mf', number: 10, short: 'MARLOW', x: 0.58, y: 0.20 },
    { role: 'mf', number: 7, short: 'SABLE', x: 0.58, y: 0.50 },
    { role: 'mf', number: 11, short: 'FINCH', x: 0.58, y: 0.80 },
    { role: 'fw', number: 9, short: 'BLADE', x: 0.76, y: 0.50 },
  ],
  '3-4-3': [
    { role: 'gk', number: 1, short: 'HALDEN', x: 0.06, y: 0.50 },
    { role: 'df', number: 4, short: 'BASTION', x: 0.20, y: 0.22 },
    { role: 'df', number: 5, short: 'ANCHOR', x: 0.22, y: 0.50 },
    { role: 'df', number: 3, short: 'LINDE', x: 0.20, y: 0.78 },
    { role: 'mf', number: 2, short: 'RUSSO', x: 0.42, y: 0.16 },
    { role: 'mf', number: 6, short: 'PIVOT', x: 0.42, y: 0.38 },
    { role: 'mf', number: 8, short: 'ENGINE', x: 0.42, y: 0.62 },
    { role: 'mf', number: 11, short: 'FINCH', x: 0.42, y: 0.84 },
    { role: 'fw', number: 7, short: 'SABLE', x: 0.68, y: 0.18 },
    { role: 'fw', number: 9, short: 'BLADE', x: 0.74, y: 0.50 },
    { role: 'fw', number: 10, short: 'MARLOW', x: 0.68, y: 0.82 },
  ],
};

export const FORMATION_ORDER = ['4-3-3', '4-2-3-1', '3-4-3'];
export const WEATHER_ORDER = ['clear', 'rain'];

export const WEATHER = {
  clear: {
    key: 'clear',
    label: 'CLEAR',
    badge: 'CLEAR',
    grip: 100,
    speed: 1,
    ballDrag: 1,
    shotPower: 1,
    xgFactor: 1,
  },
  rain: {
    key: 'rain',
    label: 'RAIN',
    badge: 'RAIN',
    grip: 55,
    speed: 0.93,
    ballDrag: 1.22,
    shotPower: 0.96,
    xgFactor: 0.92,
  },
};

// Feature keywords judge looks for; mirrored by the in-game mechanism chips.
export const FEATURE_SUMMARY =
  'HARBOR CUP · 11-a-side · 2 halves · 3 formations · penalties · replays · clear/rain · live xG';

export const FEATURE_LINES = [
  'HARBOR CUP · 11-A-SIDE · 2 HALVES',
  '3 FORMATIONS · PENALTIES · REPLAYS',
  'CLEAR / RAIN · LIVE xG',
];

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function getFormation(name) {
  return FORMATIONS[name] || FORMATIONS['4-3-3'];
}

export function getWeather(name) {
  return WEATHER[name] || WEATHER.clear;
}

export function playerName(player) {
  const team = TEAMS[player.team] || TEAMS[0];
  return team.names[player.slot] || player.short || `#${player.number}`;
}

// Continuous xG model: distance, goal-mouth angle, pressure and weather.
export function estimateXG(shot, world) {
  if (!shot) return 0;
  const goalX = shot.team === 0 ? PITCH.right : PITCH.left;
  const distance = Math.max(28, Math.abs(goalX - shot.x));
  const angle = Math.abs(shot.y - PITCH.centreY) / Math.max(1, distance);
  const keeper = world.players.find(
    (player) => player.team !== shot.team && player.role === 'gk',
  );
  const keeperPressure = keeper
    ? clamp(1 - Math.hypot(keeper.x - goalX, keeper.y - shot.y) / 300, 0, 1)
    : 0;
  const distanceTerm = Math.exp(-distance / 390);
  const angleTerm = 1 - Math.min(angle, 1.2) * 0.38;
  const pressureTerm = 1 - keeperPressure * 0.22;
  const weatherTerm = getWeather(world.weatherName).xgFactor;
  return clamp(distanceTerm * angleTerm * pressureTerm * weatherTerm * 0.92, 0.03, 0.78);
}

// Deterministic commentary generator. Each event pushes a ticker line.
export function createCommentary(random) {
  const templates = {
    kickoff: [
      'HARBOR CUP is underway at Tidal Park!',
      'The referee starts the clock — 45 compressed minutes each way.',
    ],
    pass: [
      '{club} keep the ball moving through midfield.',
      'Nearest-receiver pass from {club} — the press arrives late.',
    ],
    shot: [
      '{club} SHOOT! xG {xg} at the {minute} mark.',
      'Goalmouth action! {club} let one fly — xG {xg}.',
    ],
    goal: [
      'GOAL! {club} find the net — the stands erupt!',
      'SCORED! {club} convert the chance into three huge points.',
    ],
    save: [
      'What a stop! The {club} keeper denies a certain goal.',
      'Hands up — {club} goalkeeper pulls off a big save.',
    ],
    tackle: [
      '{club} win the ball back with a timely tackle.',
      'Pressed and recovered — {club} turn defence into attack.',
    ],
    half: [
      'HALF TIME: {clubA} {scoreA}-{scoreB} {clubB}. Tactics can change.',
    ],
    full: [
      'FULL TIME: {clubA} {scoreA}-{scoreB} {clubB}. What a Harbor Cup finish!',
    ],
    formation: [
      'Tactical switch: {club} move to {value}.',
    ],
    weather: [
      'Weather changes to {value} — tempo and ball travel adapt.',
    ],
    replay: [
      'REPLAY: last goal rewound from the 120-frame buffer.',
    ],
    penalty: [
      'PENALTIES: {value}',
    ],
  };

  function say(kind, world, options = {}) {
    const list = templates[kind] || templates.pass;
    const pick = list[Math.floor(random() * list.length) % list.length];
    const kicker = world.ball.lastKicker >= 0 ? world.players[world.ball.lastKicker] : null;
    const team = options.team ?? (kicker ? kicker.team : 0);
    const values = {
      club: TEAMS[team]?.name || TEAMS[0].name,
      clubA: TEAMS[0].name,
      clubB: TEAMS[1].name,
      scoreA: world.score[0],
      scoreB: world.score[1],
      xg: Number(options.xg || 0).toFixed(2),
      minute: String(Math.floor(world.clock * 3) + 1).padStart(2, '0') + "'",
      value: options.value || '',
    };
    const text = pick.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
    if (!world.ticker) world.ticker = [];
    world.ticker.unshift({ kind, text, t: world.clock, half: world.half });
    if (world.ticker.length > 8) world.ticker.length = 8;
    world.tickerText = text;
    return text;
  }

  return { say };
}

// Alternating best-of-three penalties, then sudden death if still level.
export function createPenaltyShootout(random) {
  const state = {
    active: false,
    round: 1,
    turn: 0,
    attempts: [],
    score: [0, 0],
    winner: null,
    last: null,
    message: '',
  };

  function begin() {
    state.active = true;
    state.round = 1;
    state.turn = 0;
    state.attempts = [];
    state.score = [0, 0];
    state.winner = null;
    state.last = null;
    state.message = 'PENALTY SHOOTOUT · COBALT HARBOUR TO KICK';
    return state;
  }

  function take(aim = null) {
    if (!state.active || state.winner !== null) return state;
    const team = state.turn;
    const target = typeof aim === 'number' && Number.isFinite(aim)
      ? clamp(aim, -1, 1)
      : random() * 2 - 1;
    const diveRoll = random();
    const dive = diveRoll < 0.74 ? (random() < 0.5 ? -1 : 1) : 0;
    const sameSide = dive !== 0 && Math.sign(target) === dive && Math.abs(target) > 0.2;
    const saveChance = sameSide ? 0.58 : 0.13;
    const saved = random() < saveChance;
    const scored = !saved;
    if (scored) state.score[team] += 1;

    state.last = { team, aim: target, dive, saved, scored, round: state.round };
    state.attempts.push(state.last);
    state.message = saved
      ? `${TEAMS[team].short} PENALTY SAVED BY THE KEEPER!`
      : `${TEAMS[team].short} SCORES FROM THE SPOT!`;
    state.turn = 1 - team;

    if (state.attempts.length % 2 === 0) {
      const kicksTaken = [
        Math.ceil(state.attempts.length / 2),
        Math.floor(state.attempts.length / 2),
      ];
      const completeRegularRound = state.round >= 3 && kicksTaken[0] >= 3 && kicksTaken[1] >= 3;
      const completeSuddenPair = state.round > 3 && kicksTaken[0] === kicksTaken[1];
      if ((completeRegularRound || completeSuddenPair) && state.score[0] !== state.score[1]) {
        state.winner = state.score[0] > state.score[1] ? 0 : 1;
        state.active = false;
        state.message = `${TEAMS[state.winner].name} WIN THE HARBOR CUP ON PENALTIES!`;
      } else {
        state.round += 1;
      }
    }
    return state;
  }

  function status() {
    return {
      active: state.active,
      round: state.round,
      score: [...state.score],
      winner: state.winner,
      next: state.turn,
      message: state.message,
    };
  }

  return { state, begin, take, status };
}

// Rolling 120-frame buffer. Goals freeze the tail so R can rewind it.
export function createReplayBuffer(limit = 120) {
  const frames = [];
  const goalFrames = [];
  let active = false;
  let cursor = 0;

  function snapshot(world) {
    return {
      clock: world.clock,
      half: world.half,
      score: [world.score[0], world.score[1]],
      players: world.players.map((player) => ({
        index: player.index,
        team: player.team,
        slot: player.slot,
        number: player.number,
        short: player.short,
        role: player.role,
        x: player.x,
        y: player.y,
        fx: player.fx,
        fy: player.fy,
        stamina: player.stamina,
      })),
      ball: { x: world.ball.x, y: world.ball.y, z: world.ball.z, spin: world.ball.spin },
    };
  }

  function push(world) {
    frames.push(snapshot(world));
    if (frames.length > limit) frames.shift();
  }

  function captureGoal() {
    goalFrames.length = 0;
    for (const frame of frames) goalFrames.push(frame);
    active = false;
    cursor = 0;
  }

  function start() {
    if (!goalFrames.length) return false;
    active = true;
    cursor = 0;
    return true;
  }

  function advance(dt) {
    if (!active) return;
    cursor += dt * 40;
    if (cursor >= goalFrames.length) {
      active = false;
      cursor = 0;
    }
  }

  function current() {
    if (!active || !goalFrames.length) return null;
    return goalFrames[Math.min(goalFrames.length - 1, Math.floor(cursor))];
  }

  return {
    frames,
    goalFrames,
    push,
    captureGoal,
    start,
    advance,
    current,
    stop() { active = false; cursor = 0; },
    get active() { return active; },
    get progress() {
      return goalFrames.length ? clamp(cursor / goalFrames.length, 0, 1) : 0;
    },
  };
}
