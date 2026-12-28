# One line

The scene behind [One line, all the way through](../../../examples/osmosis.html#osmosis-film-title). 34 seconds, 1080 × 1350, 60 frames a second. `draw(ctx, t)` depends only on `t`, so the same code always makes the same film. Names inside the code are in Portuguese, like the words on screen.

It has dependencies of its own and is not part of the library or its build. It needs Node 22, Python 3 with fontTools, brotli, NumPy and SciPy, and FFmpeg with libx264.

```bash
npm ci
python3 fontes.py                          # static fonts from ../../../fonts
node folha.mjs sheet.png 0 33 36 9 210     # a sheet of frames, for a quick look
node render.mjs film.mp4                   # the silent master, about 4 minutes on 4 cores
node eventos.mjs && python3 som.py sound.wav
ffmpeg -i film.mp4 -i sound.wav -c:v copy -c:a aac -b:a 256k film-with-sound.mp4
```

The site serves a lighter copy:

```bash
ffmpeg -i film-with-sound.mp4 -vf "fps=30,scale=864:1080:flags=lanczos,format=yuv420p" \
  -c:v libx264 -preset medium -crf 26 -tune animation -c:a aac -b:a 128k \
  -movflags +faststart -map_metadata -1 ../../../showcase/assets/idcesares-film-one-line-pt.mp4
```

| To change | Look in |
|---|---|
| When each passage happens | `T`, at the top of `filme.mjs` |
| The words | the block marked `textos` in `filme.mjs` |
| Colors, read by hand from `membrane.css` | `C` in `base.mjs` |
| The sound | `som.py`, which follows the moments `eventos.mjs` takes from the scene |

The captions in `showcase/assets/idcesares-film-one-line.*.vtt` follow `T` too. Review them after retiming.
