// Generates all static HTML pages from data/*.json. Run after update-results.mjs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES, SITE } from './games.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-CA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
const shortDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-CA', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

function nextDraw(game, from = new Date()) {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  for (let i = 0; i < 8; i++) {
    const cand = new Date(d.getTime() + i * 86400000);
    if (game.drawDays.includes(cand.getUTCDay())) return cand.toISOString().slice(0, 10);
  }
}

const data = {};
for (const g of GAMES) {
  data[g.id] = JSON.parse(await readFile(path.join(ROOT, 'data', `${g.id}.json`), 'utf8'));
}
const latest = (g) => data[g.id].draws.at(-1);
const totalDraws = GAMES.reduce((s, g) => s + data[g.id].draws.length, 0);

// Fun accent colour per game (card top border + headings flair).
const GAME_COLOURS = {
  'lotto-max': '#f5b921', 'lotto-6-49': '#38bdf8', 'daily-grand': '#2dd4bf',
  'ontario-49': '#f87171', 'lottario': '#a78bfa', 'western-max': '#fb923c',
  'western-6-49': '#4ade80', 'bc-49': '#22d3ee', 'quebec-49': '#60a5fa',
  'atlantic-49': '#f472b6',
};
const ballColour = (n) => 'c' + (n % 7);

function balls(nums, bonus, game, small = false) {
  let h = nums.map((n) => `<span class="ball ${ballColour(n)}">${n}</span>`).join('');
  if (bonus != null) {
    const label = game.grand ? 'Grand' : 'Bonus';
    h += `<span class="bonus-wrap"><span class="bonus-plus" aria-hidden="true">+</span><span class="bonus-ball-col"><span class="ball ${game.grand ? 'grand' : 'bonus'}" title="${esc(game.bonusLabel)} ${bonus}">${bonus}</span><span class="ball-label bonus-label">★ ${label}</span></span></span>`;
  }
  return `<div class="balls">${h}</div>`;
}

function chips(nums, bonus, game) {
  const label = game && game.grand ? 'Grand Number' : 'Bonus';
  return nums.map((n) => `<span class="num-chip">${n}</span>`).join(' ')
    + (bonus != null ? ` <span class="num-chip bonus" title="${label} ${bonus}">★ ${bonus}</span>` : '');
}

