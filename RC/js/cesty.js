// Půdorys světa: silnice, plochy, potok, most, trial. Jen výpočty, nic se tu nekreslí.
const roadZ = x => 6 * Math.sin(x / 38), roadA = x => -Math.atan(6 / 38 * Math.cos(x / 38));
// okruh a spojka leží v lehce zvlněných souřadnicích, aby nebyly rovné jako podle pravítka
const WA = 3.2, wX = (x, z) => x + WA * Math.sin(z / 19), wZ = (x, z) => z + WA * Math.sin(x / 23 + 1);
const unw = (u, v) => { let x = u, z = v; for (let i = 0; i < 9; i++) { const a = u - WA * Math.sin(z / 19), b = v - WA * Math.sin(x / 23 + 1); x = a; z = b; } return [x, z]; };
const RG = { cx: 1, cz: 2, hx: 67, hz: 53, r: 17 }, DX = 2;
const ringD = (u, v) => { const a = Math.abs(u - RG.cx) - RG.hx + RG.r, b = Math.abs(v - RG.cz) - RG.hz + RG.r; return Math.abs(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - RG.r); };
const spojD = (u, v) => Math.hypot(u - DX, Math.max(0, 3 - v, v - (RG.cz + RG.hz)));
const smin = (a, b, k = 6) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };
const roadD = (x, z) => { const u = wX(x, z), v = wZ(x, z); return smin(smin(Math.abs(z - roadZ(x)) * .99, ringD(u, v)), spojD(u, v)); };
const solveJ = u => { let x = u; for (let i = 0; i < 20; i++) x = u - WA * Math.sin(roadZ(x) / 19); return [x, roadZ(x)]; };
const JW = solveJ(RG.cx - RG.hx), JE = solveJ(RG.cx + RG.hx), JD = solveJ(DX), JS = unw(DX, RG.cz + RG.hz);

/* ---------- plochy ---------- */
const PIT = { x: -31, z: -21 }, SITE = { x: 30, z: 23 }, ZONE = { x: 21, z: 25, r: 6 }, PUMP = { x: 24, z: -19 }, DEPO = { x: 54, z: -24 }, TRI = { x: -44, z: 27, hx: 14, hz: 19 };
const rrect = (x, z, cx, cz, hx, hz, r) => { const a = Math.max(Math.abs(x - cx) - hx + r, 0), b = Math.max(Math.abs(z - cz) - hz + r, 0); return Math.hypot(a, b) - r; };
const YARDS = [[PIT.x, PIT.z, 17, 14, 7], [SITE.x, SITE.z, 18, 15, 6], [-25, -7, 5, 5, 2], [21, 7, 5, 5, 2], [PUMP.x, PUMP.z, 15, 8, 4], [13, -5, 4.5, 9, 2], [35, -4, 4.5, 9, 2], [DEPO.x, DEPO.z, 11, 13, 4], [49, -6, 5.5, 9, 2], [63, -33, 7, 5, 2], [TRI.x, 3, 5, 7, 2]];
const yardD = (x, z) => { let d = 99; for (const q of YARDS) d = Math.min(d, rrect(x, z, ...q)); return d; };
const triIn = (x, z) => Math.min(TRI.hx - Math.abs(x - TRI.x), TRI.hz - Math.abs(z - TRI.z)); // > 0 uvnitř trialu
// domy: [x, z, natočení (průčelí ke +z), typ]
const DOMY = [[-43, -64.5, .1, 0], [-14, -67, .08, 1], [15, -69, 0, 2], [45, -67, -.1, 0], [-2, -39, PI + .05, 2], [10, 67.5, PI, 1], [31, 68.5, PI - .06, 0], [53, 71, PI - .1, 2], [86, -17, -PI / 2, 1], [85.5, 26, -PI / 2, 0], [-82, -17, PI / 2, 2], [-84, 17, PI / 2, 1]];

