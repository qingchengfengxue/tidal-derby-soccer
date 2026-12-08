import { COLOURS, PITCH, RULES, TEAMS, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const fontCache = new Map();

export function text(context, value, x, y, size, colour = '#ffffff', align = 'left', weight = 700) {
  const key = `${weight}|${size}`;
  let font = fontCache.get(key);
  if (!font) {
    font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
    fontCache.set(key, font);
  }
  context.font = font;
  context.fillStyle = colour;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillText(String(value), x, y);
}

function drawLine(context, x1, y1, x2, y2) {
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

function drawCircle(context, x, y, radius, fill, stroke, lineWidth = 1) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) {
    context.fillStyle = fill;
    context.fill();
  }
  if (stroke) {
    context.strokeStyle = stroke;
    context.lineWidth = lineWidth;
    context.stroke();
  }
}

function drawEllipse(context, x, y, radiusX, radiusY, colour) {
  context.beginPath();
  context.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
  context.fillStyle = colour;
  context.fill();
}

function roundedPanel(context, x, y, width, height, radius, colour) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
  context.fillStyle = colour;
  context.fill();
}

function formatMatchClock(world) {
  const totalSeconds = RULES.halfSeconds * 2;
  const elapsed = (world.half - 1) * RULES.halfSeconds + world.clock;
  const shown = Math.floor((elapsed / totalSeconds) * RULES.matchMinutes * 2 * 60);
  const minutes = String(Math.floor(shown / 60)).padStart(2, '0');
  const seconds = String(shown % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function createRenderer(canvas, crowd) {
  const context = canvas.getContext('2d');

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.max(1, Math.round(VIEW.width * scale * ratio));
    canvas.height = Math.max(1, Math.round(VIEW.height * scale * ratio));
    canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
    context.setTransform(scale * ratio, 0, 0, scale * ratio, 0, 0);
  }

  window.addEventListener('resize', resize);
  resize();

  function drawGrass() {
    context.fillStyle = COLOURS.grassLight;
    context.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

    context.save();
    context.beginPath();
    context.rect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    context.clip();
    const stripes = 14;
    for (let i = 0; i < stripes; i += 1) {
      if (i % 2 === 1) {
        context.fillStyle = COLOURS.grassDark;
        context.fillRect(
          PITCH.left + (i * PITCH.width) / stripes,
          PITCH.top,
          PITCH.width / stripes,
          PITCH.height,
        );
      }
    }
    context.restore();
  }

  function drawMarkings() {
    context.strokeStyle = COLOURS.line;
    context.lineWidth = 2.4;

    context.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    drawLine(context, PITCH.centreX, PITCH.top, PITCH.centreX, PITCH.bottom);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 92, null, COLOURS.line, 2.4);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 4, COLOURS.line);

    const boxHalfHeight = 176;
    const sixHalfHeight = 104;
    context.strokeRect(
      PITCH.left, PITCH.centreY - boxHalfHeight,
      PITCH.penaltyDepth, boxHalfHeight * 2,
    );
    context.strokeRect(
      PITCH.right - PITCH.penaltyDepth, PITCH.centreY - boxHalfHeight,
      PITCH.penaltyDepth, boxHalfHeight * 2,
    );
    context.strokeRect(
      PITCH.left, PITCH.centreY - sixHalfHeight,
      PITCH.sixYardDepth, sixHalfHeight * 2,
    );
    context.strokeRect(
      PITCH.right - PITCH.sixYardDepth, PITCH.centreY - sixHalfHeight,
      PITCH.sixYardDepth, sixHalfHeight * 2,
    );

    const leftSpot = PITCH.left + PITCH.penaltySpot;
    const rightSpot = PITCH.right - PITCH.penaltySpot;
    drawCircle(context, leftSpot, PITCH.centreY, 3.5, COLOURS.line);
    drawCircle(context, rightSpot, PITCH.centreY, 3.5, COLOURS.line);

    context.beginPath();
    context.arc(leftSpot, PITCH.centreY, 78, -0.95, 0.95);
    context.stroke();
    context.beginPath();
    context.arc(rightSpot, PITCH.centreY, 78, Math.PI - 0.95, Math.PI + 0.95);
    context.stroke();

    const arc = PITCH.cornerArc;
    context.beginPath();
    context.arc(PITCH.left, PITCH.top, arc, 0, Math.PI / 2);
    context.stroke();
    context.beginPath();
    context.arc(PITCH.right, PITCH.top, arc, Math.PI / 2, Math.PI);
    context.stroke();
    context.beginPath();
    context.arc(PITCH.left, PITCH.bottom, arc, -Math.PI / 2, 0);
    context.stroke();
    context.beginPath();
    context.arc(PITCH.right, PITCH.bottom, arc, Math.PI, Math.PI * 1.5);
    context.stroke();
  }

  function drawGoal(side) {
    const goalX = side === 0 ? PITCH.left : PITCH.right;
    const outward = side === 0 ? -28 : 28;
    const backX = goalX + outward;
    const top = PITCH.goalTop;
    const bottom = PITCH.goalBottom;

    context.fillStyle = 'rgba(236,247,255,0.10)';
    context.fillRect(Math.min(goalX, backX), top, Math.abs(outward), bottom - top);

    context.strokeStyle = COLOURS.net;
    context.lineWidth = 1;
    for (let y = top + 10; y < bottom; y += 12) {
      drawLine(context, goalX, y, backX, y);
    }
    for (let x = goalX + Math.sign(outward) * 9; Math.abs(x - goalX) < Math.abs(outward); x += Math.sign(outward) * 9) {
      drawLine(context, x, top, x, bottom);
    }

    context.strokeStyle = '#ffffff';
    context.lineWidth = 4;
    drawLine(context, goalX, top, backX, top);
    drawLine(context, goalX, bottom, backX, bottom);
    drawLine(context, backX, top, backX, bottom);
    context.lineWidth = 3;
    drawLine(context, goalX, top, goalX, bottom);
  }

  function drawPlayer(player, world, time) {
    const club = TEAMS[player.team];
    const controlled = player.index === world.humanIndex;
    const stride = Math.sin(time * 9 + player.index * 1.7);

    drawEllipse(context, player.x + 1, player.y + 12, 13, 5, COLOURS.shadow);

    context.strokeStyle = '#152030';
    context.lineWidth = 4;
    context.lineCap = 'round';
    drawLine(context, player.x - 4, player.y + 5, player.x - 5 + stride * 3, player.y + 13);
    drawLine(context, player.x + 4, player.y + 5, player.x + 5 - stride * 3, player.y + 13);

    drawCircle(context, player.x, player.y, 12, club.kit, club.trim, 2);
    drawCircle(context, player.x, player.y - 9, 6.5, club.skin, 'rgba(0,0,0,0.18)', 1);
    text(context, player.number, player.x, player.y + 1, 10, '#ffffff', 'center', 800);

    if (controlled) {
      const bob = Math.sin(time * 5) * 2;
      context.fillStyle = COLOURS.gold;
      context.beginPath();
      context.moveTo(player.x, player.y - 36 + bob);
      context.lineTo(player.x - 8, player.y - 48 + bob);
      context.lineTo(player.x + 8, player.y - 48 + bob);
      context.closePath();
      context.fill();

      context.beginPath();
      context.arc(player.x, player.y, 19, 0, Math.PI * 2);
      context.strokeStyle = 'rgba(255,255,255,0.18)';
      context.lineWidth = 3;
      context.stroke();
      context.beginPath();
      context.arc(player.x, player.y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.stamina);
      context.strokeStyle = COLOURS.gold;
      context.stroke();
    }
  }

  function drawBall(world) {
    const ball = world.ball;
    const trail = world.ballTrail;

    for (let i = 0; i < trail.length; i += 1) {
      const part = trail[i];
      const strength = (i + 1) / trail.length;
      drawCircle(
        context,
        part.x,
        part.y - part.z * 0.16,
        2 + strength * 4,
        `rgba(255,255,255,${(strength * 0.24).toFixed(3)})`,
      );
    }

    const lift = ball.z * 0.2;
    drawEllipse(
      context,
      ball.x,
      ball.y + 5,
      7 - Math.min(ball.z / 30, 4),
      3,
      `rgba(0,0,0,${(0.26 * (1 - Math.min(ball.z / 120, 0.8))).toFixed(3)})`,
    );
    drawCircle(context, ball.x, ball.y - lift, 7.5 + ball.z * 0.012, COLOURS.ball, 'rgba(40,60,80,0.5)', 1);

    context.save();
    context.translate(ball.x, ball.y - lift);
    context.rotate(ball.spin);
    context.strokeStyle = 'rgba(40,58,78,0.75)';
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(-5, -3);
    context.quadraticCurveTo(0, 0, 5, 3);
    context.moveTo(5, -3);
    context.quadraticCurveTo(0, 0, -5, 3);
    context.stroke();
    context.restore();
  }

  function drawCrest(club, x, y) {
    drawCircle(context, x, y, 17, club.kit, club.trim, 2.5);
    text(context, club.short[0], x, y + 1, 16, '#ffffff', 'center', 900);
  }

  function drawScoreboard(world) {
    roundedPanel(context, 0, 0, VIEW.width, 72, 10, COLOURS.hud);
    context.fillStyle = 'rgba(255,255,255,0.08)';
    context.fillRect(0, 70, VIEW.width, 2);

    drawCrest(TEAMS[0], 250, 36);
    drawCrest(TEAMS[1], 1030, 36);
    text(context, TEAMS[0].name, 278, 36, 21, COLOURS.hudText, 'left', 800);
    text(context, TEAMS[1].name, 1002, 36, 21, COLOURS.hudText, 'right', 800);

    text(context, formatMatchClock(world), PITCH.centreX, 14, 13, 'rgba(234,244,255,0.72)', 'center', 600);
    text(
      context,
      world.half === 1 ? '1ST HALF' : '2ND HALF',
      PITCH.centreX - 74,
      14,
      10,
      'rgba(234,244,255,0.42)',
      'right',
      600,
    );
    text(
      context,
      `${world.score[0]}  -  ${world.score[1]}`,
      PITCH.centreX,
      38,
      34,
      COLOURS.gold,
      'center',
      900,
    );
    const cobaltShots = world.shots.filter((shot) => shot.team === 0).length;
    const emberShots = world.shots.filter((shot) => shot.team === 1).length;
    text(
      context,
      `SHOTS ${cobaltShots} - ${emberShots}`,
      PITCH.centreX,
      62,
      11,
      'rgba(234,244,255,0.62)',
      'center',
      600,
    );
  }

  function drawBanner(title, subtitle, colour = COLOURS.gold) {
    context.fillStyle = 'rgba(5,12,20,0.68)';
    context.fillRect(0, 258, VIEW.width, 216);
    context.fillStyle = colour;
    context.fillRect(0, 258, VIEW.width, 3);
    context.fillRect(0, 471, VIEW.width, 3);
    text(context, title, PITCH.centreX, 330, 66, colour, 'center', 900);
    if (subtitle) text(context, subtitle, PITCH.centreX, 405, 22, COLOURS.hudText, 'center', 600);
  }

  function draw(world, screen, time) {
    context.save();
    context.clearRect(0, 0, VIEW.width, VIEW.height);
    context.fillStyle = '#07101c';
    context.fillRect(0, 0, VIEW.width, VIEW.height);

    drawGrass();
    drawMarkings();
    drawGoal(0);
    drawGoal(1);

    const orderedPlayers = [...world.players].sort((a, b) => a.y - b.y);
    for (const player of orderedPlayers) drawPlayer(player, world, time);
    drawBall(world);
    crowd.draw(context, time, world.phase === 'goal' ? 1 : 0);
    drawScoreboard(world);

    if (screen === SCREEN_TITLE) {
      drawBanner('TIDAL DERBY', 'COBALT HARBOUR  vs  EMBER ATHLETIC  -  Press Enter or click to kick off');
    } else if (screen === SCREEN_PAUSED) {
      drawBanner('PAUSED', 'Press P to resume');
    } else if (world.phase === 'goal' && world.lastGoal) {
      drawBanner('GOAL!', `${TEAMS[world.lastGoal.team].name} find the net`, COLOURS.gold);
    } else if (world.phase === 'half') {
      drawBanner('HALF TIME', `${TEAMS[0].short} ${world.score[0]} - ${world.score[1]} ${TEAMS[1].short}`);
    } else if (world.phase === 'full') {
      drawBanner('FULL TIME', `${TEAMS[0].short} ${world.score[0]} - ${world.score[1]} ${TEAMS[1].short}`);
    }

    context.restore();
  }

  return { draw, resize, context, text };
}
