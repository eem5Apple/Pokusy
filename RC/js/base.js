// Společný základ: pomocné funkce, materiály, textury, skládání dílů
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const wrap = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
let seed = 11;
const reseed = s => { seed = s | 0; };
const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
const h2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .28 + vn(x * 4.3, y * 4.3 + 3) * .14 + vn(x * 9, y * 9) * .08;
const store = {
  get(k, d) { try { const v = localStorage.getItem('rch.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rch.' + k, JSON.stringify(v)); } catch { } }
};
const small = matchMedia('(pointer:coarse)').matches;
const opt = { q: store.get('q', small ? 1 : 2), assist: store.get('assist', true), sound: store.get('sound', true) };

function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (fn) fn(c.getContext('2d', { willReadFrequently: true }), w, h); return c; }
const texs = []; // kvůli obnově po ztrátě grafického kontextu
function tex(c, { srgb = true, rep = false, rx = 1, ry = 1 } = {}) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } t.anisotropy = 8; texs.push(t); return t; }
function speck(g, w, h, n, cols, a = .2, s = 2) { for (let i = 0; i < n; i++) { g.globalAlpha = R() * a; g.fillStyle = pick(cols); g.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s); } g.globalAlpha = 1; }
const FT = '"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif';

const mc = {};
const M = (color, roughness = .8, metalness = 0) => {
  const k = [color, roughness, metalness].join(); if (mc[k]) return mc[k];
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
  m.userData.plain = metalness > .45 ? 'metal' : roughness < .45 ? 'gloss' : 'matte'; return mc[k] = m;
};
const PL = {
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .85, side: THREE.DoubleSide }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .08, side: THREE.DoubleSide }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .03, side: THREE.DoubleSide })
};
const glassM = new THREE.MeshStandardMaterial({ color: '#28343a', roughness: .06, metalness: .4, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false });
glassM.userData.glass = true;

function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
const box = (g, mat, w, h, d, x, y, z, rx, ry, rz) => add(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
// kvádr zadaný mezemi: x0..x1, y0..y1, z0..z1, se zaoblením
const bx = (g, mat, x0, x1, y0, y1, z0, z1, r = .02) => add(g, r > 0 ? new THREE.RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 2, Math.min(r, (x1 - x0) / 2.01, (y1 - y0) / 2.01, (z1 - z0) / 2.01)) : new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
const cyl = (g, mat, r1, r2, h, x, y, z, rx, ry, rz, n = 16) => add(g, new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, rx, ry, rz);
const czl = (g, mat, r, h, x, y, z, n = 16) => cyl(g, mat, r, r, h, x, y, z, PI / 2, 0, 0, n); // válec napříč
const cxl = (g, mat, r, h, x, y, z, n = 16) => cyl(g, mat, r, r, h, x, y, z, 0, 0, PI / 2, n); // válec podél
function beam(g, mat, a, b, t = .12, t2 = t) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.BoxGeometry(t, t2, d.length()), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); g.add(m); return m; }
const hose = (g, mat, pts, r = .03, n = 24) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 6), mat);
// bokorys (x, y) vytažený do šířky w
function xtr(g, mat, pts, w, x = 0, y = 0, z = 0, bev = .025) {
  const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  const e = new THREE.ExtrudeGeometry(s, { depth: w - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 8 });
  e.translate(0, 0, -(w - 2 * bev) / 2); return add(g, e, mat, x, y, z);
}
// tlustá křivka: body [x, y, tloušťka] → obrys
function thick(pts, n = 28) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2])), false, 'centripetal'), a = [], b = [];
  for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), q = c.getTangent(i / n), l = Math.hypot(q.x, q.y) || 1, nx = -q.y / l, ny = q.x / l; a.push([p.x + nx * p.z / 2, p.y + ny * p.z / 2]); b.unshift([p.x - nx * p.z / 2, p.y - ny * p.z / 2]); }
  return [...a, ...b];
}
function geoOf(pos, uv, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// plášť z vodorovných řezů (každý řez = stejný počet bodů [x,y,z]); hranatý
function loft(g, mat, secs, cap = true) {
  const p = []; const tri = (a, b, c) => p.push(...a, ...b, ...c);
  for (let k = 0; k < secs.length - 1; k++) { const A = secs[k], B = secs[k + 1], n = A.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); } }
  if (cap) { const T = secs[secs.length - 1]; for (let i = 1; i < T.length - 1; i++) tri(T[0], T[i + 1], T[i]); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.computeVertexNormals(); return add(g, q, mat);
}
// stěna kabiny s oknem: 4 rohy (vlevo dole, vpravo dole, vpravo nahoře, vlevo nahoře), okraje [l, r, dole, nahoře]
function pane(g, q, mat, m, rad = .06, out = .012) {
  const P = q.map(a => V(...a)), W = P[0].distanceTo(P[1]), H = P[0].distanceTo(P[3]);
  const nrm = P[1].clone().sub(P[0]).cross(P[3].clone().sub(P[0])).normalize();
  const map = (geo, o) => { const a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / W, v = a.getY(i) / H, b = P[0].clone().lerp(P[1], u), t = P[3].clone().lerp(P[2], u); b.lerp(t, v).addScaledVector(nrm, o); a.setXYZ(i, b.x, b.y, b.z); } geo.computeVertexNormals(); return geo; };
  const rnd = (T, x0, y0, x1, y1, r) => { const s = new T(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
  const x0 = m[0], x1 = W - m[1], y0 = m[2], y1 = H - m[3], f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(W, 0); f.lineTo(W, H); f.lineTo(0, H); f.lineTo(0, 0); f.holes.push(rnd(THREE.Path, x0, y0, x1, y1, rad));
  add(g, map(new THREE.ShapeGeometry(f, 5), 0), mat);
  const s = rnd(THREE.Shape, x0 - .025, y0 - .025, x1 + .025, y1 + .025, rad + .02); s.holes.push(rnd(THREE.Path, x0 + .015, y0 + .015, x1 - .015, y1 - .015, rad)); add(g, map(new THREE.ShapeGeometry(s, 5), out), M('#0d0e0f', .6));
  add(g, map(new THREE.ShapeGeometry(rnd(THREE.Shape, x0, y0, x1, y1, rad), 5), out * .4), glassM);
}
// Sloučí všechny díly skupiny do pár vykreslovacích volání
function bake(g, cast = true) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(o => {
    if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const vc = o.material.vertexColors; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', vc ? 'color' : 'uv'].includes(k)) q.deleteAttribute(k);
    q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); let m = o.material; const n = q.attributes.position.count;
    if (m.userData.plain) { const c = m.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); m = PL[m.userData.plain]; }
    else if (!vc && !q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!by.has(m)) by.set(m, []); by.get(m).push(q);
  });
  const out = new THREE.Group();
  for (const [m, l] of by) { const e = new THREE.Mesh(THREE.mergeGeometries(l), m); e.castShadow = cast && !m.userData.glass; e.receiveShadow = !m.userData.glass; if (m.userData.glass) e.renderOrder = 5; out.add(e); l.forEach(q => q.dispose()); }
  out.position.copy(g.position); out.quaternion.copy(g.quaternion); return out;
}
const _d = new THREE.Object3D();
const mtx = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0) => { _d.position.set(x, y, z); _d.rotation.set(0, ry, rz, 'YZX'); _d.scale.set(sx, sy, sz); _d.updateMatrix(); return _d.matrix.clone(); };
function inst(par, geo, mat, list, cols, cast = true) { if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((a, i) => m.setMatrixAt(i, a)); if (cols) cols.forEach((c, i) => m.setColorAt(i, c)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; }