function layout({ title, desc, canonical, body, schema }) {
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE.domain}${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE.domain}${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<link rel="stylesheet" href="/assets/style.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='46' fill='%23f5b921'/><text x='50' y='66' font-size='52' font-weight='bold' text-anchor='middle' fill='%23231a00'>7</text></svg>">
${schema ? `<script type="application/ld+json">${JSON.stringify(schema)}</script>` : ''}
<!-- AdSense: paste the AdSense script tag here after approval. -->
</head>
<body>
<header class="site"><div class="wrap">
<a class="logo" href="/">Max<span>Winning</span>Numbers</a>
<nav class="main">
<a class="game-btn" href="/lotto-max-winning-numbers/">Lotto Max</a>
<a class="game-btn" href="/lotto-6-49-winning-numbers/">Lotto 6/49</a>
<a class="game-btn" href="/daily-grand-winning-numbers/">Daily Grand</a>
<a class="game-btn" href="/#generators">🎲 Generators</a>
<a href="/about/">About</a>
<a class="tip-link" href="/tip/">☕ Tip me a coffee</a>
</nav>
</div></header>
<main><div class="wrap">
${body}
</div></main>
<footer class="site"><div class="wrap">
<nav>
<a href="/">Home</a><a href="/about/">About</a><a href="/privacy-policy/">Privacy Policy</a><a href="/contact/">Contact</a><a class="tip-link" href="/tip/">☕ Tip me a coffee</a>
</nav>
<p><strong>Unofficial site.</strong> MaxWinningNumbers.com is an independent informational website. It is not affiliated with, endorsed by, or connected to OLG, the Interprovincial Lottery Corporation, BCLC, WCLC, Loto-Québec, Atlantic Lottery, or any lottery operator. Game names are used for identification only. Always verify winning numbers with the official lottery operator before claiming a prize. We do not sell lottery tickets.</p>
<p>19+ only (18+ in some provinces). Play responsibly — lottery games are entertainment, not a way to make money. If gambling stops being fun, visit <a href="https://www.responsiblegambling.org" rel="noopener">responsiblegambling.org</a> for help.</p>
<p>© ${new Date().getFullYear()} MaxWinningNumbers.com</p>
</div></footer>
<script src="/assets/app.js" defer></script>
</body>
</html>`;
}

const adSlot = (label) => `<!-- AdSense slot: ${label} --><div class="ad-slot" aria-hidden="true">Advertisement</div>`;

function generatorBlock(game) {
  const cfg = { id: game.id, name: game.name, pick: game.pick, pool: game.pool, lines: 1, bonus: !!game.bonus, grand: !!game.grand, goldBall: !!game.goldBall };
  return `<section class="card" id="generator" data-config='${JSON.stringify(cfg)}'>
<h2>${esc(game.name)} Number Generator</h2>
<p>Fresh ${esc(game.name)} numbers that have <strong>never been drawn before</strong> — every set is checked against ${data[game.id].draws.length.toLocaleString('en-CA')} past draws in our history (${esc(game.historySince)}). Secure random selection, ${game.pick} numbers from 1 to ${game.pool}${game.grand ? ' plus a Grand Number from 1 to 7' : ''}, one fresh line at a time (a real ${game.price} ticket gives you ${game.lines} line${game.lines > 1 ? 's' : ''} — tap again for another).</p>
<div id="gen-output" aria-live="polite"><p class="meta">Loading…</p></div>
<p class="meta" id="gen-cheer"></p>
<div class="btnrow">
<button class="btn lucky" id="gen-btn" type="button">🎲 Lucky dip — generate fresh numbers</button>
<button class="btn secondary" id="gen-copy" type="button">Copy numbers</button>
</div>
<div class="tip-banner"><p>🏆 Won something with these numbers? Or just enjoying the site?</p><a class="tip-link" href="/tip/">☕ Tip me a coffee</a></div>
<p class="meta" id="gen-status">Loading draw history…</p>
<p class="meta">Honest note: excluding past winners is a preference, not an edge. Every combination is equally likely in every draw — jackpot odds are ${esc(game.odds)}.</p>
</section>`;
}

function hotCold(game) {
  const freq = new Map();
  const lastSeen = new Map();
  const draws = data[game.id].draws;
  draws.forEach(([date, nums]) => nums.forEach((n) => {
    freq.set(n, (freq.get(n) || 0) + 1);
    lastSeen.set(n, date);
  }));
  const all = Array.from({ length: game.pool }, (_, i) => i + 1);
  const hot = [...all].sort((a, b) => (freq.get(b) || 0) - (freq.get(a) || 0)).slice(0, 7);
  const cold = [...all].sort((a, b) => (freq.get(a) || 0) - (freq.get(b) || 0)).slice(0, 7);
  const overdue = [...all].sort((a, b) => (lastSeen.get(a) || '') < (lastSeen.get(b) || '') ? -1 : 1).slice(0, 7);
  const row = (label, arr, extra) => `<div><h3>${label}</h3><div class="balls">${arr.map((n) => `<span class="ball ${ballColour(n)}">${n}</span>`).join('')}</div><p class="meta">${extra(arr)}</p></div>`;
  return `<section class="card reveal"><h2>${esc(game.name)} Hot, Cold and Overdue Numbers</h2>
<p class="meta">Based on ${draws.length.toLocaleString('en-CA')} draws (${esc(game.historySince)} to ${shortDate(draws.at(-1)[0])}). Past frequency does not change future odds — every draw is independent.</p>
<div class="stats">
${row('🔥 Hot numbers', hot, (a) => a.map((n) => `${n} drawn ${freq.get(n) || 0}×`).join(' · '))}
${row('❄️ Cold numbers', cold, (a) => a.map((n) => `${n} drawn ${freq.get(n) || 0}×`).join(' · '))}
${row('⏳ Most overdue', overdue, (a) => a.map((n) => `${n} last seen ${lastSeen.get(n) ? shortDate(lastSeen.get(n)) : 'never'}`).join(' · '))}
</div></section>`;
}

function resultsTable(game, count = 50) {
  const rows = data[game.id].draws.slice(-count).reverse()
    .map(([date, nums, bonus]) => `<tr><td>${shortDate(date)}</td><td>${chips(nums, bonus, game)}</td></tr>`).join('\n');
  return `<table class="results"><thead><tr><th>Draw date</th><th>Winning numbers${game.bonus || game.grand ? ' + ' + esc(game.bonusLabel) : ''}</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function otherGames(current) {
  return `<h2>More Canadian Lottery Winning Numbers</h2><div class="grid">`
    + GAMES.filter((g) => g.id !== current.id).map((g) => {
      const [date, nums, bonus] = latest(g);
      return `<div class="game-card reveal" style="--gc:${GAME_COLOURS[g.id] || '#f5b921'}"><h3><a class="game-btn game-btn-lg" href="/${g.id}-winning-numbers/">${esc(g.name)} Winning Numbers</a></h3>
<p class="meta">Latest: ${shortDate(date)} · Draws ${esc(g.drawDaysLabel)}</p>${balls(nums, bonus, g)}
<p class="btnrow"><a class="game-btn" href="/${g.id}-generator/">🎲 ${esc(g.name)} generator</a></p></div>`;
    }).join('') + `</div>`;
}

function faqSchema(items) {
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
}

async function writePage(urlPath, html) {
  const dir = path.join(ROOT, urlPath);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, 'index.html'), html);
}

