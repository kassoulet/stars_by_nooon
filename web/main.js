import { Vga, Resources, browserLoader } from './engine.js';
import { SCRIPT } from './script.js';
import { Run, HZ } from './run.js';
import { ChiptuneJsPlayer } from './lib/chiptune3.js';
import { PlayClock } from './playclock.js';
import { songTime, demoTime } from './songtime.js';

const go = document.getElementById('go'), cv = document.getElementById('c'), hud = document.getElementById('hud'), g = cv.getContext('2d');
const stage = document.getElementById('stage'), crt = document.getElementById('crt'), crtc = document.getElementById('crtc'), SRC_ROWS = 200;
try { crtc.checked = localStorage.crt === '1'; } catch {}
// CRT overlay (display only): one scanline band per source row; stage height = k*200 device px so the band period is a whole number of device pixels (no moire).
function crtLayout() {
  const dpr = devicePixelRatio, k = Math.floor(Math.min(innerHeight, innerWidth * 3 / 4) * dpr / SRC_ROWS), ok = k >= 2;
  crtc.disabled = !ok; crtc.parentElement.style.opacity = ok ? '' : .4;
  crtc.parentElement.title = ok ? '' : 'window too small for the CRT effect';
  const on = ok && crtc.checked;
  crt.style.display = on ? 'block' : 'none';
  stage.style.width = on ? `${Math.round(k * SRC_ROWS * 4 / 3) / dpr}px` : '';
  stage.style.height = on ? `${k * SRC_ROWS / dpr}px` : '';
  stage.style.aspectRatio = on ? 'auto' : '';
  if (on) crt.style.cssText += `;background:radial-gradient(ellipse at center,transparent 60%,rgba(0,0,0,.12) 100%),linear-gradient(transparent 40%,rgba(0,0,0,.34));background-size:100% 100%,100% ${k / dpr}px`;
}
crtc.onchange = () => { try { localStorage.crt = crtc.checked ? '1' : '0'; } catch {} crtLayout(); crtc.blur(); };
addEventListener('resize', crtLayout); document.addEventListener('fullscreenchange', crtLayout);
matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener?.('change', crtLayout);
const img = g.createImageData(320, 200), px = new Uint32Array(img.data.buffer);
const STEP_MS = 30;                                       // the longest a refresh works on ticks it is behind
go.onclick = async () => {
  go.style.display = 'none'; stage.style.display = 'block'; crtLayout();
  const vga = new Vga(), res = new Resources(browserLoader);
  let paused = false, seeking = false;
  const timeline = await (await fetch('timeline.json')).json();           // [seconds, order<<8|row], from the MOD simulation
  const timelinePos = t => { let lo = 0, hi = timeline.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (timeline[m][0] <= t) lo = m; else hi = m - 1; } return timeline[lo][1]; };
  const sound = new AudioContext({ sampleRate: 48000 });                 // the rate songtime.js was measured at
  const music = new ChiptuneJsPlayer({ context: sound, repeatCount: 0, stereoSeparation: 70 });
  music.gain.connect(sound.destination);
  await new Promise(r => music.onInitialized(r));
  // The picture's time is tied to the clock the sound is played by, and the module is put there to the sample (playclock.js).
  // A tick's music row is the row the module plays at that tick's time, so playing and seeking draw the same.
  const clock = new PlayClock(), cur = () => demoTime(Math.min(music.duration, clock.read()));
  const parts = await Promise.all(SCRIPT.map(async s => (await import(`./parts/${s.part}.js`))[s.x || 'default']));
  await res.preload(parts.flatMap(p => p.resources || []));
  const song = await (await fetch('stars.xm')).arrayBuffer(), known = new Promise(r => music.onMetadata(r));
  music.play(song); music.pause(); await known;            // silent until clock.start()

  // the outro's first two pictures change places with the clock's minutes (original: [4] = DOS clock minutes & 1): asked once, so that a jump shows the same ones
  const run = new Run({ vga, res: res.get, parts, pos: ticks => timelinePos(ticks / HZ), swap: new Date().getMinutes() & 1 });
  // Jump: run.js starts at the beginning of the part and only counts the frames on the way.  The picture stands still until the new one is made;
  // a jump asked for meanwhile takes over from this one.
  let jumps = 0;
  const seekTo = async t => {
    const mine = ++jumps;
    t = Math.max(0, Math.min(t, music.duration - 1)); const target = Math.round(t * HZ);
    seeking = true; hud.textContent = 'seeking…';
    clock.stop();
    while (!run.goTo(target, performance.now() + STEP_MS)) { await new Promise(r => setTimeout(r)); if (mine !== jumps) return; }   // keep UI alive
    clock.seek(songTime(t)); if (!paused) clock.start(); seeking = false;
  };
  const togglePause = () => { paused = !paused; if (!seeking) paused ? clock.stop() : clock.start(); };
  addEventListener('keydown', e => {
    if (e.code === 'Space' || e.key === 'k') { togglePause(); e.preventDefault(); }
    else if ((e.key === 'ArrowRight' || e.key === 'l') && !seeking) seekTo(cur() + 5);
    else if ((e.key === 'ArrowLeft' || e.key === 'j') && !seeking) seekTo(cur() - 5);
    else if (e.key === 'c' && !crtc.disabled) { crtc.checked = !crtc.checked; crtc.onchange(); }
    else if (e.key === 'f') document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen();
  });
  const fmt = s => `${(s / 60) | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
  const loop = () => {
    if (!paused && !seeking) for (const due = Math.floor(cur() * HZ), t0 = performance.now(); run.ticks < due && performance.now() - t0 < STEP_MS;) run.step();
    if (!seeking) hud.textContent = `${paused ? '⏸ ' : ''}${fmt(cur())} / ${fmt(music.duration)}  ${SCRIPT[run.i]?.part ?? ''}`;
    if (!seeking) { vga.toRGBA(px); g.putImageData(img, 0, 0); }
    requestAnimationFrame(loop);
  };
  clock.attach(music.context, music); await clock.wake(); clock.start();
  requestAnimationFrame(loop);
  window.stars = { seek: seekTo, cur, toggle: togglePause, get paused() { return paused; }, get busy() { return seeking; } };   // for web/tools/musictest.mjs
};
