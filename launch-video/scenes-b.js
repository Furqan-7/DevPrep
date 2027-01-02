/* 43 to 92 seconds: try again, the list of roles, questions about your own work, the result, the closing. */

/* ── 9 · "Then see what you missed, and say it again." ── */
const bar = (w) => `<div style="width:1300px;height:136px;border-radius:30px;background:#f3f3f4;color:#131315;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,.4)"><div class="tint" style="position:absolute;inset:0;border-radius:inherit"></div><div class="c" style="position:absolute;inset:0">
<div style="position:absolute;left:42px;top:46px;color:#3b3b3f">${ic('audio-lines', 44, 2)}</div><div style="position:absolute;left:112px;top:46px;font-size:34px;letter-spacing:-.04em;line-height:44px;white-space:nowrap">${w}</div>
<canvas class="w" width="460" height="62" style="position:absolute;left:452px;top:37px"></canvas><div class="d" style="position:absolute;left:944px;top:46px;font-size:30px;line-height:44px;color:#6a6a70;font-weight:450;font-variant-numeric:tabular-nums"></div><div class="sc" style="position:absolute;right:36px;top:36px"></div></div></div>`;
const score = (el, v, p) => { const c = v >= 8 ? ['#0c7a4a', 'rgba(24,160,96,.16)'] : v >= 5 ? ['#1f57c4', 'rgba(57,135,229,.16)'] : ['#9a5b00', 'rgba(245,165,36,.24)']; el.innerHTML = `<span class="score" style="color:${c[0]};background:${c[1]}">${v}<small>/10</small></span>`; el.style.opacity = p; el.style.transform = `scale(${lerp(.7, 1, p)})`; };
const rowA = add(bar('Your answer'));
{
  const big = (s, fs) => add(`<div class="h" style="font-size:${fs}px">${s}</div>`);
  const a = ['then', 'see', 'what'].map((s) => big(s, 250)), b = big('you missed,', 260), c = ['and', 'say it'].map((s) => big(s, 250)), d = big('again', 300);
  const T0 = LINES.z11.t, W0 = LINES.z11.words.map((w) => T0 + w[0]);
  scene(42.8, 47.5, [a, b, c, d], (t) => {
    const xo = P(t, W0[3] - .2, .26, inn);
    a.forEach((e, i) => { const p = P(t, W0[i] - .08, .5); put(e, CX - 430 + i * 430 + (1 - p) * -260 - xo * 300, CY - 250 + i * 250 + (1 - p) * 170 - xo * 900, { o: P(t, W0[i] - .08, .14, lin) * (1 - xo), b: (1 - p) * 16 + xo * 16 }); });
    const p = P(t, W0[3] - .02, .5), q = P(t, W0[5] - .2, .26, inn); put(b, CX + (1 - p) * 420 - q * 200, CY + (1 - p) * 230 - q * 760, { o: P(t, W0[3] - .02, .12, lin) * (1 - q), b: (1 - p) * 18 + q * 18, s: lerp(1.25, 1, p) });
    c.forEach((e, i) => { const r = P(t, W0[5 + i] - .05, .46), v = P(t, W0[8] - .2, .24, inn); put(e, CX + (i ? 130 : -330) + (1 - r) * (i ? 300 : -300) - v * 160, CY + (i ? 130 : -140) + (1 - r) * 90 - v * 720, { o: P(t, W0[5 + i] - .05, .12, lin) * (1 - v), b: (1 - r) * 16 + v * 16 }); });
    const r = P(t, W0[8] - .04, .6), z = P(t, 45.75, .95, bez(.6, 0, .8, .5)); put(d, CX, CY + (1 - r) * 260 - z * 120, { s: lerp(.8, 1.15, r) * (1 + z * 3.2), o: P(t, W0[8] - .02, .1, lin) * lerp(1, .2, P(t, 45.42, .24, io)) * (1 - P(t, 46.15, .4, lin)), b: (1 - r) * 18 + z * 26 });
  });
}