// ---- Homepage ----
{
  const cards = GAMES.map((g) => {
    const [date, nums, bonus] = latest(g);
    return `<div class="game-card reveal" style="--gc:${GAME_COLOURS[g.id] || '#f5b921'}"><span class="badge">${esc(g.region)}</span>
<h3><a class="game-btn game-btn-lg" href="/${g.id}-winning-numbers/">${esc(g.name)} Winning Numbers</a></h3>
<p class="meta">Latest draw: ${fmtDate(date)}<br>Next draw: ${fmtDate(nextDraw(g))}</p>
${balls(nums, bonus, g)}
<p class="btnrow"><a class="game-btn" href="/${g.id}-winning-numbers/">📜 Results &amp; past draws</a><a class="game-btn" href="/${g.id}-generator/">🎲 Fresh number generator</a></p></div>`;
  }).join('');
  const sparkles = Array.from({ length: 26 }, (_, i) => {
    const left = (i * 37 + 11) % 100, top = (i * 53 + 7) % 100, size = 3 + (i % 4);
    return `<span class="sparkle" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-delay:${(i % 9) * 0.35}s"></span>`;
  }).join('');
  const heroBalls = [7, 13, 21, 33, 42, 49, 52].map((n) => `<span class="ball ${ballColour(n)}">${n}</span>`).join('');
  const body = `<section class="hero">${sparkles}
<h1>🎰 Canadian Lottery Winning Numbers &amp; Fresh Number Generators</h1>
<p class="lede">Latest winning numbers for Lotto Max, Lotto 6/49, Daily Grand and provincial draws across Canada — plus generators that only give you numbers that have <strong>never won before</strong>, checked against ${totalDraws.toLocaleString('en-CA')} past draws. Fingers crossed! 🤞</p>
<div class="hero-balls" aria-hidden="true">${heroBalls}</div>
<div class="hero-cta"><a class="btn lucky" href="/lotto-max-generator/">🎲 Try the Lotto Max lucky dip</a><a class="btn secondary" href="#generators">All generators</a></div>
</section>
<section class="card lucky-day reveal"><span class="ball big-ball c0" id="lucky-number">?</span>
<div><h2>🍀 Lucky Number of the Day</h2>
<p class="meta" style="margin:0">Today is <span id="lucky-date">today</span> — and the universe picked this one. Same lucky number for everyone, fresh every morning. No promises, just vibes. ✨</p></div></section>
${adSlot('homepage-top')}
<h2>🏆 Latest Winning Numbers</h2>
<div class="grid">${cards}</div>
${adSlot('homepage-mid')}
<section class="card reveal" id="generators"><h2>🎲 How Our Fresh Number Generators Work</h2>
<p>Most generators just spit out random numbers — including sets that already won. Ours check every generated set against the complete recorded history of that game and throw out anything that has ever been drawn. Your numbers are always a combination that has never come up in real life.</p>
<p>Honest odds note: this does not improve your chance of winning. Every combination is equally likely in every draw, whether it won before or not. It's for players who simply prefer fresh, never-drawn numbers.</p>
<p class="btnrow">${GAMES.map((g) => `<a class="game-btn" href="/${g.id}-generator/">🎲 ${esc(g.name)}</a>`).join('')}</p></section>
<section class="faq reveal"><h2>Frequently Asked Questions</h2>
<details><summary>When are the winning numbers updated?</summary><p>Results are updated automatically after every draw. Lotto Max draws Tuesday and Friday, Lotto 6/49 Wednesday and Saturday, and Daily Grand Monday and Thursday, all in the evening (around 10:30 p.m. ET).</p></details>
<details><summary>Can the generator predict winning numbers?</summary><p>No. Lottery draws are random and independently audited. No generator, pattern or system can predict them. Our generator only guarantees your set has never been drawn before.</p></details>
<details><summary>Is this an official lottery site?</summary><p>No. This is an independent informational site, not affiliated with OLG or any lottery corporation. Always verify numbers with the official operator.</p></details>
</section>`;
  await writeFile(path.join(ROOT, 'index.html'), layout({
    title: 'Canadian Lottery Winning Numbers & Fresh Number Generators | MaxWinningNumbers',
    desc: 'Latest Lotto Max, Lotto 6/49, Daily Grand and provincial winning numbers, past results, hot/cold stats and generators that never repeat a past winning set.',
    canonical: '/', body,
    schema: faqSchema([
      ['When are the winning numbers updated?', 'Results are updated automatically after every draw. Lotto Max draws Tuesday and Friday, Lotto 6/49 Wednesday and Saturday, Daily Grand Monday and Thursday, around 10:30 p.m. ET.'],
      ['Can the generator predict winning numbers?', 'No. Lottery draws are random and independently audited. Our generator only guarantees your set has never been drawn before.'],
    ]),
  }));
}

