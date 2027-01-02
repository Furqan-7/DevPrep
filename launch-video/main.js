/* Light, washes, pointer, and the single function that draws a moment in time. */
const light = makeLight('light', 0), wash = makeLight('wash', 1);
const C = { w: [.95, .97, 1], cool: [.84, .87, .93], warm: [1, .88, .74], grey: [.60, .61, .64], amber: [1, .58, .12], green: [.20, .86, .52] };

function lights(t) {
  const L = [], p = (x, y, w, h, c, s) => s > .004 && L.push([x, y, w, h, c, s]), dr = Math.sin(t * .5), dr2 = Math.cos(t * .37);
  // sphere, opening
  let a = win(t, 1.0, .8, 4.9, .6); p(-.95 + dr * .05, .02, .62, .42, C.cool, .42 * a); p(.95, .0 + dr2 * .05, .7, .4, C.warm, .36 * a); p(0, -.12, .8, .22, C.w, .42 * a);
  a = win(t, 4.2, .4, 7.2, .8); p(-1 + (t - 4.5) * .16, .1, .6, .5, C.w, .3 * a); p(1, .9, .6, .4, C.warm, .26 * a);
  // waveform: light on both sides
  a = win(t, 6.7, .7, 10.2, .5); p(-.98, .48, .34, .5, C.cool, .62 * a); p(.98, .5, .34, .5, C.warm, .66 * a);
  // the bright field behind the button and the dialog
  a = win(t, 9.85, .7, 15.95, .42, soft, inn); const r = P(t, 15.4, .55, inn) * .9;
  p(-.55 + dr * .14, .95 + r, .95, .75, C.w, 2.3 * a); p(.8 + dr2 * .1, .8 + r, .6, .6, C.cool, .95 * a); p(-.95, .0 + r, .6, .55, C.grey, .9 * a); p(.5 - dr * .16, -.02 + r, 1.05, .62, C.warm, 2.2 * a); p(0, .5 + r, 1.5, 1.0, C.w, .95 * a);
  // headline and form
  a = win(t, 15.7, .5, 17.9, .8); p(0, -.16, .9, .34, C.warm, .75 * a); p(-.5, -.2, .5, .3, C.w, .4 * a);
  a = win(t, 17.7, .9, 22.1, .5); p(-.8 + dr * .1, .02, .62, .46, C.w, .78 * a); p(.15, -.1, .7, .36, C.grey, .7 * a); p(.88, .04 + dr2 * .05, .6, .5, C.warm, .85 * a);
  a = win(t, 20.9, .5, 22.2, .4); p(-.55, .5, .5, .24, C.w, .55 * a); p(.55, .5, .5, .24, C.warm, .6 * a);
  // levels: the edge beside the card is lit as it speaks, in a slightly different tone each time
  for (const [x, c, s, e] of [[1.02, C.w, 22.5, 24.9], [1.02, C.cool, 24.9, 27.1], [1.02, C.warm, 27.1, 30.2]]) { a = win(t, s, .5, e, .5) * (.6 + env(t) * .5); p(x, .5, .22, .56, c, .95 * a); }
  a = win(t, 22.2, .6, 30.3, .5); p(-.5, -.2, .8, .3, C.grey, .35 * a);
  // form with the microphone check
  a = win(t, 30.05, .6, 33.5, .45, soft, inn); p(-.75 + dr * .12, .9, .8, .75, C.w, 2.2 * a); p(.9, .25 + dr2 * .1, .7, .8, C.warm, 2.1 * a); p(-.95, .0, .6, .5, C.cool, .9 * a); p(0, .5, 1.5, 1.0, C.w, .9 * a);
  // listening
  a = win(t, 36.7, .7, 43.3, .6); p(-.98, .58, .32, .5, C.cool, (.35 + env(t) * .35) * a); p(.98, .6, .32, .5, C.warm, (.38 + env(t) * .35) * a); p(0, -.2, 1, .26, C.grey, .35 * a);
  a = win(t, 43.0, .4, 46.9, .7); p(-.9, .95, .6, .4, C.w, .3 * a); p(.95, .02, .6, .4, C.warm, .36 * a);
  a = win(t, 45.9, .5, 47.4, .7); p(0, .5, .95, .32, C.w, .75 * a);
  // first try is amber, the better one is green: the app's own score colours
  a = win(t, 47.3, 1.2, 51.5, .7); p(-.5, -.14, .8, .32, C.w, .36 * a); p(.5, -.14, .8, .3, C.warm, .36 * a);
  a = win(t, 49.9, .5, 51.7, .6); p(.1, -.14, 1.0, .36, C.amber, .7 * a);
  a = win(t, 51.4, .8, 56.3, .6); p(-.75, -.1, .7, .36, C.cool, .5 * a); p(.75, -.1, .7, .36, C.warm, .5 * a);
  a = win(t, 55.95, .45, 57.6, .8); p(-.2, -.12, 1.0, .4, C.green, .6 * a); p(.75, -.1, .5, .34, C.w, .22 * a);
  a = win(t, 57.0, .8, 60.2, .6); p(-.6, -.18, .7, .34, C.w, .55 * a); p(.65, -.16, .7, .34, C.warm, .6 * a);
  // roles
  a = win(t, 59.7, .6, 65.3, .6); p(-.95, .1, .4, .5, C.cool, .34 * a); p(.95, .2, .4, .6, C.warm, .34 * a);
  a = win(t, 65.0, .6, 68.4, .6); p(0, -.16, 1.1, .32, C.w, .42 * a); p(.9, 1.0, .5, .4, C.warm, .32 * a);
  a = win(t, 67.95, .5, 72.9, .7); p(-.95, .55, .28, .7, C.w, .42 * a * (1 - P(t, 69, 1)) + .0); p(.95, .55, .28, .7, C.warm, .42 * a * (1 - P(t, 69, 1))); p(-.45, -.14, .7, .3, C.w, .46 * a); p(.6, -.14, .7, .3, C.warm, .46 * a);
  // the project question
  a = win(t, 72.5, .7, 77.6, .6); p(-.72, .56, .34, .2, C.w, .4 * a); p(.72, .56, .34, .2, C.warm, .46 * a); p(0, -.16, 1, .28, C.grey, .4 * a);
  a = win(t, 77.4, .7, 79.2, .5); p(.15, -.1, .95, .4, C.green, .62 * a); p(-.6, -.1, .6, .36, C.w, .45 * a);
  // the result
  a = win(t, 78.6, .8, 86.6, .6); p(-.95, .06 + dr * .04, .5, .42, C.green, .36 * a); p(.95, .04, .55, .42, C.warm, .32 * a); p(0, .68, .42, .34, C.green, (.07 + env(t) * .07) * a);
  return L;
}
// the horizon of the DevPrep home page, at the start and at the end
const horizon = (t) => t < 2.2 ? [K(t, [0, .085], [.95, .105, lin], [1.75, .42, soft]), K(t, [0, .5], [.4, 1, lin], [1.0, 1], [1.6, 0, lin]), 2.1, .78]
  : [K(t, [86.3, .02], [87.5, .20, out], [89.1, .215, lin]), K(t, [86.3, 0], [87.0, 1.05, lin], [89.0, 1], [89.4, 0, lin]), 2.1, .8];

