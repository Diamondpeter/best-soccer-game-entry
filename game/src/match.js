// Coal City Derby — the match itself: the clock, the score, kickoffs,
// who the human controls, tackles, passes and shots, and the moments
// between: kickoff, goal celebration and full time.
import {
  AI, BALL, FORMATION, GOAL, MATCH_SECONDS, PITCH, PITCH_CX, PITCH_CY,
  PLAYER, TEAMS, clamp, dist, formatClock,
} from './config.js';
import { createBall, kickBall, separatePlayers, steerPlayer, updateBall } from './physics.js';
import { carrierDecision, choosePassTarget, passBall, pickRoles, shootBall, updateAiPlayer } from './ai.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PASS, ACTION_PAUSE, ACTION_RESTART, ACTION_SHOOT } from './input.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';
export const PHASE_PAUSED = 'paused';

const GOAL_BANNER_SECONDS = 2.6;
const KICKOFF_FREEZE = 0.9;

function makePlayer(team, slot) {
  const spot = FORMATION[slot];
  return {
    team,
    teamAttack: TEAMS[team].attack,
    slot,
    role: spot.role,
    num: [1, 4, 5, 9, 11][slot],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    facing: TEAMS[team].attack === 1 ? 0 : Math.PI,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    tackleAt: -10,
    moveTarget: null,
  };
}