// ---- Per-game pages ----
for (const game of GAMES) {
  const [date, nums, bonus] = latest(game);
  const count = data[game.id].draws.length;
  const faqs = [
    [`What were the last ${game.name} winning numbers?`, `The latest ${game.name} draw was ${fmtDate(date)}: ${nums.join(', ')}${bonus != null ? ` with ${game.bonusLabel} ${bonus}` : ''}.`],
    [`When is the next ${game.name} draw?`, `${game.name} draws are held every ${game.drawDaysLabel} evening, around 10:30 p.m. ET. The next draw is ${fmtDate(nextDraw(game))}.`],
    [`How do you play ${game.name}?`, game.howTo],
    [`What are the odds of winning ${game.name}?`, `Jackpot odds are ${game.odds}. Every combination has the same chance in every draw.`],
  ];
  const body = `<p class="meta"><a href="/">Home</a> › ${esc(game.name)}</p>
<h1>${esc(game.name)} Winning Numbers</h1>
<p class="lede">Latest ${esc(game.name)} results, past winning numbers, hot and cold stats, and a fresh number generator that never repeats a past winner.</p>
<section class="card reveal"><h2>🏆 Latest ${esc(game.name)} Draw — ${fmtDate(date)}</h2>
${balls(nums, bonus, game)}
<p class="meta">Next draw: <strong>${fmtDate(nextDraw(game))}</strong> (evening, ~10:30 p.m. ET) · Draws every ${esc(game.drawDaysLabel)} · ${game.price} per play</p>
<p>${esc(game.jackpot)}</p></section>
${adSlot(game.id + '-top')}
${generatorBlock(game)}
${adSlot(game.id + '-mid')}
<section class="card reveal"><h2>📜 Past ${esc(game.name)} Winning Numbers</h2>
<p class="meta">Most recent 50 draws. Full history: ${count.toLocaleString('en-CA')} draws, ${esc(game.historySince)} to ${shortDate(date)}${game.partial ? ' (archive coverage — earlier draws are not in our records)' : ''}. Machine-readable history: <a href="/data/${game.id}.json">/data/${game.id}.json</a>.</p>
${resultsTable(game)}</section>
${hotCold(game)}
<section class="card"><h2>How to Play ${esc(game.name)}</h2><p>${esc(game.howTo)}</p>
<p><strong>Jackpot odds:</strong> ${esc(game.odds)}. <strong>Operator:</strong> ${esc(game.operator)}.</p></section>
<section class="faq"><h2>${esc(game.name)} FAQ</h2>
${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
${otherGames(game)}`;
  await writePage(`${game.id}-winning-numbers`, layout({
    title: `${game.name} Winning Numbers — Latest Results & Past Draws`,
    desc: `Latest ${game.name} winning numbers (${shortDate(date)}: ${nums.join(', ')}${bonus != null ? ' + ' + game.bonusLabel + ' ' + bonus : ''}), past results, hot/cold numbers and a fresh number generator.`,
    canonical: `/${game.id}-winning-numbers/`, body, schema: faqSchema(faqs),
  }));

  const genBody = `<p class="meta"><a href="/">Home</a> › <a href="/${game.id}-winning-numbers/">${esc(game.name)} Winning Numbers</a> › Generator</p>
<h1>${esc(game.name)} Number Generator — Fresh Numbers That Never Won</h1>
<p class="lede">Generate ${esc(game.name)} numbers checked against all ${count.toLocaleString('en-CA')} recorded draws. If a set has ever won before, it's thrown out and redrawn.</p>
${generatorBlock(game)}
${adSlot(game.id + '-gen')}
<section class="card"><h2>Latest ${esc(game.name)} Winning Numbers</h2>
<p class="meta">${fmtDate(date)} · Next draw ${fmtDate(nextDraw(game))}</p>
${balls(nums, bonus, game)}
<p class="btnrow"><a class="game-btn" href="/${game.id}-winning-numbers/">📜 Past ${esc(game.name)} results, hot/cold stats &amp; how to play</a></p></section>
${otherGames(game)}`;
  await writePage(`${game.id}-generator`, layout({
    title: `${game.name} Number Generator — Fresh Numbers That Never Won Before`,
    desc: `Free ${game.name} number generator. Secure random ${game.pick}/${game.pool} picks checked against ${count.toLocaleString('en-CA')} past draws so your numbers have never won before.`,
    canonical: `/${game.id}-generator/`, body: genBody,
  }));
}

