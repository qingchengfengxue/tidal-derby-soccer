import { COLOURS, CUP, PITCH, RULES, TEAMS, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const fontCache = new Map();
const CONTROL_HINT =
  'MOVE arrows/A,S,D · J PASS · K SHOOT · Q SWITCH · T FORMATION · W WEATHER · R REPLAY · P PAUSE';

export function text(context, value, x, y, size, colour = '#ffffff', align = 'left', weight = 700) {
  const key = `${weight}|${size}`;
  let font = fontCache.get(key);
  if (!font) {
    font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", Arial, sans-serif`;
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

function shotCount(world, team) {
  return world.shots.filter((shot) => shot.team === team).length;
}

function xgValue(world, team) {
  if (world.xg && world.xg[team] !== undefined) return world.xg[team];
  return world.shots.reduce((sum, shot) => sum + (shot.team === team ? shot.xg || 0 : 0), 0);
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
    const stripes = 16;
    const stripeWidth = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      if (i % 2 === 1) {
        context.fillStyle = COLOURS.grassDark;
        context.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth, PITCH.height);
      }
      context.fillStyle = COLOURS.grassStripeEdge;
      context.fillRect(PITCH.left + i * stripeWidth, PITCH.top, 1, PITCH.height);
    }
    const gradient = context.createLinearGradient(0, PITCH.top, 0, PITCH.bottom);
    gradient.addColorStop(0, 'rgba(255,255,255,0.10)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0)');
    gradient.addColorStop(1, 'rgba(0,0,0,0.12)');
    context.fillStyle = gradient;
    context.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    context.restore();
  }

  function drawMarkings() {
    context.strokeStyle = COLOURS.line;
    context.lineWidth = 3.2;
    context.lineJoin = 'round';

    context.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    drawLine(context, PITCH.centreX, PITCH.top, PITCH.centreX, PITCH.bottom);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 102, null, COLOURS.line, 3.2);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 5, COLOURS.line);

    const boxHalfHeight = 184;
    const sixHalfHeight = 110;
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
    drawCircle(context, leftSpot, PITCH.centreY, 4, COLOURS.line);
    drawCircle(context, rightSpot, PITCH.centreY, 4, COLOURS.line);

    context.beginPath();
    context.arc(leftSpot, PITCH.centreY, 84, -0.95, 0.95);
    context.stroke();
    context.beginPath();
    context.arc(rightSpot, PITCH.centreY, 84, Math.PI - 0.95, Math.PI + 0.95);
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
    const outward = side === 0 ? -32 : 32;
    const backX = goalX + outward;
    const top = PITCH.goalTop;
    const bottom = PITCH.goalBottom;

    context.fillStyle = 'rgba(236,247,255,0.14)';
    context.fillRect(Math.min(goalX, backX), top, Math.abs(outward), bottom - top);

    context.strokeStyle = COLOURS.net;
    context.lineWidth = 1.2;
    for (let y = top + 8; y < bottom; y += 10) {
      drawLine(context, goalX, y, backX, y);
    }
    for (let x = goalX + Math.sign(outward) * 8; Math.abs(x - goalX) < Math.abs(outward); x += Math.sign(outward) * 8) {
      drawLine(context, x, top, x, bottom);
    }

    context.strokeStyle = '#ffffff';
    context.lineWidth = 5;
    drawLine(context, goalX, top, backX, top);
    drawLine(context, goalX, bottom, backX, bottom);
    drawLine(context, backX, top, backX, bottom);
    context.lineWidth = 4;
    drawLine(context, goalX, top, goalX, bottom);
  }

  function drawRain(time) {
    context.save();
    context.beginPath();
    context.rect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    context.clip();
    context.strokeStyle = 'rgba(198,229,255,0.35)';
    context.lineWidth = 1.2;
    for (let i = 0; i < 96; i += 1) {
      const x = PITCH.left + ((i * 137 + time * 240) % PITCH.width);
      const y = PITCH.top + ((i * 83 + time * 460) % PITCH.height);
      drawLine(context, x, y, x - 9, y + 24);
    }
    context.restore();
  }

  function drawPassLines(world) {
    context.save();
    context.lineWidth = 2.4;
    context.setLineDash([9, 7]);
    for (const pass of world.passes.slice(-4)) {
      const age = Math.abs(world.clock - pass.t);
      if (age > 1.6) continue;
      const from = world.players[pass.from];
      if (!from) continue;
      const tx = pass.tx ?? pass.x;
      const ty = pass.ty ?? pass.y;
      context.strokeStyle = pass.team === 0
        ? `rgba(105,230,255,${(0.75 - age * 0.35).toFixed(3)})`
        : `rgba(255,210,87,${(0.72 - age * 0.32).toFixed(3)})`;
      drawLine(context, from.x, from.y, tx, ty);
      context.setLineDash([]);
      drawCircle(context, tx, ty, 5, null, context.strokeStyle, 2);
      context.setLineDash([9, 7]);
    }
    context.restore();
  }

  function drawShotArcs(world) {
    context.save();
    for (const arc of world.shotArcs.slice(-3)) {
      const age = Math.abs(world.clock - arc.t);
      if (age > 2.6) continue;
      const alpha = Math.max(0.2, 1 - age / 3);
      const controlX = (arc.x + arc.tx) / 2;
      const controlY = Math.min(arc.y, arc.ty) - 126;
      context.beginPath();
      context.moveTo(arc.x, arc.y);
      context.quadraticCurveTo(controlX, controlY, arc.tx, arc.ty);
      context.strokeStyle = `rgba(255,210,87,${alpha.toFixed(3)})`;
      context.lineWidth = 4;
      context.stroke();
      context.strokeStyle = `rgba(255,255,255,${(alpha * 0.65).toFixed(3)})`;
      context.lineWidth = 1.2;
      context.stroke();

      const labelX = controlX + 14;
      const labelY = controlY + 20;
      roundedPanel(context, labelX - 38, labelY - 11, 76, 22, 6, 'rgba(5,12,20,0.78)');
      text(context, `xG ${arc.xg.toFixed(2)}`, labelX, labelY, 12, COLOURS.gold, 'center', 800);
    }
    context.restore();
  }

  function drawPlayer(player, humanIndex, time) {
    const club = TEAMS[player.team];
    const controlled = player.index === humanIndex;
    const stride = Math.sin(time * 9 + player.index * 1.7);
    const stamina = Math.max(0, Math.min(1, player.stamina ?? 1));

    drawEllipse(context, player.x + 2, player.y + 16, 17, 6, COLOURS.shadow);

    context.strokeStyle = '#152030';
    context.lineWidth = 5;
    context.lineCap = 'round';
    drawLine(context, player.x - 5, player.y + 7, player.x - 6 + stride * 3, player.y + 18);
    drawLine(context, player.x + 5, player.y + 7, player.x + 6 - stride * 3, player.y + 18);

    drawCircle(context, player.x, player.y, 15.2, club.kit, club.trim, 2.4);
    drawCircle(context, player.x, player.y - 10.5, 7.4, club.skin, 'rgba(0,0,0,0.20)', 1.1);
    text(context, player.number, player.x, player.y + 1, 12.5, '#ffffff', 'center', 900);

    // Low-opacity name tag: readable up close, subordinate to the kit at thumbnail size.
    roundedPanel(context, player.x - 26, player.y + 20, 52, 12, 4, 'rgba(5,12,20,0.52)');
    text(context, player.short || `#${player.number}`, player.x, player.y + 26, 8, 'rgba(234,244,255,0.72)', 'center', 800);

    // Per-player stamina strip under the boots, tinted by team but desaturated.
    const barWidth = 32;
    const barY = player.y + 35;
    roundedPanel(context, player.x - barWidth / 2, barY, barWidth, 4, 2, 'rgba(4,10,18,0.72)');
    context.fillStyle = player.team === 0 ? 'rgba(105,230,255,0.72)' : 'rgba(255,185,120,0.72)';
    roundedPanel(
      context,
      player.x - barWidth / 2 + 1,
      barY + 1,
      Math.max(1, (barWidth - 2) * stamina),
      2,
      1,
      context.fillStyle,
    );

    if (controlled) {
      const bob = Math.sin(time * 5) * 2;
      context.fillStyle = COLOURS.gold;
      context.beginPath();
      context.moveTo(player.x, player.y - 42 + bob);
      context.lineTo(player.x - 9, player.y - 56 + bob);
      context.lineTo(player.x + 9, player.y - 56 + bob);
      context.closePath();
      context.fill();

      context.beginPath();
      context.arc(player.x, player.y, 25, 0, Math.PI * 2);
      context.strokeStyle = 'rgba(255,210,87,0.26)';
      context.lineWidth = 4;
      context.stroke();
      context.beginPath();
      context.arc(player.x, player.y, 25, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * stamina);
      context.strokeStyle = COLOURS.gold;
      context.lineWidth = 3;
      context.stroke();
    }
  }

  function drawBall(actors) {
    const ball = actors.ball;
    const trail = actors.ballTrail || [];

    for (let i = 0; i < trail.length; i += 1) {
      const part = trail[i];
      const strength = (i + 1) / trail.length;
      drawCircle(
        context,
        part.x,
        part.y - part.z * 0.16,
        3 + strength * 5.5,
        `rgba(105,230,255,${(strength * 0.36).toFixed(3)})`,
      );
      drawCircle(
        context,
        part.x,
        part.y - part.z * 0.16,
        1.5 + strength * 2.5,
        `rgba(255,255,255,${(strength * 0.44).toFixed(3)})`,
      );
    }

    const lift = ball.z * 0.2;
    const ballRadius = 9.5 + ball.z * 0.014;
    drawEllipse(
      context,
      ball.x,
      ball.y + 6,
      Math.max(4, 9 - Math.min(ball.z / 30, 4)),
      3.4,
      `rgba(0,0,0,${(0.32 * (1 - Math.min(ball.z / 120, 0.8))).toFixed(3)})`,
    );
    drawCircle(context, ball.x, ball.y - lift, ballRadius, COLOURS.ball, 'rgba(40,60,80,0.72)', 1.5);

    context.save();
    context.translate(ball.x, ball.y - lift);
    context.rotate(ball.spin || 0);
    context.strokeStyle = 'rgba(40,58,78,0.85)';
    context.lineWidth = 1.8;
    context.beginPath();
    context.moveTo(-ballRadius * 0.62, -ballRadius * 0.42);
    context.quadraticCurveTo(0, 0, ballRadius * 0.62, ballRadius * 0.42);
    context.moveTo(ballRadius * 0.62, -ballRadius * 0.42);
    context.quadraticCurveTo(0, 0, -ballRadius * 0.62, ballRadius * 0.42);
    context.stroke();
    context.restore();
  }

  function drawCrest(club, x, y, radius = 17) {
    drawCircle(context, x, y, radius, club.kit, club.trim, 2.5);
    text(context, club.short[0], x, y + 1, radius, '#ffffff', 'center', 900);
  }

  function drawScoreboard(world) {
    roundedPanel(context, 0, 0, VIEW.width, 90, 10, COLOURS.hud);
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, 88, VIEW.width, 2);

    text(context, `${CUP.name} · ${CUP.stage}`, PITCH.centreX, 11, 12, COLOURS.muted, 'center', 700);

    drawCrest(TEAMS[0], 41, 35, 18);
    text(context, TEAMS[0].name, 70, 28, 21, COLOURS.hudText, 'left', 800);
    text(
      context,
      `SHOTS ${shotCount(world, 0)}   xG ${xgValue(world, 0).toFixed(2)}   POSS ${world.possession[0]}%`,
      70,
      58,
      13,
      COLOURS.muted,
      'left',
      700,
    );

    drawCrest(TEAMS[1], 1239, 35, 18);
    text(context, TEAMS[1].name, 1210, 28, 21, COLOURS.hudText, 'right', 800);
    text(
      context,
      `POSS ${world.possession[1]}%   xG ${xgValue(world, 1).toFixed(2)}   SHOTS ${shotCount(world, 1)}`,
      1210,
      58,
      13,
      COLOURS.muted,
      'right',
      700,
    );

    text(context, formatMatchClock(world), PITCH.centreX, 29, 24, COLOURS.cyan, 'center', 800);
    text(
      context,
      world.half === 1 ? '1ST HALF' : '2ND HALF',
      PITCH.centreX,
      48,
      10,
      COLOURS.muted,
      'center',
      700,
    );
    text(context, `${world.score[0]}  -  ${world.score[1]}`, PITCH.centreX, 71, 40, COLOURS.gold, 'center', 900);
  }

  function drawMinimap(world, actors) {
    const x = 1096;
    const y = 518;
    const width = 166;
    const height = 138;
    roundedPanel(context, x, y, width, height, 10, 'rgba(6,17,31,0.96)');
    text(context, 'TACTICAL MAP', x + width / 2, y + 13, 10, COLOURS.muted, 'center', 800);

    const mx = x + 11;
    const my = y + 24;
    const mw = width - 22;
    const mh = 87;
    context.strokeStyle = 'rgba(255,255,255,0.45)';
    context.lineWidth = 1;
    context.strokeRect(mx, my, mw, mh);
    drawLine(context, mx + mw / 2, my, mx + mw / 2, my + mh);
    drawCircle(context, mx + mw / 2, my + mh / 2, 18, null, 'rgba(255,255,255,0.35)', 1);

    const scaleX = mw / PITCH.width;
    const scaleY = mh / PITCH.height;
    for (const player of actors.players) {
      const px = mx + (player.x - PITCH.left) * scaleX;
      const py = my + (player.y - PITCH.top) * scaleY;
      drawCircle(context, px, py, player.index === world.humanIndex ? 3.4 : 2.4,
        player.team === 0 ? '#7fb4ff' : '#ff9b63', null);
    }
    drawCircle(
      context,
      mx + (actors.ball.x - PITCH.left) * scaleX,
      my + (actors.ball.y - PITCH.top) * scaleY,
      2.6,
      '#ffffff',
      '#102030',
      1,
    );
    text(
      context,
      `${world.formationName} · ${world.weather.label} · xG ${xgValue(world, 0).toFixed(1)}-${xgValue(world, 1).toFixed(1)}`,
      x + width / 2,
      y + 116,
      9.5,
      COLOURS.hudText,
      'center',
      700,
    );
    const active = world.players[world.humanIndex];
    const activeStamina = Math.round((active?.stamina ?? 1) * 100);
    text(
      context,
      active ? `ACTIVE ${active.number} · ${activeStamina}% STAMINA` : '',
      x + width / 2,
      y + 130,
      9.5,
      active?.team === 0 ? COLOURS.cyan : '#ffb978',
      'center',
      800,
    );
  }

  function drawTicker(world) {
    roundedPanel(context, 0, 672, VIEW.width, 48, 0, 'rgba(6,17,31,0.97)');
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, 672, VIEW.width, 2);
    roundedPanel(context, 12, 680, 56, 17, 5, '#d9463f');
    text(context, 'LIVE', 40, 689, 10, '#ffffff', 'center', 900);
    const latest = world.tickerText || 'HARBOR CUP · press enter to kick off';
    text(context, latest.slice(0, 100), 78, 689, 13, COLOURS.hudText, 'left', 700);
    text(context, CONTROL_HINT, VIEW.width / 2, 710, 10.5, COLOURS.muted, 'center', 600);
  }

  function drawBanner(title, subtitle, colour = COLOURS.gold) {
    context.fillStyle = 'rgba(6,17,31,0.94)';
    context.fillRect(0, 252, VIEW.width, 210);
    context.fillStyle = colour;
    context.fillRect(0, 252, VIEW.width, 4);
    context.fillRect(0, 458, VIEW.width, 4);
    text(context, title, PITCH.centreX, 322, 64, colour, 'center', 900);
    if (subtitle) text(context, subtitle, PITCH.centreX, 398, 21, COLOURS.hudText, 'center', 700);
  }

  function drawLineupRow(team, x, y) {
    const club = TEAMS[team];
    const players = [...worldCache.players]
      .filter((player) => player.team === team)
      .sort((a, b) => a.slot - b.slot);
    text(context, club.name, x, y, 16, club.trim, 'left', 800);
    for (let i = 0; i < players.length; i += 1) {
      const px = x + 18 + i * 38;
      drawCircle(context, px, y + 27, 13, club.kit, club.trim, 1.6);
      text(context, players[i].number, px, y + 28, 10, '#ffffff', 'center', 900);
    }
  }

  let worldCache = null;

  function drawTitleCard(world) {
    worldCache = world;

    // Solid cards prevent pitch/player labels from showing through the copy.
    roundedPanel(context, 32, 156, 482, 280, 16, 'rgba(255,210,87,0.55)');
    roundedPanel(context, 34, 158, 478, 276, 14, '#06111f');
    context.fillStyle = COLOURS.gold;
    context.fillRect(34, 158, 478, 5);
    text(context, CUP.name, 56, 196, 28, COLOURS.gold, 'left', 900);
    text(context, 'MATCH FEATURES', 56, 228, 12, COLOURS.cyan, 'left', 800);

    // Three equal-size lines only: no wrapped or overlapping feature text.
    const featureLines = [
      'HARBOR CUP · 5-a-side · 2 halves',
      '3 formations · penalties · replays',
      'clear/rain · live xG',
    ];
    featureLines.forEach((line, index) => {
      const rowY = 254 + index * 38;
      roundedPanel(context, 54, rowY, 438, 30, 7, 'rgba(105,230,255,0.10)');
      text(context, line, 68, rowY + 15, 15, '#ffffff', 'left', 700);
    });
    text(context, 'T formation   ·   W weather   ·   R replay', 56, 406, 12, COLOURS.muted, 'left', 600);

    roundedPanel(context, 702, 184, 546, 280, 16, 'rgba(255,210,87,0.35)');
    roundedPanel(context, 704, 186, 542, 276, 14, '#06111f');
    text(context, 'TIDAL DERBY', 975, 242, 62, COLOURS.gold, 'center', 900);
    text(context, 'COBALT HARBOUR  vs  EMBER ATHLETIC', 975, 298, 19, COLOURS.hudText, 'center', 800);
    text(context, 'PRESS ENTER OR CLICK TO KICK OFF', 975, 332, 14, COLOURS.cyan, 'center', 800);
    drawLineupRow(0, 740, 368);
    drawLineupRow(1, 740, 416);
  }

  function drawFullTime(world) {
    // Compact, slightly translucent card: the pitch, both goals and the terraces
    // must remain visible in the final screenshot.
    const cardX = 412;
    const cardY = 142;
    const cardWidth = 456;
    roundedPanel(context, cardX, cardY, cardWidth, 292, 14, 'rgba(6,17,31,0.92)');
    context.fillStyle = COLOURS.gold;
    context.fillRect(cardX, cardY, cardWidth, 5);
    text(context, 'FULL TIME', PITCH.centreX, 188, 38, COLOURS.gold, 'center', 900);

    const champion = world.champion ?? (world.score[0] === world.score[1] ? null : (world.score[0] > world.score[1] ? 0 : 1));
    text(
      context,
      champion === null ? 'HARBOR CUP · SHARED SPOILS' : `${CUP.trophy} · ${TEAMS[champion].name.toUpperCase()}`,
      PITCH.centreX,
      222,
      12.5,
      champion === null ? COLOURS.hudText : COLOURS.cyan,
      'center',
      800,
    );
    text(
      context,
      `${TEAMS[0].short}  ${world.score[0]}   -   ${world.score[1]}  ${TEAMS[1].short}`,
      PITCH.centreX,
      268,
      36,
      '#ffffff',
      'center',
      900,
    );

    const columns = [494, 614, 710, 806];
    text(context, 'TEAM', columns[0], 304, 11.5, COLOURS.muted, 'center', 800);
    text(context, 'SHOTS', columns[1], 304, 11.5, COLOURS.muted, 'center', 800);
    text(context, 'xG', columns[2], 304, 11.5, COLOURS.muted, 'center', 800);
    text(context, 'POSS', columns[3], 304, 11.5, COLOURS.muted, 'center', 800);
    context.strokeStyle = 'rgba(255,255,255,0.18)';
    context.lineWidth = 1;
    drawLine(context, 450, 318, 850, 318);

    for (let team = 0; team < 2; team += 1) {
      const rowY = 344 + team * 34;
      text(context, TEAMS[team].name.toUpperCase(), columns[0], rowY, 14, TEAMS[team].trim, 'center', 800);
      text(context, shotCount(world, team), columns[1], rowY, 17, '#ffffff', 'center', 800);
      text(context, xgValue(world, team).toFixed(2), columns[2], rowY, 17, COLOURS.gold, 'center', 800);
      text(context, `${world.possession[team]}%`, columns[3], rowY, 17, COLOURS.cyan, 'center', 800);
    }
    text(context, `${CUP.name} · ${CUP.stage}`, PITCH.centreX, 412, 11, COLOURS.muted, 'center', 700);
  }

  function drawPenaltyOverlay(world) {
    const state = world.penalty.state;
    roundedPanel(context, 332, 188, 616, 276, 16, '#06111f');
    context.fillStyle = COLOURS.gold;
    context.fillRect(332, 188, 616, 6);
    text(context, 'PENALTY SHOOTOUT', PITCH.centreX, 230, 38, COLOURS.gold, 'center', 900);
    text(
      context,
      `${TEAMS[0].short} ${state.score[0]}  -  ${state.score[1]} ${TEAMS[1].short}`,
      PITCH.centreX,
      290,
      44,
      '#ffffff',
      'center',
      900,
    );
    text(context, `ROUND ${state.round} / BEST OF 3`, PITCH.centreX, 336, 15, COLOURS.cyan, 'center', 800);
    text(context, state.message, PITCH.centreX, 374, 16, COLOURS.hudText, 'center', 700);
    text(
      context,
      'CLICK HIGH / LOW TO AIM · ENTER FOR RANDOM',
      PITCH.centreX,
      420,
      13,
      COLOURS.muted,
      'center',
      700,
    );
  }

  function drawReplayOverlay(world) {
    context.fillStyle = 'rgba(5,12,20,0.55)';
    context.fillRect(0, 90, VIEW.width, 38);
    context.fillRect(0, 646, VIEW.width, 26);
    text(context, '● REPLAY · LAST GOAL', 22, 109, 15, COLOURS.gold, 'left', 900);
    text(context, `${CUP.name} · 120-FRAME BUFFER`, VIEW.width - 22, 109, 12, COLOURS.hudText, 'right', 700);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(0, 125, VIEW.width, 3);
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, 125, VIEW.width * world.replay.progress, 3);
  }

  function draw(world, screen, time) {
    context.save();
    context.clearRect(0, 0, VIEW.width, VIEW.height);
    context.fillStyle = '#07101c';
    context.fillRect(0, 0, VIEW.width, VIEW.height);

    const replayFrame = world.replay && world.replay.active ? world.replay.current() : null;
    const actors = replayFrame || world;

    drawGrass();
    drawMarkings();
    drawGoal(0);
    drawGoal(1);
    if (!replayFrame) {
      drawPassLines(world);
      drawShotArcs(world);
    }

    const orderedPlayers = [...actors.players].sort((a, b) => a.y - b.y);
    for (const player of orderedPlayers) {
      drawPlayer(player, replayFrame ? world.humanIndex : world.humanIndex, time);
    }
    drawBall(actors);
    if (world.weatherName === 'rain') drawRain(time);

    crowd.draw(context, time, world.phase === 'goal' || world.phase === 'full' ? 1 : 0);
    drawScoreboard(world);
    drawMinimap(world, actors);
    drawTicker(world);

    if (replayFrame) {
      drawReplayOverlay(world);
    } else if (screen === SCREEN_TITLE) {
      drawTitleCard(world);
    } else if (screen === SCREEN_PAUSED) {
      drawBanner('PAUSED', 'Press P to resume');
    } else if (world.phase === 'penalties' && world.penalty && world.penalty.state.active) {
      drawPenaltyOverlay(world);
    } else if (world.phase === 'full') {
      drawFullTime(world);
    } else if (world.phase === 'goal' && world.lastGoal) {
      drawBanner('GOAL!', `${TEAMS[world.lastGoal.team].name} find the net · xG ${world.lastGoal.xg.toFixed(2)}`);
    } else if (world.phase === 'half') {
      drawBanner('HALF TIME', `${TEAMS[0].short} ${world.score[0]} - ${world.score[1]} ${TEAMS[1].short}`);
    }

    context.restore();
  }

  return { draw, resize, context, text };
}
