import { FORMATION, PITCH, RULES } from './config.js';

// Bit flags emitted by the simulation and consumed by main.js.
export const EVENT_GOAL = 1;
export const EVENT_SAVE = 2;
export const EVENT_SHOT = 4;
export const EVENT_PASS = 8;
export const EVENT_TACKLE = 16;
export const EVENT_HALF = 32;
export const EVENT_FULL = 64;
export const EVENT_KICKOFF = 128;

const ATTACK_DIRECTION = [1, -1];
const GRAVITY = 460;
const KEEPER_REACH = 34;
const TRAIL_LENGTH = 16;

function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function homePositionFor(team, slot) {
  const place = FORMATION[slot];
  return {
    x: team === 0
      ? PITCH.left + place.x * PITCH.width
      : PITCH.right - place.x * PITCH.width,
    y: PITCH.top + place.y * PITCH.height,
  };
}

function attackingGoalX(team) {
  return ATTACK_DIRECTION[team] === 1 ? PITCH.right : PITCH.left;
}

function ownGoalX(team) {
  return ATTACK_DIRECTION[team] === 1 ? PITCH.left : PITCH.right;
}

export function createWorld(random) {
  const players = [];

  for (let team = 0; team < 2; team += 1) {
    for (let slot = 0; slot < FORMATION.length; slot += 1) {
      const home = homePositionFor(team, slot);
      players.push({
        index: players.length,
        team,
        slot,
        role: FORMATION[slot].role,
        number: FORMATION[slot].number,
        x: home.x,
        y: home.y,
        hx: home.x,
        hy: home.y,
        vx: 0,
        vy: 0,
        fx: ATTACK_DIRECTION[team],
        fy: 0,
        stamina: 1,
        cooldown: 0,
        lastPassTime: -10,
      });
    }
  }

  const ball = {
    x: PITCH.centreX,
    y: PITCH.centreY,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null,
    spin: 0,
    kickLock: 0,
    lastKicker: -1,
  };

  const world = {
    players,
    ball,
    score: [0, 0],
    clock: 0,
    half: 1,
    phase: 'kickoff',
    events: 0,
    shots: [],
    passes: [],
    tackles: [],
    saves: [],
    ballTrail: [],
    humanIndex: 3,
    kickoffTeam: 0,
    kickoffTimer: 0,
    goalTimer: 0,
    lastGoal: null,
    step,
    giveBall,
    passFrom,
    shootFrom,
    placeKickoff,
    selectNearest,
    cycleHuman,
    consumeEvents,
  };

  placeKickoff(0);
  return world;

  function consumeEvents() {
    const mask = world.events;
    world.events = 0;
    return mask;
  }

  function giveBall(player) {
    if (!player) return false;
    ball.owner = player.index;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.z = 0;
    ball.kickLock = 0;
    attachBallToOwner();
    return true;
  }

  function attachBallToOwner() {
    const carrier = players[ball.owner];
    if (!carrier) return;
    ball.x = clamp(carrier.x + carrier.fx * 13, PITCH.left - 20, PITCH.right + 20);
    ball.y = clamp(carrier.y + carrier.fy * 13, PITCH.top - 20, PITCH.bottom + 20);
    ball.z = 0;
  }

  function selectNearest(x, y, team = null) {
    let best = null;
    let bestDistance = Infinity;
    for (const player of players) {
      if (team !== null && player.team !== team) continue;
      const d = distanceBetween(player.x, player.y, x, y);
      if (d < bestDistance) {
        bestDistance = d;
        best = player;
      }
    }
    return best;
  }

  function cycleHuman() {
    const teamPlayers = players.filter((player) => player.team === 0);
    const position = teamPlayers.findIndex((player) => player.index === world.humanIndex);
    world.humanIndex = teamPlayers[(position + 1) % teamPlayers.length].index;
  }

  function placeKickoff(team) {
    for (const player of players) {
      const home = homePositionFor(player.team, player.slot);
      player.x = home.x;
      player.y = home.y;
      player.vx = 0;
      player.vy = 0;
      player.fx = ATTACK_DIRECTION[player.team];
      player.fy = 0;
      player.stamina = Math.max(0.6, player.stamina);
      player.cooldown = 0;
    }

    const taker = players.find((player) => player.team === team && player.role === 'mf');
    if (taker) {
      taker.x = PITCH.centreX - ATTACK_DIRECTION[team] * 16;
      taker.y = PITCH.centreY;
    }

    ball.x = PITCH.centreX;
    ball.y = PITCH.centreY;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.owner = null;
    ball.kickLock = 0;
    ball.lastKicker = -1;
    world.ballTrail.length = 0;
    world.kickoffTeam = team;
    world.kickoffTimer = 1.2;
    world.phase = 'kickoff';
    world.events |= EVENT_KICKOFF;
  }

  function findForwardMate(player) {
    const mates = players.filter((other) => other.team === player.team && other.index !== player.index);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const ahead = (mate.x - player.x) * ATTACK_DIRECTION[player.team];
      const score = ahead - distanceBetween(player.x, player.y, mate.x, mate.y) * 0.12;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  function passFrom(player, target) {
    if (!player || ball.owner !== player.index || !target) return false;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = dx / length;
    const ny = dy / length;

    ball.owner = null;
    ball.x = player.x + nx * 14;
    ball.y = player.y + ny * 14;
    ball.z = 0;
    ball.vx = nx * RULES.passSpeed;
    ball.vy = ny * RULES.passSpeed;
    ball.vz = 0;
    ball.spin += 0.8;
    ball.kickLock = 0.12;
    ball.lastKicker = player.index;
    player.lastPassTime = world.clock;
    player.fx = nx;
    player.fy = ny;

    world.events |= EVENT_PASS;
    world.passes.push({
      team: player.team,
      from: player.index,
      to: target.index,
      x: ball.x,
      y: ball.y,
      t: world.clock,
      half: world.half,
    });
    return true;
  }

  function shootFrom(player) {
    if (!player || ball.owner !== player.index) return false;
    const goalX = attackingGoalX(player.team);
    const aimY = clamp(
      PITCH.centreY + (random() - 0.5) * 76,
      PITCH.goalTop + 10,
      PITCH.goalBottom - 10,
    );
    const dx = goalX + ATTACK_DIRECTION[player.team] * 8 - player.x;
    const dy = aimY - player.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = dx / length;
    const ny = dy / length;

    ball.owner = null;
    ball.x = player.x + nx * 15;
    ball.y = player.y + ny * 15;
    ball.z = 4;
    ball.vx = nx * RULES.shotSpeed;
    ball.vy = ny * RULES.shotSpeed;
    ball.vz = 150 + random() * 110;
    ball.spin += 2.4;
    ball.kickLock = 0.16;
    ball.lastKicker = player.index;
    player.fx = nx;
    player.fy = ny;

    world.events |= EVENT_SHOT;
    world.shots.push({
      team: player.team,
      by: player.index,
      x: ball.x,
      y: ball.y,
      t: world.clock,
      half: world.half,
    });
    return true;
  }

  function integrateLooseBall(dt) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= GRAVITY * dt;

    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -40 ? -ball.vz * 0.34 : 0;
    }

    const drag = Math.exp(-RULES.friction * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.012;
    if (ball.kickLock > 0) ball.kickLock = Math.max(0, ball.kickLock - dt);

    world.ballTrail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (world.ballTrail.length > TRAIL_LENGTH) world.ballTrail.shift();
  }

  function tryTrapLooseBall() {
    if (ball.owner !== null || ball.kickLock > 0 || ball.z > 28) return;
    const receiver = selectNearest(ball.x, ball.y);
    if (receiver && distanceBetween(receiver.x, receiver.y, ball.x, ball.y) < RULES.trapRange) {
      giveBall(receiver);
    }
  }

  function resolveKeeperSaves() {
    if (ball.owner !== null) return;
    for (let team = 0; team < 2; team += 1) {
      const keeper = players[team * FORMATION.length];
      const travellingHome = team === 0 ? ball.vx < -12 : ball.vx > 12;
      if (!travellingHome) continue;
      const nearMouth = ball.y > PITCH.goalTop - 22 && ball.y < PITCH.goalBottom + 22;
      if (!nearMouth || ball.z > 78) continue;
      if (distanceBetween(keeper.x, keeper.y, ball.x, ball.y) > KEEPER_REACH) continue;

      giveBall(keeper);
      world.events |= EVENT_SAVE;
      world.saves.push({ team, x: ball.x, y: ball.y, t: world.clock, half: world.half });
      return;
    }
  }

  function resolveTackles(dt) {
    for (const player of players) {
      player.cooldown = Math.max(0, player.cooldown - dt);
    }
    if (ball.owner === null) return;

    const carrier = players[ball.owner];
    for (const challenger of players) {
      if (challenger.team === carrier.team || challenger.cooldown > 0) continue;
      if (distanceBetween(challenger.x, challenger.y, carrier.x, carrier.y) > RULES.tackleRange) continue;

      const advantage = carrier.stamina < challenger.stamina ? 0.9 : 0;
      if (random() < dt * (0.55 + advantage * 0.5)) {
        giveBall(challenger);
        challenger.cooldown = 2;
        carrier.cooldown = 1;
        world.events |= EVENT_TACKLE;
        world.tackles.push({
          team: challenger.team,
          x: carrier.x,
          y: carrier.y,
          t: world.clock,
        });
        return;
      }
    }
  }

  function movePlayer(player, mx, my, sprint, dt) {
    let dx = mx;
    let dy = my;
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 1) {
      dx /= magnitude;
      dy /= magnitude;
    }

    const moving = magnitude > 0.01;
    const speed = RULES.playerSpeed
      * (sprint ? RULES.sprintFactor : 1)
      * (0.72 + 0.28 * player.stamina);

    player.x = clamp(player.x + dx * speed * dt, PITCH.left + 8, PITCH.right - 8);
    player.y = clamp(player.y + dy * speed * dt, PITCH.top + 8, PITCH.bottom - 8);
    player.vx = dx * speed;
    player.vy = dy * speed;
    if (moving) {
      player.fx = dx;
      player.fy = dy;
    }

    if (moving && sprint && player.stamina > 0.02) {
      player.stamina = Math.max(0, player.stamina - RULES.staminaDrain * dt);
    } else {
      player.stamina = Math.min(1, player.stamina + RULES.staminaRecover * dt * (moving ? 0.5 : 1));
    }
  }

  function seekTowards(player, targetX, targetY) {
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const length = Math.hypot(dx, dy);
    if (length < 6) return { mx: 0, my: 0, sprint: false };
    return {
      mx: dx / length,
      my: dy / length,
      sprint: length > 130 && player.stamina > 0.28 && random() < 0.6,
    };
  }

  function pressuringTeamMate(team) {
    let best = null;
    let bestDistance = Infinity;
    for (const player of players) {
      if (player.team !== team || player.role === 'gk') continue;
      const d = distanceBetween(player.x, player.y, ball.x, ball.y);
      if (d < bestDistance) {
        bestDistance = d;
        best = player;
      }
    }
    return best;
  }

  function decideAiMovement(player) {
    const direction = ATTACK_DIRECTION[player.team];
    const goalX = attackingGoalX(player.team);
    const defensiveX = ownGoalX(player.team);
    const carrier = ball.owner !== null ? players[ball.owner] : null;
    const weHaveBall = carrier && carrier.team === player.team;

    if (player.role === 'gk') {
      const guardY = clamp(ball.y, PITCH.goalTop + 14, PITCH.goalBottom - 14);
      const guardX = defensiveX - direction * 24;
      return seekTowards(player, guardX, guardY);
    }

    if (carrier && carrier.index === player.index) {
      const distanceToGoal = Math.abs(goalX - player.x);
      if (distanceToGoal < 250 && random() < 0.022) {
        shootFrom(player);
      } else if (world.clock - player.lastPassTime > 2.6 && random() < 0.004) {
        const mate = findForwardMate(player);
        if (mate) passFrom(player, mate);
      }
      const runY = clamp(PITCH.centreY + (player.slot - 2) * 46, PITCH.top + 40, PITCH.bottom - 40);
      return seekTowards(player, goalX - direction * 46, runY);
    }

    if (weHaveBall) {
      const ahead = player.role === 'fw' ? 132 : 72;
      const supportX = clamp(carrier.x + direction * ahead, PITCH.left + 24, PITCH.right - 24);
      const supportY = clamp(carrier.y + (player.slot - 2) * 52, PITCH.top + 30, PITCH.bottom - 30);
      return seekTowards(player, supportX, supportY);
    }

    const presser = pressuringTeamMate(player.team);
    if (presser && presser.index === player.index) {
      const lead = 16;
      const targetX = clamp(
        (carrier ? carrier.x : ball.x) + Math.sign((carrier ? carrier.vx : ball.vx) || 1) * lead,
        PITCH.left + 12,
        PITCH.right - 12,
      );
      const targetY = clamp((carrier ? carrier.y : ball.y), PITCH.top + 12, PITCH.bottom - 12);
      return seekTowards(player, targetX, targetY);
    }

    const coverX = clamp(
      defensiveX + (ball.x - defensiveX) * 0.42 + direction * (player.slot - 2) * 24,
      PITCH.left + 24,
      PITCH.right - 24,
    );
    const coverY = clamp(
      (carrier ? carrier.y : ball.y) * 0.55 + player.hy * 0.45 + (player.slot - 2) * 16,
      PITCH.top + 24,
      PITCH.bottom - 24,
    );
    return seekTowards(player, coverX, coverY);
  }

  function applyHumanActions(player, actions) {
    movePlayer(player, actions.mx || 0, actions.my || 0, !!actions.sprint, RULES.step);
    if (actions.pass) {
      const mate = findForwardMate(player);
      if (mate) passFrom(player, mate);
    }
    if (actions.shoot) shootFrom(player);
    player.cooldown = 0;
  }

  function scoreGoal(team) {
    world.score[team] += 1;
    world.events |= EVENT_GOAL;
    world.lastGoal = {
      team,
      by: ball.lastKicker,
      t: world.clock,
      half: world.half,
    };
    world.phase = 'goal';
    world.goalTimer = 2.4;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
  }

  function detectGoalOrOutOfPlay() {
    if (ball.owner !== null) return;
    const withinMouth = ball.y >= PITCH.goalTop - 2 && ball.y <= PITCH.goalBottom + 2 && ball.z <= 72;

    if (withinMouth && ball.x >= PITCH.right) {
      scoreGoal(0);
      return;
    }
    if (withinMouth && ball.x <= PITCH.left) {
      scoreGoal(1);
      return;
    }

    if (
      ball.x < PITCH.left - 36 || ball.x > PITCH.right + 36
      || ball.y < PITCH.top - 30 || ball.y > PITCH.bottom + 30
    ) {
      const x = clamp(ball.x, PITCH.left + 30, PITCH.right - 30);
      const y = clamp(ball.y, PITCH.top + 30, PITCH.bottom - 30);
      const receiver = selectNearest(x, y);
      ball.x = x;
      ball.y = y;
      giveBall(receiver);
    }
  }

  function updateMatchClock(dt) {
    if (world.clock < RULES.halfSeconds) return;
    if (world.half === 1) {
      world.half = 2;
      world.clock = 0;
      world.phase = 'half';
      world.goalTimer = 2.2;
      world.events |= EVENT_HALF;
    } else {
      world.clock = RULES.halfSeconds;
      world.phase = 'full';
      world.events |= EVENT_FULL;
    }
  }

  function advanceIntermission(dt) {
    if (world.phase === 'kickoff') {
      world.kickoffTimer -= dt;
      if (world.kickoffTimer <= 0) world.phase = 'play';
      return;
    }

    world.goalTimer -= dt;
    if (world.goalTimer > 0) return;

    const restartingTeam = world.phase === 'half'
      ? 1
      : (world.lastGoal ? 1 - world.lastGoal.team : 0);
    placeKickoff(restartingTeam);
  }

  function step(dt, actions = {}) {
    if (world.phase === 'full') return;

    if (world.phase !== 'play') {
      advanceIntermission(dt);
      return;
    }

    world.clock += dt;

    const human = players[world.humanIndex];
    applyHumanActions(human, actions);

    for (const player of players) {
      if (player.index === world.humanIndex) continue;
      const movement = decideAiMovement(player);
      movePlayer(player, movement.mx, movement.my, movement.sprint, dt);
    }

    if (ball.owner !== null) {
      attachBallToOwner();
      world.ballTrail.push({ x: ball.x, y: ball.y, z: ball.z });
      if (world.ballTrail.length > TRAIL_LENGTH) world.ballTrail.shift();
    } else {
      integrateLooseBall(dt);
      tryTrapLooseBall();
    }

    resolveKeeperSaves();
    resolveTackles(dt);
    detectGoalOrOutOfPlay();
    updateMatchClock(dt);
  }
}
