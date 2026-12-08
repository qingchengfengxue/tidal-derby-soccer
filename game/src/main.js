import { RULES } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_FORMATION, EVENT_FULL, EVENT_GOAL, EVENT_HALF, EVENT_KICKOFF,
  EVENT_PASS, EVENT_PENALTY, EVENT_REPLAY, EVENT_SAVE, EVENT_SHOT,
  EVENT_TACKLE, EVENT_WEATHER, createWorld,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_FORMATION, ACTION_PASS, ACTION_PAUSE,
  ACTION_REPLAY, ACTION_SHOOT, ACTION_SWITCH, ACTION_WEATHER, createInput,
} from './input.js';
import { SCREEN_PLAY, SCREEN_PAUSED, SCREEN_TITLE, createRenderer } from './render.js';
import { createCrowd } from './crowd.js';
import { createAudio } from './audio.js';
import { createShotStage } from './shots.js';

const parameters = new URLSearchParams(window.location.search);
const seed = Number(parameters.get('seed')) || 20261207;
const shotName = parameters.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const crowd = createCrowd(random);
const renderer = createRenderer(canvas, crowd);
const audio = createAudio();
const input = createInput(canvas);
const shotStage = createShotStage(world, crowd);

let screen = SCREEN_TITLE;
let previousTime = performance.now();
let accumulator = 0;
let shotFrames = 0;

if (shotName) {
  shotStage.stageShot(shotName);
  // Every staged still is a live match view. The cover must show the game itself,
  // never a title card covering the pitch.
  screen = SCREEN_PLAY;
}

function reactToEvents(mask) {
  if (mask & EVENT_GOAL) {
    crowd.celebrate();
    audio.roar();
  }
  if (mask & EVENT_SHOT) audio.shot();
  if ((mask & EVENT_PASS) || (mask & EVENT_TACKLE) || (mask & EVENT_KICKOFF)
    || (mask & EVENT_PENALTY) || (mask & EVENT_FORMATION) || (mask & EVENT_WEATHER)) audio.kick();
  if (mask & EVENT_SAVE) audio.kick();
  if ((mask & EVENT_HALF) || (mask & EVENT_FULL) || (mask & EVENT_KICKOFF)) audio.whistle();
  if (mask & EVENT_REPLAY) audio.whistle();
}

function updateStatus() {
  if (!status) return;
  const seconds = Math.floor(world.clock);
  status.textContent = `Tidal Derby v6 11-a-side: Cobalt Harbour ${world.score[0]}, Ember Athletic ${world.score[1]}, `
    + `half ${world.half}, ${seconds} seconds, ${screen}, ${world.formationName}, ${world.weatherName}, `
    + `xG ${world.xg[0].toFixed(2)}-${world.xg[1].toFixed(2)}`;
}

function advanceSimulation(dt, actions) {
  accumulator += dt;
  let stepActions = actions;
  while (accumulator >= RULES.step) {
    world.step(RULES.step, stepActions);
    accumulator -= RULES.step;
    stepActions = { mx: stepActions.mx, my: stepActions.my, sprint: stepActions.sprint };
    reactToEvents(world.consumeEvents());
  }
}

function handleFeatureKeys(mask) {
  if (mask & ACTION_FORMATION) world.cycleFormation();
  if (mask & ACTION_WEATHER) world.cycleWeather();
  if (mask & ACTION_REPLAY) world.startReplay();
  reactToEvents(world.consumeEvents());
}

function handlePlayInput(actionsMask, dt) {
  if (actionsMask & ACTION_PAUSE) {
    screen = SCREEN_PAUSED;
    return;
  }
  handleFeatureKeys(actionsMask);
  if (world.phase === 'penalties') {
    if (actionsMask & ACTION_CONFIRM) world.takePenalty(input.aim());
    reactToEvents(world.consumeEvents());
    return;
  }
  if (world.replay.active) {
    world.stepReplay(dt);
    return;
  }
  if (actionsMask & ACTION_SWITCH) world.cycleHuman();
  advanceSimulation(actionsMask === 0
    ? input.direction()
    : { ...input.direction(), pass: !!(actionsMask & ACTION_PASS), shoot: !!(actionsMask & ACTION_SHOOT) });
}

function frame(now) {
  const dt = Math.min((now - previousTime) / 1000, 0.1);
  previousTime = now;
  const actionsMask = input.takeActions();

  if (!shotName) {
    if (screen === SCREEN_TITLE) {
      if (actionsMask & (ACTION_CONFIRM | ACTION_PASS | ACTION_SHOOT)) {
        screen = SCREEN_PLAY;
        audio.whistle();
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actionsMask & (ACTION_PAUSE | ACTION_CONFIRM)) screen = SCREEN_PLAY;
    } else {
      handlePlayInput(actionsMask, dt);
    }
  }

  crowd.update(dt);
  renderer.draw(world, screen, now / 1000);
  updateStatus();

  if (shotName) {
    shotFrames += 1;
    if (shotFrames >= 2) window.__shotReady = true;
  }

  requestAnimationFrame(frame);
}

window.TidalDerby = { world, crowd, renderer, audio, input, get screen() { return screen; } };
requestAnimationFrame(frame);
