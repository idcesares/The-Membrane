// folha de quadros: node folha.mjs saida.png t0 t1 n colunas largura
import { createCanvas } from '@napi-rs/canvas'; import { writeFileSync } from 'node:fs'; import { draw, T } from './filme.mjs';
const [o, a, b, n, c, w] = process.argv.slice(2); const nn = +n, cc = +c, ww = +w, hh = Math.round(ww * 1.25), s = createCanvas(1080, 1350), x = s.getContext('2d'), f = createCanvas(cc * (ww + 6), Math.ceil(nn / cc) * (hh + 6)), g = f.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 9999, 9999); g.imageSmoothingQuality = 'high';
const t0 = Date.now(); for (let i = 0; i < nn; i++) { const t = +a + (b - a) * i / Math.max(1, nn - 1); draw(x, t); g.drawImage(s, (i % cc) * (ww + 6), Math.floor(i / cc) * (hh + 6), ww, hh); g.fillStyle = '#f0f'; g.font = '16px sans-serif'; g.fillText(t.toFixed(2), (i % cc) * (ww + 6) + 6, Math.floor(i / cc) * (hh + 6) + 18); }
console.log((Date.now() - t0) / nn, 'ms/quadro', T.mar0); writeFileSync(o, f.toBuffer('image/png'));
