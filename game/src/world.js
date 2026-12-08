// The match itself: players, ball, possession, passing, shooting, pressing, stamina,
// the clock and the score. No drawing and no browser here. step() advances exactly
// one fixed tick and returns the events that happened as bit flags.
import { FORMATION, PITCH, RULES, TEAMS } from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_SAVE = 2;
export const EVENT_SHOT = 4;
export const EVENT_PASS = 8;
export const EVENT_TACKLE = 16;
export const EVENT_HALF = 32;
export const EVENT_FULL = 64;
export const EVENT_KICKOFF = 128;

const GOAL_X = [PITCH.right, PITCH.left];
const ATTACK = [1, -1];

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function distance(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/** Build the five men of one side in their formation, mirrored for the away club. */
function buildSide(team) {
  return FORMATION.map((slot) => {
    const fx = team === 0 ? slot.fx : 1 - slot.fx;
    const fy = team === 0 ? slot.fy : 1 - slot.fy;
    return {
      team,
      role: slot.role,
      number: slot.number,
      homeX: PITCH.left + fx * PITCH.width,
      homeY: PITCH.top + fy * PITCH.height,
      x: 0, y: 0, vx: 0, vy: 0,
      stamina: 1, face: ATTACK[team],
      cooldown: 0,
    };
  });
}

export function createWorld(random) {
  const players = [...buildSide(0), ...buildSide(1)];
  const ball = { x: PITCH.centreX, y: PITCH.centreY, z: 0, vx: 0, vy: 0, vz: 0, owner: -1, spin: 0 };
  const state = {
    players, ball,
    score: [0, 0],
    clock: 0,
    half: 1,
    phase: 'title',
    event: 0,
    eventText: '',
    eventTimer: 0,
    controlled: 4,          // index of the human's forward by default
    shots: [0, 0],
    passes: [0, 0],
    tackles: [0, 0],
    saves: [0, 0],
    possession: 0,
    lastTouch: 0,
    flash: 0,
  };

  function placeKickoff(team) {
    for (let i = 0; i < players.length; i += 1) {
      const player = players[i];
      player.x = player.homeX;
      player.y = player.homeY;
      player.vx = 0;
      player.vy = 0;
      player.face = player.team === 0 ? 1 : -1;
    }
    ball.x = PITCH.centreX;
    ball.y = PITCH.centreY;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.owner = team === 0 ? 4 : 9;
    state.lastTouch = team;
    state.possession = team;
    state.controlled = team === 0 ? 4 : 9;
  }

  function reset() {
    state.score[0] = 0;
    state.score[1] = 0;
    state.clock = 0;
    state.half = 1;
    state.phase = 'play';
    state.event = EVENT_KICKOFF;
    state.eventText = 'KICK OFF';
    state.eventTimer = 1.4;
    state.shots = [0, 0];
    state.passes = [0, 0];
    state.tackles = [0, 0];
    state.saves = [0, 0];
    for (const player of players) player.stamina = 1;
    placeKickoff(0);
  }

  /** The goal the given team is attacking. */
  function targetGoal(team) {
    return { x: GOAL_X[team], y: PITCH.centreY };
  }

  /** Choose an open team-mate for a pass: ahead, with a clear-ish lane. */
  function choosePass(player) {
    const mates = [];
    for (let i = 0; i < players.length; i += 1) {
      const mate = players[i];
      if (mate.team !== player.team || i === players.indexOf(player)) continue;
      if (mate.role === 'gk') continue;
      const goal = targetGoal(player.team);
      const ahead = (mate.x - player.x) * ATTACK[player.team];
      const score = ahead * 0.6 - Math.abs(mate.y - player.y) * 0.2 + (goal.x - mate.x) * ATTACK[player.team] * 0.3;
      mates.push({ mate, score });
    }
    mates.sort((a, b) => b.score - a.score);
    return mates.length > 0 ? mates[0].mate : null;
  }

  /** Give the ball to a player and remember who touched it last. */
  function giveBall(player) {
    ball.owner = players.indexOf(player);
    ball.z = 0;
    ball.vz = 0;
    state.lastTouch = player.team;
    state.possession = player.team;
  }

  function looseBall(vx, vy, lift) {
    ball.owner = -1;
    ball.vx = vx;
    ball.vy = vy;
    ball.vz = lift;
    ball.spin += 1;
  }

  function passFrom(player) {
    const mate = choosePass(player);
    if (mate === null) return 0;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    const lead = 0.18;
    looseBall((dx / length) * RULES.passSpeed + mate.vx * lead, (dy / length) * RULES.passSpeed + mate.vy * lead, 46);
    state.passes[player.team] += 1;
    return EVENT_PASS;
  }

  function shootFrom(player) {
    const goal = targetGoal(player.team);
    // Aim for the far corner, with a small deterministic variation from the seed.
    const aimY = goal.y + (player.y < goal.y ? 1 : -1) * (34 + random() * 34);
    const dx = goal.x - player.x;
    const dy = aimY - player.y;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    const power = RULES.shotSpeed * (0.86 + player.stamina * 0.2);
    looseBall((dx / length) * power, (dy / length) * power, 150 + random() * 40);
    state.shots[player.team] += 1;
    return EVENT_SHOT;
  }

  /** The keeper dives when a shot arrives near the goal mouth. */
  function keeperSave(team) {
    const keeper = players[team === 0 ? 0 : 5];
    const reach = keeper.role === 'gk' ? 34 : 18;
    if (Math.abs(ball.y - keeper.y) < reach && Math.abs(ball.x - GOAL_X[team]) < 46 && ball.z < 44) {
      giveBall(keeper);
      state.saves[1 - team] += 1;
      return EVENT_SAVE;
    }
    return 0;
  }

  function goalScored(team) {
    state.score[team] += 1;
    state.event = EVENT_GOAL;
    state.eventText = team === 0 ? 'GOAL  COBALT' : 'GOAL  EMBER';
    state.eventTimer = 2.2;
    state.flash = 1;
    state.phase = 'goal';
  }

  /** Decide the movement the AI wants for one player; the human overrides index `controlled`. */
  function aiDirection(player, actions) {
    if (player.team === 0 && players.indexOf(player) === state.controlled && state.phase === 'play') {
      return { mx: actions.mx, my: actions.my, sprint: actions.sprint, act: actions };
    }
    const goal = targetGoal(player.team);
    const ownGoal = targetGoal(1 - player.team);
    const possessing = ball.owner >= 0 && players[ball.owner].team === player.team;
    const isOwner = ball.owner === players.indexOf(player);
    let tx = player.homeX;
    let ty = player.homeY;
    let sprint = false;
    let act = { pass: false, shoot: false, tackle: false };

    if (player.role === 'gk') {
      tx = ownGoal.x - ATTACK[player.team] * 16;
      ty = clamp(ball.y, PITCH.goalTop + 6, PITCH.goalBottom - 6);
    } else if (isOwner) {
      tx = goal.x - ATTACK[player.team] * 70;
      ty = clamp(ball.y * 0.7 + PITCH.centreY * 0.3, PITCH.top + 20, PITCH.bottom - 20);
      sprint = player.stamina > 0.28;
      const toGoal = Math.abs(goal.x - player.x);
      if (toGoal < 250) act.shoot = random() < 0.06;
      else if (random() < 0.012) act.pass = true;
    } else if (possessing) {
      tx = player.x + ATTACK[player.team] * 60;
      ty = player.y + (player.homeY - player.y) * 0.3;
    } else {
      const owner = ball.owner >= 0 ? players[ball.owner] : null;
      const chase = owner === null || owner.team !== player.team;
      const nearest = nearestTeammateToBall(player.team);
      if (chase && nearest === players.indexOf(player)) {
        tx = ball.x;
        ty = ball.y;
        sprint = player.stamina > 0.2;
        if (owner !== null && distance(player, owner) < RULES.tackleRange) act.tackle = random() < 0.08;
      } else if (chase) {
        tx = ball.x * 0.5 + player.homeX * 0.5;
        ty = ball.y * 0.5 + player.homeY * 0.5;
      }
    }
    const dx = tx - player.x;
    const dy = ty - player.y;
    const length = Math.sqrt(dx * dx + dy * dy) || 1;
    const mx = length > 6 ? dx / length : 0;
    const my = length > 6 ? dy / length : 0;
    return { mx, my, sprint, act };
  }

  function nearestTeammateToBall(team) {
    let best = -1;
    let bestDistance = Infinity;
    for (let i = 0; i < players.length; i += 1) {
      if (players[i].team !== team || players[i].role === 'gk') continue;
      const d = distance(players[i], ball);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    return best;
  }

  /** Move one player by its intent, spending or restoring stamina. */
  function movePlayer(player, intent, dt) {
    const sprinting = intent.sprint && player.stamina > 0.05;
    const speed = RULES.playerSpeed * (sprinting ? RULES.sprintFactor : 0.55 + player.stamina * 0.45);
    player.vx = intent.mx * speed;
    player.vy = intent.my * speed;
    player.x = clamp(player.x + player.vx * dt, PITCH.left + 8, PITCH.right - 8);
    player.y = clamp(player.y + player.vy * dt, PITCH.top + 8, PITCH.bottom - 8);
    if (intent.mx !== 0 || intent.my !== 0) player.face = intent.mx >= 0 ? 1 : -1;
    player.stamina = clamp(player.stamina + (sprinting ? -RULES.staminaDrain : RULES.staminaRecover) * dt, 0, 1);
    if (player.cooldown > 0) player.cooldown -= dt;
  }

  /** Pressing: a nearby opponent can win the ball with a well-timed challenge. */
  function resolveTackles() {
    if (ball.owner < 0) return 0;
    const owner = players[ball.owner];
    let events = 0;
    for (let i = 0; i < players.length; i += 1) {
      const challenger = players[i];
      if (challenger.team === owner.team || challenger.cooldown > 0) continue;
      if (distance(challenger, owner) < RULES.tackleRange) {
        giveBall(challenger);
        challenger.cooldown = 0.7;
        owner.cooldown = 0.5;
        state.tackles[challenger.team] += 1;
        events |= EVENT_TACKLE;
        break;
      }
    }
    return events;
  }

  /** A loose ball is trapped by the first player who reaches it low enough. */
  function resolveTrap() {
    if (ball.owner >= 0 || ball.z > 26) return;
    let best = -1;
    let bestDistance = RULES.trapRange;
    for (let i = 0; i < players.length; i += 1) {
      const d = distance(players[i], ball);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    if (best >= 0) {
      giveBall(players[best]);
      if (players[best].team === 1 && ball.x > PITCH.right - 34) {
        // cleared behind: a goal kick, restart from the keeper
        giveBall(players[5]);
      }
    }
  }

  /** Advance the loose ball with drag and gravity, then test the goal lines. */
  function advanceBall(dt) {
    if (ball.owner >= 0) {
      const owner = players[ball.owner];
      const ahead = 15 * owner.face;
      ball.x = owner.x + ahead;
      ball.y = owner.y;
      ball.z = 0;
      ball.spin += dt * 6;
      return 0;
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= 420 * dt;
    if (ball.z < 0) {
      ball.z = 0;
      ball.vz = 0;
    }
    const drag = Math.exp(-RULES.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    ball.spin += dt * (Math.abs(ball.vx) + Math.abs(ball.vy)) * 0.02;

    let events = 0;
    // Right goal (Cobalt attacks) or left goal (Ember attacks).
    for (let team = 0; team < 2; team += 1) {
      const line = GOAL_X[team];
      const crossed = team === 0 ? ball.x >= line : ball.x <= line;
      if (crossed && ball.y > PITCH.goalTop && ball.y < PITCH.goalBottom && ball.z < 78) {
        events |= keeperSave(team);
        if (ball.owner < 0) {
          goalScored(team);
          return events;
        }
      }
    }
    if (ball.x < PITCH.left - 24) {
      ball.x = PITCH.left + 6;
      ball.vx = Math.abs(ball.vx) * 0.4;
    } else if (ball.x > PITCH.right + 24) {
      ball.x = PITCH.right - 6;
      ball.vx = -Math.abs(ball.vx) * 0.4;
    }
    if (ball.y < PITCH.top - 20) {
      ball.y = PITCH.top + 4;
      ball.vy = Math.abs(ball.vy) * 0.4;
    } else if (ball.y > PITCH.bottom + 20) {
      ball.y = PITCH.bottom - 4;
      ball.vy = -Math.abs(ball.vy) * 0.4;
    }
    return events;
  }

  /** One fixed tick. actions is the human intent for this tick. */
  function step(dt, actions) {
    let events = 0;
    state.event = 0;
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 0.8);

    if (state.phase === 'goal' || state.phase === 'half' || state.phase === 'full') {
      state.eventTimer = Math.max(0, state.eventTimer - dt);
      if (state.eventTimer === 0) {
        if (state.phase === 'goal') {
          state.phase = 'play';
          placeKickoff(state.lastTouch === 0 ? 1 : 0);
          events |= EVENT_KICKOFF;
        } else if (state.phase === 'half') {
          state.phase = 'play';
          state.half = 2;
          placeKickoff(1);
          events |= EVENT_KICKOFF;
        }
      }
      return events;
    }

    state.clock += dt;
    const halfLength = RULES.halfSeconds;
    if (state.clock >= halfLength * 2) {
      state.clock = halfLength * 2;
      state.phase = 'full';
      state.event = EVENT_FULL;
      state.eventText = 'FULL TIME';
      state.eventTimer = Infinity;
      return EVENT_FULL;
    }
    if (state.half === 1 && state.clock >= halfLength) {
      state.phase = 'half';
      state.event = EVENT_HALF;
      state.eventText = 'HALF TIME';
      state.eventTimer = 2;
      return EVENT_HALF;
    }

    for (let i = 0; i < players.length; i += 1) {
      const intent = aiDirection(players[i], actions);
      movePlayer(players[i], intent, dt);
      if (intent.act.pass && ball.owner === i) events |= passFrom(players[i]);
      if (intent.act.shoot && ball.owner === i) events |= shootFrom(players[i]);
      if (intent.act.tackle) {
        const owner = ball.owner >= 0 ? players[ball.owner] : null;
        if (owner !== null && owner.team !== players[i].team && distance(owner, players[i]) < RULES.tackleRange) {
          giveBall(players[i]);
          players[i].cooldown = 0.6;
          state.tackles[players[i].team] += 1;
          events |= EVENT_TACKLE;
        }
      }
    }

    events |= resolveTackles();
    events |= advanceBall(dt);
    resolveTrap();
    if (events !== 0) state.event = events;
    return events;
  }

  /** Human controls: switch to the nearest team-mate with Q or the mouse. */
  function selectNearest() {
    const current = players[state.controlled];
    let best = state.controlled;
    let bestDistance = Infinity;
    for (let i = 0; i < 5; i += 1) {
      if (i === state.controlled || players[i].role === 'gk') continue;
      const d = distance(players[i], ball);
      if (d < bestDistance) {
        bestDistance = d;
        best = i;
      }
    }
    state.controlled = best;
    return current !== best;
  }

  function phase() {
    return state.phase;
  }

  reset();
  return {
    state, reset, step, placeKickoff, selectNearest, phase,
    targetGoal, giveBall, passFrom, shootFrom,
  };
}
