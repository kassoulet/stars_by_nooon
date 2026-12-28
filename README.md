<p align="center"><img src="web/img/57x4.png" alt="STARS" width="100%"></p>

# STARS — JavaScript port of Noooon's 1995 MS-DOS demo

<!-- screenshots -->
<p align="center">
<a href="https://kassoulet.github.io/stars_by_nooon/"><img src="figures/screenshots/1.webp" width="24%" alt="Screenshot 1"></a>
<a href="https://kassoulet.github.io/stars_by_nooon/"><img src="figures/screenshots/2.webp" width="24%" alt="Screenshot 2"></a>
<a href="https://kassoulet.github.io/stars_by_nooon/"><img src="figures/screenshots/3.webp" width="24%" alt="Screenshot 3"></a>
<a href="https://kassoulet.github.io/stars_by_nooon/"><img src="figures/screenshots/4.webp" width="24%" alt="Screenshot 4"></a>
</p>

Pictures of the web port. [Play it in the browser](https://kassoulet.github.io/stars_by_nooon/).
<!-- /screenshots -->

A reverse-engineered reimplementation of **STARS: Wonders of the world** (`STARSv2.EXE`, Noooon, 1995) in plain JavaScript: all effects redrawn in a 320×200 indexed-colour canvas, original music played through libopenmpt.

- **Play:** https://kassoulet.github.io/stars_by_nooon/ (landing page → demo)
- **Write-up:** [`web/writeup.html`](web/writeup.html) — how the EXE was unpacked and how each effect works.

## Run locally

```
python3 -m http.server -d web      # then open http://localhost:8000/
```

Click once to start (audio needs a gesture). Keys: **Space** pause · **←/→** seek ±5 s · **F** fullscreen.

## Layout

| Path | Content |
|---|---|
| `STARSv2.EXE` | the original demo (target); `STARS.EXE` is an older version, ignored |
| `web/` | the site: `index.html` (landing), `demo.html` + `main.js` (runner), `script.js` (timeline), `run.js` (the script tick by tick, and jumps), `engine.js`, `lib3d.js`, `parts/*.js` (one module per effect), `assets/` (decompressed resources), `stars.xm` (music), `timeline.json` |
| `re/` | reverse-engineering: `NOTES.md` (process), `emu_unpack.py`, `dlz.py`, `extract.py`, `images.py`, `mod2xm.py`, `ref/harness.py` (Unicorn harness running the original code as ground truth), `parts/*.md` (per-effect notes) |

## Method (short)

Self-decrypting stub (emulated with Unicorn) → PKLITE-style LZ → flat 32-bit image (PMODE 3.07) → resource container with a custom `dlz` compressor. Each effect was disassembled, ported to JS and compared pixel by pixel with frames produced by the original code in the harness. See `re/NOTES.md`.

## Jumps

A jump starts at the beginning of the part it lands in (`web/run.js` holds the tick each part starts at) and only counts the frames on the way: the last four are drawn, and those of the effects that feed on their own picture (parts H, J and the text parts). Before 2026-12-28 a jump forward drew every frame from where the demo stood. The picture now stands still until the new one is ready, where it used to flash through the frames in between, and a new jump takes over from one still on its way.

| jump to, s (Firefox, paused, one after the other) | 323 | 204 | 102 | 329.8 | 40.8 | 272 | 153 | 238 |
|---|---|---|---|---|---|---|---|---|
| before, ms (load 3.2 to 3.4) | 21948 | 1504 | 281 | 19330 | 73 | 16457 | 628 | 7934 |
| now, ms (load 3.6 to 3.8) | 255 | 35 | 18 | 418 | 48 | 42 | 14 | 123 |

One run each. The slowest of 15 places now is 359 s, in part J, with 666 ms; first jumps on a fresh page to 5 places took 12 to 593 ms (load 4.0).

`node web/tools/jumptest.mjs [OTHER/web] [--all]` compares the pictures of the canvas (RGBA) with those of an uninterrupted run, up to 380 s: all 26,600 ticks reached the way a jump ends (`--all`), and 240 random jumps with 161 more given up on the way, 1,840 pictures: none differs. The uninterrupted run is that of the player before the change (`OTHER/web`, every fourth tick and the random jumps). Not checked: the ticks after 380 s (the song lasts 0.8 s longer).

The original shows the outro's first two pictures in an order that depends on the clock's minutes; the player now asks the clock once per visit, so a jump back shows the same order.

## CRT option

Optional scanline overlay in the web player (checkbox or key `C`, remembered, default off): a CSS overlay with one soft dark band per source row (200) and a faint vignette. The picture is then sized to a whole number of device pixels per source row (needs at least 2, otherwise the option is greyed out). Display only; pixel data is untouched.

## Music and picture

libopenmpt goes to the next row when it is sent to a time, so after a jump the music was ahead of the picture by up to a row, and only the parts that wait for a music row noticed. Now the picture's time comes from the audio clock without its steps (`web/playclock.js`), and the module starts at the picture's time to the sample (`setPosAt`, added to `web/lib/chiptune3.worklet.js`).

| music minus picture, ms (Firefox, 48 kHz, 2026-12-27) | before | now |
|---|---|---|
| played from the start | -312.8 | +4.2 |
| after 9 jumps | +20.4 to +136.2 | -1.9 to +3.4 |
| after a pause | +154.0 | +4.3 |
| after 20 s of playing | +44.0 | +1.5 |

Measured with `node web/tools/musictest.mjs` (headless, muted): the samples the player really puts out are recorded in the page, found again in an uninterrupted rendering of the module, and compared with the picture's time at every refresh; one run each. It fails on the old player (`WEB=DIR` serves another copy). The pictures at the 9 jump times are the same as before (`--pictures`). Not checked: the delay of the sound card and the screen, 44.1 kHz, Chrome, the sound by ear.

The picture was driven by the page's clock, started before the music had loaded, and read the row last reported by the player. Now each tick reads the row the music plays at that tick's time (`timeline.json`), so playing and seeking draw the same way. libopenmpt runs a little faster than that table (0.147 s at the end, whole samples per tick, at 48 kHz); `web/songtime.js` converts between the two. For the run on the old player, `window.stars` was added to the copy. New pictures per second in Firefox at 60 refreshes per second: 59.8 before, 59.3 now.

The AudioContext is made with 48 kHz since 2026-12-27. `web/songtime.js` fits libopenmpt's tempo at that rate; on a computer whose sound runs at 44.1 kHz the module would play at another speed and be 0.12 s off by its end (rendered at both rates, not heard in a browser). At 48 kHz nothing changes; `web/tools/musictest.mjs --short` passes.

## Known gaps

- Part I's second half is not verified against the original, part F only up to tick 700; text-mode ending screen not ported.
- Parts assume one tick per frame (70 Hz); the original's animation speed may differ on slow frames.
- Random dots in the text part can't match the original exactly (seed depends on earlier parts).
- Music is converted MOD → XM and played by libopenmpt, so mixing differs from the original LCA player.

## Credits

Original demo by **Noooon** (Groo: music, Bartie: 3D motion, Karl: system and effects, Ra: script and pixels), 1995. Sound: LCA player by Cedric Bermond; protected mode: PMODE by Tran. Playback: [libopenmpt](https://lib.openmpt.org/) via chiptune3. This port was produced by reverse engineering with AI assistance (Claude).
