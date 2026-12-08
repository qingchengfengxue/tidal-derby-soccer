import { VIEW } from './config.js';

const BLUE_SHADES = ['#5b8def', '#8db7ff', '#c9dcff', '#2f57a8'];
const ORANGE_SHADES = ['#ff9a63', '#ffc08a', '#ffdbb8', '#c4552b'];

function buildSupporters(random) {
  const supporters = [];
  const bands = [
    { firstY: 10, rows: 4, step: 22 },
    { firstY: 684, rows: 2, step: 20 },
  ];

  for (const band of bands) {
    for (let row = 0; row < band.rows; row += 1) {
      for (let column = 0; column < 66; column += 1) {
        const x = 12 + column * 19.4 + (row % 2) * 8;
        const y = band.firstY + row * band.step;
        const team = x < VIEW.width / 2 ? 0 : 1;
        const shades = team === 0 ? BLUE_SHADES : ORANGE_SHADES;
        supporters.push({
          x,
          y,
          team,
          colour: shades[Math.floor(random() * shades.length)],
          phase: random() * Math.PI * 2,
          size: 3 + random() * 2,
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

  function celebrate() {
    cheer = 1;
    for (let i = 0; i < 110; i += 1) {
      const team = i % 2;
      confetti.push({
        x: random() * VIEW.width,
        y: -10 - random() * 160,
        vx: (random() - 0.5) * 60,
        vy: 70 + random() * 130,
        size: 3 + random() * 4,
        spin: random() * Math.PI,
        spinRate: (random() - 0.5) * 8,
        colour: team === 0 ? BLUE_SHADES[i % 4] : ORANGE_SHADES[i % 4],
      });
    }
  }

  function update(dt) {
    cheer = Math.max(0, cheer - dt * 0.42);
    for (let i = confetti.length - 1; i >= 0; i -= 1) {
      const piece = confetti[i];
      piece.vy += 210 * dt;
      piece.x += (piece.vx + Math.sin(piece.y * 0.02) * 18) * dt;
      piece.y += piece.vy * dt;
      piece.spin += piece.spinRate * dt;
      if (piece.y > VIEW.height + 20) confetti.splice(i, 1);
    }
  }

  function drawTerraces(context) {
    context.fillStyle = '#0b1521';
    context.fillRect(0, 0, VIEW.width, 110);
    context.fillRect(0, 674, VIEW.width, 46);
    context.fillStyle = 'rgba(255,255,255,0.05)';
    for (let y = 24; y < 110; y += 22) context.fillRect(0, y, VIEW.width, 2);
    for (let y = 694; y < 720; y += 20) context.fillRect(0, y, VIEW.width, 2);
    context.fillStyle = 'rgba(0,0,0,0.15)';
    context.fillRect(VIEW.width / 2 - 3, 0, 6, 110);
    context.fillRect(VIEW.width / 2 - 3, 674, 6, 46);
  }

  function draw(context, time, crowdPhase = 0) {
    drawTerraces(context);

    for (const supporter of supporters) {
      const wave = Math.sin(time * 4.2 + supporter.phase + crowdPhase + supporter.team * 0.5);
      const lift = cheer * 13 + wave * (2 + cheer * 7);
      context.fillStyle = supporter.colour;
      context.beginPath();
      context.arc(supporter.x, supporter.y - lift, supporter.size, 0, Math.PI * 2);
      context.fill();

      if (cheer > 0.12 && wave > 0.55) {
        context.strokeStyle = supporter.colour;
        context.lineWidth = 1.6;
        context.beginPath();
        context.moveTo(supporter.x - 3, supporter.y - lift - 2);
        context.lineTo(supporter.x - 5, supporter.y - lift - 8);
        context.moveTo(supporter.x + 3, supporter.y - lift - 2);
        context.lineTo(supporter.x + 5, supporter.y - lift - 8);
        context.stroke();
      }
    }

    for (const piece of confetti) {
      context.save();
      context.translate(piece.x, piece.y);
      context.rotate(piece.spin);
      context.fillStyle = piece.colour;
      context.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size * 0.6);
      context.restore();
    }
  }

  return { celebrate, update, draw, supporters, confetti };
}