/* ── 10 · First try, then the button opens into the second try ── */
{
  const la = add('<div class="h" style="font-size:36px;letter-spacing:-.04em">First try</div>'), lb = add('<div class="h" style="font-size:36px;letter-spacing:-.04em">Second try</div>');
  const u = LINES.c02.words, ca = caption('c02', { words: [['Um,', ...u[0]], ['I’d', ...u[1]], ['just', ...u[2]], ['add', ...u[3]], ['an', ...u[4]], ['index', ...u[5]], ['and', ...u[6]], ['hope.', ...u[7]]] }), cb = caption('c03'), miss = add(`<div style="display:flex;align-items:center;gap:16px;font-size:38px;letter-spacing:-.035em;white-space:nowrap;color:#e9e9ea"><span style="color:#f5a524">${ic('target', 38, 2)}</span>Missing: how you’d find the cause first</div>`);
  const rowB = add(bar('Your answer')), btn = button('Retry this question', 430, 100, 34, ic('mic', 36, 2)), glow = add('<div style="border-radius:30px"></div>');
  const plus = add('<div style="font-size:36px;font-weight:550;letter-spacing:-.035em;color:#3ecf8e;background:rgba(62,207,142,.13);border:1.5px solid rgba(62,207,142,.3);border-radius:99px;padding:14px 30px;white-space:nowrap">+4 better</div>');
  const q = (r) => ({ c: r.querySelector('.c'), w: r.querySelector('.w'), d: r.querySelector('.d'), s: r.querySelector('.sc'), t: r.querySelector('.tint') }), A = q(rowA), B = q(rowB);
  const sweep = (el, t, a, col) => { const p = clamp((t - a) / .9); el.style.background = p > 0 && p < 1 ? `linear-gradient(100deg,transparent ${p * 150 - 50}%,${col} ${p * 150 - 25}%,transparent ${p * 150}%)` : 'none'; };
  const len = (id, t) => `0:0${Math.round(LINES[id].dur)}`;
  scene(45.4, 57.3, [rowA, la, ca, miss, rowB, lb, cb, btn, glow, plus], (t) => {
    const ya = CY - 20, move = P(t, 51.3, .62, soft), ex = P(t, 56.86, .36, inn), y1 = lerp(ya, 320, move) - ex * 420;
    // the answer comes in as a small tile, then widens into the row
    const inn1 = P(t, 45.62, .62), wide = P(t, 46.72, .66, soft), w = lerp(400, 1300, wide), tilt = (1 - P(t, 45.62, .9)) * -7;
    rowA.style.zIndex = 2; rowA.style.width = w + 'px'; A.w.style.opacity = A.d.style.opacity = P(t, 47.02, .35);
    put(rowA, CX, lerp(1190, ya, inn1) + (y1 - ya), { s: lerp(lerp(.8, .92, inn1), 1, wide), r: tilt, o: P(t, 45.6, .12, lin) * (1 - ex), b: 7 * Math.sin(clamp((t - 46.66) / .55) * Math.PI) + ex * 12 });
    A.t.style.background = 'none'; sweep(A.t, t, 46.9, 'rgba(255,214,160,.75)');
    const pa = clamp((t - LINES.c02.t) / LINES.c02.dur); miniWave(A.w, 'c02', pa, '#1a1a1c', '#bdbdc2'); A.d.textContent = len('c02'); score(A.s, 4, P(t, 49.98, .45));
    put(la, CX - 650 + la.offsetWidth / 2, y1 - 106, { o: P(t, 47.1, .4) * (1 - ex), b: ex * 10 });
    put(ca, CX, 690, { o: P(t, 47.35, .3) * (1 - P(t, 50.0, .25, lin)), b: P(t, 50.0, .25, lin) * 10 }); ca.sync(t);
    put(miss, CX, 684, { o: P(t, 50.2, .4) * (1 - P(t, 51.2, .22, lin)), b: 10 * (1 - P(t, 50.2, .5)) });
    // one shape: button, lit outline, white row
    const ho = P(t, 51.0, .15), pr = Math.sin(clamp((t - 51.22) / .15) * Math.PI) * .05, open = P(t, 51.32, .7, soft), y2 = lerp(806, 590, open) - ex * 420;
    btn.hover(ho); put(btn, CX, y2, { o: P(t, 50.36, .4) * (1 - P(t, 51.34, .14, lin)), s: (1 - pr) * lerp(.94, 1, P(t, 50.36, .5)) });
    const gw = lerp(430, 1300, open), gh = lerp(100, 136, open), lit = P(t, 51.7, .36, lin);
    Object.assign(glow.style, { width: gw + 'px', height: gh + 'px', borderRadius: lerp(16, 30, open) + 'px', border: '2px solid rgba(255,255,255,.85)', background: `linear-gradient(90deg,#ffd9a0 ${-40 + open * 60}%,#fff ${open * 70}%,rgba(20,20,22,1) ${20 + open * 120}%)`, boxShadow: '0 0 70px 6px rgba(255,230,190,.34), inset 0 0 40px rgba(255,240,215,.5)' });
    put(glow, CX, y2, { o: P(t, 51.3, .1, lin) * (1 - lit) });
    put(rowB, CX, y2, { o: lit * (1 - ex), b: ex * 12 }); B.c.style.opacity = P(t, 51.92, .35); B.t.style.background = 'none'; sweep(B.t, t, 51.95, 'rgba(190,240,214,.95)');
    const pb = clamp((t - LINES.c03.t) / LINES.c03.dur); miniWave(B.w, 'c03', pb, '#1a1a1c', '#bdbdc2'); B.d.textContent = len('c03');
    score(B.s, Math.round(lerp(4, 8, P(t, 56.05, .5, io))), P(t, 55.95, .4));
    put(lb, CX - 650 + lb.offsetWidth / 2, y2 - 106, { o: P(t, 51.9, .4) * (1 - ex), b: ex * 10 });
    put(cb, CX, 800 - ex * 420, { o: P(t, 52.15, .3) * (1 - P(t, 56.1, .2, lin)), b: P(t, 56.1, .2, lin) * 8 }); cb.sync(t);
    put(plus, CX, 800 - ex * 420, { o: P(t, 56.3, .2, lin) * (1 - ex), s: lerp(.7, 1, P(t, 56.3, .5)), b: ex * 10 });
  });
}

