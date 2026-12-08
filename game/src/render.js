// Drawing only: the pitch with its marked areas, two framed goals, ten kitted
// players, a ball with a motion trail, the scoreboard ribbon and the overlays.
// The playfield is 1280x720 and scales to fit the window.
import { COLOURS, PITCH, RULES, TEAMS, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function clockText(state) {
  const total = Math.round((state.clock / (RULES.halfSeconds * 2)) * RULES.matchMinutes * 2 * 60);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function createRenderer(canvas, crowd) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function text(value, x, y, size, colour, align, bold) {
    const key = `${bold ? 'b' : 'n'}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = colour;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(value, x, y);
  }

  function drawStripes() {
    const bands = 12;
    const bandWidth = PITCH.width / bands;
    for (let i = 0; i < bands; i += 1) {
      context.fillStyle = i % 2 === 0 ? COLOURS.grassA : COLOURS.grassB;
      context.fillRect(PITCH.left + i * bandWidth, PITCH.top, bandWidth + 1, PITCH.height);
    }
  }

  function drawLines() {
    context.strokeStyle = COLOURS.line;
    context.lineWidth = 2.4;
    const { left, right, top, bottom, centreX, centreY, width, height } = PITCH;
    context.strokeRect(left, top, width, height);
    // halfway line and centre circle
    context.beginPath();
    context.moveTo(centreX, top);
    context.lineTo(centreX, bottom);
    context.stroke();
    context.beginPath();
    context.arc(centreX, centreY, 62, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(centreX, centreY, 3, 0, Math.PI * 2);
    context.fillStyle = COLOURS.line;
    context.fill();
    // penalty and six-yard boxes at each end
    for (const side of [0, 1]) {
      const goalLine = side === 0 ? right : left;
      const direction = side === 0 ? -1 : 1;
      const penX = goalLine + direction * PITCH.penaltyDepth;
      const sixX = goalLine + direction * PITCH.sixYardDepth;
      context.strokeRect(Math.min(goalLine, penX), centreY - 150, PITCH.penaltyDepth, 300);
      context.strokeRect(Math.min(goalLine, sixX), centreY - 78, PITCH.sixYardDepth, 156);
      const spotX = goalLine + direction * PITCH.penaltySpot;
      context.beginPath();
      context.arc(spotX, centreY, 3, 0, Math.PI * 2);
      context.fillStyle = COLOURS.line;
      context.fill();
      // penalty arc, the part outside the box
      context.beginPath();
      const arcStart = side === 0 ? Math.PI * 0.68 : -Math.PI * 0.32;
      context.arc(spotX, centreY, 62, arcStart, arcStart + Math.PI * 0.64);
      context.stroke();
    }
    // corner arcs
    const corners = [[left, top, 0], [right, top, Math.PI / 2], [right, bottom, Math.PI], [left, bottom, Math.PI * 1.5]];
    for (const [cx, cy, start] of corners) {
      context.beginPath();
      context.arc(cx, cy, PITCH.cornerArc, start, start + Math.PI / 2);
      context.stroke();
    }
  }

  function drawGoal(side) {
    const goalLine = side === 0 ? PITCH.right : PITCH.left;
    const outward = side === 0 ? 1 : -1;
    const depth = 26 * outward;
    const top = PITCH.goalTop;
    const bottom = PITCH.goalBottom;
    // net
    context.strokeStyle = COLOURS.net;
    context.lineWidth = 1;
    for (let y = top; y <= bottom; y += 10) {
      context.beginPath();
      context.moveTo(goalLine, y);
      context.lineTo(goalLine + depth, y + (y - (top + bottom) / 2) * 0.05);
      context.stroke();
    }
    const netColumns = Math.floor(Math.abs(depth) / 7);
    for (let column = 0; column <= netColumns; column += 1) {
      const x = goalLine + column * 7 * outward;
      context.beginPath();
      context.moveTo(x, top);
      context.lineTo(x, bottom);
      context.stroke();
    }
    // white frame
    context.strokeStyle = COLOURS.frame;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(goalLine + depth, top - 2);
    context.lineTo(goalLine, top - 2);
    context.lineTo(goalLine, bottom + 2);
    context.lineTo(goalLine + depth, bottom + 2);
    context.stroke();
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(goalLine, top - 2);
    context.lineTo(goalLine, bottom + 2);
    context.stroke();
  }

  function drawPlayers(state, time) {
    const players = state.players;
    // shadows first
    for (let i = 0; i < players.length; i += 1) {
      const player = players[i];
      context.fillStyle = COLOURS.shadow;
      context.beginPath();
      context.ellipse(player.x + 3, player.y + 6, 12, 6, 0, 0, Math.PI * 2);
      context.fill();
    }
    for (let i = 0; i < players.length; i += 1) {
      const player = players[i];
      const team = TEAMS[player.team];
      const controlled = player.team === 0 && i === state.controlled;
      const stride = Math.sin(time * 9 + i) * (Math.abs(player.vx) + Math.abs(player.vy) > 30 ? 2 : 0.5);
      // legs
      context.strokeStyle = team.kitDark;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(player.x - 3, player.y + 8);
      context.lineTo(player.x - 4 + stride, player.y + 14);
      context.moveTo(player.x + 3, player.y + 8);
      context.lineTo(player.x + 4 - stride, player.y + 14);
      context.stroke();
      // body
      context.fillStyle = team.kit;
      context.beginPath();
      context.arc(player.x, player.y + 1, 10.5, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = team.trim;
      context.lineWidth = 1.6;
      context.stroke();
      // head
      context.fillStyle = team.skin;
      context.beginPath();
      context.arc(player.x + player.face * 2, player.y - 8, 5.2, 0, Math.PI * 2);
      context.fill();
      // shirt number
      text(String(player.number), player.x, player.y + 2, 9, '#ffffff', 'center', true);
      if (player.role === 'gk') {
        context.strokeStyle = COLOURS.gold;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(player.x, player.y + 1, 13, 0, Math.PI * 2);
        context.stroke();
      }
      if (controlled) {
        context.fillStyle = COLOURS.gold;
        context.beginPath();
        context.moveTo(player.x, player.y - 22);
        context.lineTo(player.x - 6, player.y - 30);
        context.lineTo(player.x + 6, player.y - 30);
        context.closePath();
        context.fill();
        // stamina ring
        context.strokeStyle = player.stamina > 0.3 ? '#7bf0a0' : '#ff8a6a';
        context.lineWidth = 3;
        context.beginPath();
        context.arc(player.x, player.y + 1, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * player.stamina);
        context.stroke();
      }
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z * 0.34;
    context.fillStyle = COLOURS.shadow;
    context.beginPath();
    context.ellipse(ball.x + 3, ball.y + 4, Math.max(2, 5 - lift * 0.06), Math.max(1, 2.6 - lift * 0.03), 0, 0, Math.PI * 2);
    context.fill();
    // motion trail: a few fading discs behind a fast ball
    const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    if (speed > 120) {
      for (let i = 1; i <= 4; i += 1) {
        context.globalAlpha = 0.22 - i * 0.04;
        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(ball.x - (ball.vx / speed) * i * 9, ball.y - (ball.vy / speed) * i * 9 - lift, Math.max(2, 5 - i * 0.6), 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
    }
    context.fillStyle = COLOURS.ball;
    context.beginPath();
    context.arc(ball.x, ball.y - lift, 5.6, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = COLOURS.ballMark;
    context.lineWidth = 1;
    context.stroke();
    context.save();
    context.translate(ball.x, ball.y - lift);
    context.rotate(ball.spin);
    context.fillStyle = COLOURS.ballMark;
    context.beginPath();
    context.arc(0, 0, 2.1, 0, Math.PI * 2);
    context.fill();
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      context.beginPath();
      context.arc(Math.cos(angle) * 3.9, Math.sin(angle) * 3.9, 0.9, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  }

  function drawScoreboard(state) {
    context.fillStyle = COLOURS.hud;
    context.fillRect(0, 0, VIEW.width, 70);
    context.fillStyle = COLOURS.hudLine;
    context.fillRect(0, 68, VIEW.width, 2);
    // club names
    text(TEAMS[0].name, 210, 34, 30, TEAMS[0].trim, 'right', true);
    text(TEAMS[1].name, VIEW.width - 210, 34, 30, TEAMS[1].trim, 'left', true);
    // crests
    for (const side of [0, 1]) {
      const cx = side === 0 ? 232 : VIEW.width - 232;
      context.fillStyle = TEAMS[side].kit;
      context.beginPath();
      context.arc(cx, 35, 18, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = TEAMS[side].trim;
      context.lineWidth = 2;
      context.stroke();
      text(String(side === 0 ? 'C' : 'E'), cx, 36, 18, '#ffffff', 'center', true);
    }
    // score and clock in the middle panel
    const midX = VIEW.width / 2;
    context.fillStyle = '#0a1220';
    context.fillRect(midX - 118, 4, 236, 62);
    text(`${state.score[0]}  -  ${state.score[1]}`, midX, 26, 30, COLOURS.text, 'center', true);
    text(clockText(state), midX, 54, 17, COLOURS.gold, 'center', true);
    text(state.half === 1 ? '1ST HALF' : '2ND HALF', midX - 150, 54, 13, COLOURS.muted, 'center', true);
    // shot counts on the wings
    text(`SHOTS ${state.shots[0]}`, 340, 54, 13, COLOURS.muted, 'center', false);
    text(`SHOTS ${state.shots[1]}`, VIEW.width - 340, 54, 13, COLOURS.muted, 'center', false);
  }

  function drawBanner(state) {
    const messages = {
      title: ['TIDAL DERBY', 'Cobalt Harbour  v  Ember Athletic'],
      goal: [state.eventText, 'WHAT A STRIKE'],
      half: ['HALF TIME', `${TEAMS[0].name} ${state.score[0]}  -  ${state.score[1]} ${TEAMS[1].name}`],
      full: ['FULL TIME', `${TEAMS[0].name} ${state.score[0]}  -  ${state.score[1]} ${TEAMS[1].name}`],
    };
    const entry = messages[state.phase];
    if (!entry) return;
    const w = 560;
    const h = 116;
    const x = (VIEW.width - w) / 2;
    const y = 250;
    context.globalAlpha = state.phase === 'goal' ? 0.92 : 0.86;
    context.fillStyle = '#0a1220';
    context.fillRect(x, y, w, h);
    context.strokeStyle = COLOURS.gold;
    context.lineWidth = 3;
    context.strokeRect(x, y, w, h);
    context.globalAlpha = 1;
    text(entry[0], VIEW.width / 2, y + 42, 40, COLOURS.gold, 'center', true);
    text(entry[1], VIEW.width / 2, y + 84, 20, COLOURS.text, 'center', false);
  }

  function drawControls() {
    context.globalAlpha = 0.82;
    context.fillStyle = '#0a1220';
    context.fillRect(0, VIEW.height - 26, VIEW.width, 26);
    context.globalAlpha = 1;
    text('MOVE  WASD / arrows     SPRINT  Shift     PASS  J / Space     SHOOT  K     SWITCH  Q     PAUSE  P',
      VIEW.width / 2, VIEW.height - 13, 13, COLOURS.muted, 'center', false);
  }

  /** Paint one frame: stands, pitch, goals, players, ball, scoreboard and overlays. */
  function draw(state, screen, time, crowdPhase) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = COLOURS.sky;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    crowd.draw(context, time, crowdPhase);
    drawStripes();
    drawLines();
    drawGoal(0);
    drawGoal(1);
    drawPlayers(state, time);
    drawBall(state);
    if (state.flash > 0) {
      context.globalAlpha = state.flash * 0.18;
      context.fillStyle = '#ffffff';
      context.fillRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
      context.globalAlpha = 1;
    }
    drawScoreboard(state);
    if (screen === SCREEN_TITLE || state.phase === 'goal' || state.phase === 'half' || state.phase === 'full') {
      drawBanner(state);
    }
    if (screen !== SCREEN_TITLE) drawControls();
    if (screen === SCREEN_PAUSED) {
      context.globalAlpha = 0.7;
      context.fillStyle = '#0a1220';
      context.fillRect(0, 0, VIEW.width, VIEW.height);
      context.globalAlpha = 1;
      text('PAUSED', VIEW.width / 2, VIEW.height / 2, 48, COLOURS.text, 'center', true);
      text('Press P to resume', VIEW.width / 2, VIEW.height / 2 + 50, 20, COLOURS.muted, 'center', false);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize };
}
