// Fresh number generator: crypto-secure unbiased draws that never match
// a set actually drawn in the game's recorded history.
(function () {
  const el = document.getElementById('generator');
  if (!el) return;
  const cfg = JSON.parse(el.dataset.config);
  const out = document.getElementById('gen-output');
  const status = document.getElementById('gen-status');
  const copyBtn = document.getElementById('gen-copy');
  let pastSets = null;
  let lastText = '';

  function randBelow(n) {
    // Rejection sampling to avoid modulo bias.
    const limit = Math.floor(4294967296 / n) * n;
    const buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }

  function drawLine() {
    const pool = Array.from({ length: cfg.pool }, (_, i) => i + 1);
    const picked = [];
    while (picked.length < cfg.pick) {
      picked.push(pool.splice(randBelow(pool.length), 1)[0]);
    }
    picked.sort((a, b) => a - b);
    let extra = null;
    if (cfg.grand) extra = randBelow(7) + 1;
    return { nums: picked, extra };
  }

  function key(line) {
    return line.nums.join('-') + (cfg.grand ? '+' + line.extra : '');
  }

  function freshLine() {
    let line = drawLine();
    let guard = 0;
    while (pastSets && pastSets.has(key(line)) && guard++ < 1000) line = drawLine();
    return line;
  }

  function goldBall() {
    let s = '';
    for (let i = 0; i < 10; i++) s += randBelow(10);
    return s;
  }

  function ball(n, cls) {
    return '<span class="ball' + (cls ? ' ' + cls : '') + '">' + n + '</span>';
  }

  function render() {
    const lines = [];
    for (let i = 0; i < cfg.lines; i++) lines.push(freshLine());
    let html = '';
    const textLines = [];
    lines.forEach((line, i) => {
      html += '<div class="line-row"><span class="line-num">Line ' + (i + 1) + '</span><span class="balls" style="margin:0">'
        + line.nums.map((n) => ball(n)).join('')
        + (cfg.grand ? '<span class="ball-label">Grand</span>' + ball(line.extra, 'grand') : '')
        + '</span></div>';
      textLines.push(line.nums.join(' ') + (cfg.grand ? ' + Grand ' + line.extra : ''));
    });
    if (cfg.goldBall) {
      const gb = goldBall();
      html += '<p class="meta">Gold Ball number: <strong>' + gb + '</strong></p>';
      textLines.push('Gold Ball: ' + gb);
    }
    out.innerHTML = html;
    lastText = cfg.name + ' fresh numbers:\n' + textLines.join('\n');
  }

  fetch('/data/' + cfg.id + '.json')
    .then((r) => r.json())
    .then((data) => {
      pastSets = new Set(data.draws.map((d) => d[1].join('-') + (cfg.grand ? '+' + d[2] : '')));
      status.textContent = 'Checked against ' + data.draws.length.toLocaleString('en-CA')
        + ' past ' + cfg.name + ' draws — your numbers have never won before.';
      render();
    })
    .catch(() => {
      status.textContent = 'History check unavailable right now — generating without it.';
      render();
    });

  document.getElementById('gen-btn').addEventListener('click', render);
  copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(lastText).then(() => {
      copyBtn.textContent = 'Copied ✓';
      setTimeout(() => { copyBtn.textContent = 'Copy numbers'; }, 2000);
    });
  });
})();
