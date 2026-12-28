// O filme: um traço, a água e um ponto que cai da pergunta.
// draw(ctx, t) depende só de t. A mesma entrada dá sempre o mesmo quadro.
import { contours } from 'd3-contour';
import * as B from './base.mjs';
const { W, H, CX, C, clamp, seg, lerp, smooth, io, io5, out, out5, inn, back, spring, TAU, rng, mix, al, texto, tiraPonto, N, forma, passa, pontos, bezier, risca, noP, Path2D } = B;

export const T = {
  solta: .55, mar0: 0, mar1: 0,            // mar0 é calculado: quando o ponto toca a água
  enche0: 2.55, enche1: 3.75,
  mem0: 5.0, mem1: 7.0,                  // a superfície sobe e atravessa a tela
  quebra0: 6.75, quebra1: 7.65,            // o mar se parte em gotas
  gomo0: 7.3, gomo1: 8.2, cabo0: 7.6, cabo1: 8.6,
  leg1: 8.0, leg2: 8.95,
  orb0: 11.35, orb1: 12.95,                // a câmera sobe e olha de cima
  cam0: 12.45, cam1: 14.55,                // a linha vira caminho
  gota0: 12.75, iris0: 13.25, iris1: 14.55,
  frase0: 14.75, passo: .024,
  bar0: 17.45, bar1: 18.75,                // caminho vira barra, a frase se arruma
  mapa0: 20.25, mapa1: 21.55,
  leg3: 21.25,
  toque1: 22.4, toque2: 23.1, entra: 23.8, dentro: 24.3,
  leg4: 24.65,
  volta0: 24.3, volta1: 25.9,              // o mapa volta a ser caminho
  suga0: 26.75, suga1: 27.95,              // tudo passa para dentro do ponto
  arco0: 27.3, arco1: 28.65,
  p1: 28.85, p2: 29.7, p3: 30.55,          // do ponto saem as três leituras do mesmo arco
  fim: 33.8,
};
const BASE = 930, R = 352, LW = 34;
const GX = 100, GC = 110, GY = 225, GH = 105, GX1 = GX + 8 * GC, GY1 = GY + 6 * GH;   // grade do mapa
const POCA = { x: 398, y: 628, rx: 92, ry: 50 };

// ---------- formas do traço ----------
const arcoP = []; for (let i = 0; i <= 400; i++) { const a = Math.PI * i / 400; arcoP.push([CX - R * Math.cos(a), BASE - R * Math.sin(a)]); }
const CYT = 700;
const fArco = forma(arcoP), fReta = forma([[CX - R, CYT], [CX, CYT], [CX + R, CYT]]);
const fCam = forma(bezier([[[84, 972], [214, 972], [236, 474], [408, 474]], [[408, 474], [574, 474], [566, 796], [728, 796]], [[728, 796], [884, 796], [872, 372], [1000, 330]]]));
const fVolta = forma(bezier([[[146, 806], [246, 806], [268, 486], [402, 486]], [[402, 486], [548, 486], [556, 732], [692, 732]], [[692, 732], [828, 732], [822, 356], [936, 336]]]));
const fBar = forma([[122, 796], [122, 600], [122, 404]]);
const canto = (v, r = 26) => { const o = [v[0]]; for (let i = 1; i < v.length - 1; i++) { const [a, b, c] = [v[i - 1], v[i], v[i + 1]], u = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; }, d1 = u(b, a), d2 = u(b, c); for (let k = 0; k <= 8; k++) { const t = k / 8, p = [b[0] + d1[0] * r, b[1] + d1[1] * r], q = [b[0] + d2[0] * r, b[1] + d2[1] * r]; o.push([0, 1].map(j => (1 - t) ** 2 * p[j] + 2 * t * (1 - t) * b[j] + t * t * q[j])); } } o.push(v.at(-1)); return o; };
const fRota = forma(canto([[210, 750], [210, 435], [540, 435], [540, 645], [760, 645], [760, 330], [870, 330]]));
const pArco = pontos(fArco), pCam = pontos(fCam);

// ---------- textos ----------
const Q = 215;
const q1 = texto('O que', 'd', Q), q2 = texto('você', 'd', Q), q3 = texto('vê?', 'di', Q);
const QX = 92, QY1 = 268, QY2 = 468, Q3X = QX + q2.w + Q * .17;
const pt = tiraPonto(q3.g[2]);
const PONTO0 = { x: Q3X + q3.g[2].x + pt.x, y: QY2 + pt.y, r: pt.r };
const t1 = texto('The', 'd', Q), t2 = texto('Membrane', 'd', Q);
const s1 = texto('o design system', 't', 66), s2 = texto('que pensa como eu', 'ti', 66), nome = texto('Isaac D’Césares', 's', 44, 0);
const l1 = texto('O traço nunca muda.', 't', 88), l2 = texto('O que vem junto decide', 'ti', 82), l3 = texto('o que ele passa a ser.', 'ti', 82);
const m1 = texto('O mapa pode', 't', 100), m2 = texto('deixá-la de fora.', 't', 100), g1 = texto('O desenho guarda.', 'ti', 100);

function letra(ctx, g, x, y, a, sx, sy, cor) { if (Math.abs(sy) < .004 || Math.abs(sx) < .004) return; ctx.save(); ctx.translate(x, y); if (a) ctx.rotate(a); ctx.scale(sx, sy); ctx.fillStyle = cor; ctx.fill(g.path); ctx.restore(); }
/** Escreve uma linha: cada letra sobe da linha de base. e = sobe, s = sai. */
function escreve(ctx, l, x, y, cor, t, ini, passo = .02, fim = 99) {
  if (t < ini || t > fim + 1) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 40, y - l.size * 1.02, l.w + 90, l.size * 1.32); ctx.clip();
  l.g.forEach((g, i) => { const e = out5(seg(t, ini + i * passo, ini + i * passo + .7)), s = inn(seg(t, fim + i * passo * .6, fim + i * passo * .6 + .38)); if (e > 0 && s < 1) letra(ctx, g, x + g.x, y + (1 - e) * l.size * 1.15 + s * l.size * 1.2, (1 - e) * .12, 1, 1, cor); });
  ctx.restore();
}
const linhaT = (ctx, l, x, y, cor) => l.g.forEach(g => letra(ctx, g, x + g.x, y, 0, 1, 1, cor));

