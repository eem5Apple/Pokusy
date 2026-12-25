// Jízda, rameno bagru, nakládání, korba, kamery
let scene, camera, renderer, sun, cur = 0, view = store.get('view', 0), time = 0, delivered = 0, baseSand = 0;
const TON = 1.6; // t na m³
const K_CAP = 1.7, BED_CAP = 7.6, DEADW = 1e-4;

/* ---------- kolize v půdorysu ---------- */
function satDepth(a, b) { // hloubka překryvu dvou natočených obdélníků (≤0 = mimo)
  let m = Infinity; const ax = [[Math.cos(a.a), -Math.sin(a.a)], [Math.sin(a.a), Math.cos(a.a)]], bx2 = [[Math.cos(b.a), -Math.sin(b.a)], [Math.sin(b.a), Math.cos(b.a)]], dx = b.x - a.x, dz = b.z - a.z;
  for (const n of [...ax, ...bx2]) { const p = (o, x) => o.hx * Math.abs(x[0][0] * n[0] + x[0][1] * n[1]) + o.hz * Math.abs(x[1][0] * n[0] + x[1][1] * n[1]); const d = p(a, ax) + p(b, bx2) - Math.abs(dx * n[0] + dz * n[1]); if (d <= 0) return 0; m = Math.min(m, d); } return m;
}
function boxDepth(o, p) { const dx = p.x - o.x, dz = p.z - o.z, c = Math.cos(o.a), s = Math.sin(o.a), x = Math.abs(dx * c - dz * s), z = Math.abs(dx * s + dz * c); return Math.max(0, Math.min(o.hx - x, o.hz - z, o.h + gh(o.x, o.z) - p.y)); }

/* ---------- společný základ stroje ---------- */
class Stroj {
  constructor(m, o) { Object.assign(this, { m, obj: m.root, x: 0, z: 0, yaw: 0, v: 0, y: 0, pitch: 0, roll: 0, vy: 0, tip: 0, tipTo: 0, steer: 0, odo: 0, rutO: 0, lift: 0, lights: false, rawP: 0, rawR: 0, lean: 0, dive: 0, bump: 0, inT: 0, inS: 0 }, o); this.obj.rotation.order = 'YZX'; scene.add(this.obj); this.home = [this.x, this.z, this.yaw]; this.place(); }
  foot(x = this.x, z = this.z, a = this.yaw) { const c = this.cx || 0; return { x: x + Math.cos(a) * c, z: z - Math.sin(a) * c, a, hx: this.hx, hz: this.hz, h: 3 }; }
  hit(x, z, a) { const f = this.foot(x, z, a); let d = 0; for (const s of solids) if (Math.abs(s.x - f.x) + Math.abs(s.z - f.z) < s.hx + s.hz + 7) d += satDepth(f, s); for (const v of all) if (v !== this && v !== this.link && v !== this.tah && v !== this.n && Math.abs(v.x - f.x) + Math.abs(v.z - f.z) < 24) d += satDepth(f, v.foot()); return d + Math.max(0, Math.abs(f.x) - 90) + Math.max(0, Math.abs(f.z) - 74); }
  toW(x, z) { const c = Math.cos(this.yaw), s = Math.sin(this.yaw); return [this.x + c * x + s * z, this.z - s * x + c * z]; }
  sense() { let h = 0, sx = 0, sxx = 0, sz = 0, szz = 0, mx = 0; const n = this.pts.length; for (const p of this.pts) mx += p[0] / n; this.H = this.pts.map(p => { const [x, z] = this.toW(p[0], p[1]), q = surf(x, z) + this.lift; h += q / n; sx += q * (p[0] - mx); sxx += (p[0] - mx) ** 2; sz += q * p[1]; szz += p[1] ** 2; return q; }); const kx = sx / sxx, kz = sz / szz; this.rawP = Math.atan(kx); this.rawR = -Math.atan(kz); this.rawY = h - kx * mx; this.kx = kx; this.kz = kz; }
  place() { this.sense(); this.y = this.rawY; this.pitch = this.rawP; this.roll = this.rawR; this.apply(); }
  apply() { const t = Math.abs(Math.sin(this.tip)); this.obj.position.set(this.x, this.y + t * this.hz * .95, this.z); this.obj.rotation.set(this.roll + this.tip + this.lean, this.yaw, this.pitch + this.dive); this.obj.updateMatrixWorld(true); }
  move(dt, th, st) {
    if (this.tipTo) { this.tip += (this.tipTo - this.tip) * Math.min(1, dt * 4); this.v = 0; this.apply(); return; }
    this.inT = th; const P = this.P, type = surfType(this.x, this.z), vm = P.vmax[type] * (th < 0 ? P.rev : 1) * this.limit() * Math.abs(th), g = 9.8 * Math.sin(this.rawP); this.type = type;
    const v0 = this.v; if (!th) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), P.coast * dt);
    else if (th * this.v < -.05) this.v += Math.sign(th) * Math.min(Math.abs(this.v), 7 * dt);
    else { const a = Math.sign(th) * P.acc * (type === 'pisek' ? .8 : 1) / this.mass() - g * .8; const nv = this.v + a * dt; if (Math.sign(nv) === Math.sign(th) || !nv) this.v = Math.abs(nv) > vm ? Math.sign(th) * Math.max(vm, Math.abs(this.v) - 5 * dt) : nv; else this.v = 0; }
    this.acc = lerp(this.acc || 0, (this.v - v0) / Math.max(dt, .001), Math.min(1, dt * 6));
    this.steer += clamp(st - this.steer, -dt * 3.2, dt * 3.2); let w = this.turn(dt);
    const nx = this.x + Math.cos(this.yaw) * this.v * dt, nz = this.z - Math.sin(this.yaw) * this.v * dt, na = this.yaw + w * dt;
    if (this.v || w) { const d0 = this.hit(this.x, this.z, this.yaw), d1 = this.hit(nx, nz, na); if (d1 > d0 + DEADW) { if (Math.abs(this.v) > 1.5) { this.bump = .12; sfx.thud(Math.abs(this.v)); if (this === fleet[cur] && !this.proc?.()) toast('Pozor, překážka! Couvni a objeď ji.'); } const pr = this === fleet[cur] && this.proc?.(); if (pr) hint(pr); this.v = 0; w = 0; } else { this.x = nx; this.z = nz; this.yaw = na; } }
    this.wz = w; this.odo += this.v * dt; this.rutO += Math.abs(this.v) * dt + Math.abs(w) * dt * 1.5; if (this.rutO > .12) { this.rutO = 0; const sx = Math.sin(this.yaw), sz = Math.cos(this.yaw); for (const p of this.pts) { const [x, z] = this.toW(p[0], p[1]); rut(x, z, sx, sz, this.press); } }
    this.sense(); const k = 1 - Math.exp(-dt * 11); this.vy += ((this.rawY - this.y) * 160 - this.vy * 17) * dt; this.y += this.vy * dt; if (Math.abs(this.rawY - this.y) > .5) { this.y = this.rawY; this.vy = 0; } this.pitch = lerp(this.pitch, this.rawP, k); this.roll = lerp(this.roll, this.rawR, k);
    this.bump *= Math.exp(-dt * 7); this.dive = lerp(this.dive, clamp(this.acc * this.soft, -.03, .03) + this.bump * .2, Math.min(1, dt * 6)); this.lean = lerp(this.lean, clamp(-this.v * w * this.soft * .9, -.05, .05), Math.min(1, dt * 5));
    if (Math.abs(this.rawR) > (P.tr || .6) || Math.abs(this.rawP) > (P.tp || .85)) { this.tipTo = Math.sign(this.rawR || 1) * 1.45; this.onTip(); sfx.thud(6); toast('Stroj se převrátil. Klepni na „Na kola“.'); }
    if (type === 'voda' && Math.abs(this.v) > .5 && R() < dt * 30) { const p = pick(this.pts), [x, z] = this.toW(p[0], p[1]); if (gh(x, z) < VODA) { puff(x, VODA + .15, z, .3, '#dfe9ea', 1.1, .35); if (R() < .3) sfx.splash(); } } else if (Math.abs(this.v) > 3.5 && type !== 'silnice' && R() < dt * 26) { const [x, z] = this.toW(this.pts[this.pts.length - 1][0], rr(-1, 1)); puff(x, this.y + .25, z, type === 'trava' ? .13 : .3); }
    this.apply();
  }
  onTip() { } limit() { return 1; } mass() { return 1; }
  upright() { const b = [this.x, this.z]; this.tipTo = this.tip = 0; this.v = 0; let ok = false; for (let r = 0; r < 14 && !ok; r += .8) for (let i = 0; i < 12 && !ok; i++) { const x = b[0] + Math.cos(i * PI / 6) * r, z = b[1] + Math.sin(i * PI / 6) * r; if (this.hit(x, z, this.yaw) < DEADW) { this.x = x; this.z = z; this.sense(); if (Math.abs(this.rawR) < .16 && Math.abs(this.rawP) < .2) ok = true; } } if (!ok) [this.x, this.z, this.yaw] = this.home; this.place(); this.y += 1.1; this.vy = 0; }
  reset() { [this.x, this.z, this.yaw] = this.home; this.v = this.tip = this.tipTo = this.steer = this.dive = this.lean = this.vy = 0; this.place(); }
}

