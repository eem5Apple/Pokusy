// Modely strojů. Vozidlo míří na +x, y nahoru, pravý bok +z. Rozměry v metrech.
const BLK = M('#17191b', .62), BLK2 = M('#0d0e0f', .85), RUB = M('#1a1a1b', .95), GRY = M('#4b4f52', .55), STL = M('#c9cdd0', .3, .8), CHR = M('#e6e8ea', .2, .9), WHT = M('#e9e7e0', .4);
const lampMat = (c, e = c) => new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: .12, roughness: .25 });

/* ---------- kolo ---------- */
const lathe = (pts, n = 36) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); g.rotateX(PI / 2); return g; };
function wheelGeo(r = .56, dual = false, front = false) {
  const g = new THREE.Group(), w = .16;
  const tyre = z => {
    add(g, lathe([[.31, -w * .8], [.35, -w], [r * .9, -w * 1.03], [r * .965, -w * .92], [r * .98, -w * .7], [r * .98, w * .7], [r * .965, w * .92], [r * .9, w * 1.03], [.35, w], [.31, w * .8]].map(p => [p[0], p[1]])), RUB, 0, 0, z);
    const n = 30; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * 2 * PI, m = box(g, BLK2, .045, .075, .13, Math.cos(a) * r * .985, Math.sin(a) * r * .985, z + s * .083); m.rotation.set(0, 0, a); m.rotateX(s * .3); }
    for (let i = 0; i < 15; i++) { const a = i / 15 * 2 * PI, m = box(g, BLK2, .05, .06, .05, Math.cos(a) * r * .98, Math.sin(a) * r * .98, z); m.rotation.z = a; }
  };
  tyre(0); if (dual) tyre(-.36);
  if (front) { add(g, lathe([[.315, .13], [.305, .165], [.285, .15], [.265, .1], [.23, .09], [.19, .13], [0, .13]]), WHT); czl(g, BLK, .165, .1, 0, 0, .16, 20); czl(g, BLK, .085, .06, 0, 0, .23, 14); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; czl(g, BLK2, .017, .03, Math.cos(a) * .135, Math.sin(a) * .135, .215, 6); } }
  else { add(g, lathe([[.315, .13], [.305, .16], [.285, .14], [.27, .04], [.255, -.06], [.12, -.08], [0, -.08]]), WHT); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; czl(g, BLK, .035, .006, Math.cos(a) * .2, Math.sin(a) * .2, -.07, 10); } czl(g, BLK, .1, .16, 0, 0, -.02, 18); czl(g, GRY, .05, .03, 0, 0, .07, 12); }
  return bake(g);
}
/* ---------- hydraulický válec ---------- */
class Ram {
  constructor(par, r, len, body, z = 0) {
    this.z = z; const a = new THREE.Group(); cxl(a, body, r, len, len / 2, 0, 0); cxl(a, BLK, r * 1.18, .1, len - .05, 0, 0); czl(a, BLK, r * .9, r * 2.3, 0, 0, 0);
    this.a = bake(a); const b = new THREE.Group(); cxl(b, CHR, r * .55, len, len / 2, 0, 0); czl(b, BLK, r * .85, r * 2.3, 0, 0, 0); this.b = bake(b); par.add(this.a, this.b);
  }
  set(ax, ay, bx, by) { // v rovině x-y nadřazené skupiny
    this.a.position.set(ax, ay, this.z); this.b.position.set(bx, by, this.z); const t = Math.atan2(by - ay, bx - ax); this.a.rotation.z = t; this.b.rotation.z = t + PI;
  }
}
/* ---------- Tatra 815 S1 6x6 ---------- */
function buildTatra() {
  const RED = M('#b8141a', .3, .02), RED2 = M('#a01015', .36, .02), root = new THREE.Group(), g = new THREE.Group();
  const head = lampMat('#fff6df'), tail = lampMat('#b3130f', '#ff2015'), amber = lampMat('#ff8a1c', '#ff7a00');
  // rám, páteřová roura, polonápravy
  bx(g, BLK, -3.1, 3.3, .86, 1.1, -.46, -.36, .01); bx(g, BLK, -3.1, 3.3, .86, 1.1, .36, .46, .01); for (const x of [-3.0, -1.7, -.2, 1.2, 2.4]) bx(g, BLK, x, x + .12, .88, 1.06, -.4, .4, 0);
  cxl(g, BLK2, .14, 5.6, -.05, .62, 0); for (const x of [2.55, -1.05, -2.4]) { cxl(g, BLK, .24, .5, x, .62, 0); for (const s of [-1, 1]) { beam(g, BLK, V(x, .62, s * .15), V(x, .56, s * .95), .16); beam(g, BLK2, V(x + .15, .66, s * .3), V(x + .15, 1.0, s * .42), .09); } }
  // kabina
  const sec = (y, xr, xs, xf, w, wf) => [[xr, y, -w], [xs, y, -w], [xf, y, -wf], [xf, y, wf], [xs, y, w], [xr, y, w]];
  const s0 = sec(1.02, 1.9, 3.36, 3.68, 1.2, .96), s1 = sec(1.42, 1.87, 3.44, 3.79, 1.225, .985), s2 = sec(2.0, 1.86, 3.38, 3.72, 1.235, .99), s3 = sec(2.78, 1.9, 3.06, 3.36, 1.14, .9), s4 = sec(2.9, 1.95, 2.98, 3.24, 1.06, .84), s5 = sec(2.99, 2.1, 2.72, 2.95, .86, .7);
  loft(g, RED, [s0, s1, s2], false); loft(g, RED, [s3, s4, s5]);
  const q = (i, j) => [s2[i], s2[j], s3[j], s3[i]];
  // čelní sklo dělené, rohová okna, dveře, záda
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2), b0 = mid(s2[2], s2[3]), t0 = mid(s3[2], s3[3]);
  pane(g, [s2[2], b0, t0, s3[2]].reverse().map((_, i, a) => [a[3], a[2], a[1], a[0]][i]), RED, [.03, .015, .05, .06], .05); pane(g, [b0, s2[3], s3[3], t0], RED, [.015, .03, .05, .06], .05);
  pane(g, q(1, 2), RED, [.09, .03, .05, .07], .05); pane(g, q(3, 4), RED, [.03, .09, .05, .07], .05);
  pane(g, q(0, 1), RED, [.52, .1, .03, .09], .06); pane(g, q(4, 5), RED, [.1, .52, .03, .09], .06);
  pane(g, q(5, 0), RED, [.5, .5, .15, .2], .08);
  // spáry dveří, kliky
  for (const s of [-1, 1]) { const z = s * 1.232; for (const [x, y0, y1] of [[2.32, 1.12, 2.7], [3.3, 1.12, 2.05]]) { const m = beam(g, BLK2, V(x, y0, s * (y0 < 1.2 ? 1.208 : 1.23)), V(x, 1.98, s * 1.237), .012, .008); m.visible = true; } beam(g, BLK2, V(2.32, 1.12, s * 1.21), V(3.3, 1.12, s * 1.21), .008, .014); bx(g, BLK, 2.42, 2.6, 1.66, 1.74, z - .012, z + .012, .01); bx(g, CHR, 2.45, 2.57, 1.69, 1.715, z - .025, z + .025, .008); bx(g, amber, 2.0, 2.06, 1.2, 1.26, z - .02, z + .02, .01); }
  // žaluzie na čele, znak, stěrače
  for (let i = 0; i < 3; i++) { const y = 1.36 + i * .1; box(g, BLK2, .03, .058, .86, 3.785 - Math.abs(y - 1.42) * .06, y, 0); box(g, RED2, .05, .014, .88, 3.805 - Math.abs(y - 1.42) * .06, y + .035, 0); }
  box(g, BLK, .02, .05, .2, 3.745, 1.84, 0); for (const z of [-.72, .2]) { beam(g, BLK2, V(3.735, 1.98, z), V(3.63, 2.27, z + .5), .018, .02); beam(g, BLK2, V(3.66, 2.22, z + .32), V(3.62, 2.33, z + .66), .014, .02); }
  // střecha: prolisy a oranžová světla
  for (const z of [-.45, 0, .45]) box(g, RED2, .75, .025, .2, 2.42, 2.995, z); for (const z of [-.2, 0, .2]) { bx(g, amber, 3.02, 3.12, 2.95, 3.03, z - .05, z + .05, .02); }
  // nárazník, světla, rohové stupačky
  bx(g, BLK, 3.5, 3.92, .62, 1.0, -1.24, 1.24, .03); bx(g, BLK2, 3.9, 3.935, .8, .93, -.75, .75, .01); bx(g, BLK, 3.55, 3.8, .42, .64, -.72, .72, .03); bx(g, BLK, 2.95, 3.55, .82, 1.04, -1.23, 1.23, .02);
  for (const s of [-1, 1]) { cxl(g, CHR, .1, .04, 3.92, .83, s * .93, 20); cxl(g, head, .083, .05, 3.925, .83, s * .93, 20); cxl(g, amber, .05, .05, 3.922, .83, s * 1.12, 16); bx(g, BLK, 3.32, 3.66, .98, 1.5, s > 0 ? 1.12 : -1.26, s > 0 ? 1.26 : -1.12, .04); bx(g, BLK, 1.86, 2.02, .55, 1.04, s > 0 ? .75 : -1.22, s > 0 ? 1.22 : -.75, .02); bx(g, BLK, 1.96, 3.2, 1.0, 1.08, s > 0 ? .75 : -1.23, s > 0 ? 1.23 : -.75, .02);
    // zrcátka
    beam(g, BLK, V(3.32, 2.62, s * 1.15), V(3.42, 2.64, s * 1.4), .025); beam(g, BLK, V(3.38, 1.92, s * 1.22), V(3.42, 1.95, s * 1.4), .025); beam(g, BLK, V(3.42, 2.64, s * 1.4), V(3.42, 1.95, s * 1.4), .025); bx(g, BLK, 3.36, 3.42, 2.02, 2.5, s * 1.4 - .1, s * 1.4 + .1, .03); box(g, CHR, .005, .4, .15, 3.357, 2.26, s * 1.4); }
  bx(g, RED2, 3.55, 3.9, .7, .76, -.1, .1, .01);
  // interiér
  bx(g, BLK, 2.0, 3.5, 1.42, 1.5, -1.1, 1.1, 0); bx(g, BLK, 3.12, 3.5, 1.5, 2.02, -1.1, 1.1, .05); for (const z of [-.62, .62]) { bx(g, GRY, 2.15, 2.65, 1.5, 1.75, z - .26, z + .26, .05); bx(g, GRY, 2.08, 2.22, 1.72, 2.4, z - .25, z + .25, .05); }
  const sw = add(g, new THREE.TorusGeometry(.23, .018, 8, 28), BLK2, 3.02, 2.02, -.62); sw.rotation.set(0, PI / 2, 0); sw.rotateX(-.95); beam(g, BLK2, V(3.02, 2.02, -.62), V(3.25, 1.75, -.62), .05);
  // levý bok: rezerva, výfuk, vzduchojemy
  const spare = wheelGeo(.54); spare.position.set(1.62, 1.83, -.5); spare.rotation.y = PI / 2; bx(g, BLK, 1.55, 1.7, 1.08, 1.3, -1.0, .1, .02);
  cxl(g, STL, .16, .85, .72, .78, -.98, 20); for (const x of [.42, .72, 1.02]) cxl(g, CHR, .168, .035, x, .78, -.98, 20); hose(g, STL, [[1.15, .78, -.98], [1.35, .76, -1.0], [1.42, .62, -1.02], [1.3, .52, -1.06], [1.05, .5, -1.1]], .065); hose(g, STL, [[1.15, .82, -.95], [1.5, .9, -.8], [1.9, .85, -.5]], .05);
  cxl(g, BLK, .12, .72, .55, 1.07, -.86); cxl(g, BLK, .12, .72, .55, 1.07, -.6);
  // pravý bok: nádrž, baterie, filtr a sání
  bx(g, BLK, -.25, .45, .55, 1.12, .62, 1.18, .08); bx(g, BLK2, -.12, -.08, .54, 1.13, .61, 1.19, .02); bx(g, BLK2, .28, .32, .54, 1.13, .61, 1.19, .02); cyl(g, STL, .06, .06, .05, .1, 1.14, .9); bx(g, BLK, .6, 1.3, .62, 1.0, .62, 1.16, .03); for (let i = 0; i < 6; i++) box(g, BLK2, .02, .36, .02, .68 + i * .11, .81, 1.165);
  cyl(g, BLK, .2, .2, .62, 1.55, 1.5, .85); cyl(g, BLK2, .21, .21, .05, 1.55, 1.62, .85); hose(g, BLK, [[1.55, 1.8, .85], [1.6, 2.4, .9], [1.7, 2.95, .92], [1.95, 3.17, .86], [2.1, 3.18, .84]], .075); bx(g, BLK, 1.98, 2.4, 3.1, 3.24, .62, 1.08, .06);
  // záď: blatníky, zástěrky, světla
  for (const s of [-1, 1]) { const a = s > 0 ? .5 : -1.22, b = s > 0 ? 1.22 : -.5; box(g, BLK, .03, .72, .62, -3.12, .78, s * .9); bx(g, tail, -3.2, -3.14, .86, 1.0, s * .9 - .28, s * .9 - .02, .01); bx(g, amber, -3.2, -3.14, .86, 1.0, s * .9 + .02, s * .9 + .14, .01); }
  bx(g, BLK, -3.16, -3.06, .6, .78, -1.2, 1.2, .02); cxl(g, BLK2, .1, .16, -3.2, .92, 0);
  bx(g, BLK, -2.98, -2.62, 1.08, 1.3, -.52, .52, .02); czl(g, STL, .06, 1.15, -2.8, 1.28, 0);
  const body = bake(g); root.add(body, spare);
  // korba (otáčí se kolem zadního čepu)
  const bed = new THREE.Group(); bed.position.set(-2.8, 1.28, 0); const b = new THREE.Group(), X = x => x + 2.8, Y = y => y - 1.28;
  const fl = 1.44, top = 2.3, xR = -3.02, xF = 1.3, hb = .98, ht = 1.22;
  const wall = (pts, t = .05) => { // deska z obrysu ve 3D (4 body), tloušťka po normále
    const P = pts.map(p => V(X(p[0]), Y(p[1]), p[2])), n = P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize().multiplyScalar(t), p = []; const Q = P.map(a => a.clone().add(n)); const f = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d);
    f(P[0], P[1], P[2], P[3]); f(Q[3], Q[2], Q[1], Q[0]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f(P[j], P[i], Q[i], Q[j]); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(p.map(v => v), 3)); e.computeVertexNormals(); return add(b, e, RED);
  };
  wall([[xR, fl, -hb], [xR, fl, hb], [xF, fl, hb], [xF, fl, -hb]], -.05);
  for (const s of [-1, 1]) {
    wall([[xR - .1, fl, s * hb], [xF, fl, s * hb], [xF + .14, top, s * ht], [xR - .28, top, s * ht]], .045 * (s > 0 ? -1 : 1) * -1);
    beam(b, RED, V(X(xR - .28), Y(top), s * (ht + .02)), V(X(xF + .14), Y(top), s * (ht + .02)), .09, .07);
    for (let i = 0; i < 7; i++) { const x = lerp(xR + .05, xF - .02, i / 6); const m = beam(b, RED2, V(X(x), Y(fl - .02), s * (hb + .05)), V(X(x - .03 + (i - 3) * .03), Y(top - .03), s * (ht + .045)), .085, .07); }
    for (let i = 0; i < 4; i++) { const x = lerp(xR + .3, xF - .4, i / 3); xtr(b, RED2, [[-.05, 0], [.05, 0], [.05, -.16], [-.05, -.16]], .3, X(x), Y(fl - .03), s * .82, .01); }
    // sloupky zadního čela
    xtr(b, RED2, [[-.1, 0], [.08, 0], [.02, .3], [-.02, .34], [-.1, .32]], .07, X(xR - .26), Y(top - .02), s * (ht - .02), .01); czl(b, BLK, .035, .14, X(xR - .29), Y(top + .25), s * (ht - .02), 10);
    bx(b, BLK, .9, 5.0, .0, .12, s * .42 - .05, s * .42 + .05, .01);
  }
  // přední čelo a štít nad kabinou
  wall([[xF, fl, -hb], [xF, fl, hb], [xF + .14, top, ht], [xF + .14, top, -ht]], .05);
  wall([[xF + .14, top, -ht], [xF + .14, top, ht], [xF + .42, 2.98, 1.02], [xF + .42, 2.98, -1.02]], .05);
  wall([[xF + .42, 2.98, -1.02], [xF + .42, 2.98, 1.02], [xF + 1.08, 3.2, 1.0], [xF + 1.08, 3.2, -1.0]], .045);
  for (const z of [-.95, -.35, .35, .95]) { const a = [[X(xF + .16), Y(2.32)], [X(xF + .43), Y(2.98)], [X(xF + .92), Y(3.14)]]; xtr(b, RED2, a, .04, 0, 0, z, 0); } for (const y of [1.7, 2.0]) box(b, RED2, .05, .06, 2.05, X(xF + .11), Y(y), 0); for (const z of [-.7, 0, .7]) beam(b, RED2, V(X(xF + .06), Y(fl), z), V(X(xF + .2), Y(top), z), .07, .07);
  bed.add(bake(b));
  const gate = new THREE.Group(); gate.position.set(X(xR - .27), Y(top + .2), 0); const t = new THREE.Group(), gh = top + .2 - fl; { const lo = [.2, -gh], hi = [.02, -.2]; const sh = [[lo[0], lo[1]], [hi[0], hi[1]], [hi[0] - .05, hi[1]], [lo[0] - .05, lo[1]]]; xtr(t, RED, sh, 2.12, 0, 0, 0, .008); for (const z of [-1, -.6, -.2, .2, .6, 1]) xtr(t, RED2, sh.map(p => [p[0] - .06, p[1]]), .08, 0, 0, z, .005); beam(t, RED2, V(-.03, -.22, -1.08), V(-.03, -.22, 1.08), .09, .09); beam(t, RED2, V(.13, -gh + .04, -1.03), V(.13, -gh + .04, 1.03), .09, .09); for (const s of [-1, 1]) beam(t, RED2, V(0, 0, s * 1.1), V(0, -.3, s * 1.1), .06, .06); }
  const gb = bake(t); gb.children.forEach(m => { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) * lerp(.93, 1.13, clamp((a.getY(i) + gh) / (gh - .2), 0, 1))); }); gate.add(gb); bed.add(gate); root.add(bed);
  const ram = new Ram(root, .1, .85, STL); ram.a.renderOrder = 0;
  // kola
  const W = []; const wf = wheelGeo(.56, false, true), wd = wheelGeo(.56, true); const mk = (x, s, src, z) => { const h = new THREE.Group(), sp = src.clone(); h.position.set(x, .56, s * z); const f = new THREE.Group(); f.rotation.y = s > 0 ? 0 : PI; f.add(sp); h.add(f); root.add(h); W.push({ x, z: s * z, s, h, sp, front: x > 0 }); };
  for (const s of [-1, 1]) { mk(2.55, s, wf, 1.03); mk(-1.05, s, wd, 1.06); mk(-2.4, s, wd, 1.06); }
  return { root, bed, gate, ram, wheels: W, head, tail, amber, bedBox: { x0: X(xR), x1: X(xF), y0: Y(fl), y1: Y(top), hb, ht } };
}