// ---------- o ponto: cai da pergunta, quica no arco, escorrega e toca a água ----------
const PR = 21, trilha = []; let IMP;
{
  let x = PONTO0.x, y = PONTO0.y, vx = 0, vy = 0, t = T.solta, toques = 0, preso = false, ag = 0, w = 0; const dt = 1 / 1200, RR = R + LW / 2 + PR - 2, g = 2700;
  for (let i = 0; i < 6000; i++) {
    t += dt;
    if (preso) { // a gota adere ao arco e escorre até a ponta
      w += (g * Math.cos(ag) / RR * .8 - w * 1.5) * dt; ag += w * dt; x = CX + Math.cos(ag) * RR; y = BASE + Math.sin(ag) * RR; if (ag > -.02) { preso = false; toques = 9; vx = 8; vy = w * RR; }
    } else {
      vy += g * dt; x += vx * dt; y += vy * dt; const dx = x - CX, dy = y - BASE, d = Math.hypot(dx, dy);
      if (d < RR && dy < 0 && toques < 9) { const nx = dx / d, ny = dy / d, vn = vx * nx + vy * ny; if (toques++ === 0) { x = CX + nx * RR; y = BASE + ny * RR; const vt = (vx * -ny + vy * nx) * .22; vx = -.36 * vn * nx - vt * ny; vy = -.36 * vn * ny + vt * nx; T.quica = t; } else { preso = true; ag = Math.atan2(dy, dx); w = Math.max(0, (vx * -ny + vy * nx) / RR); } }
    }
    trilha.push([t, x, y]);
    if (y > 1172) { IMP = { t, x, y: 1172 }; break; }
  }
  T.mar0 = IMP.t;
}
function ponto(t) { if (t <= T.solta) return [PONTO0.x, PONTO0.y]; const i = Math.min(trilha.length - 1, Math.floor((t - T.solta) * 1200)); return [trilha[i][1], trilha[i][2]]; }

// ---------- o mar: linhas em perspectiva, com a luz escrita na espessura ----------
const NM = 25;
function onda(X, Z, t) { return Math.sin(X * .0086 + Z * .55 - t * 1.25) * .55 + Math.sin(X * .0149 - Z * .9 + t * .95 + 1.7) * .3 + Math.sin(X * .0041 + Z * 1.7 + t * .6 + .4) * .42; }
function mar(ctx, t) {
  const tt = t - T.mar0; if (tt < 0) return;
  const frente = 60 + 1750 * out(clamp(tt / 2.1)) * 1.1, calma = clamp(tt / 1.6);
  const luz = smooth(seg(t, T.enche0 + .5, T.enche1 + .7));
  for (let j = 0; j < NM; j++) {
    const u = (j + .12) / (NM - 1), p = Math.pow(u, 1.62), y0 = BASE + 2 + 436 * p, esc = .16 + p * .9, Z = 6 / (p + .22);
    const amp = 2 + 25 * Math.pow(p, .8), w0 = 2.8 + 10.6 * p, st = 9, cima = [], baixo = []; let i0 = -1;
    const solta = () => { if (cima.length > 2) { // o corpo opaco, depois o traço
      ctx.fillStyle = C.cream; ctx.beginPath(); ctx.moveTo(...cima[0]); for (const q of cima) ctx.lineTo(...q); ctx.lineTo(cima.at(-1)[0], y0 + 70 + 60 * p); ctx.lineTo(cima[0][0], y0 + 70 + 60 * p); ctx.fill();
      ctx.fillStyle = C.teal; ctx.beginPath(); ctx.moveTo(...cima[0]); for (const q of cima) ctx.lineTo(...q); for (let k = baixo.length - 1; k >= 0; k--) ctx.lineTo(...baixo[k]); ctx.fill(); } cima.length = 0; baixo.length = 0; };
    for (let x = -18; x <= W + 18; x += st) {
      const d = Math.hypot(x - IMP.x, (y0 - IMP.y) * 1.9), dentro = clamp((frente - d) / 130);
      if (dentro <= 0) { solta(); continue; }
      const X = (x - CX) / esc, pul = Math.exp(-(((d - frente + 170) / 105) ** 2)) * 34 * (1 - calma * .75) * (.25 + p) * Math.cos((d - frente) / 34);
      const h = onda(X, Z, t) * amp * lerp(.35, 1, calma) + pul;
      // a luz do sol afina o traço numa coluna que abre na direção de quem olha
      const col = Math.exp(-(((x - CX) / (150 + 190 * p)) ** 2)), bri = .5 + .5 * Math.sin(X * .021 + Z * 3.1 + t * 1.6 + 2 * Math.sin(X * .006 - t));
      const lum = luz * Math.min(1, col * (.5 + .75 * bri)), sombra = 1 + .28 * onda(X + 130, Z, t);
      const lw = Math.max(.0, w0 * (sombra) * (1 - .93 * lum)) * out(dentro);
      cima.push([x, y0 + h - lw / 2]); baixo.push([x, y0 + h + lw / 2]);
    }
    solta();
  }
}
function claro(ctx, t) {
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H);
  const ch = seg(t, T.enche0, T.enche1), k = io(ch);
  // a luz sai do sol em discos
  if (ch > .3) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, BASE); ctx.clip();
    [[790, 1.0, .05], [630, .62, .06], [488, .25, .08]].forEach(([r, at, a], i) => { const e = back(seg(t, T.enche0 + .75 + (2 - i) * .16 * 1.4, T.enche0 + 1.9 + (2 - i) * .22), 1.1); if (e > 0) { ctx.fillStyle = al(C.terra, a); ctx.beginPath(); ctx.arc(CX, BASE, Math.max(R * .8, lerp(R * .8, r + 7 * Math.sin(t * 1.5 - i * .9), e)), 0, TAU); ctx.fill(); } }); ctx.restore(); }
  // a pergunta
  linhaT(ctx, q1, QX, QY1, C.ink); linhaT(ctx, q2, QX, QY2, C.ink); linhaT(ctx, q3, Q3X, QY2, C.terraD);
  // o sol enche do horizonte para cima, com a mesma onda do mar
  if (k > 0) { ctx.save(); ctx.beginPath(); ctx.arc(CX, BASE, R + LW / 2, Math.PI, 0); ctx.closePath(); ctx.clip(); ctx.fillStyle = C.terra; ctx.beginPath(); ctx.moveTo(0, BASE + 4); const yb = lerp(BASE + 26, BASE - R - 60, k), a = 24 * Math.sin(Math.PI * clamp(ch * 1.04)); for (let x = CX - R - 30; x <= CX + R + 30; x += 8) ctx.lineTo(x, yb + a * Math.sin(x * .0125 - t * 5) + a * .5 * Math.sin(x * .026 + t * 3.4)); ctx.lineTo(W, BASE + 4); ctx.fill(); ctx.restore(); }
  risca(ctx, pArco); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = LW; ctx.strokeStyle = C.terra; ctx.stroke();
  mar(ctx, t);
  // o ponto
  if (t < T.mar0 + .02) {
    const [x, y] = ponto(t), [xa, ya] = ponto(t - .012), v = Math.hypot(x - xa, y - ya) / .012, a = Math.atan2(y - ya, x - xa);
    const pre = t < T.solta ? smooth(seg(t, .1, T.solta)) : 1, est = clamp(v / 2600) * .55, r = lerp(PONTO0.r, PR, clamp((t - T.solta) / .2)) * (1 + .12 * (t < T.solta ? pre : 0));
    ctx.save(); ctx.translate(x, y + (t < T.solta ? pre * 5 : 0)); ctx.rotate(t < T.solta ? Math.PI / 2 : a); ctx.scale(1 + est + (t < T.solta ? pre * .22 : 0), 1 / (1 + est + (t < T.solta ? pre * .1 : 0))); ctx.fillStyle = mix(C.terraD, C.teal, smooth(seg(t, T.solta + .25, T.mar0 - .05))); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore();
  }
  // coroa do impacto
  const im = t - T.mar0; if (im > 0 && im < .6) for (let i = -3; i <= 3; i++) { if (!i) continue; const vx = i * 95, vy = -560 + Math.abs(i) * 95, x = IMP.x + vx * im, y = IMP.y + vy * im + 1250 * im * im; if (y < IMP.y + 6) { ctx.fillStyle = C.teal; ctx.beginPath(); ctx.arc(x, y, 8 - Math.abs(i) * 1.4, 0, TAU); ctx.fill(); } }
}

