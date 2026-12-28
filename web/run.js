// The demo's machine: its script advanced one 70 Hz tick at a time, and jumps.  Used by the page (main.js) and the tests (tools/jumptest.mjs).
import { SCRIPT } from './script.js';
export const HZ = 70;
// The tick each part starts at and the number of its frames.  Always the same, since the music's rows and the parts' scripts are; tools/jumptest.mjs
// finds them again by playing.  (After its last frame a part's picture stays until the next one starts.)
export const PARTS = [[0, 4988], [4988, 728], [5716, 911], [6966, 2336], [9304, 1852], [11349, 2335], [13684, 2160], [16024, 504], [16560, 1805], [18365, 579],
  [18946, 475], [19457, 2448], [21905, 1531], [23438, 1751], [25189, Infinity]];
// How many pictures are drawn up to the one wanted; those before are only counted (ctx.skip).  A picture is drawn into the back buffer one
// frame before it is shown, and the triangle routines keep slopes of the triangle before, also from the last frame.  The last pictures of a part are
// always drawn: the very last stays on the screen.
export const DRAWN = 4;

export class Run {
  // parts: the modules in the order of SCRIPT; pos: tick -> the music's place then, order<<8|row
  constructor({ vga, res, parts, pos, swap }) {
    this.vga = vga; this.parts = parts;
    this.ctx = { vga, res, pos: () => pos(this.ticks), skip: false, swap };
    this.ticks = 0;                                        // ticks made
    this.i = -1; this.f = 0; this.done = false;            // the part, its next frame, is it over?
  }
  step(skip = false) {
    const { ctx, vga, parts } = this, nx = SCRIPT[this.i + 1];
    ctx.skip = skip;
    if (nx && (this.i < 0 || this.done) && (ctx.pos() > nx.start || !nx.start)) { this.i++; this.f = 0; this.done = false; this.onStart?.(this.i, this.ticks); vga.blend = false; parts[this.i].init(ctx); }
    vga.beginTick();
    if (this.i >= 0 && !this.done && parts[this.i].frame(ctx, this.f++) === false) this.done = true;
    this.ticks++;
  }
  // Is the state on the way to `target` right (else: from the start of its part)?
  rewind(target) {
    let k = 0; while (k + 1 < PARTS.length && PARTS[k + 1][0] < target) k++;
    if (target >= this.ticks && this.i >= k) return;
    this.vga.clear(); this.vga.pal.fill(0); this.vga.blend = false;   // every part begins with a picture of its own
    this.i = k - 1; this.f = 0; this.done = k > 0; this.ticks = PARTS[k][0];
  }
  // Go to the state after `target` ticks, or as far as `deadline` (performance.now()) allows; true when there.  The target may change on the way.
  goTo(target, deadline = Infinity) {
    this.rewind(target);
    while (this.ticks < target) { this.step(this.ticks < target - DRAWN && this.f < PARTS[Math.max(0, this.i)][1] - DRAWN); if (performance.now() > deadline) break; }
    return this.ticks === target;
  }
}
