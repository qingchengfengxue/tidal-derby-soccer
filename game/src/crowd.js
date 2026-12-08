// The crowd in the stands: a fixed grid of coloured supporters that wave, and a
// celebration state that makes the whole stand rise when the ball crosses the line.
import { COLOURS, PITCH, VIEW } from './config.js';

export function createCrowd(random) {
  const people = [];
  const rows = 5;
  const columns = 74;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const t = column / (columns - 1);
      const band = t < 0.5 ? 0 : 1;
      const palette = band === 0
        ? ['#3a78e8', '#6aa0ff', '#dcecff']
        : ['#ef6a30', '#ffb066', '#ffe4c6'];
      people.push({
        x: 16 + t * (VIEW.width - 32),
        y: 80 + row * 9,
        colour: palette[(row + column) % palette.length],
        phase: random() * Math.PI * 2,
        band,
      });
    }
  }
  // A second, lower stand along the bottom touchline.
  const lower = [];
  for (let row = 0; row < 4; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const t = column / (columns - 1);
      const band = t < 0.5 ? 0 : 1;
      const palette = band === 0
        ? ['#3a78e8', '#6aa0ff', '#dcecff']
        : ['#ef6a30', '#ffb066', '#ffe4c6'];
      lower.push({
        x: 16 + t * (VIEW.width - 32),
        y: PITCH.bottom + 8 + row * 9,
        colour: palette[(row + column + 1) % palette.length],
        phase: random() * Math.PI * 2,
        band,
      });
    }
  }

  let cheer = 0;
  function celebrate() {
    cheer = 1;
  }
  function update(dt) {
    cheer = Math.max(0, cheer - dt * 0.5);
  }
  function draw(context, time, crowdPhase) {
    context.fillStyle = COLOURS.stand;
    context.fillRect(0, 72, VIEW.width, 44);
    context.fillRect(0, PITCH.bottom, VIEW.width, VIEW.height - PITCH.bottom);
    context.fillStyle = COLOURS.standSeat;
    for (let i = 0; i < VIEW.width; i += 22) {
      context.fillRect(i, 78, 2, 32);
      context.fillRect(i, PITCH.bottom + 6, 2, 30);
    }
    const all = [people, lower];
    for (const group of all) {
      for (let i = 0; i < group.length; i += 1) {
        const person = group[i];
        const wave = Math.sin(time * 3 + person.phase + crowdPhase) * (1.2 + cheer * 5);
        const lift = cheer * 6;
        context.fillStyle = person.colour;
        context.beginPath();
        context.arc(person.x, person.y + wave - lift, 2.6 + cheer * 0.8, 0, Math.PI * 2);
        context.fill();
      }
    }
    if (cheer > 0.02) {
      context.globalAlpha = cheer * 0.5;
      context.fillStyle = COLOURS.gold;
      for (let i = 0; i < 40; i += 1) {
        const x = (i * 97 + time * 90) % VIEW.width;
        const y = 100 + ((i * 53 + time * 140) % 520);
        context.fillRect(x, y, 3, 3);
      }
      context.globalAlpha = 1;
    }
  }
  return { draw, celebrate, update };
}
