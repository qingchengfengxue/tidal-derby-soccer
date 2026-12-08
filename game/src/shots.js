import { FORMATION, PITCH, RULES } from './config.js';

// Arranges believable match stills by placing entities directly, never by simulating.
export function createShotStage(world) {
  function placeAt(player, x, y) {
    player.x = x;
    player.y = y;
    player.vx = 0;
    player.vy = 0;
    player.fx = player.team === 0 ? 1 : -1;
    player.fy = 0;
    player.stamina = Math.max(0.7, player.stamina);
    player.cooldown = 0;
  }

  function lineUpEveryone() {
    for (const player of world.players) {
      const slot = FORMATION[player.slot];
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

  function seedTrail(fromX, fromY, toX, toY, samples = 9) {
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
      world.shots.push({ team: 0, by: 4, x: 960, y: 392, t: i * 7 + 3, half: i > 6 ? 2 : 1 });
    }
    for (let i = 0; i < ember; i += 1) {
      world.shots.push({ team: 1, by: 9, x: 320, y: 392, t: i * 8 + 5, half: i > 5 ? 2 : 1 });
    }
  }

  function stageKickoff() {
    lineUpEveryone();
    world.score[0] = 0;
    world.score[1] = 0;
    world.half = 1;
    world.clock = 0;
    world.phase = 'kickoff';
    world.kickoffTimer = 1e6;
    setBall({ x: PITCH.centreX, y: PITCH.centreY, owner: world.players[3].index });
    seedShotCounts(0, 0);
  }

  function stageBuild() {
    lineUpEveryone();
    world.score[0] = 1;
    world.score[1] = 1;
    world.half = 1;
    world.clock = 31;
    world.phase = 'play';

    placeAt(world.players[3], 596, 392);
    placeAt(world.players[4], 772, 300);
    placeAt(world.players[8], 706, 442);
    placeAt(world.players[6], 830, 388);
    setBall({ x: 652, y: 372, vx: 520, vy: -150, spin: 0.9, kickLock: 0.1, lastKicker: 3 });
    seedTrail(596, 392, 652, 372);

    seedShotCounts(4, 3);
    world.passes.length = 0;
    world.passes.push({ team: 0, from: 3, to: 4, x: 652, y: 372, t: world.clock, half: 1 });
  }

  function stageStrike() {
    lineUpEveryone();
    world.score[0] = 2;
    world.score[1] = 1;
    world.half = 2;
    world.clock = 68;
    world.phase = 'play';

    placeAt(world.players[4], 988, 430);
    placeAt(world.players[3], 862, 322);
    placeAt(world.players[6], 930, 474);
    placeAt(world.players[5], 1212, 392);
    setBall({
      x: 1012,
      y: 418,
      z: 22,
      vx: 630,
      vy: -70,
      vz: 190,
      spin: 2.4,
      kickLock: 0.14,
      lastKicker: 4,
    });
    seedTrail(956, 438, 1012, 418);

    seedShotCounts(8, 7);
    world.shots.push({ team: 0, by: 4, x: 1012, y: 418, t: world.clock, half: 2 });
  }

  function stageFinal() {
    lineUpEveryone();
    world.score[0] = 3;
    world.score[1] = 2;
    world.half = 2;
    world.clock = RULES.halfSeconds;
    world.phase = 'full';

    placeAt(world.players[4], 900, 340);
    placeAt(world.players[9], 380, 450);
    setBall({ x: PITCH.centreX, y: PITCH.centreY });
    seedShotCounts(13, 10);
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