export function createMatch(audio, rng) {
  const match = {
    audio,
    rng,
    phase: PHASE_TITLE,
    phaseAt: 0,
    clock: MATCH_SECONDS,
    score: [0, 0],
    ball: createBall(),
    players: [],
    controlled: null, // the home outfielder the human drives
    presser: null,
    chaser: [null, null],
    aiClock: 0,
    confetti: [],
    crowdExcite: 0.2,
    banner: null, // {text, sub, until}
    message: null,
    pausedFrom: null,
    goalScorer: null,
    kickoffTeam: 0,
    stats: { shots: [0, 0], passes: [0, 0] },
    time: 0,
  };

  for (let team = 0; team < 2; team++) {
    for (let slot = 0; slot < 5; slot++) match.players.push(makePlayer(team, slot));
  }

  function placeForKickoff(kickoffTeam) {
    for (const p of match.players) {
      const spot = FORMATION[p.slot];
      const homeSide = p.teamAttack === 1;
      p.x = homeSide ? PITCH.x + spot.x * PITCH.width : PITCH.x + (1 - spot.x) * PITCH.width;
      p.y = PITCH.y + spot.y * PITCH.height;
      p.vx = 0;
      p.vy = 0;
      p.facing = p.teamAttack === 1 ? 0 : Math.PI;
      p.stamina = PLAYER.staminaMax;
      p.moveTarget = null;
    }
    // The kickoff team's forwards take the centre spots.
    const taker = match.players.find((p) => p.team === kickoffTeam && p.slot === 3);
    const partner = match.players.find((p) => p.team === kickoffTeam && p.slot === 4);
    taker.x = PITCH_CX - 28;
    taker.y = PITCH_CY - 18;
    partner.x = PITCH_CX - 70;
    partner.y = PITCH_CY + 44;
    match.ball = createBall();
    match.ball.owner = taker;
    match.ball.lastTouch = kickoffTeam;
    match.kickoffTeam = kickoffTeam;
    // The human always drives the Rovers, whoever takes the kickoff.
    match.controlled = match.players.find((p) => p.team === 0 && p.slot === 3);
    match.confetti = [];
    match.crowdExcite = 0.2;
    pickRoles(match);
  }

  function showBanner(text, sub, seconds) {
    match.banner = { text, sub, until: match.time + seconds };
  }

  function spawnConfetti(x, y) {
    const colours = ['#f2c94c', '#1f9d4d', '#f4f6f2', '#f2a007', '#4fc3f7'];
    for (let i = 0; i < 160; i++) {
      match.confetti.push({
        x,
        y,
        vx: (match.rng() - 0.5) * 420,
        vy: -match.rng() * 380 - 60,
        size: 4 + match.rng() * 6,
        colour: colours[Math.floor(match.rng() * colours.length)],
        spin: (match.rng() - 0.5) * 12,
        angle: match.rng() * Math.PI * 2,
        life: 1.6 + match.rng() * 1.2,
      });
    }
  }

  function onGoal(scoringTeam) {
    match.score[scoringTeam]++;
    match.phase = PHASE_GOAL;
    match.phaseAt = match.time;
    match.goalScorer = scoringTeam;
    match.crowdExcite = 1;
    match.audio.cheer();
    match.audio.whistle(1);
    const scorer = TEAMS[scoringTeam].name;
    showBanner('GOAL!', `${scorer} score — ${match.score[0]} : ${match.score[1]}`, GOAL_BANNER_SECONDS);
    const goalX = scoringTeam === 0 ? PITCH.x + PITCH.width : PITCH.x;
    spawnConfetti(goalX, PITCH_CY);
    match.ball.owner = null;
    match.ball.vx = 0;
    match.ball.vy = 0;
    match.ball.vz = 0;
  }

  function startMatch() {
    match.score = [0, 0];
    match.clock = MATCH_SECONDS;
    match.stats = { shots: [0, 0], passes: [0, 0] };
    match.phase = PHASE_PLAY;
    match.phaseAt = match.time;
    placeForKickoff(0);
    showBanner('KICK OFF', 'Emene Rovers get us underway', 1.4);
    match.audio.whistle(1);
    match.audio.startCrowdBed();
  }

  function endMatch() {
    match.phase = PHASE_FULLTIME;
    match.phaseAt = match.time;
    match.ball.owner = null;
    match.audio.whistle(3);
    match.audio.setCrowd(0.4);
    const [h, a] = match.score;
    const result = h > a ? 'Emene Rovers take the derby!' : a > h ? 'Coal City Athletic take the derby!' : 'Honours even in the derby.';
    showBanner('FULL TIME', result, 9999);
  }

  /** The human's pass: toward the mouse, or to the best teammate ahead. */
  function humanPass() {
    const p = match.controlled;
    if (!p || match.ball.owner !== p) return;
    const mates = match.players.filter((q) => q.team === 0 && q.role !== 'gk');
    let dirX = 1;
    let dirY = 0;
    if (match.mouseInside) {
      const dx = match.mouseX - p.x;
      const dy = match.mouseY - p.y;
      const d = Math.hypot(dx, dy) || 1;
      dirX = dx / d;
      dirY = dy / d;
    }
    const target = choosePassTarget(p, mates, dirX, dirY);
    if (target) {
      passBall(match, p, target);
      match.stats.passes[0]++;
      match.controlled = target;
      pickRoles(match);
    }
  }

  function humanShoot() {
    const p = match.controlled;
    if (!p || match.ball.owner !== p) return;
    shootBall(match, p);
    match.stats.shots[0]++;
  }

  /** Pick the home outfielder nearest the ball as the controlled player. */
  function autoSwitch() {
    if (match.ball.owner && match.ball.owner.team === 0 && match.ball.owner.role !== 'gk') {
      match.controlled = match.ball.owner;
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const p of match.players) {
      if (p.team !== 0 || p.role === 'gk') continue;
      const d = dist(p.x, p.y, match.ball.x, match.ball.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) match.controlled = best;
  }

  /** Steal attempts: a defender close to the carrier can win it. */
  function tryTackles(dt) {
    const carrier = match.ball.owner;
    if (!carrier) return;
    for (const p of match.players) {
      if (p.team === carrier.team) continue;
      if (match.time - p.tackleAt < PLAYER.tackleCooldown) continue;
      const d = dist(p.x, p.y, carrier.x, carrier.y);
      if (d < PLAYER.tackleRadius) {
        p.tackleAt = match.time;
        const chance = p.role === 'gk' ? 0.55 : 0.3;
        if (match.rng() < chance * dt * 4) {
          match.ball.owner = p;
          match.ball.lastTouch = p.team;
          match.audio.kick(0.3);
          pickRoles(match);
          if (p.team === 0) match.controlled = p;
        }
      }
    }
  }

  /** A loose ball is collected by the first player close enough and low enough. */
  function collectLooseBall() {
    const ball = match.ball;
    if (ball.owner || ball.z > 14) return;
    let best = null;
    let bestD = Infinity;
    for (const p of match.players) {
      const d = dist(p.x, p.y, ball.x, ball.y);
      if (d < PLAYER.controlRadius && d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      ball.owner = best;
      ball.lastTouch = best.team;
      ball.vx = 0;
      ball.vy = 0;
      pickRoles(match);
      if (best.team === 0 && best.role !== 'gk') match.controlled = best;
    }
  }

  function updateControlled(dt, input) {
    const p = match.controlled;
    if (!p) return;
    const axis = input.moveAxis();
    const click = input.takeClick();
    if (click) {
      match.mouseX = click.x;
      match.mouseY = click.y;
      match.mouseInside = true;
      if (match.ball.owner === p) {
        if (click.button === 2) humanShoot();
        else humanPass();
      } else {
        p.moveTarget = { x: click.x, y: click.y };
      }
    }
    const wantSprint = input.sprinting() && p.stamina > PLAYER.staminaMinSprint;
    const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    p.sprinting = wantSprint && (axis.x !== 0 || axis.y !== 0 || p.moveTarget !== null);
    if (axis.x !== 0 || axis.y !== 0) {
      p.moveTarget = null;
      p.vx += (axis.x * speed - p.vx) * Math.min(1, 12 * dt);
      p.vy += (axis.y * speed - p.vy) * Math.min(1, 12 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(axis.y, axis.x);
    } else if (p.moveTarget) {
      steerPlayer(p, p.moveTarget.x, p.moveTarget.y, speed, dt);
      if (dist(p.x, p.y, p.moveTarget.x, p.moveTarget.y) < 10) p.moveTarget = null;
    } else {
      p.vx *= Math.exp(-8 * dt);
      p.vy *= Math.exp(-8 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    p.x = clamp(p.x, PITCH.x + 13, PITCH.x + PITCH.width - 13);
    p.y = clamp(p.y, PITCH.y + 13, PITCH.y + PITCH.height - 13);
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
    else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRecover * dt);
    if (p.stamina <= 0) p.sprinting = false;

    if (input.actionPressed(ACTION_PASS)) humanPass();
    if (input.actionPressed(ACTION_SHOOT)) humanShoot();

    // Dribble: the ball rides just ahead of its carrier.
    if (match.ball.owner === p) {
      const b = match.ball;
      b.x = p.x + Math.cos(p.facing) * BALL.dribbleOffset;
      b.y = p.y + Math.sin(p.facing) * BALL.dribbleOffset;
      b.z = 0;
    }
  }

  function updatePlay(dt, input) {
    match.clock -= dt;
    if (match.clock <= 0) {
      match.clock = 0;
      endMatch();
      return;
    }
    updateControlled(dt, input);
    for (const p of match.players) {
      if (p === match.controlled) continue;
      updateAiPlayer(match, p, dt);
      if (p.role !== 'gk' && match.ball.owner === p) {
        carrierDecision(match, p, dt);
      }
      if (p.role === 'gk' && match.ball.owner === p) {
        // A keeper with the ball clears it upfield after a beat.
        match.aiClock -= dt;
        if (match.aiClock <= 0) {
          const mates = match.players.filter((q) => q.team === p.team);
          const target = choosePassTarget(p, mates, p.teamAttack, 0);
          if (target) passBall(match, p, target);
          match.aiClock = 1;
        }
      }
      if (match.ball.owner === p && p !== match.controlled) {
        const b = match.ball;
        b.x = p.x + Math.cos(p.facing) * BALL.dribbleOffset;
        b.y = p.y + Math.sin(p.facing) * BALL.dribbleOffset;
        b.z = 0;
      }
    }
    separatePlayers(match.players);
    collectLooseBall();
    tryTackles(dt);
    const goal = updateBall(match.ball, dt);
    if (goal === 'home' || goal === 'away') {
      onGoal(goal === 'home' ? 0 : 1);
      return;
    }
    if (goal === 'post') match.audio.kick(0.6);
    // Control follows the ball every tick: the carrier when the Rovers
    // have it, the nearest Rover outfielder when they do not.
    autoSwitch();
    match.crowdExcite = Math.max(0.2, match.crowdExcite - dt * 0.1);
    match.audio.setCrowd(match.crowdExcite);
  }

  function updateConfetti(dt) {
    for (const c of match.confetti) {
      c.vy += 300 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.angle += c.spin * dt;
      c.life -= dt;
    }
    match.confetti = match.confetti.filter((c) => c.life > 0 && c.y < 760);
  }

  function update(dt, input) {
    match.time += dt;
    if (match.banner && match.time > match.banner.until) match.banner = null;
    updateConfetti(dt);

    if (input.actionPressed(ACTION_MUTE)) {
      const muted = match.audio.toggleMute();
      match.message = muted ? 'Sound off (M to turn back on)' : 'Sound on';
      match.messageUntil = match.time + 1.6;
    }
    if (match.message && match.time > (match.messageUntil ?? 0)) match.message = null;

    if (match.phase === PHASE_TITLE) {
      if (input.actionPressed(ACTION_CONFIRM) || input.takeClick()) {
        match.audio.unlock();
        match.audio.click();
        startMatch();
      }
      return;
    }
    if (match.phase === PHASE_FULLTIME) {
      if (input.actionPressed(ACTION_RESTART) || input.actionPressed(ACTION_CONFIRM)) {
        match.audio.click();
        startMatch();
      }
      return;
    }
    if (match.phase === PHASE_PAUSED) {
      if (input.actionPressed(ACTION_PAUSE) || input.actionPressed(ACTION_CONFIRM)) {
        match.phase = match.pausedFrom;
        match.pausedFrom = null;
        match.audio.click();
      }
      return;
    }
    if (match.phase === PHASE_GOAL) {
      if (match.time - match.phaseAt >= GOAL_BANNER_SECONDS) {
        placeForKickoff(1 - match.goalScorer);
        match.phase = PHASE_PLAY;
        match.phaseAt = match.time;
        showBanner('KICK OFF', `${TEAMS[1 - match.goalScorer].name} restart the match`, 1.2);
        match.audio.whistle(1);
      }
      return;
    }
    // PHASE_PLAY
    if (input.actionPressed(ACTION_PAUSE)) {
      match.pausedFrom = PHASE_PLAY;
      match.phase = PHASE_PAUSED;
      match.audio.click();
      return;
    }
    if (match.time - match.phaseAt < KICKOFF_FREEZE && match.ball.owner) {
      // A breath after kickoff before anyone moves.
      return;
    }
    updatePlay(dt, input);
  }

  match.placeForKickoff = placeForKickoff;
  match.startMatch = startMatch;
  match.onGoal = onGoal;
  match.endMatch = endMatch;
  match.update = update;
  match.formatClock = () => formatClock(match.clock);
  match.clockText = () => formatClock(match.clock);

  placeForKickoff(0);
  return match;
}
