# Ribo Gallery TV - Ambient Sound Effects Library

22 loop-ready ambience beds for calm long-form (4-hour) TV-art videos.

## Licence: 100% original, Content-ID safe
Every sound here was **synthesized from scratch** (procedural DSP in Python: filtered noise,
oscillators and randomized events). No recordings, samples or third-party material were used.
- Owned by Ibrahim Bilal / Ribo Gallery TV. Free to use commercially, monetize, edit and loop. **No attribution needed.**
- Because the audio is new and never registered anywhere, it cannot match a Content ID reference.
  (Don't upload these files to any Content ID / "royalty-free music" registration service yourself,
  or they could start matching your own videos.)
- The generator code is in `_generator/` (`render.py` rebuilds the whole library, same seeds = same files).

## Specs
- Length 3:00 each, 48 kHz, stereo (decorrelated L/R for width).
- `.flac` = 24-bit master (**use this for looping**). `.mp3` = 320 kbps preview.
- **Seamless loops by construction:** every layer is generated circularly (FFT-domain noise, loop-periodic modulators,
  events that wrap around the end), so the last sample flows straight into the first. There is no crossfade seam at all.
  Checked: looping a FLAC 3x with ffmpeg gives a bit-identical copy on each pass, and the step/level at the loop point
  is normal for each file (no click or level jump).
