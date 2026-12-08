import { PITCH, RULES } from './config.js';
import { getFormation } from './features.js';

// Arranges believable match stills by placing entities directly, never by simulating.
// v4 stages also seed the feature state that the HUD reads (formation, weather,
// xG, possession, ticker, shot arcs and the full-time statistics).
export function createShotStage(world, crowd) {
  function placeAt(player, x, y) {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.fx = player.team === 0 ? 1 : -1;
    player.fy = 0;
    // Deterministic, readable stamina spread for staged stills only.
    player.stamina = 0.68 + ((player.index * 7) % 9) * 0.035;
    player.cooldown = 0;
  }

  function lineUpEveryone() {
    const shape = getFormation(world.formationName);
    for (const player of world.players) {
      const slot = shape[player.slot] || shape[0];
      placeAt(
        player,
        player.team === 0
          ? PITCH.left + slot.x * PITCH.width
          : PITCH.right - slot.x * PITCH.width,
        PITCH.top + slot.y * PITCH.height,
      );
    }
  }

  function setBall(overrides) {
    Object.assign(world.ball, {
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
    }, overrides);
    world.ballTrail.length = 0;
  }

  function seedTrail(fromX, fromY, toX, toY, samples = 10) {
    for (let i = 0; i < samples; i += 1) {
      const ratio = i / samples;
      world.ballTrail.push({
        x: fromX + (toX - fromX) * ratio,
        y: fromY + (toY - fromY) * ratio,
        z: 0,
      });
    }
  }

  function seedShotCounts(cobalt, ember) {
    world.shots.length = 0;
    for (let i = 0; i < cobalt; i += 1) {
      world.shots.push({
        team: 0,
        by: 4,
        x: 1060,
        y: 392,
        t: i * 7 + 3,
        half: i > 6 ? 2 : 1,
        xg: 0.12 + (i % 5) * 0.07,
      });
    }
    for (let i = 0; i < ember; i += 1) {
      world.shots.push({
        team: 1,
        by: 9,
        x: 220,
        y: 392,
        t: i * 8 + 5,
        half: i > 5 ? 2 : 1,
        xg: 0.10 + (i % 4) * 0.06,
      });
    }
  }

  function setFeatureState(options) {
    world.formationName = options.formation || '2-1-1';
    world.weatherName = options.weather || 'clear';
    world.score[0] = options.score[0];
    world.score[1] = options.score[1];
    world.half = options.half;
    world.clock = options.clock;
    world.phase = options.phase;
    world.xg[0] = options.xg[0];
    world.xg[1] = options.xg[1];
    world.possessionTicks[0] = options.possession[0];
    world.possessionTicks[1] = options.possession[1];
    world.ticker.length = 0;
    world.ticker.unshift({ kind: options.kind || 'pass', text: options.ticker, t: world.clock, half: world.half });
    world.tickerText = options.ticker;
    world.shotArcs.length = 0;
    world.passes.length = 0;
    world.lastGoal = null;
    world.champion = options.champion ?? null;
    world.penalty.state.active = false;
    world.penalty.state.winner = null;
    world.replay.stop();
  }

  function stageKickoff() {
    setFeatureState({
      formation: '2-1-1',
      weather: 'clear',
      score: [1, 0],
      half: 1,
      clock: 28,
      phase: 'play',
      xg: [0.48, 0.31],
      possession: [54, 46],
      kind: 'pass',
      ticker: 'LIVE at Tidal Park · Cobalt Harbour lead 1-0 · 5-a-side · live xG',
    });
    lineUpEveryone();

    // A mid-motion 2-1-1 shape: both teams occupy both halves, no cluster at centre.
    placeAt(world.players[0], 126, 392);
    placeAt(world.players[1], 358, 250);
    placeAt(world.players[2], 358, 534);
    placeAt(world.players[3], 812, 348);
    placeAt(world.players[4], 1020, 430);
    placeAt(world.players[5], 1154, 392);
    placeAt(world.players[6], 922, 534);
    placeAt(world.players[7], 922, 250);
    placeAt(world.players[8], 690, 438);
    placeAt(world.players[9], 490, 330);

    world.kickoffTimer = 0;
    setBall({
      x: 846,
      y: 332,
      vx: 420,
      vy: -90,
      spin: 0.7,
      kickLock: 0.1,
      lastKicker: 3,
    });
    seedTrail(812, 348, 846, 332, 7);
    seedShotCounts(3, 2);
    world.players[3].stamina = 0.87;
  }

  function stageBuild() {
    setFeatureState({
      formation: '1-2-1',
      weather: 'clear',
      score: [1, 1],
      half: 1,
      clock: 31,
      phase: 'play',
      xg: [0.62, 0.48],
      possession: [56, 44],
      kind: 'pass',
      ticker: 'Cobalt Harbour keep the ball moving · pass target highlighted · formation 1-2-1',
    });
    lineUpEveryone();

    placeAt(world.players[3], 548, 392);
    placeAt(world.players[4], 790, 298);
    placeAt(world.players[8], 706, 446);
    placeAt(world.players[6], 836, 382);
    setBall({ x: 636, y: 362, vx: 540, vy: -150, spin: 0.9, kickLock: 0.12, lastKicker: 3 });
    seedTrail(548, 392, 636, 362);

    seedShotCounts(4, 3);
    world.passes.push({
      team: 0,
      from: 3,
      to: 4,
      x: 636,
      y: 362,
      tx: 790,
      ty: 298,
      t: world.clock,
      half: world.half,
    });
  }

  function stageStrike() {
    setFeatureState({
      formation: '2-0-2',
      weather: 'rain',
      score: [2, 1],
      half: 2,
      clock: 68,
      phase: 'play',
      xg: [1.41, 0.92],
      possession: [58, 42],
      kind: 'shot',
      ticker: 'Cobalt Harbour SHOOT! xG 0.42 from the edge of the box · rain slows the ball',
    });
    lineUpEveryone();

    placeAt(world.players[4], 950, 430);
    placeAt(world.players[3], 836, 318);
    placeAt(world.players[6], 906, 486);
    placeAt(world.players[5], 1222, 392);
    setBall({
      x: 1040,
      y: 402,
      z: 24,
      vx: 630,
      vy: -70,
      vz: 190,
      spin: 2.4,
      kickLock: 0.14,
      lastKicker: 4,
    });
    seedTrail(950, 430, 1040, 402);

    seedShotCounts(8, 7);
    world.shots.push({
      team: 0,
      by: 4,
      x: 1040,
      y: 402,
      aimX: PITCH.right,
      aimY: 380,
      xg: 0.42,
      t: world.clock,
      half: world.half,
    });
    world.shotArcs.push({
      team: 0,
      x: 950,
      y: 430,
      tx: PITCH.right,
      ty: 380,
      xg: 0.42,
      t: world.clock,
      half: world.half,
    });
    // The shot frame must show the terraces reacting, not only a ball in flight.
    if (crowd && typeof crowd.celebrate === 'function') crowd.celebrate(true);
  }

  function stageFinal() {
    setFeatureState({
      formation: '2-1-1',
      weather: 'clear',
      score: [3, 2],
      half: 2,
      clock: RULES.halfSeconds,
      phase: 'full',
      xg: [2.18, 1.47],
      possession: [56, 44],
      kind: 'full',
      champion: 0,
      ticker: 'FULL TIME: Cobalt Harbour 3-2 Ember Athletic · HARBOR CUP CHAMPIONS!',
    });
    lineUpEveryone();

    placeAt(world.players[4], 880, 336);
    placeAt(world.players[9], 400, 452);
    setBall({ x: PITCH.centreX, y: PITCH.centreY });
    seedShotCounts(15, 11);
    if (crowd && typeof crowd.celebrate === 'function') crowd.celebrate(true);
  }

  function stageShot(name = 'kickoff') {
    switch (name) {
      case 'build':
        stageBuild();
        break;
      case 'strike':
        stageStrike();
        break;
      case 'final':
        stageFinal();
        break;
      case 'kickoff':
      default:
        stageKickoff();
        break;
    }
    world.events = 0;
    return name;
  }

  return { stageShot };
}
