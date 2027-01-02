/* 0 to 43 seconds: the question, Zara, setting up an interview, the room, the first answer. */
const LOGO = 'M440 142H814A338.5 338.5 0 0 1 814 819H632Q597 819 597 784V672H814A190.5 190.5 0 0 0 814 291H452Q415 291 415 254V167Q415 142 440 142ZM440 502H557Q597 502 597 542V672H452Q415 672 415 635V527Q415 502 440 502Z';
const logo = (h, c = 'currentColor') => `<svg viewBox="415 142 738 677" height="${h}" width="${h * 738 / 677}" fill="${c}"><path d="${LOGO}"/></svg>`;
const canvas = (size, css = '') => `<canvas width="${size}" height="${size}" style="width:${size}px;height:${size}px;${css}"></canvas>`;
/** A button: dark at rest, white when the pointer is on it. */
const button = (label, w, h, fs, icon = '') => { const el = add(`<div class="btn" style="width:${w}px;height:${h}px;font-size:${fs}px"><i></i>${icon}<span>${label}</span></div>`); el.fill = el.querySelector('i'); el.hover = (p) => { el.fill.style.opacity = p; el.style.color = mixc([237, 237, 237], [22, 22, 22], p); }; return el; };
const scenes = [];
const scene = (a, b, els, fn) => scenes.push({ a, b, els: els.flat(), fn, on: null });

/* ── 1 · "Be honest." turns into the first line under which the sphere appears ── */
{
  const c1 = caption('z01', { cls: 'q' }), c2 = caption('z02', { cls: 'q' }), dot = add('<div class="dot"></div>'), cv = add(canvas(760));
  const big = add('<div class="h" style="font-size:132px">Be honest.</div>');
  let w1, w2;
  scene(0, 4.9, [c1, c2, dot, cv, big], (t) => {
    w1 ??= c1.offsetWidth; w2 ??= c2.offsetWidth; const gap = 12, x0 = CX - (w1 + gap + w2) / 2 + w1 / 2, y = 176;
    const m = P(t, .98, .62, soft), ex = P(t, 4.0, .4, inn);
    const k = lerp(1, 50 / 132, m);
    put(big, lerp(CX, x0, m), lerp(CY - 6, y, m), { s: k * lerp(.965, 1, P(t, 0, 1.1)), o: (1 - P(t, 1.62, .1, lin)) * P(t, 0, .22, lin), b: 7 * Math.sin(clamp((t - 1.02) / .6) * Math.PI) });
    put(c1, x0, y, { o: P(t, 1.62, .1, lin) * (1 - ex), b: ex * 14 }); c1.spans.forEach((s) => (s.style.opacity = 1));
    put(c2, x0 + w1 / 2 + gap + w2 / 2, y, { o: 1 - ex, b: ex * 14 }); c2.sync(t, 'build');
    put(dot, CX - (w1 + gap + w2) / 2 - 36, y + 2, { o: P(t, 3.55, .3) * (1 - ex), s: lerp(.2, 1, P(t, 3.55, .5)) });
    const a = P(t, 1.12, 1.0, soft), e2 = P(t, 4.1, .62, inn);
    put(cv, CX, lerp(760, 610, a), { o: a * (1 - e2), b: 34 * (1 - P(t, 1.1, .95)) + e2 * 30, s: lerp(.78, 1, a) * (1 + e2 * .22) });
    if (a > 0) orb(cv, t, { size: 760, e: env(t), R: .335, spin: .5 });
  });
}

