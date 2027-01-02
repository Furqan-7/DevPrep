# DevPrep launch video

The source of the 92-second launch film (1920 x 1080, 30 fps). Every frame is drawn from code, so any word, colour or moment can be changed and the film rendered again. Nothing here is part of the app.

| File | What it holds |
| --- | --- |
| `index.html`, `engine.js`, `main.js` | The stage, the light, the sphere, the waveform, the pointer |
| `scenes-a.js`, `scenes-b.js` | The scenes, 0 to 43 s and 43 to 92 s |
| `timeline.json` | When each voice line starts, in seconds |
| `voice/lines.json` | The script: voice, speed, words |
| `voice/vo/` | The recorded lines |
| `mix.py` | Voices, music bed and interface sounds |
| `render.js`, `render.sh` | Draws the frames and makes the mp4 |
| `splice.py`, `join.sh` | Joins picture and sound, and swaps in any stretch drawn again |

## Render it

Needs Node with Playwright (Chromium), Python with NumPy and SciPy, and ffmpeg. It takes about four minutes on four cores.

```bash
./render.sh
```

The film lands in `out/devprep-launch.mp4`. To look at single moments instead, give the number of columns and the times:

```bash
node shot.js out/sheet.jpg 3 2.6 12.0 24.0
```

## Change a line

Edit `voice/lines.json`, then run `phon.mjs`, `tts.py` and `align.py` in `voice/`. They need the open Kokoro-82M voice model (Apache-2.0), which is too large to keep here; the top of each file says what it needs. Lines with a corrected pronunciation are listed in `tts.py` and must be changed there too. The words light up in time with the recording on their own.

To redraw only one stretch, give its first and last frame, such as frames 900 to 960, then join again:

```bash
node render.js 900 960 out/fix_900.mkv && ./join.sh
```

The music and the sounds are made in `mix.py`, so they need no licence. The font is Inter (SIL Open Font License) and the icons are Lucide (ISC). The sample answers and scores are examples, not results from real people.
