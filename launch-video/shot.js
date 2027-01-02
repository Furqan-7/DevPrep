// node shot.js out.jpg cols 1.2 3.4 …   → a contact sheet of those moments
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs');
(async () => {
  const [, , file, cols, ...ts] = process.argv, d = __dirname + '/out/s' + process.pid; fs.mkdirSync(d, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('con', m.text()));
  await p.goto('file://' + __dirname + '/' + (process.env.FILM || '') + '/index.html'); await p.evaluate(() => window.ready);
  const t0 = Date.now(); for (const [i, t] of ts.entries()) { await p.evaluate((x) => seek(x), +t); await p.screenshot({ path: `${d}/${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 88 }); }
  console.log('ms per frame', Math.round((Date.now() - t0) / ts.length)); await b.close();
  const sc = ts.length === 1 ? 1920 : Math.min(960, Math.floor(2100 / cols));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `${d}/%03d.jpg`, '-vf', `scale=${sc}:-1,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=6:color=0x444444`, '-frames:v', '1', '-q:v', '3', file]); fs.rmSync(d, { recursive: true });
})().catch((e) => { console.error(e); process.exit(1); });