/* ── 2 · "I'm Zara, your AI interviewer." ── */
{
  const A = add(`<div class="h" style="font-size:150px">I’m Zara,</div>`), B = add('<div class="h" style="font-size:150px">your AI</div>'), C = add('<div class="h" style="font-size:150px;letter-spacing:0"></div>');
  const letters = [...'interviewer'].map((ch) => { const s = document.createElement('span'); s.textContent = ch; s.style.display = 'inline-block'; C.appendChild(s); return s; });
  let wa, wb, lw;
  scene(4.2, 7.6, [A, B, C], (t) => {
    wa ??= A.offsetWidth; wb ??= B.offsetWidth; lw ??= letters.map((s) => s.offsetWidth - 7);
    const wc = lw.reduce((a, b) => a + b), sp = 44;
    const xa = 0, xb = xa + wa / 2 + sp + wb / 2, xc = xb + wb / 2 + sp + wc / 2;
    const cam = K(t, [4.3, 90], [5.05, xa, out], [5.18, xa], [5.62, xb, soft], [6.02, xc, soft]), z = K(t, [4.22, 8.2], [5.05, 1.12, bez(.2, .7, .2, 1)], [5.6, 1], [6.1, 1]);
    const spread = P(t, 6.25, .95, io), gone = P(t, 6.72, .6, inn), y = CY;
    const f = (x) => clamp(Math.abs(x - cam) / 620); // distance from the focus
    const show = (el, x, a) => put(el, CX + (x - cam) * z, y, { s: z, o: a * lerp(1, .22, f(x)) * (1 - P(t, 6.2, .35, lin)), b: f(x) * 11 + K(t, [4.22, 18], [4.8, 0, out]) * (el === A ? 1 : 0) });
    show(A, xa, P(t, 4.22, .18, lin)); show(B, xb, P(t, 4.8, .3, lin));
    put(C, CX + (xc - cam) * z, y, { s: z * lerp(1, .8, spread), o: P(t, 5.0, .3, lin), b: f(xc) * 11 });
    let run = 0; letters.forEach((s, i) => { const c0 = run + lw[i] / 2 - wc / 2; run += lw[i]; const to = (i - (letters.length - 1) / 2) * 172; s.style.transform = `translateX(${(lerp(c0, to, spread) - (c0 + (i - 5) * 7)).toFixed(2)}px) scale(${lerp(1, .42, gone).toFixed(3)},${lerp(1, 1.5 * Math.abs(Math.sin(i * 1.7 + .6)) + .2, gone).toFixed(3)})`; s.style.opacity = 1 - gone; s.style.filter = gone > 0 ? `blur(${(gone * 12).toFixed(1)}px)` : ''; });
  });
}

/* ── 3 · Waveform, then it gathers into the round microphone button ── */
{
  const cap = caption('z04'), dot = add('<div class="dot" style="background:#fff;box-shadow:0 0 40px 14px rgba(255,255,255,.6)"></div>');
  scene(6.6, 10.4, [cap, dot], (t) => {
    const ex = P(t, 9.35, .4, inn), conv = P(t, 9.42, .68, io);
    put(cap, CX, 810, { o: P(t, 7.4, .4) * (1 - ex), b: ex * 10 }); cap.sync(t);
    wave(t, { o: P(t, 6.75, .5, lin) * (1 - P(t, 10.0, .22, lin)), y: lerp(lerp(CY + 12, CY - 40, P(t, 7.3, .7, io)), 470, conv), conv, grow: P(t, 6.8, .9), idle: .09 });
    put(dot, CX, 470, { o: win(t, 9.85, .22, 10.3, .2), s: lerp(.4, 5, P(t, 9.85, .4)) });
  });
}

