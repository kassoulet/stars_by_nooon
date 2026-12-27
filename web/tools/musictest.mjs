// node web/tools/musictest.mjs [URL] [--short] [--pictures] : music against picture (musiclib.mjs says how).
//   URL: a live page instead of web/; WEB=DIR: serve another copy of web/ (an older version must be given window.stars, see main.js)
//   --short: start, jumps and pause only; --pictures: only print a fingerprint of the paused picture at each jump time
import { fileURLToPath } from 'url';
import { songTime } from '../songtime.js';
import { chiptuneRender, musicTest } from './musiclib.mjs';
const web = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');
await musicTest({
  web, root: process.env.WEB, page: 'demo.html', canvas: '#c', ready: "!!document.querySelector('#go').onclick",
  render: await chiptuneRender(web, 'lib/chiptune3.worklet.js', { interpolationFilter: 0, stereoSeparation: 70 }),
  modules: [{ file: 'stars.xm', from: 0, secs: 382 }],
  play: "window.stars ? stars.paused && stars.toggle() : document.querySelector('#go').onclick()", pause: 'stars.paused || stars.toggle()', playing: '!stars.paused',
  beforePictures: "document.querySelector('#go').onclick().then(() => stars.toggle())", busy: 'stars.busy', settled: '!stars.busy',
  jump: t => `stars.seek(${t})`,
  time: `window.stars ? (t => t < 77.949 ? t * ${songTime(1)} : ${songTime(77.949)} + (t - 77.949) * ${songTime(101) - songTime(100)})(stars.cur()) : 0`,   // the module time of the picture (songtime.js)
  jumps: [5.33, 23.1, 47.7, 80.05, 121.3, 170.6, 240.2, 300.3, 350.9], long: 130,
});