/** Light that passes in front of everything and hides a change: rises from below, covers, then clears to the sides. */
function washes(t) {
  const L = [], go = (a, pk, b, c1, c2, s = 1) => {
    a -= .14; if (t < a || t > b) return; const ss = (x) => x * x * (3 - 2 * x), up = ss(P(t, a, pk - a, lin)), cl = P(t, pk, b - pk, io);
    const k = -Math.log(1 - .97 * up * (1 - ss(P(t, pk, b - pk, lin)))) / 3.507 * s; // the eye sees an even swell, not a flash
    L.push([-.3 - cl * .8, lerp(-.55, .30, up) - cl * .2, .95, .72, c1, 3.1 * k], [.35 + cl * .8, lerp(-.6, .28, up) - cl * .2, .95, .70, c2, 3.0 * k], [0, lerp(-.7, .5, up) + cl * .1, 1.2, .62, C.w, 2.3 * k]);
  };
  go(.92, 1.3, 1.9, C.w, C.cool, .2); go(3.98, 4.34, 5.0, C.w, C.warm, .34); go(78.28, 78.68, 79.45, [.66, 1, .82], C.w, .6); go(86.08, 86.46, 87.1, C.w, C.warm, .5);
  const fl = (a, d, s, c = C.w) => { const k = Math.sin(clamp((t - a) / d) * Math.PI) * s; if (k > 0) L.push([0, .5, 1.1, .5, c, k]); };
  fl(9.82, .5, .8); fl(46.55, .6, .5); fl(72.5, .5, .3, C.warm);
  return L;
}