/* ── 4 · Start an interview → the dialog grows out of the button ── */
const dialog = add('<div class="panel" style="border-radius:84px"></div>');
{
  const label = add('<div class="h" style="font-size:64px;letter-spacing:-.045em;color:#141416">Start an interview</div>');
  const fill = add('<div style="width:170px;height:170px;border-radius:50%;background:#fff;box-shadow:0 24px 60px rgba(0,0,0,.28)"></div>'), mic = add(`<div style="color:#fff">${ic('mic', 66, 1.9)}</div>`), micD = add(`<div style="color:#101012">${ic('mic', 66, 1.9)}</div>`);
  const inner = add('<div style="position:absolute;left:50%;top:50%;width:1240px;height:620px;margin:-310px 0 0 -620px"></div>', dialog);
  const title = add('<div class="abs" style="left:52px;top:40px;font-size:34px;letter-spacing:-.04em">Choose your interview</div>', inner);
  const close = add(`<div class="abs mu" style="left:1156px;top:42px">${ic('x', 36, 1.8)}</div>`, inner);
  const cards = [
    ['By role', '24 roles, from Frontend Engineer to Product Manager, at three levels.'],
    ['By company', '16 companies, from Amazon to PhonePe, each with its own style.'],
  ].map(([h, b], i) => {
    const c = add(`<div class="abs card" style="left:${52 + i * 578}px;top:118px;width:558px;height:450px;border-radius:26px;overflow:hidden"><div class="hv" style="position:absolute;inset:0;background:#232325"></div><div class="rim" style="position:absolute;inset:-1.5px;border-radius:26px;border:2.5px solid #d9d9dc"></div>${canvas(190, 'position:absolute;left:24px;top:20px')}<div class="tx" style="position:absolute;left:36px;bottom:34px;width:470px"><div style="font-size:42px;letter-spacing:-.045em">${h}</div><div class="mu" style="font-size:28px;line-height:1.4;margin-top:12px;color:#a6a6aa">${b}</div></div></div>`, inner);
    return { c, hv: c.querySelector('.hv'), rim: c.querySelector('.rim'), cv: c.querySelector('canvas'), tx: c.querySelector('.tx') };
  });
  scene(9.9, 15.95, [label, mic, micD, fill, dialog], (t) => {
    const inn0 = P(t, 9.98, .6), hov = P(t, 11.42, .22), press = Math.sin(clamp((t - 12.02) / .16) * Math.PI) * .07, open = P(t, 12.12, .72);
    const zoom = P(t, 14.55, .75, soft), up = P(t, 15.38, .5, inn);
    const w = lerp(170, 1240, open), h = lerp(170, 620, P(t, 12.18, .74)), cy = lerp(470, CY, open);
    put(label, CX, lerp(686, 640, inn0), { o: P(t, 10.1, .4) * (1 - P(t, 12.08, .16, lin)), b: 12 * (1 - P(t, 10.1, .5)) });
    dialog.style.width = w + 'px'; dialog.style.height = h + 'px'; dialog.style.borderRadius = lerp(85, 38, open) + 'px';
    const z = lerp(1, 1.5, zoom), fx = lerp(0, 335, zoom), fy = lerp(0, -24, zoom);
    put(dialog, CX + fx * z * .86, cy + fy * z - up * 1260, { s: z * lerp(.3, 1, inn0) * (1 - press), o: P(t, 9.98, .2, lin) });
    dialog.at = (x, y) => [CX + fx * z * .86 + (x - 620) * z, cy + fy * z - up * 1260 + (y - 310) * z];
    const mo = P(t, 10.05, .3, lin) * (1 - P(t, 12.1, .1, lin));
    put(fill, CX, 470, { o: hov * (1 - P(t, 12.12, .2, lin)), s: (1 - press) * lerp(.9, 1, hov) }); put(mic, CX, 470, { o: mo * (1 - hov), s: 1 - press }); put(micD, CX, 470, { o: mo * hov, s: 1 - press });
    vis(title, P(t, 12.5, .3)); vis(close, P(t, 12.56, .3));
    const on = [Math.max(win(t, 12.98, .2, 13.95, .25), P(t, 14.4, .25)), win(t, 13.85, .2, 14.5, .25)];
    cards.forEach((k, i) => {
      const a = P(t, 12.42 + i * .07, .5); k.c.style.transform = `translateY(${((1 - a) * 34).toFixed(1)}px)`; vis(k.c, a * (i ? lerp(1, .45, zoom) : 1)); k.hv.style.opacity = on[i]; k.rim.style.opacity = on[i] * .9;
      vis(k.tx, P(t, 12.58 + i * .07, .4));
      orb(k.cv, t, { size: 190, e: .12 + .25 * on[i], seed: i * 2 + 1, rows: 15, cols: 44, dot: 2.1, R: .37, spin: i ? -.9 : .9 });
    });
  });
}

