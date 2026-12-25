// Koleje: díly podle geometrie H0 (Piko A), spojování, graf trati, úseky, vlakové cesty. Bez 3D.
const PI = Math.PI, D15 = PI / 12, D30 = PI / 6;
export const SP = 6.188, RAD = { 1: 36, 2: 42.188, 3: 48.375, 4: 54.563, 9: 90.797 };
const S = l => () => ({ paths: [{ a: 0, b: 1, segs: [[l, 0]] }] }), CV = (r, an) => m => ({ paths: [{ a: 0, b: 1, segs: [[RAD[r] * an, m / RAD[r]]] }] });
export const TYPES = {
  s239: { n: 'Rovná 239 mm', f: S(23.907) }, s231: { n: 'Rovná 231 mm', f: S(23.093) }, s119: { n: 'Rovná 119 mm', f: S(11.954) }, s62: { n: 'Rovná 62 mm', f: S(6.188) },
  c1: { n: 'Oblouk R1, 30°', f: CV(1, D30), c: 1 }, c2: { n: 'Oblouk R2, 30°', f: CV(2, D30), c: 1 }, c3: { n: 'Oblouk R3, 30°', f: CV(3, D30), c: 1 }, c4: { n: 'Oblouk R4, 30°', f: CV(4, D30), c: 1 },
  c2h: { n: 'Oblouk R2, 15°', f: CV(2, D15), c: 1 }, c3h: { n: 'Oblouk R3, 15°', f: CV(3, D15), c: 1 }, c9: { n: 'Oblouk R9, 15°', f: CV(9, D15), c: 1 },
  w: { n: 'Výhybka 15°', sw: 1, c: 1, f: m => ({ paths: [{ a: 0, b: 1, segs: [[23.907, 0]] }, { a: 0, b: 2, segs: [[RAD[9] * D15, m / RAD[9]]] }] }) },
  bw: { n: 'Oblouková výhybka', sw: 1, c: 1, f: m => ({ paths: [{ a: 0, b: 1, segs: [[SP, 0], [RAD[2] * D30, m / RAD[2]]] }, { a: 0, b: 2, segs: [[RAD[2] * D30, m / RAD[2]]] }] }) },
  k15: { n: 'Křížení 15°', x: 1, c: 1, f: m => { const c = 11.954, a = m * D15; return { paths: [{ a: 0, b: 1, segs: [[23.907, 0]] }, { a: 2, b: 3, at: [c - Math.cos(a) * c, -Math.sin(a) * c, a], segs: [[23.907, 0]] }] }; } },
  k30: { n: 'Křížení 30°', x: 1, c: 1, f: m => { const c = 5.977, a = m * D30; return { paths: [{ a: 0, b: 1, segs: [[11.954, 0]] }, { a: 2, b: 3, at: [c - Math.cos(a) * c, -Math.sin(a) * c, a], segs: [[11.954, 0]] }] }; } },
  end: { n: 'Zarážedlo', f: () => ({ paths: [{ a: 0, b: null, segs: [[SP, 0]] }] }) },
  flex: { n: 'Dopojovací kolej', f: null }
};
export const adv = (p, l, k) => k ? { x: p.x + (Math.sin(p.a + k * l) - Math.sin(p.a)) / k, z: p.z - (Math.cos(p.a + k * l) - Math.cos(p.a)) / k, a: p.a + k * l } : { x: p.x + Math.cos(p.a) * l, z: p.z + Math.sin(p.a) * l, a: p.a };
export const nrm = a => { a = (a + PI) % (2 * PI); if (a < 0) a += 2 * PI; return a - PI; };
export const def = p => p.t === 'flex' ? { paths: [{ a: 0, b: 1, segs: p.segs }] } : TYPES[p.t].f(p.m || 1);
export const isSw = p => !!TYPES[p.t].sw;
// Konce dílu ve světě: pozice, směr ven, výška
export function conns(p) {
  const d = def(p), out = [], c = Math.cos(p.a), s = Math.sin(p.a), W = (x, z, a) => ({ x: p.x + x * c - z * s, z: p.z + x * s + z * c, a: nrm(p.a + a) });
  for (const q of d.paths) {
    let e = { x: q.at ? q.at[0] : 0, z: q.at ? q.at[1] : 0, a: q.at ? q.at[2] : 0 };
    if (!out[q.a]) out[q.a] = { p, i: q.a, ...W(e.x, e.z, e.a + PI), h: p.h0 || 0 };
    for (const [l, k] of q.segs) e = adv(e, l, k); if (q.b != null) out[q.b] = { p, i: q.b, ...W(e.x, e.z, e.a), h: p.h1 ?? p.h0 ?? 0 };
  } return out;
}
// Položí díl koncem ci na volný konec E
export function attach(t, m, E, ci = 0, x = {}) {
  const p = { t, m, x: 0, z: 0, a: 0, h0: 0, h1: 0, ...x }, c = conns(p)[ci], a = nrm(E.a + PI - c.a), co = Math.cos(a), si = Math.sin(a);
  p.a = a; p.x = E.x - (c.x * co - c.z * si); p.z = E.z - (c.x * si + c.z * co); const dh = x.dh || 0; delete p.dh; if (ci === 0) { p.h0 = E.h; p.h1 = E.h + dh; } else { p.h1 = E.h; p.h0 = E.h + dh; } return p;
}
// Dopojovací kolej: dva navazující oblouky mezi libovolnými konci
export function biarc(A, B) { // A: pozice a směr jízdy; B: pozice a směr jízdy při příjezdu
  const vx = B.x - A.x, vz = B.z - A.z, t1 = [Math.cos(A.a), Math.sin(A.a)], t2 = [Math.cos(B.a), Math.sin(B.a)], vv = vx * vx + vz * vz, vt = vx * (t1[0] + t2[0]) + vz * (t1[1] + t2[1]), k = 2 * (1 - t1[0] * t2[0] - t1[1] * t2[1]);
  let d; if (k < 1e-6) { const q = vx * t2[0] + vz * t2[1]; if (Math.abs(q) < 1e-6) return null; d = vv / (4 * q); } else d = (-vt + Math.sqrt(vt * vt + k * vv)) / k; if (!(d > 0)) return null;
  const px = (A.x + B.x + d * (t1[0] - t2[0])) / 2, pz = (A.z + B.z + d * (t1[1] - t2[1])) / 2, segs = []; let p = A;
  for (const q of [[px, pz], [B.x, B.z]]) { const dx = q[0] - p.x, dz = q[1] - p.z, L = Math.hypot(dx, dz); if (L < .01) continue; const cr = Math.cos(p.a) * dz - Math.sin(p.a) * dx, dt = Math.cos(p.a) * dx + Math.sin(p.a) * dz, an = 2 * Math.atan2(cr, dt); const cu = 2 * cr / (L * L); const l = Math.abs(cu) < 1e-5 ? L : an / cu; if (l < 0 || Math.abs(an) > PI * 1.5) return null; segs.push([l, Math.abs(cu) < 1e-5 ? 0 : cu]); p = adv(p, l, Math.abs(cu) < 1e-5 ? 0 : cu); }
  return segs;
}
// oblouk – rovinka – oblouk se skutečnými poloměry (vrací všechna řešení)
export function csc(A, B) {
  const out = [], T = 2 * PI, md = a => { a = ((a % T) + T) % T; return a > T - 1e-4 ? 0 : a; };
  for (const r of [54.6, 48.4, 42.2, 36]) for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
    const c1 = [A.x - Math.sin(A.a) * s1 * r, A.z + Math.cos(A.a) * s1 * r], c2 = [B.x - Math.sin(B.a) * s2 * r, B.z + Math.cos(B.a) * s2 * r], dx = c2[0] - c1[0], dz = c2[1] - c1[1], D = Math.hypot(dx, dz); let h, L;
    if (s1 === s2) { if (D < .05) { h = B.a; L = 0; } else { h = Math.atan2(dz, dx); L = D; } } else { if (D < 2 * r) continue; L = Math.sqrt(D * D - 4 * r * r); h = Math.atan2(dz, dx) + s1 * Math.asin(2 * r / D); }
    const t1 = md((h - A.a) * s1), t2 = md((B.a - h) * s2); if (t1 + t2 > 5.2) continue; const g = [[t1 * r, s1 / r], [L, 0], [t2 * r, s2 / r]].filter(q => q[0] > .02); if (g.length) out.push({ g, r, len: g.reduce((a, q) => a + q[0], 0) });
  } return out;
}
export function joins(E, F, x = {}) { const l = csc({ x: E.x, z: E.z, a: E.a }, { x: F.x, z: F.z, a: F.a + PI }).map(q => ({ p: { t: 'flex', m: 1, x: E.x, z: E.z, a: E.a, h0: E.h, h1: F.h, segs: q.g, ...x }, r: q.r, len: q.len })), b = flexTo(E, F, x); if (b) l.push(b); return l.filter(q => { let e = { x: E.x, z: E.z, a: E.a }; for (const [n, k] of q.p.segs) e = adv(e, n, k); return Math.hypot(e.x - F.x, e.z - F.z) < .1; }); }
export function flexTo(E, F, x = {}) { const s = biarc({ x: E.x, z: E.z, a: E.a }, { x: F.x, z: F.z, a: F.a + PI }); if (!s) return null; const r = Math.min(...s.map(q => q[1] ? 1 / Math.abs(q[1]) : 1e9)); return { p: { t: 'flex', m: 1, x: E.x, z: E.z, a: E.a, h0: E.h, h1: F.h, segs: s, ...x }, r, len: s.reduce((a, q) => a + q[0], 0) }; }
export const fits = (a, b, tol = .9) => Math.hypot(a.x - b.x, a.z - b.z) < tol && Math.abs(nrm(a.a + PI - b.a)) < .09 && Math.abs(a.h - b.h) < .6;

