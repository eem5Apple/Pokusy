// Jízda nových strojů: Liaz s návěsem, trialová Tatra 813, branky a mapa
function kolaAnim(v, dt, zdvih) {
  for (const w of v.m.wheels) { const H = v.H[w.i], rov = v.rawY + v.kx * w.x + v.kz * w.z; const c = clamp(H - rov, -zdvih, zdvih) - (v.lean || 0) * w.z * .6; w.y = w.y === undefined || !dt ? c : lerp(w.y, c, 1 - Math.exp(-dt * 16)); w.h.position.y = w.r + w.y; if (w.front) w.h.rotation.y = (v.sa || 0) * (v.zadS && w.x < 2 ? .62 : 1); w.sp.rotation.z = -v.odo / w.r * w.s; if (w.pol) w.pol.rotation.set(0, w.s > 0 ? -PI / 2 : PI / 2, Math.atan2(w.h.position.y - .84, .9)); }
}
const solidBox = (v, p, h) => boxDepth({ ...v.foot(), h }, p);

class Naves extends Stroj {
  constructor(o) { super(buildNaves(), { name: 'Návěs', kind: 'naves', hx: 4.95, hz: 1.28, cx: 2.25, pts: [[0, -1.06], [0, 1.06]], press: .25, soft: 0, ...o }); this.m.nohy.visible = true; }
  // počátek je na zemi mezi nápravami, vpředu návěs nese točnice nebo nohy
  sense() { const h = this.pts.map(p => { const [x, z] = this.toW(...p); return surf(x, z); }); this.H = h; const y = (h[0] + h[1]) / 2; this.kz = clamp((h[1] - h[0]) / 2.12, -.45, .45); this.rawR = -Math.atan(this.kz); this.rawY = y; const t = this.tah, [lx, lz] = this.toW(NAV.noha, 0); const fy = t && !t.tipTo ? t.obj.localToWorld(V(Liaz.TX, NAV.hk, 0)).y - NAV.hk : null; this.kx = fy === null ? (surf(lx, lz) - y) / NAV.noha : (fy - y) / NAV.Lk; this.kx = clamp(this.kx, -.5, .5); this.rawP = Math.atan(this.kx); }
  // osa návěsu se stáčí za čepem (tažení i couvání)
  za(hx, hz) { const a = Math.atan2(-(hz - this.z), hx - this.x); return { x: hx - Math.cos(a) * NAV.Lk, z: hz + Math.sin(a) * NAV.Lk, a }; }
  cep() { return this.toW(NAV.Lk, 0); }
  footS() { return { ...this.foot(...this.toW(-1.45 + 0, 0)), hx: 3.45 }; } // část za nohami: pod předek může zajet tahač
  krok(dt) { const x0 = this.x, z0 = this.z, t = this.tah; if (t) { const [hx, hz] = t.toW(Liaz.TX, 0), e = Math.exp(-dt * 5); this.off = [this.off[0] * e, this.off[1] * e]; const p = this.za(hx + this.off[0], hz + this.off[1]); this.x = p.x; this.z = p.z; this.yaw = p.a; const s = (this.x - x0) * Math.cos(this.yaw) - (this.z - z0) * Math.sin(this.yaw); this.odo += s; this.rutO += Math.abs(s); if (this.rutO > .12) { this.rutO = 0; for (const p of this.pts) { const [x, z] = this.toW(...p); rut(x, z, Math.sin(this.yaw), Math.cos(this.yaw), this.press); } } }
    this.sense(); const k = 1 - Math.exp(-dt * 11); this.y = lerp(this.y, this.rawY, k); this.pitch = t ? this.rawP : lerp(this.pitch, this.rawP, k); this.roll = lerp(this.roll, this.rawR, k); this.lean = lerp(this.lean, t ? clamp(-t.v * (t.wz || 0) * .008, -.04, .04) : 0, Math.min(1, dt * 4)); this.lh = lerp(this.lh ?? 1, t ? 0 : 1, Math.min(1, dt * 3)); this.m.nohy.position.y = 1.08 + (1 - this.lh) * .42; this.apply(); kolaAnim(this, dt, .2); }
  solidAt(p) { return solidBox(this, p, 3.8); }
}
class Liaz extends Stroj {
  static TX = .3;
  constructor(o) { super(buildLiaz(), { name: 'Liaz 110', kind: 'tahac', hx: 3.15, hz: 1.27, cx: 2.02, pts: [[3.7, -1.02], [3.7, 1.02], [0, -1.1], [0, 1.1]], press: .3, soft: .008, P: { acc: 3, coast: 2, rev: .3, vmax: { silnice: 14, hlina: 7, trava: 5.5, pisek: 2.6, voda: 2.5 } }, oko: V(4.0, 2.42, -.6), vyf: V(2.5, .5, -1.25), ton: .92, ...o }); this.srovnej(); }
  srovnej() { if (!this.n) return; const n = this.n, [x, z] = this.toW(Liaz.TX - NAV.Lk, 0); n.x = x; n.z = z; n.yaw = this.yaw; n.off = [0, 0]; n.tah = this; this.link = n; n.place(); n.krok(0); }
  mass() { return this.link ? 1.55 : 1; }
  gama() { return this.link ? wrap(this.yaw - this.link.yaw) : 0; }
  // couvání s návěsem: páčka říká, kam má jet konec návěsu, řízení tahače si to dopočítá
  turn() {
    const L = 3.7, mx = this.link ? .58 : .62; let d = -this.steer * mx / (1 + (this.v / 9) ** 2); if (this.link && this.v > 0) { const g = this.gama(); if (g * d > 0) d *= clamp((1.12 - Math.abs(g)) / .35, .25, 1); } const zp = this.link && opt.assist && (this.v < -.03 || this.inT < -.05);
    if (zp) { const g = this.gama(), v = Math.min(this.v, -.4), gd = -this.steer * .62, w = v * Math.sin(g) / NAV.Lk + (gd - g) * Math.abs(v) * .85; d = clamp(Math.atan(w * L / v), -.62, .62); }
    this.sa = lerp(this.sa || 0, d, .25); return this.v * Math.tan(this.sa) / L;
  }
  kab(x, z, a) { return { x: x + Math.cos(a) * 3.95, z: z - Math.sin(a) * 3.95, a, hx: 1.22, hz: 1.27 }; }
  hit(x, z, a) {
    let d = super.hit(x, z, a); const n = this.n; if (!n) return d;
    if (!this.link) return d + satDepth(this.foot(x, z, a), n.footS()) + satDepth(this.kab(x, z, a), n.foot());
    const c = Math.cos(a), s = Math.sin(a), p = this.rovne ? { x: x + c * (Liaz.TX - NAV.Lk), z: z - s * (Liaz.TX - NAV.Lk), a } : n.za(x + c * Liaz.TX + n.off[0], z - s * Liaz.TX + n.off[1]); this.zlom = Math.abs(wrap(a - p.a)) - 1.2; return d + n.hit(p.x, p.z, p.a) + Math.max(0, this.zlom);
  }
  proc() { return this.link && this.zlom > -.03 ? 'Souprava je zlomená. Popojeď kousek dopředu.' : null; }
  blizko() { if (this.link) return false; const [a, b] = this.toW(Liaz.TX, 0), [c, e] = this.n.cep(); return Math.hypot(a - c, b - e) < 1.25 && Math.abs(wrap(this.yaw - this.n.yaw)) < .75; }
  spoj() {
    if (this.tipTo) return; if (Math.abs(this.v) > .5) { hint('Nejdřív zastav.'); return; } const n = this.n;
    if (this.link) { this.link = null; n.tah = null; toast('Návěs je odpojený. Popojeď dopředu.'); sfx.thud(2); } else if (this.blizko()) { const [a, b] = this.toW(Liaz.TX, 0), [c, e] = n.cep(); n.off = [c - a, e - b]; n.tah = this; this.link = n; toast('Návěs je připojený. Můžeš jet.'); sfx.thud(3); } else toast('Zacouvej točnicí pod předek návěsu a zkus to znovu.');
  }
  upright() { this.rovne = true; super.upright(); this.rovne = false; if (this.link) this.srovnej(); }
  reset() { super.reset(); this.sa = 0; this.srovnej(); }
  control(dt, inp) { this.move(dt, inp ? inp.ly : 0, inp ? inp.rx : 0); this.n.krok(dt); kolaAnim(this, dt, .2); const b = this.blizko(); if (b && !this.bl && inp && this.v < 0) hint('Jsi pod návěsem. Zastav a klepni na „Připojit návěs“.'); this.bl = b; if (Math.abs(this.v) < .3 && inp && Math.abs(this.x - PUMP.x) < 7 && Math.abs(this.z - PUMP.z) < 5) natankuj(this, dt); }
  solidAt(p) { return solidBox(this, p, 3.1); }
  stat() { return { l: this.link ? 'Návěs připojený' : this.blizko() ? 'Můžeš připojit' : 'Návěs odpojený', f: null }; }
}
class Trial extends Stroj {
  constructor(o) { super(build813(), { name: 'Tatra 813', kind: 'trial', hx: 4.25, hz: 1.34, cx: .22, pts: [2.7, 1.05, -1.15, -2.6].flatMap(x => [[x, -1.06], [x, 1.06]]), press: .4, soft: .012, zadS: true, P: { acc: 5.2, coast: 3, rev: .55, tr: .8, tp: 1.05, vmax: { silnice: 11, hlina: 7, trava: 8, pisek: 5, voda: 4 } }, oko: V(3.05, 2.5, -.6), vyf: V(.78, 3.05, .5), ton: .78, ...o }); this.zacni(); }
  zacni() { this.cas = 0; this.jede = false; for (const b of branky) b.ok = false; }
  turn() { const d = -this.steer * .56 / (1 + (this.v / 8) ** 2); this.sa = d; return this.v * Math.tan(d) / 3.7; }
  sense() { super.sense(); let n = 0; for (const x of [2.1, 0, -1.9]) { const [a, b] = this.toW(x, 0); n = Math.max(n, surf(a, b) + .5 - .62 - (this.rawY + this.kx * x)); } this.rawY += clamp(n, 0, .5); } // břicho nesmí projít hřebenem
  control(dt, inp) {
    this.move(dt, inp ? inp.ly : 0, inp ? inp.rx : 0); kolaAnim(this, dt, .38); if (this.tipTo) return;
    if (this.jede) this.cas += dt; const f = this.foot();
    for (const b of branky) { if (b.ok) continue; const dx = this.x - b.x, dz = this.z - b.z, c = Math.cos(b.a), s = Math.sin(b.a), u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(v) < 2.4 && b.u !== undefined && Math.sign(u) !== Math.sign(b.u) && Math.abs(u) < 2) { if (!this.jede) { this.jede = true; this.cas = 0; } b.ok = true; sfx.cink(); const n = branky.filter(q => q.ok).length; if (n === branky.length) { const best = store.get('trial', 0), t = this.cas; if (!best || t < best) store.set('trial', t); toast('Trial zvládnutý za ' + mss(t) + (best && t >= best ? '. Nejlepší je ' + mss(best) + '.' : '. Nový rekord!')); this.jede = false; this.hotovo = 6; } else toast('Branka ' + (branky.indexOf(b) + 1) + ' projetá. Zbývá ' + (branky.length - n) + '.'); } b.u = u; }
    if (this.hotovo > 0 && (this.hotovo -= dt) <= 0) this.zacni();
  }
  reset() { super.reset(); this.zacni(); }
  solidAt(p) { return solidBox(this, p, 3.2); }
  stat() { const n = branky.filter(b => b.ok).length; return { l: 'Branky ' + n + '/' + branky.length, f: n / branky.length }; }
}
const mss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function natankuj(v, dt) { v.tank = (v.tank || 0) + dt; if (v.tank > 2.5 && !v.plna) { v.plna = 1; sfx.cink(); toast('Nádrž je plná. Šťastnou cestu!'); } }
function brankyKrok(dt) {
  const krok = (t, b) => { let hit = false; for (const v of all) { const f = v.foot(), dx = t.x - f.x, dz = t.z - f.z, c = Math.cos(f.a), s = Math.sin(f.a), x = dx * c - dz * s, z = dx * s + dz * c; if (Math.abs(x) < f.hx + .1 && Math.abs(z) < f.hz + .1) { hit = true; if (t.ohyb < .1) t.smer = Math.atan2(-(t.z - v.z), t.x - v.x); break; } } t.ohyb = lerp(t.ohyb, hit ? 1.5 : 0, Math.min(1, dt * (hit ? 12 : 1.6))); t.h.quaternion.setFromAxisAngle(V(Math.sin(t.smer), 0, Math.cos(t.smer)), -t.ohyb); if (b) t.vl.material.color.set(b.ok ? '#7fd06b' : '#ffffff'); };
  for (const t of znacky) krok(t); for (const b of branky) for (const t of b.tyce) krok(t, b);
}
/* mapka v rohu */
let mapT = 0; const BARVY = ['#f0a00f', '#d4161c', '#2f8fc4', '#8e1fb0'];
function mapaKresli(dt) { if ((mapT -= dt) > 0) return; mapT = .15; const e = document.getElementById('mapa'); if (!e || e.hidden) return; const c = e.getContext('2d'), w = e.width, h = e.height, k = w / MAPA.w; c.drawImage(mapC, 0, 0, w, h); const X = x => (x - MAPA.x0) * k, Z = z => (z - MAPA.z0) * k; const n = fleet[2].n; c.save(); c.translate(X(n.x), Z(n.z)); c.rotate(-n.yaw); c.fillStyle = '#dd6f1c'; c.fillRect(-3 * k, -1.8 * k, 10 * k, 3.6 * k); c.restore();
  for (const i of [0, 1, 2, 3].sort((a, b) => (a === cur) - (b === cur))) { const v = fleet[i], x = clamp(X(v.x), 10, w - 10), y = clamp(Z(v.z), 10, h - 10), r = i === cur ? 11 : 8; c.save(); c.translate(x, y); if (i === cur) { c.save(); c.rotate(-v.yaw); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(r + 9, 0); c.lineTo(r - 4, -8); c.lineTo(r - 4, 8); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = BARVY[i]; c.fill(); c.lineWidth = i === cur ? 3 : 1.5; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#fff'; c.font = '700 ' + (i === cur ? 15 : 12) + 'px ' + FT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 0, 1); c.restore(); } }