/* ── 5 · "Tailor it" is the headline, then the same words become the label of the form ── */
const form = add('<div style="width:1120px;height:560px"></div>');
{
  const head = add('<div class="h" style="font-size:120px">Tailor it</div>'), ech = [1, 2, 3].map(() => add('<div class="h" style="font-size:120px">Tailor it</div>')), say = add('<div class="h" style="font-size:120px">Say it out loud</div>'), dot = add('<div class="dot" style="width:22px;height:22px"></div>');
  const sub = add('<div class="abs mu" style="left:4px;top:-8px;font-size:30px;color:#a5a5a9">Target job description</div>', form);
  const box = add('<div class="abs" style="left:0;top:54px;width:1120px;height:278px;border-radius:26px;border:2px solid #4a4a4d;background:rgba(10,10,11,.74);overflow:hidden"><div class="tt" style="position:absolute;left:40px;top:34px;width:1040px;font-size:42px;line-height:1.42;letter-spacing:-.035em;color:#f2f2f2"></div></div>', form), tt = box.querySelector('.tt');
  const res = add(`<div class="abs" style="left:4px;top:378px;display:flex;align-items:center;gap:18px;font-size:30px;color:#dcdcde;letter-spacing:-.03em;height:88px"><span style="width:34px;height:34px;border-radius:9px;border:2px solid #77777b;background:rgba(20,20,21,.7)"></span>Ask about my resume</div>`, form);
  const go = button('Choose a level', 316, 88, 31);
  const TXT = 'Backend Engineer. Scale a payments API used by millions, with Node.js and PostgreSQL.';
  let wh, ws;
  scene(15.5, 22.3, [head, ech, say, dot, form, go], (t) => {
    wh ??= head.offsetWidth; ws ??= say.offsetWidth;
    const a = P(t, 15.72, .74), side = P(t, 16.42, .55, soft), lab = P(t, 17.62, .74, soft), push = P(t, 20.68, .7, soft), up = P(t, 21.78, .42, inn);
    const tot = wh + 92 + ws, xh = CX - tot / 2 + wh / 2, FY = 548, s0 = 62 / 120;
    const fx = CX - 560, hx = lerp(lerp(CX, xh, side), fx + (wh * s0) / 2 + 2, lab), hy = lerp(lerp(1230, CY, a), 206, lab);
    // the camera moves in on the button while the rest of the form leaves the frame
    const bx0 = CX + 560 - 158, by0 = FY - 280 + 422, z = lerp(1, 2.35, push), bx = lerp(bx0, CX, push), by = lerp(by0, CY, push);
    const map = (x, y) => [bx + (x - bx0) * z, by + (y - by0) * z];
    const rest = 1 - P(t, 20.8, .42, lin), [mx, my] = map(hx, hy);
    put(head, mx, my, { s: lerp(lerp(3.1, 1, a), s0, lab) * z, o: P(t, 15.72, .16, lin) * rest, b: 24 * (1 - P(t, 15.72, .6)) });
    ech.forEach((e, i) => put(e, CX, lerp(1230, CY, a) - (i + 1) * 74 * (1 - a) - (i + 1) * 30 * (1 - P(t, 15.8, .75, io)), { s: lerp(3.1, 1, a), o: .3 / (i + 1) * (1 - P(t, 15.95, .45, lin)) * P(t, 15.72, .1, lin), b: 8 + i * 5 }));
    put(say, CX + tot / 2 - ws / 2, CY, { o: P(t, 16.55, .35, lin) * (1 - P(t, 17.62, .3, lin)), b: 16 * (1 - P(t, 16.55, .5)) + 16 * P(t, 17.62, .3, lin), s: lerp(.94, 1, P(t, 16.55, .6)) });
    put(dot, CX - tot / 2 + wh + 46, CY + 8, { o: P(t, 16.5, .3) * (1 - P(t, 17.62, .25, lin)), s: lerp(.1, 1, P(t, 16.5, .5)) });
    const [cx, cy] = map(CX, FY); put(form, cx, cy, { s: z, o: P(t, 17.78, .3, lin) * rest });
    const g = P(t, 17.8, .6); box.style.height = lerp(40, 278, g) + 'px'; vis(sub, P(t, 18.05, .35)); vis(res, P(t, 18.4, .4));
    const n = Math.round(clamp((t - 18.35) / 1.75) * TXT.length); tt.innerHTML = TXT.slice(0, n) + `<span style="display:inline-block;width:4px;height:48px;margin:0 0 -9px 4px;border-radius:2px;background:#fff;opacity:${n < TXT.length || Math.floor(t * 2.2) % 2 ? 1 : 0}"></span>`;
    const hov = P(t, 20.52, .16), press = Math.sin(clamp((t - 21.5) / .15) * Math.PI) * .05;
    go.hover(hov); put(go, bx, by - up * 900, { s: z * (1 - press), o: P(t, 18.5, .4), b: 9 * P(t, 21.72, .3, lin) });
    form.btn = [bx, by - up * 900, z];
  });
}

