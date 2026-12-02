// Ember Reef — the hand-in program (Node 22, standard library only).
//
// What it does, in order:
//   1. Pre-flight: check the repository actually holds a submittable entry
//      (game/index.html, 3-4 real screenshots, LICENSE with an SPDX line,
//      a README that names the bounty, a claim file with a Solana wallet,
//      no symlinks under game/). A failure prints every problem and exits 1
//      before anything is copied, so a broken entry never ships silently.
//   2. Copy game/ and screenshots/ beside this file into /output
//      (MAKEFUN_OUTPUT_DIR outside the grader), replacing any stale copy.
//   3. Write /output/dossier.json with buildDossier from the vendored
//      make.fun library, under the scorer's caps.
//   4. Post-flight: list what /output holds and print the totals, so the
//      local run shows the entry is complete before anyone submits it.
//
// Usage:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: the dossier text budget, at most 4
// screenshots of 256 KiB each, and the game/ tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const fmt = (n: number): string => n.toLocaleString('en-US');

function isPlainFile(path: string): boolean {
  try {
    return lstatSync(path).isFile() && !lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

// Walk a directory tree the way the dossier does: every entry counted,
// symlinks refused, sizes summed. Returns [problems, entries, bytes].
function walkTree(root: string, label: string): [string[], number, number] {
  const problems: string[] = [];
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let dirents;
    try {
      dirents = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`${label}/${rel || '.'}: cannot be read`);
      continue;
    }
    for (const e of dirents) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      const full = join(root, path);
      let st;
      try {
        st = lstatSync(full);
      } catch {
        problems.push(`${label}/${path}: cannot be statted`);
        continue;
      }
      if (st.isSymbolicLink()) {
        problems.push(`${label}/${path}: symbolic links are not allowed (plain files only)`);
      } else if (st.isDirectory()) {
        stack.push(path);
      } else if (st.isFile()) {
        bytes += st.size;
        if (Buffer.byteLength(path) > 1000) problems.push(`${label}/${path}: path over 1000 bytes`);
      } else {
        problems.push(`${label}/${path}: not a plain file or directory`);
      }
    }
  }
  return [problems, entries, bytes];
}

function checkScreenshots(dir: string): string[] {
  const problems: string[] = [];
  if (!existsSync(dir)) return ['screenshots/: missing (3 or 4 PNG/JPEG screenshots, first by name is the cover)'];
  const names = readdirSync(dir)
    .filter((n) => !n.startsWith('.'))
    .sort();
  if (names.length < 3) problems.push(`screenshots/: only ${names.length} image(s), need 3 or 4`);
  if (names.length > 4) problems.push(`screenshots/: ${names.length} images, at most 4`);
  for (const name of names) {
    const full = join(dir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name}: name must be letters, digits and . _ -, not starting with . or -`);
    }
    if (!isPlainFile(full)) {
      problems.push(`screenshots/${name}: not a plain file`);
      continue;
    }
    const size = statSync(full).size;
    if (size > 262144) problems.push(`screenshots/${name}: ${fmt(size)} bytes, over the 256 KiB cap`);
    const head = readFileSync(full).subarray(0, 8);
    const isPng = head.equals(PNG_MAGIC);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name}: neither a PNG nor a JPEG`);
  }
  return problems;
}

// Every check the entry must pass before it is copied. Returns the problems.
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  const indexHtml = join(gameDir, 'index.html');
  if (!isPlainFile(indexHtml)) {
    problems.push('game/index.html: missing or not a plain file');
  } else if (statSync(indexHtml).size > 1024 * 1024) {
    problems.push(`game/index.html: ${fmt(statSync(indexHtml).size)} bytes, over the 1 MiB cap`);
  }
  if (!isPlainFile(join(here, 'vendor', 'makefun-game.ts'))) {
    problems.push('vendor/makefun-game.ts: missing (copy it unchanged from the kit)');
  }
  const [treeProblems, entries, bytes] = walkTree(gameDir, 'game');
  problems.push(...treeProblems);
  if (entries > 993) problems.push(`game/: ${fmt(entries)} files and directories, over the 993 cap`);
  if (bytes > 50331648) problems.push(`game/: ${fmt(bytes)} bytes, over the 48 MiB cap`);

  problems.push(...checkScreenshots(join(here, 'screenshots')));

  const licensePath = join(here, 'LICENSE');
  if (!isPlainFile(licensePath)) {
    problems.push('LICENSE: missing (an OSI-approved license is required)');
  } else {
    const firstLine = readFileSync(licensePath, 'utf8').split('\n')[0] ?? '';
    if (!firstLine.includes('SPDX-License-Identifier:')) {
      problems.push('LICENSE: first line must carry an SPDX-License-Identifier');
    }
  }
  const readmePath = join(here, 'README.md');
  if (!isPlainFile(readmePath)) {
    problems.push('README.md: missing');
  } else {
    const readme = readFileSync(readmePath, 'utf8');
    if (!readme.includes('make.fun/bounty/')) {
      problems.push('README.md: must carry the make.fun bounty badge links');
    }
  }
  const ownerPath = join(here, '.makefun', 'owner.json');
  if (!isPlainFile(ownerPath)) {
    problems.push('.makefun/owner.json: missing (the claim file naming the payout wallet)');
  } else {
    try {
      const owner = JSON.parse(readFileSync(ownerPath, 'utf8')) as { wallet?: unknown };
      if (typeof owner.wallet !== 'string' || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(owner.wallet)) {
        problems.push('.makefun/owner.json: wallet is not a base58 Solana address');
      }
    } catch {
      problems.push('.makefun/owner.json: not valid JSON');
    }
  }
  return problems;
}

// The output manifest: every file /output holds, in path order, with bytes.
function manifest(dir: string): { path: string; bytes: number }[] {
  const rows: { path: string; bytes: number }[] = [];
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    for (const e of readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true })) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      const full = join(dir, path);
      if (e.isDirectory()) stack.push(path);
      else if (e.isFile()) rows.push({ path, bytes: statSync(full).size });
    }
  }
  return rows.sort((a, b) => (a.path < b.path ? -1 : 1));
}

const problems = preflight();
if (problems.length > 0) {
  console.error(`main.ts: pre-flight found ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots', 'dossier.json']) {
  const target = join(out, name);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
    console.error('main.ts: re-run the pre-flight checks above; the first refusal is the one to fix.');
    process.exit(1);
  }
  throw err;
}

const rows = manifest(out);
const total = rows.reduce((sum, r) => sum + r.bytes, 0);
const gameRows = rows.filter((r) => r.path.startsWith('game/'));
const shotRows = rows.filter((r) => r.path.startsWith('screenshots/'));
// The dossier must read back as the schema buildDossier claims to write;
// a truncated or foreign dossier.json fails the gate outright.
const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8')) as { schema?: unknown };
if (dossier.schema !== 'makefun/dossier/v1') {
  console.error('main.ts: dossier.json does not read back as makefun/dossier/v1');
  process.exit(1);
}
console.log(`main.ts: wrote ${out}`);
console.log(`  game/: ${gameRows.length} file(s), ${fmt(gameRows.reduce((s, r) => s + r.bytes, 0))} bytes`);
console.log(`  screenshots/: ${shotRows.map((r) => basename(r.path)).join(', ')}`);
console.log(`  dossier.json: ${fmt(statSync(join(out, 'dossier.json')).size)} bytes`);
console.log(`  total: ${rows.length} file(s), ${fmt(total)} bytes`);
