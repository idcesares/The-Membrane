// node render.mjs [saida.mp4] : 1080x1350, 60 qps, com desfoque de movimento
import { fork, spawn, execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { mkdirSync } from 'node:fs'; import os from 'node:os';
const FPS = 60, SUB = +(process.env.SUB ?? 10), OBT = .55; const me = fileURLToPath(import.meta.url);
if (process.argv[2] === '--parte') {
  const { createCanvas } = await import('@napi-rs/canvas'); const { draw, TREMOR } = await import('./filme.mjs');
  const [, , , a, b, arq] = process.argv, W = 1080, H = 1350, c = createCanvas(W, H), x = c.getContext('2d'), n = W * H * 4, ac = new Uint16Array(n), o = Buffer.alloc(n), gr = new Float32Array(n); { let q = 7; for (let k = 0; k < n; k += 4) { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; const v = q / 4294967296; gr[k] = gr[k + 1] = gr[k + 2] = v; } }
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', FPS, '-i', '-', '-c:v', 'libx264rgb', '-qp', '0', '-preset', 'ultrafast', arq], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = +a; f < +b; f++) {
    ac.fill(0); const s = f === 0 ? 1 : SUB; for (let i = 0; i < s; i++) { TREMOR.v = s > 1 ? ((i * .618034) % 1) : .5; draw(x, Math.max(0, (f + (s > 1 ? OBT * ((i + .5) / s - .5) : 0)) / FPS)); const d = c.data(); for (let k = 0; k < n; k++) ac[k] += d[k]; }
    for (let k = 0; k < n; k++) o[k] = (ac[k] + gr[k] * s * .999) / s; if (!ff.stdin.write(Buffer.from(o))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); process.exit(0);
}
const { T } = await import('./filme.mjs'); const saida = process.argv[2] ?? 'filme.mp4', tot = Math.round(T.fim * FPS), np = os.cpus().length, blocos = 24; mkdirSync('partes', { recursive: true });
const fila = [...Array(blocos).keys()]; const roda = async () => { while (fila.length) { const i = fila.shift(); await new Promise((r, e) => fork(me, ['--parte', Math.round(tot * i / blocos), Math.round(tot * (i + 1) / blocos), `partes/${String(i).padStart(2, '0')}.mkv`]).on('exit', c => c ? e(new Error('parte ' + i)) : r())); } };
await Promise.all(Array.from({ length: np }, roda));
const { writeFileSync } = await import('node:fs'); writeFileSync('partes/lista.txt', [...Array(blocos).keys()].map(i => `file '${String(i).padStart(2, '0')}.mkv'`).join('\n'));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', 'partes/lista.txt', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.2', '-preset', 'slow', '-crf', '15', '-tune', 'animation', '-g', '60', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', saida], { stdio: 'inherit' });
