// Ferramentas do filme: tempo, cor, texto em contorno, formas do traço.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import opentype from 'opentype.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const AQUI = dirname(fileURLToPath(import.meta.url));

export const W = 1080, H = 1350, CX = 540;
// Cores lidas de membrane.css
export const C = {
  cream: '#FAF6EE', char: '#1A1B1F', ink: '#2A2622', paper: '#F0EBE1', cinza: '#5C564E',
  terra: '#B35530', terraL: '#D4724F', terraD: '#944425',
  teal: '#1B756D', tealL: '#3AAFA8', tealD: '#145C56',
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = x => x * x * (3 - 2 * x);
export const io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;     // cúbica
export const io5 = x => x < .5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2;
export const out = x => 1 - Math.pow(1 - x, 3);
export const out5 = x => 1 - Math.pow(1 - x, 5);
export const inn = x => x * x * x;
export const back = (x, c = 1.4) => 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
export const spring = (x, f = 3.2, d = 5.5) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(f * Math.PI * x);
export const TAU = Math.PI * 2;
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function mix(a, b, k, alpha = 1) {
  const A = hex(a), B = hex(b); k = clamp(k);
  // mistura em luz linear, para a passagem não acinzentar
  const m = A.map((v, i) => Math.round(255 * Math.pow(lerp(Math.pow(v / 255, 2.2), Math.pow(B[i] / 255, 2.2), k), 1 / 2.2)));
  return `rgba(${m[0]},${m[1]},${m[2]},${alpha})`;
}
export const al = (h, a) => mix(h, h, 0, a);

// ---------- texto em contorno ----------
const F = {};
for (const [k, f] of Object.entries({ d: 'display.ttf', di: 'display-it.ttf', t: 'texto.ttf', ti: 'texto-it.ttf', s: 'sans.ttf' }))
  { const b = readFileSync(join(AQUI, 'fontes', f)); F[k] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
/** Devolve letras com contorno próprio, para cada uma se mover sozinha. */
export function texto(str, fonte, size, track = -0.02) {
  const font = F[fonte], g = []; let n = 0;
  const w = font.forEachGlyph(str, 0, 0, size, { kerning: true }, (gl, x) => {
    const p = gl.getPath(0, 0, size);
    g.push({ ch: str[n], x: x + n * track * size, adv: gl.advanceWidth * size / font.unitsPerEm, cmds: p.commands, path: new Path2D(p.toPathData(2)) });
    n++;
  });
  return { g, w: w + (n - 1) * track * size, size };
}
/** Separa os contornos de uma letra: tira o ponto do "?" ou da frase. */
export function tiraPonto(letra) {
  const subs = []; let s = null;
  for (const c of letra.cmds) { if (c.type === 'M') { s = []; subs.push(s); } s.push(c); }
  const caixa = s => { const xs = [], ys = []; for (const c of s) for (const [a, b] of [['x', 'y'], ['x1', 'y1'], ['x2', 'y2']]) if (c[a] !== undefined) { xs.push(c[a]); ys.push(c[b]); } return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  subs.sort((a, b) => caixa(b)[3] - caixa(a)[3]);
  const p = subs.shift(), b = caixa(p);
  const d = subs.flat().map(c => c.type === 'Z' ? 'Z' : c.type === 'M' || c.type === 'L' ? `${c.type}${c.x} ${c.y}` : c.type === 'Q' ? `Q${c.x1} ${c.y1} ${c.x} ${c.y}` : `C${c.x1} ${c.y1} ${c.x2} ${c.y2} ${c.x} ${c.y}`).join('');
  letra.path = new Path2D(d);
  return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, r: (b[2] - b[0] + b[3] - b[1]) / 4 };
}

// ---------- o traço, descrito pela direção em cada ponto ----------
export const N = 321;
/** De uma lista densa de pontos para {th, L, mx, my}. */
export function forma(pts) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = d.at(-1), q = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = L * i / (N - 1); while (j < d.length - 2 && d[j + 1] < s) j++; const k = (s - d[j]) / (d[j + 1] - d[j] || 1); q.push([lerp(pts[j][0], pts[j + 1][0], k), lerp(pts[j][1], pts[j + 1][1], k)]); }
  const th = new Float64Array(N - 1);
  for (let i = 0; i < N - 1; i++) { let a = Math.atan2(q[i + 1][1] - q[i][1], q[i + 1][0] - q[i][0]); if (i) { while (a - th[i - 1] > Math.PI) a -= TAU; while (a - th[i - 1] < -Math.PI) a += TAU; } th[i] = a; }
  let mx = 0, my = 0; for (const p of q) { mx += p[0] / N; my += p[1] / N; }
  return { th, L, mx, my };
}
/** Passa de uma forma à outra virando a direção de cada ponto, como uma corda. */
export function passa(A, B, k, atraso = 0, onda = 0, fase = 0) {
  const th = new Float64Array(N - 1); let km = 0;
  for (let i = 0; i < N - 1; i++) {
    const s = i / (N - 2), ki = io(clamp(k * (1 + Math.abs(atraso)) - (atraso > 0 ? s : 1 - s) * Math.abs(atraso)));
    th[i] = lerp(A.th[i], B.th[i], ki) + onda * Math.sin(Math.PI * clamp(k)) * Math.sin(s * 9 - fase); km += ki / (N - 1);
  }
  return { th, L: lerp(A.L, B.L, km), mx: lerp(A.mx, B.mx, km), my: lerp(A.my, B.my, km) };
}
export function pontos(f) {
  const p = [[0, 0]], h = f.L / (N - 1); let mx = 0, my = 0;
  for (let i = 0; i < N - 1; i++) { const q = p[i]; p.push([q[0] + Math.cos(f.th[i]) * h, q[1] + Math.sin(f.th[i]) * h]); }
  for (const q of p) { mx += q[0] / N; my += q[1] / N; }
  return p.map(q => [q[0] - mx + f.mx, q[1] - my + f.my]);
}
export function bezier(segs, n = 60) { const r = []; for (const [a, b, c, d] of segs) for (let i = r.length ? 1 : 0; i <= n; i++) { const t = i / n, u = 1 - t; r.push([0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } return r; }
export function risca(ctx, pts, a = 0, b = 1) {
  if (b <= a) return false; const n = pts.length - 1, i0 = a * n, i1 = b * n;
  const em = s => { const i = Math.min(n - 1, Math.floor(s)), k = s - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  ctx.beginPath(); ctx.moveTo(...em(i0)); for (let i = Math.floor(i0) + 1; i < i1; i++) ctx.lineTo(...pts[i]); ctx.lineTo(...em(i1)); return true;
}
export function noP(pts, s) { const n = pts.length - 1, x = clamp(s) * n, i = Math.min(n - 1, Math.floor(x)), k = x - i, a = pts[i], b = pts[i + 1]; const i0 = Math.max(0, i - 5), i1 = Math.min(n, i + 6); return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), a: Math.atan2(pts[i1][1] - pts[i0][1], pts[i1][0] - pts[i0][0]) }; }
export { createCanvas, Path2D };