// ---------- a membrana: a superfície que sobe ----------
function centroMem(t) { const k = seg(t, T.mem0, T.mem1); // rápida até o horizonte, demorada enquanto cruza o arco
  const pts = [[0, H + 60], [.3, BASE + 25], [.72, BASE - R - 70], [1, -110]], tg = [0, -900, -1050, -1500];
  let i = 0; while (i < 2 && k > pts[i + 1][0]) i++; const [a, y0] = pts[i], [b, y1] = pts[i + 1], h = b - a, u = (k - a) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * tg[i] + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * tg[i + 1]; }
const yLinha = (j, t) => centroMem(t) + 40 * io(seg(t, T.mem1 - .3, T.mem1)) + (j + 1) * lerp(17, 57, io(seg(t, T.mem0 + .35, T.mem1)));
function yMem(x, t) { const y = centroMem(t); return y + 30 * Math.sin(x * .0064 + t * 2.6) + 13 * Math.sin(x * .0137 - t * 3.3); }

// ---------- câmera ----------
const D = 1700, GR = 330;
const phi = t => io(seg(t, T.orb0, T.orb1)) * Math.PI / 2;
function cam(t) { const f = phi(t), c = Math.cos(f), s = Math.sin(f), cy = lerp(BASE, CYT, io(seg(t, T.orb0, T.orb1))); return (X, Y, Z) => { const dep = Y * c - Z * s, k = D / Math.max(60, D + dep), v = Z * c + Y * s; return [CX + X * k, cy - v * k, k, dep]; }; }

