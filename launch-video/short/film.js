/* The 30 second cut for X and LinkedIn. Every cut sits on a beat of the music (112 a minute, from 9.36 s). */
const LOGO = 'M440 142H814A338.5 338.5 0 0 1 814 819H632Q597 819 597 784V672H814A190.5 190.5 0 0 0 814 291H452Q415 291 415 254V167Q415 142 440 142ZM440 502H557Q597 502 597 542V672H452Q415 672 415 635V527Q415 502 440 502Z';
const logo = (h, c = 'currentColor') => `<svg viewBox="415 142 738 677" height="${h}" width="${h * 738 / 677}" fill="${c}"><path d="${LOGO}"/></svg>`;
const AMBER = '#f5a524', GREEN = '#3ecf8e', BEAT = 60 / 112, at = (n) => 9.36 + n * BEAT;
const light = makeLight('light', 0), wash = makeLight('wash', 1);
const C = { w: [.95, .97, 1], cool: [.84, .87, .93], warm: [1, .88, .74], grey: [.60, .61, .64], amber: [1, .58, .12], green: [.20, .86, .52] };
const scenes = [], scene = (a, b, els, fn) => scenes.push({ a, b, els: els.flat(), fn });
const big = (s, fs, css = '') => add(`<div class="h" style="font-size:${fs}px;font-weight:600;${css}">${s}</div>`);
const canvas = (size) => `<canvas width="${size}" height="${size}"></canvas>`;
const tag = (dot, s) => add(`<div class="tag"><i style="background:${dot}"></i>${s}</div>`);
/** Every scene lands with the same short settle, so a cut reads as a beat and not as a jump. */
const land = (t, a, amt = .07) => { const p = P(t, a, .34); return { s: 1 + amt * (1 - p), b: 9 * (1 - P(t, a, .2)) }; };
/** Lines of big type whose words appear as they are spoken. rows: [[word, index of the spoken word, css]] */
function typed(id, rows, fs, { lh = 1.16, align = 'left', lead = .06 } = {}) {
  const el = add(`<div style="font-size:${fs}px;line-height:${lh};font-weight:600;letter-spacing:-.05em;white-space:nowrap;text-align:${align}"></div>`), L = LINES[id], all = [];
  rows.forEach((r) => { const d = document.createElement('div'); el.appendChild(d); r.forEach(([w, i, css]) => { const s = document.createElement('span'); s.textContent = w; s.style.cssText = `display:inline-block;transform-origin:20% 70%;${css || ''}`; d.append(s, ' '); all.push([s, L.t + L.words[i][0] - lead, css]); }); });
  el.words = all; el.sync = (t, kick = .0) => all.forEach(([s, a, css]) => { const p = P(t, a, .3), k = css ? .22 : .06; s.style.opacity = P(t, a, .07, lin); s.style.transform = `scale(${(1 + k * (1 - p)).toFixed(4)})`; }); return el;
}

/* 1 · The question. It is complete on the first frame: that frame is the thumbnail. */
{
  const a = big('Tell me', 254), b = big('about yourself.', 254), who = tag(GREEN, 'Interviewer');
  scene(0, 1.56, [a, b, who], (t) => {
    const s = lerp(1, 1.055, t / 1.56);
    put(a, CX, CY + (-190) * s, { s }); put(b, CX, CY + 66 * s, { s }); put(who, CX, 132);
    wave(t, { y: 905, gain: .46, idle: .12, width: 1.02 });
  });
}

