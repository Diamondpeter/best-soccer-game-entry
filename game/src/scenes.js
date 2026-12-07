// Coal City Derby — deterministic moments for the screenshots, built
// only from the game's own code: the same match, clock, players and
// ball, posed at kickoff, mid-attack, a goal celebration and full time.
// ?scene=kickoff|attack|goal|fulltime (with &seed=N) stages one.
import { GOAL, PITCH, PITCH_CX, PITCH_CY } from './config.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PLAY } from './match.js';

function movePlayer(match, team, slot, x, y, facing = 0) {
  const p = match.players.find((q) => q.team === team && q.slot === slot);
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.facing = facing;
  return p;
}

export function stageScene(match, scene) {
  match.phase = PHASE_PLAY;
  match.banner = null;
  match.confetti = [];

  if (scene === 'kickoff') {
    match.placeForKickoff(0);
    match.clock = 180;
    match.score = [0, 0];
    match.banner = { text: 'KICK OFF', sub: 'Emene Rovers get us underway', until: match.time + 99 };
    return true;
  }

  if (scene === 'attack') {
    match.placeForKickoff(0);
    match.clock = 84;
    match.score = [1, 0];
    // The shot is already away: the ball rises toward the Athletic goal
    // while the keeper dives and defenders close in.
    const shooter = movePlayer(match, 0, 3, PITCH.x + PITCH.width - 330, PITCH_CY - 10, 0);
    movePlayer(match, 0, 4, PITCH.x + PITCH.width - 380, PITCH_CY + 90, 0.4);
    movePlayer(match, 0, 1, PITCH.x + PITCH.width - 520, PITCH_CY - 120, 0);
    movePlayer(match, 0, 2, PITCH.x + PITCH.width - 500, PITCH_CY + 130, 0);
    movePlayer(match, 0, 0, PITCH.x + 60, PITCH_CY, 0);
    movePlayer(match, 1, 1, PITCH.x + PITCH.width - 240, PITCH_CY - 70, Math.PI);
    movePlayer(match, 1, 2, PITCH.x + PITCH.width - 200, PITCH_CY + 60, Math.PI);
    movePlayer(match, 1, 3, PITCH.x + PITCH.width - 300, PITCH_CY + 30, Math.PI);
    movePlayer(match, 1, 4, PITCH.x + PITCH.width - 420, PITCH_CY - 90, Math.PI);
    movePlayer(match, 1, 0, PITCH.x + PITCH.width - 34, PITCH_CY + 26, Math.PI);
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.width - 250;
    match.ball.y = PITCH_CY - 34;
    match.ball.z = 30;
    match.ball.vx = 520;
    match.ball.vy = -30;
    match.ball.vz = 120;
    match.controlled = shooter;
    match.crowdExcite = 0.55;
    return true;
  }

  if (scene === 'goal') {
    match.placeForKickoff(0);
    match.clock = 47;
    match.score = [2, 0];
    match.phase = PHASE_GOAL;
    match.phaseAt = match.time;
    match.goalScorer = 0;
    match.banner = { text: 'GOAL!', sub: 'Emene Rovers score — 2 : 0', until: match.time + 99 };
    match.ball.owner = null;
    match.ball.x = PITCH.x + PITCH.width - 14;
    match.ball.y = PITCH_CY + 12;
    match.ball.z = 0;
    match.ball.vx = 0;
    match.ball.vy = 0;
    movePlayer(match, 0, 3, PITCH.x + PITCH.width - 130, PITCH_CY - 60, 0);
    movePlayer(match, 0, 4, PITCH.x + PITCH.width - 180, PITCH_CY + 40, 0.6);
    movePlayer(match, 0, 1, PITCH.x + PITCH.width - 320, PITCH_CY - 90, 0);
    movePlayer(match, 0, 2, PITCH.x + PITCH.width - 300, PITCH_CY + 110, 0);
    movePlayer(match, 1, 0, PITCH.x + PITCH.width - 20, PITCH_CY + 40, Math.PI);
    movePlayer(match, 1, 1, PITCH.x + PITCH.width - 220, PITCH_CY - 40, Math.PI);
    match.crowdExcite = 1;
    for (let i = 0; i < 90; i++) {
      match.confetti.push({
        x: PITCH.x + PITCH.width - 40 - match.rng() * 260,
        y: 120 + match.rng() * 260,
        vx: (match.rng() - 0.5) * 60,
        vy: 20 + match.rng() * 60,
        size: 5 + match.rng() * 6,
        colour: ['#f2c94c', '#1f9d4d', '#f4f6f2', '#f2a007'][Math.floor(match.rng() * 4)],
        spin: (match.rng() - 0.5) * 6,
        angle: match.rng() * Math.PI * 2,
        life: 99,
      });
    }
    return true;
  }

  if (scene === 'fulltime') {
    match.placeForKickoff(0);
    match.clock = 0;
    match.score = [2, 1];
    match.stats = { shots: [9, 6], passes: [41, 35] };
    match.phase = PHASE_FULLTIME;
    match.phaseAt = match.time;
    match.banner = { text: 'FULL TIME', sub: 'Emene Rovers take the derby!', until: match.time + 99 };
    match.ball.owner = null;
    match.ball.x = PITCH_CX + 120;
    match.ball.y = PITCH_CY - 60;
    match.ball.z = 0;
    return true;
  }

  return false;
}