// ---------- a chuva: cada gota é um pedaço de uma linha do mar ----------
const NL = 24, gotas = [], choques = [];
{
  const r = rng(20261228), VEL = 1950, SL = .38, G = 5600;
  const bate = (sx, sy) => { // encontro com o arco, visto de frente
    const RR = R + LW / 2 + 3, dx = -SL, dy = 1, ox = sx - CX, oy = sy - BASE, a = dx * dx + dy * dy, b = 2 * (ox * dx + oy * dy), c = ox * ox + oy * oy - RR * RR, q = b * b - 4 * a * c; if (q < 0) return null; const k = (-b - Math.sqrt(q)) / (2 * a); if (k <= 0) return null; const y = sy + dy * k; return y < BASE - 6 ? [sx + dx * k, y, k] : null; };
  for (let j = 0; j < NL; j++) for (let i = -1; i < 21; i++) {
    const Y = lerp(-620, 900, r()), k = D / (D + Y), hx = i * 54 + 27, yf = -70 + (j + 1) * 57, tb = lerp(T.quebra0, T.quebra1, clamp(.55 * r() + .45 * (1 - j / NL) * r() + .2 * j / NL));
    const g = { j, hx, yf, Y, k, tb, ciclos: [], viva: r() < .7, a: r() };
    // primeira queda: parte do lugar da linha
    const Z0 = (BASE - yf) / k, X0 = (hx - CX) / k, h = bate(hx, yf), fim = h ? (BASE - h[1]) / k : -GR, f = Z0 - fim;
    if (f > 30) { const ta = VEL / G, fa = .5 * G * ta * ta, dur = f < fa ? Math.sqrt(2 * f / G) : ta + (f - fa) / VEL; g.ciclos.push({ t0: tb, t1: tb + dur, Z0, fim, Xg: X0 - SL * (Z0 + GR), pri: true, h: !!h }); let t = tb + dur + r() * .5;
      if (h) choques.push({ t: tb + dur, x: h[0], y: h[1], k, s: r() }); else g.ciclos.at(-1).chao = true;
      while (g.viva && t < T.iris0 + .2) { const Zt = (BASE + 120 + r() * 160) / k, X = lerp(-1000, 1100, r()) / Math.min(1, k * .9), sx = CX + X * k, sy = BASE - Zt * k, hh = t < T.orb0 - .25 ? bate(sx, sy) : null, fz = hh ? (BASE - hh[1]) / k : -GR, d = (Zt - fz) / VEL; g.ciclos.push({ t0: t, t1: t + d, Z0: Zt, fim: fz, Xg: X - SL * (Zt + GR), h: !!hh, chao: !hh }); if (hh) choques.push({ t: t + d, x: hh[0], y: hh[1], k, s: r() }); t += d + r() * .32; } }
    gotas.push(g);
  }
}
const VEL = 1950, GRAV = 5600;
function escuro(ctx, t) {
  ctx.fillStyle = C.char; ctx.fillRect(0, 0, W, H);
  const P = cam(t), f = phi(t), sf = Math.sin(f), sl = .38 * (1 - .8 * io(seg(t, T.orb0, T.orb1)));
  ctx.lineCap = 'round';
  // anéis no chão
  for (const g of gotas) for (const c of g.ciclos) { if (!c.chao) continue; const a = t - c.t1; if (a < 0 || a > 1.25 || sf > .5 && g.a < .35) continue; const [x, y, k] = P(c.Xg, g.Y, -GR), e = out(a / 1.25);
    for (const [q, at] of [[1, 0], [.55, .16]]) { const aa = a - at; if (aa <= 0) continue; const rr = lerp(118, 92 + 70 * g.a, sf) * out(clamp(aa / 1.25)) * q * k; ctx.strokeStyle = al(C.tealL, (1 - e) * lerp(.6, 1, sf)); ctx.lineWidth = lerp(4, 7.5, sf) * k * (1 - e * .6); ctx.beginPath(); ctx.ellipse(x, y, rr, rr * Math.max(.085, sf), 0, 0, TAU); ctx.stroke(); } }
  // gotas e linhas
  for (const g of gotas) {
    if (t < g.tb) { // ainda é linha do mar
      const yb = yLinha(g.j, t), wv = x => yb + (26 * Math.sin(x * .0064 + t * 2.6 - g.j * .17) + 11 * Math.sin(x * .0137 - t * 3.3 + g.j * .3)) ; if (yb > H + 40) continue;
      const falta = seg(t, g.tb - .28, g.tb), me = 27 * (1 - .3 * falta); ctx.strokeStyle = C.tealL; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(g.hx - me, wv(g.hx - me)); ctx.lineTo(g.hx - 13, wv(g.hx - 13)); ctx.lineTo(g.hx, wv(g.hx)); ctx.lineTo(g.hx + 13, wv(g.hx + 13)); ctx.lineTo(g.hx + me, wv(g.hx + me)); ctx.stroke(); continue; }
    for (const c of g.ciclos) { if (t < c.t0 || t > c.t1 + .05) continue; const a = t - c.t0, ta = VEL / GRAV; let q = c.pri ? (a < ta ? .5 * GRAV * a * a : .5 * GRAV * ta * ta + (a - ta) * VEL) : a * VEL; let Z = c.Z0 - q; const gira = c.pri ? io(clamp(a / .26)) : 1;
      const len = lerp(40, (74 + 26 * g.a) * (1 + 1.3 * sf), gira), Zc = Math.max(Z, c.fim); // some no fim
      const Zt = Math.max(Z + len, c.fim); if (Zt <= c.fim) continue;
      const p0 = P(c.Xg + sl * (Zc + GR), g.Y, Zc), p1 = P(c.Xg + sl * (Zt + GR), g.Y, Zt); if (p0[3] < -1480 || p1[3] < -1500) continue;
      let q0 = p0, q1 = p1; if (gira < 1) { const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, al0 = lerp(0, Math.atan2(p0[1] - p1[1], p0[0] - p1[0]) - Math.PI, gira), me = Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) / 2; q0 = [mx - Math.cos(al0) * me, my - Math.sin(al0) * me]; q1 = [mx + Math.cos(al0) * me, my + Math.sin(al0) * me]; }
      const k = p0[2], leg = smooth(seg(t, T.leg1 - .3, T.leg1 + .3)) * clamp(1 - sf * 2.2) * smooth(clamp((q0[1] - 40) / 60)) * smooth(clamp((500 - q0[1]) / 90)); ctx.strokeStyle = al(C.tealL, (1 - .74 * leg) * clamp(lerp(.45, 1, clamp((k - .62) / .4)) * (k > 1.25 ? clamp(1.55 - k * .42, .16, 1) : 1))); ctx.lineWidth = Math.min(34, 6.6 * k); ctx.beginPath(); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.stroke(); }
  }
  guardaChuva(ctx, t, P);
  legendaChuva(ctx, t, P);
}
const gomos = []; { const n = 3, w = 2 * R / n; for (let g = 0; g < n; g++) for (let i = g ? 1 : 0; i <= 40; i++) { const u = i / 40; gomos.push([-R + w * (g + u), Math.sin(Math.PI * u) * 66 * (1 - .12 * Math.cos(TAU * u)) - 6.5]); } }
const cabo = []; { for (let i = 0; i <= 60; i++) cabo.push([0, lerp(R, -196, i / 60)]); for (let i = 1; i <= 40; i++) { const a = Math.PI * i / 40; cabo.push([-54 + 54 * Math.cos(a), -196 - 54 * Math.sin(a)]); } cabo.push([-108, -180]); }
function guardaChuva(ctx, t, P) {
  const co = Math.cos(phi(t)), larg = lerp(.25, 1, smooth(clamp(co * 2.2))); if (co < .012) return;
  const em = l => l.map(([x, z]) => P(x, 0, z));
  const kc = seg(t, T.cabo0, T.cabo1), kg = io(seg(t, T.gomo0, T.gomo1)); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kc > 0) { risca(ctx, em(cabo), 0, clamp(io(kc), .001, 1)); ctx.strokeStyle = C.paper; ctx.lineWidth = 23 * larg; ctx.stroke(); }
  if (kg > 0) { const p = em(gomos); ctx.strokeStyle = C.terraL; ctx.lineWidth = 21 * larg; for (const [a, b] of [[0, kg / 2], [1 - kg / 2, 1]]) if (risca(ctx, p, a, b)) ctx.stroke(); }
  for (const c of choques) { const a = t - c.t; if (a < 0 || a > .34 || t > T.orb0 + .1 || c.k < .72 || c.s < .35) continue; const n = Math.atan2(c.y - BASE, c.x - CX); ctx.strokeStyle = al(C.tealL, 1 - a / .34); ctx.lineWidth = 5.5 * Math.min(1.2, c.k); for (const s of [-1, 1]) { const an = n + s * (.5 + .4 * c.s), v = 175 + 110 * c.s, x = c.x + Math.cos(an) * v * a, y = c.y + Math.sin(an) * v * a + 620 * a * a; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(an) * 15, y + Math.sin(an) * 15 + 26 * a); ctx.stroke(); } }
}
function legendaChuva(ctx, t, P) {
  if (t < T.leg1) return;
  [[l1, 170, C.paper, T.leg1], [l2, 296, mix(C.terraL, C.cream, .22), T.leg2], [l3, 404, mix(C.terraL, C.cream, .22), T.leg2 + .3]].forEach(([l, y, cor, ini]) => {
    const [, sy, k] = P(0, 0, BASE - y), c = Math.cos(phi(t)); if (c < .3) return;
    ctx.save(); ctx.globalAlpha = smooth(clamp((c - .3) / .4)); ctx.translate(CX, sy); ctx.scale(k, k * c); ctx.translate(-CX, -y); escreve(ctx, l, 92, y, cor, t, ini, .018); ctx.restore(); });
}