/* 2 · The answer everyone has given once, with the filler words counted. */
{
  const F = `color:${AMBER}`, tx = typed('u1', [[['Um…', 0, F], ['so,', 1], ['basically,', 2, F]], [['I’m,', 3], ['um,', 4, F], ['basically', 5, F]], [['a', 6], ['developer?', 7]], [['I', 8], ['code', 9], ['things.', 10]]], 160);
  const who = tag('#f2555a', 'You'), lab = add(`<div class="lab" style="color:${AMBER}">filler words</div>`), num = big('0', 420, `color:${AMBER};font-variant-numeric:tabular-nums`), car = add('<div style="width:14px;height:150px;border-radius:4px;background:#f0f0f0"></div>');
  const hits = tx.words.filter((w) => w[2]).map((w) => w[1]);
  scene(1.56, 7.42, [tx, who, lab, num, car], (t) => {
    const g = lerp(1, 1.035, P(t, 1.56, 5.8, lin)), n = hits.filter((h) => t >= h + .03).length, last = hits[n - 1] ?? -9, k = P(t, last, .42), x0 = 150;
    const w = tx.offsetWidth, h = tx.offsetHeight; tx.sync(t);
    put(tx, x0 + (w * g) / 2, CY + 62, { s: g }); put(who, x0 + who.offsetWidth / 2 + 6, 122);
    num.textContent = n; put(num, 1600, 690, { s: 1 + .2 * (1 - k), o: n ? 1 : 0 }); put(lab, 1600, 934, { o: n ? 1 : 0 });
    const l = [...tx.children[3].children].at(-1); // the cursor waits after the last word: nothing else is said
    put(car, x0 + (l.offsetLeft + l.offsetWidth + 34) * g, CY + 62 + (tx.children[3].offsetTop + tx.children[3].offsetHeight / 2 - h / 2) * g, { o: t > 7.06 && Math.floor((t - 7.06) * 5) % 2 === 0 ? 1 : 0 });
  });
}

/* 3 · The line people repeat. */
{
  const a = typed('h2', [[['That', 0], ['sounded', 1], ['better', 2]], [['in', 3], ['your', 4], ['head.', 5]]], 184, { align: 'center', lh: 1.16 });
  scene(7.42, at(0), [a], (t) => { a.sync(t); put(a, CX, CY, { s: lerp(1, 1.05, P(t, 7.42, 1.94, lin)) }); });
}

/* 4 · The reveal: it was only practice, with Zara. */
{
  const cv = add(canvas(900)), c = typed('h3', [[['Good', 0], ['thing', 1], ['this', 2], ['isn’t', 3]], [['the', 4], ['real', 5], ['interview.', 6]]], 118, { align: 'center', lh: 1.14 });
  const br = add(`<div class="brand">${logo(46)}DevPrep</div>`), za = add('<div class="brand" style="font-weight:450;color:#b4b4b8">Zara, your AI interviewer</div>');
  scene(at(0), at(4), [cv, c, br, za], (t) => {
    const a = P(t, at(0), .7); put(cv, CX, 372, { s: lerp(.55, 1, a), b: 22 * (1 - P(t, at(0), .4)), o: P(t, at(0), .1, lin) }); orb(cv, t, { size: 900, e: env(t), R: .3, spin: .7 });
    c.sync(t); put(c, CX, 872, { s: lerp(1, 1.03, P(t, at(0), 2.2, lin)) });
    put(br, 120 + br.offsetWidth / 2, 96, { o: P(t, at(0) + .1, .3) }); put(za, W - 120 - za.offsetWidth / 2, 96, { o: P(t, at(0) + .2, .3) });
  });
}

/* 5 · The report on that answer, and the second chance. */
const cur = document.getElementById('cur');
{
  const card = add(`<div class="panel" style="width:1680px;height:640px;border-radius:48px">
    <div class="abs mu" style="left:80px;top:66px;font-size:48px">Your report</div><div class="abs" style="left:80px;top:138px;font-size:92px;font-weight:600;letter-spacing:-.055em;white-space:nowrap">Tell me about yourself.</div></div>`);
  const sc = big(`4<small>/10</small>`, 340, `color:${AMBER}`), row = (i, h) => add(`<div style="display:flex;align-items:center;gap:26px;font-size:66px;letter-spacing:-.045em;white-space:nowrap"><span style="color:${AMBER}">${ic(i, 60, 2)}</span>${h}</div>`);
  const fw = row('audio-lines', '4 of 11 words were filler'), miss = row('target', 'Missing: anything you built');
  const btn = add(`<div class="btn" style="width:560px;height:128px;font-size:46px;border-radius:26px;gap:20px"><i style="border-radius:26px"></i>${ic('mic', 46, 2)}<span>Retry this question</span></div>`), fill = btn.querySelector('i');
  scene(at(4), at(9), [card, sc, fw, miss, btn], (t) => {
    const a = at(4), l = land(t, a, .1), hit = at(5) - .03, p = P(t, hit, .36), shake = Math.exp(-(t - hit) * 11) * (t > hit ? 1 : 0), sx = Math.sin((t - hit) * 70) * 9 * shake;
    put(card, CX + sx, 400, { s: l.s, b: l.b }); put(sc, 1500 + sx, 470, { s: lerp(2.1, 1, p), o: P(t, hit, .07, lin), b: 14 * (1 - p) });
    [[fw, at(5) + .2, 462], [miss, at(6), 580]].forEach(([e, a2, y]) => put(e, 200 + e.offsetWidth / 2 + sx, y, { o: P(t, a2, .14, lin), s: lerp(1.05, 1, P(t, a2, .3)) }));
    const b = P(t, at(6) + .14, .4), ho = P(t, at(8) - .2, .12), pr = Math.sin(clamp((t - at(8)) / .16) * Math.PI) * .07; fill.style.opacity = ho; btn.style.color = mixc([237, 237, 237], [22, 22, 22], ho);
    put(btn, CX, 880 + 60 * (1 - b), { o: P(t, at(6) + .14, .14, lin), s: 1 - pr });
  });
}