/* ---------- sypání: částice a zpožděný dopad ---------- */
const NP = 900, NF = 90; let pp, pv, pl, pi = 0, pMesh, fMesh, fd = [], fi = 0; const falls = [];
function initFx() {
  pp = new Float32Array(NP * 3).fill(-99); pv = new Float32Array(NP * 3); pl = new Float32Array(NP); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pMesh = new THREE.Points(g, new THREE.PointsMaterial({ size: .11, color: '#c49c60', map: tex(canvas(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 13, 0, 7); c.fill(); })), alphaTest: .4 })); pMesh.frustumCulled = false; scene.add(pMesh);
  const st = tex(canvas(64, 64, c => { const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); })); fMesh = new THREE.Group(); for (let i = 0; i < NF; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0, color: '#b9a27c' })); s.visible = false; fMesh.add(s); fd.push({ s, t: 1, d: 1 }); } scene.add(fMesh);
}
function grain(x, y, z, vx, vy, vz, n = 1, sp = .25) { while (n-- > 0) { const i = pi++ % NP, o = i * 3; pp[o] = x + rr(-sp, sp); pp[o + 1] = y + rr(-sp, sp) * .5; pp[o + 2] = z + rr(-sp, sp); pv[o] = vx + rr(-.4, .4); pv[o + 1] = vy + rr(-.5, .3); pv[o + 2] = vz + rr(-.4, .4); pl[i] = 1.4; } }
function puff(x, y, z, a = .3, c = '#b9a27c', up = .5, sz = .7) { const f = fd[fi++ % NF]; f.t = 0; f.d = rr(1, 1.9); f.a = a; f.up = up; f.sz = sz; f.s.visible = true; f.s.material.color.set(c); f.s.position.set(x, y, z); }
function fall(p, vol, bed) { const h = bed ? .9 : Math.max(.1, p.y - surf(p.x, p.z)); falls.push({ t: Math.sqrt(2 * h / 9.8), x: p.x, y: p.y, z: p.z, vol, bed }); }
function fx(dt) {
  for (let i = 0; i < NP; i++) if (pl[i] > 0) { const o = i * 3; pl[i] -= dt; pv[o + 1] -= 9.8 * dt; pp[o] += pv[o] * dt; pp[o + 1] += pv[o + 1] * dt; pp[o + 2] += pv[o + 2] * dt; if (pl[i] <= 0 || pp[o + 1] < surf(pp[o], pp[o + 2])) { pl[i] = 0; pp[o + 1] = -99; } } pMesh.geometry.attributes.position.needsUpdate = true;
  for (const f of fd) if (f.t < 1) { f.t += dt / f.d; const s = f.s; s.position.y += dt * f.up; s.position.x += dt * .35; const k = f.sz * (1 + f.t * 2.4); s.scale.set(k, k, k); s.material.opacity = f.a * (1 - f.t) * sst(0, .12, f.t); if (f.t >= 1) s.visible = false; }
  for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; if ((f.t -= dt) > 0) continue; falls.splice(i, 1); if (f.bed) { const p = f.bed.m.bed.worldToLocal(V(f.x, f.y, f.z)); if (!f.bed.pour(p.x, p.z, f.vol)) addSand(f.x, f.z, f.vol, .7); } else addSand(f.x, f.z, f.vol, .7); }
}