// ---------- o traço em cada momento ----------
export function linha(t) {
  if (t < T.orb0) return pArco;
  if (t < T.cam1) { const P = cam(t), k = seg(t, T.cam0, T.cam1), pl = pontos(passa(fReta, fCam, k, .45, .5, t * 3)), sobe = 1 - io(seg(t, T.cam0 - .1, T.cam0 + .75)), jn = smooth(seg(t, T.cam0 - .1, T.cam0 + .6));
    const n = pl.length - 1; return pl.map((p, i) => { const a = pArco[i]; return P(lerp(a[0], p[0], jn) - CX, (CYT - p[1]) * jn, (BASE - a[1]) * sobe).slice(0, 2); }); }
  if (t < T.bar0) return pCam;
  if (t < T.mapa0) return pontos(passa(fCam, fBar, seg(t, T.bar0 + .12, T.bar1), -.3, .5, t * 4));
  if (t < T.volta0) return pontos(passa(fBar, fRota, seg(t, T.mapa0, T.mapa1), .35, 0));
  if (t < T.arco0) return pontos(passa(fRota, fVolta, seg(t, T.volta0, T.volta1), .25, .12, t * 6));
  const ka = seg(t, T.arco0, T.arco1), f = passa(fVolta, fArco, ka); f.L *= 1 - .2 * Math.sin(Math.PI * io(ka)); return pontos(f);
}