let eid = 0;
export class Edge {
  constructor(p, i, q) { this.id = eid++; this.p = p; this.pi = i; const c = Math.cos(p.a), s = Math.sin(p.a), a = q.at || [0, 0, 0]; let e = { x: p.x + a[0] * c - a[1] * s, z: p.z + a[0] * s + a[1] * c, a: p.a + a[2] }; this.sg = []; let o = 0; for (const [l, k] of q.segs) { this.sg.push({ o, l, k, ...e }); e = adv(e, l, k); o += l; } this.len = o; this.h0 = p.h0 || 0; this.h1 = p.h1 ?? this.h0; this.m0 = this.m1 = (this.h1 - this.h0) / o; }
  y(s) { const L = this.len, t = s / L, u = t * t, w = u * t; if (this.h0 === this.h1 && !this.m0 && !this.m1) return this.h0; return (2 * w - 3 * u + 1) * this.h0 + (w - 2 * u + t) * L * this.m0 + (3 * u - 2 * w) * this.h1 + (w - u) * L * this.m1; }
  at(s) { let g = this.sg[0]; for (const q of this.sg) if (q.o <= s) g = q; const r = adv(g, s - g.o, g.k); r.y = this.y(s); r.k = g.k; return r; }
  side(s, l, u = 0) { const p = this.at(s); return { x: p.x - Math.sin(p.a) * l, y: p.y + u, z: p.z + Math.cos(p.a) * l, a: p.a, k: p.k }; }
}
export const FOUL = 5.3, BOARDS = { S: { n: '200 × 100 cm', w: 200, d: 100 }, M: { n: '300 × 150 cm', w: 300, d: 150 }, L: { n: 'tvar L, 300 × 200 cm', w: 300, d: 200, cut: [0, 0] } };
// Obrys desky (L: výřez vpravo dole)
export const outline = b => b === 'L' ? [[-150, -100], [150, -100], [150, 0], [-40, 0], [-40, 100], [-150, 100]] : (({ w, d }) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]])(BOARDS[b]);
export const inBoard = (b, x, z, m = 0) => { const { w, d } = BOARDS[b]; if (Math.abs(x) > w / 2 - m || Math.abs(z) > d / 2 - m) return false; return !(b === 'L' && x > -40 - m && z > -m); };