/* ── pointer ── */
const cur = document.getElementById('cur');
const CLICKS = [12.02, 15.14, 21.5, 31.2, 32.82, 51.22, 60.22, 63.32, 68.04, 72.3, 78.2];
// [from, to, size, [[time, position or function that gives it], …]]
const dl = (x, y) => () => dialog.at(x, y), st = (x, y) => () => setup.local(x, y), pk = (x, y) => () => pick.at(x, y);
const PATHS = [
  [10.55, 15.9, 1.1, [[10.6, [1560, 1150]], [11.42, [1002, 512]], [12.3, [1002, 512]], [12.98, dl(430, 250)], [13.35, dl(440, 256)], [13.86, dl(1000, 250)], [14.05, dl(1008, 254)], [14.5, dl(442, 246)], [15.3, dl(448, 252)], [15.85, () => { const p = dialog.at(448, 252); return [p[0] - 120, p[1] + 900]; }]]],
  [19.3, 22.2, 1.1, [[19.4, [1750, 1160]], [20.5, [1478, 714]], [20.68, [1478, 714]], [21.38, [1236, 594]], [21.66, [1236, 594]], [22.15, [1240, 1180]]]],
  [30.35, 33.5, 1.1, [[30.4, [1680, 1160]], [31.0, st(960, 654)], [31.45, st(960, 654)], [32.0, st(900, 786)], [32.54, st(966, 862)], [32.95, st(966, 862)], [33.4, [1500, 1190]]]],
  [45.6, 52.3, 1.1, [[45.62, [1080, 1250]], [46.25, [1092, 560]], [46.7, [1092, 560]], [47.4, [1420, 1180]], [50.3, [1420, 1180]], [50.98, [1146, 830]], [51.42, [1146, 830]], [52.1, [1230, 1190]]]],
  [59.7, 64.0, 1.05, [[59.72, [1620, 1160]], [60.2, [1390, 452]], [60.48, [1390, 452]], [61.0, [1500, 560]], [62.7, [1500, 560]], [63.24, [1390, 452]], [63.52, [1390, 452]], [64.0, [1660, 1180]]]],
  [67.2, 73.1, 1.1, [[67.25, [1500, 1170]], [67.85, pk(872, 92)], [68.2, pk(872, 92)], [68.95, [1250, 640]], [69.5, [1500, 760]], [71.2, [1500, 1160]], [71.96, () => [pick.go[0] + 128, pick.go[1] + 20]], [72.5, () => [pick.go[0] + 128, pick.go[1] + 20]], [73.0, [1180, 1190]]]],
  [77.25, 78.75, 1.15, [[77.3, [1560, 1160]], [77.98, [1152, 574]], [78.75, [1152, 574]]]],
];
function pointer(t) {
  const p = PATHS.find((q) => t >= q[0] && t <= q[1]); if (!p) return (cur.style.display = 'none');
  const k = p[3], at = (v) => (typeof v === 'function' ? v() : v); let i = k.findIndex((q) => q[0] > t); if (i < 0) i = k.length; if (i === 0) i = 1;
  const [ta, a] = k[i - 1], [tb, b] = k[Math.min(i, k.length - 1)], e = bez(.5, .05, .2, 1)(clamp((t - ta) / Math.max(.001, tb - ta))), A = at(a), B = at(b), dx = B[0] - A[0], dy = B[1] - A[1], far = Math.hypot(dx, dy), bow = Math.sin(e * Math.PI) * Math.min(70, far * .09);
  const x = lerp(A[0], B[0], e) + (far ? (-dy / far) * bow : 0), y = lerp(A[1], B[1], e) + (far ? (dx / far) * bow : 0), c = CLICKS.reduce((m, q) => Math.max(m, Math.sin(clamp((t - q + .02) / .17) * Math.PI)), 0);
  cur.style.display = ''; cur.style.opacity = P(t, p[0], .1, lin) * (1 - P(t, p[1] - .12, .12, lin)); cur.style.transform = `translate(${(x - 8).toFixed(1)}px,${(y - 6).toFixed(1)}px) rotate(${(clamp(dx / 900, -1, 1) * 9 * Math.sin(e * Math.PI)).toFixed(2)}deg) scale(${(p[2] * 1.06 * (1 - .13 * c)).toFixed(3)})`; cur.style.transformOrigin = '8px 6px';
}

const shared = new Map(); // elements used by more than one scene are only hidden when none of them is on
scenes.forEach((s) => s.els.forEach((e) => shared.set(e, 1)));
window.seek = (t) => {
  const on = scenes.filter((s) => t >= s.a && t < s.b), used = new Set(on.flatMap((s) => s.els));
  shared.forEach((_, e) => { if (!used.has(e)) e.style.display = 'none'; });
  waveEl.style.display = 'none'; on.forEach((s) => { s.els.forEach((e) => { if (e.style.display === 'none') e.style.display = e._d || ''; }); s.fn(t); });
  light(t, lights(t), horizon(t)); dust(t, .9 * (1 - win(t, 10.0, .5, 15.9, .4) * .8) * (1 - win(t, 30.1, .4, 33.5, .3)) * (1 - P(t, 89.1, .4, lin))); wash(t, washes(t)); pointer(t);
};
window.ready = document.fonts.load('500 40px Inter').then(() => document.fonts.ready).then(() => { seek(0); return true; });
if (location.hash) { let s = null; const f = (n) => { s ??= n; seek(((n - s) / 1000 + Number(location.hash.slice(1) || 0)) % DATA.dur); requestAnimationFrame(f); }; window.ready.then(() => requestAnimationFrame(f)); }
