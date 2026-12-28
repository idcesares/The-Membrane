// tira do filme os instantes que o som acompanha
import { writeFileSync } from 'node:fs'; import { T, EVENTOS, linha } from './filme.mjs'; import { noP } from './base.mjs';
const g = EVENTOS.gotas.flatMap(g => g.ciclos.filter(c => c.t1 < T.iris0).map(c => ({ t: +c.t1.toFixed(4), x: +(540 + (c.Xg * 1700 / (1700 + g.Y))).toFixed(0), k: +(1700 / (1700 + g.Y)).toFixed(3), arco: !!c.h }))).filter(e => e.x > -60 && e.x < 1140).sort((a, b) => a.t - b.t);
const p = linha(16), letras = [...Array(41).keys()].map(i => { const q = noP(p, .1 + .74 * i / 40); return { t: +(T.frase0 + i * T.passo).toFixed(3), x: q.x, y: q.y }; });
writeFileSync('eventos.json', JSON.stringify({ T, gotas: g, letras })); console.log(g.length, T);
