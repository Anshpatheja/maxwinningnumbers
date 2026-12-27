// Generates all static HTML pages from data/*.json. Run after update-results.mjs.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES, SITE } from './games.mjs';
import { GUIDES } from './guides.mjs';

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
  const schemas = schema ? (Array.isArray(schema) ? schema : [schema]) : [];
  return `<!DOCTYPE html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${SITE.domain}${canonical}">
<link rel="alternate" hreflang="en-CA" href="${SITE.domain}${canonical}">
<link rel="alternate" hreflang="x-default" href="${SITE.domain}${canonical}">
<meta name="theme-color" content="#0b1020">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE.domain}${canonical}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:locale" content="en_CA">
<meta property="og:image" content="${SITE.domain}/assets/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="MaxWinningNumbers.com — Canadian lottery winning numbers">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${SITE.domain}/assets/og-image.png">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/assets/style.css">
${schemas.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join('\n')}
<!-- TODO(Ansh) Google Search Console: Domain property + DNS TXT in Cloudflare is preferred (no tag needed). If using URL-prefix instead, paste the verification meta tag here. -->
<!-- TODO(Ansh) Analytics: either enable Cloudflare Web Analytics in the Cloudflare dashboard (no code needed), or paste your GA4 gtag.js snippet here with your real Measurement ID. Do not invent an ID. -->
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1891085424038502" crossorigin="anonymous"></script>
</head>
<body>
<header class="site"><div class="wrap">
<a class="logo" href="/">Max<span>Winning</span>Numbers</a>
<nav class="main">
<a class="game-btn" href="/lotto-max-winning-numbers/">Lotto Max</a>
<a class="game-btn" href="/lotto-6-49-winning-numbers/">Lotto 6/49</a>
<a class="game-btn" href="/daily-grand-winning-numbers/">Daily Grand</a>
<a class="game-btn" href="/generators/">🎲 Generators</a>
<a class="game-btn" href="/guides/">📚 Guides</a>
<a href="/about/">About</a>
<a class="tip-link" href="/tip/">☕ Tip me a coffee</a>
</nav>
</div></header>
<main><div class="wrap">
${body}
</div></main>
<footer class="site"><div class="wrap">
<nav>
<a href="/">Home</a><a href="/generators/">Generators</a><a href="/guides/">Guides</a><a href="/about/">About</a><a href="/privacy-policy/">Privacy Policy</a><a href="/terms/">Terms &amp; Responsible Play</a><a href="/contact/">Contact</a><a class="tip-link" href="/tip/">☕ Tip me a coffee</a>
</nav>
<p><strong>Unofficial site.</strong> MaxWinningNumbers.com is an independent informational website. It is not affiliated with, endorsed by, or connected to OLG, the Interprovincial Lottery Corporation, BCLC, WCLC, Loto-Québec, Atlantic Lottery, or any lottery operator. Game names are used for identification only. Always verify winning numbers with the official lottery operator before claiming a prize. We do not sell lottery tickets.</p>
<p>19+ only (18+ in some provinces). Play responsibly — lottery games are entertainment, not a way to make money. If gambling stops being fun, visit <a href="https://www.responsiblegambling.org" rel="noopener">responsiblegambling.org</a> for help.</p>
<p>© ${new Date().getFullYear()} MaxWinningNumbers.com</p>
</div></footer>
<div id="cookie-note" class="cookie-note" hidden><p>🍪 We use cookies for ads and analytics to keep this site free. See our <a href="/privacy-policy/">Privacy Policy</a>.</p><button class="btn secondary" id="cookie-ok" type="button">Got it</button></div>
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

const orgSchema = {
  '@context': 'https://schema.org', '@type': 'Organization', name: SITE.name,
  url: SITE.domain + '/', logo: SITE.domain + '/assets/icon-512.png',
  description: 'Independent Canadian lottery winning numbers, past results and fresh number generators that never repeat a past winning set.',
};
const websiteSchema = {
  '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name,
  url: SITE.domain + '/', inLanguage: 'en-CA', publisher: { '@type': 'Organization', name: SITE.name },
};
function breadcrumbSchema(crumbs) {
  return {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE.domain + url })),
  };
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
<div class="hero-cta"><a class="btn lucky" href="/lotto-max-generator/">🎲 Try the Lotto Max lucky dip</a><a class="btn secondary" href="/generators/">All generators</a></div>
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
<section class="card reveal"><h2>📚 Lottery Guides: How the Games Actually Work</h2>
<p>New to Canadian lottery games, or curious what the Gold Ball Draw really is? Our guides explain each game in plain English — formats, draw days, prize structures and the honest odds — plus how to claim a prize and how our never-repeat generator works. No hype, no "systems", just how it works.</p>
<div class="grid">${GUIDES.map((g) => `<div class="game-card"><h3><a href="/guides/${g.slug}/">${g.emoji} ${esc(g.title.split(':')[0])}</a></h3><p class="meta">${esc(g.desc)}</p><p class="meta">${g.minutes} min read</p></div>`).join('')}</div>
<p class="btnrow"><a class="game-btn" href="/guides/">📚 Browse all guides</a></p></section>
<section class="card reveal"><h2>🗓️ The Canadian Draw Week at a Glance</h2>
<p>Canada's national games spread across the week: <strong>Daily Grand</strong> on Monday and Thursday, <strong>Lotto Max</strong> on Tuesday and Friday, and <strong>Lotto 6/49</strong> on Wednesday and Saturday — all drawn in the evening, with ticket sales closing around 10:30 p.m. Eastern Time. Regional games mostly ride along on the same nights: the provincial 49 games draw with Lotto 6/49 on Wednesday and Saturday, Western Max with Lotto Max on Tuesday and Friday, and Ontario's Lottario on Saturday. Results on this site update automatically after every draw, and each game page shows the next draw date so you always know when to check back.</p>
<p>Reading a result is simple once you know the parts: the main numbers are the ones that decide the jackpot, the gold <strong>Bonus</strong> ball only upgrades certain secondary prizes, and Daily Grand's teal <strong>Grand Number</strong> comes from its own little pool of 1 to 7. If you think you have won, sign your ticket and verify through your provincial lottery corporation — our <a href="/guides/how-to-claim-a-lottery-prize-in-canada/">prize-claiming guide</a> walks through where to go for each prize size.</p></section>
<section class="faq reveal"><h2>Frequently Asked Questions</h2>
<details><summary>When are the winning numbers updated?</summary><p>Results are updated automatically after every draw. Lotto Max draws Tuesday and Friday, Lotto 6/49 Wednesday and Saturday, and Daily Grand Monday and Thursday, all in the evening (around 10:30 p.m. ET).</p></details>
<details><summary>Can the generator predict winning numbers?</summary><p>No. Lottery draws are random and independently audited. No generator, pattern or system can predict them. Our generator only guarantees your set has never been drawn before.</p></details>
<details><summary>Is this an official lottery site?</summary><p>No. This is an independent informational site, not affiliated with OLG or any lottery corporation. Always verify numbers with the official operator.</p></details>
</section>`;
  await writeFile(path.join(ROOT, 'index.html'), layout({
    title: 'Canadian Lottery Winning Numbers & Fresh Number Generators | MaxWinningNumbers',
    desc: 'Latest Lotto Max, Lotto 6/49, Daily Grand and provincial winning numbers, past results, hot/cold stats and generators that never repeat a past winning set.',
    canonical: '/', body,
    schema: [websiteSchema, orgSchema, faqSchema([
      ['When are the winning numbers updated?', 'Results are updated automatically after every draw. Lotto Max draws Tuesday and Friday, Lotto 6/49 Wednesday and Saturday, Daily Grand Monday and Thursday, around 10:30 p.m. ET.'],
      ['Can the generator predict winning numbers?', 'No. Lottery draws are random and independently audited. Our generator only guarantees your set has never been drawn before.'],
    ])],
  }));
}

