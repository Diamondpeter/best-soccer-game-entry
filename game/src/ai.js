// Coal City Derby — the brains off the ball: teammates who hold their
// shape and support the carrier, opponents who press and mark, and a
// keeper who reads the shot. The human's controlled player is never
// steered here; match.js owns that one.
import { AI, BALL, FORMATION, GOAL, PITCH, PITCH_CX, PITCH_CY, PLAYER, clamp, dist } from './config.js';
import { kickBall, steerPlayer } from './physics.js';

/** Where a player stands when the ball is elsewhere: formation anchor, pulled toward the ball. */
export function anchorOf(player, ball, teamAttack) {
  const spot = FORMATION[player.slot];
  const homeSide = teamAttack === 1;
  const ax = homeSide
    ? PITCH.x + spot.x * PITCH.width
    : PITCH.x + (1 - spot.x) * PITCH.width;
  const ay = PITCH.y + spot.y * PITCH.height;
  const pull = player.role === 'gk' ? 0.05 : AI.supportShift;
  return {
    x: ax + (ball.x - ax) * pull,
    y: ay + (ball.y - ay) * pull,
  };
}

/** The keeper's spot: on the line, tracking the ball, rushing a close ball. */
export function keeperSpot(player, ball, teamAttack) {
  const goalX = teamAttack === 1
    ? PITCH.x + AI.keeperLine
    : PITCH.x + PITCH.width - AI.keeperLine;
  const d = dist(ball.x, ball.y, goalX, PITCH_CY);
  if (d < AI.keeperRush && ball.owner !== player) {
    return { x: ball.x, y: ball.y, rush: true };
  }
  const t = clamp((ball.y - PITCH_CY) / (PITCH.height / 2), -1, 1);
  return { x: goalX, y: PITCH_CY + t * (GOAL.mouth / 2 - 8), rush: false };
}

/**
 * Pick the best pass target for `passer`: the teammate whose direction
 * from the passer best matches `dirX, dirY`, preferring open players.
 */
export function choosePassTarget(passer, teammates, dirX, dirY) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammates) {
    if (mate === passer || mate.role === 'gk') continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const d = Math.hypot(dx, dy) || 1;
    const alignment = (dx / d) * dirX + (dy / d) * dirY;
    const score = alignment * 2 - d / 600;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

/** A through pass leads the target upfield; a short pass goes to feet. */
export function passBall(match, passer, target) {
  const lead = 26;
  const tx = target.x + target.vx * 0.25 + (target.teamAttack === 1 ? lead : -lead) * 0.4;
  const ty = target.y + target.vy * 0.25;
  kickBall(match.ball, tx, ty, BALL.passSpeed, 40);
  match.ball.lastTouch = passer.team;
  match.audio.kick(0.45);
}

/** A shot at the goal the carrier attacks, aimed off-centre so keepers save some. */
export function shootBall(match, shooter) {
  const goalX = shooter.teamAttack === 1
    ? PITCH.x + PITCH.width + 10
    : PITCH.x - 10;
  const aim = (match.rng() - 0.5) * (GOAL.mouth * 0.62);
  kickBall(match.ball, goalX, PITCH_CY + aim, BALL.shootSpeed, BALL.shootLift);
  match.ball.lastTouch = shooter.team;
  match.audio.kick(1);
}

/** The opponent carrier's decision each tick: shoot in range, pass when pressed, else dribble. */
export function carrierDecision(match, carrier, dt) {
  const goalX = carrier.teamAttack === 1 ? PITCH.x + PITCH.width : PITCH.x;
  const goalD = dist(carrier.x, carrier.y, goalX, PITCH_CY);
  const pressed = match.players.some(
    (p) => p.team !== carrier.team && p.role !== 'gk' && dist(p.x, p.y, carrier.x, carrier.y) < 70,
  );
  match.aiClock -= dt;
  if (match.aiClock > 0) return;
  if (goalD < AI.shootRange && match.rng() < AI.shootChance) {
    shootBall(match, carrier);
    match.aiClock = 0.8;
    return;
  }
  if (pressed && match.rng() < AI.passChance) {
    const mates = match.players.filter((p) => p.team === carrier.team);
    const dirX = carrier.teamAttack;
    const target = choosePassTarget(carrier, mates, dirX, (PITCH_CY - carrier.y) / 400);
    if (target) {
      passBall(match, carrier, target);
      match.aiClock = 0.8;
      return;
    }
  }
  match.aiClock = 0.25;
}

/** Steer one AI player for a tick. Returns nothing; mutates the player. */
export function updateAiPlayer(match, p, dt) {
  const ball = match.ball;
  const ownGoalX = p.teamAttack === 1 ? PITCH.x : PITCH.x + PITCH.width;
  const carrier = ball.owner;

  if (p.role === 'gk') {
    const spot = keeperSpot(p, ball, p.teamAttack);
    const speed = spot.rush ? PLAYER.sprintSpeed : PLAYER.walkSpeed * 0.9;
    steerPlayer(p, spot.x, spot.y, speed, dt);
    return;
  }

  // The carrier's own team: support the play, spread out.
  if (carrier && carrier.team === p.team) {
    const anchor = anchorOf(p, ball, p.teamAttack);
    const spreadX = p.teamAttack === 1 ? 60 : -60;
    steerPlayer(p, anchor.x + spreadX * (p.slot % 2 === 0 ? 1 : -0.5), anchor.y, PLAYER.walkSpeed * 0.95, dt);
    return;
  }

  // The other team: nearest outfielder presses the carrier, the rest mark up.
  const isPresser = match.presser === p;
  if (carrier) {
    if (isPresser) {
      steerPlayer(p, carrier.x, carrier.y, PLAYER.sprintSpeed * 0.92, dt);
      return;
    }
    const anchor = anchorOf(p, ball, p.teamAttack);
    steerPlayer(p, anchor.x, anchor.y, PLAYER.walkSpeed, dt);
    return;
  }

  // Loose ball: the nearest outfielder on each side chases it.
  if (match.chaser[p.team] === p) {
    steerPlayer(p, ball.x, ball.y, PLAYER.sprintSpeed * 0.95, dt);
    return;
  }
  const anchor = anchorOf(p, ball, p.teamAttack);
  steerPlayer(p, anchor.x, anchor.y, PLAYER.walkSpeed, dt);
}

/** Recompute who presses and who chases, from the live ball. */
export function pickRoles(match) {
  const ball = match.ball;
  const out = (team) => match.players.filter((p) => p.team === team && p.role !== 'gk');
  if (ball.owner) {
    const pressers = out(ball.owner.team === 0 ? 1 : 0);
    let best = null;
    let bestD = Infinity;
    for (const p of pressers) {
      const d = dist(p.x, p.y, ball.owner.x, ball.owner.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    match.presser = best;
    match.chaser = [null, null];
  } else {
    match.presser = null;
    match.chaser = [0, 1].map((team) => {
      let best = null;
      let bestD = Infinity;
      for (const p of out(team)) {
        const d = dist(p.x, p.y, ball.x, ball.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    });
  }
}