/* ── 11 · How much there is to pick from ── */
{
  const w = LINES.z12.words, L1 = caption('z12', { words: [['Pick', ...w[0]], ['from', ...w[1]], ['24', w[2][0], w[3][1]], ['roles', ...w[4]]] }), L2 = caption('z12', { words: [['or', ...w[5]], ['16', ...w[6]], ['companies', ...w[7]]] });
  for (const e of [L1, L2]) { e.style.fontSize = '148px'; e.style.letterSpacing = '-.05em'; e.style.lineHeight = '1.1'; }
  scene(57.0, 60.1, [L1, L2], (t) => {
    const ex = P(t, 59.72, .3, io), g = lerp(1, 1.035, P(t, 57, 2.8, lin));
    put(L1, CX, CY - 88 - ex * 60, { o: 1 - ex, b: ex * 18, s: g }); put(L2, CX, CY + 88 - ex * 60, { o: 1 - ex, b: ex * 18, s: g }); L1.sync(t, 'build'); L2.sync(t, 'build');
  });
}

/* ── 12 · The list of roles. The last card stays and carries the next two scenes ── */
const pick = add('<div></div>');
{
  const list = [['Backend Engineer', 'Engineering', 20], ['Product Manager', 'Product', 20], ['Data Scientist', 'Data', 22], ['DevOps Engineer', 'Engineering', 18], ['iOS Developer', 'Engineering', 18], ['Full Stack Developer', 'Engineering', 25], ['System Design', 'Engineering', 30], ['UI/UX Designer', 'Design', 18]], KEEP = 5;
  const mk = ([h, c, m], i) => {
    const el = add(`<div style="height:156px;border-radius:34px;overflow:hidden"><div class="dk" style="position:absolute;inset:0;background:#161618;border:1.5px solid #2b2b2d;border-radius:inherit"></div><div class="lt" style="position:absolute;inset:0;background:linear-gradient(180deg,#fbfbfb,#e6e6e8);border-radius:inherit"></div>
    <div class="tx" style="position:absolute;left:46px;top:32px;white-space:nowrap"><div style="font-size:42px;letter-spacing:-.045em;line-height:50px">${h}</div><div class="sb" style="font-size:27px;letter-spacing:-.025em;font-weight:420;margin-top:4px">${c}, ${m} min</div></div>
    <div class="ex" style="position:absolute;right:134px;top:38px;display:flex;gap:10px;color:#2a2a2d"><span class="rs" style="width:80px;height:80px;border-radius:50%;display:grid;place-items:center">${ic('file-text', 40, 1.9)}</span><span style="width:80px;height:80px;border-radius:50%;display:grid;place-items:center">${ic('briefcase', 40, 1.9)}</span></div>
    <div class="pl" style="position:absolute;right:38px;top:38px;width:80px;height:80px;border-radius:50%;display:grid;place-items:center"><span class="p1" style="grid-area:1/1">${ic('play', 34, 2.2).replace('fill="none"', 'fill="currentColor"')}</span><span class="p2" style="grid-area:1/1">${ic('pause', 36, 2.2).replace('fill="none"', 'fill="currentColor"')}</span></div></div>`);
    const g = (s) => el.querySelector(s); return { el, lt: g('.lt'), tx: g('.tx'), sb: g('.sb'), ex: g('.ex'), rs: g('.rs'), pl: g('.pl'), p1: g('.p1'), p2: g('.p2') };
  };
  const cards = list.map(mk), c1 = caption('z13'), c2 = caption('z14');
  const t1 = add('<div class="h" style="font-size:136px"></div>'), t2 = add('<div class="h" style="font-size:136px"></div>');
  const wz = LINES.z15.words, sp = (el, arr) => arr.map(([s, i]) => { const x = document.createElement('span'); x.textContent = s; x.style.display = 'inline-block'; el.append(x, ' '); return [x, LINES.z15.t + wz[i][0]]; });
  const s1 = sp(t1, [['Make', 0], ['it', 1], ['about', 2]]), s2 = sp(t2, [['your', 3], ['own', 4], ['projects', 5]]);
  const lab = add('<div class="h" style="font-size:60px">Ask about my resume</div>'), file = add(`<div class="chip" style="gap:12px;height:54px;font-size:26px;color:#d6d6d8">${ic('file-text', 26, 2)}resume.pdf</div>`);
  const box = add('<div style="width:1120px;height:270px;border-radius:26px;border:2px solid #4a4a4d;background:rgba(10,10,11,.78)"><div class="tt" style="position:absolute;left:40px;top:34px;width:1040px;font-size:42px;line-height:1.42;letter-spacing:-.035em"></div></div>'), tt = box.querySelector('.tt');
  const go = button('Start interview', 330, 92, 32, ic('mic', 32, 2)), TXT = 'Live chat app with Node.js, WebSockets and Redis, used by 5,000 students.';
  scene(59.7, 73.4, [cards.map((c) => c.el), c1, c2, t1, t2, lab, file, box, go], (t) => {
    const idx = K(t, [59.82, -.9], [60.36, 1, out], [62.42, 1], [63.2, KEEP, soft]), alone = P(t, 65.06, .5, soft), ex = P(t, 72.48, .42, inn);
    const zoom = P(t, 67.3, .66, soft) * (1 - P(t, 68.2, .7, soft)), top = P(t, 68.2, .7, soft), pan = P(t, 71.0, .62, soft) * 120;
    const wd = lerp(980, 1120, alone), z = lerp(1, 1.62, zoom);
    cards.forEach((c, i) => {
      const d = i - idx, ad = Math.abs(d), f = clamp(1 - ad), keep = i === KEEP, k = keep ? alone : 0;
      const o = keep && alone > 0 ? 1 : clamp(1.12 - .36 * ad) * (1 - alone) * P(t, 59.84, .25, lin), y0 = 430 + d * 182 + (d > 0 ? clamp(d) * 104 : 0);
      if (o < .01 || ad > 3.4) return put(c.el, 0, 0, { o: 0 });
      c.el.style.width = lerp(lerp(860, 980, f), 1120, k) + 'px'; c.lt.style.opacity = f; const fg = mixc([150, 150, 154], [20, 20, 22], f); c.el.style.color = fg; c.sb.style.color = mixc([104, 104, 108], [98, 98, 104], f);
      const x = CX - zoom * 560, y = lerp(lerp(y0, CY, k), 196, keep ? top : 0) - (keep ? pan : 0) - ex * 700;
      put(c.el, x, y, { s: z * lerp(.92, 1, f), o: o * (keep ? 1 - ex : 1), b: (1 - f) * 2.6 * clamp(ad * .8) });
      c.ex.style.opacity = keep ? P(t, 65.1, .4) : 0; const play = (i === 1 && t > 60.28 && t < 62.38) || (keep && t > 63.38 && t < 65.02); c.p1.style.opacity = play ? 0 : 1; c.p2.style.opacity = play ? 1 : 0;
      const prs = Math.sin(clamp((t - (keep ? 63.32 : 60.22)) / .16) * Math.PI); c.pl.style.background = f > .5 ? '#161618' : 'rgba(255,255,255,.08)'; c.pl.style.color = f > .5 ? '#fff' : '#9a9a9e'; c.pl.style.transform = `scale(${1 - .1 * prs})`;
      if (keep) { const hv = P(t, 67.86, .16); c.rs.style.background = `rgba(20,20,22,${.13 * hv})`; c.rs.style.transform = `scale(${1 - .1 * Math.sin(clamp((t - 68.04) / .16) * Math.PI)})`; pick.at = (lx, ly) => [x + (lx - wd / 2) * z, y + (ly - 78) * z]; }
    });
    for (const [c, a, b] of [[c1, 60.16, 62.38], [c2, 63.24, 65.04]]) { put(c, CX, 592, { o: P(t, a, .25) * (1 - P(t, b, .2, lin)), b: P(t, b, .2, lin) * 8 }); c.sync(t); }
    const tx = P(t, 67.12, .42, io); put(t1, CX, 322 - tx * 24, { o: 1 - tx, b: tx * 22 }); put(t2, CX, 760 + tx * 24, { o: 1 - tx, b: tx * 22 });
    for (const [s, at] of [...s1, ...s2]) { const p = P(t, at - .08, .5); s.style.opacity = P(t, at - .08, .16, lin); s.style.transform = `translateY(${((1 - p) * (s1.some((q) => q[0] === s) ? -46 : 46)).toFixed(1)}px)`; s.style.filter = p < 1 ? `blur(${((1 - p) * 10).toFixed(1)}px)` : ''; }
    const la = P(t, 68.42, .5), lx = CX - 560, yy = -pan - ex * 760;
    put(lab, lx + lab.offsetWidth / 2, 352 + (1 - la) * 46 + yy, { o: la * (1 - ex) }); put(file, CX + 560 - file.offsetWidth / 2, 354 + yy, { o: P(t, 68.6, .4) * (1 - ex) });
    const bx = P(t, 68.52, .6); box.style.height = lerp(60, 270, bx) + 'px'; put(box, CX, 410 + lerp(60, 270, bx) / 2 + yy, { o: P(t, 68.52, .25, lin) * (1 - ex) });
    const n = Math.round(clamp((t - 69.0) / 1.75) * TXT.length); tt.innerHTML = TXT.slice(0, n) + `<span style="display:inline-block;width:4px;height:48px;margin:0 0 -9px 4px;border-radius:2px;background:#fff;opacity:${(n && n < TXT.length) || Math.floor(t * 2.2) % 2 ? 1 : 0}"></span>`;
    const ho = P(t, 71.98, .15), pr = Math.sin(clamp((t - 72.3) / .15) * Math.PI) * .05, b = P(t, 71.0, .6), sh = P(t, 72.44, .34, io);
    go.hover(ho); put(go, CX, lerp(1180, 762, b), { o: P(t, 71.0, .2, lin) * (1 - P(t, 72.62, .1, lin)), s: 1 - pr, sx: lerp(1, .32, sh), sy: lerp(1, .9, sh), b: sh * 7 });
    pick.go = [CX, lerp(1180, 762, b)];
  });
}

