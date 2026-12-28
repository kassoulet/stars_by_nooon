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
| `web/` | the site: `index.html` (landing), `demo.html` + `main.js` (runner), `script.js` (timeline), `engine.js`, `lib3d.js`, `parts/*.js` (one module per effect), `assets/` (decompressed resources), `stars.xm` (music), `timeline.json` |
| `re/` | reverse-engineering: `NOTES.md` (process), `emu_unpack.py`, `dlz.py`, `extract.py`, `images.py`, `mod2xm.py`, `ref/harness.py` (Unicorn harness running the original code as ground truth), `parts/*.md` (per-effect notes) |

## Method (short)

Self-decrypting stub (emulated with Unicorn) → PKLITE-style LZ → flat 32-bit image (PMODE 3.07) → resource container with a custom `dlz` compressor. Each effect was disassembled, ported to JS and compared pixel by pixel with frames produced by the original code in the harness. See `re/NOTES.md`.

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
- Seeking replays effects from the start of the current part, on the same rows as playing; that a seeked frame equals the played one was not checked.
- Music is converted MOD → XM and played by libopenmpt, so mixing differs from the original LCA player.

## Credits

Original demo by **Noooon** (Groo: music, Bartie: 3D motion, Karl: system and effects, Ra: script and pixels), 1995. Sound: LCA player by Cedric Bermond; protected mode: PMODE by Tran. Playback: [libopenmpt](https://lib.openmpt.org/) via chiptune3. This port was produced by reverse engineering with AI assistance (Claude).
