// MaxWinningNumbers fun layer + fresh number generator.
// Generator: crypto-secure unbiased draws that never match a set
// actually drawn in the game's recorded history. Logic unchanged —
// only presentation (ball colours, pop-in, confetti) added.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Confetti burst (vanilla canvas, no library) ---------- */
  function confettiBurst(x, y) {
    if (reduced) return;
    var canvas = document.getElementById('confetti');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'confetti';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
    }
    var ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    var colours = ['#f5b921', '#f472b6', '#a78bfa', '#2dd4bf', '#38bdf8', '#4ade80', '#ffffff'];
    var parts = [];
    for (var i = 0; i < 90; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 3 + Math.random() * 7;
      parts.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 4 + Math.random() * 6,
        colour: colours[i % colours.length],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        circle: Math.random() < 0.4
      });
    }
    var start = null;
    function frame(ts) {
      if (!start) start = ts;
      var t = ts - start;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(function (p) {
        p.vy += 0.22;
        p.vx *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t / 1600);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.colour;
        if (p.circle) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
        }
        ctx.restore();
      });
      if (t < 1600) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Lucky number of the day (same for everyone, daily) ---------- */
  var luckyEl = document.getElementById('lucky-number');
  if (luckyEl) {
    var now = new Date();
    var seedStr = now.getFullYear() + '-' + (now.getMonth() + 1) + '-' + now.getDate();
    var h = 2166136261;
    for (var i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    var lucky = (Math.abs(h) % 52) + 1;
    luckyEl.textContent = lucky;
    luckyEl.className = 'ball big-ball c' + (lucky % 7);
    var luckyDate = document.getElementById('lucky-date');
    if (luckyDate) {
      luckyDate.textContent = now.toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
    }
  }

  /* ---------- Fresh number generator (exclusion logic unchanged) ---------- */
  var el = document.getElementById('generator');
  if (!el) return;
  var cfg = JSON.parse(el.dataset.config);
  var out = document.getElementById('gen-output');
  var status = document.getElementById('gen-status');
  var copyBtn = document.getElementById('gen-copy');
  var genBtn = document.getElementById('gen-btn');
  var pastSets = null;
  var lastText = '';
  var cheers = [
    'Fresh off the machine — never drawn before. Fingers crossed! 🤞',
    'Brand-new numbers, zero history. Feeling lucky? 🍀',
    'These have never won… yet. Your move. 🎲',
    'Hot and fresh, straight from the lucky dip! ✨',
    'A combination history has never seen. Go get that jackpot! 🏆'
  ];
  var cheerIdx = 0;

  function randBelow(n) {
    // Rejection sampling to avoid modulo bias.
    var limit = Math.floor(4294967296 / n) * n;
    var buf = new Uint32Array(1);
    do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
    return buf[0] % n;
  }

  function drawLine() {
    var pool = Array.from({ length: cfg.pool }, function (_, i) { return i + 1; });
    var picked = [];
    while (picked.length < cfg.pick) {
      picked.push(pool.splice(randBelow(pool.length), 1)[0]);
    }
    picked.sort(function (a, b) { return a - b; });
    var extra = null;
    if (cfg.grand) extra = randBelow(7) + 1;
    else if (cfg.bonus) extra = pool[randBelow(pool.length)]; // bonus from remaining pool
    return { nums: picked, extra: extra };
  }

  function key(line) {
    return line.nums.join('-') + (cfg.grand ? '+' + line.extra : '');
  }

  function freshLine() {
    var line = drawLine();
    var guard = 0;
    while (pastSets && pastSets.has(key(line)) && guard++ < 1000) line = drawLine();
    return line;
  }

  function goldBall() {
    var s = '';
    for (var i = 0; i < 10; i++) s += randBelow(10);
    return s;
  }

  function ball(n, cls, delay) {
    return '<span class="ball pop ' + (cls || ('c' + (n % 7))) + '" style="animation-delay:'
      + delay + 'ms">' + n + '</span>';
  }

  function render(celebrate) {
    var lines = [];
    for (var i = 0; i < cfg.lines; i++) lines.push(freshLine());
    var html = '';
    var textLines = [];
    var delay = 0;
    lines.forEach(function (line, li) {
      html += '<div class="line-row">' + (lines.length > 1 ? '<span class="line-num">Line ' + (li + 1) + '</span>' : '') + '<span class="balls" style="margin:0">'
        + line.nums.map(function (n) { var d = delay; delay += 90; return ball(n, null, d); }).join('')
        + ((cfg.grand || cfg.bonus)
          ? '<span class="bonus-wrap"><span class="bonus-plus" aria-hidden="true">+</span><span class="bonus-ball-col">'
            + ball(line.extra, cfg.grand ? 'grand' : 'bonus', delay)
            + '<span class="ball-label bonus-label">★ ' + (cfg.grand ? 'Grand' : 'Bonus') + '</span></span></span>'
          : '')
        + '</span></div>';
      textLines.push(line.nums.join(' ') + (cfg.grand ? ' + Grand ' + line.extra : cfg.bonus ? ' + Bonus ' + line.extra : ''));
    });
    if (cfg.goldBall) {
      var gb = goldBall();
      html += '<p class="meta">✨ Gold Ball number: <strong>' + gb + '</strong></p>';
      textLines.push('Gold Ball: ' + gb);
    }
    out.innerHTML = html;
    lastText = cfg.name + ' fresh numbers:\n' + textLines.join('\n');
    var cheer = document.getElementById('gen-cheer');
    if (cheer) {
      cheer.textContent = cheers[cheerIdx % cheers.length];
      cheerIdx++;
    }
    if (celebrate && genBtn) {
      var r = genBtn.getBoundingClientRect();
      confettiBurst(r.left + r.width / 2, r.top + r.height / 2);
      genBtn.classList.remove('shake');
      void genBtn.offsetWidth;
      genBtn.classList.add('shake');
    }
  }

  fetch('/data/' + cfg.id + '.json')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      pastSets = new Set(data.draws.map(function (d) {
        return d[1].join('-') + (cfg.grand ? '+' + d[2] : '');
      }));
      status.textContent = '✅ Checked against ' + data.draws.length.toLocaleString('en-CA')
        + ' past ' + cfg.name + ' draws — your numbers have never won before.';
      render(false);
    })
    .catch(function () {
      status.textContent = 'History check unavailable right now — generating without it.';
      render(false);
    });

  genBtn.addEventListener('click', function () { render(true); });
  copyBtn.addEventListener('click', function () {
    navigator.clipboard.writeText(lastText).then(function () {
      copyBtn.textContent = 'Copied ✓';
      setTimeout(function () { copyBtn.textContent = 'Copy numbers'; }, 2000);
    });
  });
})();

// Lightweight cookie notice (acknowledgement stored locally only).
(function () {
  try {
    var note = document.getElementById('cookie-note');
    if (!note || localStorage.getItem('mwn-cookie-ok')) return;
    note.hidden = false;
    document.getElementById('cookie-ok').addEventListener('click', function () {
      localStorage.setItem('mwn-cookie-ok', '1');
      note.hidden = true;
    });
  } catch (e) { /* private mode etc. — stay silent */ }
})();