/* ── 13 · The light from that button opens into Zara's question about your project ── */
{
  const strip = add(bar('Zara')), q = (s) => strip.querySelector(s), cap = caption('z16', { lines: [7, 6] }), lb = add('<div class="h" style="font-size:36px;letter-spacing:-.04em">About your project</div>');
  const btn = button('See your report', 470, 124, 46);
  q('.sc').innerHTML = `<span style="display:grid;place-items:center;width:64px;height:64px;border-radius:50%;background:#161618;color:#fff">${ic('pause', 30, 2.4).replace('fill="none"', 'fill="currentColor"')}</span>`;
  scene(72.4, 79.3, [strip, cap, lb, btn], (t) => {
    const a = P(t, 72.62, .66, soft), y = lerp(762, 470, P(t, 72.55, .6, soft)), ex = P(t, 77.12, .36, inn), c = P(t, 72.95, .62, io);
    strip.style.width = lerp(110, 1300, a) + 'px'; strip.style.height = lerp(84, 136, a) + 'px'; strip.style.borderRadius = lerp(42, 30, a) + 'px';
    const f = (t - 72.6) * 270; q('.tint').style.background = `linear-gradient(95deg,rgba(243,243,244,${1 - c}) ${f - 150}%,rgba(255,222,176,${1 - c}) ${f - 118}%,rgba(255,196,118,${1 - c}) ${f - 92}%,rgba(70,70,76,${1 - c}) ${f - 60}%,rgba(150,152,160,${1 - c}) ${f - 38}%,rgba(243,243,244,${1 - c}) ${f - 8}%)`; q('.c').style.opacity = P(t, 73.3, .35);
    strip.style.boxShadow = `0 30px 90px rgba(0,0,0,.4), 0 0 ${lerp(90, 46, c)}px ${lerp(16, 2, c)}px rgba(255,232,200,${lerp(.6, .2, c)})`;
    put(strip, CX, y - ex * 190, { o: P(t, 72.56, .1, lin) * (1 - ex), b: 6 * (1 - P(t, 72.6, .6)) + ex * 16 });
    const p = clamp((t - LINES.z16.t) / LINES.z16.dur); miniWave(q('.w'), 'z16', p, '#1a1a1c', '#bdbdc2'); q('.d').textContent = '0:03';
    put(lb, CX - 650 + lb.offsetWidth / 2, y - 106 - ex * 190, { o: P(t, 73.35, .4) * (1 - ex), b: ex * 10 });
    cap.style.fontSize = '52px'; put(cap, CX, 690, { o: P(t, 73.5, .3) * (1 - ex), b: ex * 10 }); cap.sync(t);
    const b = P(t, 77.44, .52), ho = P(t, 78.0, .15), pr = Math.sin(clamp((t - 78.2) / .15) * Math.PI) * .05; btn.hover(ho);
    put(btn, CX, CY + (1 - b) * 120, { o: P(t, 77.46, .2, lin) * (1 - P(t, 78.62, .1, lin)), s: (1 - pr) * lerp(.9, 1, b) * (1 + .12 * P(t, 78.34, .4, inn)), b: (1 - b) * 10 + 14 * P(t, 78.34, .34, lin) });
  });
}