/* ---------- potok a most ---------- */
const POND = { x: -16, z: 26, r: 6.6 }, VODA = -1.15;
const POT = (() => { const c = new THREE.CatmullRomCurve3([[-16, 26], [-15, 38], [-17, 47], [-17, 54.2], [-17.5, 62], [-24, 82], [-14, 112], [22, 145], [70, 175], [150, 190]].map(p => V(p[0], 0, p[1]))), a = []; for (let i = 0; i <= 60; i++) { const p = c.getPoint(i / 60); a.push([p.x, p.z]); } return a; })();
const potokD = (x, z) => { if (z < 10 || x < -75 || x > 200) return 99; let m = 1e9; for (let i = 0; i < 60; i++) { const [ax, az] = POT[i], [bx, bz] = POT[i + 1], dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2; if (q < m) m = q; } return Math.min(Math.sqrt(m), Math.max(0, Math.hypot(x - POND.x, z - POND.z) - POND.r + 1.6)); };
const MOST = { x: -17, z: 54.2, a: .134, L: 4.9, W: 4.25 }, mC = Math.cos(MOST.a), mS = Math.sin(MOST.a);
const naM = (x, z) => { const dx = x - MOST.x, dz = z - MOST.z; return [dx * mC - dz * mS, dx * mS + dz * mC]; };
const hrb = (x, z) => { const [s, t] = naM(x, z); return Math.abs(s) > 20 || Math.abs(t) > 11 ? 0 : .75 * .5 * (1 + Math.cos(PI * s / 20)) * sst(11, 4.6, Math.abs(t)); };

/* ---------- trial: kopce, příkop, křížový úsek ---------- */
const KOPCE = [[-51, 36, 3.3, 5.4, 5.8], [-37.5, 37, 2.1, 3.4, 6.5], [-37, 21, -1.15, 3.6, 3.2], [-37, 28.5, 1.2, 4.4, 2.4], [-52, 17, .62, 1.5, 1.6], [-48.6, 20, .62, 1.5, 1.6], [-52, 23, .62, 1.5, 1.6], [-48.6, 26, .62, 1.5, 1.6], [-44, 28, 1.5, 2.8, 8]];
const triH = (x, z) => { const w = triIn(x, z); if (w <= 0) return 0; let h = 0; for (const [a, b, c, p, q] of KOPCE) { const u = (x - a) / p, v = (z - b) / q, d = u * u + v * v; if (d < 6) h += c * Math.exp(-d); } return h * sst(0, 3.5, w); };
const KLADY = [[-44, 13.2, .05, 6.4, .2], [-44, 15.4, -.07, 6.4, .24], [-44, 17.6, .04, 6.4, .2], [-42.6, 41.6, PI / 2 - .1, 4.6, .26]]; // x, z, natočení, délka, poloměr
const KAMENY = [[-46.4, 40.6, .62], [-45, 43, .55], [-41, 43.2, .5], [-39.6, 40.4, .45], [-35.4, 14.6, .55], [-38.4, 13.2, .5], [-36.8, 16.2, .45]];
const BRANKY = [[-44, 11, -PI / 2], [-50.3, 21.5, -PI / 2], [-51, 36, -PI / 2], [-43.5, 42, 0], [-37.5, 36.5, PI / 2], [-37, 15, PI / 2]];

/* ---------- výška terénu ---------- */
function terr(x, z) {
  const dr = roadD(x, z), dy = yardD(x, z), dp = potokD(x, z), e = Math.max(Math.abs(x) / 100, Math.abs(z) / 84); let f = sst(4.6, 15, dr) * sst(0, 8, dy) * sst(3, 14, dp); if (f > 0) for (const h of DOMY) { const q = Math.hypot(x - h[0], z - h[1]); if (q < 17) f *= sst(7.5, 16, q); }
  const kop = e > .95 ? sst(.95, 2.7, e) * (9 + 34 * fbm(x * .011 + 5, z * .011)) * sst(6, 70, dr) * sst(6, 60, dp) : 0;
  return (f > 0 ? f * (fbm(x * .05, z * .05) - .42) * 2.2 * (1 - sst(-1, 3, triIn(x, z)) * .7) : 0) + kop + hrb(x, z) + triH(x, z) - sst(3.6, 5.2, dr) * .1 * sst(-1, 1.5, dy) - (dp < 8 ? 1.78 * sst(5.4 + 1.2 * vn(x * .3, z * .3), 1.5, dp) : 0) + sst(400, 700, Math.hypot(x, z)) * 30;
}
// jízdní povrch: terén + mostovka + klády a kameny
function povrch(x, z) {
  let h = terr(x, z); const [s, t] = naM(x, z); if (Math.abs(s) < MOST.L + .6 && Math.abs(t) < MOST.W) return Math.max(h, hrb(x, z));
  if (triIn(x, z) > 0) { let e = 0; for (const [a, b, r, l, q] of KLADY) { const dx = x - a, dz = z - b, u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); if (Math.abs(u) < l / 2 && Math.abs(v) < q) e = Math.max(e, Math.sqrt(q * q - v * v) + q * .6); } for (const [a, b, r] of KAMENY) { const d = Math.hypot(x - a, z - b); if (d < r) e = Math.max(e, Math.sqrt(r * r - d * d) * .7); } h += e; } return h;
}