/* ---------- Tatra 815 ---------- */
class Tatra extends Stroj {
  constructor(o) {
    const m = buildTatra(); super(m, { name: 'Tatra 815', kind: 'truck', hx: 3.62, hz: 1.28, cx: .3, pts: [[2.55, -1.03], [2.55, 1.03], [-1.05, -1.2], [-1.05, 1.2], [-2.4, -1.2], [-2.4, 1.2]], press: .3, soft: .008, P: { acc: 3.4, coast: 2.2, rev: .4, vmax: { silnice: 13, hlina: 7.5, trava: 6.5, pisek: 3, voda: 2.5 } }, ang: 0, ...o });
    const B = m.bedBox; this.nx = 18; this.nz = 9; this.bx0 = B.x0 + .04; this.dx = (B.x1 - .05 - this.bx0) / this.nx; this.dz = 2.16 / this.nz; this.h = new Float32Array(this.nx * this.nz); this.vol = 0;
    const g = new THREE.BufferGeometry(), n = (this.nx + 1) * (this.nz + 1), ix = [], uv = []; for (let j = 0; j <= this.nz; j++) for (let i = 0; i <= this.nx; i++) { uv.push(i * this.dx / 2.5, j * this.dz / 2.5); if (i < this.nx && j < this.nz) { const k = j * (this.nx + 1) + i; ix.push(k, k + this.nx + 1, k + 1, k + 1, k + this.nx + 1, k + this.nx + 2); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.sm = new THREE.Mesh(g, sandM); this.sm.castShadow = this.sm.receiveShadow = true; this.sm.frustumCulled = false; m.bed.add(this.sm); this.skin();
  }
  mass() { return 1 + this.vol / BED_CAP * .7; }
  limit() { return this.ang > .05 ? .25 : 1; }
  turn() { const d = -this.steer * .62 / (1 + (this.v / 8) ** 2); this.sa = d; return this.v * Math.tan(d) / 4.25; }
  pour(x, z, vol) { // písek do korby na místě x, z
    const i0 = (x - this.bx0) / this.dx, j0 = (z + 1.08) / this.dz; if (i0 < -1 || i0 > this.nx + 1 || j0 < -1 || j0 > this.nz + 1) return false; let s = 0; const w = []; for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const d = 1 - (((i + .5 - i0) * this.dx) ** 2 + ((j + .5 - j0) * this.dz) ** 2) / .72; if (d > 0) { w.push([j * this.nx + i, d]); s += d; } } if (!s) return false; for (const [k, d] of w) this.h[k] += vol * d / s / (this.dx * this.dz); this.moving = 1.5; return true;
  }
  bedStep(dt) {
    const { h, nx, nz, dx, dz } = this; const A = dx * dz; let out = 0; const O = V(0, 0, 0);
    if (this.moving > 0) { this.moving -= dt; for (let it = 0; it < 3; it++) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; for (const [q, l, ok] of [[k + 1, dx, i < nx - 1], [k + nx, dz, j < nz - 1]]) if (ok) { const d = h[k] - h[q], m = .6 * l; if (d > m) { const t = (d - m) * .24; h[k] -= t; h[q] += t; } else if (d < -m) { const t = (-d - m) * .24; h[q] -= t; h[k] += t; } } }
      // přesyp přes bočnice
      if (this.ang < .1) for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const e = j === 0 || j === nz - 1 || i === 0; const k = j * nx + i; if (e && h[k] > .98) { const t = (h[k] - .98) * .5; h[k] -= t; O.set(this.bx0 + (i + .5) * dx - (i === 0 ? .4 : 0), 1, (j + .5) * dz - 1.08 + (j === 0 ? -.35 : j === nz - 1 ? .35 : 0)); this.m.bed.localToWorld(O); fall(O, t * A); if (R() < .5) grain(O.x, O.y, O.z, 0, 0, 0, 1); } } }
    if (this.ang > .4 && this.vol > 0) {
      const sp = clamp((this.ang - .4) * 5.5 + .25, 0, 4), f = Math.min(.85, sp * dt / dx); O.set(this.m.bedBox.x0 - .2, .12, 0); this.m.bed.localToWorld(O); const room = clamp((O.y - surf(O.x, O.z)) / .35, 0, 1); let n = 0;
      for (let j = 0; j < nz; j++) { const k = j * nx, t = h[k] * f * room; h[k] -= t; out += t * A; if (t * A > 1e-4) { const p = V(this.m.bedBox.x0 - .2, .1, (j + .5) * dz - 1.08); this.m.bed.localToWorld(p); fall(p, t * A); const c = Math.cos(this.yaw), s = Math.sin(this.yaw); n = Math.min(5, t * A * 480 + (R() < .5 ? 1 : 0)); grain(p.x, p.y, p.z, -c * sp * .4, -.6, s * sp * .4, n, .14); } for (let i = 1; i < nx; i++) { const q = k + i, lim = Math.max(0, 1.15 - h[q - 1]); const t = Math.min(h[q] * f, lim); h[q] -= t; h[q - 1] += t; } }
      if (this.ang > .6) for (let k = 0; k < h.length; k++) if (h[k] < .012) h[k] = 0; this.moving = .5; if (out > .0005 && R() < dt * 14) puff(O.x, O.y - .5, O.z, .22);
    }
    const v0 = this.vol; let s = 0; for (const q of h) s += q; this.vol = s * A; this.flow = out / Math.max(dt, .001); if (Math.abs(this.vol - v0) > 1e-5 || this.moving > 0) this.skin();
  }
  skin() { const { h, nx, nz } = this, p = this.sm.geometry.attributes.position, a = p.array, at = (i, j) => h[clamp(j, 0, nz - 1) * nx + clamp(i, 0, nx - 1)]; for (let j = 0, o = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, o += 3) { const q = (at(i - 1, j - 1) + at(i, j - 1) + at(i - 1, j) + at(i, j)) / 4, sl = clamp(q / .86, 0, 1.05); a[o] = this.bx0 + i * this.dx - (i === 0 ? sl * .18 : 0) + (i === nx ? sl * .1 : 0); a[o + 1] = q > .005 ? this.m.bedBox.y0 + .03 + q : this.m.bedBox.y0 - .03; a[o + 2] = (j / nz - .5) * 2 * lerp(.96, 1.17, sl); } p.needsUpdate = true; this.sm.geometry.computeVertexNormals(); this.sm.visible = this.vol > .004; }
  onTip() { const p = V(0, 0, this.tipTo > 0 ? 3 : -3); this.obj.localToWorld(p); if (this.vol > .05) addSand(p.x, p.z, this.vol, 2); this.h.fill(0); this.vol = 0; this.skin(); }
  anim(dt) {
    const m = this.m; m.bed.rotation.z = this.ang; m.gate.rotation.z = -clamp((this.ang - .12) * 1.25, 0, .95); const p = 2.6, c = Math.cos(this.ang), s = Math.sin(this.ang); m.ram.set(-.75, .8, -2.8 + p * c, 1.28 + p * s - .06); m.ram.b.scale.x = Math.max(.6, Math.hypot(-2.05 + p * c, .5 + p * s) / .85 * .96); m.ram.a.scale.x = Math.min(1, Math.hypot(-2.05 + p * c, .5 + p * s) / .9);
    m.wheels.forEach((w, i) => { const hp = this.rawY + this.kx * w.x + this.kz * this.pts[i % 2 ? 1 : 0][1] * 0, H = this.H[this.wi(w)]; w.h.position.y = .56 + clamp(H - (this.rawY + this.kx * w.x + this.kz * w.z), -.2, .2) - (this.lean * w.z) * .6; if (w.front) w.h.rotation.y = this.sa || 0; w.sp.rotation.z = -this.odo / .56 * w.s; });
  }
  wi(w) { return (w.x > 0 ? 0 : w.x > -2 ? 2 : 4) + (w.s > 0 ? 1 : 0); }
  solidAt(p) { // hloubka bodu v pevné části auta (kabina, bočnice, podvozek)
    const q = this.obj.worldToLocal(p.clone()), z = Math.abs(q.z); if (z > 1.27 || q.x > 3.95 || q.x < -3.4 || q.y < .2) return 0; const side = Math.min(1.27 - z, 3.95 - q.x, q.x + 3.4); if (q.x > 1.42) return q.y < 3.05 ? Math.min(side, 3.05 - q.y) : 0; const rim = 2.33; if (q.y > rim) return 0; if (this.ang < .1 && q.x > -3.1 && z < 1.12 && q.y > 1.42) return z > 1.0 || q.x < -3.0 || q.x > 1.3 ? Math.min(rim - q.y, .1) * .5 : 0; if (this.ang < .1 && z < 1.12 && q.x > -3.1) return 1.42 - q.y; return Math.min(side, rim - q.y);
  }
  reset() { this.h.fill(0); this.vol = 0; this.ang = 0; super.reset(); this.skin(); }
  control(dt, inp) { let tipIn = 0; if (inp && Math.abs(inp.ry) > .4 && Math.abs(inp.ry) > Math.abs(inp.rx) * 1.2) { if (Math.abs(this.v) < 1.2 || this.ang > .02) tipIn = inp.ry; else hint('Nejdřív zastav, potom zvedni korbu.'); } this.tipIn = tipIn; this.ang = clamp(this.ang + tipIn * dt * .3, 0, .87); this.move(dt, inp ? inp.ly : 0, inp && !tipIn ? inp.rx : 0); this.bedStep(dt); this.anim(dt); }
}

