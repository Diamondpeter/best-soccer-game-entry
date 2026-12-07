// Coal City Derby — the ground itself: mown stripes, chalk lines,
// boxes, spots and arcs, two goals with nets, and the stands with a
// crowd that bounces when the match excites it.
import { GOAL, PALETTE, PITCH, PITCH_CX, PITCH_CY, mulberry32 } from './config.js';

const CROWD_SEED = 20261207;

/** The crowd dots, fixed once so the stands look the same every frame. */
function buildCrowd() {
  const rng = mulberry32(CROWD_SEED);
  const dots = [];
  const rows = 5;
  for (let side = 0; side < 4; side++) {
    for (let r = 0; r < rows; r++) {
      const step = side < 2 ? 14 : 12;
      const count = side < 2 ? 82 : 46;
      for (let i = 0; i < count; i++) {
        dots.push({
          side,
          row: r,
          along: (i + 0.5) / count,
          colour: PALETTE.crowdDot[Math.floor(rng() * PALETTE.crowdDot.length)],
          phase: rng() * Math.PI * 2,
          size: 3 + rng() * 2.5,
        });
      }
    }
  }
  return dots;
}

const CROWD = buildCrowd();

export function drawPitch(ctx, time, excite) {
  const { x, y, width: w, height: h } = PITCH;

  // The stands: a dark band around the pitch with a roof line.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.standRoof;
  ctx.fillRect(0, 0, 1280, 52);
  ctx.fillRect(0, 668, 1280, 52);
  ctx.fillRect(0, 0, 52, 720);
  ctx.fillRect(1228, 0, 52, 720);
  ctx.fillStyle = '#3a3f4d';
  ctx.fillRect(0, 52, 1280, 4);
  ctx.fillRect(0, 664, 1280, 4);
  ctx.fillRect(52, 0, 4, 720);
  ctx.fillRect(1224, 0, 4, 720);

  // The crowd, bouncing a little harder when the match excites it.
  for (const dot of CROWD) {
    const bounce = Math.abs(Math.sin(time * 3 + dot.phase)) * excite * 5;
    let dx;
    let dy;
    if (dot.side === 0) {
      dx = 62 + dot.along * (1280 - 124);
      dy = 66 + dot.row * 5 - bounce;
    } else if (dot.side === 1) {
      dx = 62 + dot.along * (1280 - 124);
      dy = 654 - dot.row * 5 - bounce;
    } else if (dot.side === 2) {
      dx = 66 + dot.row * 5 - bounce * 0.4;
      dy = 106 + dot.along * (720 - 212);
    } else {
      dx = 1214 - dot.row * 5 - bounce * 0.4;
      dy = 106 + dot.along * (720 - 212);
    }
    ctx.fillStyle = dot.colour;
    ctx.beginPath();
    ctx.arc(dx, dy, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mown stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }

  // Chalk.
  ctx.strokeStyle = PALETTE.line;
  ctx.fillStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, y);
  ctx.lineTo(PITCH_CX, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Boxes, six-yard boxes and arcs, both ends.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? x : x + w;
    const s = dir;
    ctx.strokeRect(Math.min(gx, gx + s * 150), PITCH_CY - 165, 150, 330);
    ctx.strokeRect(Math.min(gx, gx + s * 62), PITCH_CY - 92, 62, 184);
    ctx.beginPath();
    ctx.arc(gx + s * 150, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    // The D.
    ctx.beginPath();
    ctx.arc(gx + s * 150, PITCH_CY, 84, dir === 1 ? -Math.PI / 3.1 : Math.PI - Math.PI / 3.1, dir === 1 ? Math.PI / 3.1 : Math.PI + Math.PI / 3.1);
    ctx.stroke();
    // Corner arcs.
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(gx, cy, 14, dir === 1 ? (cy === y ? 0 : -Math.PI / 2) : (cy === y ? Math.PI / 2 : Math.PI), dir === 1 ? (cy === y ? Math.PI / 2 : 0) : (cy === y ? Math.PI : Math.PI * 1.5));
      ctx.stroke();
    }
  }
}

/** A goal frame with a net, at the pitch line `gx`, opening toward the pitch. */
export function drawGoal(ctx, gx, towardRight) {
  const top = PITCH_CY - GOAL.mouth / 2;
  const depth = GOAL.depth;
  const x0 = towardRight ? gx - depth : gx;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x0, top, depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (depth / 6) * i, top);
    ctx.lineTo(x0 + (depth / 6) * i, top + GOAL.mouth);
    ctx.stroke();
  }
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, top + (GOAL.mouth / 8) * i);
    ctx.lineTo(x0 + depth, top + (GOAL.mouth / 8) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx, top);
  ctx.lineTo(gx, top + GOAL.mouth);
  ctx.moveTo(gx, top);
  ctx.lineTo(towardRight ? gx - depth : gx + depth, top);
  ctx.moveTo(gx, top + GOAL.mouth);
  ctx.lineTo(towardRight ? gx - depth : gx + depth, top + GOAL.mouth);
  ctx.stroke();
}