/* 6 · The same question again, said properly. */
{
  const G = `color:${GREEN}`, tx = typed('u2', [[['I’m', 0], ['a', 1], ['backend', 2]], [['developer.', 3], ['I', 4], ['built', 5]], [['a', 6], ['chat', 7], ['app', 8], ['that', 9]], [['5,000', 10, G], ['students', 12, G], ['use.', 13]]], 160);
  const who = tag(GREEN, 'You, second try'), lab = add(`<div class="lab" style="color:${GREEN}">filler words</div>`), num = big('0', 420, `color:${GREEN}`);
  scene(at(9), at(19), [tx, who, lab, num], (t) => {
    const l = land(t, at(9), .05), g = l.s * lerp(1, 1.035, P(t, at(9), 5.4, lin)), x0 = 150; tx.sync(t);
    put(tx, x0 + (tx.offsetWidth * g) / 2, CY + 62, { s: g }); put(who, x0 + who.offsetWidth / 2 + 6, 122);
    const k = P(t, at(11), .4); put(num, 1620, 400, { s: lerp(1.25, 1, k), o: P(t, at(11), .1, lin) }); put(lab, 1620, 644, { o: P(t, at(11), .15, lin) });
  });
}

/* 7 · Four becomes eight. */
{
  const n = big('4', 620, 'font-variant-numeric:tabular-nums'), of = big('/10', 150, 'color:#8d8d92;font-weight:500'), c = typed('h5', [[['Now', 0], ['that’s', 1], ['an', 2], ['answer.', 3]]], 132, { align: 'center' });
  scene(at(19), at(22), [n, of, c], (t) => {
    const r = P(t, at(19) + .06, .62, io), v = Math.round(lerp(4, 8, r)), step = (lerp(4, 8, r) % 1), l = land(t, at(19), .12), pop = P(t, at(19) + .6, .5);
    n.textContent = v; n.style.color = mixc([245, 165, 36], [62, 207, 142], r); put(n, CX - 70, 400, { s: l.s * (1 + .09 * Math.sin(clamp((t - at(19) - .5) / .34) * Math.PI)), b: l.b }); put(of, CX + 265, 560, { o: 1, b: l.b });
    c.sync(t); put(c, CX, 880);
  });
}

