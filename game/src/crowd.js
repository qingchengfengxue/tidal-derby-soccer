import { HUD, PITCH, VIEW } from './config.js';

const BLUE_SHADES = ['#4f86ff', '#7fb4ff', '#c9dcff', '#2f57a8', '#e8f3ff', '#69e6ff'];
const ORANGE_SHADES = ['#ff8a4c', '#ffb978', '#ffdbb8', '#c4552b', '#fff0dc', '#ffd257'];
const NEUTRAL_SHADES = ['#f4f7ff', '#aab8cc', '#ffd257', '#69e6ff'];
const FLAG_COLORS = ['#ffd257', '#69e6ff', '#ffffff', '#ff6a2b', '#2f7bff'];
const BANNER_WORDS = ['HARBOR CUP', 'TIDAL DERBY', 'COB', 'EMB'];

function buildSupporters(random) {
  const supporters = [];
  const zones = [
    // Packed main stand above the pitch.
    { kind: 'top', columns: 101, rows: 4, firstX: 6, firstY: 90, stepX: 12.6, stepY: 9.4 },
    // Lower tier behind the far touchline.
    { kind: 'bottom', columns: 101, rows: 2, firstX: 6, firstY: 620, stepX: 12.6, stepY: 10 },
    // Two side terraces turn the rectangle into a stadium bowl.
    { kind: 'left', columns: 6, rows: 38, firstX: 8, firstY: PITCH.top + 5, stepX: 13, stepY: 12.6 },
    { kind: 'right', columns: 6, rows: 38, firstX: 1192, firstY: PITCH.top + 5, stepX: 13, stepY: 12.6 },
  ];

  for (const zone of zones) {
    for (let row = 0; row < zone.rows; row += 1) {
      for (let column = 0; column < zone.columns; column += 1) {
        const x = zone.firstX + column * zone.stepX + (row % 2) * 3.2;
        const y = zone.firstY + row * zone.stepY;
        let team = x < VIEW.width / 2 ? 0 : 1;
        if (zone.kind === 'left') team = 0;
        if (zone.kind === 'right') team = 1;
        if (random() < 0.14) team = random() < 0.5 ? 0 : 1;
        const shades = team === 0 ? BLUE_SHADES : ORANGE_SHADES;
        const colour = random() < 0.08
          ? NEUTRAL_SHADES[Math.floor(random() * NEUTRAL_SHADES.length)]
          : shades[Math.floor(random() * shades.length)];
        supporters.push({
          x,
          y,
          team,
          colour,
          phase: random() * Math.PI * 2,
          size: 3.2 + random() * 1.8,
          flag: random() < 0.12 ? FLAG_COLORS[Math.floor(random() * FLAG_COLORS.length)] : null,
        });
      }
    }
  }
  return supporters;
}

