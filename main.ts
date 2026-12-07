// Coal City Derby — the hand-in program (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ to /output
// and writes /output/dossier.json, the summary the judge reads, with
// the vendored make.fun library. No network, no install, no build.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (gate.json): only text_max_bytes shapes the
// bytes; the rest refuse an entry the scorer would refuse — more than
// 4 screenshots or one over 256 KiB, more than 993 entries in game/
// or 48 MiB of game files, a game path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function countTree(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const name of readdirSync(current)) {
      const path = join(current, name);
      const st = statSync(path);
      entries++;
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
    }
  }
  return { entries, bytes };
}

function describeInput(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const tree = countTree(gameDir);
  if (tree.entries > caps.game_max_files!) {
    problems.push(`game/ holds ${tree.entries} files and directories (max ${caps.game_max_files})`);
  }
  if (tree.bytes > caps.game_max_bytes!) {
    problems.push(`game/'s files come to ${tree.bytes} bytes (max ${caps.game_max_bytes})`);
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds the game\'s screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) problems.push(`screenshots/ has ${shots.length} files (max 4): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
    }
  }
  return problems;
}

function listShots(): string[] {
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) return [];
  return readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = listShots();
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (game/ + ${shots.length} screenshot${shots.length === 1 ? '' : 's'}: ${shots.join(', ')})`);
} catch (err) {
  if (err instanceof DossierError) {
    const found = describeInput();
    const lines = [
      'main.ts: no dossier.json written: buildDossier refuses this entry',
      ...found.map((line) => `  dossier: ${line}`),
      `(buildDossier stopped at the first it met: ${err.message})`,
    ];
    console.error(lines.join('\n'));
    process.exitCode = 1;
  } else {
    throw err;
  }
}
