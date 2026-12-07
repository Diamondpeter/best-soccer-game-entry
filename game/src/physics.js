// Coal City Derby — the ball and the bodies: rolling, bouncing, shots
// that rise off the grass, and the goal line that decides a match.
import { BALL, GOAL, PITCH, PITCH_CX, PITCH_CY, clamp } from './config.js';

export function createBall() {
  return {
    x: PITCH_CX,
    y: PITCH_CY,
    z: 0, // height above the grass; a shot lifts it, gravity brings it down
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player dribbling it, or null when it is loose
    lastTouch: -1, // team index of the last player to touch it
  };
}

/** Boot the ball toward (tx, ty) at `speed`, with an optional lift. */
export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.owner = null;
  // A lifted ball leaves the grass at once: otherwise the kicker is
  // still inside collecting range on this same tick and wins it straight
  // back, and the pass or shot never happens.
  if (lift > 0) ball.z = Math.max(ball.z, 18);
}

/**
 * Roll the ball one step. Returns 'home' or 'away' when it crosses a
 * goal line inside the mouth, 'post' when it clips a post, else null.
 * The ball only bounces off the touchlines and the goal line outside
 * the mouth; inside the mouth it flies into the net.
 */
export function updateBall(ball, dt) {
  if (ball.owner) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    const s = BALL.maxSpeed / speed;
    ball.vx *= s;
    ball.vy *= s;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const drag = Math.exp(-(ball.z > 1 ? BALL.airFriction : BALL.friction) * dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const top = PITCH.y + BALL.radius;
  const bottom = PITCH.y + PITCH.height - BALL.radius;
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.55;
  } else if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.55;
  }

  const cy = PITCH_CY;
  const halfMouth = GOAL.mouth / 2;
  const inMouth = Math.abs(ball.y - cy) < halfMouth - 2;
  const left = PITCH.x + BALL.radius;
  const right = PITCH.x + PITCH.width - BALL.radius;
  if (ball.x < left) {
    if (inMouth) return 'away'; // away attacks the left-hand goal
    if (Math.abs(ball.y - (cy - halfMouth)) < BALL.radius + 3 || Math.abs(ball.y - (cy + halfMouth)) < BALL.radius + 3) {
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * 0.5;
      return 'post';
    }
    ball.x = left;
    ball.vx = Math.abs(ball.vx) * 0.55;
  } else if (ball.x > right) {
    if (inMouth) return 'home'; // home attacks the right-hand goal
    if (Math.abs(ball.y - (cy - halfMouth)) < BALL.radius + 3 || Math.abs(ball.y - (cy + halfMouth)) < BALL.radius + 3) {
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * 0.5;
      return 'post';
    }
    ball.x = right;
    ball.vx = -Math.abs(ball.vx) * 0.55;
  }
  return null;
}

/** Keep a player inside the pitch (keepers may step into their box only). */
export function clampToPitch(p, radius) {
  p.x = clamp(p.x, PITCH.x + radius, PITCH.x + PITCH.width - radius);
  p.y = clamp(p.y, PITCH.y + radius, PITCH.y + PITCH.height - radius);
}

/** Move a player toward (tx, ty) at up to `speed`, with acceleration. */
export function steerPlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= Math.exp(-8 * dt);
    p.vy *= Math.exp(-8 * dt);
  } else {
    const want = Math.min(speed, d * 6);
    p.vx += ((dx / d) * want - p.vx) * Math.min(1, 10 * dt);
    p.vy += ((dy / d) * want - p.vy) * Math.min(1, 10 * dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p, 13);
  if (Math.hypot(p.vx, p.vy) > 20) p.facing = Math.atan2(p.vy, p.vx);
}

/** Push two overlapping players apart so the pack never stacks. */
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 24;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}
