import { cp, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Bundle the playable game, its proof screenshots and the generated dossier together.
const here = dirname(fileURLToPath(import.meta.url));
const outputDirectory = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

async function copyFolder(folderName) {
  await cp(join(here, folderName), join(outputDirectory, folderName), { recursive: true });
}

await mkdir(outputDirectory, { recursive: true });
await copyFolder('game');
await copyFolder('screenshots');

const dossierBytes = buildDossier(here, caps);
await writeFile(join(outputDirectory, 'dossier.json'), dossierBytes);