/* ── 6 · The same subject at three levels; the cards then become the rows of the form ── */
const setup = add('<div class="panel" style="z-index:2;width:1060px;height:930px;border-radius:40px"></div>');
{
  const data = [['Fresher', 'Fundamentals and how you think'], ['Mid-level', 'Real-world trade-offs'], ['Senior', 'Architecture and scale']], ids = ['z07', 'z08', 'z09'];
  const caps = [caption('z07', { cls: 'left', lines: [3, 3, 2] }), caption('z08', { cls: 'left', lines: [3, 2, 2] }), caption('z09', { cls: 'left', lines: [3, 2, 2] })];
  caps.forEach((c) => (c.style.fontSize = '58px'));
  const cards = data.map(([h, b]) => { const el = add(`<div style="border:2px solid #2b2b2b;background:#111112;overflow:hidden"><div class="sel" style="position:absolute;inset:-2px;border:3px solid #f0f0f0;border-radius:inherit"></div>${canvas(210, 'position:absolute;left:0;top:50%;transform-origin:0 50%')}<div class="tx" style="position:absolute;top:50%;transform-origin:0 50%;white-space:nowrap"><div style="font-size:62px;letter-spacing:-.05em;line-height:1.1">${h}</div><div class="mu" style="font-size:31px;margin-top:10px;color:#98989c">${b}</div></div><div class="rd" style="position:absolute;top:50%;border-radius:50%;border:2.5px solid #5a5a5e"><b style="position:absolute;inset:7px;border-radius:50%;background:#f0f0f0"></b></div></div>`); return { el, cv: el.querySelector('canvas'), tx: el.querySelector('.tx'), sel: el.querySelector('.sel'), rd: el.querySelector('.rd'), rb: el.querySelector('.rd b') }; });
  const lv = add('<div class="abs mu" style="left:60px;top:36px;font-size:30px">Level</div>', setup);
  add('<div class="abs" style="left:60px;top:560px;width:940px;height:1.5px;background:#262626"></div>', setup);
  add('<div class="abs" style="left:60px;top:598px;font-size:36px;letter-spacing:-.04em">Microphone</div>', setup);
  add('<div class="abs mu" style="left:60px;top:650px;font-size:25px">Zara listens and replies by voice.</div>', setup);
  const ok = add(`<div class="abs" style="left:846px;top:612px;display:flex;gap:12px;align-items:center;font-size:30px;color:#3ecf8e;letter-spacing:-.03em">${ic('check', 32, 2.4)}Allowed</div>`, setup);
  const meter = add(`<div class="abs" style="left:60px;top:722px;width:940px;height:30px;display:grid;grid-template-columns:repeat(36,1fr);gap:7px">${'<span style="border-radius:5px"></span>'.repeat(36)}</div>`, setup), segs = [...meter.children];
  const hint = add('<div class="abs mu" style="left:60px;top:826px;font-size:27px">Say hello</div>', setup);
  const allow = button('Allow microphone', 320, 76, 27), start = button('Start interview', 316, 84, 30); allow.style.zIndex = start.style.zIndex = 3;
  scene(21.75, 33.5, [caps, setup, cards.map((c) => c.el), allow, start], (t) => {
    const k = P(t, 30.08, .66, soft), pan = P(t, 30.72, .62, soft), up = P(t, 32.98, .5, inn);
    const idx = K(t, [21.95, -1.05], [22.62, 0, out], [24.72, 0], [25.2, 1, soft], [26.92, 1], [27.4, 2, soft]);
    const z = lerp(lerp(.94, 1, k), 1.22, pan), PY = lerp(560, 306, pan) - up * 1300, sway = (1 - k) * 2.2;
    const local = (x, y) => [CX + (x - 530) * z, PY + (y - 465) * z];
    put(setup, ...local(530, 465), { s: z, o: P(t, 30.17, .13, lin), b: 12 * (1 - P(t, 30.17, .36)), r: k < 1 && t > 30 ? -sway : 0 });
    cards.forEach((c, i) => {
      const d = i - idx, ad = Math.abs(d), [rx, ry] = local(530, 152 + i * 138), e = Math.abs(d) < .6 ? env(t) : 0;
      const ww = lerp(1010, 940, k), hh = lerp(268, 122, k), ss = lerp(1 - .07 * Math.min(ad, 2), z, k);
      c.el.style.width = ww + 'px'; c.el.style.height = hh + 'px'; c.el.style.borderRadius = lerp(44, 22, k) + 'px';
      put(c.el, lerp(1236, rx, k), lerp(CY + d * 318, ry, k), { s: ss, o: lerp(clamp(1 - .78 * ad), 1, k) * (ad > 1.4 && k === 0 ? 0 : 1), b: (1 - k) * Math.min(ad, 1) * 3.5, pre: k < 1 ? `perspective(1500px) rotateX(${(-d * 20 * (1 - k)).toFixed(2)}deg)` : '' });
      const os = lerp(1, .46, k); c.cv.style.transform = `translate(${lerp(34, 18, k)}px,-50%) scale(${os})`; c.tx.style.transform = `translateY(-50%) scale(${lerp(1, .56, k)})`; c.tx.style.left = lerp(282, 138, k) + 'px';
      c.el.style.zIndex = 3; const sel = P(t, 30.62, .3) * (i === 2); c.sel.style.opacity = sel; c.rd.style.cssText += `;right:36px;width:38px;height:38px;margin-top:-19px;opacity:${k};border-color:${sel > .5 ? '#f0f0f0' : '#5a5a5e'}`; c.rb.style.opacity = sel;
      if (ad < 1.5 || k > 0) orb(c.cv, t, { size: 210, e: e * 1.1 + .05, seed: 1 + i * 1.9, rows: 17, cols: 50, dot: 2.1, R: .37, spin: .8 + i * .25 });
    });
    caps.forEach((c, i) => { const d = i - idx, L = LINES[ids[i]]; put(c, 120 + c.offsetWidth / 2, CY - d * -130, { o: clamp(1 - Math.abs(d) * 2.4) * P(t, i ? 0 : 22.5, .4) * (1 - P(t, 30.0, .15, lin)), b: Math.min(Math.abs(d), 1) * 12 }); c.sync(t); });
    const done = P(t, 31.34, .24), ah = P(t, 31.02, .16) , pr = Math.sin(clamp((t - 31.2) / .14) * Math.PI) * .05;
    allow.hover(ah); put(allow, ...local(840, 636), { s: z * (1 - pr), o: P(t, 30.3, .3, lin) * (1 - P(t, 31.25, .1, lin)) }); vis(ok, done);
    const lvl = clamp(env(t) * 1.25) * done; segs.forEach((s, i) => (s.style.background = i / 36 < lvl ? '#ededed' : '#222224')); hint.textContent = done > .2 ? 'Say hello' : 'Allow your microphone to continue';
    const sh = P(t, 32.56, .16), sp = Math.sin(clamp((t - 32.82) / .15) * Math.PI) * .05;
    start.hover(sh); put(start, ...local(842, 842), { s: z * (1 - sp), o: P(t, 30.35, .3, lin) * lerp(.5, 1, done) });
    setup.local = local;
  });
}

