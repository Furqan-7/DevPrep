/* Everything here is a function of time only: seek(t) always draws the same frame. */
const W = 1920, H = 1080, CX = 960, CY = 540;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, x) => a + (b - a) * x;
const bez = (x1, y1, x2, y2) => (x) => {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let u = x;
  for (let i = 0; i < 8; i++) { const v = 1 - u, f = 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u - x, d = 3 * v * v * x1 + 6 * v * u * (x2 - x1) + 3 * u * u * (1 - x2); if (Math.abs(f) < 1e-5 || !d) break; u = clamp(u - f / d); }
  const v = 1 - u; return 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u;
};
const out = bez(.16, 1, .3, 1), io = bez(.65, 0, .35, 1), soft = bez(.45, 0, .2, 1), inn = bez(.55, 0, .9, .35), lin = (x) => x;
/** 0 to 1, starting at a and lasting d seconds. */
const P = (t, a, d, e = out) => e(clamp((t - a) / d));
/** Keyframes: [time, value, ease into it]. */
const K = (t, ...k) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t < k[i][0]) return lerp(k[i - 1][1], k[i][1], (k[i][2] || io)((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
};
/** In over d1 from a, out over d2 ending at b. */
const win = (t, a, d1, b, d2, e1 = bez(.4, 0, .35, 1), e2 = io) => P(t, a, d1, e1) * (1 - P(t, b - d2, d2, e2));
const { env: ENV, hz: HZ, lines: LINES } = window.DATA;
const env = (t) => { const x = clamp(t * HZ, 0, ENV.length - 2), i = Math.floor(x); return lerp(ENV[i], ENV[i + 1], x - i); };
const rng = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const noise1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u); };

/* ── elements ── */
const stage = document.getElementById('stage');
const add = (html, parent = stage) => { const d = document.createElement('template'); d.innerHTML = html.trim(); const e = d.content.firstChild; parent.appendChild(e); e._d = e.style.display; return e; };
/** Places the middle of an element at x, y. */
const put = (el, x, y, { s = 1, sx = 1, sy = 1, o = 1, b = 0, r = 0, pre = '' } = {}) => {
  if (o <= .003) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
  el.style.display = el._d || ''; el.style.opacity = o >= .999 ? '' : o.toFixed(4);
  el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(2)}px,${y.toFixed(2)}px) ${pre}${r ? ` rotate(${r}deg)` : ''} scale(${(s * sx).toFixed(4)},${(s * sy).toFixed(4)})`;
  el.style.filter = b > .15 ? `blur(${b.toFixed(2)}px)` : '';
};
const vis = (el, o, b = 0) => { el.style.visibility = o <= .003 ? 'hidden' : ''; el.style.opacity = o; el.style.filter = b > .15 ? `blur(${b.toFixed(2)}px)` : ''; };
const ic = (n, size, w = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
const mixc = (a, b, x) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], x))).join(',')})`;

