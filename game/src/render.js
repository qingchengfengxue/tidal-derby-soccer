import { COLOURS, CUP, HUD, PITCH, RULES, TEAMS, VIEW } from './config.js';
import { playerName } from './features.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const fontCache = new Map();
const FONT_STACK = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
const CONTROL_HINT =
  'MOVE A/S/D · J PASS · K SHOOT · Q SWITCH · T FORMATION · W WEATHER · R REPLAY · P PAUSE';

export function text(context, value, x, y, size, colour = '#ffffff', align = 'left', weight = 700) {
  const key = `${weight}|${size}`;
  let font = fontCache.get(key);
  if (!font) {
    font = `${weight} ${size}px ${FONT_STACK}`;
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

function chipWidth(context, label, size) {
  context.font = `800 ${size}px ${FONT_STACK}`;
  return context.measureText(String(label)).width + 20;
}

function drawChip(context, x, y, label, colour = COLOURS.cyan, align = 'left', size = 11) {
  const width = chipWidth(context, label, size);
  const left = align === 'right' ? x - width : x;
  roundedPanel(context, left, y - 10, width, 20, 6, 'rgba(5,12,22,0.88)');
  context.fillStyle = colour;
  context.fillRect(left, y - 10, 2, 20);
  text(context, label, left + width / 2 + 1, y, size, colour, 'center', 800);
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

function statOf(world, team, key) {
  return world.stats?.[team]?.[key] || 0;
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
    const stripes = 18;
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
    context.lineWidth = 2.8;
    context.lineJoin = 'round';

    context.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    drawLine(context, PITCH.centreX, PITCH.top, PITCH.centreX, PITCH.bottom);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 88, null, COLOURS.line, 2.8);
    drawCircle(context, PITCH.centreX, PITCH.centreY, 4.5, COLOURS.line);

    const boxHalfHeight = 168;
    const sixHalfHeight = 102;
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
    context.arc(leftSpot, PITCH.centreY, 76, -0.95, 0.95);
    context.stroke();
    context.beginPath();
    context.arc(rightSpot, PITCH.centreY, 76, Math.PI - 0.95, Math.PI + 0.95);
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
    const outward = side === 0 ? -26 : 26;
    const backX = goalX + outward;
    const top = PITCH.goalTop;
    const bottom = PITCH.goalBottom;

    context.fillStyle = 'rgba(236,247,255,0.14)';
    context.fillRect(Math.min(goalX, backX), top, Math.abs(outward), bottom - top);
    context.strokeStyle = COLOURS.net;
    context.lineWidth = 1;
    for (let y = top + 7; y < bottom; y += 9) {
      drawLine(context, goalX, y, backX, y);
    }
    for (let x = goalX + Math.sign(outward) * 7; Math.abs(x - goalX) < Math.abs(outward); x += Math.sign(outward) * 7) {
      drawLine(context, x, top, x, bottom);
    }
    context.strokeStyle = '#ffffff';
    context.lineWidth = 4;
    drawLine(context, goalX, top, backX, top);
    drawLine(context, goalX, bottom, backX, bottom);
    drawLine(context, backX, top, backX, bottom);
    context.lineWidth = 3.5;
    drawLine(context, goalX, top, goalX, bottom);
  }

  function drawRain(time) {
    context.save();
    context.beginPath();
    context.rect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
    context.clip();
    context.strokeStyle = 'rgba(198,229,255,0.35)';
    context.lineWidth = 1.1;
    for (let i = 0; i < 110; i += 1) {
      const x = PITCH.left + ((i * 137 + time * 240) % PITCH.width);
      const y = PITCH.top + ((i * 83 + time * 460) % PITCH.height);
      drawLine(context, x, y, x - 8, y + 22);
    }
    context.restore();
  }

  function drawPassLines(world, actors) {
    context.save();
    context.lineWidth = 2.2;
    context.setLineDash([8, 6]);
    for (const pass of world.passes.slice(-4)) {
      const age = Math.abs(world.clock - pass.t);
      if (age > 1.8) continue;
      const from = actors.players[pass.from];
      if (!from) continue;
      const tx = pass.tx ?? pass.x;
      const ty = pass.ty ?? pass.y;
      context.strokeStyle = pass.team === 0
        ? `rgba(105,230,255,${(0.78 - age * 0.34).toFixed(3)})`
        : `rgba(255,210,87,${(0.74 - age * 0.3).toFixed(3)})`;
      drawLine(context, from.x, from.y, tx, ty);
      context.setLineDash([]);
      drawCircle(context, tx, ty, 6, null, context.strokeStyle, 2);
      context.setLineDash([8, 6]);
    }
    context.restore();
  }

  function drawShotArcs(world) {
    context.save();
    const arc = world.shotArcs[world.shotArcs.length - 1];
    if (arc && Math.abs(world.clock - arc.t) <= 3.2) {
      const alpha = Math.max(0.25, 1 - Math.abs(world.clock - arc.t) / 3.4);
      const controlX = (arc.x + arc.tx) / 2;
      const controlY = Math.min(arc.y, arc.ty) - 104;
      context.beginPath();
      context.moveTo(arc.x, arc.y);
      context.quadraticCurveTo(controlX, controlY, arc.tx, arc.ty);
      context.strokeStyle = `rgba(255,210,87,${alpha.toFixed(3)})`;
      context.lineWidth = 3.6;
      context.stroke();
      context.strokeStyle = `rgba(255,255,255,${(alpha * 0.68).toFixed(3)})`;
      context.lineWidth = 1.2;
      context.stroke();
    }
    context.restore();
  }

  function drawHumanPlayer(player, humanIndex, time) {
    const club = TEAMS[player.team];
    const keeper = player.role === 'gk';
    const kit = keeper ? club.keeper : club.kit;
    const shorts = keeper ? '#2f8a63' : club.kitDark;
    const socks = keeper ? club.keeper : club.trim;
    const controlled = player.index === humanIndex;
    const stride = Math.sin(time * 9 + player.index * 1.7);
    const x = player.x;
    const y = player.y;

    // Ground shadow anchors every figure in the pitch plane.
    drawEllipse(context, x + 2, y + 14, 10, 3.6, COLOURS.shadow);

    // Boots, socks and legs.
    context.strokeStyle = '#233044';
    context.lineWidth = 2.8;
    context.lineCap = 'round';
    drawLine(context, x - 3, y + 6, x - 4 + stride * 2.4, y + 15);
    drawLine(context, x + 3, y + 6, x + 4 - stride * 2.4, y + 15);
    context.strokeStyle = socks;
    context.lineWidth = 2;
    drawLine(context, x - 3.5, y + 9, x - 4 + stride * 2.1, y + 14);
    drawLine(context, x + 3.5, y + 9, x + 4 - stride * 2.1, y + 14);
    context.strokeStyle = '#101a2a';
    context.lineWidth = 2.4;
    drawLine(context, x - 5.5 + stride * 2.4, y + 15, x - 2.5 + stride * 2.4, y + 15);
    drawLine(context, x + 2.5 - stride * 2.4, y + 15, x + 5.5 - stride * 2.4, y + 15);

    // Shorts then the shirt: a readable silhouette at 1024x576.
    roundedPanel(context, x - 7, y - 1, 14, 9, 2.5, shorts);
    roundedPanel(context, x - 7.5, y - 11, 15, 13, 3.5, kit);
    context.strokeStyle = 'rgba(255,255,255,0.55)';
    context.lineWidth = 0.8;
    context.strokeRect(x - 7.5, y - 11, 15, 13);
    // Sleeve flashes make the two kits distinct without relying on the number.
    context.fillStyle = club.trim;
    context.fillRect(x - 10, y - 10, 3, 6);
    context.fillRect(x + 7, y - 10, 3, 6);

    // Head, hair and neck.
    context.fillStyle = club.skin;
    context.fillRect(x - 2, y - 14, 4, 3);
    drawCircle(context, x, y - 16.5, 5.4, club.skin, 'rgba(0,0,0,0.22)', 0.8);
    context.fillStyle = player.team === 0 ? '#26313e' : '#4a2d22';
    context.beginPath();
    context.arc(x, y - 17.5, 5.2, Math.PI * 1.05, Math.PI * 1.95);
    context.fill();

    // Shirt number: high contrast against both blue and ember kits.
    text(context, player.number, x, y - 4.5, 8.6, '#ffffff', 'center', 900);

    if (controlled) {
      context.strokeStyle = COLOURS.gold;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, y + 12, 13, 5, 0, 0, Math.PI * 2);
      context.stroke();
      const stamina = Math.max(0, Math.min(1, player.stamina ?? 1));
      context.strokeStyle = 'rgba(255,210,87,0.28)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x, y - 3, 20, 0, Math.PI * 2);
      context.stroke();
      context.strokeStyle = COLOURS.gold;
      context.beginPath();
      context.arc(x, y - 3, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * stamina);
      context.stroke();
    }
  }

  function drawNameTag(player, highlight = false) {
    const label = `${player.number} ${playerName(player)}`;
    const width = chipWidth(context, label, 10.5);
    const x = Math.max(PITCH.left + 4, Math.min(PITCH.right - width - 4, player.x - width / 2));
    const y = player.y - 34;
    roundedPanel(context, x, y - 9, width, 18, 5, 'rgba(5,12,22,0.92)');
    context.fillStyle = highlight ? COLOURS.gold : COLOURS.cyan;
    context.fillRect(x, y - 9, 2, 18);
    text(context, label, x + width / 2, y, 10.5, highlight ? COLOURS.gold : COLOURS.hudText, 'center', 800);
  }

  function drawBall(actors) {
    const ball = actors.ball;
    const trail = actors.ballTrail || [];

    // Wide pale arc plus a hot core: the ball reads at speed on small thumbnails.
    for (let i = 0; i < trail.length; i += 1) {
      const part = trail[i];
      const strength = (i + 1) / trail.length;
      drawCircle(
        context,
        part.x,
        part.y - part.z * 0.16,
        2.6 + strength * 5.6,
        `rgba(105,230,255,${(strength * 0.30).toFixed(3)})`,
      );
      drawCircle(
        context,
        part.x,
        part.y - part.z * 0.16,
        1.4 + strength * 2.4,
        `rgba(255,255,255,${(strength * 0.48).toFixed(3)})`,
      );
    }

    const lift = ball.z * 0.2;
    const radius = 8.5 + ball.z * 0.014;
    drawEllipse(
      context,
      ball.x,
      ball.y + 7,
      Math.max(3.5, 8 - Math.min(ball.z / 34, 4)),
      3,
      `rgba(0,0,0,${(0.34 * (1 - Math.min(ball.z / 120, 0.8))).toFixed(3)})`,
    );
    drawCircle(context, ball.x, ball.y - lift, radius, COLOURS.ball, 'rgba(32,52,74,0.85)', 1.7);
    context.save();
    context.translate(ball.x, ball.y - lift);
    context.rotate(ball.spin || 0);
    context.strokeStyle = 'rgba(40,58,78,0.9)';
    context.lineWidth = 1.6;
    context.beginPath();
    context.moveTo(-radius * 0.6, -radius * 0.4);
    context.quadraticCurveTo(0, 0, radius * 0.6, radius * 0.4);
    context.moveTo(radius * 0.6, -radius * 0.4);
    context.quadraticCurveTo(0, 0, -radius * 0.6, radius * 0.4);
    context.stroke();
    context.restore();
  }

  function drawCrest(club, x, y, radius = 17) {
    drawCircle(context, x, y, radius, club.kit, club.trim, 2.4);
    text(context, club.short[0], x, y + 1, radius * 0.95, '#ffffff', 'center', 900);
  }

  function drawScoreboard(world) {
    roundedPanel(context, 0, 0, VIEW.width, HUD.scoreHeight, 0, COLOURS.hud);
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, HUD.scoreHeight - 2, VIEW.width, 2);

    drawCrest(TEAMS[0], 34, 40, 18);
    text(context, TEAMS[0].name, 62, 26, 21, COLOURS.hudText, 'left', 800);
    text(
      context,
      `SHOTS ${shotCount(world, 0)}   xG ${xgValue(world, 0).toFixed(2)}   POSS ${world.possession[0]}%`,
      62,
      58,
      12,
      COLOURS.muted,
      'left',
      700,
    );

    drawCrest(TEAMS[1], VIEW.width - 34, 40, 18);
    text(context, TEAMS[1].name, VIEW.width - 62, 26, 21, COLOURS.hudText, 'right', 800);
    text(
      context,
      `POSS ${world.possession[1]}%   xG ${xgValue(world, 1).toFixed(2)}   SHOTS ${shotCount(world, 1)}`,
      VIEW.width - 62,
      58,
      12,
      COLOURS.muted,
      'right',
      700,
    );

    roundedPanel(context, 528, 5, 224, 77, 8, 'rgba(2,10,20,0.92)');
    context.strokeStyle = 'rgba(255,210,87,0.55)';
    context.lineWidth = 1.5;
    context.strokeRect(528, 5, 224, 77);
    text(context, `${CUP.name} · ${CUP.stage}`, PITCH.centreX, 14, 9, COLOURS.muted, 'center', 700);
    const full = world.phase === 'full';
    text(context, full ? 'FULL TIME' : formatMatchClock(world), PITCH.centreX, 30, 17,
      full ? COLOURS.gold : COLOURS.cyan, 'center', 800);
    text(context, `${world.score[0]}  -  ${world.score[1]}`, PITCH.centreX, 58, 37, COLOURS.gold, 'center', 900);
    text(context, world.half === 1 ? '1ST HALF' : '2ND HALF', PITCH.centreX, 78, 9, COLOURS.muted, 'center', 800);
  }

  function drawDataPanel(world, actors) {
    const x0 = 8;
    const cellWidth = (VIEW.width - 16) / 6;
    const y = HUD.dataTop;
    const height = HUD.dataHeight;
    const active = actors.players[world.humanIndex];
    const stamina = Math.round((active?.stamina ?? 1) * 100);
    const cells = [
      {
        label: 'POSSESSION',
        value: `${world.possession[0]}%`,
        key: 'T',
        bar: world.possession[0] / 100,
        colour: COLOURS.cyan,
      },
      {
        label: 'PASS',
        value: `${statOf(world, 0, 'passFound')}/${statOf(world, 0, 'passAttempts')}`,
        key: 'J',
        colour: COLOURS.hudText,
      },
      {
        label: 'SHOOT',
        value: `${statOf(world, 0, 'onTarget')}/${statOf(world, 0, 'shots')} on target`,
        key: 'K',
        colour: COLOURS.gold,
      },
      {
        label: 'THROUGH',
        value: `${statOf(world, 0, 'through')} played`,
        key: 'S+J',
        colour: COLOURS.cyan,
      },
      {
        label: 'TACKLE',
        value: `${statOf(world, 0, 'tackles')} won back`,
        key: 'Q',
        colour: '#ffb978',
      },
      {
        label: 'STAMINA',
        value: `${stamina}%`,
        key: 'SHIFT',
        bar: stamina / 100,
        colour: stamina > 35 ? COLOURS.cyan : '#ff8a6a',
      },
    ];

    roundedPanel(context, x0, y, VIEW.width - 16, height, 6, 'rgba(5,14,26,0.96)');
    context.fillStyle = COLOURS.gold;
    context.fillRect(x0, y, VIEW.width - 16, 2);
    cells.forEach((cell, index) => {
      const left = x0 + index * cellWidth;
      if (index > 0) {
        context.fillStyle = 'rgba(255,255,255,0.12)';
        context.fillRect(left, y + 6, 1, height - 12);
      }
      text(context, cell.label, left + 10, y + 12, 9.5, COLOURS.muted, 'left', 800);
      text(context, cell.value, left + 10, y + 29, 15, cell.colour, 'left', 900);
      text(context, cell.key, left + cellWidth - 10, y + 29, 9, 'rgba(234,244,255,0.52)', 'right', 800);
      if (cell.bar !== undefined) {
        roundedPanel(context, left + 10, y + 39, cellWidth - 20, 3, 1.5, 'rgba(255,255,255,0.16)');
        roundedPanel(context, left + 10, y + 39, Math.max(2, (cellWidth - 20) * cell.bar), 3, 1.5, cell.colour);
      }
    });
  }

  function drawMinimap(world, actors) {
    const { x, y, width, height } = HUD.minimap;
    roundedPanel(context, x, y, width, height, 8, 'rgba(6,17,31,0.94)');
    context.strokeStyle = 'rgba(255,210,87,0.45)';
    context.lineWidth = 1;
    context.strokeRect(x, y, width, height);
    text(context, 'TACTICAL MAP · 11 v 11', x + width / 2, y + 12, 9.5, COLOURS.muted, 'center', 800);

    const mx = x + 10;
    const my = y + 23;
    const mw = width - 20;
    const mh = 94;
    context.fillStyle = 'rgba(43,139,77,0.55)';
    context.fillRect(mx, my, mw, mh);
    context.strokeStyle = 'rgba(255,255,255,0.55)';
    context.lineWidth = 1;
    context.strokeRect(mx, my, mw, mh);
    drawLine(context, mx + mw / 2, my, mx + mw / 2, my + mh);
    drawCircle(context, mx + mw / 2, my + mh / 2, 15, null, 'rgba(255,255,255,0.4)', 1);

    const scaleX = mw / PITCH.width;
    const scaleY = mh / PITCH.height;
    for (const player of actors.players) {
      const px = mx + (player.x - PITCH.left) * scaleX;
      const py = my + (player.y - PITCH.top) * scaleY;
      drawCircle(
        context,
        px,
        py,
        player.index === world.humanIndex ? 3 : 2.1,
        player.team === 0 ? '#7fb4ff' : '#ff9b63',
        null,
      );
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
      y + 129,
      9.5,
      COLOURS.hudText,
      'center',
      700,
    );
    const active = world.players[world.humanIndex];
    text(
      context,
      active ? `${active.number} ${playerName(active)} · ${staminaOf(active)}% STA` : '',
      x + width / 2,
      y + 145,
      9.5,
      active?.team === 0 ? COLOURS.cyan : '#ffb978',
      'center',
      800,
    );
  }

  function staminaOf(player) {
    return Math.round((player.stamina ?? 1) * 100);
  }

  function drawMechanismChips(world, actors) {
    drawChip(context, PITCH.left + 14, PITCH.top + 16,
      `11-A-SIDE · ${world.formationName.toUpperCase()}`, COLOURS.cyan, 'left', 11);
    const grip = world.weather.grip;
    drawChip(context, PITCH.right - 14, PITCH.top + 16,
      `${world.weather.label} · grip ${grip}%`, grip < 100 ? '#ffd257' : COLOURS.cyan, 'right', 11);

    const pass = world.passes[world.passes.length - 1];
    if (pass && Math.abs(world.clock - pass.t) < 2.4) {
      const from = actors.players[pass.from];
      if (from) {
        const tx = pass.tx ?? pass.x;
        const ty = pass.ty ?? pass.y;
        const chain = statOf(world, pass.team, 'chain');
        const lift = Math.round(chain * 6);
        drawChip(context, (from.x + tx) / 2, Math.max(PITCH.top + 42, (from.y + ty) / 2 - 30),
          `CHAIN x${chain} · +${lift}% SHOT LIFT`, COLOURS.cyan, 'center', 11);
      }
    }

    const shot = world.shots[world.shots.length - 1];
    if (shot && Math.abs(world.clock - shot.t) < 3.2) {
      const speedKmh = Math.round(Math.hypot(actors.ball.vx, actors.ball.vy) * 0.178);
      const rise = Math.max(0.4, (actors.ball.vz || 190) / 76).toFixed(1);
      const chipX = Math.max(PITCH.left + 150, Math.min(PITCH.right - 150, actors.ball.x - 168));
      const chipY = Math.max(PITCH.top + 44, Math.min(PITCH.bottom - 44, actors.ball.y - 54));
      drawChip(context, chipX, chipY, `SHOT RISES ${rise} m · ${speedKmh} km/h`, COLOURS.gold, 'left', 11);
    }
  }

  function drawTicker(world) {
    roundedPanel(context, 0, HUD.tickerTop, VIEW.width, HUD.tickerHeight, 0, 'rgba(6,17,31,0.97)');
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, HUD.tickerTop, VIEW.width, 2);
    roundedPanel(context, 10, HUD.tickerTop + 6, 42, 16, 5, '#d9463f');
    text(context, 'LIVE', 31, HUD.tickerTop + 14, 9.5, '#ffffff', 'center', 900);
    const latest = world.tickerText || 'HARBOR CUP · press enter to kick off';
    context.save();
    context.beginPath();
    context.rect(62, HUD.tickerTop + 2, 880, HUD.tickerHeight - 4);
    context.clip();
    text(context, latest.slice(0, 120), 66, HUD.tickerTop + 14, 12, COLOURS.hudText, 'left', 700);
    context.restore();
    text(context, CONTROL_HINT, VIEW.width - 12, HUD.tickerTop + 14, 9.5, COLOURS.muted, 'right', 600);
  }

  function drawBanner(title, subtitle, colour = COLOURS.gold) {
    roundedPanel(context, 374, 196, 532, 128, 10, 'rgba(6,17,31,0.94)');
    context.fillStyle = colour;
    context.fillRect(374, 196, 532, 4);
    text(context, title, PITCH.centreX, 238, 48, colour, 'center', 900);
    if (subtitle) text(context, subtitle, PITCH.centreX, 292, 16, COLOURS.hudText, 'center', 700);
  }

  function drawLineupRow(team, x, y) {
    const club = TEAMS[team];
    const players = [...worldCache.players]
      .filter((player) => player.team === team)
      .sort((a, b) => a.slot - b.slot);
    text(context, club.name, x, y, 14, club.trim, 'left', 800);
    for (let i = 0; i < players.length; i += 1) {
      const px = x + 14 + i * 24;
      drawCircle(context, px, y + 22, 8.5, club.kit, club.trim, 1.2);
      text(context, players[i].number, px, y + 23, 8.5, '#ffffff', 'center', 900);
    }
  }

  let worldCache = null;

  function drawTitleCard(world) {
    worldCache = world;
    roundedPanel(context, 32, 156, 482, 280, 16, 'rgba(255,210,87,0.55)');
    roundedPanel(context, 34, 158, 478, 276, 14, '#06111f');
    context.fillStyle = COLOURS.gold;
    context.fillRect(34, 158, 478, 5);
    text(context, CUP.name, 56, 196, 28, COLOURS.gold, 'left', 900);
    text(context, 'MATCH FEATURES', 56, 228, 12, COLOURS.cyan, 'left', 800);

    const featureLines = [
      'HARBOR CUP · 11-a-side · 2 halves',
      '3 formations · penalties · replays',
      'clear/rain · live xG',
    ];
    featureLines.forEach((line, index) => {
      const rowY = 254 + index * 38;
      roundedPanel(context, 54, rowY, 438, 30, 7, 'rgba(105,230,255,0.10)');
      text(context, line, 68, rowY + 15, 15, '#ffffff', 'left', 700);
    });
    text(context, 'T formation · W weather · R replay', 56, 406, 12, COLOURS.muted, 'left', 600);

    roundedPanel(context, 702, 184, 546, 280, 16, 'rgba(255,210,87,0.35)');
    roundedPanel(context, 704, 186, 542, 276, 14, '#06111f');
    text(context, 'TIDAL DERBY', 975, 242, 62, COLOURS.gold, 'center', 900);
    text(context, 'COBALT HARBOUR  vs  EMBER ATHLETIC', 975, 298, 19, COLOURS.hudText, 'center', 800);
    text(context, 'PRESS ENTER OR CLICK TO KICK OFF', 975, 332, 14, COLOURS.cyan, 'center', 800);
    drawLineupRow(0, 740, 368);
    drawLineupRow(1, 740, 416);
  }

  function drawFullTime(world) {
    // Compact result strip: both goals, the terraces and most of the pitch stay visible.
    const cardX = 412;
    const cardY = 154;
    const cardWidth = 456;
    roundedPanel(context, cardX, cardY, cardWidth, 132, 10, 'rgba(6,17,31,0.90)');
    context.fillStyle = COLOURS.gold;
    context.fillRect(cardX, cardY, cardWidth, 4);
    text(context, 'FULL TIME', PITCH.centreX, cardY + 28, 30, COLOURS.gold, 'center', 900);
    const champion = world.champion ?? (world.score[0] === world.score[1] ? null : (world.score[0] > world.score[1] ? 0 : 1));
    text(
      context,
      champion === null ? 'HARBOR CUP · SHARED SPOILS' : `${CUP.trophy} · ${TEAMS[champion].name.toUpperCase()}`,
      PITCH.centreX,
      cardY + 54,
      11.5,
      champion === null ? COLOURS.hudText : COLOURS.cyan,
      'center',
      800,
    );
    text(
      context,
      `${TEAMS[0].short}  ${world.score[0]}   -   ${world.score[1]}  ${TEAMS[1].short}`,
      PITCH.centreX,
      cardY + 90,
      31,
      '#ffffff',
      'center',
      900,
    );
    text(
      context,
      `SHOTS ${shotCount(world, 0)}-${shotCount(world, 1)} · xG ${xgValue(world, 0).toFixed(2)}-${xgValue(world, 1).toFixed(2)} · POSS ${world.possession[0]}%-${world.possession[1]}%`,
      PITCH.centreX,
      cardY + 119,
      10.5,
      COLOURS.muted,
      'center',
      700,
    );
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
    context.fillRect(0, HUD.scoreHeight, VIEW.width, 32);
    context.fillRect(0, PITCH.bottom, VIEW.width, 28);
    text(context, '● REPLAY · LAST GOAL', 22, HUD.scoreHeight + 16, 15, COLOURS.gold, 'left', 900);
    text(context, `${CUP.name} · 120-FRAME BUFFER`, VIEW.width - 22, HUD.scoreHeight + 16, 12, COLOURS.hudText, 'right', 700);
    context.fillStyle = 'rgba(255,255,255,0.18)';
    context.fillRect(0, HUD.scoreHeight + 32, VIEW.width, 3);
    context.fillStyle = COLOURS.gold;
    context.fillRect(0, HUD.scoreHeight + 32, VIEW.width * world.replay.progress, 3);
  }

  function draw(world, screen, time) {
    context.save();
    context.clearRect(0, 0, VIEW.width, VIEW.height);
    context.fillStyle = '#07101c';
    context.fillRect(0, 0, VIEW.width, VIEW.height);

    const replayFrame = world.replay && world.replay.active ? world.replay.current() : null;
    const actors = replayFrame || world;
    const excited = world.phase === 'goal' || world.phase === 'full' ? 1 : 0;

    // Terraces first: the pitch, goals and players sit inside the stadium bowl.
    if (crowd && typeof crowd.drawStands === 'function') {
      crowd.drawStands(context, time, excited);
    } else if (crowd && typeof crowd.draw === 'function') {
      crowd.draw(context, time, excited);
    }
    drawGrass();
    drawMarkings();
    drawGoal(0);
    drawGoal(1);
    if (!replayFrame) {
      drawPassLines(world, actors);
      drawShotArcs(world);
    }

    const orderedPlayers = [...actors.players].sort((a, b) => a.y - b.y);
    for (const player of orderedPlayers) {
      drawHumanPlayer(player, world.humanIndex, time);
    }
    // Only the controlled player and the live pass target wear name plates.
    if (actors.players[world.humanIndex]) drawNameTag(actors.players[world.humanIndex], true);
    const latestPass = !replayFrame && world.passes[world.passes.length - 1];
    if (latestPass && Math.abs(world.clock - latestPass.t) < 2.4
      && latestPass.to !== world.humanIndex && actors.players[latestPass.to]) {
      drawNameTag(actors.players[latestPass.to], false);
    }

    drawBall(actors);
    if (world.weatherName === 'rain') drawRain(time);
    if (crowd && typeof crowd.drawConfetti === 'function') crowd.drawConfetti(context);
    if (!replayFrame) drawMechanismChips(world, actors);

    drawScoreboard(world);
    drawMinimap(world, actors);
    drawDataPanel(world, actors);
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