// ---- Static pages ----
await writePage('about', layout({
  title: 'About MaxWinningNumbers.com',
  desc: 'About MaxWinningNumbers.com — independent Canadian lottery results and fresh number generators that never repeat a past winning set.',
  canonical: '/about/',
  body: `<h1>About MaxWinningNumbers.com</h1>
<p>MaxWinningNumbers.com is an independent Canadian lottery information site. We publish the latest winning numbers, past results and number statistics for Canada's national and provincial draw games, and we build generators with one rule: <strong>never give you a set of numbers that has already won</strong>.</p>
<p>Our history files cover ${totalDraws.toLocaleString('en-CA')} draws across 10 games — Lotto 6/49 back to its first draw in 1982, Lotto Max back to 2009, and more. Results update automatically after every draw.</p>
<p>We are not a lottery operator, we don't sell tickets, and we can't predict draws — nobody can. Draws are random and independently audited. Excluding past winners is a preference for players who like fresh numbers; it does not change the odds.</p>
<p>This site is not affiliated with OLG, the Interprovincial Lottery Corporation, BCLC, WCLC, Loto-Québec or Atlantic Lottery. Always verify winning numbers with the official operator.</p>`,
}));

await writePage('privacy-policy', layout({
  title: 'Privacy Policy | MaxWinningNumbers.com',
  desc: 'Privacy policy for MaxWinningNumbers.com.',
  canonical: '/privacy-policy/',
  body: `<h1>Privacy Policy</h1>
<p class="meta">Last updated: ${shortDate(new Date().toISOString().slice(0, 10))}</p>
<h2>What we collect</h2>
<p>MaxWinningNumbers.com does not require an account and does not ask for personal information to use the results pages or generators. Numbers you generate are created in your browser and are not sent to us.</p>
<h2>Cookies and advertising</h2>
<p>We may use Google AdSense to show ads. Google and its partners may use cookies to serve ads based on your visits to this and other websites. You can opt out of personalized advertising at <a href="https://www.google.com/settings/ads" rel="noopener">Google Ads Settings</a>. We may also use privacy-respecting analytics to count page views in aggregate.</p>
<h2>Third-party links</h2>
<p>Links to lottery operators and responsible-gambling resources go to third-party sites with their own privacy policies.</p>
<h2>Contact</h2>
<p>Questions about this policy: see our <a href="/contact/">contact page</a>.</p>`,
}));

await writePage('contact', layout({
  title: 'Contact | MaxWinningNumbers.com',
  desc: 'Contact MaxWinningNumbers.com.',
  canonical: '/contact/',
  body: `<h1>Contact</h1>
<p>Found an error in a result, or have a suggestion? Email us at <a href="mailto:hello@maxwinningnumbers.com">hello@maxwinningnumbers.com</a>.</p>
<p class="meta">Please note: we cannot check tickets, pay prizes, or help with lottery accounts. For those, contact the lottery operator that sold your ticket (OLG, BCLC, WCLC, Loto-Québec or Atlantic Lottery).</p>`,
}));