export function freeEnds(pieces) { const all = pieces.flatMap(p => conns(p).filter(Boolean)); return all.filter(c => !all.some(d => d.p !== c.p && fits(c, d))); }

export class Net {
  constructor(L) {
    this.pieces = L.pieces; this.sw = new Map(); this.edges = []; const cs = [], by = new Map();
    for (const p of L.pieces) { const c = conns(p).filter(Boolean); cs.push(...c); const es = def(p).paths.map((q, i) => { const e = new Edge(p, i, q); e.a = c.find(k => k.i === q.a); e.b = q.b == null ? null : c.find(k => k.i === q.b); this.edges.push(e); return e; }); by.set(p, es); }
    this.by = by; for (const c of cs) if (!c.mate) { let b = null, bd = 9; for (const d of cs) if (d.p !== c.p && !d.mate && fits(c, d)) { const q = Math.hypot(c.x - d.x, c.z - d.z); if (q < bd) { bd = q; b = d; } } if (b) { c.mate = b; b.mate = c; } }
    this.conns = cs; for (const e of this.edges) { e.fa = this.leave(e.a, e); e.fb = e.b && this.leave(e.b, e); }
    for (const e of this.edges) { const sl = (c, inv) => { const m = c && c.mate; if (!m) return null; const f = by.get(m.p).find(q => q.a === m || q.b === m); return f; }; const A = sl(e.a), B = sl(e.b), own = (e.h1 - e.h0) / e.len, sA = A ? (A.b === e.a.mate ? 1 : -1) * (A.h1 - A.h0) / A.len : own, sB = B ? (B.a === e.b.mate ? 1 : -1) * (B.h1 - B.h0) / B.len : own; e.m0 = (own + sA) / 2; e.m1 = (own + sB) / 2; }
    this.switches = L.pieces.filter(isSw).sort((a, b) => a.x + a.z * .3 - b.x - b.z * .3); this.switches.forEach((p, i) => { this.sw.set(p, L.sw?.[i] || 0); p.no = i + 1; });
    this.sections();
  }
  leave(c) { return c; }
  // Další kolej za koncem hrany e ve směru d
  next(e, d) { const c = d > 0 ? e.b : e.a; if (!c || !c.mate) return { stop: c ? 'free' : 'bump' }; return this.enter(c.mate); }
  enter(m, any) { const es = this.by.get(m.p), l = es.filter(q => q.a === m || q.b === m).map(q => ({ e: q, d: q.a === m ? 1 : -1 })); if (l.length > 1) return any ? l : l[this.sw.get(m.p)]; const r = l[0]; if (isSw(m.p) && this.sw.get(m.p) !== r.e.pi) r.bad = m.p; return any ? l : r; }
  sections() {
    const X = p => TYPES[p.t].sw || TYPES[p.t].x, cl = new Map(), find = p => { while (cl.get(p) !== p) p = cl.get(p); return p; }; const sp = this.pieces.filter(X); sp.forEach(p => cl.set(p, p)); const lines = [], seen = new Set();
    const walk = (e, d) => { const l = []; let len = 0; for (; ;) { l.push({ e, d, o: len }); seen.add(e); len += e.len; const n = this.next(e, d); if (n.stop) return { l, len, end: null }; if (X(n.e.p)) return { l, len, end: (d > 0 ? e.b : e.a).mate }; if (n.e === l[0].e) return { l, len, loop: 1 }; e = n.e; d = n.d; } };
    for (const c of this.conns) if (X(c.p) && c.mate) { if (X(c.mate.p)) { cl.set(find(c.p), find(c.mate.p)); continue; } const s = this.enter(c.mate); if (seen.has(s.e)) continue; const w = walk(s.e, s.d); if (w.end && w.len < 50) { cl.set(find(c.p), find(w.end.p)); w.l.forEach(q => q.e.short = c.p); } else lines.push({ ...w, ends: [c, w.end] }); }
    for (const e of this.edges) if (!X(e.p) && !seen.has(e)) { let a = e, d = -1; const st = e; for (let i = 0; i < 999; i++) { const n = this.next(a, d); if (n.stop || n.e === st) break; a = n.e; d = n.d; } const w = walk(a, -d); lines.push({ ...w, ends: [null, w.end || null] }); }
    this.lines = lines; const pts = []; for (const e of this.edges) for (let s = 0; s <= e.len; s += 1.5) { const p = e.at(s); pts.push([p.x, p.z, p.y, e]); }
    let no = 1; this.signals = []; lines.forEach((L, i) => { L.i = i; L.set = new Set(L.l.map(q => q.e)); L.l.forEach(q => q.e.line = L); });
    for (const e of this.edges) { const p = X(e.p) ? e.p : e.short; if (p) e.cl = find(p); }
    const byX = []; for (const L of lines) L.ends.forEach((c, k) => { if (!c) return; let d = 2; const mx = Math.min(60, L.len * .42), ot = pts.filter(q => !L.set.has(q[3])); for (; d < mx; d += 1) { const p = this.linePos(L, k ? L.len - d : d); if (!ot.some(q => (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 < FOUL * FOUL && Math.abs(q[2] - p.y) < 4)) break; } const sg = { L, k, d, c, man: 0 }; (L.sig ||= [])[k] = sg; byX.push(sg); });
    for (const s of byX) { const p = this.linePos(s.L, s.k ? s.L.len - s.d : s.d); s.x = p.x; s.z = p.z; s.y = p.y; s.a = p.a + (s.k ? 0 : PI); const q = p; s.e = q.e; s.s = q.s; s.dir = s.k ? q.d : -q.d; }
    byX.sort((a, b) => a.x + a.z * .3 - b.x - b.z * .3).forEach(s => { s.no = no++; this.signals.push(s); }); for (const L of lines) L.sig ||= [];
    this.conf = new Map(); const cp = this.edges.filter(e => e.cl), smp = new Map(cp.map(e => { const a = []; for (let q = 0; q <= e.len; q += 1.5) a.push(e.at(q)); return [e, a]; })), mated = (p, q) => this.conns.some(c => c.p === p && c.mate?.p === q);
    for (const e of cp) for (const f of cp) if (e.id < f.id && e.p !== f.p && !mated(e.p, f.p) && smp.get(e).some(a => smp.get(f).some(b => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 26 && Math.abs(a.y - b.y) < 4))) for (const [x, y] of [[e.p, f.p], [f.p, e.p]]) { if (!this.conf.has(x)) this.conf.set(x, new Set()); this.conf.get(x).add(y); }
    this.pathC = new Map(); lines.forEach((L, i) => L.name = 'Kolej ' + (i + 1));
  }
  linePos(L, s) { s = Math.max(0, Math.min(L.len, s)); let r = L.l[0]; for (const q of L.l) if (q.o <= s) r = q; const t = s - r.o, es = r.d > 0 ? t : r.e.len - t, p = r.e.at(es); if (r.d < 0) p.a += PI; return { ...p, e: r.e, s: es, d: r.d }; }
  lineAt(e, s) { const L = e.line; if (!L) return null; const q = L.l.find(k => k.e === e); return { L, s: q.o + (q.d > 0 ? s : e.len - s), d: q.d }; }
  // Všechny cesty zhlavím od konce c (konec výhybky přivrácený k úseku)
  paths(c) {
    if (this.pathC.has(c)) return this.pathC.get(c); const out = [], go = (m, es, st, dep) => { if (dep > 24) return; for (const n of this.enter(m, true)) { if (es.some(q => q.e.p === n.e.p && !TYPES[n.e.p.t].x)) continue; const st2 = new Map(st); if (isSw(n.e.p)) st2.set(n.e.p, n.e.pi); const es2 = [...es, n]; let e = n.e, d = n.d; const k = d > 0 ? e.b : e.a; if (!k || !k.mate) { out.push({ es: es2, st: st2, line: null }); continue; } const f = this.enter(k.mate, true)[0].e; if (f.line) out.push({ es: es2, st: st2, line: f.line, end: f.line.ends[0] === k ? 0 : f.line.ends[1] === k ? 1 : 0, }); else go(k.mate, es2, st2, dep + 1); } };
    go(c, [], new Map(), 0); this.pathC.set(c, out); return out;
  }
  ok(p) { for (const [w, s] of p.st) if (this.sw.get(w) !== s) return false; return true; }
  div(p) { return p.es.some(q => isSw(q.e.p) && q.e.pi === 1); }
  current(c) { return this.paths(c).find(p => this.ok(p)); }
  // Vlaková cesta z úseku A (směr k konci k, nebo libovolný) do úseku B
  route(A, k, B) {
    let best = null; for (const k0 of k == null ? [0, 1] : [k]) { const q = [{ L: A, k: k0, steps: [], len: 0 }], seen = new Set(); while (q.length) { q.sort((a, b) => a.len - b.len); const n = q.shift(), c = n.L.ends[n.k]; if (!c || seen.has(n.L.i + ':' + n.k)) continue; seen.add(n.L.i + ':' + n.k); for (const p of this.paths(c)) if (p.line) { const steps = [...n.steps, { L: n.L, k: n.k, p }], len = n.len + p.line.len + 30; const merged = new Map(); let bad = false; for (const s of steps) for (const [w, v] of s.p.st) { if (merged.has(w) && merged.get(w) !== v) bad = true; merged.set(w, v); } if (bad) continue; if (p.line === B) { if (!best || len < best.len) best = { steps, len, st: merged }; } else q.push({ L: p.line, k: 1 - p.end, steps, len }); } } } return best;
  }
}

/* ---------- pero pro stavbu hotových kolejišť ---------- */
export class Pen {
  constructor() { this.l = []; this.k = undefined; }
  at(x, z, a, h = 0) { this.c = { x, z, a, h }; return this; }
  put(t, m = 1, o = {}) { const { ci = 0, out = ci ? 0 : 1, dh = 0, k = this.k } = o, p = attach(t, m, this.c, ci, { dh, ...(k ? { k } : {}) }); this.l.push(p); const q = conns(p); this.q = q; if (q[out]) this.c = q[out]; return this; }
  go(s, up = 0, k) { const L = []; for (const w of s.split(' ')) { const [, t, m, n] = w.match(/^([a-z]+\d*h?)(L|R)?(?:\*(\d+))?$/); for (let i = 0; i < (+n || 1); i++) L.push([t, m === 'L' ? -1 : 1]); } const len = ([t, m]) => TYPES[t].f(m).paths[0].segs.reduce((a, q) => a + q[0], 0), T = L.reduce((a, q) => a + len(q), 0); for (const q of L) this.put(q[0], q[1], { dh: up * len(q) / T, k }); return this; }
  end(i) { return this.q[i]; } from(c) { this.c = { ...c }; return this; }
  close(F, k) { if (Math.hypot(F.x - this.c.x, F.z - this.c.z) < .7) return this; const r = flexTo(this.c, F, k ? { k } : {}); if (!r) throw new Error('nelze dopojit ' + JSON.stringify([this.c.x, this.c.z, this.c.a, F.x, F.z, F.a])); this.gap = r; if (r.len > .5) this.l.push(r.p); this.c = { x: F.x, z: F.z, a: F.a + PI, h: F.h }; return this; }
}
