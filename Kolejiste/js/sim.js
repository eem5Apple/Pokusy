// Jízda vlaků, návěstidla, zabezpečení, vlakové cesty. Bez 3D.
import { isSw, conns, nrm } from './track.js';
export const K = 1 / 3.6 * 100 / 87, DEC = 9.5; // km/h → cm/s v měřítku 1:87
let tid = 1;
export class Sim {
  constructor(net, o = {}) { this.net = net; this.trains = []; this.lock = new Map(); this.lineLock = new Map(); this.occ = new Map(); this.lineOcc = new Map(); this.go = new Map(); this.easy = true; this.protect = true; this.stations = new Set(); this.onCrash = () => { }; this.onSwitch = () => { }; Object.assign(this, o); }
  /* ---- vlaky ---- */
  make(def, len, max) { return { ...def, id: tid++, len, max, route: [], S: 0, vel: 0, target: 0, dir: 1, lit: true, auto: false, hold: 0, brk: false, why: '', sig: null }; }
  put(t, L, k) { const n = this.net, sg = L.sig[k], pos = L.loop ? L.len * .5 : k ? L.len - (sg ? sg.d + 3 : 4) : (sg ? sg.d + 3 : 4), p = n.linePos(L, pos), en = L.l.find(q => q.e === p.e), d = k ? en.d : -en.d; t.route = [{ e: p.e, d, o: 0 }]; t.S = d > 0 ? p.s : p.e.len - p.s; t.vel = t.target = 0; t.dir = 1; t.brk = false; t.hold = 0; t.served = null; t.home = [L.i, k]; this.extend(t, true); this.cover(); }
  startAt(t, [x, z, a]) { let b = null, bd = 1e9; for (const e of this.net.edges) if (e.line) for (let s = 0; s < e.len; s += 3) { const p = e.at(s), q = Math.hypot(p.x - x, p.z - z); if (q < bd) { bd = q; b = [e, s, p]; } } const en = b[0].line.l.find(q => q.e === b[0]), f = Math.abs(nrm(b[2].a - a)) < 1.57 ? 1 : -1; this.put(t, b[0].line, f * en.d > 0 ? 1 : 0); }
  spin(t) { const p = this.pos(t, t.S); return Math.sign(p.x * Math.sin(p.a) - p.z * Math.cos(p.a)) || 1; }
  place(t) { // najde volnou kolej pro nový vlak
    this.cover(); const L = this.net.lines.filter(l => l.loop || (!(this.lineOcc.get(l)?.size) && l.len > 24)), F = this.flow(t); if (!L.length) return false;
    const use = l => l.len - (l.sig[0]?.d || 2) - (l.sig[1]?.d || 2) - 4, dead = l => !l.loop && (!l.ends[0] || !l.ends[1]); L.sort((a, b) => (use(b) >= t.len) - (use(a) >= t.len) || dead(a) - dead(b) || this.stations.has(b) - this.stations.has(a) || use(a) - use(b));
    for (const l of L) { let k = l.sig[1] ? 1 : l.sig[0] ? 0 : 1; if (F.size) { if (F.has(l.i + ':1')) k = 1; else if (F.has(l.i + ':0')) k = 0; } else if (l.sig[0]) { this.put(t, l, 1); if (this.spin(t) !== 1) k = 0; } this.put(t, l, k); if (l.loop) for (let i = 0; i < 12 && this.hits(t); i++) { t.S += l.len / 12; this.extend(t, true); this.cover(); } if (!this.hits(t)) return true; t.route = []; this.cover(); } return false;
  }
  // směry, kterými jezdí ostatní vlaky (kolej:konec dosažitelné po směru jízdy)
  flow(t) { const S = new Set(), q = []; for (const o of this.trains) if (o !== t && o.route.length) { const p = this.pos(o, o.S), a = this.net.lineAt(p.e, p.es); if (a?.L) { q.push([a.L, p.d === a.d ? 1 : 0]); break; } } while (q.length) { const [L, k] = q.pop(), h = L.i + ':' + k; if (S.has(h)) continue; S.add(h); const c = L.ends[k]; if (c) for (const p of this.net.paths(c)) if (p.line) q.push([p.line, 1 - p.end]); } return S; }
  hits(t) { for (const c of t.cov || []) for (const o of this.trains) if (o !== t) for (const q of o.cov || []) if (q.e === c.e && q.s0 < c.s1 && c.s0 < q.s1) return true; return false; }
  pos(t, s) { let r = t.route[0]; for (const q of t.route) if (q.o <= s) r = q; const l = Math.max(0, Math.min(r.e.len, s - r.o)), p = r.e.at(r.d > 0 ? l : r.e.len - l); if (r.d < 0) { p.a += Math.PI; p.k = -p.k; } p.e = r.e; p.es = r.d > 0 ? l : r.e.len - l; p.d = r.d; return p; }
  turn(t) { t.route = t.route.map(r => ({ e: r.e, d: -r.d, o: -(r.o + r.e.len) })).reverse(); t.S = t.len - t.S; t.dir = 1; t.target = 0; t.served = null; }
  reverse(t) { t.dir *= -1; t.target = 0; t.served = null; }
  extend(t, set) {
    const n = this.net, fix = x => { if (x.bad && (set || this.easy || t.auto || this.protect) && !this.taken(x.bad, t)) { n.sw.set(x.bad, x.e.pi); this.onSwitch(); return true; } return !x.bad; };
    let l = t.route.at(-1); while (t.S > l.o + l.e.len) { const x = n.next(l.e, l.d); if (x.stop) { t.S = l.o + l.e.len; if (Math.abs(t.vel) > 14 && !set) this.crash(t, 'Vlak dojel na konec koleje.'); t.vel = 0; t.target = 0; break; } if (x.bad && !fix(x)) { t.S = l.o + l.e.len; this.crash(t, `Vlak najel na výhybku ${x.bad.no}, která byla přestavená na druhou kolej.`); break; } t.route.push({ e: x.e, d: x.d, o: l.o + l.e.len }); l = t.route.at(-1); }
    let f = t.route[0]; while (t.S - t.len < f.o) { const x = n.next(f.e, -f.d); if (x.stop) { if (set) { t.S = f.o + t.len; break; } t.S = f.o + t.len; if (Math.abs(t.vel) > 14) this.crash(t, 'Vlak dojel na konec koleje.'); t.vel = 0; t.target = 0; break; } if (x.bad && !fix(x)) { t.S = f.o + t.len; this.crash(t, `Vlak najel na výhybku ${x.bad.no}, která byla přestavená na druhou kolej.`); break; } t.route.unshift({ e: x.e, d: -x.d, o: f.o - x.e.len }); f = t.route[0]; }
    if (set) { l = t.route.at(-1); while (t.S > l.o + l.e.len) { const x = n.next(l.e, l.d); if (x.stop) break; t.route.push({ e: x.e, d: x.d, o: l.o + l.e.len }); l = t.route.at(-1); } }
    while (t.route.length > 1 && t.route[0].o + t.route[0].e.len < t.S - t.len - .5) t.route.shift(); while (t.route.length > 1 && t.route.at(-1).o > t.S + .5) t.route.pop(); if (Math.abs(t.S) > 1e5) { const o = t.route[0].o; t.route.forEach(r => r.o -= o); t.S -= o; }
  }
  crash(t, msg) { t.vel = 0; t.target = 0; t.crashed = true; this.onCrash(t, msg); }
  /* ---- obsazení ---- */
  cover() {
    const occ = this.occ = new Map(), lo = this.lineOcc = new Map(), put = (m, k, t) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(t); };
    for (const t of this.trains) { if (!t.route.length) { t.cov = []; continue; } const a = t.S - t.len, b = t.S; t.cov = []; for (const r of t.route) { const u = Math.max(a, r.o) - r.o, w = Math.min(b, r.o + r.e.len) - r.o; if (w < u) continue; const c = r.d > 0 ? { e: r.e, s0: u, s1: w } : { e: r.e, s0: r.e.len - w, s1: r.e.len - u }; t.cov.push(c); const L = c.e.line; if (L) { put(lo, L, t); const q = L.l.find(k => k.e === c.e), x0 = q.o + (q.d > 0 ? c.s0 : c.e.len - c.s1), x1 = q.o + (q.d > 0 ? c.s1 : c.e.len - c.s0); c.l0 = x0; c.l1 = x1; if (L.sig[0] && x0 < L.sig[0].d - 1) put(occ, L.sig[0].c.p, t); if (L.sig[1] && x1 > L.len - L.sig[1].d + 1) put(occ, L.sig[1].c.p, t); } else put(occ, c.e.p, t); } }
  }
  taken(p, t) { const r = this.take1(p, t); if (r) return r; for (const q of this.net.conf.get(p) || []) { const k = this.take1(q, t); if (k) return k; } return null; }
  take1(p, t) { const l = this.lock.get(p); if (l && l !== t) return l; for (const q of this.occ.get(p) || []) if (q !== t) return q; return null; }
  under(p) { return [...(this.occ.get(p) || [])][0] || this.lock.get(p) || null; }
  lineTaken(L, t) { const l = this.lineLock.get(L); if (l && l !== t) return l; for (const q of this.lineOcc.get(L) || []) if (q !== t) return q; return null; }
  free(p, t) { return p.line && !this.lineTaken(p.line, t) && !p.es.some(n => this.taken(n.e.p, t)); }
  soft(c) { return this.net.paths(c).find(p => p.es.every(n => !isSw(n.e.p) || n.d < 0 || this.net.sw.get(n.e.p) === n.e.pi)); }
  setPath(p, t) { for (const [w, v] of p.st) if (this.net.sw.get(w) !== v) { if (this.taken(w, t) || [...(this.occ.get(w) || [])].length) return false; this.net.sw.set(w, v); this.onSwitch(); } return true; }
  // Povolí vlaku cestu za návěstidlo, když je volná a správně postavená
  grant(t, sg) { const r = this.grant0(t, sg); if (r.p) { if (t.auto && this.yields(t, r.p)) { t.yf = 1; r.p = null; return { no: 'Dává přednost jinému vlaku' }; } t.req = null; } else t.req = t.auto ? this.net.paths(sg.c).filter(q => q.line && (q.line.loop || q.line.ends[1 - q.end])) : [this.net.current(sg.c) || (this.easy && this.soft(sg.c))].filter(Boolean); return r; }
  // výpravčí: kdo čeká déle, jede dřív; vlak řízený hráčem má přednost
  yields(t, p) { if ((t.yd || 0) > 40) return false; const w = o => (o.wait || 0) + (o.auto ? 0 : 20); for (const o of this.trains) if (o !== t && o.req && o.target && !(o.hold > 0) && (o.wait || 0) > 1 && w(o) > w(t) + 8) for (const q of o.req) if (q.line === p.line && !this.lineTaken(q.line, o) && !q.es.some(n => this.taken(n.e.p, o))) return true; return false; }
  grant0(t, sg) {
    if (sg.man) return { no: 'Návěstidlo je ručně na Stůj' }; const n = this.net; let p = n.current(sg.c);
    if (t.auto && t.hold > 0) return { no: 'Pobyt ve stanici' };
    if ((!p || !this.free(p, t) || (t.auto && !p.line.ends[1 - p.end] && !p.line.loop)) && t.auto) { const o = n.paths(sg.c).filter(q => this.free(q, t) && (q.line.ends[1 - q.end] || q.line.loop)); o.sort((a, b) => (b.line.len > t.len + 25) - (a.line.len > t.len + 25) || (a.line.seen || 0) - (b.line.seen || 0)); const q = o[0]; if (q && this.setPath(q, t)) p = q; else if (!o.length) return { no: 'Čeká na volnou kolej' }; }
    if (!p && this.easy) { const q = this.soft(sg.c); if (q && this.free(q, t) && this.setPath(q, t)) p = q; }
    if (!p) return { no: 'Výhybka je přestavená na jinou kolej' }; if (!p.line) return { no: 'Kolej za výhybkou není dopojená' };
    if (this.lineTaken(p.line, t)) return { no: 'Kolej vpředu je obsazená' }; if (!this.free(p, t)) return { no: 'Cestu používá jiný vlak' }; return { p };
  }
  // odstavné koleje: průjezdné koleje, které mají vedle sebe jinou se stejným začátkem i koncem
  yard() {
    if (this.yd) return this.yd; const n = this.net, T = n.lines.filter(l => !l.loop && l.ends[0] && l.ends[1]), key = (l, k) => new Set(n.paths(l.ends[k]).filter(p => p.line).map(p => p.line.i + ':' + p.end)), K = T.map(l => [key(l, 0), key(l, 1)]), sh = (a, b) => [...a].some(x => b.has(x));
    const Y = T.filter((l, i) => T.some((m, j) => i !== j && (sh(K[i][0], K[j][0]) && sh(K[i][1], K[j][1]) || sh(K[i][0], K[j][1]) && sh(K[i][1], K[j][0])))); return this.yd = new Set(Y.length ? Y : T.filter(l => this.stations.has(l)));
  }
  // konec automatiky: vlak dojede na odstavnou kolej a tam zůstane; bez ní zastaví hned
  parkTrain(t) { if (!this.yard().size) this.parked(t); else { t.park = true; t.hold = 0; } }
  // odstaví vlaky, ale nechá jednu kolej volnou pro hráče; vrací vlaky, na které už místo nezbylo
  parkAll(me) {
    const Y = this.yard(), on = t => { const L = this.pos(t, t.S).e.line; return L && Y.has(L); }, o = this.trains.filter(t => t !== me).sort((a, b) => (a.auto - b.auto) || (on(b) - on(a))), left = Y.size ? o.slice(Math.max(1, Y.size - 1)).filter(t => t.auto) : [];
    for (const t of this.trains) if (t.auto && !left.includes(t)) this.parkTrain(t); return left;
  }
  // stojí vlak celý mezi návěstidly, takže neblokuje výhybky? (vlak delší než kolej stačí přivést k návěstidlu)
  clearOf(t, L) { const p = this.pos(t, t.dir > 0 ? t.S : t.S - t.len), q = this.net.lineAt(p.e, p.es), k = (t.dir > 0 ? p.d : -p.d) === q.d ? 1 : 0, to = k ? L.len - q.s : q.s, back = L.len - to - t.len; if (to < L.sig[k].d + 1) return false; return back >= L.sig[1 - k].d - 1 || t.hold > 0; }
  parked(t) { t.auto = t.park = false; t.target = 0; t.hold = 0; this.onPark?.(t); }
  look(t, act) {
    const n = this.net, h = this.pos(t, t.dir > 0 ? t.S : t.S - t.len), d = t.dir > 0 ? h.d : -h.d, v = Math.abs(t.vel) * K, D = v * v / (2 * DEC) + 30, idle = !t.target && Math.abs(t.vel) < .5, L2 = this.nl, P2 = this.np;
    let base = 0, e = h.e, L = e.line, k, pos; const R = { stop: 1e9, why: '', sig: null };
    if (!L) { let f = e, fd = d; base = d > 0 ? e.len - h.es : h.es; P2.set(e.p, t); for (let i = 0; i < 40; i++) { const x = n.next(f, fd); if (x.stop) { R.stop = base - 2; R.why = 'Konec koleje'; return R; } if (x.e.line) { L = x.e.line; const q = L.l.find(z => z.e === x.e); k = x.d === q.d ? 1 : 0; pos = k ? 0 : L.len; break; } if (this.taken(x.e.p, t)) { R.stop = base - 3; R.why = 'Cestu používá jiný vlak'; return R; } if (x.bad && !(this.easy || t.auto)) { R.stop = base - 2; R.why = `Výhybka ${x.bad.no} je přestavená na jinou kolej`; return R; } if (!idle) P2.set(x.e.p, t); f = x.e; fd = x.d; base += f.len; if (base > D) return R; } if (!idle && !L2.has(L)) L2.set(L, t); }
    else { const q = n.lineAt(e, h.es); k = d === q.d ? 1 : 0; pos = q.s; }
    for (let i = 0; i < 12; i++) {
      const to = k ? L.len - pos : pos; let ob = 1e9;
      for (const o of this.trains) if (o !== t) for (const c of o.cov) if (c.e.line === L) { let g = k ? c.l0 - pos : pos - c.l1; if (L.loop) { g = ((g % L.len) + L.len) % L.len; } if (g > -.5 || (L.loop)) ob = Math.min(ob, g); }
      if (ob < 1e9 && (L.loop || ob < to)) { R.stop = base + ob - 5; R.why = 'Vpředu stojí jiný vlak'; const sg = L.sig[k]; if (!R.sig && sg && to - sg.d < ob) R.sig = { sg, d: base + to - sg.d }; if (!R.sig || R.stop <= R.sig.d) return R; }
      if (L.loop) return R; const sg = L.sig[k];
      if (!L.ends[k]) { const s = base + to - 2.5; if (s < R.stop) { R.stop = s; R.why = 'Konec koleje'; } return R; }
      const ds = base + to - sg.d; if (!R.sig) R.sig = { sg, d: ds }; if (ds > D) return R;
      if (t.auto && i === 0 && (t.park ? this.yard().has(L) && ds > 1 : this.stations.has(L) && t.served !== L)) { if (!(t.hold > 0) && Math.abs(t.vel) < .5 && ds < 6) t.hold = 7; if (ds - 2.5 < R.stop) { R.stop = ds - 2.5; R.why = 'Pobyt ve stanici'; } return R; }
      if (idle) { if (ds - 2.5 < R.stop) { R.stop = Math.max(ds - 2.5, 0); } const g = this.peek(sg, t); if (!g) R.why = this.whyNot(sg, t); return R; }
      const g = this.grant(t, sg); if (g.no) { if (ds - 2.5 < R.stop) { R.stop = ds - 2.5; R.why = g.no; } return R; }
      for (const x of g.p.es) { P2.set(x.e.p, t); this.lock.set(x.e.p, t); } L2.set(g.p.line, t); this.lineLock.set(g.p.line, t); this.ng.set(sg, t); g.p.line.seen = this.time;
      base += to + g.p.es.reduce((a, x) => a + x.e.len, 0); L = g.p.line; k = 1 - g.p.end; pos = k ? 0 : L.len;
    } return R;
  }
  peek(sg, t) { if (sg.man) return null; const p = this.net.current(sg.c) || (this.easy && this.soft(sg.c)); return p && this.free(p, t) ? p : null; }
  whyNot(sg, t) { if (sg.man) return 'Návěstidlo je ručně na Stůj'; const p = this.net.current(sg.c) || (this.easy && this.soft(sg.c)); return !p ? 'Výhybka je přestavená na jinou kolej' : !p.line ? 'Kolej za výhybkou není dopojená' : this.lineTaken(p.line, t) ? 'Kolej vpředu je obsazená' : 'Cestu používá jiný vlak'; }
  // Návěst: 0 Stůj, 1 volno, 2 výstraha; div = jízda odbočkou
  aspect(sg, dep = 0) {
    const t = this.go.get(sg) || null; if (sg.man) return { s: 0, div: false }; const p = this.net.current(sg.c) || (this.easy && this.soft(sg.c)); if (!p || !p.line) return { s: 0, div: false };
    const own = t || [...(this.lineOcc.get(sg.L) || [])].find(q => this.lock.get(sg.c.p) === q); if (!this.free(p, t) || (own && !t)) return { s: 0, div: false };
    const nx = p.line.sig[1 - p.end], s = !nx ? 2 : dep > 1 ? 1 : this.aspect(nx, dep + 1).s ? 1 : 2; return { s, div: this.net.div(p) };
  }
  /* ---- čas ---- */
  step(dt) {
    this.time = (this.time || 0) + dt; this.cover(); this.np = new Map(); this.nl = new Map(); this.ng = new Map();
    for (const t of this.trains) if (t.route.length && !t.crashed) {
      if (Math.abs(t.vel) > 6) t.wait = t.yd = 0; else if (t.target && !(t.hold > 0)) t.wait = (t.wait || 0) + dt; if (t.yf) { t.yd = (t.yd || 0) + dt; t.yf = 0; }
      if (t.hold > 0 && (t.hold -= dt) <= 0) { t.served = this.pos(t, t.dir > 0 ? t.S : t.S - t.len).e.line || null; } const q = this.pos(t, t.dir > 0 ? t.S : t.S - t.len).e.line; if (t.served && q && q !== t.served) t.served = null;
      const R = this.look(t); t.sig = R.sig; let lim = 1e9; if (this.protect || t.auto) { const d = Math.max(0, R.stop); lim = d < .12 ? 0 : Math.sqrt(2 * DEC * d) / K; } t.held = t.target > 0 && lim < 1; t.why = R.stop < 60 || !t.vel ? R.why : '';
      let want = t.brk ? 0 : Math.min(t.target, t.max); if (t.auto && t.cov.some(c => isSw(c.e.p) && c.e.pi === 1)) want = Math.min(want, 45); want *= t.dir; const acc = (t.brk ? 26 : Math.abs(t.vel) < Math.abs(want) && t.vel * want >= 0 ? 5.2 : 8.5) * dt; let nv = t.vel < want ? Math.min(want, t.vel + acc) : Math.max(want, t.vel - acc); if (Math.abs(nv) > lim && nv * t.dir > 0) nv = t.dir * lim; t.vel = nv; if (t.brk && !nv) t.brk = false; if (nv) { t.S += nv * K * dt; this.extend(t); }
    }
    for (const t of this.trains) if (t.park && Math.abs(t.vel) < .5) { const L = this.pos(t, t.S).e.line; if (L && this.yard().has(L) && this.clearOf(t, L)) this.parked(t); }
    this.lock = this.np; this.lineLock = this.nl; this.go = this.ng; if (!this.protect) { this.cover(); for (const t of this.trains) if (!t.crashed && Math.abs(t.vel) > .5 && this.hits(t)) this.crash(t, 'Vlak narazil do jiného vlaku.'); }
  }
  toggle(p, v) { const n = this.net; v ??= 1 - n.sw.get(p); if (n.sw.get(p) === v) return null; const o = this.under(p); if (o) return this.occ.get(p)?.size ? `Na výhybce ${p.no} stojí vlak.` : `Výhybka ${p.no} je zamčená pro jedoucí vlak.`; n.sw.set(p, v); this.onSwitch(); return null; }
  setRoute(A, k, B) { const r = this.net.route(A, k, B); if (!r) return { err: 'Mezi těmito kolejemi cesta nevede.' }; for (const [w, v] of r.st) if (this.net.sw.get(w) !== v && this.under(w)) return { err: `Výhybku ${w.no} má právě připravenou jiný vlak. Zkus to za chvíli.` }; for (const [w, v] of r.st) this.net.sw.set(w, v); for (const s of r.steps) if (s.L.sig[s.k]) s.L.sig[s.k].man = 0; this.onSwitch(); return r; }
}