/* 8 · How much there is, in three cuts. */
{
  const ROLES = ['Frontend Engineer', 'Backend Engineer', 'Full Stack Developer', 'Data Scientist', 'Product Manager', 'DevOps Engineer', 'iOS Developer', 'UI/UX Designer', 'System Design'];
  const col = add(`<div style="font-size:102px;line-height:150px;font-weight:600;letter-spacing:-.05em;white-space:nowrap;color:#fff">${[...ROLES, ...ROLES].map((r) => `<div>${r}</div>`).join('')}</div>`), rows = [...col.children];
  const a1 = big('24', 520), a2 = big('roles', 180);
  scene(at(22), at(24), [col, a1, a2], (t) => {
    const l = land(t, at(22)), y = K(t, [at(22), 0], [at(24), 1, bez(.25, .6, .4, 1)]) * 150 * 7; col.style.webkitMaskImage = 'none';
    put(col, 900 + col.offsetWidth / 2, 540 + 150 * 9 - 84 - 150 * 1 - y, {}); rows.forEach((r, i) => { const d = Math.abs((i + .5) * 150 - (150 * 9) + (150 * 9 - 84 - 150 - y)) / 150; r.style.opacity = clamp(1 - d * .30) * (d < .55 ? 1 : .42); });
    put(a1, 440, 480, { s: l.s, b: l.b }); put(a2, 440, 790, { s: l.s, b: l.b });
  });
  const CO = ['Amazon', 'Google', 'Microsoft', 'Meta', 'Apple', 'Netflix', 'Uber', 'Airbnb', 'LinkedIn', 'Stripe', 'OpenAI', 'Atlassian', 'Flipkart', 'Swiggy', 'Razorpay', 'PhonePe'];
  const grid = add(`<div style="display:grid;grid-template-columns:repeat(2,440px);gap:18px">${CO.map((c) => `<div class="co">${c}</div>`).join('')}</div>`), cells = [...grid.children], b1 = big('16', 520), b2 = big('companies', 156);
  scene(at(24), at(26), [grid, b1, b2], (t) => {
    const l = land(t, at(24)); put(b1, 480, 480, { s: l.s, b: l.b }); put(b2, 480, 785, { s: l.s, b: l.b }); put(grid, 1380, CY);
    cells.forEach((c, i) => { const p = P(t, at(24) + i * .026, .22); c.style.opacity = p; c.style.transform = `translateY(${((1 - p) * 26).toFixed(1)}px)`; });
  });
  const doc = add(`<div class="doc"><div style="font-size:50px;font-weight:650;letter-spacing:-.04em">Resume</div><div class="ln" style="width:52%"></div><div class="ln" style="width:38%"></div><div style="font-size:34px;font-weight:600;margin-top:44px;letter-spacing:-.03em">Projects</div><div class="hl"><i></i><span>Live chat app with Redis</span></div><div class="ln"></div><div class="ln" style="width:86%"></div><div class="ln" style="width:70%"></div><div class="ln" style="width:78%"></div></div>`), hi = doc.querySelector('.hl i');
  const d1 = typed('h8', [[['Even', 0], ['your', 1]], [['own', 2], ['resume.', 3]]], 164), q = add(`<div class="ask"><span>What if Redis goes down?</span></div>`);
  scene(at(26), at(29), [doc, d1, q], (t) => {
    const l = land(t, at(26)); d1.sync(t); put(d1, 120 + d1.offsetWidth / 2, 430); put(doc, 1495, 580, { s: l.s, b: l.b, r: -3 + 1.2 * P(t, at(26), 1.6, lin) });
    hi.style.width = 100 * P(t, at(26) + .3, .4, io) + '%'; const k = P(t, at(27), .36); put(q, 120 + q.offsetWidth / 2, 800, { o: P(t, at(27), .1, lin), s: lerp(.86, 1, k) });
  });
}

/* 9 · The line, then your turn. The film ends where it began, because the feeds play it again. */
{
  const a = typed('h9', [[['Ace', 0], ['the', 1], ['interview', 2]], [['before', 3], ['it', 4], ['begins.', 5]]], 208, { align: 'center', lh: 1.14, lead: .1 });
  scene(at(29), at(34), [a], (t) => { a.sync(t); put(a, CX, CY - 40, { s: lerp(1, 1.04, P(t, at(29), 2.7, lin)) }); });
  const m = add(`<div style="display:flex;align-items:center;gap:30px;font-size:120px;font-weight:550;letter-spacing:-.055em;line-height:1">${logo(100, '#f0f0f0')}DevPrep</div>`), y = big('Your turn.', 250), u = add('<div style="font-size:60px;letter-spacing:-.03em;color:#f0f0f0;white-space:nowrap">dev-prep-frontend.vercel.app</div>'), f = add('<div class="mu" style="font-size:42px;color:#a6a6aa;white-space:nowrap">Free in early access</div>');
  scene(at(34), 29.7, [m, y, u, f], (t) => { const l = land(t, at(34), .06); put(m, CX, 158, { b: l.b }); put(y, CX, 410, { s: l.s, b: l.b }); put(u, CX, 652, { b: l.b }); put(f, CX, 738, { b: l.b }); });
}