- MP3 note: MP3 encoding adds ~23 ms of padding, so a looped MP3 gets a tiny gap each pass. Loop the FLAC instead.
- Loudness: about **-20 LUFS integrated** each (background-bed level), true peak at or below -1.0 dBTP.
  Your **final video mix should hit about -14 LUFS integrated, true peak -1 dBTP** (YouTube's playback reference).
  Mixed under music, these beds usually sit 6-12 dB below the music. If an ambience is the only audio, raise it about 6 dB
  and use a limiter set to -1 dBTP.

## Files
LRA = loudness range (LU): low = steady (rain, waterfall); high = has natural swells (waves, gusts, birdsong).

| Category | File | LUFS | True peak (dBTP) | LRA | How it was made |
|---|---|---|---|---|---|
| Rain | `Rain/heavy-rain.flac` / `.mp3` | -20.0 | -1.6 | 3.1 | Flatter broadband downpour bed + very dense patter (3000 impulses/s) + low rumble + splashes; slow ±1.8 dB intensity swells. |
| Rain | `Rain/light-rain.flac` / `.mp3` | -20.0 | -1.6 | 1.8 | Pink-tilted noise bed (350 Hz-7.5 kHz) + Poisson patter impulses band-shaped around 3 kHz + sparse nearby drop taps + faint bubble "plinks"; slow ±1 dB intensity drift. |
| Rain | `Rain/rain-on-roof.flac` / `.mp3` | -20.0 | -2.2 | 2.7 | Mid/low rain bed + dense low "thud" impulses through a 260 Hz roof-panel resonance + heavier drops with body tone + a slow gutter drip; room reverb, dark/indoor tone. |
| Rain | `Rain/rain-on-window.flac` / `.mp3` | -20.0 | -1.3 | 1.7 | Muffled outside-rain bed (low-passed as through glass) + discrete glass taps: sharp click + 4 damped pane-resonance modes (1.4/2.3/3.7/5.2 kHz), plus a faint trickling rivulet; small room reverb. |
| Fireplace | `Fireplace/embers.flac` / `.mp3` | -20.0 | -1.4 | 3.7 | Soft low glowing rumble + sparse gentle crackles (band-limited 1.2-5 kHz) + tiny high tinkles. Calmest fire file. |
| Fireplace | `Fireplace/fireplace.flac` / `.mp3` | -20.0 | -1.5 | 2.5 | Brown-noise flame roar with random flutter + mid flame band + clustered crackles (filtered micro-bursts, Pareto amplitudes) + woody pops + rare gas hiss; small room reverb. |
| Fireplace | `Fireplace/wood-crackling.flac` / `.mp3` | -20.0 | -1.0 | 2.7 | Same fire engine with the roar pulled back and ~2.5x more crackles/pops, bursts of crackle clusters and occasional sap sizzle. |
| Nature | `Nature/birds.flac` / `.mp3` | -20.0 | -7.6 | 9.2 | Dawn-chorus style: 9 synthesized birds (FM/glide note models with per-bird repertoires) with distance filtering, panning and reverb over a quiet air bed. |
| Nature | `Nature/forest-ambience.flac` / `.mp3` | -20.0 | -1.7 | 10.9 | Canopy wind (filter-swept noise bank following slow gusts) + leaf rustle grains + 7 synthesized birds (warbler, tit, thrush-like whistle, sparrow, trill, wood-pigeon coo) at varied distance/pan + low forest air + 2 distant woodpecker drums; outdoor reverb. |
| Nature | `Nature/leaves-rustling.flac` / `.mp3` | -20.0 | -1.3 | 13.1 | Two layers of granular leaf rustle (impulse density follows gusts) + light canopy wind. |
| Wind | `Wind/gentle-wind.flac` / `.mp3` | -20.0 | -4.6 | 10.7 | Band bank 100-1400 Hz whose spectral centre and level follow a slow random gust curve; faint leafy highs on gusts. |
| Wind | `Wind/strong-wind.flac` / `.mp3` | -20.0 | -5.9 | 11.7 | Wide band bank 70 Hz-3.2 kHz, stronger/faster gusts, gliding whistle resonances, low rumble and gusty hiss. |
| Wind | `Wind/winter-wind.flac` / `.mp3` | -20.0 | -4.8 | 12.5 | Thinner, colder wind bank with two layers of howling whistle resonances (380-950 Hz and 0.9-1.7 kHz) and icy hiss. |
| Water | `Water/ocean-waves.flac` / `.mp3` | -20.0 | -1.4 | 15.1 | Individual waves every ~8-12.5 s: build (low+mid swell), crash (broadband burst), foamy fizz wash-back (granular high texture), each panned a little differently, over a distant surf bed. |
| Water | `Water/river.flac` / `.mp3` | -20.0 | -4.1 | 1.6 | Low/mid weighted water bed + modulated "babble" band + dense Minnaert-style bubbles (250-1300 Hz). |
| Water | `Water/stream.flac` / `.mp3` | -20.0 | -2.1 | 1.9 | Brighter bed + two fast-modulated babble bands + dense higher bubbles (0.5-3.2 kHz) with varying density. |
| Water | `Water/waterfall.flac` / `.mp3` | -20.0 | -8.8 | 0.8 | Dense broadband pink-ish roar + low rumble + spray hiss + light babble; very steady. |
| Winter | `Winter/blizzard.flac` / `.mp3` | -20.0 | -1.3 | 10.5 | Very gusty full-range wind bank + gliding whistles + snow hiss and pelting ice grains that follow the gusts + low rumble. |
| Winter | `Winter/snowstorm.flac` / `.mp3` | -20.0 | -1.5 | 9.9 | Steadier, more muffled storm wind with more snow hiss/pelting and only light whistling. |
| Winter | `Winter/wind-through-trees.flac` / `.mp3` | -20.0 | -1.5 | 13.8 | Pine/branch "whoosh" wind bank swept by slow gusts + needle/leaf rustle grains on gusts + low air. |
| Ambient | `Ambient/gentle-outdoor-ambience.flac` / `.mp3` | -20.0 | -1.6 | 11.6 | Soft daytime breeze + light leaf rustle + 4 distant synthesized birds singing sparsely. |
| Ambient | `Ambient/night-ambience.flac` / `.mp3` | -20.0 | -3.5 | 2.6 | 7 chirping field crickets (pulsed 4-5.2 kHz tones, each with its own rhythm/position; they pause now and then) + 2 continuous tree-cricket trills + faint night breeze + a distant owl a few times + faint air. |

## Loop any file to 4 hours (14400 s)
FLAC out (lossless, seamless):
```
ffmpeg -stream_loop -1 -i Rain/light-rain.flac -t 14400 -c:a flac light-rain-4h.flac
```
Straight to AAC for a video editor or upload (about 220 MB for 4 hours at 128 kbps):
```
ffmpeg -stream_loop -1 -i Rain/light-rain.flac -t 14400 -c:a aac -b:a 192k light-rain-4h.m4a
```
Mux under a 4K video loop and add a 5 s fade-in and 10 s fade-out:
```
ffmpeg -stream_loop -1 -i art.mp4 -stream_loop -1 -i Fireplace/fireplace.flac -t 14400 -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -af "afade=t=in:d=5,afade=t=out:st=14390:d=10" out-4h.mp4
```
(`-c:v copy` with a looped video needs the video to loop cleanly by itself. Otherwise re-encode the video.)

Layering tip: stack two beds, e.g. `rain-on-window` + `fireplace` at -6 dB, or `night-ambience` + `stream` at -8 dB.
Use the `amix` filter (`-filter_complex "[0:a][1:a]amix=inputs=2:normalize=0"`), then re-check loudness.
