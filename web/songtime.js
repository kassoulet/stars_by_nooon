// The demo's time (timeline.json, the module's rows at their exact tempo) and the time at which libopenmpt plays
// the same place.  libopenmpt makes every tick of the music a whole number of samples, rounded down, so it runs
// a little fast: 0.147 s at the end of the song at 48 kHz.  Two tempos, two straight lines: every row's start within
// 2.6 ms (libopenmpt was read in blocks of 2.7 ms).  At 44.1 kHz the end would be 0.12 s further off, so main.js asks for 48 kHz.
const CHANGE = 77.949, SONG_CHANGE = 77.9387;   // the row where the tempo changes, in the two times
const SLOW = SONG_CHANGE / CHANGE, FAST = 0.9995428;
export const songTime = t => t < CHANGE ? t * SLOW : SONG_CHANGE + (t - CHANGE) * FAST;
export const demoTime = s => s < SONG_CHANGE ? s / SLOW : CHANGE + (s - SONG_CHANGE) / FAST;