// ---------- o lado claro de novo: caminho, frase, mapa ----------
const CW = 101, CHH = 125, CE = 11.4, CO = 2.5;
const h0 = 130;
const NIV = [...Array(16).keys()].map(i => i + .0001);
export const TREMOR = { v: .5 }; // arredonda diferente em cada subquadro: o tom não pula de degrau
const camada = (n, f) => { const k = 1 - Math.pow(1 - .034 * f, n + 1), h = i => [1, 3, 5].map(j => parseInt(i.slice(j, j + 2), 16)), a = h(C.cream), b = h(C.terra); return `rgb(${a.map((v, i) => Math.floor(lerp(v, b[i], k) + TREMOR.v)).join(',')})`; };
const relevo = (ctx, c, t = 0) => { if (t > T.suga0) { ctx.beginPath(); for (const pol of c.coordinates) for (const an of pol) { an.forEach(([a, b], i) => { const q = suga(t, [(a - .5 - CO) * CE, (b - .5 - CO) * CE]); i ? ctx.lineTo(...q) : ctx.moveTo(...q); }); ctx.closePath(); } ctx.fill('evenodd'); return; } ctx.beginPath(); for (const pol of c.coordinates) for (const anel of pol) { anel.forEach(([a, b], i) => i ? ctx.lineTo((a - .5 - CO) * CE, (b - .5 - CO) * CE) : ctx.moveTo((a - .5 - CO) * CE, (b - .5 - CO) * CE)); ctx.closePath(); } ctx.fill('evenodd'); };
function terreno(t, kk) {
  const k = kk ?? io(seg(t, T.bar0 - .1, T.bar1 - .15)), im = t - T.iris0, v = new Float64Array(CW * CHH), nas = out(clamp(im / 1.6));
  for (let j = 0; j < CHH; j++) for (let i = 0; i < CW; i++) {
    const x = (i - CO) * CE, y = (j - CO) * CE, dx = x - POCA.x, dy = (y - POCA.y) * 1.35, d = Math.hypot(dx, dy);
    const T0 = 4 + 2.1 * Math.sin(x * .0052 + .4 + t * .12) * Math.cos(y * .0041 - .7) + 1.5 * Math.sin(x * .0033 - y * .0062 + 1.2 - t * .1) + 1.1 * Math.sin((x + y) * .0071 + t * .16)
      + 4.2 * Math.exp(-((d / 260) ** 2)) + 1.5 * Math.exp(-(((d - im * 520) / 130) ** 2)) * Math.exp(-im * 1.1);
    v[j * CW + i] = lerp(T0 * nas, (y - 500) / h0 + 8, k);
  }
  return [v, k];
}
const faixa = (n, k) => lerp(500 + h0 * (n - 3), GY + GH * n, k);     // linha n: pauta -> grade
/** Deslocamento que a poça causa em volta dela. */
function suga(t, q) {
  const s = seg(t, T.suga0, T.suga1); if (s <= 0) return q;
  const dx = q[0] - POCA.x, dy = q[1] - POCA.y, d = Math.hypot(dx, dy), k = io(clamp(s * 1.75 - d / 760 * .75)), a = k * 1.25 * Math.exp(-d / 900), e = 1 - k, c = Math.cos(a), n = Math.sin(a);
  return [POCA.x + (dx * c - dy * n) * e, POCA.y + (dx * n + dy * c) * e];
}
function dobra(t, x, y) { return suga(t, dobra0(t, x, y)); }
function dobra0(t, x, y) {
  const p = pocaEm(t); if (!p || t < T.entra) return [x, y];
  const im = t - T.dentro, dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) + 1e-6;
  const a = Math.min(1, p.q) * 46 * Math.exp(-((d / 165) ** 2)) * clamp(d / 40);
  const fr = im > 0 ? im * 900 : 0, on = im > 0 ? 30 * Math.exp(-(((d - fr) / 150) ** 2)) * Math.exp(-im * 1.2) : 0;
  const viva = im > 0 ? smooth(clamp((fr - d) / 400)) * smooth(clamp(im / 1.1)) : 0;
  return [x + dx / d * (a + on) + viva * 15 * Math.sin(y * .012 + t * 1.9), y + dy / d * (a + on) + viva * 24 * Math.sin(x * .0105 - t * 2.2 + y * .004)];
}
// a poça / o ponto: x, y, q (0 ponto, 1 poça)
const f1 = texto('Na primeira curva', 't', 110), f2 = texto('do caminho tem', 't', 110), f3 = texto('uma poça', 't', 110);
const FX = 178, FY = [500, 630, 760], PF = { x: FX + f3.w + 20, y: 760 - 13 }, REP = { x: 398, y: 990 };
const OLHO = { x: CX, y: BASE - 128 };
function pulo(t, a, b, p, q, alt) { const k = seg(t, a, b), e = k; return { x: lerp(p.x, q.x, smooth(k)), y: lerp(p.y, q.y, e) - alt * 4 * e * (1 - e) }; }
function profTap(t) { let d = 0; for (const [a, m] of [[T.toque1, 30], [T.toque2, 62]]) { const u = t - a; if (u > 0) d += u < .13 ? m * out(u / .13) : m * Math.exp(-(u - .13) * 9) * Math.cos((u - .13) * 26); } return d; }
export function pocaEm(t) {
  if (t < T.iris0) return null;
  if (t < T.bar0 + .25) { const e = spring(t - T.iris0 - .75, 1.4, 3.6); return { x: POCA.x, y: POCA.y, q: clamp(e, 0, 1.3) }; }
  if (t < T.mapa0 + .1) { const a = T.bar0 + .2, k = seg(t, a, a + .85), e = io(k), s0 = T.bar1 - .3 + .22, b = noP(linha(t), .125); if (t < s0) return { x: lerp(POCA.x, b.x, e), y: lerp(POCA.y, b.y, e) + 50 * Math.sin(Math.PI * e), q: 1 - io(clamp(k * 1.35)) }; return { x: PF.x - (1 - out5(seg(t, s0, s0 + .95))) * (PF.x - b.x), y: PF.y, q: 0 }; }
  // cai do texto, para fora do mapa
  const c0 = T.mapa0 + .1; if (t < c0 + 1.15) { const u = t - c0; const g = 1900, dy = REP.y - PF.y, tq = Math.sqrt(2 * dy / g); let y; if (u < tq) y = PF.y + .5 * g * u * u; else { const v = g * tq * .42, w = u - tq, d2 = 2 * v / g; y = w < d2 ? REP.y - v * w + .5 * g * w * w : (() => { const w2 = w - d2, v2 = v * .35; return w2 < 2 * v2 / g ? REP.y - v2 * w2 + .5 * g * w2 * w2 : REP.y; })(); } return { x: lerp(PF.x, REP.x, out(seg(u, 0, 1.05))), y, q: 0 }; }
  const topo = GY1 + 22;
  for (const [a, m] of [[T.toque1, 30], [T.toque2, 62]]) { if (t > a - .34 && t < a + .5) { const u = t - a; let y; if (u < 0) { const k = (u + .34) / .34; y = k < .35 ? REP.y + 10 * Math.sin(k / .35 * Math.PI / 2) : lerp(REP.y + 10, topo, out((k - .35) / .65)); } else if (u < .13) y = topo - profTap(t) * 1; else { const w = u - .13, y1 = topo - m; y = Math.min(REP.y, y1 + 1500 * w * w); } return { x: REP.x, y, q: 0 }; } }
  if (t < T.entra - .3) return { ...REP, q: 0 };
  if (t < T.dentro + .02) { const k = seg(t, T.entra - .3, T.dentro); return { x: REP.x, y: k < .18 ? REP.y + 14 * Math.sin(k / .18 * Math.PI / 2) : lerp(REP.y + 14, POCA.y, io((k - .18) / .82)), q: smooth(seg(t, T.dentro - .22, T.dentro + .02)) * .25 }; }
  const inc = .16 * Math.sin(Math.PI * smooth(seg(t, T.suga0 + .25, T.suga1 + .25)));
  const a0 = T.suga1 - .2, k = io(seg(t, a0, T.arco1 + .1)); return { x: lerp(POCA.x, OLHO.x, k), y: lerp(POCA.y, OLHO.y, k) - 60 * Math.sin(Math.PI * k), q: (.25 + .75 * spring((t - T.dentro - .02), 1.5, 4.5) + inc) * (1 - io(seg(t, a0 - .05, T.arco1 - .35))) };
}
function desenhaPoca(ctx, t) {
  const p = pocaEm(t); if (!p) return; const q = clamp(p.q, 0, 1.4), r0 = lerp(14, 22, smooth(seg(t, T.arco0, T.arco1)));
  if (p.nas && q < .02) return;
  const rx = lerp(p.nas ? 0 : r0, POCA.rx, q), ry = lerp(p.nas ? 0 : r0, POCA.ry, q);
  const org = (fx, fy, m) => { ctx.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, w = 1 + m * q * (.07 * Math.sin(a * 2 + 1 + t * .9) + .05 * Math.sin(a * 3 - t * 1.3)); ctx.lineTo(p.x + Math.cos(a) * fx * w, p.y + Math.sin(a) * fy * w); } ctx.closePath(); };
  const [xa, ya] = [pocaEm(t - .01), 0]; const v = xa ? Math.hypot(p.x - xa.x, p.y - xa.y) / .01 : 0, est = q < .3 ? clamp(v / 2600) * .4 : 0;
  ctx.save(); if (est > .01) { const a = Math.atan2(p.y - xa.y, p.x - xa.x); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.scale(1 + est, 1 / (1 + est)); ctx.rotate(-a); ctx.translate(-p.x, -p.y); }
  ctx.fillStyle = C.teal; org(rx, ry, 1); ctx.fill();
  if (q > .35) { ctx.strokeStyle = al(C.cream, .55 * clamp((q - .35) / .4)); ctx.lineCap = 'round'; for (let i = 0; i < 2; i++) { const f = ((t * .42 + i * .5) % 1); ctx.lineWidth = 4 * (1 - f) + .6; ctx.strokeStyle = al(C.cream, .75 * (1 - f) * smooth(clamp(f * 5)) * clamp((q - .35) / .4)); org(rx * f * .86, ry * f * .86, 1); ctx.stroke(); } }
  ctx.restore();
}
function mundoClaro(ctx, t) {
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H);
  const kM = io(seg(t, T.mapa0 + .1, T.mapa1 - .2)), some = 0;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (t < T.bar1) { // curvas de nível, que se deitam até virar pauta
    const [v, k] = terreno(t), cs = contours().size([CW, CHH]).thresholds(NIV)(v), nas = out(clamp((t - T.iris0) / 1.4));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); ctx.strokeStyle = al(C.teal, lerp(.42, .3, k) * nas); ctx.lineWidth = lerp(3, 3, k);
    if (k < 1) cs.forEach((c, n) => { ctx.fillStyle = camada(n, nas * (1 - k)); relevo(ctx, c); });
    for (const c of cs) for (const pol of c.coordinates) for (const anel of pol) { ctx.beginPath(); let on = false; for (const [a, b] of anel) { const x = (a - .5 - CO) * CE, y = (b - .5 - CO) * CE; const borda = a <= .51 || b <= .51 || a >= CW - .51 || b >= CHH - .51; if (borda) { on = false; continue; } on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true; } ctx.stroke(); }
    ctx.restore();
  } else grade(ctx, t, kM, some);
  // a frase
  frase(ctx, t);
  // o traço
  const baixo = t < T.mapa0 || t > T.dentro && t < T.suga1 - .2; if (baixo) desenhaPoca(ctx, t);
  const p = linha(t); risca(ctx, p); ctx.strokeStyle = C.terra; ctx.lineWidth = LW; ctx.stroke();
  if (!baixo) desenhaPoca(ctx, t);
  if (t > T.leg3) { escreve(ctx, m1, 92, 1110, C.ink, t, T.leg3, .02, T.entra + .1); escreve(ctx, m2, 92, 1224, C.ink, t, T.leg3 + .22, .02, T.entra + .15); escreve(ctx, g1, 92, 1140, C.terraD, t, T.leg4, .022, T.suga0 + .1); }
}
function grade(ctx, t, k, some) {
  if (t > T.suga1) return; const cresce = io(seg(t, T.mapa0 + .35, T.mapa1 + .1)), a = 1, fino = lerp(1, .35, smooth(seg(t, T.suga0 + .2, T.suga1)));
  // a borda do mapa é a membrana: cede, volta e enfim deixa passar
  const p = pocaEm(t), en = t > T.entra - .3 && t < T.dentro + .8; let prof = profTap(t), larg = 74; if (t > T.toque1 - .3 && t < T.entra - .2) prof = Math.max(prof, GY1 + 19 - p.y);
  if (en) { const fur = T.entra + .23, pen = Math.max(0, GY1 + 22 - p.y); if (t < fur) { prof = pen; larg = lerp(74, 46, clamp(pen / 120)); } else { const u = t - fur; prof = 118 * Math.exp(-u * 7) * Math.cos(u * 27); larg = 60; } }
  const borda = [], add = (x, y) => { if (y === GY1) y -= prof * Math.exp(-(((x - REP.x) / larg) ** 2)); borda.push(dobra(t, x, y)); };
  for (let i = 0; i <= 120; i++) add(lerp(REP.x, GX1, i / 120), GY1); for (let i = 1; i <= 50; i++) add(GX1, lerp(GY1, GY, i / 50)); for (let i = 1; i <= 80; i++) add(lerp(GX1, GX, i / 80), GY); for (let i = 1; i <= 50; i++) add(GX, lerp(GY, GY1, i / 50)); for (let i = 1; i <= 70; i++) add(lerp(GX, REP.x, i / 70), GY1);
  ctx.save();
  if (t > T.toque1 - .1) { ctx.beginPath(); for (const q of borda) ctx.lineTo(...q); ctx.closePath(); ctx.clip(); }
  if (t > T.dentro) { // com a poça dentro, o relevo volta para o mapa
    const im = t - T.dentro, [v] = terreno(t, 0); ctx.save(); ctx.beginPath(); anel(ctx, t, 1000 * io(clamp(im / 1.7)) + 1); ctx.clip(); contours().size([CW, CHH]).thresholds(NIV)(v).forEach((c, n) => { ctx.fillStyle = camada(n, 1); relevo(ctx, c, t); }); ctx.restore();
  }
  for (let n = -2; n <= 9; n++) {
    const dentro = n >= 0 && n <= 6; if (k >= 1 && (!dentro || n === 0 || n === 6)) continue;
    const y = faixa(n, k), x0 = lerp(-10, GX, k), x1 = lerp(W + 10, GX1, k), op = dentro ? lerp(.3, .42, k) : .3 * (1 - clamp(k * 2.2)); if (op <= 0) continue;
    const m = (x0 + x1) / 2, r = (x1 - x0) / 2 * (1 - io(some)); ctx.beginPath(); for (let i = 0; i <= 80; i++) ctx.lineTo(...dobra(t, m - r + 2 * r * i / 80, y)); ctx.strokeStyle = al(C.teal, op); ctx.lineWidth = 3.2 * fino; ctx.stroke();
  }
  for (let i = 1; i < 8; i++) { const e = out(clamp(cresce * 1.7 - Math.abs(i - 2.7) * .12)); if (e <= 0) continue; const x = GX + GC * i, r = (GY1 - GY) * e * (1 - io(some)), y0 = GY + (GY1 - GY - r) * (some > 0 ? .5 : 0); ctx.beginPath(); for (let j = 0; j <= 60; j++) ctx.lineTo(...dobra(t, x, y0 + r * j / 60)); ctx.strokeStyle = al(C.teal, .42); ctx.lineWidth = 3.2 * fino; ctx.stroke(); }
  ctx.restore();
  const b = io(seg(t, T.mapa0 + .75, T.mapa1 + .3)); if (b > .02) { ctx.strokeStyle = al(C.teal, a); ctx.lineWidth = 7 * fino; const q = 0; for (const [u, w] of [[q * .5, b / 2], [1 - b / 2, 1 - q * .5]]) if (risca(ctx, borda, u, w)) ctx.stroke(); }
}
// ---------- a frase nasce do caminho e se arruma ao lado da barra ----------
const inteira = texto('Na primeira curva do caminho tem uma poça', 't', 110);
const ESC = 63 / 110, apoio = (() => { // onde a curva fecha, vale o comprimento no topo das letras
  const d = [0], q = (i, h) => { const o = noP(pCam, i / 800); return [o.x + Math.sin(o.a) * h, o.y - Math.cos(o.a) * h]; }; for (let i = 1; i <= 800; i++) d.push(d[i - 1] + Math.min(...[34, 92].map(h => { const a = q(i - 1, h), b = q(i, h); return Math.hypot(b[0] - a[0], b[1] - a[1]); }))); return d; })();
