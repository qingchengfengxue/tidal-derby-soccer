// Boot and the single loop. Input is sampled each frame, the match advances in
// fixed 1/60 s steps, then the renderer paints. ?shot=<name>&seed=<n> stages one
// of the four screenshot scenes and paints it twice before setting __shotReady.
import { RULES } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_SAVE, EVENT_SHOT, EVENT_PASS, EVENT_TACKLE, EVENT_HALF, EVENT_FULL, EVENT_KICKOFF } from './world.js';
import { createInput, ACTION_PASS, ACTION_SHOOT, ACTION_SWITCH, ACTION_PAUSE, ACTION_CONFIRM } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED } from './render.js';
import { createCrowd } from './crowd.js';
import { createAudio } from './audio.js';
import { createShotStage } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 20261208;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const crowd = createCrowd(createRandom(seed + 7));
const renderer = createRenderer(canvas, crowd);
const audio = createAudio();
const input = createInput(canvas);
const shotStage = createShotStage(world);

let screen = SCREEN_TITLE;
world.state.phase = 'title'; // the title banner shows until the kickoff is confirmed
let accumulator = 0;
let last = performance.now();
let clockTime = 0;
let crowdPhase = 0;

function announce(message) {
  status.textContent = message;
}

function react(events) {
  if (events & EVENT_GOAL) {
    crowd.celebrate();
    audio.roar();
    announce(`Goal. ${world.state.eventText}`);
  }
  if (events & EVENT_SAVE) {
    audio.whistle();
    announce('Great save by the keeper.');
  }
  if (events & EVENT_SHOT) audio.shot();
  if (events & EVENT_PASS) audio.kick();
  if (events & EVENT_TACKLE) audio.kick();
  if (events & EVENT_HALF) audio.whistle();
  if (events & EVENT_FULL) audio.whistle();
  if (events & EVENT_KICKOFF) announce('Kick off.');
}

function handleActions() {
  const actions = input.takeActions();
  if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
    screen = SCREEN_PAUSED;
    announce('Paused.');
  } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  } else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
    world.reset();
    screen = SCREEN_PLAY;
    audio.ensure();
    announce('Tidal Derby. Kick off.');
  } else if (actions & ACTION_CONFIRM && screen === SCREEN_PAUSED) {
    screen = SCREEN_PLAY;
  }
  if (screen !== SCREEN_PLAY) return;
  if (actions & ACTION_SWITCH) {
    world.selectNearest();
    announce('Switched player.');
  }
  if (actions & ACTION_PASS) react(world.passFrom(world.state.players[world.state.controlled]));
  if (actions & ACTION_SHOOT) react(world.shootFrom(world.state.players[world.state.controlled]));
}

function stepWorld() {
  const direction = input.direction();
  const events = world.step(RULES.step, direction);
  if (events) react(events);
}

function runShot(name) {
  const result = shotStage.stageShot(name);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, result.screen, 1.4, 0.4);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min((now - last) / 1000, 0.25);
  last = now;
  clockTime += elapsed;
  crowdPhase += elapsed * 0.2;
  crowd.update(elapsed);
  handleActions();
  if (screen === SCREEN_PLAY) {
    accumulator += elapsed;
    while (accumulator >= RULES.step) {
      stepWorld();
      accumulator -= RULES.step;
    }
  } else {
    accumulator = 0;
  }
  renderer.draw(world.state, screen, clockTime, crowdPhase);
}

if (shot) runShot(shot);
else {
  announce('Tidal Derby. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}
