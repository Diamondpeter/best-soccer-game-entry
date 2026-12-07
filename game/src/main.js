// Coal City Derby — boot and the one loop. Input is read every frame,
// the match advances in fixed 1/60 s steps (several in a slow frame,
// none in a fast one), and the renderer paints what is there.
// ?scene=kickoff|attack|goal|fulltime (with &seed=N) stages that moment
// instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP, mulberry32 } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createMatch } from './match.js';
import { createRenderer } from './render.js';
import { stageScene } from './scenes.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const rng = mulberry32(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const input = createInput(canvas);
const match = createMatch(audio, rng);
const renderer = createRenderer(canvas);
// A handle for live play-tests: the page's own match object, read only.
window.__match = match;

function announce() {
  const state = match.phase === 'title'
    ? 'Coal City Derby. Press Enter to kick off.'
    : `${match.score[0]} - ${match.score[1]}, ${match.clockText()} left.`;
  status.textContent = state;
}

if (scene) {
  // Screenshot mode: pose the moment, paint it, and signal readiness.
  if (stageScene(match, scene)) {
    renderer.render(match);
    renderer.render(match);
    announce();
    window.__shotReady = true;
  }
} else {
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    acc += elapsed;
    while (acc >= STEP) {
      match.update(STEP, input);
      input.endFrame();
      acc -= STEP;
    }
    renderer.render(match);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