/* ── 14 · The sphere returns with the result inside it ── */
{
  const cv = add(canvas(860)), num = add('<div class="h" style="font-size:190px;letter-spacing:-.06em;font-variant-numeric:tabular-nums">82</div>'), of = add('<div class="mu" style="font-size:32px;color:#a0a0a5">out of 100</div>'), dot = add('<div class="dot"></div>');
  const cap = caption('z17', { cls: 'left', lines: [5, 7, 7] }); cap.style.fontSize = '48px';
  scene(78.5, 86.9, [cv, num, of, dot, cap], (t) => {
    const a = P(t, 78.5, 1.0, soft), ex = P(t, 86.1, .5, inn), y = 366;
    put(cv, CX, y + (1 - a) * 90, { o: P(t, 78.6, .4, lin) * (1 - ex), b: 30 * (1 - P(t, 78.6, .9)) + ex * 30, s: lerp(1.25, 1, a) * (1 + ex * .22) });
    orb(cv, t, { size: 860, e: env(t) * .6, R: .315, tint: [232, 255, 243], low: [62, 190, 134], spin: .36, hole: .94, tilt: .9, band: .47 });
    const n = Math.round(82 * P(t, 78.95, 1.5, bez(.2, .6, .2, 1))), p = P(t, 78.95, .5); num.textContent = n;
    put(num, CX, y - 14, { o: p * (1 - ex), b: (1 - p) * 12 + ex * 18, s: lerp(.86, 1, p) }); put(of, CX, y + 96, { o: P(t, 79.3, .5) * (1 - ex), b: ex * 14 });
    const w = cap.offsetWidth; put(cap, CX + 20, 838, { o: P(t, 79.0, .5) * (1 - ex), b: ex * 16 }); cap.sync(t); put(dot, CX + 20 - w / 2 - 40, 838 - cap.offsetHeight / 2 + 31, { o: P(t, 79.0, .4) * (1 - ex), s: lerp(.2, 1, P(t, 79, .5)), b: ex * 10 });
  });
}