/* ── light, pointer, and the one function that draws a moment ── */
function lights(t) {
  const L = [], p = (x, y, w, h, c, s) => s > .004 && L.push([x, y, w, h, c, s]), on = (a, b, f = .12) => (t >= a && t < b ? P(t, a, f, lin) : 0), dr = Math.sin(t * .9) * .08;
  let a = t < 1.56 ? 1 : 0; p(-.9 + dr, .0, .7, .42, C.cool, .5 * a); p(.9 - dr, .0, .7, .42, C.warm, .46 * a); p(0, -.1, 1.1, .3, C.w, (.3 + env(t) * .3) * a);
  a = on(1.56, 7.42, .01); const bad = K(t, [1.6, .1], [5, .55], [6.6, .8]) * a; p(.95, .55, .55, .8, C.amber, .62 * bad); p(-.9, -.1, .7, .3, C.grey, .3 * a);
  a = on(at(0), at(4)); const bl = Math.exp(-(t - at(0)) * 2.2); p(0, .66, 1.05, .62, C.w, (.28 + 1.1 * bl) * a); p(-.95, .1, .6, .5, C.cool, .7 * a); p(.95, .1, .6, .5, C.warm, .7 * a);
  a = on(at(4), at(9)); p(.55, .7, .9, .5, C.amber, .55 * a * P(t, at(5), .2)); p(-.7, -.05, .8, .4, C.w, .4 * a);
  a = on(at(9), at(19)); p(-.9, .0, .8, .4, C.w, .5 * a); p(.95, .3, .5, .7, C.green, (.34 + env(t) * .2) * a);
  a = on(at(19), at(22)); p(0, .6, 1.1, .6, C.green, (.25 + .75 * P(t, at(19) + .2, .5) * (.55 + .45 * Math.exp(-Math.max(0, t - at(20)) * 2))) * a);
  a = on(at(22), at(24)); p(-.7, .5, .7, .6, C.w, .6 * a); a = on(at(24), at(26)); p(-.7, .5, .7, .6, C.warm, .7 * a); a = on(at(26), at(29)); p(.6, .5, .9, .7, C.cool, .62 * a);
  return L;
}
const horizon = (t) => t < at(29) ? [0, 0, 2.1, .8] : [K(t, [at(29), .02], [at(29) + 1, .17, out], [29.6, .19, lin]), K(t, [at(29), .25], [at(29) + .4, 1.1, lin]), 2.1, .8];
const mouse = [[at(6.4), [1700, 1200]], [at(8) - .16, [1120, 905]], [at(8) + .2, [1120, 905]], [at(9), [1160, 960]]];
function pointer(t) {
  if (t < at(6.4) || t >= at(9)) return (cur.style.display = 'none');
  let i = mouse.findIndex((m) => m[0] > t); if (i < 1) i = mouse.length - 1; const [ta, A] = mouse[i - 1], [tb, B] = mouse[i], e = bez(.5, .05, .2, 1)(clamp((t - ta) / (tb - ta))), c = Math.sin(clamp((t - at(8) + .02) / .17) * Math.PI);
  cur.style.display = ''; cur.style.transform = `translate(${(lerp(A[0], B[0], e) - 8).toFixed(1)}px,${(lerp(A[1], B[1], e) - 6).toFixed(1)}px) scale(${(1.45 * (1 - .13 * c)).toFixed(3)})`; cur.style.transformOrigin = '8px 6px';
}
const all = new Set(scenes.flatMap((s) => s.els));
window.seek = (t) => {
  const on = scenes.filter((s) => t >= s.a && t < s.b), used = new Set(on.flatMap((s) => s.els));
  all.forEach((e) => { if (!used.has(e)) e.style.display = 'none'; }); waveEl.style.display = 'none';
  on.forEach((s) => { s.els.forEach((e) => { if (e.style.display === 'none') e.style.display = e._d || ''; }); s.fn(t); });
  light(t, lights(t), horizon(t)); dust(t, t < 1.56 || t >= at(0) ? .7 : 0); wash(t, []); pointer(t);
};
window.ready = document.fonts.load('600 40px Inter').then(() => document.fonts.ready).then(() => { seek(0); return true; });
if (location.hash) { let s = null; const f = (n) => { s ??= n; seek(((n - s) / 1000 + Number(location.hash.slice(1) || 0)) % DATA.dur); requestAnimationFrame(f); }; window.ready.then(() => requestAnimationFrame(f)); }
