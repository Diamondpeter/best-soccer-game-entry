// Coal City Derby — everything the eye sees: the players in their
// kits, the ball with its shadow (it lifts and grows on a shot), the
// scoreboard and clock, the banners, and the title and full-time
// screens. Nothing here changes the match; it only paints it.
import { BALL, FONT, GOAL, PALETTE, PITCH, PITCH_CX, PITCH_CY, PLAYER, TEAMS, VIEW, clamp } from './config.js';
import { drawGoal, drawPitch } from './pitch.js';
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_PAUSED, PHASE_TITLE } from './match.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  const shirt = p.role === 'gk' ? team.keeper : team.shirt;
  const bob = Math.hypot(p.vx, p.vy) > 40 ? Math.sin(time * 14 + p.slot * 2) * 1.5 : 0;

  // Ground shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Controlled-player ring.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, PLAYER.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER.radius - 14 + bob);
    ctx.lineTo(p.x - 5, p.y - PLAYER.radius - 22 + bob);
    ctx.lineTo(p.x + 5, p.y - PLAYER.radius - 22 + bob);
    ctx.closePath();
    ctx.fill();
  }

  // Body: shirt circle, shorts, head, number.
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(p.x, p.y + 7 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4d7b0';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 3 + bob, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.role === 'gk' ? '#222222' : '#ffffff';
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 1 + bob);

  // Direction tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(p.facing) * (PLAYER.radius + 1), p.y + Math.sin(p.facing) * (PLAYER.radius + 1));
  ctx.lineTo(p.x + Math.cos(p.facing) * (PLAYER.radius + 7), p.y + Math.sin(p.facing) * (PLAYER.radius + 7));
  ctx.stroke();
}

function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball lifts and grows with its height.
  const scale = 1 + ball.z / 260;
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 6, 9 * (1 - ball.z / 500), 3.5 * (1 - ball.z / 500), 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - ball.z;
  const r = BALL.radius * scale;
  ctx.fillStyle = '#f8f8f8';
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, by, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, by, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - r * 0.62, by - r * 0.45, r * 0.2, 0, Math.PI * 2);
  ctx.arc(ball.x + r * 0.62, by - r * 0.45, r * 0.2, 0, Math.PI * 2);
  ctx.arc(ball.x, by + r * 0.68, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, match) {
  const w = 420;
  const h = 52;
  const x = (VIEW.width - w) / 2;
  const y = 8;
  ctx.fillStyle = PALETTE.hud;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(TEAMS[0].short, x + 118, y + h / 2);
  ctx.textAlign = 'left';
  ctx.fillText(TEAMS[1].short, x + w - 118, y + h / 2);
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`${match.score[0]} - ${match.score[1]}`, x + w / 2, y + h / 2 - 1);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(match.clockText(), x + w / 2, y + h - 12);
  // Kit swatches beside each short name.
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.beginPath();
  ctx.arc(x + 132, y + h / 2, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.beginPath();
  ctx.arc(x + w - 132, y + h / 2, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawStamina(ctx, match) {
  const p = match.controlled;
  if (!p || match.phase === PHASE_TITLE) return;
  const x = 24;
  const y = VIEW.height - 64;
  ctx.fillStyle = 'rgba(16,19,26,0.85)';
  roundRect(ctx, x, y, 210, 44, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${p.num} · stamina`, x + 12, y + 12);
  ctx.fillStyle = '#2b2f38';
  roundRect(ctx, x + 12, y + 26, 186, 8, 4);
  ctx.fill();
  const frac = clamp(p.stamina / 100, 0, 1);
  ctx.fillStyle = frac > 0.35 ? '#37c978' : '#e5534b';
  roundRect(ctx, x + 12, y + 26, 186 * frac, 8, 4);
  ctx.fill();
}

function drawHints(ctx, match) {
  if (match.phase === PHASE_TITLE) return;
  ctx.fillStyle = 'rgba(16,19,26,0.8)';
  roundRect(ctx, VIEW.width - 364, VIEW.height - 40, 340, 28, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('WASD move · Shift sprint · X pass · Space shoot · P pause', VIEW.width - 194, VIEW.height - 25);
}

function drawBanner(ctx, match) {
  const b = match.banner;
  if (!b) return;
  const big = b.text === 'GOAL!' || b.text === 'FULL TIME';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (big) {
    ctx.fillStyle = 'rgba(16,19,26,0.72)';
    ctx.fillRect(0, 250, VIEW.width, 120);
    ctx.fillStyle = PALETTE.banner;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(b.text, VIEW.width / 2, 296);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(b.sub, VIEW.width / 2, 342);
  } else {
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 8;
    ctx.fillText(b.text, VIEW.width / 2, 300);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText(b.sub, VIEW.width / 2, 332);
  }
}

function drawConfetti(ctx, match) {
  for (const c of match.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    ctx.fillStyle = c.colour;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(10,12,18,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.banner;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('MAKE.FUN PRESENTS', VIEW.width / 2, 170);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('COAL CITY DERBY', VIEW.width / 2, 250);
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = TEAMS[0].shirt;
  ctx.fillText('Emene Rovers', VIEW.width / 2 - 210, 320);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('vs', VIEW.width / 2, 320);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.fillText('Coal City Athletic', VIEW.width / 2 + 230, 320);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('A 3-minute derby. Pass, press, shoot — first to the final whistle wins.', VIEW.width / 2, 380);
  ctx.fillText('WASD / arrows to move · Shift to sprint · X or click to pass · Space to shoot', VIEW.width / 2, 414);
  const pulse = 0.65 + Math.sin(match.time * 4) * 0.35;
  ctx.fillStyle = `rgba(244,246,242,${pulse})`;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press Enter or click to kick off', VIEW.width / 2, 480);
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(10,12,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('FULL TIME', VIEW.width / 2, 250);
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(`${TEAMS[0].name}  ${match.score[0]} – ${match.score[1]}  ${TEAMS[1].name}`, VIEW.width / 2, 330);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`Shots ${match.stats.shots[0]} – ${match.stats.shots[1]}   ·   Passes ${match.stats.passes[0]} – ${match.stats.passes[1]}`, VIEW.width / 2, 392);
  const pulse = 0.65 + Math.sin(match.time * 4) * 0.35;
  ctx.fillStyle = `rgba(244,246,242,${pulse})`;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('Press R for a rematch', VIEW.width / 2, 450);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,12,18,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 48px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2 - 10);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 34);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  resize();
  window.addEventListener('resize', resize);

  return {
    render(match) {
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      drawPitch(ctx, match.time, match.crowdExcite);
      drawGoal(ctx, PITCH.x, false);
      drawGoal(ctx, PITCH.x + PITCH.width, true);
      const ordered = [...match.players].sort((a, b) => a.y - b.y);
      for (const p of ordered) drawPlayer(ctx, p, p === match.controlled && match.phase !== PHASE_TITLE, match.time);
      drawBall(ctx, match.ball);
      drawConfetti(ctx, match);
      drawScoreboard(ctx, match);
      drawStamina(ctx, match);
      drawHints(ctx, match);
      if (match.message) {
        ctx.fillStyle = PALETTE.text;
        ctx.font = `15px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(match.message, VIEW.width / 2, VIEW.height - 52);
      }
      if (match.phase === PHASE_TITLE) drawTitle(ctx, match);
      else if (match.phase === PHASE_FULLTIME) drawFullTime(ctx, match);
      else if (match.phase === PHASE_PAUSED) drawPaused(ctx, match);
      else drawBanner(ctx, match);
    },
  };
}