export function createCrowd(random) {
  const supporters = buildSupporters(random);
  const confetti = [];
  let cheer = 0;

  function celebrate(instant = false) {
    cheer = 1;
    for (let i = 0; i < 190; i += 1) {
      const team = i % 2;
      confetti.push({
        x: random() * VIEW.width,
        y: instant ? 90 + random() * (PITCH.bottom - 90) : -10 - random() * 120,
        vx: (random() - 0.5) * 80,
        vy: 60 + random() * 150,
        size: 3 + random() * 5,
        spin: random() * Math.PI,
        spinRate: (random() - 0.5) * 9,
        colour: team === 0 ? BLUE_SHADES[i % BLUE_SHADES.length] : ORANGE_SHADES[i % ORANGE_SHADES.length],
      });
    }
  }

  function update(dt) {
    cheer = Math.max(0, cheer - dt * 0.32);
    for (let i = confetti.length - 1; i >= 0; i -= 1) {
      const piece = confetti[i];
      piece.vy += 210 * dt;
      piece.x += (piece.vx + Math.sin(piece.y * 0.02) * 18) * dt;
      piece.y += piece.vy * dt;
      piece.spin += piece.spinRate * dt;
      if (piece.y > VIEW.height + 20) confetti.splice(i, 1);
    }
  }

  function drawLine(context, x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawBannerStrip(context, y, height = 8) {
    context.fillStyle = 'rgba(4,10,18,0.90)';
    context.fillRect(0, y, VIEW.width, height);
    context.font = '800 8.5px "Trebuchet MS", Arial, sans-serif';
    context.textBaseline = 'middle';
    const offsets = [0, 68, 136, 170];
    const groupWidth = 224;
    for (let x = 18; x + 204 < VIEW.width; x += groupWidth) {
      BANNER_WORDS.forEach((word, index) => {
        context.fillStyle = index % 2 === 0 ? '#ffd257' : '#69e6ff';
        context.fillText(word, x + offsets[index], y + height / 2 + 0.5);
      });
      context.fillStyle = 'rgba(255,255,255,0.22)';
      context.fillRect(x + 207, y + 2, 1, height - 4);
    }
  }

  function drawStands(context, time, crowdPhase = 0) {
    // Stadium shell: four terraces around the inset pitch.
    const topGradient = context.createLinearGradient(0, HUD.scoreHeight, 0, PITCH.top);
    topGradient.addColorStop(0, '#0a1728');
    topGradient.addColorStop(1, '#1b3a63');
    context.fillStyle = topGradient;
    context.fillRect(0, HUD.scoreHeight, VIEW.width, PITCH.top - HUD.scoreHeight);

    const bottomGradient = context.createLinearGradient(0, PITCH.bottom, 0, HUD.dataTop);
    bottomGradient.addColorStop(0, '#1b3a63');
    bottomGradient.addColorStop(1, '#0a1728');
    context.fillStyle = bottomGradient;
    context.fillRect(0, PITCH.bottom, VIEW.width, HUD.dataTop - PITCH.bottom);

    context.fillStyle = '#122944';
    context.fillRect(0, PITCH.top, PITCH.left, PITCH.height);
    context.fillRect(PITCH.right, PITCH.top, VIEW.width - PITCH.right, PITCH.height);

    // Tier steps, visible as thin horizontal/dark bands at thumbnail scale.
    context.fillStyle = 'rgba(255,255,255,0.055)';
    for (let y = HUD.scoreHeight + 9; y < PITCH.top - 4; y += 9) context.fillRect(0, y, VIEW.width, 1);
    for (let y = PITCH.bottom + 5; y < HUD.dataTop - 2; y += 8) context.fillRect(0, y, VIEW.width, 1);
    for (let x = 10; x < PITCH.left; x += 12) context.fillRect(x, PITCH.top, 1, PITCH.height);
    for (let x = PITCH.right + 10; x < VIEW.width; x += 12) context.fillRect(x, PITCH.top, 1, PITCH.height);

    // Broad team-colour blocks make the two ends immediately distinguishable.
    for (let i = 0; i < 22; i += 1) {
      context.fillStyle = i % 2 === 0 ? 'rgba(47,123,255,0.26)' : 'rgba(255,90,54,0.24)';
      context.fillRect(i * 60, HUD.scoreHeight, 58, 5);
      context.fillRect(i * 60, HUD.dataTop - 5, 58, 5);
    }

    if (cheer > 0.02) {
      const surge = Math.sin(time * 8) * 4;
      const leftWash = context.createLinearGradient(0, 0, VIEW.width * 0.55, 0);
      leftWash.addColorStop(0, `rgba(79,134,255,${(cheer * 0.30).toFixed(3)})`);
      leftWash.addColorStop(1, 'rgba(79,134,255,0)');
      const rightWash = context.createLinearGradient(VIEW.width, 0, VIEW.width * 0.45, 0);
      rightWash.addColorStop(0, `rgba(255,138,76,${(cheer * 0.30).toFixed(3)})`);
      rightWash.addColorStop(1, 'rgba(255,138,76,0)');
      context.fillStyle = leftWash;
      context.fillRect(0, HUD.scoreHeight, VIEW.width * 0.55, PITCH.top - HUD.scoreHeight + surge);
      context.fillRect(0, PITCH.bottom - surge, VIEW.width * 0.55, HUD.dataTop - PITCH.bottom + surge);
      context.fillStyle = rightWash;
      context.fillRect(VIEW.width * 0.45, HUD.scoreHeight, VIEW.width * 0.55, PITCH.top - HUD.scoreHeight + surge);
      context.fillRect(VIEW.width * 0.45, PITCH.bottom - surge, VIEW.width * 0.55, HUD.dataTop - PITCH.bottom + surge);
    }

    for (const supporter of supporters) {
      const wave = Math.sin(time * 4.2 + supporter.phase + crowdPhase + supporter.team * 0.5);
      const lift = cheer * 12 + wave * (1.8 + cheer * 8);
      const y = supporter.y - lift;
      context.fillStyle = supporter.colour;
      // Square body plus a pale head reads as a person even at 640x360.
      context.fillRect(supporter.x - supporter.size / 2, y, supporter.size, supporter.size * 1.25);
      context.fillStyle = supporter.team === 0 ? '#ffe3cd' : '#f6d2b4';
      context.fillRect(supporter.x - 1, y - 2.4, 2, 2.4);

      if (supporter.flag) {
        context.strokeStyle = 'rgba(230,240,255,0.55)';
        context.lineWidth = 1;
        drawLine(context, supporter.x, y - 2, supporter.x, y - 13);
        context.fillStyle = supporter.flag;
        context.fillRect(supporter.x, y - 13, 7, 5);
      }
      if (cheer > 0.1 && wave > 0.35) {
        context.strokeStyle = supporter.colour;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(supporter.x - 3, y + 1);
        context.lineTo(supporter.x - 5, y - 7);
        context.moveTo(supporter.x + 3, y + 1);
        context.lineTo(supporter.x + 5, y - 7);
        context.stroke();
      }
    }

    drawBannerStrip(context, PITCH.top - 8, 8);
    drawBannerStrip(context, HUD.dataTop - 8, 8);
  }

  function drawConfetti(context) {
    for (const piece of confetti) {
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin);
      context.fillStyle = piece.colour;
      context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.65);
      context.restore();
    }
  }

  return { celebrate, update, draw: drawStands, drawStands, drawConfetti, supporters, confetti };
}