/* ── 15 · Closing ── */
{
  const l1 = add('<div class="h" style="font-size:158px">Ace the interview</div>'), l2 = add('<div class="h" style="font-size:158px">before it begins.</div>');
  const mark = add(`<div style="display:flex;align-items:center;gap:22px;font-size:92px;letter-spacing:-.055em;line-height:1">${logo(76, '#f0f0f0')}DevPrep</div>`), url = add('<div class="mu" style="font-size:38px;letter-spacing:-.02em;color:#a9a9ad">dev-prep-frontend.vercel.app</div>');
  scene(86.3, 92.3, [l1, l2, mark, url], (t) => {
    const a = P(t, 86.56, .8), b = P(t, 86.72, .85), ex = P(t, 89.08, .32, io);
    put(l1, CX, 416 + (1 - a) * 22, { o: P(t, 86.56, .35, lin) * (1 - ex), b: (1 - a) * 20 + ex * 8, s: lerp(1.03, 1, a) }); put(l2, CX, 588 + (1 - b) * 26, { o: P(t, 86.72, .35, lin) * (1 - ex), b: (1 - b) * 22 + ex * 8, s: lerp(1.03, 1, b) });
    const m = P(t, 89.42, .5); put(mark, CX, 508, { o: m, b: (1 - m) * 6 }); put(url, CX, 612, { o: P(t, 89.56, .5) });
  });
}
