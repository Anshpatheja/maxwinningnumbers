// Fetches latest draw history from the Lottizen Hugging Face dataset,
// validates rows, and merges new draws into data/<game>.json.
// Existing draws are never removed. Run: node scripts/update-results.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES, HF_BASE } from './games.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');

function parseCsv(text, game) {
  const lines = text.trim().split(/\r?\n/);
  const header = lines[0].split(',');
  const dateIdx = header.indexOf('draw_date');
  const bonusIdx = header.indexOf(game.grand ? 'grand_number' : 'bonus');
  const numIdx = header.map((h, i) => (/^n\d+$/.test(h) ? i : -1)).filter((i) => i >= 0);
  const draws = [];
  let rejected = 0;
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const cols = line.split(',');
    const date = cols[dateIdx];
    const nums = numIdx.map((i) => parseInt(cols[i], 10));
    const bonus = bonusIdx >= 0 ? parseInt(cols[bonusIdx], 10) : null;
    if (!validDraw(date, nums, bonus, game)) { rejected++; continue; }
    draws.push([date, nums.sort((a, b) => a - b), bonus]);
  }
  return { draws, rejected };
}

function validDraw(date, nums, bonus, game) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return false;
  if (date > new Date().toISOString().slice(0, 10)) return false;
  if (nums.length !== game.pick) return false;
  if (nums.some((n) => !Number.isInteger(n) || n < 1 || n > 52)) return false;
  if (new Set(nums).size !== nums.length) return false;
  if (game.grand) return Number.isInteger(bonus) && bonus >= 1 && bonus <= 7;
  if (game.bonus) return Number.isInteger(bonus) && bonus >= 1 && bonus <= 52 && !nums.includes(bonus);
  return true;
}

async function loadExisting(game) {
  const file = path.join(DATA_DIR, `${game.id}.json`);
  if (!existsSync(file)) return { game: game.id, draws: [] };
  return JSON.parse(await readFile(file, 'utf8'));
}

await mkdir(DATA_DIR, { recursive: true });
let totalAdded = 0;
for (const game of GAMES) {
  const existing = await loadExisting(game);
  const byDate = new Map(existing.draws.map((d) => [d[0], d]));
  let fetched = 0, rejected = 0, added = 0;
  try {
    const res = await fetch(HF_BASE + game.csv, { redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const parsed = parseCsv(await res.text(), game);
    fetched = parsed.draws.length; rejected = parsed.rejected;
    for (const d of parsed.draws) {
      if (!byDate.has(d[0])) { byDate.set(d[0], d); added++; }
    }
  } catch (err) {
    console.error(`${game.id}: fetch failed (${err.message}) — keeping existing ${byDate.size} draws`);
  }
  const draws = [...byDate.values()].sort((a, b) => a[0].localeCompare(b[0]));
  const out = { game: game.id, updated: new Date().toISOString(), draws };
  await writeFile(path.join(DATA_DIR, `${game.id}.json`), JSON.stringify(out));
  totalAdded += added;
  console.log(`${game.id}: ${draws.length} draws (${draws[0]?.[0]} → ${draws.at(-1)?.[0]}), fetched ${fetched}, added ${added}, rejected ${rejected}`);
}
console.log(`Done. ${totalAdded} new draws merged.`);