// ---- Tip page ----
// TIP LINKS: Ansh has no tip account yet. When he creates one, replace the
// href="#" placeholders below with his real URLs (Buy Me a Coffee / Ko-fi /
// PayPal.me) and remove the data-tip-placeholder attributes + "coming soon"
// notes, then rebuild. Do not invent an account URL.
await writePage('tip', layout({
  title: 'Won Something? Tip Me a Coffee ☕ | MaxWinningNumbers.com',
  desc: 'If MaxWinningNumbers.com helped you win — or you just enjoy the fresh numbers — buy the site a coffee. Thank you!',
  canonical: '/tip/',
  body: `<div class="coffee-hero"><span class="cup" aria-hidden="true">☕</span>
<h1>Won something? Tip me a coffee!</h1>
<p class="lede">If our fresh numbers helped you win — a jackpot, a free play, even just bragging rights — or you simply enjoy checking results here, you can say thanks with a coffee. It keeps the site free, fast and ad-light for everyone. 💛</p></div>
<div class="tip-options">
<div class="tip-card reveal"><span class="emoji" aria-hidden="true">☕</span><h3>Buy Me a Coffee</h3>
<p class="meta">The classic. One coffee, no account needed, takes 30 seconds.</p>
<!-- TODO(Ansh): replace href="#" with your buymeacoffee.com link -->
<a class="btn lucky" href="#" data-tip-placeholder="buymeacoffee" rel="noopener">☕ Buy me a coffee</a>
<span class="soon">Link coming soon — setting this up!</span></div>
<div class="tip-card reveal"><span class="emoji" aria-hidden="true">🍵</span><h3>Ko-fi</h3>
<p class="meta">Prefer Ko-fi? Same idea — a small tip, big smile.</p>
<!-- TODO(Ansh): replace href="#" with your ko-fi.com link -->
<a class="btn lucky" href="#" data-tip-placeholder="kofi" rel="noopener">🍵 Tip on Ko-fi</a>
<span class="soon">Link coming soon — setting this up!</span></div>
<div class="tip-card reveal"><span class="emoji" aria-hidden="true">💸</span><h3>PayPal</h3>
<p class="meta">Old school? A PayPal.me tip works just as well.</p>
<!-- TODO(Ansh): replace href="#" with your paypal.me link -->
<a class="btn lucky" href="#" data-tip-placeholder="paypal" rel="noopener">💸 Tip via PayPal</a>
<span class="soon">Link coming soon — setting this up!</span></div>
</div>
<section class="card reveal"><h2>🙏 Thank you, truly</h2>
<p>This site is a one-person project from Cornwall, Ontario. Every coffee goes toward keeping the results updated, the generators fresh, and the hosting bills paid — so the next person checking their numbers at 10:31 p.m. gets them fast and free.</p>
<p class="meta">Tips are completely optional and never buy better numbers — the generator treats everyone the same, and every combination is equally likely. 19+ (18+ in some provinces). Play responsibly: if gambling stops being fun, visit <a href="https://www.responsiblegambling.org" rel="noopener">responsiblegambling.org</a>.</p>
<p><a href="/lotto-max-generator/">🎲 Back to the lucky dip</a> · <a href="/">Latest winning numbers</a></p></section>`,
}));

await writeFile(path.join(ROOT, '404.html'), layout({
  title: 'Page Not Found | MaxWinningNumbers.com',
  desc: 'The page you are looking for does not exist.',
  canonical: '/404.html',
  body: `<h1>Page not found</h1><p>That page doesn't exist. Try the <a href="/">homepage</a> for the latest winning numbers.</p>`,
}));

// ---- sitemap + robots + ads.txt ----
const urls = ['/', '/about/', '/privacy-policy/', '/contact/', '/tip/',
  ...GAMES.flatMap((g) => [`/${g.id}-winning-numbers/`, `/${g.id}-generator/`])];
await writeFile(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + urls.map((u) => `<url><loc>${SITE.domain}${u}</loc><changefreq>${u === '/' || u.includes('winning-numbers') ? 'daily' : 'weekly'}</changefreq></url>`).join('\n')
  + `\n</urlset>\n`);
await writeFile(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.domain}/sitemap.xml\n`);
await writeFile(path.join(ROOT, 'ads.txt'), `# Add your Google AdSense publisher line here after approval, e.g.:\n# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${urls.length} pages. Total draws across games: ${totalDraws}`);