/* ---------- bagr ---------- */
class Bagr extends Stroj {
  constructor(o) {
    const m = buildBagr(); super(m, { name: 'Bagr', kind: 'bagr', hx: 2.5, hz: 1.68, pts: [[2, -1.36], [2, 1.36], [0, -1.36], [0, 1.36], [-2, -1.36], [-2, 1.36]], press: .12, soft: .004, P: { acc: 2.4, coast: 5, rev: 1, vmax: { silnice: 4, hlina: 3.2, trava: 3, pisek: 2, voda: 1.6 } }, work: false, ...o });
    m.sand.material = sandM; this.tr = [0, 0]; this.pose(); this.anim(0, true);
  }
  pose() { Object.assign(this, { sl: 0, b: .72, g: 2.05, k: 1.35, vs: 0, vb: 0, vg: 0, vk: 0, vol: 0, auto: null, over: 0, digT: 0 }); }
  turn(dt) { const w = -this.steer * .62; this.tr[0] += (this.v - (-w) * -1.36 * -1) * dt * 0; this.tw = w; return w; }
  // body ramene v rovině svršku: [x, y]
  arm(b = this.b, g = this.g, k = this.k) { const A = [EX.bpx, EX.bpy], T = [A[0] + EX.L1 * Math.cos(b), A[1] + EX.L1 * Math.sin(b)], s = b - g, E = [T[0] + EX.L2 * Math.cos(s), T[1] + EX.L2 * Math.sin(s)], t = s - k, c = Math.cos(t), n = Math.sin(t), P = (x, y) => [E[0] + x * c - y * n, E[1] + x * n + y * c]; return { T, E, tip: P(1.45, -.02), bot: P(.62, .88), mid: P(1.05, .7), mouth: P(.7, .1), t }; }
  world(p, z = 0, sl = this.sl) { const c = Math.cos(sl), s = Math.sin(sl), Z = EX.bz + z; return V(c * p[0] + s * Z, p[1] + EX.deck, -s * p[0] + c * Z).applyMatrix4(this.obj.matrixWorld); }
  depth(sl = this.sl, b = this.b, g = this.g, k = this.k) {
    const a = this.arm(b, g, k); let d = 0; const W = []; for (const z of [-.6, 0, .6]) W.push(this.world(a.tip, z, sl), this.world(a.bot, z, sl), this.world(a.mid, z, sl)); W.push(this.world(a.E, 0, sl), this.world(a.T, 0, sl)); const T = [this.worldTail(sl, 1.35), this.worldTail(sl, -1.35)];
    for (const p of W) { d += Math.max(0, gh(p.x, p.z) + .02 - p.y); for (const v of all) if (v.solidAt) d += v.solidAt(p); for (const s of solids) if (Math.abs(p.x - s.x) + Math.abs(p.z - s.z) < s.hx + s.hz) d += boxDepth(s, p); }
    for (const p of T) { for (const v of all) if (v !== this) d += boxDepth({ ...v.foot(), h: 3.2 }, p); for (const s of solids) if (Math.abs(p.x - s.x) + Math.abs(p.z - s.z) < s.hx + s.hz) d += boxDepth(s, p); } return d;
  }
  worldTail(sl, z) { const c = Math.cos(sl), s = Math.sin(sl), x = -3.1; return V(c * x + s * z, EX.deck + .5, -s * x + c * z).applyMatrix4(this.obj.matrixWorld); }
  mass() { return 1; }
  overBed(p) { for (const v of fleet) if (v.kind === 'truck' && !v.tipTo && v.ang < .05) { const q = v.m.bed.worldToLocal(p.clone()), B = v.m.bedBox; if (q.x > B.x0 + .25 && q.x < B.x1 - .25 && Math.abs(q.z) < .85 && q.y > .7) return v; } return null; }
  // cíl nad nejbližší korbou: natočení svršku a úhly ramene
  bedAim() {
    let best = null; for (const v of fleet) if (v.kind === 'truck' && !v.tipTo && v.ang < .05 && Math.abs(v.v) < .3) {
      const B = v.m.bedBox, q = v.m.bed.worldToLocal(this.world([6.5, 1.5])), p = v.m.bed.localToWorld(V(clamp(q.x, B.x0 + 1.2, B.x1 - 1.1), B.y1, 0)), dx = p.x - this.x, dz = p.z - this.z, r = Math.hypot(dx, dz), da = wrap(Math.atan2(-dz, dx) - this.yaw - this.sl) + Math.asin(clamp(EX.bz / r, -1, 1)); if (r > 9.6 || r < 3.6 || Math.abs(da) > 1.05) continue;
      const m = [.7 * Math.cos(-3) - .1 * Math.sin(-3), .7 * Math.sin(-3) + .1 * Math.cos(-3)], ex = r - m[0] - EX.bpx, ey = p.y + 1.25 - this.y - EX.deck - EX.bpy, D = Math.hypot(ex, ey); if (D > EX.L1 + EX.L2 - .05) continue; const c = clamp((EX.L1 ** 2 + D * D - EX.L2 ** 2) / (2 * EX.L1 * D), -1, 1), b = Math.atan2(ey, ex) + Math.acos(c), g = PI - Math.acos(clamp((EX.L1 ** 2 + EX.L2 ** 2 - D * D) / (2 * EX.L1 * EX.L2), -1, 1));
      if (b < 1.1 && g > .82 && g < 2.58 && (!best || Math.abs(da) < Math.abs(best.da))) best = { da, b, g, v }; } return best;
  }
  control(dt, inp) {
    const wk = this.work && inp && !this.tipTo; this.move(dt, inp && !this.work ? inp.ly : 0, inp && !this.work ? inp.rx : 0); if (this.tipTo) { this.anim(dt); return; }
    let is = wk ? inp.lx : 0, ig = wk ? inp.ly : 0, ib = wk ? inp.ry : 0, ik = wk ? inp.rx : 0; const a0 = this.arm(), tip = this.world(a0.tip), bot = this.world(a0.bot), mouth = this.world(a0.mouth), up = -Math.cos(a0.t);
    // písek: jak hluboko jsou zuby
    const dT = surf(tip.x, tip.z) - tip.y, dB = surf(bot.x, bot.z) - bot.y, inS = (sandAt(tip.x, tip.z) > .05 && dT > .06) || (sandAt(bot.x, bot.z) > .05 && dB > .25); this.inS = inS; this.digging = 0;
    const cap = inS ? K_CAP : K_CAP * sst(-.05, .7, up);
    if (inS && this.vol < K_CAP && up > -.6 && !(ik > .3)) { let rate = 0; if (opt.assist) rate = 1.5; else { const sp = this.pt ? Math.hypot(tip.x - this.pt.x, tip.y - this.pt.y, tip.z - this.pt.z) / Math.max(dt, .001) : 0; rate = Math.min(sp, 2) * 1.2 * clamp(dT, 0, .7) * 1.5; } if (rate > 0) { const q = takeSand((tip.x + bot.x) / 2, (tip.z + bot.z) / 2, .95, Math.min(rate * dt, K_CAP - this.vol), Math.min(tip.y, bot.y) - .15); this.vol += q; this.digging = q / Math.max(dt, .001); if (q > .002 && R() < .4) grain(tip.x, surf(tip.x, tip.z) + .15, tip.z, 0, .8, 0, 2); } }
    this.pt = tip.clone();
    if (this.vol > cap) { const q = Math.min(this.vol - cap, dt * 2.6); this.vol -= q; if (this.vol < .015) { this.vol = 0; } const v = this.overBed(mouth); fall(tip.clone().lerp(mouth, .25), q, v); grain(tip.x, tip.y, tip.z, 0, -.4, 0, 5, .4); this.spill = .25; if (R() < dt * 10) puff(tip.x, tip.y - .8, tip.z, .2); }
    this.spill = Math.max(0, (this.spill || 0) - dt);
    // pomoc dětem
    const aim = t => { const e = wrap(a0.t - t); return clamp(e * 3.2, -1.15, 1.15); }; let kv = -ik * 1.35;
    if (opt.assist) {
      if (Math.abs(ik) > .15) this.auto = null; const full = this.vol > K_CAP * .93;
      if (full && this.auto !== 'drz' && this.auto !== 'sypej' && Math.abs(ik) < .15) { this.auto = 'drz'; if (wk) hint('Lžíce je plná. Zvedni výložník a otoč ji nad korbu.'); }
      if (!this.auto && this.vol > .25 && Math.abs(ik) < .15 && !inS && !this.spill) this.auto = 'drz';
      if (this.auto === 'drz') { kv = aim(-3.0); const v = this.overBed(mouth); this.over = v && Math.abs(this.vs) < .3 ? this.over + dt : 0; const m = wk && !inS && this.bedAim(); if (m) { if (Math.abs(ib) < .15 && Math.abs(ig) < .15) { ib = clamp((m.b - this.b) * 5, -.7, 1); if (Math.abs(m.da) < .75) ig = clamp((this.g - m.g) * 4, -.9, .9); } if (Math.abs(is) < .15 && Math.abs(m.da) < .4 && Math.abs(m.b - this.b) < .15) is = clamp(-m.da * 3, -.6, .6); } if (this.over > .3) { if (v.vol < BED_CAP - .4) { this.auto = 'sypej'; } else { hint('Korba je plná. Přepni na kanál 2 a odvez písek na stavbu.'); } } if (this.vol < .05) this.auto = null; }
      else if (this.auto === 'sypej') { kv = aim(-1.0); is *= .15; ib = Math.max(ib, 0); if (this.vol <= .02) { this.auto = 'zpet'; this.wait = .35; } }
      else if (this.auto === 'zpet') { if ((this.wait -= dt) < 0) { kv = aim(-1.9); if (Math.abs(kv) < .12) this.auto = null; } else kv = 0; }
    }
    if (this.vol > .1 && kv > 0 && a0.t < -3.3) kv = 0; // plnou lžíci nejde překlopit dozadu
    // hydraulika: plynulý rozběh, zastavení o překážku
    this.navadi = this.auto === 'drz' && !!ib; const f = 1 - Math.exp(-dt * 8), L = this; if ((L.blk = Math.max(0, (L.blk || 0) - dt)) > 0 && opt.assist) ib = Math.max(ib, .9); L.vs += (-is * .72 - L.vs) * (1 - Math.exp(-dt * 5)); L.vb += (ib * .4 - L.vb) * f; L.vg += (-ig * .55 - L.vg) * f; L.vk += (kv - L.vk) * f; let d = this.depth();
    const tryJ = (n, v, lo, hi) => { if (Math.abs(v) < 1e-4) return true; const o = L[n], q = n === 'sl' ? o + v * dt : clamp(o + v * dt, lo, hi); L[n] = q; const e = this.depth(); if (e > d + 2e-4) { L[n] = o; return false; } d = e; return true; };
    if (!tryJ('sl', L.vs)) { L.blk = .35; if (Math.abs(L.vs) > .3 && !opt.assist) { sfx.thud(1.5); hint('Lžíce do něčeho narazila. Zvedni výložník.'); } L.vs = 0; } if (!tryJ('b', L.vb, -.6, 1.12)) L.vb = 0; if (!tryJ('g', L.vg, .8, 2.6)) L.vg = 0; if (!tryJ('k', L.vk, -.7, 2.45)) { L.vk = 0; if (L.auto === 'sypej') L.blk = .3; }
    if (d > .03 && L.b < 1.1) L.b += dt * .35; this.hyd = Math.abs(L.vs) + Math.abs(L.vb) * 2 + Math.abs(L.vg) * 1.6 + Math.abs(L.vk);
    this.anim(dt);
  }
  anim(dt) {
    const m = this.m; m.up.rotation.y = this.sl; m.boom.rotation.z = this.b; m.stick.rotation.z = -this.g; m.bucket.rotation.z = -this.k; const f = clamp(this.vol / K_CAP, 0, 1); m.sand.visible = f > .02; m.sand.position.y = lerp(.72, .2, f); m.sand.scale.set(lerp(.4, .62, f), lerp(.16, .36, f), .6);
    const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)], r = (n, ax, ay, bx, by, len) => { const q = m.rams[n]; q.set(ax, ay, bx, by); q.b.scale.x = Math.hypot(bx - ax, by - ay) / len * .97; };
    const p = rot(2.25, .78, this.b); for (const n of ['b1', 'b2']) r(n, 1.28, .32, EX.bpx + p[0], EX.bpy + p[1], 1.35); const q = rot(-1, .32, -this.g); r('s', 2.72, 1.72, EX.L1 + q[0], q[1], 1.75);
    const A = [EX.L2 - .52, .06], e = rot(-.09, .44, -this.k), E = [EX.L2 + e[0], e[1]], dx = E[0] - A[0], dy = E[1] - A[1], D = Math.hypot(dx, dy), d = clamp(D, .1, 1.115), a = (.36 - .2704 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, .36 - a * a)), J = [A[0] + dx / D * a - dy / D * h, A[1] + dy / D * a + dx / D * h]; r('k', 0, .82, J[0], J[1], 1.35);
    m.lk1.position.set(...A, 0); m.lk1.rotation.z = Math.atan2(J[1] - A[1], J[0] - A[0]); m.lk2.position.set(E[0], E[1], 0); m.lk2.rotation.z = Math.atan2(J[1] - E[1], J[0] - E[0]);
    // pásy
    const w = this.wz || 0; m.tracks.forEach((t, i) => { const s = i ? 1 : -1; this.tr[i] += (this.v + w * 1.36 * s) * dt; if (this.trl?.[i] === this.tr[i]) return; const N = m.NS, r = .47, H = 2.02, Lp = 4 * H + 2 * PI * r; for (let n = 0; n < N; n++) { let u = (n / N * Lp + this.tr[i]) % Lp; if (u < 0) u += Lp; let x, y, an; if (u < 2 * H) { x = H - u; y = .05; an = PI; } else if ((u -= 2 * H) < PI * r) { const a = u / r; x = -H - Math.sin(a) * r; y = .52 - Math.cos(a) * r; an = PI - a; } else if ((u -= PI * r) < 2 * H) { x = -H + u; y = .99 - .035 * Math.sin(u / (2 * H) * PI); an = 0; } else { const a = (u - 2 * H) / r; x = H + Math.sin(a) * r; y = .52 + Math.cos(a) * r; an = -a; } _d.position.set(x, y, 0); _d.rotation.set(0, 0, an, 'XYZ'); _d.scale.set(1, 1, 1); _d.updateMatrix(); t.setMatrixAt(n, _d.matrix); } t.instanceMatrix.needsUpdate = true; }); this.trl = [...this.tr];
  }
  reset() { this.pose(); this.work = false; super.reset(); this.anim(0); }
}

