// Společný základ: 3D knihovna, pomocné funkce, materiály, textury
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE, mergeGeometries };
export const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), C = c => new THREE.Color(c);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
let seed = 11;
export const reseed = s => { seed = s | 0; };
export const R = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rr = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
const h2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); };
export const fbm = (x, y) => vn(x, y) * .5 + vn(x * 2.1 + 7, y * 2.1) * .28 + vn(x * 4.3, y * 4.3 + 3) * .14 + vn(x * 9, y * 9) * .08;
export const store = {
  get(k, d) { try { const v = localStorage.getItem('kzo2.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kzo2.' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
export const small = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
export const opt = { q: store.get('q', small ? 1 : 2), dof: store.get('foto', false), night: false, cat: false };

export function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; if (fn) fn(c.getContext('2d'), w, h); return c; }
export function tex(c, { srgb = true, rep = false, rx = 1, ry = 1 } = {}) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } t.anisotropy = 8; return t; }
export function speck(g, w, h, n, cols, a = .2, s = 2) { for (let i = 0; i < n; i++) { g.globalAlpha = R() * a; g.fillStyle = pick(cols); g.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s); } g.globalAlpha = 1; }
const mc = {};
export const M = (color, roughness = .8, metalness = 0) => {
  const k = [color, roughness, metalness].join(); if (mc[k]) return mc[k];
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });
  m.userData.plain = metalness > .45 ? 'metal' : roughness < .45 ? 'gloss' : 'matte'; return mc[k] = m;
};
const PL = {
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .8, side: THREE.DoubleSide }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: .15, side: THREE.DoubleSide }),
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .04, side: THREE.DoubleSide })
};
export function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m; }
export const box = (g, mat, w, h, d, x, y, z, rx, ry, rz) => add(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
export const cyl = (g, mat, r1, r2, h, x, y, z, rx, ry, rz, n = 12) => add(g, new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, rx, ry, rz);
export function beam(g, mat, a, b, t = .12, t2 = t) { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.BoxGeometry(t, t2, d.length()), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); g.add(m); return m; }
export function pipe(g, mat, pts, r = .03) { for (let i = 1; i < pts.length; i++) beam(g, mat, V(...pts[i - 1]), V(...pts[i]), r * 2); }
// Sloučí všechny díly skupiny do pár vykreslovacích volání
export function bake(g, cast = true) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(o => {
    if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', o.material.vertexColors ? 'color' : 'uv'].includes(k)) q.deleteAttribute(k);
    q.applyMatrix4(inv.clone().multiply(o.matrixWorld)); let m = o.material; const n = q.attributes.position.count;
    if (m.userData.plain) { const c = m.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.deleteAttribute('uv'); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); m = PL[m.userData.plain]; }
    else if (!m.vertexColors && !q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    if (!by.has(m)) by.set(m, []); by.get(m).push(q);
  });
  const out = new THREE.Group();
  for (const [m, l] of by) { const e = new THREE.Mesh(mergeGeometries(l), m); e.castShadow = cast; e.receiveShadow = true; e.userData.own = true; out.add(e); l.forEach(q => q.dispose()); }
  out.position.copy(g.position); out.quaternion.copy(g.quaternion); return out;
}
const _d = new THREE.Object3D();
export const mtx = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0) => { _d.position.set(x, y, z); _d.rotation.set(0, ry, rz, 'YZX'); _d.scale.set(sx, sy, sz); _d.updateMatrix(); return _d.matrix.clone(); };
export function inst(par, geo, mat, list, cols, cast = true) { if (!list.length) return null; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((a, i) => m.setMatrixAt(i, a)); if (cols) cols.forEach((c, i) => m.setColorAt(i, c)); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; par.add(m); return m; }
export function geoOf(pos, uv, idx, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
export function grid(nu, nv, f) { const p = [], u = [], x = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); u.push(q[3] ?? i / nu, q[4] ?? j / nv); if (i && j) { const k = j * (nu + 1) + i; x.push(k - nu - 2, k - nu - 1, k - 1, k - nu - 1, k, k - 1); } } return geoOf(p, u, x); }
export const poly = (a) => new THREE.Shape(a.map(p => new THREE.Vector2(p[0], p[1])));
export const extr = (a, depth, o = {}) => new THREE.ExtrudeGeometry(Array.isArray(a) ? poly(a) : a, { depth, bevelEnabled: false, ...o });
export const FT = '"DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif';
export const nightMats = [];
export function disposeTree(o) { o.traverse(m => { if (m.geometry && (m.userData.own || m.isInstancedMesh)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); o.removeFromParent(); }
