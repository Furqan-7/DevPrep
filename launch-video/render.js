// node render.js first last out.mkv  → frames [first, last) at 30 fps, piped straight into the encoder
const { chromium } = require('playwright'), { spawn } = require('child_process');
(async () => {
  const [, , a, z, out] = process.argv, FPS = 30;
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
  await p.goto('file://' + __dirname + '/' + (process.env.FILM || '') + '/index.html'); await p.evaluate(() => window.ready);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '8', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = +a; i < +z; i++) {
    await p.evaluate((x) => seek(x), i / FPS); const s = await p.screenshot({ type: 'jpeg', quality: 97 });
    if (!ff.stdin.write(s)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - a) % 90 === 0) console.log(new Date().toISOString().slice(11, 19), i);
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('done', a, z, 'errors', bad);
})().catch((e) => { console.error(e); process.exit(1); });