/* ── 7 · The interview room, drawn from the app's own layout ── */
const room = add('<div style="width:1855px;height:1043px;background:#0f0f0f;letter-spacing:-.01em;font-weight:400;overflow:hidden"></div>');
{
  const A = (css, html) => add(`<div class="abs" style="${css}">${html}</div>`, room);
  A('left:237px;top:28px;display:flex;align-items:center;gap:10px;font-size:22px;font-weight:600;letter-spacing:-.04em', logo(21) + 'DevPrep');
  A('left:237px;top:112px;display:flex;align-items:center;gap:12px;font-size:15px', '<span style="width:10px;height:10px;border-radius:50%;background:#3ecf8e"></span>Backend Engineer');
  A('left:502px;top:108px;width:1px;height:20px;background:#2b2b2b', ''); A('left:1364px;top:108px;width:1px;height:20px;background:#2b2b2b', '');
  ['System Design', 'REST APIs', 'Databases'].forEach((s, i) => A(`left:${621 + i * 232}px;top:100px;width:166px;text-align:center;font-size:15px`, `${s}<span style="display:block;margin-top:10px;height:5px;border-radius:9px;background:#e8e8e8"></span>`));
  const clock = A('left:1452px;top:92px;height:48px;padding:0 20px;border-radius:99px;background:#1a1a1a;box-shadow:inset 0 0 0 1px #222;display:flex;align-items:center;gap:12px;font-size:18px;font-weight:600;letter-spacing:.02em;font-variant-numeric:tabular-nums', ic('clock-3', 20) + '<span></span>').lastChild;
  A('left:237px;top:198px;display:flex;align-items:center;gap:12px;font-size:15px', `<span style="color:#f2555a">${ic('mic', 20)}</span>Mic active`);
  const bars = A('left:786px;top:194px;display:flex;align-items:flex-end;gap:3px;height:22px', [9, 12, 15, 18, 22].map((h) => `<span style="width:5px;height:${h}px;border-radius:9px"></span>`).join('')).children;
  A('left:237px;top:250px;height:40px;padding:0 16px;border-radius:99px;background:#141414;box-shadow:inset 0 0 0 1px #222;display:flex;align-items:center;gap:10px;font-size:15px', '<span style="width:10px;height:10px;border-radius:50%;background:#2b2b2b"></span>Camera preview');
  A('left:237px;top:306px;width:590px;height:332px;border-radius:16px;box-shadow:inset 0 0 0 1px #222;display:flex;flex-direction:column;gap:16px;align-items:center;justify-content:center;font-size:19px', ic('camera', 52, 1.4) + 'Camera is off');
  const chat = A('left:889px;top:160px;width:966px;height:883px;background:#0f0f0f;border-left:1px solid #2b2b2b;box-shadow:-40px 0 80px rgba(0,0,0,.5)', '');
  const B = (css, html) => add(`<div class="abs" style="${css}">${html}</div>`, chat);
  const ring = B('left:42px;top:30px;width:52px;height:52px;border-radius:50%;background:#1d1d1d;display:grid;place-items:center;font-size:22px;font-weight:700', 'D.');
  B('left:110px;top:36px;font-size:15.5px;font-weight:600', 'DevPrep Interviewer'); const st = B('left:110px;top:58px;font-size:14.5px;color:#4c8dff', '');
  const ai = (y, s, tm) => B(`left:70px;top:${y}px;width:480px`, `<div style="font-size:15px;line-height:1.36;color:#ededed">${s}</div><div style="font-size:13px;color:#bcbcbc;margin-top:6px">${tm}</div>`);
  const me = (y, s, w) => B(`left:${560 - w}px;top:${y}px;width:${w}px;border-radius:16px;background:#1d1d1d;padding:14px 20px;font-size:15px;line-height:1.36`, s);
  const msgs = [ai(112, 'When does an index slow you down?', '10:42 AM'), me(178, 'On every write, because the index has to be updated too.', 330), ai(264, 'Good. Now, writes just doubled. Which indexes go first?', '10:43 AM')];
  const dots = B('left:484px;top:336px;height:46px;border-radius:16px;background:#1d1d1d;padding:0 20px;display:flex;align-items:center;gap:6px', '<span></span><span></span><span></span>'); [...dots.children].forEach((d) => (d.style.cssText = 'width:6px;height:6px;border-radius:50%;background:#ededed'));
  scene(32.9, 37.4, [room], (t) => {
    const a = P(t, 32.95, .8), push = P(t, 33.95, 1.35, soft), off = P(t, 36.62, .66, io), z0 = 1.0351, z = lerp(lerp(1.07, 1, a), 2.28, push) * z0;
    const fx = lerp(927.5, 1206, push), fy = lerp(521.5, 378, push);
    put(room, CX + (927.5 - fx) * z - off * 2250, CY + (521.5 - fy) * z, { s: z, o: P(t, 32.95, .22, lin) * (1 - P(t, 37.0, .34, lin)) });
    const sl = P(t, 33.55, .62); chat.style.transform = `translateX(${((1 - sl) * 990).toFixed(1)}px)`;
    clock.textContent = `08:${String(12 + Math.floor(t - 33)).padStart(2, '0')}`;
    const speak = t > 34.3 && t < 35.75, mine = t > 36.05; st.textContent = mine ? 'Listening to you…' : speak ? 'Speaking to you…' : t < 34.3 ? 'Speaking to you…' : 'Your turn — go ahead';
    ring.style.boxShadow = `0 0 0 ${(speak ? 2 + env(t) * 7 : 0).toFixed(1)}px rgba(255,255,255,.22)`;
    msgs.forEach((m, i) => { const p = P(t, 33.75 + i * .1, .5); vis(m, p); m.style.transform = `translateY(${((1 - p) * 14).toFixed(1)}px)`; });
    vis(dots, P(t, 36.05, .2)); [...dots.children].forEach((d, i) => { d.style.opacity = .35 + .65 * Math.pow(Math.sin(t * 5 - i * .7), 2); });
    [...bars].forEach((b, i) => (b.style.background = i < (mine ? 3 : 1) ? '#e8e8e8' : '#2b2b2b'));
  });
}

/* ── 8 · The answer, heard and written down as it is spoken ── */
{
  const cap = caption('c01', { cls: 'left', lines: [6, 6, 4] }); cap.style.fontSize = '58px';
  const you = add('<div class="chip">You</div>'), live = add('<div class="chip">Live transcript</div>');
  scene(36.6, 43.5, [cap, you, live], (t) => {
    const a = P(t, 36.66, .72, soft), ex = P(t, 42.75, .5, inn);
    wave(t, { o: (1 - P(t, 42.9, .4, lin)) * P(t, 36.62, .2, lin), x: (1 - a) * 1900, y: 400 - ex * 130, gain: 1.05, idle: .05 });
    const w = cap.offsetWidth, x = 620 + w / 2; put(cap, x, 800, { o: P(t, 37.05, .5) * (1 - ex), b: ex * 10 }); cap.sync(t);
    put(you, 590 - you.offsetWidth / 2, 729, { o: P(t, 37.15, .4) * (1 - ex) }); put(live, 590 - live.offsetWidth / 2, 800, { o: P(t, 37.25, .4) * (1 - ex) });
  });
}