const sDe = u => { let i = 0; while (i < 799 && apoio[i + 1] < u) i++; return (i + (u - apoio[i]) / (apoio[i + 1] - apoio[i])) / 800; };
const nL = inteira.g.length, folga = 1.2, totF = inteira.w * ESC + folga * nL, iniF = (apoio[800] - totF) / 2, sL = inteira.g.map((g, i) => sDe(iniF + (g.x + g.adv / 2) * ESC + folga * i + (i > 1) * 7 + (i > 28) * 7 + (i > 29) * 5 + (i > 30) * 14 + (i > 31) * -2));
function frase(ctx, t) {
  if (t < T.frase0 || t > T.mapa0 + 1.3) return;
  if (t < T.bar0 + .45) { // as letras nascem do caminho e depois voltam para dentro dele
    const p = linha(t);
    inteira.g.forEach((g, i) => {
      const t0 = T.frase0 + i * T.passo; if (g.ch === ' ' || t < t0) return;
      const e = spring((t - t0) / .55, 1.1, 5.2), v = io(seg(t, T.bar0 - .3 + i * .008, T.bar0 + .06 + i * .008)), k = e * (1 - v), q = noP(p, sL[i]), sob = lerp(-26, 34, Math.min(k, 1.12)), z = ESC * clamp(k * 1.15), nx = Math.sin(q.a), ny = -Math.cos(q.a);
      letra(ctx, g, q.x + nx * sob - Math.cos(q.a) * g.adv / 2 * z, q.y + ny * sob - Math.sin(q.a) * g.adv / 2 * z, q.a, z, z, C.ink);
    });
    return;
  }
  // as linhas saem de trás da barra
  ctx.save(); ctx.beginPath(); ctx.rect(122, 0, W, H); ctx.clip();
  [[f1, 0], [f2, 1], [f3, 2]].forEach(([f, l]) => f.g.forEach((g, i) => {
    const u = (f.g.length - 1 - i) / 16, t0 = T.bar1 - .3 + l * .11 + u * .16, e = out5(seg(t, t0, t0 + .95)); if (e <= 0) return;
    const ax = FX + g.x, x = ax - (1 - e) * (f.w + 90);
    let y = FY[l], sy = 1, cor = C.ink; const c = io(seg(t, T.mapa0 + g.x * .00038 + l * .05, T.mapa0 + .5 + g.x * .00038 + l * .05)); if (t > T.mapa0) { y = faixa(3 + l, io(seg(t, T.mapa0 + .1, T.mapa1 - .2))); sy = 1 - c; cor = mix(C.ink, C.teal, c, 1 - .5 * c); }
    letra(ctx, g, x, y, 0, 1, sy, cor);
  }));
  ctx.restore();
}