/* ---------- kamery ---------- */
const VIEWS = ['Za strojem', 'S vysílačkou', 'Z kabiny']; const cam = { p: V(0, 5, 0), t: V(0, 1, 0), ox: 0, oy: 0, zoom: 1, snap: true, man: null, fov: 46 };
function cameraStep(dt) {
  const v = fleet[cur], ex = v.kind === 'bagr', hd = v.yaw + (ex ? v.sl : 0), port = innerWidth < innerHeight; let fov = port ? 62 : 46, P, T; const k = cam.snap ? 1 : 1 - Math.exp(-dt * 4.5);
  if (view === 2) {
    const o = ex ? v.m.up : v.m.root, e = ex ? V(.42, 1.62, -.99) : (v.oko || V(2.42, 2.36, -.6)).clone(); o.updateMatrixWorld(true); const f = V(1, 0, 0).applyAxisAngle(V(0, 0, 1), clamp((ex ? -.12 : -.13) - cam.oy, -1, .8)).applyAxisAngle(V(0, 1, 0), clamp(cam.ox, -2.6, 2.6) + (ex ? -.12 : 0)); const q = o.localToWorld(e.clone()); T = o.localToWorld(e.clone().add(f)); camera.position.copy(q); camera.up.set(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); camera.near = .06; camera.fov = port ? 80 : 68; camera.updateProjectionMatrix(); camera.lookAt(T); cam.snap = true; return;
  }
  camera.up.set(0, 1, 0); camera.near = .3;
  if (view === 1) {
    if (!cam.man) { const a = hd + 2.2; cam.man = V(v.x + Math.cos(a) * 15, 0, v.z - Math.sin(a) * 15); } const d = Math.hypot(v.x - cam.man.x, v.z - cam.man.z), far = 24; if (d > far) { const s = Math.min(1, (d - far) / d * (cam.snap ? 1 : dt * 2.2)); cam.man.x += (v.x - cam.man.x) * s; cam.man.z += (v.z - cam.man.z) * s; } if (d < 8) { cam.man.x -= (v.x - cam.man.x) / Math.max(d, .1) * dt * 3; cam.man.z -= (v.z - cam.man.z) / Math.max(d, .1) * dt * 3; }
    const a = cam.ox, dx = cam.man.x - v.x, dz = cam.man.z - v.z; P = V(v.x + dx * Math.cos(a) + dz * Math.sin(a), 0, v.z - dx * Math.sin(a) + dz * Math.cos(a)); P.y = surf(P.x, P.z) + 1.75 + Math.max(0, cam.oy) * 6; { const q = v.link ? -2.6 : 0; T = V(v.x + Math.cos(hd) * q, v.y + (ex ? 2 : 1.6), v.z - Math.sin(hd) * q); } fov = clamp(2 * Math.atan((ex ? 6.4 : v.link ? 9 : 5) * cam.zoom / Math.max(d, 6)) * 57.3, 14, 72) * (port ? 1.35 : 1);
  } else {
    const wk = ex && v.work, a = hd + PI + (wk ? -.55 : ex ? -.35 : .22) + cam.ox, el = clamp((wk ? .36 : .3) + cam.oy, .03, 1.35), tn = v.kind === 'tahac', D = (wk ? 15.5 : ex ? 15 : v.link ? 20 : 13.5) * cam.zoom * (port ? 1.25 : 1), ah = wk ? 3.4 : ex ? 1 : v.link ? -2.4 : tn ? 1.6 : .6; T = V(v.x + Math.cos(hd) * ah, v.y + (wk ? 2.1 : 1.8), v.z - Math.sin(hd) * ah); P = V(T.x + Math.cos(a) * Math.cos(el) * D, T.y + Math.sin(el) * D, T.z - Math.sin(a) * Math.cos(el) * D); fov += Math.min(6, Math.abs(v.v) * .5);
  }
  P.y = Math.max(P.y, surf(P.x, P.z) + .7); cam.p.lerp(P, k); cam.t.lerp(T, cam.snap ? 1 : 1 - Math.exp(-dt * 8)); cam.p.y = Math.max(cam.p.y, surf(cam.p.x, cam.p.z) + .6); cam.fov = cam.snap ? fov : lerp(cam.fov, fov, 1 - Math.exp(-dt * 5)); cam.snap = false; camera.position.copy(cam.p); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.t);
}

