import { PITCH, RULES } from './config.js';
import { getFormation } from './features.js';

// Arranges believable 11-a-side match stills by placing entities directly,
// never by simulating. Every still also seeds the real world-state numbers the
// HUD reads, so the panel is a view of state instead of painted text.
export function createShotStage(world, crowd) {
  function at(nx, ny) {
    return { x: PITCH.left + nx * PITCH.width, y: PITCH.top + ny * PITCH.height };
  }

  function placeAt(player, x, y) {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.fx = player.team === 0 ? 1 : -1;
    player.fy = 0;
    player.stamina = 0.68 + ((player.index * 7) % 11) * 0.028;
    player.cooldown = 0;
  }

  function placeAtGrid(player, nx, ny) {
    const point = at(nx, ny);
    placeAt(player, point.x, point.y);
  }

  function lineUpEveryone() {
    const shape = getFormation(world.formationName);
    for (const player of world.players) {
      const slot = shape[player.slot] || shape[0];
      placeAtGrid(player, slot.x, slot.y);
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

  function seedTrail(from, to, samples = 12) {
    for (let i = 0; i < samples; i += 1) {
      const ratio = i / samples;
      world.ballTrail.push({
        x: from.x + (to.x - from.x) * ratio,
        y: from.y + (to.y - from.y) * ratio,
        z: 0,
      });
    }
  }

  function seedShotCounts(cobalt, ember) {
    world.shots.length = 0;
    const add = (count, team, by, nx, ny) => {
      for (let i = 0; i < count; i += 1) {
        const point = at(nx, ny);
        world.shots.push({
          team,
          by,
          x: point.x,
          y: point.y,
          t: i * 7 + 3,
          half: i > 6 ? 2 : 1,
          xg: 0.12 + (i % 5) * 0.07,
          onTarget: i % 4 !== 0,
        });
      }
    };
    add(cobalt, 0, 9, 0.78, 0.52);
    add(ember, 1, 20, 0.22, 0.48);
  }

  function setStats(values) {
    for (let team = 0; team < 2; team += 1) {
      const source = values[team] || {};
      Object.assign(world.stats[team], {
        passAttempts: source.passAttempts || 0,
        passFound: source.passFound || 0,
        through: source.through || 0,
        tackles: source.tackles || 0,
        shots: source.shots || 0,
        onTarget: source.onTarget || 0,
        chain: source.chain || 0,
        lastChainTime: source.chain ? world.clock : -10,
      });
    }
  }

  function setFeatureState(options) {
    world.formationName = options.formation || '4-3-3';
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
    setStats(options.stats || [{}, {}]);
    world.ticker.length = 0;
    world.ticker.unshift({ kind: options.kind || 'pass', text: options.ticker, t: world.clock, half: world.half });
    world.tickerText = options.ticker;
    world.shotArcs.length = 0;
    world.passes.length = 0;
    world.tackles.length = 0;
    world.lastGoal = null;
    world.lastPass = null;
    world.champion = options.champion ?? null;
    world.penalty.state.active = false;
    world.penalty.state.winner = null;
    world.replay.stop();
    world.humanIndex = options.humanIndex ?? 9;
  }

  function stageKickoff() {
    setFeatureState({
      formation: '4-3-3',
      weather: 'clear',
      score: [1, 0],
      half: 1,
      clock: 28,
      phase: 'play',
      xg: [0.48, 0.31],
      possession: [59, 41],
      stats: [
        { passAttempts: 70, passFound: 56, through: 8, tackles: 12, shots: 3, onTarget: 2, chain: 2 },
        { passAttempts: 61, passFound: 47, through: 6, tackles: 10, shots: 2, onTarget: 1, chain: 1 },
      ],
      kind: 'pass',
      ticker: "12' LIVE at Tidal Park · Cobalt Harbour lead 1-0 · 11-a-side · pass found 56/70",
    });
    lineUpEveryone();

    // Mid-motion 4-3-3: both teams occupy both halves, no cluster at centre.
    placeAtGrid(world.players[6], 0.50, 0.54);
    placeAtGrid(world.players[9], 0.64, 0.46);
    placeAtGrid(world.players[10], 0.60, 0.80);
    placeAtGrid(world.players[17], 0.54, 0.38);
    placeAtGrid(world.players[18], 0.58, 0.66);
    placeAtGrid(world.players[20], 0.44, 0.30);

    world.kickoffTimer = 0;
    const from = at(0.60, 0.48);
    const to = at(0.66, 0.42);
    setBall({
      x: to.x,
      y: to.y,
      vx: 420,
      vy: -90,
      spin: 0.7,
      kickLock: 0.1,
      lastKicker: 9,
    });
    seedTrail(from, to, 8);
    seedShotCounts(3, 2);
    world.players[9].stamina = 0.87;
  }

  function stageBuild() {
    setFeatureState({
      formation: '4-2-3-1',
      weather: 'clear',
      score: [1, 1],
      half: 1,
      clock: 31,
      phase: 'play',
      xg: [0.62, 0.48],
      possession: [56, 44],
      stats: [
        { passAttempts: 70, passFound: 56, through: 6, tackles: 14, shots: 4, onTarget: 2, chain: 4 },
        { passAttempts: 63, passFound: 50, through: 5, tackles: 11, shots: 3, onTarget: 1, chain: 2 },
      ],
      kind: 'pass',
      ticker: "13' ENGINE threads the fourth pass · BLADE arrives · CHAIN x4 +24% SHOT LIFT",
      humanIndex: 6,
    });
    lineUpEveryone();

    const passer = at(0.37, 0.52);
    const target = at(0.68, 0.30);
    const ballPoint = at(0.50, 0.42);
    placeAt(world.players[6], passer.x, passer.y);
    placeAt(world.players[9], target.x, target.y);
    placeAtGrid(world.players[8], 0.55, 0.70);
    placeAtGrid(world.players[18], 0.48, 0.26);
    setBall({ x: ballPoint.x, y: ballPoint.y, vx: 540, vy: -150, spin: 0.9, kickLock: 0.12, lastKicker: 6 });
    seedTrail(passer, ballPoint, 12);

    seedShotCounts(4, 3);
    world.passes.push({
      team: 0,
      from: 6,
      to: 9,
      x: ballPoint.x,
      y: ballPoint.y,
      tx: target.x,
      ty: target.y,
      t: world.clock,
      half: world.half,
      through: true,
    });
    world.lastPass = world.passes[world.passes.length - 1];
  }

  function stageStrike() {
    setFeatureState({
      formation: '4-3-3',
      weather: 'rain',
      score: [2, 1],
      half: 2,
      clock: 68,
      phase: 'play',
      xg: [1.41, 0.92],
      possession: [58, 42],
      stats: [
        { passAttempts: 88, passFound: 71, through: 9, tackles: 17, shots: 8, onTarget: 2, chain: 3 },
        { passAttempts: 79, passFound: 62, through: 7, tackles: 19, shots: 7, onTarget: 3, chain: 2 },
      ],
      kind: 'shot',
      ticker: "74' BLADE SHOOTS! Rain · grip 55% · SHOT RISES 2.5 m · 113 km/h · the terraces rise",
      humanIndex: 9,
    });
    lineUpEveryone();

    const shooter = at(0.68, 0.54);
    const ballPoint = at(0.80, 0.50);
    const goal = at(1.0, 0.48);
    placeAt(world.players[9], shooter.x, shooter.y);
    placeAtGrid(world.players[6], 0.52, 0.62);
    placeAtGrid(world.players[10], 0.62, 0.80);
    placeAtGrid(world.players[21], 0.96, 0.50);
    placeAtGrid(world.players[18], 0.66, 0.26);
    setBall({
      x: ballPoint.x,
      y: ballPoint.y,
      z: 24,
      vx: 630,
      vy: -70,
      vz: 190,
      spin: 2.4,
      kickLock: 0.14,
      lastKicker: 9,
    });
    seedTrail(shooter, ballPoint, 14);

    seedShotCounts(8, 7);
    world.shots.push({
      team: 0,
      by: 9,
      x: ballPoint.x,
      y: ballPoint.y,
      aimX: PITCH.right,
      aimY: goal.y,
      xg: 0.42,
      t: world.clock,
      half: world.half,
      onTarget: true,
    });
    world.shotArcs.push({
      team: 0,
      x: shooter.x,
      y: shooter.y,
      tx: PITCH.right,
      ty: goal.y,
      xg: 0.42,
      t: world.clock,
      half: world.half,
    });
    if (crowd && typeof crowd.celebrate === 'function') crowd.celebrate(true);
  }

  function stageFinal() {
    setFeatureState({
      formation: '4-3-3',
      weather: 'clear',
      score: [3, 2],
      half: 2,
      clock: RULES.halfSeconds,
      phase: 'full',
      xg: [2.18, 1.47],
      possession: [56, 44],
      stats: [
        { passAttempts: 168, passFound: 134, through: 12, tackles: 22, shots: 15, onTarget: 6, chain: 3 },
        { passAttempts: 152, passFound: 119, through: 10, tackles: 20, shots: 11, onTarget: 4, chain: 2 },
      ],
      kind: 'full',
      champion: 0,
      ticker: "FULL TIME · Cobalt Harbour 3-2 Ember Athletic · HARBOR CUP CHAMPIONS · 11-a-side",
    });
    lineUpEveryone();
    placeAtGrid(world.players[9], 0.62, 0.42);
    placeAtGrid(world.players[20], 0.42, 0.58);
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
