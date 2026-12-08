// The four screenshot scenes. Each one arranges the real match state into a
// representative moment and paints it with the game's own renderer, so every
// frame is genuinely what the game looks like at that point.
import { PITCH, RULES } from './config.js';

const STEP = RULES.step;

/** Move a player to a spot without waiting for the AI to walk there. */
function place(player, x, y) {
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
}

function stage(name, world) {
  const state = world.state;
  world.reset();

  if (name === 'kickoff') {
    // Title frame: both sides lined up around the centre circle.
    state.phase = 'title';
    world.placeKickoff(0);
    return { screen: 'title' };
  }

  if (name === 'build') {
    // A passing move: Cobalt's midfielder threads one forward between the lines.
    state.phase = 'play';
    state.half = 1;
    state.score[0] = 1;
    state.score[1] = 1;
    state.clock = RULES.halfSeconds * 0.55;
    world.placeKickoff(0);
    place(state.players[3], 470, 336);
    place(state.players[4], 690, 300);
    place(state.players[1], 300, 250);
    place(state.players[2], 305, 520);
    place(state.players[8], 620, 430);
    place(state.players[9], 780, 330);
    place(state.players[7], 545, 470);
    place(state.players[6], 545, 270);
    world.giveBall(state.players[3]);
    state.controlled = 3;
    world.passFrom(state.players[3]);
    return { screen: 'play' };
  }

  if (name === 'strike') {
    // The cover: the Cobalt striker has broken clear and drives at the far corner.
    state.phase = 'play';
    state.half = 2;
    state.score[0] = 2;
    state.score[1] = 1;
    state.clock = RULES.halfSeconds * 1.45;
    world.placeKickoff(0);
    const striker = state.players[4];
    place(striker, 1060, 352);
    place(state.players[0], 1212, 392);   // Ember keeper
    place(state.players[9], 930, 430);
    place(state.players[7], 880, 300);
    place(state.players[3], 720, 400);
    place(state.players[8], 640, 470);
    world.giveBall(striker);
    state.controlled = 4;
    // Send the ball away with real velocity and a rising arc; the renderer draws the trail.
    const ball = state.ball;
    ball.owner = -1;
    ball.x = striker.x + 42;
    ball.y = striker.y - 26;
    ball.z = 44;
    ball.vx = 660;
    ball.vy = -210;
    ball.vz = 100;
    ball.spin = 5.6;
    state.shots[0] = 1;
    return { screen: 'play' };
  }

  if (name === 'final') {
    // Full time: the final score is up and the crowd is still celebrating.
    state.phase = 'full';
    state.half = 2;
    state.score[0] = 3;
    state.score[1] = 2;
    state.clock = RULES.halfSeconds * 2;
    state.eventText = 'FULL TIME';
    state.eventTimer = Infinity;
    state.shots[0] = 14;
    state.shots[1] = 9;
    state.passes[0] = 61;
    state.passes[1] = 48;
    world.placeKickoff(0);
    state.controlled = 4;
    return { screen: 'play' };
  }

  world.reset();
  return { screen: 'title' };
}

export function createShotStage(world) {
  function stageShot(name) {
    return stage(name, world);
  }
  return { stageShot };
}

export const SHOT_NAMES = ['kickoff', 'build', 'strike', 'final'];