/* ---------- smyčka ---------- */
const fleet = [], all = []; // fleet = kanály 1 až 4, all = i návěs
function setup() {
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(46, 1, .3, 1400); renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; document.getElementById('stage').prepend(renderer.domElement);
  buildWorld(scene); initBranky(scene); const env = () => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(skyTex).texture; }; env(); renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { texs.forEach(t => { t.needsUpdate = true; }); sun.shadow.map?.dispose(); sun.shadow.map = null; env(); }, 50)); scene.environmentIntensity = .75;
  scene.add(new THREE.HemisphereLight('#cfe0ef', '#7d7357', .55)); sun = new THREE.DirectionalLight('#fff0d8', 3.1); sun.castShadow = true; const s = [1024, 2048, 3072][opt.q]; sun.shadow.mapSize.set(s, s); const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 10; c.far = 190; sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; scene.add(sun, sun.target);
  initFx(); fleet.push(new Bagr({ x: -30, z: -20, yaw: 2.43 }), new Tatra({ x: -24.2, z: -23.4, yaw: -PI / 2 })); { const n = new Naves({ x: 53, z: -24, yaw: -PI / 2 }); all.push(n); fleet.push(new Liaz({ x: 52, z: -14.5, yaw: -PI / 2, n }), new Trial({ x: TRI.x, z: 3.4, yaw: -PI / 2 })); all.push(...fleet); } baseSand = sandIn(ZONE.x, ZONE.z, ZONE.r + 2); size(); addEventListener('resize', size);
}
let hust = 1, f60 = 0, n60 = -120; // hustota bodů se sama sníží, když počítač nestíhá
function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, [1, 1.5, 2][opt.q], Math.sqrt([1.6e6, 2.8e6, 4.2e6][opt.q] / (w * h))) * hust); renderer.setSize(w, h); camera.aspect = w / h; const p = document.getElementById('tx').getBoundingClientRect(), port = w < h, off = port ? (h - p.top) * .42 : h > 520 ? (h - p.top) * .34 : h * .08; camera.setViewOffset(w, h, 0, off, w, h); camera.updateProjectionMatrix(); cam.snap = true; }
function step(dt) { // jeden krok hry
  time += dt; const inp = readInput(dt); fleet.forEach((v, i) => v.control(dt, i === cur ? inp : null)); brankyKrok(dt); relaxSand(2); fx(dt); delivered = Math.max(0, sandIn(ZONE.x, ZONE.z, ZONE.r + 2) - baseSand) * TON; if (delivered < .05) delivered = 0;
  const v = fleet[cur]; sfx.tune(v); for (const q of fleet) if (q.m.beacon) q.m.beacon.emissiveIntensity = q.lights && time % 1 < .5 ? 5 : .15;
  for (const q of fleet) { q.m.head.emissiveIntensity = q.lights ? 3.2 : .12; if (q.m.tail) { q.m.tail.emissiveIntensity = q.inT * q.v < -.05 || (q === v && !q.inT && Math.abs(q.v) > .4) ? 3.2 : q.lights ? 1 : .1; q.m.amber.emissiveIntensity = (q.ang > .02 || (q === v && Math.abs(q.steer) > .5 && Math.abs(q.v) < 5 && q.v)) && time % .8 < .4 ? 3.5 : .1; if (q.n) { q.n.m.tail.emissiveIntensity = q.link ? q.m.tail.emissiveIntensity : .1; q.n.m.amber.emissiveIntensity = q.link ? q.m.amber.emissiveIntensity : .1; } } }
  const load = v.kind === 'bagr' ? Math.min(1, v.hyd || 0) : Math.abs(v.inT); if (R() < dt * (3 + load * 9)) { const p = v.kind === 'bagr' ? v.m.up.localToWorld(V(-1.38, 1.95, .82)) : v.m.root.localToWorld(v.vyf ? v.vyf.clone() : V(1.0, .48, -1.2)); puff(p.x, p.y, p.z, .06 + load * .13, '#4c4c4e', 1.1, .28); }
}
function draw(dt) { cameraStep(dt); drawSand(); if (vodaM) { vodaM.normalMap.offset.y = -time * .05 % 1; vodaM.normalMap.offset.x = Math.sin(time * .2) * .04; } mapaKresli(dt); const v = fleet[cur], gl = view === 2; if (glassM.userData.on !== gl) { glassM.userData.on = gl; glassM.opacity = gl ? .08 : .42; } sun.position.set(v.x - 46, 74, v.z + 38); sun.target.position.set(v.x, 0, v.z); renderer.render(scene, camera); }
function restart() { pile(); falls.length = 0; fleet.forEach(v => v.reset()); cam.snap = true; cam.man = null; baseSand = 0; hudMode(); toast('Všechno je zase na začátku.'); }
let last = 0, slow = 0, slowN = 0, lastErr = '';
function loop(t) { requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); try { step(dt); draw(dt); hud(dt); } catch (e) { if (lastErr !== e.message) console.error(e); lastErr = e.message; }
  if (raw < .25 && document.visibilityState === 'visible') { if (++n60 > 0) f60 += raw; if (n60 === 90) { if (f60 / 90 > .021 && hust > .7) { hust *= .88; const s = cam.snap; size(); cam.snap = s; } f60 = n60 = 0; } slow += raw; if (++slowN === 150) { if (slow / 150 > .045 && opt.q > 0 && !store.get('qfix', false)) { opt.q--; store.set('q', opt.q); renderer.shadowMap.needsUpdate = true; size(); document.getElementById('qual').value = opt.q; } slow = slowN = 0; } } }
