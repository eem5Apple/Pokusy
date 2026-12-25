// Tři hotová kolejiště
import { Pen, conns, RAD } from './track.js';
const PI = Math.PI, H = PI / 2, R2 = RAD[2], R3 = RAD[3];
const face = (x, z, a, h = 0) => ({ x, z, a: a + PI, h }); // konec, na který se má dopojit kolej jedoucí směrem a
export function maly() {
  const p = new Pen(), X = 47.81, zb = -45.3, xs = X + R2;
  p.at(-X, zb, 0).go('s239').put('w', 1); const leg = p.end(2); p.go('s239*2').go('c2R*3').put('bw', 1); const out = p.end(1), inn = p.end(2);
  p.from(leg).go('c9L s239 s62 end'); p.from(inn).go('c2R*2 s239*4 c2R*2').put('bw', -1, { ci: 2 }); const o2 = p.end(1); p.go('c2R*3', 0, 'tunnel').close(face(-X, zb, 0));
  p.from(out).go('c2R*2 s239*4 c2R*2').close(o2);
  return { name: 'Malý okruh', board: 'S', pieces: p.l, relief: .8, scenery: [
    { t: 'cesta', pts: [[-50, 14], [-22, 16.2], [10, 16.8], [48, 14.5]] },
    { t: 'nadrazi', x: 0, z: 26.6, a: 0 }, { t: 'nastupiste', x: 0, z: 34.9, a: 0, l: 84 }, { t: 'sklad', x: 9, z: -30.2, a: 0 }, { t: 'domek', x: -40, z: 6, a: .3, v: 0 }, { t: 'domek', x: -20, z: 1, a: -.1, v: 1 }, { t: 'domek', x: 22, z: 1, a: .15, v: 2 }, { t: 'domek', x: 44, z: 6, a: -.35, v: 3 }, { t: 'kostel', x: 48, z: -17, a: 0 },
    { t: 'kopec', x: -80, z: -36, r: 34, h: 10 }, { t: 'lampa', x: -26, z: 32.2, a: 0 }, { t: 'lampa', x: 26, z: 32.2, a: 0 }, { t: 'lampa', x: 0, z: 9, a: 0 }, { t: 'auto', x: -8, z: 16, a: 0, v: 0 }, { t: 'auto', x: 14, z: 17, a: PI, v: 2 }, { t: 'lide', x: -12, z: 35, a: 0 }, { t: 'lide', x: 14, z: 34.6, a: 1 }, { t: 'lide', x: -4, z: 14, a: 0 }, { t: 'les', x: -52, z: -18, r: 15 }, { t: 'rybnik', x: -8, z: -16, r: 11 }
  ], trains: [{ loco: 'brejlovec', v: 0, cars: [['osobni', 0], ['osobni', 0]], at: [-10, 39.1, PI] }, { loco: 'orchestrion', v: 0, cars: [['privesny', 0]], at: [0, 45.3, PI] }] };
}
export function stanice() {
  const p = new Pen(), X = 95.63, z1 = 56.6, xs = X + R2, z0 = z1 - R2, zb = -67, bx = xs - R3, A = [];
  // zadní trať s vlečkou do skladiště
  p.at(-bx, zb, 0).go('s239*2').put('w', 1); const v1 = p.end(2); p.go('s239*3').close(face(bx, zb, 0)); p.go('c3R*3'); p.close(face(xs, z0 - 30, H)); p.go('s239 s62', 0, 'bridge').close(face(xs, z0, H));
  p.from(v1).go('c9L s62').put('w', 1); const v2 = p.end(2); p.go('s239*2 s119 end'); p.from(v2).go('c9L s239 s119 end');
  p.at(xs, z0, H).put('bw', 1); const o = p.end(1), i = p.end(2);
  p.from(i).go('c2R*2').put('w', 1); const t3 = p.end(2); p.go('s239*6').put('w', -1, { ci: 1 }); const b3 = p.end(2); p.go('c2R*2').put('bw', -1, { ci: 2 }); const o2 = p.end(1); p.c = conns(p.l.at(-1))[0];
  p.go('s119').close(face(-xs, zb + R3, -H)); p.go('c3R*3', 0, 'tunnel').close(face(-bx, zb, 0));
  p.from(o).go('c2R*2').put('w', -1); const t4 = p.end(2); p.go('s239*6').put('w', 1, { ci: 1 }); const b4 = p.end(2); p.go('c2R*2').close(o2);
  p.from(b3).go('s119 c9R'); const e3 = p.c; p.from(t3).go('s119 c9L s239*2').close(e3);
  p.from(b4).go('c9L'); const e4 = p.c; p.from(t4).go('c9R s239*2').close(e4);
  return { name: 'Stanice s osmi výhybkami', board: 'M', pieces: p.l, relief: 1, scenery: [
    { t: 'cesta', pts: [[-116, 27], [-86, 21.5], [-50, 20.5], [-14, 23], [14, 22.6], [36, 14.4], [66, 14.2], [104, 24]] },
    { t: 'nadrazi', x: 0, z: 33.4, a: 0 }, { t: 'nastupiste', x: 0, z: 42.6, a: 0, l: 76 }, { t: 'nastupiste', x: 0, z: 51.95, a: 0, l: 96, s: 1 }, { t: 'sklad', x: 22, z: -44, a: 0 }, { t: 'sklad', x: 47, z: -44, a: 0 }, { t: 'uhli', x: -14, z: -46, a: 0 },
    { t: 'kopec', x: -124, z: -54, r: 48, h: 17 }, { t: 'kopec', x: 128, z: -66, r: 30, h: 7 }, { t: 'rybnik', x: 104, z: 4, r: 17 }, { t: 'potok', x: 137.8, z: 4 }, { t: 'kostel', x: -52, z: -14, a: 0 }, { t: 'bytovka', x: 62, z: 24, a: 0, v: 0 }, { t: 'bytovka', x: 88, z: 27, a: .1, v: 1 },
    { t: 'domek', x: -36, z: 12, a: 0, v: 0 }, { t: 'domek', x: -56, z: 11, a: .08, v: 1 }, { t: 'domek', x: -77, z: 9, a: .15, v: 2 }, { t: 'domek', x: -98, z: 14, a: .3, v: 3 }, { t: 'domek', x: 32, z: 4, a: PI, v: 4 }, { t: 'domek', x: 54, z: 3, a: PI, v: 0 }, { t: 'stavedlo', x: -62, z: 40, a: 0 },
    { t: 'les', x: -104, z: -34, r: 24 }, { t: 'les', x: 78, z: -40, r: 17 }, { t: 'les', x: -28, z: -34, r: 12 }, { t: 'pole', x: -76, z: -28, r: 17 }, { t: 'lampa', x: -30, z: 39.9, a: 0 }, { t: 'lampa', x: 30, z: 39.9, a: 0 }, { t: 'lampa', x: -24, z: 51.9, a: 0 }, { t: 'lampa', x: 24, z: 51.9, a: 0 }, { t: 'lampa', x: -44, z: 22, a: 0 }, { t: 'lampa', x: 40, z: 15, a: 0 },
    { t: 'auto', x: -14, z: 23, a: 0, v: 0 }, { t: 'auto', x: 12, z: 23, a: PI, v: 1 }, { t: 'auto', x: 48, z: 13, a: 0, v: 3 }, { t: 'auto', x: -60, z: 19.4, a: 0, v: 4 }, { t: 'lide', x: -16, z: 42.6, a: 0 }, { t: 'lide', x: 9, z: 42.4, a: 1 }, { t: 'lide', x: 20, z: 52, a: 0 }, { t: 'lide', x: -30, z: 52, a: 2 }, { t: 'lide', x: 5, z: 22, a: 2 }
  ], trains: [{ loco: 'brejlovec', v: 0, cars: [['osobni', 0], ['osobni', 0], ['osobni', 0]], at: [-50, 56.6, PI] }, { loco: 'vectron', v: 0, cars: [['kontejner', 0], ['cisterna', 0], ['automobily', 0], ['uhelny', 0]], at: [-55, 62.8, PI] }, { loco: 'regiofox', v: 0, cars: [], at: [-35, 47.3, PI] }, { loco: 'bardotka', v: 0, cars: [['klady', 0], ['kryty', 0]], at: [-25, 69, PI] }] };
}
export function patro() {
  const p = new Pen(), xl = -139.6, xr = 139.6, zf = 66, zi = 59.812, zu = 17, zk = -67.5, xc = 88, U = 8.6, R1 = 36, ib = zu - 2 * R1;
  // dolní stanice
  p.at(xc, zf - R2, H).go('c2R*3').put('w', 1); const a2 = p.end(2); p.go('s239*4').close(face(xl + R2, zf, PI)); p.go('c2R*2'); const oo = p.c;
  p.from(a2).go('c9L s239*3').close(face(xl + R2, zi, PI)); p.go('c2R*2').put('bw', -1, { ci: 2 }); const o1 = p.end(1); p.c = conns(p.l.at(-1))[0]; const st = { ...p.c }; p.from(oo).close(o1);
  // stoupání vlevo a vzadu, pravý oblouk nahoře
  p.from(st).go('s239 s119', 1.1).close({ ...face(xl, zk + R2, -H), h: 1.32 }); p.go('c2R*3', 2.3, 'tunnel').go('s239*8', 4.88).close({ ...face(xr - R2, zk, 0), h: U }); p.go('c2R*6');
  // horní úroveň: most, zastávka, kusá kolej
  p.go('s239', 0, 'bridge').put('w', -1); const sp = p.end(2); p.go('s239 s239').go('s239*2', 0, 'bridge').close({ ...face(-125 + R1, zu, PI), h: U }); p.go('c1R*6', -3.83).go('s239*5', -4.05).close({ ...face(xc - R1, ib, 0), h: 0 }); p.go('c1R*3').close(face(xc, zf - R2, H));
  p.from(sp).go('c9R s239 end');
  return { name: 'Dvě patra', board: 'M', pieces: p.l, relief: 1, scenery: [
    { t: 'cesta', pts: [[-24, 38], [-8, 42], [20, 42.8], [52, 42], [80, 47]] }, { t: 'nadrazi', x: -46, z: 45.8, a: 0 }, { t: 'nastupiste', x: -46, z: 55.3, a: 0, l: 84 }, { t: 'kopec', x: -128, z: -62, r: 44, h: 16 }, { t: 'kostel', x: 112, z: 45, a: 0 }, { t: 'domek', x: 118, z: 62, a: 0, v: 1 }, { t: 'domek', x: 20, z: 32.5, a: 0, v: 0 }, { t: 'domek', x: 6, z: 50.4, a: 0, v: 2 }, { t: 'domek', x: 46, z: 32.5, a: 0, v: 3 },
    { t: 'domek', x: 126, z: 34, a: .4, v: 4 }, { t: 'zastavka', x: 18, z: 10.6, a: PI }, { t: 'bytovka', x: -22, z: -16, a: 0, v: 0 }, { t: 'bytovka', x: 10, z: -18, a: 0, v: 1 }, { t: 'rybnik', x: 52, z: -14, r: 13 }, { t: 'les', x: -72, z: -14, r: 17 }, { t: 'les', x: 125, z: -4, r: 9 }, { t: 'pole', x: -76, z: 35, r: 11 },
    { t: 'lampa', x: -72, z: 52.9, a: 0 }, { t: 'lampa', x: -22, z: 52.9, a: 0 }, { t: 'lampa', x: 30, z: 46.4, a: PI }, { t: 'lampa', x: -6, z: -8, a: 0 }, { t: 'auto', x: 14, z: 41.6, a: 0, v: 0 }, { t: 'auto', x: -4, z: -9, a: 0, v: 2 }, { t: 'auto', x: 104, z: 56, a: 0, v: 3 }, { t: 'lide', x: -50, z: 55.2, a: 0 }, { t: 'lide', x: -30, z: 55.4, a: 1 }, { t: 'lide', x: 24, z: 44, a: 1 }
  ], trains: [{ loco: 'eso', v: 0, cars: [['osobni', 0], ['osobni', 0]], at: [-88, 59.8, PI] }, { loco: 'zatopek', v: 0, cars: [['osobni', 0], ['osobni', 0]], at: [-88, 66, PI] }] };
}
export const BUILTIN = [['maly', maly], ['stanice', stanice], ['patro', patro]];