/** Caption whose words light up when they are spoken. `words` overrides the shown text: [[text, start, end]]. */
function caption(id, { cls = '', lines = null, words = null, tail = '', dim = .27, parent = stage } = {}) {
  const L = LINES[id]; let j = 0;
  const list = words || L.text.split(' ').map((w) => { const n = w.split('-').length, a = L.words[j][0], b = L.words[j + n - 1][1]; j += n; return [w, a, b]; });
  const el = add(`<div class="cap ${cls}"></div>`, parent);
  let n = 0; const br = new Set(); if (lines) lines.forEach((c) => br.add(n += c));
  const spans = list.map(([w], i) => { const s = document.createElement('span'); s.textContent = w.replace(/'/g, '’'); el.appendChild(s); el.append(br.has(i + 1) ? '' : ' '); if (br.has(i + 1)) el.appendChild(document.createElement('br')); return s; });
  tail.split(' ').filter(Boolean).forEach((w) => { if (w === '|') return el.appendChild(document.createElement('br')); const s = document.createElement('span'); s.textContent = w; s.style.opacity = dim; el.append(s, ' '); });
  el.sync = (t, mode) => spans.forEach((s, i) => {
    const p = clamp((t - (L.t + list[i][1]) + .05) / .16);
    if (mode === 'build') { s.style.opacity = p; s.style.filter = p < 1 && p > 0 ? `blur(${((1 - p) * 6).toFixed(1)}px)` : ''; } else s.style.opacity = lerp(dim, 1, p);
  });
  el.spans = spans; return el;
}

/* ── light ── */
const FRAG = `precision highp float;
uniform vec2 R; uniform float T; uniform vec4 A[12]; uniform vec4 B[12]; uniform vec4 Z; uniform vec3 base; uniform float mode;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/R; vec2 p=vec2((uv.x-.5)*R.x/R.y,uv.y);
  vec2 q=p*1.35; vec2 w=p+.16*vec2(n(q+vec2(T*.11,3.))-.5,n(q+vec2(9.,T*.09))-.5);
  vec3 c=vec3(0.);
  for(int i=0;i<12;i++){ if(B[i].a<=0.) continue; vec2 d=(w-A[i].xy)/A[i].zw; c+=B[i].rgb*B[i].a*exp(-dot(d,d)*1.7); }
  if(Z.y>0.){ // the horizon from the DevPrep home page: a lit rim with light above it
    float rad=Z.z; float d=length(p-vec2(0.,Z.x-rad))-rad; float side=exp(-p.x*p.x/(Z.w*Z.w));
    float up=max(d,0.); float glow=exp(-up*5.2)*.30+exp(-up*15.)*.36+exp(-up*1.9)*.07;
    float rim=exp(-abs(d)*210.)*1.9+exp(-abs(d)*55.)*.5;
    float ins=smoothstep(0.,-.018,d);
    c=mix(c+vec3(.95,.97,1.)*(glow*side+rim*exp(-p.x*p.x/(Z.w*Z.w*1.9)))*Z.y, c*.12+vec3(1.)*exp(d*26.)*.22*side*Z.y, ins*clamp(Z.y*1.6,0.,1.));
  }
  float dz=(h(gl_FragCoord.xy+fract(T)*61.)+h(gl_FragCoord.yx*1.3+fract(T)*17.)-1.)/255.;
  vec3 l=1.-exp(-c);
  if(mode<.5){ gl_FragColor=vec4(base+l*(1.-base)+dz*1.3,1.); }
  else { float a=max(l.r,max(l.g,l.b)); gl_FragColor=vec4(clamp(l+dz*a,0.,1.),a); }
}`;
function makeLight(id, mode) {
  const c = document.getElementById(id), gl = c.getContext('webgl', { alpha: mode === 1, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  const sh = (ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(p, n), U = { R: u('R'), T: u('T'), A: u('A'), B: u('B'), Z: u('Z'), base: u('base'), mode: u('mode') };
  let blank = false;
  /** pools: [x, y, width, height, [r, g, b], strength]; x in frame heights from the middle, y up from the bottom. */
  return (t, pools, hz = [0, 0, 1, 1], base = [.0275, .0275, .030]) => {
    pools = pools.filter((q) => q[5] > .004).sort((a, b) => b[5] - a[5]).slice(0, 12);
    if (mode === 1) { const none = !pools.length; c.style.display = none ? 'none' : ''; if (none) return; }
    const A = new Float32Array(48), B = new Float32Array(48);
    pools.forEach((q, i) => { A.set([q[0], q[1], q[2], q[3]], i * 4); B.set([...q[4], q[5]], i * 4); });
    gl.viewport(0, 0, c.width, c.height); gl.uniform2f(U.R, c.width, c.height); gl.uniform1f(U.T, t); gl.uniform4fv(U.A, A); gl.uniform4fv(U.B, B); gl.uniform4fv(U.Z, hz); gl.uniform3fv(U.base, base); gl.uniform1f(U.mode, mode); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* ── dust ── */
const dustC = document.getElementById('dust').getContext('2d');
const STARS = (() => { const r = rng(7); return Array.from({ length: 150 }, (_, i) => ({ x: r() * W, y: r() * H, vx: (r() - .5) * 9, vy: -2 - r() * 7, r: i % 17 === 0 ? 3.2 + r() * 4 : .7 + r() * 1, a: i % 17 === 0 ? .07 + r() * .07 : .25 + r() * .5, w: .5 + r() * 1.5, p: r() * 6.28, big: i % 17 === 0 })); })();
function dust(t, o) {
  const c = dustC; c.canvas.style.display = o > .01 ? '' : 'none'; if (o <= .01) return; c.clearRect(0, 0, W, H);
  for (const s of STARS) {
    const x = ((s.x + s.vx * t) % W + W) % W, y = ((s.y + s.vy * t) % H + H) % H; c.globalAlpha = o * s.a * (.6 + .4 * Math.sin(t * s.w + s.p));
    if (s.big) { const g = c.createRadialGradient(x, y, 0, x, y, s.r * 2.4); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - 20, y - 20, 40, 40); } else { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, s.r, 0, 6.3); c.fill(); }
  }
}

/* ── the dotted sphere: a hollow, rotating band of dots that the voice pushes outward ── */
function orb(canvas, t, { size, e = 0, R = .34, tint = [255, 255, 255], low = [150, 150, 158], seed = 0, rows = 34, cols = 92, dot = 1, spin = .42, open = 1 }) {
  const c = canvas.ctx || (canvas.ctx = canvas.getContext('2d')); c.clearRect(0, 0, size, size);
  const mid = size / 2, rad = size * R, rot = t * spin + seed, tx = .46, ct = Math.cos(tx), st = Math.sin(tx), pts = [];
  for (let j = 0; j < rows; j++) {
    const v = j / (rows - 1), la = lerp(.86, -1.02, v), pole = Math.pow(Math.cos(la), .6);
    for (let i = 0; i < cols; i++) {
      const th = (i / cols) * Math.PI * 2 + (j % 2) * (Math.PI / cols);
      const wave = Math.sin(th * 4 + t * 1.9 + seed) * .42 + Math.sin(th * 7 - t * 2.7 + seed * 2) * .34 + Math.sin(th * 12 + t * 4.1) * .24;
      const top = clamp(1.15 - v * 1.05), r = rad * (1 + (.035 + e * .24) * wave * (.35 + top) + e * .05), y0 = Math.sin(la) * (1 + e * .05) + (.085 + e * .28) * wave * top * pole;
      const x = Math.cos(la) * Math.cos(th + rot) * r, z = Math.cos(la) * Math.sin(th + rot) * r, y = y0 * rad;
      const yy = y * ct - z * st, zz = y * st + z * ct, d = zz / rad, rim = Math.pow(clamp(Math.hypot(x, yy) / rad, 0, 1.25), 2.6);
      const f = 1 + d * .16, a = (.10 + .9 * rim) * (d > 0 ? 1 : .42) * lerp(1, .55, v) * lerp(1, clamp(rim * 1.5 + .06), open);
      pts.push([mid + x * f, mid - yy * f, a, (d > 0 ? 1 : .8) * f, v, x / rad]);
    }
  }
  const drift = Math.sin(t * .7 + seed) * .9;
  for (const [x, y, a, s, v, sx] of pts) {
    const side = clamp(.72 + .42 * sx * drift), k = clamp(v * 1.25);
    c.globalAlpha = clamp(a * (.8 + e * .5) * lerp(.72, 1.1, side)); c.fillStyle = `rgb(${lerp(tint[0], low[0], k) | 0},${lerp(tint[1], low[1], k) | 0},${lerp(tint[2], low[2], k) | 0})`;
    c.beginPath(); c.arc(x, y, size * .0042 * s * dot, 0, 6.3); c.fill();
  }
  c.globalAlpha = 1;
}

/* ── the waveform: a row of capsules on one baseline ── */
const waveEl = document.getElementById('wave'), waveS = document.getElementById('waveSharp').getContext('2d'), waveB = document.getElementById('waveSoft').getContext('2d');
function wave(t, { o = 1, x = 0, y = CY, conv = 0, grow = 1, gain = 1, idle = .05, tint = [255, 255, 255], left = [196, 202, 214], right = [255, 232, 204], width = 1 }) {
  waveEl.style.display = o > .004 ? '' : 'none'; if (o <= .004) return;
  waveEl.style.opacity = o; waveEl.style.transform = `translate(${x}px,${y - 270}px)`;
  const N = 84, gap = 22.5, cw = 9;
  for (const c of [waveS, waveB]) {
    c.clearRect(0, 0, W, 540);
    for (let i = 0; i < N; i++) {
      const u = i - (N - 1) / 2, d = Math.abs(u), k = d / (N / 2);
      const speak = env(t - d * .0125), shape = Math.pow(Math.cos(clamp(k) * 1.5), .9);
      const wob = .22 + .5 * noise1(i * .52 + t * 2.3) + .42 * noise1(i * 1.7 - t * 3.1) * (.5 + .5 * Math.sin(i * .9 + t * 5));
      let hh = cw + 300 * gain * grow * shape * (speak * clamp(wob, .06, 1) + idle * (.5 + .5 * Math.sin(i * .33 - t * 3.4)));
      const pull = Math.pow(1 - conv, 1.4); hh = lerp(cw, hh, pull);
      const px = CX + u * gap * width * pull, stretch = conv > 0 ? 1 + conv * 5 * (1 - conv) * 4 * clamp(k + .2) : 1;
      const col = u < 0 ? [0, 1, 2].map((q) => lerp(tint[q], left[q], clamp(k * 1.3))) : [0, 1, 2].map((q) => lerp(tint[q], right[q], clamp(k * 1.3)));
      c.globalAlpha = clamp(1.05 - k * .72) * (.58 + .42 * clamp(speak * 1.4 + .3)); c.fillStyle = `rgb(${col.map(Math.round)})`;
      c.beginPath(); c.roundRect(px - (cw * stretch) / 2, 270 - hh / 2, cw * stretch, hh, cw / 2); c.fill();
    }
    c.globalAlpha = 1;
  }
}
/** Small static waveform with a moving play position, for answer rows. */
function miniWave(canvas, id, pos, on, off) {
  const c = canvas.getContext('2d'), p = LINES[id].peaks, w = canvas.width, h = canvas.height, n = p.length, g = w / n; c.clearRect(0, 0, w, h);
  p.forEach((v, i) => { c.fillStyle = i / n <= pos ? on : off; const hh = Math.max(4, Math.pow(v, .8) * h * .94); c.beginPath(); c.roundRect(i * g, (h - hh) / 2, g * .52, hh, g * .26); c.fill(); });
}