// ---------- composição ----------
function placa(ctx, t) { // o fecho: o mesmo arco, o ponto e o nome
  ctx.fillStyle = C.cream; ctx.fillRect(0, 0, W, H);
  linhaT(ctx, t1, QX, QY1, C.ink); linhaT(ctx, t2, QX, QY2, C.ink); linhaT(ctx, s1, 92, 1070, C.ink); linhaT(ctx, s2, 92, 1150, C.terraD); linhaT(ctx, nome, 94, 1266, C.cinza);
  risca(ctx, pArco); ctx.strokeStyle = C.terra; ctx.lineWidth = LW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); desenhaPoca(ctx, t);
}
function pulsos(ctx, t) {
  const cenas = [[T.p1, x => { const u = 4.5 + t - T.p1; claro(x, u); }], [T.p2, x => { const u = 9.2 + t - T.p2; escuro(x, u); risca(x, pArco); x.strokeStyle = C.terraL; x.lineWidth = LW; x.lineCap = 'round'; x.stroke(); }], [T.p3, x => placa(x, t)]];
  const raio = t0 => 1130 * Math.pow(seg(t, t0, t0 + 1.35), 1.15) * (1.12 - .12 * seg(t, t0, t0 + 1.35));
  cenas.forEach(([t0, cena], i) => { if (t < t0) return; const r = raio(t0), prox = cenas[i + 1]; if (prox && t > prox[0] + 1.35) return; const cheio = t >= t0 + 1.35;
    ctx.save(); if (!cheio) { anel(ctx, t + i, r, .8, OLHO); ctx.clip(); } cena(ctx); ctx.restore();
    if (!cheio) { anel(ctx, t + i, r, .8, OLHO); ctx.strokeStyle = i === 1 ? C.tealL : C.teal; ctx.lineWidth = 12; ctx.stroke(); } });
}
function iris(t) { const k = seg(t, T.iris0, T.iris1); return 1180 * (k < 1 ? Math.pow(k, .85) * (1.0 + .25 * Math.sin(Math.PI * k)) : 1); }
function anel(ctx, t, r, m = 1, c = POCA) { ctx.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, w = 1 + m * .035 * (Math.sin(a * 3 + t * 5) + .7 * Math.sin(a * 5 - t * 6)); ctx.lineTo(c.x + Math.cos(a) * r * w, c.y + Math.sin(a) * r * w); } ctx.closePath(); }
export function draw(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
  if (t < T.mem1) claro(ctx, t);
  if (t > T.mem0 && t < T.iris1) {
    ctx.save(); const m = t < T.mem1; if (m) { ctx.beginPath(); ctx.moveTo(-20, H + 20); for (let x = -20; x <= W + 20; x += 12) ctx.lineTo(x, yMem(x, t)); ctx.lineTo(W + 20, H + 20); ctx.closePath(); ctx.clip(); }
    escuro(ctx, t); risca(ctx, linha(t)); ctx.strokeStyle = C.terraL; ctx.lineWidth = LW; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    if (m) { ctx.beginPath(); for (let x = -20; x <= W + 20; x += 12) ctx.lineTo(x, yMem(x, t)); ctx.strokeStyle = C.teal; ctx.lineWidth = 12; ctx.stroke(); }
    // a gota que muda o lugar de onde se olha
    if (t > T.gota0 && t < T.iris0) { const k = inn(seg(t, T.gota0, T.iris0)) , Z = lerp(1560, 0, .25 * seg(t, T.gota0, T.iris0) + .75 * k), s = D / (D - Z); ctx.fillStyle = C.tealL; ctx.beginPath(); ctx.arc(lerp(POCA.x, POCA.x, 1) + (POCA.x - CX) * (s - 1) * .55, POCA.y + (POCA.y - CYT) * (s - 1) * .55, 15 * s, 0, TAU); ctx.fill(); }
  }
  if (t >= T.iris0) {
    const r = iris(t); if (t < T.iris1) { for (const [d, w] of [[150, 4], [92, 7], [42, 11]]) { const rr = r + d * out(clamp(r / 260)); anel(ctx, t, rr); ctx.strokeStyle = C.tealL; ctx.lineWidth = w; ctx.stroke(); } ctx.save(); anel(ctx, t, r); ctx.clip(); }
    if (t < T.p1 + 1.35) mundoClaro(ctx, t); if (t > T.p1) pulsos(ctx, t); if (t < T.iris1) { ctx.restore(); anel(ctx, t, r); ctx.strokeStyle = C.teal; ctx.lineWidth = 12; ctx.stroke(); }
  }
}
export const EVENTOS = { T, IMP, trilha, choques, gotas };