/* ---------- pásový bagr ---------- */
const EX = { deck: 1.28, bpx: .78, bpy: .72, bz: .12, L1: 5.9, L2: 3.0, L3: 1.42 };
function decal(w, h, fn) { const m = new THREE.MeshStandardMaterial({ map: tex(canvas(w, h, fn)), roughness: .4, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }); return m; }
function buildBagr() {
  const YEL = M('#f0a00f', .33, .02), YEL2 = M('#d98d08', .4, .02), BKT = M('#7d8184', .5, .15), root = new THREE.Group(), head = lampMat('#fff6df'), beacon = lampMat('#ff8a1c', '#ff7a00');
  // podvozek
  const g = new THREE.Group(); xtr(g, BLK, [[-1.5, .42], [1.5, .42], [1.15, .98], [-1.15, .98]], 1.7); cyl(g, BLK2, .98, .98, .34, 0, 1.12, 0, 0, 0, 0, 40); cyl(g, STL, 1.0, 1.0, .05, 0, 1.12, 0, 0, 0, 0, 40);
  const lab = decal(512, 96, (c, w, h) => { c.fillStyle = '#e9e9e6'; c.font = '700 64px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RC HRANÍ', w / 2, h / 2 + 4); });
  for (const s of [-1, 1]) {
    const z = s * 1.36; xtr(g, BLK, [[-1.75, .34], [1.7, .34], [1.95, .46], [1.95, .62], [1.4, .8], [-1.5, .8], [-1.85, .6]], .36, 0, 0, z); box(g, BLK, .5, .3, .7, .95, .66, s * 1.0); box(g, BLK, .5, .3, .7, -.95, .66, s * 1.0);
    const lb = add(g, new THREE.PlaneGeometry(1.7, .3), lab, 0, .57, z + s * .184); lb.rotation.y = s > 0 ? 0 : PI;
    for (let i = 0; i < 8; i++) { const x = -1.5 + i * .43; czl(g, BLK2, .13, .5, x, .2, z); czl(g, GRY, .055, .53, x, .2, z, 10); } for (const x of [-.7, .7]) czl(g, BLK2, .09, .42, x, .86, z);
    czl(g, BLK, .4, .16, 2.02, .52, z, 28); czl(g, GRY, .15, .46, 2.02, .52, z); czl(g, WHT, .06, .48, 2.02, .52, z, 12);
    czl(g, BLK, .36, .14, -2.02, .52, z, 28); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; box(g, BLK, .1, .09, .12, -2.02 + Math.cos(a) * .39, .52 + Math.sin(a) * .39, z, 0, 0, a); } czl(g, GRY, .24, .46, -2.02, .52, z, 24); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; czl(g, BLK2, .025, .5, -2.02 + Math.cos(a) * .18, .52 + Math.sin(a) * .18, z, 6); }
  }
  root.add(bake(g));
  // články pásů
  const sh = new THREE.Group(); box(sh, BLK, .2, .035, .62, 0, 0, 0); box(sh, BLK, .035, .05, .62, -.06, -.035, 0); box(sh, BLK, .025, .035, .62, .04, -.03, 0); box(sh, BLK2, .14, .08, .16, 0, .05, 0); const sg = bake(sh).children[0].geometry;
  const NS = 52, tracks = [-1, 1].map(s => { const m = new THREE.InstancedMesh(sg, PL.matte, NS); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.position.z = s * 1.36; root.add(m); return m; });
  // otočný svršek
  const up = new THREE.Group(); up.position.y = EX.deck; root.add(up); const u = new THREE.Group();
  bx(u, BLK, -2.3, 1.6, .02, .2, -1.4, 1.42, .03);
  // strojovna se zaobleným protizávažím
  xtr(u, YEL, [[-.45, .16], [-2.3, .12], [-3.0, .22], [-3.2, .5], [-3.2, .95], [-3.0, 1.16], [-.45, 1.16]], 2.9, 0, 0, 0, .1);
  xtr(u, YEL, [[-.45, .16], [1.5, .16], [1.5, .34], [1.05, .42], [.2, .86], [-.45, 1.05]], .92, 0, 0, -.985, .03); // bok pod kabinou
  xtr(u, YEL, [[-.45, .16], [1.45, .16], [1.45, .7], [1.25, .84], [-.45, .84]], .8, 0, 0, 1.05, .05); // nádrž vpravo
  for (const x of [-2.3, -1.4]) for (const s of [-1, 1]) box(u, BLK2, .012, .8, .01, x, .66, s * 1.452);
  const side = decal(1024, 256, (c, w, h) => { c.fillStyle = '#141516'; c.beginPath(); c.moveTo(0, h); c.quadraticCurveTo(w * .12, h * .1, w * .42, h * .08); c.lineTo(w, h * .08); c.lineTo(w, h); c.fill(); c.fillStyle = '#c3201c'; c.fillRect(w * .02, h * .8, w * .98, h * .07); c.fillStyle = '#f2f1ec'; c.font = '700 120px ' + FT; c.textBaseline = 'middle'; c.textAlign = 'right'; c.fillText('BAGR 14', w * .96, h * .45); });
  for (const s of [-1, 1]) { const m = add(u, new THREE.PlaneGeometry(2.1, .52), side, -1.75, .62, s * 1.456); m.rotation.y = s > 0 ? 0 : PI; if (s > 0) { const uv = m.geometry.attributes.uv; } }
  // kapota motoru, výfuk, madla
  bx(u, GRY, -2.55, -.75, 1.12, 1.4, -.55, 1.15, .06); for (let i = 0; i < 9; i++) bx(u, BLK, -2.45 + i * .19, -2.36 + i * .19, 1.385, 1.42, -.42, .5, .005); hose(u, BLK, [[-1.1, 1.4, .82], [-1.1, 1.72, .82], [-1.18, 1.86, .82], [-1.32, 1.92, .82]], .06); bx(u, GRY, -2.4, -1.6, 1.38, 1.5, .65, 1.05, .04);
  const rail = p => hose(u, BLK, p, .02, 30); rail([[1.4, .84, 1.35], [1.4, 1.45, 1.35], [1.3, 1.55, 1.35], [.1, 1.55, 1.35], [0, 1.45, 1.35], [0, .84, 1.35]]); rail([[1.4, .84, .72], [1.4, 1.4, .72], [1.36, 1.5, .85], [1.36, 1.5, 1.25], [1.4, 1.42, 1.35]]); for (let i = 0; i < 3; i++) bx(u, BLK, 1.44, 1.56, .3 + i * .17, .34 + i * .17, .8, 1.3, .01);
  // kabina: černý rám, velká skla
  const ca = new THREE.Group(), x0 = -.38, x1 = 1.5, xt = 1.18, z0 = -1.45, z1 = -.52, y0 = .34, y1 = 2.02;
  const LB = [x0, y0, z0], LF = [x1, y0, z0], RB = [x0, y0, z1], RF = [x1, y0, z1], LBt = [x0, y1, z0 + .05], LFt = [xt, y1, z0 + .05], RBt = [x0, y1, z1 - .03], RFt = [xt, y1, z1 - .03], ym = 1.05, mx = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), kf = (ym - y0) / (y1 - y0);
  const LFm = [x1 + .04, ym, z0 + .01], RFm = [x1 + .04, ym, z1 - .01], LBm = mx(LB, LBt, kf);
  pane(ca, [LF, RF, RFm, LFm], BLK, [.05, .05, .08, .03], .04); pane(ca, [LFm, RFm, RFt, LFt], BLK, [.05, .05, .03, .05], .05);
  const dv = .42; const Ld = mx(LB, LF, dv), Ldt = mx(LBt, LFt, dv); pane(ca, [Ld, LB, LBt, Ldt].map((_, i, a) => a[[1, 0, 3, 2][i]]), BLK, [.07, .05, .78, .1], .05); const Lm = [lerp(x0, x1, dv), ym, z0 + .012];
  pane(ca, [Ld, LF, LFm, Lm], BLK, [.05, .06, .22, .02], .05); pane(ca, [Lm, LFm, LFt, Ldt], BLK, [.05, .06, .03, .1], .06);
  pane(ca, [RF, RB, RBt, RFt], BLK, [.4, .1, .5, .1], .08); pane(ca, [RB, LB, LBt, RBt], BLK, [.1, .1, .9, .1], .06);
  bx(ca, BLK, x0 - .03, xt + .05, y1 - .03, y1 + .07, z0 + .02, z1, .035); bx(ca, GRY, x0 + .25, xt - .3, y1 + .05, y1 + .09, z0 + .2, z1 - .2, .02); bx(ca, BLK, x0, x1, .24, y0 + .06, z0, z1, .02);
  for (const [a, b] of [[LF, LFm], [LFm, LFt], [RF, RFm], [RFm, RFt], [LB, LBt], [RB, RBt]]) beam(ca, BLK, V(...a), V(...b), .06, .06);
  bx(ca, GRY, -.12, .42, .62, .82, -1.24, -.74, .06); bx(ca, GRY, -.24, -.08, .78, 1.5, -1.22, -.76, .06); for (const z of [-1.3, -.68]) { bx(ca, BLK2, .05, .6, .86, .94, z - .05, z + .05, .02); beam(ca, BLK2, V(.52, .92, z), V(.55, 1.14, z), .035); add(ca, new THREE.SphereGeometry(.035, 10, 8), BLK2, .55, 1.15, z); } bx(ca, BLK2, 1.0, 1.1, .95, 1.2, -.72, -.58, .02);
  beam(ca, BLK2, V(1.44, 1.12, -1.2), V(1.28, 1.72, -.86), .016, .02); hose(ca, BLK, [[1.52, .5, z0 - .04], [1.6, .8, z0 - .1], [1.55, 1.3, z0 - .1], [1.45, 1.4, z0 - .02]], .016); beam(ca, BLK, V(1.4, 1.3, z0), V(1.56, 1.42, z0 - .22), .025); bx(ca, BLK, 1.54, 1.6, 1.25, 1.62, z0 - .34, z0 - .14, .02);
  for (const z of [-1.25, -.75]) { bx(ca, BLK, xt - .02, xt + .1, y1 + .05, y1 + .17, z - .07, z + .07, .02); bx(ca, head, xt + .09, xt + .11, y1 + .07, y1 + .15, z - .05, z + .05, .005); }
  cyl(ca, beacon, .05, .06, .12, x0 + .15, y1 + .14, -.98); u.add(ca);
  // čepy výložníku
  for (const s of [-1, 1]) xtr(u, YEL2, [[-.55, .16], [1.35, .16], [1.0, .75], [.88, .92], [.68, .92], [.5, .7]], .07, 0, 0, EX.bz + s * .36, .01); czl(u, STL, .09, .86, EX.bpx, EX.bpy, EX.bz); czl(u, BLK, .07, 1.0, 1.28, .32, EX.bz);
  up.add(bake(u));
  // výložník
  const boom = new THREE.Group(); boom.position.set(EX.bpx, EX.bpy, EX.bz); up.add(boom); const b = new THREE.Group();
  const bo = thick([[-.12, -.06, .3], [.9, .62, .62], [2.05, 1.12, .82], [3.1, 1.14, .74], [4.5, .62, .54], [5.75, .06, .34]]); xtr(b, YEL, bo, .5, 0, 0, 0, .03);
  czl(b, YEL2, .2, .6, 0, 0, 0); czl(b, BLK, .1, .66, 0, 0, 0); for (const s of [-1, 1]) { xtr(b, YEL2, [[5.3, .42], [6.0, .16], [6.06, -.06], [5.9, -.18], [5.55, -.14], [5.2, .02]], .06, 0, 0, s * .26, .01); czl(b, BLK, .1, .03, EX.L1, 0, s * .31, 14); xtr(b, YEL2, [[2.35, 1.35], [3.05, 1.4], [2.85, 1.82], [2.6, 1.82]], .05, 0, 0, s * .16, .01); xtr(b, YEL2, [[2.0, .55], [2.5, .62], [2.4, 1.0], [2.1, 1.0]], .05, 0, 0, s * .265, .01); }
  czl(b, STL, .07, 1.06, 2.25, .78, 0); czl(b, BLK, .06, .42, 2.72, 1.72, 0); bx(b, YEL2, 3.15, 3.4, .95, 1.15, .24, .4, .02); bx(b, head, 3.39, 3.42, .98, 1.12, .26, .38, .005);
  const bl = decal(512, 128, (c, w, h) => { c.fillStyle = '#17191b'; c.font = 'italic 700 92px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RC HRANÍ', w / 2, h / 2 + 4); }); for (const s of [-1, 1]) { const m = add(b, new THREE.PlaneGeometry(1.45, .36), bl, 4.2, .74, s * .256); m.rotation.set(0, s > 0 ? 0 : PI, s > 0 ? -.4 : .4); }
  for (const z of [-.1, 0, .1]) hose(b, BLK2, [[.0, .3, z], [.6, .92, z], [1.5, 1.5, z], [2.3, 1.68, z * 1.8], [3.2, 1.66, z * 1.8], [4.4, 1.05, z * 1.6], [5.3, .62, z * 1.6]], .028, 40);
  boom.add(bake(b));
  // násada
  const stick = new THREE.Group(); stick.position.set(EX.L1, 0, 0); boom.add(stick); const s = new THREE.Group();
  xtr(s, YEL, [[-1.12, .3], [-1.0, .5], [-.6, .62], [.2, .66], [2.75, .24], [3.12, .15], [3.16, -.12], [2.9, -.17], [.3, -.24], [-.25, -.22], [-.95, .1]], .38, 0, 0, 0, .03); czl(s, STL, .1, .6, 0, 0, 0); czl(s, BLK, .08, .5, -1.0, .32, 0); for (const q of [-1, 1]) { xtr(s, YEL2, [[-.35, .5], [.25, .6], [.1, .92], [-.12, .92]], .05, 0, 0, q * .12, .01); czl(s, BLK, .1, .02, EX.L2, 0, q * .2, 14); czl(s, BLK, .07, .02, EX.L2 - .52, .06, q * .2, 12); } czl(s, BLK, .055, .34, 0, .82, 0); czl(s, STL, .08, .62, EX.L2, 0, 0);
  for (const z of [-.13, .13]) hose(s, BLK2, [[-.35, .66, z], [-.7, .95, z], [-.3, 1.12, z], [.15, .98, z], [.5, .74, z]], .026, 24);
  stick.add(bake(s));
  // táhla lžíce
  const link = (len, z, w) => { const q = new THREE.Group(); for (const e of z) { bx(q, YEL2, -.07, len + .07, -.06, .06, e - w / 2, e + w / 2, .02); } czl(q, BLK, .05, .56, 0, 0, 0, 10); czl(q, BLK, .05, .56, len, 0, 0, 10); return bake(q); };
  const lk1 = link(.6, [-.235, .235], .05), lk2 = link(.52, [-.1, .1], .07); stick.add(lk1, lk2);
  // lžíce
  const bucket = new THREE.Group(); bucket.position.set(EX.L2, 0, 0); stick.add(bucket); const k = new THREE.Group(), BW = 1.3;
  const pr = [[.02, .02], [-.1, .3], [.02, .62], [.32, .86], [.7, .9], [1.02, .7], [1.24, .28], [1.3, 0]];
  { const o = new THREE.Shape(pr.map(p => new THREE.Vector2(...p))); for (const q of [-1, 1]) { const e = new THREE.ExtrudeGeometry(o, { depth: .05, bevelEnabled: false }); add(k, e, BKT, 0, 0, q > 0 ? BW / 2 - .05 : -BW / 2); xtr(k, GRY, [[.2, -.03], [1.28, -.03], [1.28, .07], [.2, .07]], .025, 0, 0, q * (BW / 2 + .012), .004); }
    for (let i = 0; i < pr.length - 1; i++) { const [ax, ay] = pr[i], [cx, cy] = pr[i + 1]; box(k, BKT, Math.hypot(cx - ax, cy - ay) + .03, .045, BW, (ax + cx) / 2, (ay + cy) / 2, 0, 0, 0, Math.atan2(cy - ay, cx - ax)); } }
  for (let i = 0; i < 6; i++) { const z = -BW / 2 + .1 + i * (BW - .2) / 5; const t = xtr(k, GRY, [[1.18, .1], [1.3, .1], [1.52, .0], [1.52, -.02], [1.18, -.03]], .1, 0, 0, z, .012); }
  for (const q of [-1, 1]) xtr(k, BKT, [[-.1, -.12], [.12, -.1], [.3, .3], [.12, .74], [-.05, .64], [-.2, .42], [-.17, .1]], .06, 0, 0, q * .27, .01); czl(k, STL, .06, .66, 0, 0, 0); czl(k, STL, .055, .66, -.09, .44, 0);
  bucket.add(bake(k));
  const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), null); sand.scale.set(.6, .3, .58); sand.position.set(.62, .1, 0); bucket.add(sand);
  const rams = { b1: new Ram(up, .1, 1.35, YEL, EX.bz - .45), b2: new Ram(up, .1, 1.35, YEL, EX.bz + .45), s: new Ram(boom, .115, 1.75, YEL), k: new Ram(stick, .095, 1.35, YEL) };
  return { root, up, boom, stick, bucket, sand, rams, lk1, lk2, tracks, NS, head, beacon };
}
