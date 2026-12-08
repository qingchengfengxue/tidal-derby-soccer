import { VIEW } from './config.js';

const BLUE_SHADES = ['#4f86ff', '#7fb4ff', '#c9dcff', '#2f57a8', '#e8f3ff'];
const ORANGE_SHADES = ['#ff8a4c', '#ffb978', '#ffdbb8', '#c4552b', '#fff0dc'];
const FLAG_COLORS = ['#ffd257', '#69e6ff', '#ffffff', '#ff6a2b', '#2f7bff'];
const BANNER_WORDS = ['HARBOR CUP', 'TIDAL DERBY', 'COB', 'EMB'];

function buildSupporters(random) {
  const supporters = [];
  const bands = [
    { firstY: 8, rows: 7, step: 12 },
    { firstY: 636, rows: 3, step: 13 },
  ];

  for (const band of bands) {
    for (let row = 0; row < band.rows; row += 1) {
      for (let column = 0; column < 88; column += 1) {
        const x = 8 + column * 14.6 + (row % 2) * 7;
        const y = band.firstY + row * band.step;
        const team = x < VIEW.width / 2 ? 0 : 1;
        const shades = team === 0 ? BLUE_SHADES : ORANGE_SHADES;
        supporters.push({
          x,
          y,
          team,
          colour: shades[Math.floor(random() * shades.length)],
          phase: random() * Math.PI * 2,
          size: 3.4 + random() * 2.2,
          flag: random() < 0.16 ? FLAG_COLORS[Math.floor(random() * FLAG_COLORS.length)] : null,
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
    for (let i = 0; i < 170; i += 1) {
      const team = i % 2;
      confetti.push({
        x: random() * VIEW.width,
        y: instant ? random() * VIEW.height : -10 - random() * 180,
        vx: (random() - 0.5) * 70,
        vy: 60 + random() * 140,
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

  function drawBannerStrip(context, y) {
    context.fillStyle = 'rgba(4,10,18,0.86)';
    context.fillRect(0, y, VIEW.width, 17);
    context.font = '800 11px "Trebuchet MS", Arial, sans-serif';
    context.textBaseline = 'middle';

    // Fixed offsets measured from rendered pixels: whole words, clear gaps,
    // no mid-word clipping and no dependence on font fallback metrics.
    const offsets = [0, 94, 189, 238];
    const groupWidth = 300;
    for (let x = 40; x + 259 < VIEW.width; x += groupWidth) {
      BANNER_WORDS.forEach((word, index) => {
        context.fillStyle = index % 2 === 0 ? '#ffd257' : '#69e6ff';
        context.fillText(word, x + offsets[index], y + 9);
      });
      context.fillStyle = 'rgba(255,255,255,0.28)';
      context.fillRect(x + 280, y + 4, 2, 9);
    }
  }

  function drawTerraces(context, time) {
    const topGradient = context.createLinearGradient(0, 0, 0, 112);
    topGradient.addColorStop(0, '#0a1728');
    topGradient.addColorStop(1, '#1b3a63');
    context.fillStyle = topGradient;
    context.fillRect(0, 0, VIEW.width, 112);

    const bottomGradient = context.createLinearGradient(0, 628, 0, 672);
    bottomGradient.addColorStop(0, '#1b3a63');
    bottomGradient.addColorStop(1, '#0a1728');
    context.fillStyle = bottomGradient;
    context.fillRect(0, 628, VIEW.width, 44);

    context.fillStyle = 'rgba(255,255,255,0.065)';
    for (let y = 18; y < 92; y += 12) context.fillRect(0, y, VIEW.width, 2);
    for (let y = 638; y < 664; y += 12) context.fillRect(0, y, VIEW.width, 2);

    context.fillStyle = 'rgba(0,0,0,0.20)';
    context.fillRect(VIEW.width / 2 - 4, 0, 8, 112);
    context.fillRect(VIEW.width / 2 - 4, 628, 8, 44);

    // Wider team-colour sections make the stands read as a crowd at thumbnail size.
    for (let i = 0; i < 22; i += 1) {
      context.fillStyle = i % 2 === 0 ? 'rgba(47,123,255,0.30)' : 'rgba(255,106,43,0.28)';
      context.fillRect(i * 60, 0, 58, 10);
      context.fillRect(i * 60, 628, 58, 10);
    }

    if (cheer > 0.02) {
      const surge = Math.sin(time * 8) * 6;
      const leftWash = context.createLinearGradient(0, 0, VIEW.width * 0.55, 0);
      leftWash.addColorStop(0, `rgba(79,134,255,${(cheer * 0.26).toFixed(3)})`);
      leftWash.addColorStop(1, 'rgba(79,134,255,0)');
      const rightWash = context.createLinearGradient(VIEW.width, 0, VIEW.width * 0.45, 0);
      rightWash.addColorStop(0, `rgba(255,138,76,${(cheer * 0.26).toFixed(3)})`);
      rightWash.addColorStop(1, 'rgba(255,138,76,0)');
      context.fillStyle = leftWash;
      context.fillRect(0, 0, VIEW.width * 0.55, 112 + surge);
      context.fillRect(0, 628 - surge, VIEW.width * 0.55, 44 + surge);
      context.fillStyle = rightWash;
      context.fillRect(VIEW.width * 0.45, 0, VIEW.width * 0.55, 112 + surge);
      context.fillRect(VIEW.width * 0.45, 628 - surge, VIEW.width * 0.55, 44 + surge);
    }

    drawBannerStrip(context, 94);
  }

  function draw(context, time, crowdPhase = 0) {
    drawTerraces(context, time);

    for (const supporter of supporters) {
      const wave = Math.sin(time * 4.2 + supporter.phase + crowdPhase + supporter.team * 0.5);
      const lift = cheer * 16 + wave * (2.5 + cheer * 9);
      const radius = supporter.size * (1 + cheer * 0.18);
      context.fillStyle = supporter.colour;
      context.beginPath();
      context.arc(supporter.x, supporter.y - lift, radius, 0, Math.PI * 2);
      context.fill();

      if (supporter.flag) {
        context.strokeStyle = 'rgba(230,240,255,0.62)';
        context.lineWidth = 1.2;
        drawLine(context, supporter.x, supporter.y - lift - 2, supporter.x, supporter.y - lift - 16);
        context.fillStyle = supporter.flag;
        context.fillRect(supporter.x, supporter.y - lift - 16, 8, 6);
      }

      if (cheer > 0.1 && wave > 0.35) {
        context.strokeStyle = supporter.colour;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(supporter.x - 4, supporter.y - lift - 2);
        context.lineTo(supporter.x - 6, supporter.y - lift - 10);
        context.moveTo(supporter.x + 4, supporter.y - lift - 2);
        context.lineTo(supporter.x + 6, supporter.y - lift - 10);
        context.stroke();
      }
    }

    // Painted after the supporters so the advertising copy stays legible.
    drawBannerStrip(context, 655);

    for (const piece of confetti) {
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin);
      context.fillStyle = piece.colour;
      context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.65);
      context.restore();
    }
  }

  function drawLine(context, x1, y1, x2, y2) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  return { celebrate, update, draw, supporters, confetti };
}