const GAME_GUIDE = { 'lotto-max': 'how-lotto-max-works', 'lotto-6-49': 'how-lotto-6-49-works', 'daily-grand': 'daily-grand-and-regional-games' };
function gameGuideLinks(game) {
  const slug = GAME_GUIDE[game.id] || 'daily-grand-and-regional-games';
  const guide = GUIDES.find((g) => g.slug === slug);
  return `<a href="/guides/${slug}/">${guide.emoji} ${esc(guide.title.split(':')[0])}</a> · <a href="/guides/how-to-claim-a-lottery-prize-in-canada/">💵 How to claim a lottery prize in Canada</a> · <a href="/guides/how-our-never-repeat-generator-works/">🎲 How our never-repeat generator works</a> · <a href="/guides/responsible-play-guide/">🧭 Responsible play guide</a>`;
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
<p><strong>Jackpot odds:</strong> ${esc(game.odds)}. <strong>Operator:</strong> ${esc(game.operator)} · <strong>Region:</strong> ${esc(game.region)} · <strong>Draws:</strong> every ${esc(game.drawDaysLabel)} evening.</p>
<h3>How to read the ${esc(game.name)} results above</h3>
<p>The ${game.pick} main numbers are shown as coloured balls; ${game.grand ? 'the teal Grand Number comes from a separate pool of 1 to 7 and only matches the Grand Number on your ticket — it is not a bonus ball and cannot substitute for a main number' : 'the gold Bonus ball is drawn from the numbers remaining after the main draw and only matters for the secondary prize tiers that include it — matching the bonus alone does not win the jackpot'}. Your matches must all appear on a single line of your ticket. ${game.goldBall ? 'Lotto 6/49 tickets also carry a 10-digit Gold Ball Draw Number for the separate Gold Ball Draw, which guarantees a $1 million or jackpot winner every draw; that result is published by the official operators. ' : ''}The past-results table lists the most recent 50 draws, newest first, and the hot/cold statistics below it are calculated from the full ${count.toLocaleString('en-CA')}-draw history on this page (${esc(game.historySince)} to ${shortDate(date)}). Past frequency is trivia, not a forecast: every draw is independent and every combination is equally likely.</p>
<p>If your numbers match, sign your ticket right away and verify the win with ${esc(game.operator)} before claiming — prizes are generally claimed within one year of the draw date. Our guides explain the details: ${gameGuideLinks(game)}</p></section>
<section class="faq"><h2>${esc(game.name)} FAQ</h2>
${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
</section>
${otherGames(game)}`;
  await writePage(`${game.id}-winning-numbers`, layout({
    title: `${game.name} Winning Numbers — Latest Results & Past Draws`,
    desc: `Latest ${game.name} winning numbers (${shortDate(date)}: ${nums.join(', ')}${bonus != null ? ' + ' + game.bonusLabel + ' ' + bonus : ''}), past results, hot/cold numbers and a fresh number generator.`,
    canonical: `/${game.id}-winning-numbers/`, body,
    schema: [breadcrumbSchema([['Home', '/'], [`${game.name} Winning Numbers`, `/${game.id}-winning-numbers/`]]), faqSchema(faqs)],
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
<section class="card"><h2>Why "never drawn before"?</h2>
<p>Most generators can hand you a set that already won years ago. This one checks every set against all ${count.toLocaleString('en-CA')} recorded ${esc(game.name)} draws and redraws anything that matches a past winner, so your numbers are always a combination that has never come up in real life. It is a preference many players enjoy — and, honestly, that is all it is: past draws do not influence future ones, so excluding them does not change your odds of ${esc(game.odds)} for the jackpot.</p>
<p>Curious about the method, the data, and the limits? Read ${gameGuideLinks(game)}.</p></section>
${otherGames(game)}`;
  await writePage(`${game.id}-generator`, layout({
    title: `${game.name} Number Generator — Fresh Numbers That Never Won Before`,
    desc: `Free ${game.name} number generator. Secure random ${game.pick}/${game.pool} picks checked against ${count.toLocaleString('en-CA')} past draws so your numbers have never won before.`,
    canonical: `/${game.id}-generator/`, body: genBody,
    schema: breadcrumbSchema([['Home', '/'], [`${game.name} Winning Numbers`, `/${game.id}-winning-numbers/`], [`${game.name} Generator`, `/${game.id}-generator/`]]),
  }));
}

// ---- Generators hub ----
{
  const cards = GAMES.map((g) => `<div class="game-card reveal" style="--gc:${GAME_COLOURS[g.id] || '#f5b921'}"><span class="badge">${esc(g.region)}</span>
<h3><a class="game-btn game-btn-lg" href="/${g.id}-generator/">🎲 ${esc(g.name)} Generator</a></h3>
<p class="meta">Pick ${g.pick} from 1–${g.pool}${g.grand ? ' + Grand Number 1–7' : g.bonus ? ' + Bonus' : ''} · Draws ${esc(g.drawDaysLabel)} · ${g.price} per play<br>Checked against ${data[g.id].draws.length.toLocaleString('en-CA')} past draws</p>
<p class="btnrow"><a class="game-btn" href="/${g.id}-winning-numbers/">📜 ${esc(g.name)} winning numbers</a></p></div>`).join('');
  await writePage('generators', layout({
    title: 'Canadian Lottery Number Generators — Fresh Numbers That Never Won | MaxWinningNumbers',
    desc: 'Free number generators for Lotto Max, Lotto 6/49, Daily Grand and provincial games. Every set is checked against past draws so your numbers have never won before.',
    canonical: '/generators/',
    schema: breadcrumbSchema([['Home', '/'], ['Generators', '/generators/']]),
    body: `<p class="meta"><a href="/">Home</a> › Generators</p>
<h1>🎲 Canadian Lottery Number Generators</h1>
<p class="lede">One lucky dip per game — secure random numbers checked against ${totalDraws.toLocaleString('en-CA')} past draws. If a set has ever won before, it's thrown out and redrawn.</p>
${adSlot('generators-top')}
<div class="grid">${cards}</div>
<section class="card reveal"><h2>How the fresh-number rule works</h2>
<p>Most generators can hand you a set that already won. Ours load the recorded history of each game, generate a set with secure random selection, and reject it if it exactly matches any past winning set. Repeats of your own generated picks are allowed — only real past winners are blocked.</p>
<p class="meta">Honest odds note: excluding past winners does not improve your chance of winning. Every combination is equally likely in every draw. 19+ (18+ in some provinces) — play responsibly.</p>
<p><a href="/guides/how-our-never-repeat-generator-works/">📚 Read the full explanation: how the never-repeat generator works</a> · <a href="/guides/responsible-play-guide/">🧭 Responsible play guide</a></p></section>`,
  }));
}


// ---- Guides ----
{
  const cards = GUIDES.map((g) => `<div class="game-card reveal"><h3><a href="/guides/${g.slug}/">${g.emoji} ${esc(g.title)}</a></h3>
<p class="meta">${esc(g.desc)}</p><p class="meta">${g.minutes} min read</p>
<p class="btnrow"><a class="game-btn" href="/guides/${g.slug}/">Read the guide</a></p></div>`).join('');
  await writePage('guides', layout({
    title: 'Canadian Lottery Guides — How the Games, Odds and Prize Claims Work | MaxWinningNumbers',
    desc: 'Plain-English guides to Canadian lottery games: how Lotto Max, Lotto 6/49 and Daily Grand work, how to claim a prize, how our never-repeat generator works, and responsible play.',
    canonical: '/guides/',
    schema: breadcrumbSchema([['Home', '/'], ['Guides', '/guides/']]),
    body: `<p class="meta"><a href="/">Home</a> › Guides</p>
<h1>📚 Canadian Lottery Guides</h1>
<p class="lede">How the games actually work — formats, draw days, prize structures and the honest odds — plus how to claim a prize in Canada and how our never-repeat number generator works. Written in plain English, checked against official operator sources, with no "winning systems" and no hype.</p>
${adSlot('guides-top')}
<div class="grid">${cards}</div>
<section class="card reveal"><h2>Start here if you are new</h2>
<p>If you only read two, make it <a href="/guides/how-lotto-max-works/">How Lotto Max Works</a> — Canada's biggest game, including the MaxMillions and MaxPlus prizes most explanations skip — and the <a href="/guides/responsible-play-guide/">Responsible Play Guide</a>, which puts the jackpot odds in plain terms and lists free, confidential help lines for every province. Already holding a winning ticket? Go straight to <a href="/guides/how-to-claim-a-lottery-prize-in-canada/">How to Claim a Lottery Prize in Canada</a> and mind the one-year deadline.</p>
<p class="meta">These guides are general information from an unofficial site. Game rules can change; your regional lottery corporation's official game conditions are always the final word.</p></section>`,
  }));
  for (const g of GUIDES) {
    const others = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);
    await writePage(`guides/${g.slug}`, layout({
      title: `${g.title} | MaxWinningNumbers`,
      desc: g.desc,
      canonical: `/guides/${g.slug}/`,
      schema: [
        breadcrumbSchema([['Home', '/'], ['Guides', '/guides/'], [g.title.split(':')[0], `/guides/${g.slug}/`]]),
        { '@context': 'https://schema.org', '@type': 'Article', headline: g.title, description: g.desc, inLanguage: 'en-CA', author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: `${SITE.domain}/guides/${g.slug}/` },
      ],
      body: `<p class="meta"><a href="/">Home</a> › <a href="/guides/">Guides</a> › ${esc(g.title.split(':')[0])}</p>
<article class="guide">
<h1>${g.emoji} ${esc(g.title)}</h1>
<p class="meta">${g.minutes} min read · Independent guide — not affiliated with any lottery operator. Always verify rules and results with your regional lottery corporation.</p>
${g.body}
</article>
${adSlot('guide-' + g.slug)}
<section class="card reveal"><h2>Keep exploring</h2>
<p class="btnrow">${g.related.map(([href, label]) => `<a class="game-btn" href="${href}">${esc(label)}</a>`).join('')}</p>
<h3>More guides</h3>
<ul>${others.map((o) => `<li><a href="/guides/${o.slug}/">${o.emoji} ${esc(o.title)}</a></li>`).join('')}</ul>
<p><a href="/guides/">📚 All guides</a> · <a href="/">🏆 Latest winning numbers</a> · <a href="/generators/">🎲 Fresh number generators</a></p></section>`,
    }));
  }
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
<p>Beyond results, we publish plain-English <a href="/guides/">guides</a> to how Canada's lottery games work — Lotto Max's MaxMillions and MaxPlus prizes, Lotto 6/49's Gold Ball Draw, Daily Grand's prize for life, the regional games, how to claim a prize in Canada, and an honest responsible-play guide with provincial help lines. We state the real odds on every page, because players deserve straight information: no generator or pattern can predict a draw, and ours does not claim to.</p>
<p>This site is not affiliated with OLG, the Interprovincial Lottery Corporation, BCLC, WCLC, Loto-Québec or Atlantic Lottery. Always verify winning numbers with the official operator.</p>
<p class="btnrow"><a class="game-btn" href="/guides/">📚 Read the guides</a><a class="game-btn" href="/generators/">🎲 Try a generator</a><a class="game-btn" href="/">🏆 Latest winning numbers</a></p>`,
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
<p>We may use Google AdSense to show ads. Google and its partners may use cookies to serve ads based on your visits to this and other websites, including personalized advertising. You can opt out of personalized advertising at <a href="https://www.google.com/settings/ads" rel="noopener">Google Ads Settings</a>, and learn how Google uses data from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">policies.google.com/technologies/partner-sites</a>. A small cookie notice on this site lets you acknowledge cookie use; your choice is stored only in your browser.</p>
<h2>Analytics</h2>
<p>We may use privacy-respecting analytics (such as Cloudflare Web Analytics or Google Analytics) to count page views and understand which games people check, in aggregate. Analytics data is not used to identify you personally.</p>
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
// Real Buy Me a Coffee link (created Dec 19, 2026): buymeacoffee.com/maxwinningnumbers
await writePage('tip', layout({
  title: 'Won Something? Tip Me a Coffee ☕ | MaxWinningNumbers.com',
  desc: 'If MaxWinningNumbers.com helped you win — or you just enjoy the fresh numbers — buy the site a coffee. Thank you!',
  canonical: '/tip/',
  body: `<div class="coffee-hero"><span class="cup" aria-hidden="true">☕</span>
<h1>Won something? Tip me a coffee!</h1>
<p class="lede">If our fresh numbers helped you win — a jackpot, a free play, even just bragging rights — or you simply enjoy checking results here, you can say thanks with a coffee. It keeps the site free, fast and ad-light for everyone. 💛</p></div>
<div class="tip-options">
<div class="tip-card reveal"><span class="emoji" aria-hidden="true">☕</span><h3>Buy Me a Coffee</h3>
<p class="meta">One coffee, no account needed, takes 30 seconds. Every tip goes straight to keeping MaxWinningNumbers running.</p>
<a class="btn lucky" href="https://buymeacoffee.com/maxwinningnumbers" target="_blank" rel="noopener">☕ Buy me a coffee</a></div>
</div>
<section class="card reveal"><h2>🙏 Thank you, truly</h2>
<p>This site is a one-person project from Cornwall, Ontario. Every coffee goes toward keeping the results updated, the generators fresh, and the hosting bills paid — so the next person checking their numbers at 10:31 p.m. gets them fast and free.</p>
<p class="meta">Tips are completely optional and never buy better numbers — the generator treats everyone the same, and every combination is equally likely. 19+ (18+ in some provinces). Play responsibly: if gambling stops being fun, visit <a href="https://www.responsiblegambling.org" rel="noopener">responsiblegambling.org</a>.</p>
<p><a href="/lotto-max-generator/">🎲 Back to the lucky dip</a> · <a href="/">Latest winning numbers</a></p></section>`,
}));

await writePage('terms', layout({
  title: 'Terms of Use & Responsible Play | MaxWinningNumbers.com',
  desc: 'Terms of use and responsible-play information for MaxWinningNumbers.com, an independent Canadian lottery results site.',
  canonical: '/terms/',
  schema: breadcrumbSchema([['Home', '/'], ['Terms & Responsible Play', '/terms/']]),
  body: `<h1>Terms of Use &amp; Responsible Play</h1>
<p class="meta">Last updated: ${shortDate(new Date().toISOString().slice(0, 10))}</p>
<h2>Informational site only</h2>
<p>MaxWinningNumbers.com publishes lottery results and number generators for information and entertainment. We do not sell lottery tickets, operate draws, check tickets, or pay prizes. This site is not affiliated with, endorsed by, or connected to OLG, the Interprovincial Lottery Corporation, BCLC, WCLC, Loto-Québec, Atlantic Lottery, or any lottery operator. Game names are used for identification only.</p>
<h2>Accuracy</h2>
<p>We work to keep results accurate and updated after every draw, but errors can happen. Always verify winning numbers with the official lottery operator before claiming a prize. We are not responsible for losses from relying on information on this site.</p>
<h2>No prediction, no edge</h2>
<p>Lottery draws are random and independently audited. Our generators only guarantee a set has never been drawn before; that does not improve the odds. Every combination is equally likely in every draw.</p>
<h2>Age and responsible play</h2>
<p>You must be 19+ to play lottery games in most of Canada (18+ in some provinces). Lottery games are entertainment, not a way to make money. Set a budget, never chase losses, and take breaks. If gambling stops being fun — for you or someone you know — visit <a href="https://www.responsiblegambling.org" rel="noopener">responsiblegambling.org</a> or contact your provincial responsible-gambling helpline for free, confidential help.</p>
<h2>Advertising and tips</h2>
<p>This site may show advertising (such as Google AdSense) and accept optional tips. Tips are voluntary, non-refundable gifts of support; they never buy better numbers or any advantage.</p>
<p>Questions: see our <a href="/contact/">contact page</a>.</p>`,
}));

await writeFile(path.join(ROOT, '404.html'), layout({
  title: 'Page Not Found | MaxWinningNumbers.com',
  desc: 'The page you are looking for does not exist.',
  canonical: '/404.html',
  body: `<h1>🎱 Page not found</h1><p class="lede">That number didn't come up. Try one of these instead:</p>
<p class="btnrow"><a class="game-btn game-btn-lg" href="/">🏆 Latest winning numbers</a><a class="game-btn game-btn-lg" href="/lotto-max-winning-numbers/">Lotto Max</a><a class="game-btn game-btn-lg" href="/lotto-6-49-winning-numbers/">Lotto 6/49</a><a class="game-btn game-btn-lg" href="/generators/">🎲 All generators</a></p>`,
}));

// ---- sitemap + robots + ads.txt ----
const today = new Date().toISOString().slice(0, 10);
const lastmodFor = (u) => {
  const g = GAMES.find((x) => u.startsWith(`/${x.id}-`));
  return g ? latest(g)[0] : today;
};
const urls = ['/', '/generators/', '/guides/', ...GUIDES.map((g) => `/guides/${g.slug}/`), '/about/', '/privacy-policy/', '/terms/', '/contact/', '/tip/',
  ...GAMES.flatMap((g) => [`/${g.id}-winning-numbers/`, `/${g.id}-generator/`])];
await writeFile(path.join(ROOT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + urls.map((u) => `<url><loc>${SITE.domain}${u}</loc><lastmod>${lastmodFor(u)}</lastmod><changefreq>${u === '/' || u.includes('winning-numbers') ? 'daily' : 'weekly'}</changefreq></url>`).join('\n')
  + `\n</urlset>\n`);
await writeFile(path.join(ROOT, 'manifest.webmanifest'), JSON.stringify({
  name: 'MaxWinningNumbers.com', short_name: 'MaxWinningNumbers',
  description: SITE.tagline, start_url: '/', display: 'standalone',
  background_color: '#0b1020', theme_color: '#0b1020',
  icons: [
    { src: '/assets/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/assets/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2) + '\n');
await writeFile(path.join(ROOT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.domain}/sitemap.xml\n`);
await writeFile(path.join(ROOT, 'ads.txt'), `google.com, pub-1891085424038502, DIRECT, f08c47fec0942fa0\n`);

console.log(`Built ${urls.length} pages. Total draws across games: ${totalDraws}`);
