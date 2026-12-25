// Vozidla v měřítku 1:87 (1 jednotka = 1 cm). Vlastní modely podle skutečných strojů, bez log.
import { THREE, PI, V, C, R, rr, pick, clamp, lerp, sst, M, add, box, cyl, beam, pipe, bake, grid, poly, extr, canvas, tex, FT, opt } from './base.js';

const DK = M('#1f1e1d', .75, .2), STEEL = M('#a9a6a1', .3, .9), RUST = M('#5a4636', .9, .15), RAILC = M('#d6d0bf', .4, .3), LENS = M('#dcdcd2', .15, .1), RLENS = M('#6b1511', .25, 0), YEL = M('#e2b22c', .6);
export const litMats = [];           // okna, která v noci svítí
const lampW = new THREE.MeshBasicMaterial({ color: '#fff6da', toneMapped: false }), lampR = new THREE.MeshBasicMaterial({ color: '#ff2b1c', toneMapped: false });
const glowT = tex(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }));
export const glow = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); m.scale.setScalar(s); return m; };

/* Malíř bočnic a čel: souřadnice v cm, y od hlavy kolejnice */
function painter(x0, x1, y0, y1, ppc) {
  const W = Math.round((x1 - x0) * ppc), H = Math.round((y1 - y0) * ppc), c = canvas(W, H), g = c.getContext('2d'), lit = canvas(W, H, (q) => { q.fillStyle = '#000'; q.fillRect(0, 0, W, H); }), l = lit.getContext('2d'), ro = canvas(W, H, q => { q.fillStyle = '#7a7a7a'; q.fillRect(0, 0, W, H); }), r = ro.getContext('2d');
  const X = x => (x - x0) * ppc, Y = y => (y1 - y) * ppc;
  const path = (q, x, y, w, h, rad) => { q.beginPath(); q.roundRect(X(x), Y(y), w * ppc, h * ppc, Math.min(rad, w / 2, h / 2) * ppc); };
  const P = {
    g, X, Y, ppc, W, H,
    rect(x, y, w, h, col) { g.fillStyle = col; g.fillRect(X(x), Y(y), w * ppc, h * ppc); return P; },
    band(yt, yb, col) { return P.rect(x0, yt, x1 - x0, yt - yb, col); },
    shape(pts, col) { g.fillStyle = col; g.beginPath(); pts.forEach(p => g.lineTo(X(p[0]), Y(p[1]))); g.fill(); return P; },
    line(pts, col = 'rgba(0,0,0,.55)', w = .025) { g.strokeStyle = col; g.lineWidth = w * ppc; g.beginPath(); pts.forEach(p => g.lineTo(X(p[0]), Y(p[1]))); g.stroke(); return P; },
    box(x, y, w, h, rad = .04, col = 'rgba(0,0,0,.6)', lw = .025) { g.strokeStyle = col; g.lineWidth = lw * ppc; path(g, x, y, w, h, rad); g.stroke(); return P; },
    ribs(xa, xb, yt, yb, step = .115) { for (let y = yt - step / 2; y > yb; y -= step) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X(xa), Y(y), (xb - xa) * ppc, .032 * ppc); g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X(xa), Y(y) + .034 * ppc, (xb - xa) * ppc, .026 * ppc); } return P; },
    grille(x, y, w, h, col = '#2a2826', st = .085, vert) { path(g, x, y, w, h, .03); g.fillStyle = '#121110'; g.fill(); g.fillStyle = col; if (vert) for (let i = st / 2; i < w; i += st) g.fillRect(X(x + i), Y(y), st * .5 * ppc, h * ppc); else for (let i = st / 2; i < h; i += st) g.fillRect(X(x), Y(y - i), w * ppc, st * .55 * ppc); return P.box(x, y, w, h, .03, 'rgba(0,0,0,.5)', .02); },
    win(x, y, w, h, { rad = .06, frame = '#1a1a1a', fw = .05, lit: L = '#d8a558', inner, curtain } = {}) {
      path(g, x - fw, y + fw, w + 2 * fw, h + 2 * fw, rad + fw); g.fillStyle = frame; g.fill(); path(g, x, y, w, h, rad); g.fillStyle = '#1c2529'; g.fill(); g.save(); g.clip();
      if (inner) inner(); if (curtain) { g.fillStyle = curtain; g.fillRect(X(x), Y(y), w * .13 * ppc, h * ppc); g.fillRect(X(x + w * .87), Y(y), w * .13 * ppc, h * ppc); }
      g.fillStyle = 'rgba(176,202,214,.13)'; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + w), Y(y)); g.lineTo(X(x + w * .45), Y(y - h)); g.lineTo(X(x), Y(y - h)); g.fill(); g.restore();
      path(r, x, y, w, h, rad); r.fillStyle = '#0e0e0e'; r.fill(); if (L) { path(l, x, y, w, h, rad); l.fillStyle = L; l.fill(); } return P; },
    text(s, x, y, size, col, { al = 'center', wt = 700 } = {}) { g.fillStyle = col; g.font = `${wt} ${size * ppc}px ${FT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, X(x), Y(y)); return P; },
    plate(s, x, y, w, h, col = '#a3261f', tc = '#f3efe2') { path(g, x - w / 2, y + h / 2, w, h, .03); g.fillStyle = col; g.fill(); P.box(x - w / 2, y + h / 2, w, h, .03, 'rgba(255,255,255,.55)', .012); return P.text(s, x, y - .01, h * .8, tc); },
    rivets(xa, xb, y, st = .16) { for (let x = xa; x < xb; x += st) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(X(x), Y(y), 1.5, 1.5); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X(x), Y(y) + 1.5, 1.5, 1.5); } return P; },
    dirt(a = 1, from = .5) { const q = g.createLinearGradient(0, H * from, 0, H); q.addColorStop(0, 'rgba(78,62,44,0)'); q.addColorStop(1, `rgba(78,62,44,${.42 * a})`); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 110; i++) { g.globalAlpha = R() * .07 * a; g.fillStyle = pick(['#1c1610', '#6b5238', '#d6cdbd']); g.fillRect(R() * W, R() * H * .7, 1 + R() * 2, H * rr(.08, .35)); } g.globalAlpha = 1; return P; },
    mat(metal = .08) { const m = new THREE.MeshStandardMaterial({ map: tex(c), roughnessMap: tex(ro, { srgb: false }), roughness: 1, metalness: metal, emissiveMap: tex(lit), emissive: '#fff', emissiveIntensity: 0, side: THREE.DoubleSide, envMapIntensity: 1.15 }); litMats.push(m); return m; }
  };
  return P;
}
/* Skříň: řádky [y, polovina šířky, polovina délky u boku, vyklenutí čela]; g = index okapu */
function shell(b, rows, gi, mats, { n = 2.6, one = false } = {}) {
  const S = (a, i0, i1) => { const o = []; for (let i = i0; i < i1; i++) for (let k = 0; k < 3; k++) o.push(a[i].map((v, j) => lerp(v, a[i + 1][j], k / 3))); o.push(a[i1]); return o; };
  const LX = Math.max(...rows.map(r => r[2])), W0 = Math.max(...rows.map(r => r[1])), y0 = rows[0][0], yg = rows[gi][0];
  for (const [i0, i1, sm, fm] of [[0, gi, mats.side, mats.front], [gi, rows.length - 1, mats.roof, mats.roofF || mats.roof]]) {
    const q = S(rows, i0, i1), N = q.length - 1;
    for (const s of [-1, 1]) add(b, grid(10, N, (u, v) => { const r = q[Math.round(v * N)], x = lerp(-r[2], r[2], u); return [x, r[0], s * r[1], s > 0 ? (x + LX) / (2 * LX) : 1 - (x + LX) / (2 * LX), (r[0] - y0) / (yg - y0)]; }), sm);
    for (const s of one ? [1] : [-1, 1]) add(b, grid(16, N, (u, v) => { const r = q[Math.round(v * N)], t = u * 2 - 1; return [s * (r[2] + r[3] * (1 - Math.pow(Math.abs(t), n))), r[0], t * r[1], s > 0 ? .5 - t * r[1] / (2 * W0) : .5 + t * r[1] / (2 * W0), (r[0] - y0) / (yg - y0)]; }), fm);
  }
  return { LX, W0, y0, yg, fx: (y, z = 0) => { for (let i = 1; i < rows.length; i++) if (y <= rows[i][0]) { const t = (y - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]), r = rows[i - 1].map((v, j) => lerp(v, rows[i][j], t)); return r[2] + r[3] * (1 - Math.pow(Math.min(1, Math.abs(z / r[1])), n)); } return rows.at(-1)[2]; } };
}
const roofRows = (y, w, x, b, h, dx = .9) => [[y + h * .34, w * .94, x - dx * .08, b], [y + h * .62, w * .8, x - dx * .25, b * .9], [y + h * .84, w * .58, x - dx * .52, b * .7], [y + h * .96, w * .3, x - dx * .8, b * .4], [y + h, 0, x - dx, 0]];
const PPC = () => [54, 80, 116][opt.q];
function sidePair(LX, y0, y1, fn) { const P = painter(-LX, LX, y0, y1, PPC()); fn(P); return P.mat(); }
function frontMat(W, y0, y1, fn) { const P = painter(-W, W, y0, y1, PPC() * 1.5); fn(P); return P.mat(); }

/* ---------- společné díly ---------- */
function bufs(g, x, s, y = 1.22) {
  for (const z of [-1, 1]) { cyl(g, DK, .16, .21, .5, s * (x + .2), y, z, 0, 0, PI / 2); cyl(g, STEEL, .1, .1, .3, s * (x + .48), y, z, 0, 0, PI / 2); cyl(g, M('#3a3735', .5, .5), .28, .28, .07, s * (x + .66), y, z, 0, 0, PI / 2, 18); box(g, DK, .1, .5, .5, s * x, y, z); }
  box(g, DK, .5, .1, .12, s * (x + .25), y, 0); add(g, new THREE.TorusGeometry(.13, .04, 6, 12), DK, s * (x + .5), y - .12, 0); box(g, DK, .1, .42, .08, s * (x + .32), y - .32, 0);
  for (const z of [-.42, .42]) add(g, new THREE.TorusGeometry(.2, .035, 6, 12, PI), DK, s * (x + .1), y - .22, z, 0, PI / 2, PI);
}
const rail = (g, a, b, m = RAILC) => beam(g, m, V(...a), V(...b), .04);
function ladder(g, x, s, ys, col, w = .62, zo = 1.62) { for (const z of [-1, 1]) for (const y of ys) { box(g, col, w, .05, .28, x, y, z * zo); box(g, DK, w + .06, .1, .04, x, y - .02, z * (zo - .14)); } }
function plough(g, x, s, col, stripes) { const w = 2.9; for (let i = 0; i < 8; i++) { const z = -w / 2 + (i + .5) * w / 8; box(g, stripes && i % 2 ? M('#e8e6de', .7) : col, .09, .56, w / 8 + .005, s * (x + .12 - Math.abs(z) * .1), .52, z, 0, 0, s * .16); } }
function wheelset(g, x, r, col = '#2b2927') { for (const z of [-1, 1]) { cyl(g, STEEL, r, r, .1, x, r, z * .85, PI / 2, 0, 0, 26); cyl(g, STEEL, r + .055, r + .055, .035, x, r, z * .775, PI / 2, 0, 0, 26); cyl(g, M(col, .85, .1), r * .8, r * .8, .115, x, r, z * .855, PI / 2, 0, 0, 22); cyl(g, RUST, r * .3, r * .3, .15, x, r, z * .87, PI / 2, 0, 0, 14); } cyl(g, RUST, .09, .09, 1.9, x, r, 0, PI / 2); }
const bogC = {};
function bogie(kind, wb, r, col = '#2f2d2b') {
  const key = [kind, wb, r, col].join(); if (bogC[key]) return bogC[key].clone();
  const g = new THREE.Group(), f = M(col, .85, .12), f2 = M('#45423e', .85, .1), sp = M('#6d675f', .7, .3), Z = 1.12;
  for (const x of kind === 'axle' ? [0] : [-wb / 2, wb / 2]) {
    wheelset(g, x, r);
    for (const z of [-Z, Z]) { const o = Math.sign(z); box(g, f, .5, .42, .26, x, r, z); cyl(g, f2, .17, .17, .1, x, r, z + o * .15, PI / 2, 0, 0, 14); cyl(g, sp, .1, .1, .12, x, r, z + o * .17, PI / 2, 0, 0, 10);
      if (kind === 'axle') { for (let k = 0; k < 4; k++) box(g, f2, 1.5 - k * .3, .045, .14, x, r + .3 + k * .05, z); for (const d of [-.8, .8]) box(g, f, .08, .55, .16, x + d, r + .42, z); box(g, f, .7, .5, .05, x, r + .05, z - o * .1); }
      else if (kind !== 'y25') for (const d of [-.36, .36]) for (let k = 0; k < 4; k++) cyl(g, sp, .12, .12, .05, x + d, r + .06 + k * .1, z, 0, 0, 0, 10);
      else for (const d of [-.3, .3]) for (let k = 0; k < 3; k++) cyl(g, sp, .1, .1, .05, x + d, r + .02 + k * .09, z, 0, 0, 0, 10); }
  }
  if (kind === 'diesel' || kind === 'electro') for (const z of [-Z - .1, Z + .1]) {
    const o = Math.sign(z), h = r + .42; const sh = extr([[-wb / 2 - .75, h + .1], [wb / 2 + .75, h + .1], [wb / 2 + .75, h - .1], [wb / 2 + .32, h - .12], [.7, h - .42], [-.7, h - .42], [-wb / 2 - .32, h - .12], [-wb / 2 - .75, h - .1]], .16); add(g, sh, f, 0, 0, z - .08);
    for (let k = 0; k < 5; k++) for (const d of kind === 'electro' ? [-.3, .3] : [0]) cyl(g, sp, .17, .17, .06, d, h - .25 + k * .13, z + o * .08, 0, 0, 0, 12);
    if (kind === 'diesel') pipe(g, M('#cfcdc5', .6), [[-wb / 2 - .5, h - .2, z + o * .14], [-.5, h - .33, z + o * .14], [.6, h - .1, z + o * .14], [wb / 2 + .6, h - .14, z + o * .14]], .018);
    for (const d of [-1, 1]) { cyl(g, f2, .13, .13, .5, d * (wb / 2 + .55), h - .28, z, 0, 0, PI / 2 * 0, 10); box(g, f, .1, .5, .2, d * (wb / 2 + r + .1), r, z * .8); }
    if (kind === 'diesel') for (const d of [-1, 1]) box(g, f2, .5, .34, .22, d * .75, h - .3, z);
  }
  if (kind === 'coach') for (const z of [-Z, Z]) { box(g, f, wb + 1.5, .2, .16, 0, r + .4, z); box(g, f, .9, .3, .2, 0, r + .12, z); for (let k = 0; k < 5; k++) for (const d of [-.2, .2]) cyl(g, sp, .15, .15, .05, d, r + .05 + k * .1, z * 1.06, 0, 0, 0, 10); for (const d of [-1, 1]) box(g, f, .1, .42, .16, d * (wb / 2 + .6), r + .1, z * .8); }
  if (kind === 'y25') for (const z of [-Z, Z]) { add(g, extr([[-wb / 2 - .5, r + .4], [wb / 2 + .5, r + .4], [wb / 2 + .45, r + .22], [.45, r - .02], [-.45, r - .02], [-wb / 2 - .45, r + .22]], .16), f, 0, 0, z - .08); }
  if (kind !== 'axle') box(g, f, .5, .3, 2.2, 0, r + .25, 0);
  const o = bake(g); bogC[key] = o; return o.clone();
}
function panto(col, z = 0, mirror = 1) { // polopantograf: zvednutý / složený
  const m = M(col, .5, .3), out = new THREE.Group(), v = [];
  for (const up of [true, false]) {
    const g = new THREE.Group(), h = up ? 1.05 : .16, k = up ? .9 : 1.55, S = mirror;
    for (const q of [-.55, .55]) { beam(g, m, V(-S * .7, .1, q), V(S * 1.1, .1, q), .06); for (const x of [-.7, 1.1]) { cyl(g, M('#7a3a28', .4), .09, .11, .22, S * x, -.03, q, 0, 0, 0, 10); } }
    for (const x of [-.7, .2, 1.1]) beam(g, m, V(S * x, .1, -.55), V(S * x, .1, .55), .06);
    const kn = [S * (up ? 1.25 : 1.5), .1 + h * .5 + .05], tp = [S * (up ? .05 : -.1), .1 + h + .08];
    beam(g, m, V(-S * .3, .14, 0), V(kn[0], kn[1], 0), .1); beam(g, m, V(-S * .1, .1, .12), V(kn[0] - S * .1, kn[1] - .06, .1), .035);
    for (const q of [-1, 1]) beam(g, m, V(kn[0], kn[1], q * .1), V(tp[0], tp[1], q * .42), .055); beam(g, m, V(kn[0], kn[1], -.14), V(kn[0], kn[1], .14), .06);
    for (const d of [-.14, .14]) { beam(g, M('#4b4a48', .5, .4), V(tp[0] + d, tp[1] + .06, -.75), V(tp[0] + d, tp[1] + .06, .75), .05); for (const q of [-1, 1]) beam(g, m, V(tp[0] + d, tp[1] + .06, q * .75), V(tp[0] + d, tp[1] - .12, q * .98), .035); }
    const o = bake(g); o.visible = !up; v.push(o); out.add(o);
  }
  out.userData.set = u => { v[0].visible = u; v[1].visible = !u; }; return out;
}
const insul = (g, x, y, z, col = '#6e2d1f') => { for (let i = 0; i < 4; i++) cyl(g, M(col, .35), .1, .1, .035, x, y + i * .06, z, 0, 0, 0, 10); cyl(g, M(col, .35), .05, .05, .26, x, y + .1, z, 0, 0, 0, 8); };
function lamps(o, list, s, r = .13) { // list [y,z,x]; vrací světla pro bílou a červenou
  const mk = (l, mat, col) => { const g = new THREE.Group(); for (const [x, y, z, q] of l) { const m = new THREE.Mesh(new THREE.CircleGeometry(q || r, 16), mat); m.position.set(s * x, y, z); m.rotation.y = s * PI / 2; g.add(m); const h = glow(col, 1.5); h.position.set(s * (x + .1), y, z); g.add(h); } g.visible = false; return g; };
  return { white: mk(list.w, lampW, '#ffe9b5'), red: mk(list.r, lampR, '#ff3a28') };
}
function finish(b, o) {
  const g = new THREE.Group(), body = bake(b); g.add(body); const bo = o.bog.map((q, i) => { const m = q[1]; m.position.x = q[0]; g.add(m); return m; });
  const ends = [1, -1].map(s => { const l = lamps(g, o.lamp || { w: [], r: [[o.half - .75, 2.6, -1.2, .09], [o.half - .75, 2.6, 1.2, .09]] }, s); g.add(l.white, l.red); return l; });
  (o.pan || []).forEach(p => g.add(p)); return { g, body, bo, half: o.half, bp: o.bp, ends, pan: o.pan || [], cab: o.cab, mats: o.mats || [] };
}
const horns = (g, x, y, z, s, col) => { for (const d of [-.13, .13]) { cyl(g, col, .1, .035, .42, x, y + .12, z + d, 0, 0, -s * PI / 2, 10); } box(g, col, .08, .14, .36, x - s * .1, y + .02, z); };
const wiper = (g, x, y, z, s, sl) => beam(g, DK, V(s * x, y, z), V(s * (x - sl), y + .5, z + .28), .025);

/* ---------- lokomotivy ---------- */
const L = {};
L.brejlovec = (v) => {
  const c = [{ up: '#1f5a3d', lo: '#c9cbc7', ro: '#1f5a3d', fr: '#4d4b47', num: '754 043-8', vis: '#c9cbc7', st: YEL }, { up: '#8c2a22', lo: '#8c2a22', ro: '#6f6d68', fr: '#3b3936', num: 'T 478.4012', vis: '#8c2a22', band: '#e6d29c', st: M('#8c2a22', .7) }][v];
  const b = new THREE.Group(), yF = 1.95, yB = 3.14, yG = 4.08;
  const rows = [[.98, 1.58, 8.3, .18], [1.93, 1.6, 8.36, .22], [1.96, 1.7, 8.38, .26], [2.6, 1.72, 8.5, .36], [3.1, 1.72, 8.56, .44], [3.2, 1.7, 8.32, .34], [3.98, 1.66, 8.24, .32], [4.0, 1.68, 8.5, .42], [yG, 1.68, 8.52, .44], ...roofRows(yG, 1.68, 8.5, .44, .66, 1.3)];
  const LX = 8.56, side = sidePair(LX, .98, yG, P => {
    P.band(yG, yB, c.up).band(yB, yF, c.lo).band(yF, .98, c.fr); if (c.band) P.band(3.2, 2.86, c.band).band(2.12, yF, c.band);
    P.ribs(-5.35, 5.35, 3.08, 2.02, .118).line([[-8.5, yB], [8.5, yB]], 'rgba(0,0,0,.35)', .02).line([[-8.5, yF], [8.5, yF]], 'rgba(0,0,0,.6)', .03);
    for (let i = 0; i < 6; i++) P.win(4.42 - i * 1.54 - .3, 3.88, .6, .6, { rad: .3, frame: v ? '#cfc8b5' : '#17402c', fw: .045, lit: '#7a5a30' });
    P.box(-5.3, 4.0, 1.5, 2.0, .05).line([[-4.55, 4.0], [-4.55, 2]]);
    for (const s of [-1, 1]) { const w = s > 0 ? 6.88 : -7.92; P.win(w, 3.88, 1.04, .72, { frame: c.vis, fw: .04, rad: .1 }); const d = s > 0 ? 5.72 : -6.6; P.box(d, 4.0, .88, 2.02, .08).win(d + .16, 3.86, .56, .72, { frame: c.up, fw: .03, rad: .08 }); P.rect(d + (s > 0 ? .74 : .06), 2.95, .07, .16, '#d8d8d2'); }
    P.rivets(-8.3, 8.3, 1.86).rivets(-8.3, 8.3, 1.08); for (const x of [-5, -2.4, .2, 2.7, 5]) P.box(x, 1.8, .7, .5, .03, 'rgba(0,0,0,.35)');
    P.plate(c.num, 0, 2.62, 1.5, .27, v ? '#8c2a22' : '#a3261f'); P.text('4 x 365 kW', 3.6, 1.5, .1, '#c9c5b8', { wt: 400 }).text('74,4 t', -3.6, 1.5, .1, '#c9c5b8', { wt: 400 }); P.dirt(.8, .55);
  });
  const front = frontMat(1.72, .98, yG, P => {
    P.band(yG, .98, c.lo).band(yG, 3.96, c.up).band(yF, .98, c.fr); if (c.band) P.band(3.16, 2.82, c.band);
    P.shape([[-1.72, 3.98], [1.72, 3.98], [1.72, 3.2], [-1.72, 3.2]], c.vis); for (const s of [-1, 1]) P.win(s > 0 ? .07 : -1.55, 3.93, 1.48, .68, { frame: '#23292a', fw: .035, rad: .13 });
    P.box(-.95, 1.9, 1.9, .5, .04, 'rgba(0,0,0,.3)').rivets(-1.5, 1.5, 1.12).dirt(.7, .55);
  });
  const S = shell(b, rows, 8, { side, front, roof: M(c.ro, .7) }, { n: 3.2 }), ro = M(c.ro, .7), dk = M(v ? '#55534e' : '#1a4a32', .75);
  // zvýšená střední část střechy s mřížkami
  const hump = [[3.9, 0], [3.5, .34], [-3.6, .34], [-4.1, 0]]; add(b, extr(hump.map(p => [p[0], p[1] + 4.62]), 2.0), ro, 0, 0, -1); for (const z of [-1, 1]) for (let i = 0; i < 15; i++) box(b, i % 2 ? dk : DK, .36, .035, .26, 2.6 - i * .4, 4.5, z * 1.22, z * .62);
  for (const z of [-1, 1]) box(b, M('#111', .9), 6.2, .02, .34, -.2, 4.47, z * 1.2, z * .62);
  for (const x of [-2.6, -.9, .8]) { cyl(b, dk, .68, .7, .1, x, 5.0, 0, 0, 0, 0, 26); cyl(b, DK, .6, .6, .02, x, 5.055, 0, 0, 0, 0, 26); for (let k = 0; k < 5; k++) box(b, M('#6d6a64', .5, .4), 1.24, .02, .035, x, 5.075, 0, 0, k * PI / 5); }
  box(b, M('#26241f', .9), .9, .2, .55, 2.4, 5.0, 0); box(b, ro, 1.4, .16, 1.2, 5.0, 4.78, 0); box(b, dk, 1.1, .12, .9, -5.4, 4.77, 0); pipe(b, DK, [[4.4, 4.95, .7], [3.2, 5.12, .7], [-3.4, 5.12, .7], [-4.6, 4.9, .7]], .025);
  for (const s of [-1, 1]) {
    horns(b, s * 7.75, 4.72, .55, s, dk); beam(b, DK, V(s * 6.9, 4.7, -.6), V(s * 6.9, 5.1, -.6), .03);
    cyl(b, ro, .27, .27, .4, s * 8.62, 4.3, 0, 0, 0, PI / 2, 20); cyl(b, RAILC, .24, .24, .02, s * 8.83, 4.3, 0, 0, 0, PI / 2, 20); cyl(b, LENS, .2, .2, .03, s * 8.84, 4.3, 0, 0, 0, PI / 2, 20);
    for (const z of [-1, 1]) { box(b, M(c.fr, .8), .12, .36, .78, s * (S.fx(2.18, 1.05) + .04), 2.2, z * 1.08, 0, -s * z * .14); for (const d of [-.17, .17]) { cyl(b, RAILC, .155, .155, .06, s * (S.fx(2.18, 1.05) + .12 - (d > 0 ? .03 : 0)), 2.2, z * (1.08 + d), 0, 0, PI / 2, 16); cyl(b, d > 0 ? RLENS : LENS, .12, .12, .07, s * (S.fx(2.18, 1.05) + .125 - (d > 0 ? .03 : 0)), 2.2, z * (1.08 + d), 0, 0, PI / 2, 16); } }
    box(b, M(v ? '#8c2a22' : '#a3261f', .5), .04, .24, .98, s * (S.fx(2.2) + .02), 2.2, 0); rail(b, [s * (S.fx(2.95) + .06), 2.98, -.85], [s * (S.fx(2.95) + .06), 2.98, .85]);
    box(b, DK, .16, .14, 2.9, s * 8.55, 1.98, 0); for (const z of [-.8, .75]) wiper(b, 8.68, 3.24, z, s, .06);
    bufs(b, 8.62, s); plough(b, 8.45, s, DK, !v); for (const x of [5.62, 6.72]) for (const z of [-1, 1]) rail(b, [s * x, 1.5, z * 1.78], [s * x, 3.2, z * 1.76]); ladder(b, s * 6.17, s, [.5, .95, 1.4], c.st, .72, 1.55);
    for (const z of [-1, 1]) { box(b, DK, .05, 1.2, .1, s * 5.78, .95, z * 1.5); box(b, DK, .05, 1.2, .1, s * 6.56, .95, z * 1.5); }
  }
  box(b, M(c.fr, .85), 15.6, .3, 2.8, 0, 1.05, 0); box(b, M('#403e3a', .85), 2.7, .86, 2.9, .1, .82, 0); for (const z of [-1, 1]) { for (const x of [-.55, .7]) box(b, M('#504d48', .85), .95, .5, .06, x, .85, z * 1.47); for (const x of [-1.85, 2.05]) cyl(b, M('#383633', .8), .4, .4, 1, x, .72, z * .95, 0, 0, PI / 2, 18); }
  return finish(b, { half: 9.5, bp: 4.6, bog: [-4.6, 4.6].map(x => [x, bogie('diesel', 2.76, .575)]), lamp: { w: [[S.fx(2.18, 1.05) + .17, 2.2, -.91, .12], [S.fx(2.18, 1.05) + .17, 2.2, .91, .12], [8.87, 4.3, 0, .2]], r: [[S.fx(2.18, 1.05) + .14, 2.2, -1.25, .1], [S.fx(2.18, 1.05) + .14, 2.2, 1.25, .1]] }, cab: [7.2, 3.62, .55, 2], mats: [side, front] });
};
L.bardotka = (v) => {
  const c = [{ a: '#c8432a', b: '#ead9a0', ro: '#27418c', fr: '#3a4048', num: '749 257-2', st: YEL, pl: M('#b5342a', .7) }, { a: '#7e2420', b: '#e2cf98', ro: '#6d6b66', fr: '#34322f', num: 'T 478.1148', st: M('#7e2420', .7), pl: DK }][v];
  const b = new THREE.Group(), yG = 4.28, LX = 8.62;
  const rows = [[1.1, 1.6, 8.2, .16], [2.08, 1.62, 8.32, .2], [2.1, 1.7, 8.34, .22], [2.95, 1.74, 8.62, .34], [3.5, 1.72, 8.34, .32], [4.12, 1.66, 7.98, .28], [4.14, 1.7, 8.36, .4], [yG, 1.7, 8.38, .42], ...roofRows(yG, 1.7, 8.36, .4, .64, 1.5)];
  const side = sidePair(LX, 1.1, yG, P => {
    P.band(yG, 1.1, c.a).band(3.42, 2.48, c.b).band(2.09, 1.1, c.fr).ribs(-5.3, 5.3, 4.1, 2.14, .125).line([[-8.6, 2.09], [8.6, 2.09]], 'rgba(0,0,0,.6)', .03);
    for (const x of [4.2, 2.55, .1, -1.5]) P.win(x, 4.02, .58, .64, { frame: '#22201e', fw: .05, rad: .05, lit: '#7a5a30' });
    for (let k = 0; k < 13; k++) P.rect(-4.9, 4.05 - k * .15, 1.55, .06, 'rgba(0,0,0,.28)'); P.box(-4.95, 4.12, 1.65, 1.95, .04);
    for (const s of [-1, 1]) { P.win(s > 0 ? 6.62 : -7.5, 4.02, .88, .76, { frame: '#d9d4c4', fw: .035, rad: .07 }); const d = s > 0 ? 5.5 : -6.35; P.box(d, 4.12, .85, 2.0, .06).win(d + .15, 4.0, .55, .74, { frame: '#22201e', fw: .03, rad: .05 }); P.rect(d + (s > 0 ? .7 : .07), 3.05, .07, .16, '#d8d8d2'); }
    P.plate(c.num, .2, 2.9, 1.45, .26, v ? '#7e2420' : '#a3261f').rivets(-8.2, 8.2, 1.98).rivets(-8.2, 8.2, 1.2).text('75 t', -3.4, 1.6, .1, '#c9c5b8', { wt: 400 }); for (const x of [-2, .6, 3]) P.box(x, 1.9, .8, .55, .03, 'rgba(0,0,0,.35)'); P.dirt(.8, .55);
  });
  const front = frontMat(1.74, 1.1, yG, P => { P.band(yG, 1.1, c.a).band(3.42, 2.48, c.b).band(2.09, 1.1, c.fr); P.shape([[-1.74, 4.13], [1.74, 4.13], [1.74, 3.46], [-1.74, 3.46]], c.a); for (const s of [-1, 1]) P.win(s > 0 ? .1 : -1.46, 4.05, 1.36, .54, { frame: '#dcd7c8', fw: .04, rad: .1 }); P.rivets(-1.5, 1.5, 1.2).dirt(.6, .6); });
  const ro = M(c.ro, .65), S = shell(b, rows, 7, { side, front, roof: ro }, { n: 3 });
  for (const x of [-4.2, -1.2, 2.2, 4.6]) box(b, M(c.ro, .8), .04, .03, 2.4, x, 4.86, 0); box(b, ro, 5.2, .16, 1.7, .4, 4.9, 0); for (const z of [-1, 1]) for (let i = 0; i < 14; i++) box(b, DK, .3, .02, .24, 2.7 - i * .38, 4.62, z * 1.2, z * .7); for (const x of [-1, 1.2]) { cyl(b, ro, .72, .75, .12, x, 5.0, 0, 0, 0, 0, 26); cyl(b, DK, .62, .62, .02, x, 5.07, 0, 0, 0, 0, 26); } box(b, M('#26241f', .9), .8, .22, .5, 3.4, 4.98, 0);
  for (const s of [-1, 1]) {
    horns(b, s * 7.1, 4.84, .5, s, ro); beam(b, ro, V(s * 6, 4.85, -.4), V(s * 6, 5.25, -.4), .035); cyl(b, ro, .3, .3, .5, s * 8.4, 4.5, 0, 0, 0, PI / 2, 20); cyl(b, RAILC, .27, .27, .02, s * 8.66, 4.5, 0, 0, 0, PI / 2, 20); cyl(b, LENS, .22, .22, .03, s * 8.67, 4.5, 0, 0, 0, PI / 2, 20);
    for (const z of [-1, 1]) for (const d of [-.18, .18]) { cyl(b, RAILC, .16, .16, .1, s * (S.fx(2.3, 1.1) + .02), 2.26, z * (1.1 + d), 0, 0, PI / 2, 16); cyl(b, d > 0 ? RLENS : LENS, .125, .125, .11, s * (S.fx(2.3, 1.1) + .025), 2.26, z * (1.1 + d), 0, 0, PI / 2, 16); }
    box(b, M('#a3261f', .5), .04, .24, .95, s * (S.fx(2.28) + .02), 2.26, 0); rail(b, [s * (S.fx(3.4) + .05), 3.38, -.9], [s * (S.fx(3.4) + .05), 3.38, .9]); bufs(b, 8.6, s); plough(b, 8.42, s, c.pl); for (const z of [-.75, .7]) wiper(b, 8.52, 3.56, z, s, .3);
    for (const x of [5.4, 6.45]) for (const z of [-1, 1]) rail(b, [s * x, 1.6, z * 1.78], [s * x, 3.4, z * 1.78]); ladder(b, s * 5.93, s, [.55, 1.0, 1.45], c.st, .72, 1.57);
  }
  box(b, M(c.fr, .85), 15.4, .3, 2.8, 0, 1.12, 0); box(b, M('#3b3f45', .8), 3.4, .8, 2.9, 0, .82, 0); for (const z of [-1, 1]) for (const x of [-1, 0, 1]) box(b, M('#484d54', .8), .9, .55, .06, x * 1.05, .85, z * 1.47);
  return finish(b, { half: 9.5, bp: 4.6, bog: [-4.6, 4.6].map(x => [x, bogie('diesel', 2.76, .575, '#343a42')]), lamp: { w: [[S.fx(2.3, 1.1) + .09, 2.26, -.92, .125], [S.fx(2.3, 1.1) + .09, 2.26, .92, .125], [8.7, 4.5, 0, .22]], r: [[S.fx(2.3, 1.1) + .09, 2.26, -1.28, .11], [S.fx(2.3, 1.1) + .09, 2.26, 1.28, .11]] }, cab: [6.9, 3.72, .5, 2], mats: [side, front] });
};
/* Škodovácké hranaté elektrické lokomotivy: Eso a Banán */
function skoda(o) {
  const c = o.c, b = new THREE.Group(), yG = 4.2, X = o.half - .75, rows = [[1.0, 1.66, X - .12, .1], [1.6, 1.7, X, .12], [2.62, 1.71, X + .1, .16], [2.7, 1.7, X + .06, .16], [3.95, 1.6, X - .62, .12], [yG, 1.56, X - .72, .1], [yG + .2, 1.38, X - 1.0, .08], [yG + .38, .9, X - 1.35, .05], [yG + .42, 0, X - 1.5, 0]], LX = X + .1;
  const side = sidePair(LX, 1.0, yG, P => {
    P.band(yG, 1, c.up).band(c.ys, 1, c.lo); if (c.band) P.band(c.ys + c.bw, c.ys, c.band); P.ribs(-5.6, 5.6, 4.02, c.ys + (c.band ? c.bw : 0) + .04, .13).line([[-LX, c.ys], [LX, c.ys]], 'rgba(0,0,0,.3)', .02);
    for (const x of o.win) P.win(x, o.wy, .98, .5, { frame: '#2a2a2a', fw: .045, rad: .05, lit: '#6d5230' }); if (o.gr) for (const x of o.gr) P.grille(x, 4.05, 1.5, .52, '#4a4a48', .08);
    for (const s of [-1, 1]) { const w = s > 0 ? X - 1.75 : -X + 1.0; P.win(w, 3.75, .75, .8, { frame: '#d9d5c8', fw: .035, rad: .06 }); const d = s > 0 ? X - 2.75 : -X + 1.95; P.box(d, 3.9, .8, 2.3, .05).win(d + .16, 3.75, .48, .7, { frame: '#2a2a2a', fw: .03, rad: .05 }); if (c.nose) P.shape(s > 0 ? [[LX, 2.72], [LX - .55, 2.72], [LX - .55, 2.32], [LX, 2.32]] : [[-LX, 2.72], [-LX + .55, 2.72], [-LX + .55, 2.32], [-LX, 2.32]], c.nose); }
    P.plate(c.num, 0, o.py, 1.5, .27, c.plate || '#a3261f').rivets(-X, X, 1.1); for (const x of [-4.6, -2.2, 1.4, 3.8]) P.box(x, 1.75, .8, .5, .03, 'rgba(0,0,0,.35)'); P.dirt(.7, .55);
  });
  const front = frontMat(1.71, 1.0, yG, P => { P.band(yG, 1, c.up).band(c.ys, 1, c.lo); if (c.band) P.band(c.ys + c.bw, c.ys, c.band); if (c.nose) P.band(2.72, 2.32, c.nose); for (const s of [-1, 1]) P.win(s > 0 ? .05 : -1.45, 3.85, 1.4, 1.02, { frame: '#d5d1c4', fw: .04, rad: .07 }); P.plate(c.num, 0, 2.05, 1.1, .24, c.plate || '#a3261f').dirt(.6, .6); });
  const ro = M(c.ro, .75), S = shell(b, rows, 5, { side, front, roof: ro }, { n: 5 }), eq = M('#9a9c99', .5, .3), wire = M(c.pan, .5, .2);
  if (o.res) { add(b, extr([[-1.05, 0], [-.85, .52], [.85, .52], [1.05, 0]], 4.1), eq, -2.05, yG + .36, 0, 0, PI / 2, 0); for (const z of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 5; k++) box(b, DK, .8, .02, .05, -1.55 + i * 1.02, yG + .46 + k * .085, z * (1.02 - k * .034), z * -.36); }
  else for (const x of [-1.6, 0, 1.6]) { box(b, eq, 1.2, .3, 1.5, x, yG + .54, 0); for (let k = 0; k < 6; k++) box(b, DK, .1, .02, 1.3, x - .45 + k * .18, yG + .7, 0); }
  const px = X - 3.0; for (const s of [-1, 1]) { insul(b, s * 2.6, yG + .42, .5); insul(b, s * 2.6, yG + .42, -.5); insul(b, s * 1.5, yG + .72, .75); } pipe(b, wire, [[-2.6, yG + .7, .5], [-1.5, yG + 1, .75], [1.5, yG + 1, .75], [2.6, yG + .7, .5]], .03); pipe(b, wire, [[2.6, yG + .7, .5], [2.6, yG + .7, -.5]], .03); pipe(b, wire, [[-2.6, yG + .7, .5], [-2.6, yG + .7, -.5]], .03);
  for (const z of [-1, 1]) box(b, M('#6c6d6a', .85), X * 1.55, .03, .34, 0, yG + .4, z * 1.02, z * .3);
  for (const s of [-1, 1]) {
    horns(b, s * (X - 1.35), yG + .42, -.7, s, DK); const fx = S.fx(2.45, 1.15); for (const z of [-1, 1]) for (const d of [-.17, .17]) { cyl(b, RAILC, .16, .16, .08, s * (fx + .02), 2.42, z * (1.13 + d), 0, 0, PI / 2, 16); cyl(b, d > 0 ? RLENS : LENS, .125, .125, .09, s * (fx + .025), 2.42, z * (1.13 + d), 0, 0, PI / 2, 16); }
    cyl(b, LENS, .16, .16, .3, s * (X - .78), yG + .12, 0, 0, 0, PI / 2, 16); cyl(b, ro, .2, .2, .28, s * (X - .8), yG + .12, 0, 0, 0, PI / 2, 16); rail(b, [s * (S.fx(2.75) + .05), 2.74, -1.2], [s * (S.fx(2.75) + .05), 2.74, 1.2]); for (const z of [-.85, .7]) wiper(b, S.fx(2.9) + .03, 2.86, z, s, .22);
    bufs(b, o.half - .86, s); plough(b, o.half - 1.05, s, M(c.pl || '#2f2f2e', .7), c.str); for (const d of [X - 2.85, X - 1.85]) for (const z of [-1, 1]) rail(b, [s * d, 1.5, z * 1.8], [s * d, 3.3, z * 1.76]); ladder(b, s * (X - 2.35), s, [.55, .95], M(c.lo, .8), .66, 1.6);
  }
  box(b, M('#3b3a38', .85), X * 1.9, .3, 2.7, 0, 1.0, 0); add(b, extr([[-2.4, 1.2], [2.4, 1.2], [2, .55], [-2, .55]], 3.1), M(o.belly || c.lo, .8), 0, 0, -1.55); for (const z of [-1, 1]) for (const x of [-1.2, 0, 1.2]) box(b, M('#4a4946', .85), .9, .4, .05, x, .85, z * 1.57);
  const pan = [-1, 1].map(s => { const p = panto(c.pan, 0, -s); p.position.set(s * px, yG + .5, 0); return p; });
  const fx = S.fx(2.45, 1.15) + .08; return finish(b, { half: o.half, bp: o.bp, bog: [-o.bp, o.bp].map(x => [x, bogie('electro', 3.7, .72, c.bog || '#4b4b49')]), pan, lamp: { w: [[fx, 2.42, -.96, .125], [fx, 2.42, .96, .125], [X - .62, yG + .12, 0, .16]], r: [[fx, 2.42, -1.3, .11], [fx, 2.42, 1.3, .11]] }, cab: [X - 1.75, 3.42, .5, 2], mats: [side, front] });
}
L.eso = v => skoda({ half: 9.65, bp: 4.77, win: [], gr: [-4.9, -3.1, -1.3, .5, 2.3, 4.1 - .35], wy: 3.8, py: 2.5, c: [{ up: '#dadcd9', lo: '#2b5fa3', ys: 2.2, band: '#76b2dd', bw: .55, ro: '#7d8285', pan: '#a5a9ab', num: '362 122-4', pl: '#2f2f2e' }, { up: '#d9cfae', lo: '#356b45', ys: 2.2, band: '#e0a92f', bw: .2, ro: '#77766f', pan: '#b8432f', num: 'ES 499.1023', str: 1 }][v] });
L.banan = v => skoda({ half: 9.6, bp: 4.8, win: [4.0, .55, -1.7, -4.7], wy: 3.62, py: 2.85, res: 1, c: [{ up: '#e9dfc2', lo: '#1f7256', ys: 2.2, nose: '#e9ac2f', ro: '#6a6a6c', pan: '#e0b020', num: '150 011-5' }, { up: '#d8dbdc', lo: '#23508f', ys: 2.2, band: '#6fadd9', bw: .5, ro: '#74797c', pan: '#b8432f', num: '151 008-0' }][v] });
/* Moderní aerodynamické lokomotivy: Zátopek a 383 */
function modern(o) {
  const c = o.c, b = new THREE.Group(), yG = 4.08, X = o.X, rows = [[.9, 1.6, X - .1, .2], [1.35, 1.7, X + .02, .3], [2.35, 1.73, X + .1, .4], [2.62, 1.72, X + .02, .4], [3.6, 1.66, X - .62, .32], [yG, 1.58, X - 1.02, .26], [yG + .25, 1.36, X - 1.4, .2], [yG + .44, .85, X - 1.9, .1], [yG + .48, 0, X - 2.1, 0]], LX = X + .1;
  const side = sidePair(LX, .9, yG, P => {
    o.side(P, c, LX, yG); for (const s of [-1, 1]) { const w = s > 0 ? X - 1.72 : -X + .98; P.win(w, 3.62, .74, .86, { frame: '#111', fw: .05, rad: .1 }); const d = s > 0 ? X - 2.78 : -X + 1.98; P.box(d, 3.82, .8, 2.45, .06).win(d + .2, 3.62, .4, .72, { frame: '#111', fw: .04, rad: .08 }); P.rect(d + (s > 0 ? .06 : .68), 2.7, .06, .22, '#cfd2d2'); } P.dirt(.5, .6);
  });
  const front = frontMat(1.73, .9, yG, P => { o.front(P, c, yG); P.win(-1.42, 3.86, 2.84, 1.12, { frame: '#0e0e0e', fw: .1, rad: .22 }); P.line([[0, 3.9], [0, 2.72]], '#1a1a1a', .03); P.dirt(.45, .6); });
  const ro = M(c.ro, .7), S = shell(b, rows, 5, { side, front, roof: M(c.roof || c.ro, .6), roofF: M(c.cap, .5) }, { n: 2.8 }), eq = M('#8f9496', .5, .3);
  box(b, ro, X * 1.1, .18, 1.9, 0, yG + .48, 0); for (const [x, w] of [[-2.2, 1.6], [0, 2.0], [2.3, 1.4]]) { box(b, eq, w, .24, 1.3, x, yG + .66, 0); for (let k = 0; k < w / .16 - 1; k++) box(b, DK, .05, .02, 1.15, x - w / 2 + .16 + k * .16, yG + .79, 0); }
  for (const s of [-1, 1]) { for (const z of [-.6, .6]) insul(b, s * (X - 5.4), yG + .56, z, c.ins); horns(b, s * (X - 2.6), yG + .5, .5, s, M(c.cap, .5)); } pipe(b, M(c.wire || '#8f9496', .5, .3), [[-(X - 5.4), yG + .84, .6], [-1, yG + 1, .6], [1, yG + 1, .6], [X - 5.4, yG + .84, .6]], .03);
  const fx = S.fx(2.2, 1.2); for (const s of [-1, 1]) {
    for (const z of [-1, 1]) { const q = new THREE.Group(); q.position.set(s * (S.fx(2.2, 1.15) - .02), 2.2, z * 1.14); q.rotation.y = -s * z * .28; b.add(q); box(q, M('#15181a', .2), .08, .34, .82, 0, 0, 0); for (const d of [-.24, 0]) cyl(q, LENS, .11, .11, .1, s * .02, .02, z * d, 0, 0, PI / 2, 14); cyl(q, RLENS, .08, .08, .1, s * .02, .02, z * .25, 0, 0, PI / 2, 14); }
    cyl(b, LENS, .12, .12, .1, s * (S.fx(3.98) + .0), 3.98, 0, 0, 0, PI / 2, 14); bufs(b, o.half - .9, s); plough(b, o.half - 1.1, s, M('#3b3d3f', .7)); for (const d of [X - 2.88, X - 1.86]) for (const z of [-1, 1]) rail(b, [s * d, 1.4, z * 1.79], [s * d, 3.2, z * 1.76]); ladder(b, s * (X - 2.38), s, [.5, .9], M('#333', .8), .66, 1.6); wiper(b, S.fx(2.8) + .03, 2.75, -.5, s, .3);
  }
  box(b, M('#2e3032', .85), X * 1.9, .3, 2.7, 0, .95, 0); box(b, M(c.belly || '#3a3d3f', .8), 3.6, .7, 2.9, 0, .78, 0); for (const z of [-1, 1]) for (const x of [-1.1, 0, 1.1]) box(b, M('#4a4d50', .8), .95, .5, .05, x, .8, z * 1.47);
  const pan = [-1, 1].map(s => { const p = panto(c.pan, 0, -s); p.position.set(s * (X - 3.9), yG + .56, 0); return p; }), w = S.fx(2.2, 1.15);
  return finish(b, { half: o.half, bp: o.bp, bog: [-o.bp, o.bp].map(x => [x, bogie('electro', 2.9, .72, '#3c3f42')]), pan, lamp: { w: [[w + .08, 2.22, -1.02, .13], [w + .08, 2.22, 1.02, .13], [S.fx(3.98) + .06, 3.98, 0, .12]], r: [[w + .02, 2.22, -1.36, .09], [w + .02, 2.22, 1.36, .09]] }, cab: [X - 1.9, 3.38, 0, 1], mats: [side, front] });
}
L.zatopek = v => modern({ half: 10.35, X: 9.45, bp: 5.0, c: [{ a: '#24408f', b: '#b9bcbb', ro: '#6d7275', cap: '#24408f', roof: '#24408f', pan: '#9ba0a3', ins: '#7d8487', num: '380 006-7' }, { a: '#1f5f9e', b: '#dfe5e8', ro: '#7f8487', cap: '#1b3f78', roof: '#8a9093', pan: '#9ba0a3', ins: '#7d8487', num: '380 011-7' }][v],
  side(P, c, LX, yG) { P.band(yG, .9, c.a).shape([[-6.1, 3.92], [6.1, 3.92], [6.6, 1.72], [-6.6, 1.72]], c.b); for (let y = 3.85; y > 1.8; y -= .155) { P.rect(-6.45, y, 12.9, .05, 'rgba(0,0,0,.26)').rect(-6.45, y - .05, 12.9, .035, 'rgba(255,255,255,.3)'); } P.shape([[-9.6, 4.1], [-6.12, 4.1], [-6.62, 1.72], [-9.6, 1.72]], c.a).shape([[9.6, 4.1], [6.12, 4.1], [6.62, 1.72], [9.6, 1.72]], c.a); P.band(1.72, .9, c.a).text(c.num, 3.2, 1.45, .3, '#f1f1ee').text('Emil Zátopek', -3.2, 1.45, .22, '#f1f1ee', { wt: 400 }).rivets(-9, 9, 1.05); },
  front(P, c, yG) { P.band(yG, .9, c.a).shape([[-.95, 2.55], [.95, 2.55], [.7, 1.5], [-.7, 1.5]], c.b).text(c.num, 0, 1.25, .26, '#f1f1ee'); } });
L.vectron = v => modern({ half: 10.9, X: 9.95, bp: 5.46, c: [{ a: '#1f4f9c', b: '#5aa6e0', ro: '#5e6467', cap: '#5e6467', pan: '#b5372b', ins: '#a83a2c', wire: '#b5372b', num: '383 003-1', belly: '#4c5053' }, { a: '#d8dbdc', b: '#b32a2a', ro: '#5e6467', cap: '#5e6467', pan: '#b5372b', ins: '#a83a2c', wire: '#b5372b', num: '383 214-4' }][v],
  side(P, c, LX, yG) { P.band(yG, .9, c.a).shape([[-10.1, 4.1], [-6.2, 4.1], [-7.8, 1.5], [-10.1, 1.5]], c.b).shape([[10.1, 4.1], [7.8, 4.1], [6.2, 1.5], [10.1, 1.5]], c.b).band(1.95, 1.5, c.b).band(1.5, .9, '#4c5053'); for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) P.line([[x, 4.1], [x, 1.5]], 'rgba(0,0,0,.3)', .02); P.text('NÁKLADNÍ DOPRAVA', 0, 3.05, .42, v ? '#b32a2a' : '#eef3f7').text(c.num, 4.6, 1.72, .26, '#fff').rivets(-9.4, 9.4, 1.4); },
  front(P, c, yG) { P.band(yG, .9, c.b).band(1.5, .9, '#4c5053').shape([[-1.73, 2.6], [1.73, 2.6], [1.1, 1.95], [-1.1, 1.95]], c.a).text(c.num, 0, 1.72, .24, '#fff'); } });

/* ---------- motorové vozy ---------- */
function m810(v, trailer) {
  const c = [{ lo: '#a3271f', up: '#ecdca6', ro: '#a9aaa6', nm: trailer ? 'Baafx 020 118' : 'M 152.0 442' }, { lo: '#2c69ae', up: '#dfe4e6', ro: '#8f9598', nm: trailer ? '010 324-5' : '810 442-6' }][v], b = new THREE.Group(), yG = 3.38, X = 7.55;
  const rows = [[.85, 1.66, X - .05, .1], [1.0, 1.75, X, .12], [2.2, 1.76, X + .04, .16], [3.1, 1.72, X - .1, .14], [yG, 1.66, X - .16, .12], ...roofRows(yG, 1.66, X - .16, .12, .62, .55)], LX = X + .04;
  const side = sidePair(LX, .85, yG, P => { P.band(yG, .85, c.up).band(2.12, .85, c.lo).band(2.18, 2.12, '#efe9d2'); const seat = (x) => () => { P.rect(x + .15, 2.52, .3, .4, '#6d2a24').rect(x + .8, 2.52, .3, .4, '#6d2a24'); };
    for (let i = 0; i < 6; i++) { const x = -3.95 + i * 1.33; P.win(x, 3.14, 1.2, .82, { frame: '#d9d6cc', fw: .04, rad: .1, lit: '#ffd58c', inner: seat(x) }); P.line([[x, 2.95], [x + 1.2, 2.95]], '#c9c6bc', .03); }
    for (const s of [-1, 1]) { const d = s > 0 ? 4.35 : -5.55; P.box(d, 3.25, 1.2, 2.3, .06).line([[d + .6, 3.25], [d + .6, 1]]); for (const e of [.1, .68]) P.win(d + e, 3.12, .42, 1.0, { frame: '#d9d6cc', fw: .025, rad: .08, lit: '#ffd58c' }); P.win(s > 0 ? 6.15 : -7.05, 3.1, .9, .78, { frame: '#d9d6cc', fw: .04, rad: .1 }); }
    P.text(c.nm, 0, 1.62, .2, '#f3ecd4').text('2', 5.95, 1.7, .32, '#f3ecd4').text('2', -5.8, 1.7, .32, '#f3ecd4').rivets(-7.3, 7.3, .98).dirt(.6, .6); });
  const front = frontMat(1.76, .85, yG, P => { P.band(yG, .85, c.up).band(2.12, .85, c.lo).band(2.18, 2.12, '#efe9d2'); for (const s of [-1, 1]) P.win(s > 0 ? .08 : -1.5, 3.2, 1.42, .92, { frame: '#23282a', fw: .04, rad: .12 }); P.text(c.nm, 0, 1.45, .2, '#f3ecd4').dirt(.6, .6); });
  const S = shell(b, rows, 4, { side, front, roof: M(c.ro, .7, .1) }, { n: 3.2 }); for (const x of [-4.6, -1.6, 1.6, 4.6]) { box(b, M(c.ro, .8), .7, .14, .5, x, 4.02, 0); } if (!trailer) { box(b, DK, .5, .18, .35, -6, 4.0, .3); horns(b, 6.6, 3.98, 0, 1, DK); }
  for (const s of [-1, 1]) { for (const z of [-1, 1]) { cyl(b, RAILC, .2, .2, .07, s * (S.fx(1.9, 1.1) + .02), 1.88, z * 1.1, 0, 0, PI / 2, 18); cyl(b, LENS, .165, .165, .08, s * (S.fx(1.9, 1.1) + .025), 1.88, z * 1.1, 0, 0, PI / 2, 18); cyl(b, RLENS, .09, .09, .08, s * (S.fx(1.5, 1.25) + .01), 1.5, z * 1.25, 0, 0, PI / 2, 12); } cyl(b, LENS, .14, .14, .16, s * (S.fx(3.42) - .02), 3.44, 0, 0, 0, PI / 2, 14); bufs(b, 7.38, s, 1.18); for (const z of [-.7, .7]) wiper(b, S.fx(2.4) + .03, 2.32, z, s, .02); for (const z of [-1, 1]) { for (const x of [4.28, 5.62]) rail(b, [s * x, 1.1, z * 1.8], [s * x, 2.4, z * 1.8]); box(b, DK, 1.1, .05, .3, s * 4.95, .5, z * 1.55); box(b, DK, .05, .4, .1, s * 4.95, .7, z * 1.5); } }
  box(b, DK, 14, .22, 2.6, 0, .85, 0); box(b, M('#3a3835', .85), 3, .6, 2.2, .3, .6, 0); for (const z of [-1, 1]) { box(b, M('#4a4743', .85), 1.4, .5, .3, -2.4, .62, z * 1.2); cyl(b, M('#4a4743', .8), .22, .22, 1.8, 2.6, .62, z * 1.1, 0, 0, PI / 2, 14); }
  const w = S.fx(1.9, 1.1) + .08; return finish(b, { half: 8.05, bp: 4.6, bog: [-4.6, 4.6].map(x => [x, bogie('axle', 0, .48)]), lamp: { w: [[w, 1.88, -1.1, .165], [w, 1.88, 1.1, .165], [S.fx(3.42) + .08, 3.44, 0, .14]], r: [[S.fx(1.5, 1.25) + .07, 1.5, -1.25, .09], [S.fx(1.5, 1.25) + .07, 1.5, 1.25, .09]] }, cab: [6.2, 2.85, .55, 2], mats: [side, front] });
}
L.orchestrion = v => m810(v, false);
function fox(v, back) { // jeden článek RegioFoxe; čelo na +x
  const c = [{ a: '#1b3a80', b: '#3f8fd0', w: '#e3e7ea' }, { a: '#8e1f24', b: '#c5363a', w: '#e8e6e0' }][v], b = new THREE.Group(), yG = 4.0, X = 12.0;
  const cap = [[.55, 1.62, X - .15, .55], [1.1, 1.7, X, .8], [1.9, 1.72, X - .05, .95], [2.4, 1.7, X - .35, 1.0], [3.4, 1.64, X - 1.3, .85], [yG, 1.56, X - 1.95, .6], [yG + .22, 1.36, X - 2.4, .45], [yG + .42, .85, X - 2.95, .25], [yG + .46, 0, X - 3.3, 0]], LX = X;
  // zadní konec je rovný: stejná délka na -x
  const P = painter(-LX, LX, .55, yG, PPC()); P.band(yG, .55, c.w).band(3.75, 2.2, c.b).band(1.0, .55, '#33383e').shape([[8.7, 4.05], [12.2, 4.05], [12.2, 1.35], [10.2, 1.35], [8.2, 2.2]], c.a).band(1.35, 1.0, c.a);
  for (const x of [-10.9, -8.6, -6.3, -1.6, .7, 3.0, 7.6]) P.win(x, 3.5, 1.95, 1.05, { frame: '#101417', fw: .06, rad: .08, lit: '#ffe0a3', inner: () => { for (const d of [.3, 1.15]) P.rect(x + d, 2.85, .4, .5, '#2f5f9b'); } }); P.win(9.75, 3.45, .8, .8, { frame: '#101417', fw: .04, rad: .1 });
  for (const x of [-4.1, 5.35]) { P.rect(x, 3.72, 1.9, 2.9, c.a).box(x, 3.72, 1.9, 2.9, .05).line([[x + .95, 3.72], [x + .95, .85]]); for (const e of [.18, 1.12]) P.win(x + e, 3.5, .6, 1.95, { frame: '#101417', fw: .03, rad: .08, lit: '#ffe0a3' }); }
  P.text('847 012', -9.5, 1.6, .24, '#3a3f45').text('2', 4.9, 1.75, .3, '#3a3f45').dirt(.4, .65); const side = P.mat(), cp = cap.map(r => r.slice());
  const front = frontMat(1.72, .55, yG, Q => { Q.band(yG, .55, c.a).shape([[-1.72, 1.75], [1.72, 1.75], [1.72, 1.0], [-1.72, 1.0]], c.w).band(1.0, .55, '#33383e'); Q.win(-1.36, 3.86, 2.72, 1.42, { frame: '#0c0e10', fw: .16, rad: .25 }); Q.text('847 012', 0, 2.1, .2, '#e8ecef').dirt(.3, .7); });
  const S3 = (i0, i1) => { const o = []; for (let i = i0; i < i1; i++) for (let k = 0; k < 3; k++) o.push(cap[i].map((q, j) => lerp(q, cap[i + 1][j], k / 3))); o.push(cap[i1]); return o; }, rf = M('#8b9196', .7), HB = 12.1;
  for (const [i0, i1, sm, fm] of [[0, 5, side, front], [5, 8, rf, M(c.a, .45)]]) { const q = S3(i0, i1), N = q.length - 1; for (const s of [-1, 1]) add(b, grid(10, N, (u, t) => { const r = q[Math.round(t * N)], x = lerp(-HB, r[2], u); return [x, r[0], s * r[1], s > 0 ? (x + LX) / (2 * LX) : (x + LX) / (2 * LX), (r[0] - .55) / (yG - .55)]; }), sm); add(b, grid(16, N, (u, t) => { const r = q[Math.round(t * N)], k = u * 2 - 1; return [r[2] + r[3] * (1 - Math.pow(Math.abs(k), 2.4)), r[0], k * r[1], .5 - k * r[1] / 3.44, (r[0] - .55) / (yG - .55)]; }), fm); }
  add(b, extr([[-1.6, .6], [1.6, .6], [1.62, 3.9], [1.3, 4.25], [-1.3, 4.25], [-1.62, 3.9]], .05), M('#50565c', .8), -HB, 0, 0, 0, PI / 2, 0); box(b, M('#26292c', .95), .6, 3.3, 2.7, -HB - .25, 2.35, 0); for (let k = 0; k < 4; k++) box(b, M('#3a3e42', .95), .05, 3.45, 2.85, -HB - .05 - k * .13, 2.35, 0);
  for (const [x, w] of [[-8, 3.4], [-2.5, 4], [4, 3.4]]) { box(b, M('#7b8186', .6, .2), w, .32, 1.8, x, 4.52, 0); for (let k = 0; k < w / .25 - 1; k++) box(b, DK, .1, .02, 1.5, x - w / 2 + .25 + k * .25, 4.69, 0); } horns(b, 8.4, 4.5, .4, 1, DK);
  for (const z of [-1, 1]) { const q = new THREE.Group(); q.position.set(X + .28, 1.98, z * 1.2); q.rotation.y = -z * .62; b.add(q); box(q, M('#101417', .15), .1, .28, .8, 0, 0, 0, 0, 0, .1); for (const d of [-.22, .02]) cyl(q, LENS, .1, .1, .08, .05, 0, z * d, 0, 0, PI / 2, 12); cyl(q, RLENS, .07, .07, .08, .05, 0, z * .27, 0, 0, PI / 2, 12); } box(b, DK, .5, .3, .4, X + 1, .95, 0); plough(b, X + .55, 1, M('#33383e', .8));
  box(b, M('#2f3337', .85), 23, .3, 2.7, 0, .75, 0); for (const x of [-3, .5, 3.2]) box(b, M('#41464b', .85), 2, .5, 2.8, x, .62, 0);
  const o = finish(b, { half: 12.6, bp: 8.2, bog: [-8.2, 8.2].map(x => [x, bogie('coach', 2.6, .5, '#3a3e42')]), lamp: { w: [[X + .42, 1.98, -1.04, .13], [X + .42, 1.98, 1.04, .13], [X - .95, 3.98, 0, .1]], r: [[X + .24, 1.98, -1.4, .09], [X + .24, 1.98, 1.4, .09]] }, cab: [X - 2.6, 3.2, 0, 1], mats: [side, front] });
  if (back) { const g = new THREE.Group(), inn = new THREE.Group(); while (o.g.children.length) inn.add(o.g.children[0]); inn.rotation.y = PI; g.add(inn); o.g = g; o.ends = [o.ends[1], o.ends[0]]; o.bo = [o.bo[1], o.bo[0]]; o.flip = true; } return o;
}
L.regiofox = v => fox(v, false);

/* ---------- vozy ---------- */
const K = {};
K.osobni = v => {
  const c = [{ a: '#2f69ad', b: '#dfe4e6', l: '#1b3b73', ro: '#8f9598', t: '#f1f3f3' }, { a: '#31492f', b: '#31492f', l: '#d6c68c', ro: '#6c6d66', t: '#e6dcae' }][v], b = new THREE.Group(), yG = 3.62, X = 13.55;
  const rows = [[.88, 1.58, X, 0], [1.1, 1.64, X, 0], [yG, 1.64, X, 0], [yG + .32, 1.54, X, 0], [yG + .62, 1.28, X, 0], [yG + .85, .85, X, 0], [yG + .96, .4, X, 0], [yG + .98, 0, X, 0]];
  const side = sidePair(X, .88, yG, P => { P.band(yG, .88, c.a).band(3.36, 2.1, c.b); if (v) P.band(1.98, 1.93, c.l).band(1.3, 1.26, c.l); else P.band(2.1, 1.98, c.l);
    for (let i = 0; i < 10; i++) { const x = -10.05 + i * 2.06; P.win(x, 3.22, 1.42, 1.0, { frame: '#b9b6ac', fw: .04, rad: .07, lit: '#ffd99a', curtain: 'rgba(205,190,150,.7)', inner: () => { P.rect(x + .28, 2.6, .34, .5, '#6d3a30').rect(x + .8, 2.6, .34, .5, '#6d3a30'); } }).line([[x, 2.92], [x + 1.42, 2.92]], '#a9a69c', .03); }
    for (const s of [-1, 1]) { const d = s > 0 ? 11.35 : -12.75; P.box(d, 3.42, 1.4, 2.5, .05).line([[d + .7, 3.42], [d + .7, .9]]); for (const e of [.14, .82]) P.win(d + e, 3.18, .44, .95, { frame: '#b9b6ac', fw: .025, rad: .05, lit: '#ffd99a' }); P.text('2', s * 10.82, 1.65, .36, c.t); }
    P.text('50 54 20-29 118-4', -6, 1.6, .18, c.t, { wt: 400 }).text('Bdt', 6, 1.6, .2, c.t).rivets(-13.4, 13.4, 1.0).dirt(.7, .6); });
  const end = M(c.a, .7); shell(b, rows, 2, { side, front: end, roof: M(c.ro, .8, .1), roofF: end });
  for (let x = -12; x < 12.6; x += 1.5) box(b, M(c.ro, .85), .035, .02, 2.3, x, yG + .86, 0); for (let x = -11; x <= 11; x += 2.75) cyl(b, M(c.ro, .8), .16, .2, .14, x, yG + 1.02, 0);
  for (const s of [-1, 1]) { box(b, M('#1d1c1b', .95), .45, 2.7, 1.35, s * (X + .2), 2.35, 0); box(b, M('#8c8980', .6, .2), .05, 2.3, .9, s * (X + .43), 2.3, 0); box(b, M('#23303a', .15), .03, .8, .5, s * (X + .46), 2.9, 0); bufs(b, X - .12, s); for (const z of [-1, 1]) { rail(b, [s * (X + .06), 1.2, z * 1.35], [s * (X + .06), 2.6, z * 1.35]); for (const x of [11.25, 12.85]) rail(b, [s * x, 1.2, z * 1.7], [s * x, 2.7, z * 1.7]); for (const y of [.42, .72]) box(b, DK, 1.4, .05, .3, s * 12.05, y, z * 1.5); } }
  box(b, DK, 26.6, .26, 2.6, 0, .9, 0); box(b, M('#3b3732', .85), 3.2, .65, 2.1, -2.6, .56, 0); box(b, M('#3b3732', .85), 1.9, .55, 2.3, 2.4, .6, 0); for (const z of [-.6, .6]) cyl(b, M('#4a453f', .8), .28, .28, 2.4, 5.2, .6, z, 0, 0, PI / 2, 14);
  return finish(b, { half: 14.1, bp: 9.85, bog: [-9.85, 9.85].map(x => [x, bogie('coach', 2.87, .53)]), lamp: { w: [], r: [[X + .1, 3.35, -1.3, .11], [X + .1, 3.35, 1.3, .11]] }, mats: [side] });
};
K.privesny = v => m810(v, true);
function flat(half, X, b, col, deck = 1.42) { box(b, M(col, .85), X * 2, .3, 2.9, 0, deck - .2, 0); box(b, M('#2f2d2b', .85), X * 1.7, .3, .7, 0, deck - .45, 0); for (const z of [-1, 1]) box(b, M(col, .85), X * 2, .34, .1, 0, deck - .25, z * 1.45); for (const s of [-1, 1]) { bufs(b, half - .78, s); for (const z of [-1, 1]) box(b, DK, .4, .04, .25, s * (X - .4), .5, z * 1.4); } }
const cargoTex = (X, y0, y1, fn) => sidePair(X, y0, y1, fn);
K.cisterna = v => { const b = new THREE.Group(), X = 6.6, col = ['#d9d7cf', '#3c3b39'][v], y = 2.85, r = 1.42; flat(7.35, X, b, '#4a4743'); const m = (() => { const P = painter(0, 11.4, 0, 8.9, PPC() * .55); P.band(8.9, 0, col); for (const q of [2.2, 6.7]) { P.rect(3.4, q + .7, 4.6, 1.2, v ? '#b5402c' : '#e08a24').text(v ? 'NAFTA' : 'BENZÍN', 5.7, q + .1, .7, '#fff').rect(9.2, q + .4, .8, .6, '#e98a1d').text('33', 9.6, q + .24, .3, '#111'); } for (let i = 1; i < 5; i++) P.line([[i * 2.28, 0], [i * 2.28, 8.9]], 'rgba(0,0,0,.25)', .03); P.rect(5.1, 5, 1.1, 1.3, 'rgba(40,32,24,.35)').rect(5.1, .6, 1.1, 1, 'rgba(40,32,24,.35)').dirt(.5, .2); return P.mat(.12); })();
  const t = new THREE.CylinderGeometry(r, r, 11.4, 36, 1, true); t.rotateZ(PI / 2); { const p = t.attributes.position, u = t.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getY(i)); u.setXY(i, (p.getX(i) * (a >= 0 ? 1 : -1) + 5.7) / 11.4, 1 - Math.abs(a) / PI / 2); } } add(b, t, m, 0, y, 0);
  for (const s of [-1, 1]) { const e = new THREE.SphereGeometry(r, 28, 12, 0, PI * 2, 0, PI / 2); e.scale(1, .3, 1); add(b, e, M(col, .6, .1), s * 5.7, y, 0, 0, 0, -s * PI / 2); box(b, M('#4a4743', .85), .5, .9, 2.4, s * 4.4, 1.75, 0); rail(b, [s * 6.3, 1.4, 1.2], [s * 6.3, 3.2, 1.2]); rail(b, [s * 6.3, 1.4, -1.2], [s * 6.3, 3.2, -1.2]); rail(b, [s * 6.3, 3.2, -1.2], [s * 6.3, 3.2, 1.2]); } cyl(b, M('#8d8b84', .6, .2), .42, .42, .3, 0, 4.36, 0, 0, 0, 0, 18); box(b, M('#77756e', .7, .2), 4.6, .05, .8, 0, 4.32, 0); for (const z of [-.42, .42]) rail(b, [-2.2, 4.7, z], [2.2, 4.7, z]); for (const x of [-.9, -.55]) rail(b, [x, 1.4, 1.5], [x, 4.3, .9]); for (let k = 0; k < 8; k++) rail(b, [-.9, 1.6 + k * .34, 1.48 - k * .07], [-.55, 1.6 + k * .34, 1.48 - k * .07]);
  return finish(b, { half: 7.35, bp: 4.3, bog: [-4.3, 4.3].map(x => [x, bogie('y25', 2.07, .53)]), mats: [] }); };
K.uhelny = v => { const b = new THREE.Group(), X = 7.35, col = ['#6b3a2b', '#3f5a4a'][v], y0 = 1.35, y1 = 3.7; flat(8.05, X, b, col, 1.5);
  const side = cargoTex(X, y0, y1, P => { P.band(y1, y0, col); for (let i = 0; i <= 9; i++) { const x = -X + i * X * 2 / 9; P.rect(x - .09, y1, .18, 2.4, 'rgba(255,255,255,.1)').rect(x + .09, y1, .05, 2.4, 'rgba(0,0,0,.4)'); } for (const x of [-4.1, -.82, 2.45]) P.box(x, 3.2, 1.6, 1.75, .03, 'rgba(0,0,0,.5)'); P.text('Eas', -6.4, 2.9, .3, '#e9e4d6').text('31 54 595 1 042-7', -5.4, 2.4, .15, '#e9e4d6', { wt: 400 }).text('27 t', 6.3, 2.4, .2, '#e9e4d6', { wt: 400 }).dirt(1.6, .1); });
  for (const s of [-1, 1]) { add(b, grid(1, 1, (u, t) => [lerp(-X, X, u), lerp(y0, y1, t), s * 1.6, s > 0 ? u : 1 - u, t]), side); add(b, grid(1, 1, (u, t) => [lerp(-X, X, u), lerp(y0, y1, t), s * 1.52]), M('#4a3a30', .95)); box(b, M(col, .8), X * 2 + .1, .12, .2, 0, y1, s * 1.57); for (let i = 0; i <= 9; i++) box(b, M(col, .85), .13, y1 - y0, .1, -X + i * X * 2 / 9, (y0 + y1) / 2, s * 1.65); box(b, M(col, .85), .1, y1 - y0, 3.2, s * X, (y0 + y1) / 2, 0); box(b, M(col, .8), .2, .12, 3.3, s * X, y1, 0); for (const z of [-.8, 0, .8]) box(b, M(col, .85), .1, y1 - y0, .12, s * (X + .08), (y0 + y1) / 2, z); }
  add(b, grid(44, 12, (u, t) => { const x = lerp(-X + .06, X - .06, u), z = lerp(-1.5, 1.5, t), e = Math.min(1, (X - Math.abs(x)) / 1.2) * Math.cos(z / 1.5 * 1.2); return [x, 3.05 + e * (.55 + .28 * Math.sin(x * 1.7)) + R() * .16, z]; }), M('#1a1918', .75)); const cg = new THREE.DodecahedronGeometry(.14); for (let i = 0; i < 120; i++) { const x = rr(-6.6, 6.6), z = rr(-1.1, 1.1); add(b, cg, M(pick(['#201f1e', '#141313', '#2a2826']), .6), x, 3.05 + Math.min(1, (X - Math.abs(x)) / 1.2) * Math.cos(z / 1.5 * 1.2) * (.55 + .28 * Math.sin(x * 1.7)) + .13, z, R() * 3, R() * 3); }
  return finish(b, { half: 8.05, bp: 5.0, bog: [-5, 5].map(x => [x, bogie('y25', 2.07, .53)]), mats: [side] }); };
K.kryty = v => { const b = new THREE.Group(), X = 7.4, col = ['#7a4532', '#b9bdbd'][v], yG = 3.75; flat(8.05, X, b, '#3d3a37', 1.4);
  const side = cargoTex(X, 1.3, yG, P => { P.band(yG, 1.3, col); if (v) { for (let i = 0; i < 74; i++) P.rect(-X + i * .2, yG, .05, 2.5, 'rgba(0,0,0,.18)'); P.rect(-X, 2.9, X * 2, .55, '#2f6fae').text('ZBOŽÍ PO KOLEJI', 0, 2.62, .34, '#fff'); } else for (let i = 0; i < 40; i++) P.rect(-X, yG - i * .17, X * 2, .025, 'rgba(0,0,0,.35)'); P.box(-1.6, 3.65, 3.2, 2.25, .03, 'rgba(0,0,0,.6)', .04).line([[0, 3.65], [0, 1.4]], 'rgba(0,0,0,.6)', .03); for (const x of [-6.4, 4.9]) P.grille(x, 3.5, 1.5, .45, v ? '#8d9292' : '#54301f', .1); for (const x of [-4.4, -2.9, 2.9, 4.4]) P.rect(x, yG, .12, 2.5, 'rgba(0,0,0,.22)'); P.text('Gbs', -5.6, 2.2, .32, '#efe9da').text('21 54 150 7 318-2', -5, 1.75, .16, '#efe9da', { wt: 400 }).dirt(1.1, .3); });
  shell(b, [[1.3, 1.6, X, 0], [yG, 1.6, X, 0], [yG + .35, 1.42, X, 0], [yG + .62, .95, X, 0], [yG + .72, .4, X, 0], [yG + .74, 0, X, 0]], 1, { side, front: M(col, .85), roof: M(v ? '#8f9494' : '#5b5953', .8), roofF: M(col, .85) }); for (let x = -6.6; x <= 6.7; x += 1.1) box(b, M('#4c4a45', .85), .05, .03, 1.9, x, yG + .69, 0); for (const z of [-1, 1]) { box(b, DK, 6.6, .08, .1, 0, 3.72, z * 1.66); box(b, DK, 6.6, .08, .1, 0, 1.42, z * 1.66); rail(b, [.3, 2.1, z * 1.68], [.3, 3, z * 1.68]); }
  return finish(b, { half: 8.05, bp: 4.6, bog: [-4.6, 4.6].map(x => [x, bogie('axle', 0, .55)]), mats: [side] }); };
K.klady = v => { const b = new THREE.Group(), X = 8.6, col = ['#5a6a4a', '#7a3b2c'][v]; flat(9.3, X, b, col, 1.5); box(b, M('#6e5a45', .95), X * 2, .06, 2.8, 0, 1.43, 0); for (let i = 0; i < 7; i++) for (const z of [-1, 1]) box(b, M('#34332f', .8), .16, 2.35, .14, -7.6 + i * 2.53, 2.6, z * 1.5); for (const s of [-1, 1]) box(b, M(col, .85), .1, 1, 2.9, s * X, 1.95, 0);
  const ring = tex(canvas(128, 128, g => { g.fillStyle = '#c9a36d'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8f6a3c'; for (let r = 6; r < 60; r += 6) { g.lineWidth = 1.5; g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } g.strokeStyle = '#4a3423'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 61, 0, 7); g.stroke(); })), rm = new THREE.MeshStandardMaterial({ map: ring, roughness: .95 }); for (const [x0, len] of [[-4.2, 7.6], [4.2, 7.6]]) for (let row = 0; row < 5; row++) for (let i = 0; i < 6 - (row > 3 ? 1 : 0); i++) { const r = rr(.2, .26), z = -1.22 + i * .49 + (row % 2) * .2, y = 1.72 + row * .43; if (Math.abs(z) > 1.36) continue; const l = len * rr(.92, 1); const m = add(b, new THREE.CylinderGeometry(r, r * rr(.85, 1), l, 9, 1, true), M(pick(['#6d5138', '#7b5f42', '#5a432f', '#846a4b']), .98), x0, y, z, 0, 0, PI / 2); for (const s of [-1, 1]) add(b, new THREE.CircleGeometry(r * .95, 10), rm, x0 + s * l / 2, y, z, 0, s * PI / 2, 0); }
  return finish(b, { half: 9.3, bp: 6.2, bog: [-6.2, 6.2].map(x => [x, bogie('y25', 2.07, .53)]), mats: [] }); };
K.kontejner = v => { const b = new THREE.Group(), X = 8.7, list = [[['#a8402c', 'VLTAVA'], ['#2f5f94', 'SÁZAVA']], [['#3f7a52', 'BEROUNKA'], ['#d08a2a', 'OTAVA']]][v]; flat(9.4, X, b, '#5f6469', 1.4); list.forEach(([col, name], i) => { const L2 = 3.95, x0 = i ? 4.25 : -4.25, P = painter(-L2, L2, 0, 2.95, PPC() * .8); P.band(2.95, 0, col); for (let x = -L2 + .1; x < L2; x += .17) P.rect(x, 2.85, .06, 2.7, 'rgba(0,0,0,.24)').rect(x + .07, 2.85, .03, 2.7, 'rgba(255,255,255,.14)'); P.rect(-2.2, 2.05, 4.4, .8, col).text(name, 0, 1.65, .62, '#f3efe4').text('CZKU 204 118 7', 2.5, 2.55, .2, '#f3efe4', { wt: 400 }).dirt(.8, .4); const m = P.mat(); for (const s of [-1, 1]) add(b, grid(1, 1, (u, t) => [x0 + lerp(-L2, L2, u), 1.48 + 2.95 * t, s * 1.4, s > 0 ? u : 1 - u, t]), m); box(b, M(col, .75), L2 * 2, .05, 2.8, x0, 4.44, 0); for (const s of [-1, 1]) { box(b, M(col, .75), .06, 2.95, 2.8, x0 + s * L2, 2.95, 0); for (const z of [-.75, -.3, .3, .75]) rail(b, [x0 + s * (L2 + .06), 1.6, z], [x0 + s * (L2 + .06), 4.3, z]); for (const z of [-1, 1]) box(b, M(col, .7), .14, 3, .14, x0 + s * L2, 2.97, z * 1.36); } for (let k = -7; k < 8; k++) box(b, M(col, .85), .1, .03, 2.6, x0 + k * .5, 4.47, 0); });
  return finish(b, { half: 9.4, bp: 6.4, bog: [-6.4, 6.4].map(x => [x, bogie('y25', 2.07, .53)]), mats: [] }); };
export function carGeo(q, col) { const P = [[-2.3, .35], [-2.35, .85], [-2.15, 1.02], [-1.35, 1.08], [-.85, 1.58], [.55, 1.6], [1.2, 1.1], [2.15, .95], [2.32, .7], [2.3, .35]]; add(q, extr(P, 1.6, { bevelEnabled: true, bevelSize: .1, bevelThickness: .12, bevelSegments: 2 }), M(col, .28, .25), 0, 0, -.8); add(q, extr([[-1.2, 1.1], [-.78, 1.5], [.5, 1.52], [1.02, 1.12]], 1.92), M('#1d272b', .12, .3), 0, .01, -.96); box(q, M('#1d272b', .12, .3), .04, .62, 1.45, .98, 1.38, 0, 0, 0, .92); for (const wx of [-1.4, 1.42]) for (const s of [-1, 1]) { cyl(q, M('#191919', .9), .36, .36, .24, wx, .36, s * .86, PI / 2); cyl(q, M('#a7abad', .4, .7), .2, .2, .26, wx, .36, s * .86, PI / 2, 0, 0, 10); } for (const s of [-1, 1]) { box(q, M('#f1ecd9', .3), .06, .18, .36, 2.38, .76, s * .6); box(q, M('#97231b', .4), .06, .2, .3, -2.42, .82, s * .62); } }
K.automobily = v => { const b = new THREE.Group(), X = 8.9, col = ['#3f6f95', '#a03a2c'][v]; flat(9.55, X, b, col, 1.3); for (const z of [-1, 1]) { box(b, M(col, .8), X * 2, .16, .1, 0, 3.02, z * 1.5); box(b, M(col, .8), X * 2, .05, .06, 0, 3.6, z * 1.52); for (let i = 0; i <= 8; i++) { const x = -X + .1 + i * (X * 2 - .2) / 8; box(b, M(col, .8), .14, 1.75, .1, x, 2.1, z * 1.5); box(b, M(col, .8), .06, .6, .06, x, 3.3, z * 1.52); } for (let i = 0; i < 8; i += 2) beam(b, M(col, .8), V(-X + .1 + i * 2.2, 1.35, z * 1.5), V(-X + 2.3 + i * 2.2, 2.95, z * 1.5), .06); } box(b, M('#6b6f71', .7, .3), X * 2, .08, 2.9, 0, 2.98, 0); const cc = ['#c9ccd0', '#8a1f1c', '#22488a', '#e4e2da', '#2f3a36', '#b98a2c', '#5b5f63']; for (const y of [1.36, 3.03]) for (let i = 0; i < 3; i++) { const q = new THREE.Group(); q.position.set(-5.9 + i * 5.9, y, 0); q.scale.set(1, .86, 1); b.add(q); carGeo(q, cc[(i + (y > 2 ? 3 : 0) + v * 2) % 7]); }
  return finish(b, { half: 9.55, bp: 5.6, bog: [-5.6, 5.6].map(x => [x, bogie('axle', 0, .5)]), mats: [] }); };

export const LOCOS = {
  brejlovec: { n: '754 Brejlovec', s: 'motorová, 100 km/h', v: ['Zelenošedý', 'ČSD červený'], max: 100, snd: 'diesel' },
  bardotka: { n: '749 Bardotka', s: 'motorová, 100 km/h', v: ['Oranžový s krémovou', 'ČSD červený'], max: 100, snd: 'diesel' },
  eso: { n: '362 Eso', s: 'elektrická, 140 km/h', v: ['Modrobílý', 'ČSD zelenobéžový'], max: 140, snd: 'elektro' },
  banan: { n: '150 Banán', s: 'elektrická, 140 km/h', v: ['Krémovozelený', 'Modrobílý'], max: 140, snd: 'elektro' },
  zatopek: { n: '380 Emil Zátopek', s: 'elektrická, 160 km/h', v: ['Modrostříbrný', 'Světlý'], max: 160, snd: 'elektro' },
  vectron: { n: '383 nákladní', s: 'elektrická, 160 km/h', v: ['Modrý', 'Bíločervený'], max: 160, snd: 'elektro' },
  orchestrion: { n: '810 Orchestrion', s: 'motorový vůz, 80 km/h', v: ['ČSD červenokrémový', 'Modrobílý'], max: 80, snd: 'diesel' },
  regiofox: { n: '847 RegioFox', s: 'motorová jednotka, 120 km/h', v: ['Modrobílý', 'Červenobílý'], max: 120, snd: 'diesel', unit: true }
};
export const WAGONS = {
  osobni: { n: 'Osobní vůz', v: ['Modrobílý', 'Zelený'] }, privesny: { n: 'Přívěsný vůz', v: ['Červenokrémový', 'Modrobílý'] }, cisterna: { n: 'Cisterna', v: ['Světlá', 'Tmavá'] }, uhelny: { n: 'Uhelný vůz', v: ['Hnědý', 'Zelený'] },
  kryty: { n: 'Krytý vůz', v: ['Hnědý', 'Šedý'] }, klady: { n: 'Vůz s kládami', v: ['Zelený', 'Hnědý'] }, kontejner: { n: 'Kontejnery', v: ['Červený a modrý', 'Zelený a oranžový'] }, automobily: { n: 'Vůz s automobily', v: ['Modrý', 'Červený'] }
};
export const HALF = { brejlovec: 9.5, bardotka: 9.5, eso: 9.65, banan: 9.6, zatopek: 10.35, vectron: 10.9, orchestrion: 8.05, regiofox: 12.6, osobni: 14.1, privesny: 8.05, cisterna: 7.35, uhelny: 8.05, kryty: 8.05, klady: 9.3, kontejner: 9.4, automobily: 9.55 };
const cache = {};
function clone(o) { const g = new THREE.Group(), map = new Map(); const cp = n => { const m = n.clone(false); map.set(n, m); n.children.forEach(c => m.add(cp(c))); return m; }; o.g.children.forEach(c => g.add(cp(c))); const f = n => map.get(n); const r = { ...o, g, body: f(o.body), bo: o.bo.map(f), ends: o.ends.map(e => ({ white: f(e.white), red: f(e.red) })) }; r.pan = o.pan.map(p => { const q = f(p); q.userData = { set: u => { q.children[0].visible = u; q.children[1].visible = !u; } }; return q; }); return r; }
export function vehicle(type, v = 0) { const k = type + v; if (!cache[k]) cache[k] = type === 'regiofox2' ? fox(v, true) : (L[type] || K[type])(v); return clone(cache[k]); }
export const parts = t => { const l = [[t.loco, t.v]]; if (LOCOS[t.loco].unit) l.push(['regiofox2', t.v]); return l.concat(t.cars || []); };
export const trainLen = t => parts(t).reduce((a, [k]) => a + 2 * HALF[k === 'regiofox2' ? 'regiofox' : k], 0);
