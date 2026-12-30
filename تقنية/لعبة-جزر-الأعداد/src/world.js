// عالم الجزر الست: التضاريس والسماء والبحر والمسارات والحرّاس والكاميرا
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeHero } from './hero.js';
import { R } from './rng.js';

const TAU = Math.PI * 2, { sin, cos, abs, min, max, hypot } = Math;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const C = c => new T.Color(c);
export const A = 18, B = 29;               // نصفا قطر الجزيرة

export const BIOMES = [
  { key: 'forest', sky: ['#3aa6e8', '#d8f5ee'], fog: '#c4ecec', sea: ['#1286b8', '#5fdcd2'], sun: '#fff0cf', amb: 1.5, shore: '#f3dfa2', land: ['#6cc24a', '#4a9f3c'], rock: '#8d8a7c', river: ['#48c7e8', '#c9f6ff'], stone: '#f2e6c8', pad: '#e9d3a0', stars: 0, dust: ['#fff6b0', .25, 26], accent: '#2e9e4f' },
  { key: 'beach', sky: ['#1f9be6', '#ffe9c9'], fog: '#fbe6cd', sea: ['#0a8fc4', '#6fe9e0'], sun: '#fff1c4', amb: 1.6, shore: '#ffeabb', land: ['#fbdc98', '#f1c777'], rock: '#e0a878', river: ['#3fd0dc', '#e2fffb'], stone: '#ff9d7a', pad: '#fff3dc', stars: 0, dust: ['#ffffff', .15, 14], accent: '#0b93b8' },
  { key: 'desert', sky: ['#e8793f', '#ffe3a8'], fog: '#ffd29a', sea: ['#1d7f95', '#79d6c2'], sun: '#ffd9a0', amb: 1.35, shore: '#f6cf8c', land: ['#eeb25f', '#dc8f45'], rock: '#c46a3c', river: ['#f7cf7f', '#fff0c0'], stone: '#fff0d2', pad: '#ffe2b0', stars: 0, dust: ['#ffe2a8', .35, 30], accent: '#c8591c' },
  { key: 'snow', sky: ['#5b86d6', '#e8f1ff'], fog: '#dbe8fb', sea: ['#2a68b0', '#9fdcf5'], sun: '#f3f4ff', amb: 1.45, shore: '#dcecfa', land: ['#ffffff', '#dfebfa'], rock: '#8fa3c6', river: ['#8fd3f7', '#f0fcff'], stone: '#7fc4f2', pad: '#eaf6ff', stars: 0, dust: ['#ffffff', -1.3, 150], accent: '#2f6fd0' },
  { key: 'lava', sky: ['#3a1638', '#ff8a4a'], fog: '#b8503c', sea: ['#3b1f3f', '#c4513b'], sun: '#ffb27a', amb: 1.25, shore: '#5b4148', land: ['#6a4a50', '#4a3239'], rock: '#33222b', river: ['#ff5a1f', '#ffd24a'], stone: '#c9b8b4', pad: '#e8cdbb', stars: .25, dust: ['#ffb03a', 1.2, 90], accent: '#d63d17' },
  { key: 'space', sky: ['#0d0b33', '#7a4bd0'], fog: '#43308e', sea: ['#1b1560', '#8f6bf0'], sun: '#e6dcff', amb: 1.5, shore: '#a98bf0', land: ['#7d62d6', '#5a41ae'], rock: '#3d2c86', river: ['#36e0d8', '#e0fff9'], stone: '#ffd86b', pad: '#d9ccff', stars: 1, dust: ['#9ff5ff', .3, 80], accent: '#6b3fd4' },
];

/* ---------- أدوات الهندسة ---------- */
function paint(g, c1, c2) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); g.computeBoundingBox();
  const p = g.attributes.position, a = C(c1), b = C(c2 || c1), y0 = g.boundingBox.min.y, h = g.boundingBox.max.y - y0 || 1, col = new Float32Array(p.count * 3), t = C();
  for (let i = 0; i < p.count; i++) { t.copy(a).lerp(b, (p.getY(i) - y0) / h); col.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); return g;
}
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
class Batch {
  constructor() { this.l = []; this.m = new T.Matrix4(); }
  at(x, y, z, ry = 0, s = 1, sy = s) { this.m.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), S.set(s, sy, s)); return this; }
  add(g, c1, c2, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
    this.l.push(paint(g, c1, c2).applyMatrix4(M).applyMatrix4(this.m)); return this;
  }
  mesh(mat) { if (!this.l.length) return null; this.l.forEach(g => { if (!g.attributes.normal) g.computeVertexNormals(); }); const g = mergeGeometries(this.l); g.computeVertexNormals(); return new T.Mesh(g, mat); }
}
const cone = (r, h, n = 7) => new T.ConeGeometry(r, h, n), cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n), box = (x, y, z) => new T.BoxGeometry(x, y, z), ico = (r, d = 0) => new T.IcosahedronGeometry(r, d), sph = (r, a = 10, b = 7) => new T.SphereGeometry(r, a, b);

/* ---------- مسار الجزيرة ---------- */
function makePath(n) {
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new T.Vector3(sin(t * TAU * 1.22 + .25) * 9.2 * (1 - .75 * smooth(.86, 1, t)), 0, 23.5 - 40 * t)); }
  const curve = new T.CatmullRomCurve3(pts), dense = curve.getSpacedPoints(260);
  const nodes = []; for (let i = 0; i <= n; i++) nodes.push(curve.getPointAt(i / n));
  return { curve, dense, nodes, dist(x, z) { let m = 1e9; for (const p of dense) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); } };
}

/* ---------- زخارف كل جزيرة ---------- */
const PROPS = {
  forest(b, g, r, k) {
    if (k < .42) { const h = r.f() * .7 + 1.1, c = r.pick([['#2f8f4a', '#7fd06a'], ['#2a7f56', '#5fc48a'], ['#4d9b36', '#b0dd5a']]); b.add(cyl(.13, .2, .8, 6), '#7a4f33', null, 0, .4, 0); for (let i = 0; i < 3; i++) b.add(cone(1.05 - i * .27, 1.25, 8), c[0], c[1], 0, (1.1 + i * .68) * h, 0, 0, i, 0, 1, h); }
    else if (k < .62) { b.add(cyl(.14, .22, 1.3, 6), '#8a5a3a', null, 0, .65, 0); const c = r.pick([['#4fae45', '#b6e36a'], ['#e58a3c', '#ffd06a']]); b.add(ico(.95, 1), c[0], c[1], 0, 1.9, 0); b.add(ico(.6, 1), c[0], c[1], .62, 1.55, .2); b.add(ico(.55, 1), c[0], c[1], -.55, 1.6, -.2); }
    else if (k < .74) { for (const [x, z, s] of [[0, 0, 1], [.5, .3, .6]]) { b.add(cyl(.09 * s, .13 * s, .5 * s, 7), '#fff3e0', null, x, .25 * s, z); b.add(new T.SphereGeometry(.36 * s, 10, 6, 0, TAU, 0, 1.6), '#e8443f', '#ff8a70', x, .45 * s, z); } }
    else if (k < .86) b.add(ico(.55), '#77756b', '#b5b3a4', 0, .2, 0, r.f(), r.f(), 0, 1, .75);
    else for (let i = 0; i < 5; i++) { const x = r.f() * 1.4 - .7, z = r.f() * 1.4 - .7; b.add(cyl(.02, .03, .34, 4), '#3f8a35', null, x, .17, z); b.add(ico(.1), r.pick(['#ffd34d', '#ff7fb0', '#ffffff', '#a98bff']), null, x, .38, z); }
  },
  beach(b, g, r, k) {
    if (k < .5) { const l = .5 + r.f() * .5; let x = 0, y = 0; for (let i = 0; i < 6; i++) { b.add(cyl(.12, .17, .56, 7), i % 2 ? '#a8794c' : '#c0905e', null, x, y + .26, 0, 0, 0, -.09 * i * l); x += .055 * i * l; y += .5; } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const f = cone(.34, 1.9, 4); f.scale(1, 1, .22); b.add(f, '#1f9a5a', '#8fdc6a', x + cos(a) * .8, y + .02, sin(a) * .8, 0, -a, -1.95, 1); } b.add(sph(.15, 7, 5), '#6b4226', null, x + .15, y - .1, .12); b.add(sph(.15, 7, 5), '#6b4226', null, x - .13, y - .12, -.05); }
    else if (k < .66) { const c = r.pick(['#ff5f6d', '#ffb52e', '#2aa7d8']); b.add(cyl(.04, .04, 2, 6), '#fff', null, 0, 1, 0, 0, 0, .12); for (let i = 0; i < 8; i++) b.add(new T.ConeGeometry(1.25, .55, 2, 1, false, i / 8 * TAU, TAU / 8), i % 2 ? '#fff' : c, null, -.12, 2.05, 0, 0, 0, .12); b.add(box(.7, .12, 1.5), c, null, .9, .12, 0); }
    else if (k < .78) { b.add(box(.7, .6, .7), '#c98a4e', '#e3ab6c', 0, .3, 0); b.add(box(.55, .5, .55), '#b97a42', '#d99f60', .55, .25, .5, 0, .5, 0); }
    else if (k < .9) { b.add(ico(.5), '#c98f68', '#f5cda0', 0, .15, 0, r.f(), 0, 0, 1.2, .7); }
    else { b.add(ico(.42, 1), '#ff6f7d', '#fff', 0, .42, 0); }
  },
  desert(b, g, r, k) {
    if (k < .34) { b.add(new T.CapsuleGeometry(.3, 1.3, 4, 8), '#2f8f5b', '#74c878', 0, .95, 0); b.add(new T.CapsuleGeometry(.16, .5, 3, 7), '#2f8f5b', '#74c878', .55, 1.15, 0); b.add(cyl(.14, .14, .4, 7), '#3c9b62', null, .38, .9, 0, 0, 0, 1.57); b.add(new T.CapsuleGeometry(.14, .4, 3, 7), '#2f8f5b', '#74c878', -.5, 1.4, 0); b.add(cyl(.12, .12, .4, 7), '#3c9b62', null, -.34, 1.2, 0, 0, 0, 1.57); b.add(ico(.13), '#ff6fa0', null, 0, 1.95, 0); }
    else if (k < .52) { const h = [1, 1.9, 1.4, 2.6]; h.forEach((q, i) => { b.add(box(.52, q, .52), '#c9713d', '#ffd99a', i * .62 - .9, q / 2, 0); b.add(box(.64, .14, .64), '#fff0cc', null, i * .62 - .9, q, 0); }); }
    else if (k < .66) { const c = r.pick(['#b8323f', '#2f7f8c', '#6a3f8f']); b.add(cone(1.3, 1.6, 4), c, '#ffe0b0', 0, .8, 0, 0, .78, 0); b.add(box(.5, .75, .06), '#4a2a22', null, 0, .38, .84, -.5, 0, 0); b.add(ico(.12), '#ffd34d', null, 0, 1.65, 0); }
    else if (k < .86) { b.add(ico(.7), '#b65a30', '#f0a765', 0, .3, 0, r.f(), r.f(), 0, 1.1, .8); b.add(ico(.36), '#b65a30', '#f0a765', .75, .1, .3, 0, r.f(), 0); }
    else { b.add(cyl(.12, .3, .3, 9), '#a8502c', null, 0, .15, 0); b.add(sph(.36, 10, 8), '#d97a45', '#ffc58a', 0, .5, 0); b.add(cyl(.2, .13, .25, 9), '#a8502c', null, 0, .92, 0); }
  },
  snow(b, g, r, k) {
    if (k < .45) { const h = r.f() * .6 + 1; b.add(cyl(.12, .2, .7, 6), '#6b4c44', null, 0, .35, 0); for (let i = 0; i < 3; i++) { b.add(cone(1.02 - i * .26, 1.1, 8), '#2f6f7c', '#79b7bd', 0, (1.02 + i * .66) * h, 0, 0, i, 0, 1, h); b.add(cone(.72 - i * .2, .72, 8), '#ffffff', '#ffffff', 0, (1.25 + i * .66) * h, 0, 0, i, 0, 1, h); } }
    else if (k < .68) { for (let i = 0; i < 4; i++) { const a = i * 1.7, q = .7 + r.f() * 1.1; g.add(new T.CylinderGeometry(0, .26, q, 5), '#4fa8f0', '#eafcff', cos(a) * .32, q / 2 - .05, sin(a) * .32, sin(a) * .35, 0, -cos(a) * .35); } }
    else if (k < .78) { b.add(sph(.5), '#dbe9fa', '#fff', 0, .4, 0); b.add(sph(.36), '#dbe9fa', '#fff', 0, 1.05, 0); b.add(sph(.26), '#e9f2ff', '#fff', 0, 1.52, 0); b.add(cone(.05, .3, 6), '#ff8a2b', null, 0, 1.52, .36, 1.57); for (const s of [-1, 1]) b.add(ico(.04), '#222', null, s * .1, 1.6, .22); b.add(new T.TorusGeometry(.26, .07, 6, 14), '#e2475a', null, 0, 1.32, 0, 1.57); }
    else if (k < .86) { b.add(new T.SphereGeometry(1.15, 12, 6, 0, TAU, 0, 1.57), '#bcd8f2', '#ffffff', 0, 0, 0); b.add(cyl(.5, .5, .8, 10), '#d5e6f8', null, 0, .25, 1.05, 1.57); b.add(cyl(.34, .34, .84, 10), '#35507f', null, 0, .22, 1.07, 1.57); }
    else b.add(ico(.65), '#8fa3c6', '#ffffff', 0, .2, 0, r.f(), r.f(), 0, 1.1, .8);
  },
  lava(b, g, r, k) {
    if (k < .34) { for (let i = 0; i < 3; i++) { const q = 1 + r.f() * 1.8; b.add(cyl(.12, .42, q, 6), '#2c1c25', '#8b5a5c', i * .55 - .5, q / 2 - .1, sin(i * 2) * .3, 0, i, (r.f() - .5) * .3); } }
    else if (k < .56) { g.add(cyl(.75, .8, .08, 12), '#ff5a1f', '#ffc83d', 0, .1, 0); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(ico(.26), '#2c1c25', '#5d3c44', cos(a) * .85, .1, sin(a) * .85, a); } }
    else if (k < .74) { for (let i = 0; i < 4; i++) { const a = i * 1.6, q = .6 + r.f() * .9; g.add(new T.CylinderGeometry(0, .2, q, 5), '#ff3d2a', '#ffd76a', cos(a) * .28, q / 2, sin(a) * .28, sin(a) * .4, 0, -cos(a) * .4); } }
    else if (k < .88) { b.add(cyl(.08, .2, 1.7, 6), '#2a1a20', '#4b3238', 0, .85, 0); for (const [y, a, q] of [[1.2, 1, .9], [1.5, -1, .8], [.95, -.7, .6]]) b.add(cyl(.03, .07, q, 5), '#2a1a20', '#4b3238', a * .3, y + .2, 0, 0, 0, -a * .9); }
    else b.add(ico(.7), '#35232c', '#80585a', 0, .25, 0, r.f(), r.f(), 0, 1, .8);
  },
  space(b, g, r, k) {
    if (k < .34) { const c = r.pick([['#29d3d8', '#d9fffb'], ['#ff6fd0', '#ffe0f6'], ['#ffd04a', '#fff6cf']]); for (let i = 0; i < 4; i++) { const a = i * 1.7, q = .8 + r.f() * 1.3; g.add(new T.CylinderGeometry(0, .24, q, 6), c[0], c[1], cos(a) * .32, q / 2, sin(a) * .32, sin(a) * .3, 0, -cos(a) * .3); } }
    else if (k < .5) { b.add(cyl(.1, .16, 1.3, 7), '#e8defF', null, 0, .65, 0); g.add(new T.SphereGeometry(.75, 12, 6, 0, TAU, 0, 1.6), '#ff5fc0', '#ffc1ec', 0, 1.15, 0, 0, 0, 0, 1, .75, 1); }
    else if (k < .62) { b.add(cyl(1, 1.1, .25, 14), '#c9c2e6', null, 0, .12, 0); b.add(new T.SphereGeometry(.9, 14, 7, 0, TAU, 0, 1.57), '#7fd8f5', '#ecfbff', 0, .24, 0); b.add(cyl(.03, .03, .8, 5), '#fff', null, 0, 1.45, 0); g.add(ico(.12), '#ff5f7d', null, 0, 1.9, 0); }
    else if (k < .82) { b.add(ico(.7, 1), '#4a378f', '#a48bf0', 0, 1.7 + r.f(), 0, r.f(), r.f(), 0, 1, .7); b.add(ico(.3), '#4a378f', '#a48bf0', .9, 1.4, .2); }
    else { b.add(ico(.8), '#4a378f', '#9a80ea', 0, .2, 0, r.f(), r.f(), 0, 1.1, .7); }
  },
};

function backdrop(key, b, g, r) { // معلم كبير خلف كل جزيرة
  if (key === 'forest') for (const [x, z, s] of [[-9, -18, 1.1], [9.5, -15, .8], [-12, -8, .6]]) { b.add(cone(5, 8, 9), '#4f9b4a', '#a9d98a', x, 3.4 * s, z, 0, s, 0, s); b.add(cone(1.6, 2.6, 9), '#fff', '#fff', x, 3.4 * s + 2.75 * s, z, 0, s, 0, s); }
  if (key === 'beach') { for (const [x, z, s] of [[-10, -16, 1], [10, -12, .7]]) { b.add(ico(4, 1), '#d99a63', '#ffe2ae', x, .4, z, 0, s, 0, s, s * 1.2, s); } for (const [x, z] of [[-10.5, 4], [11, -2]]) { b.add(box(2.6, 1.5, 2), '#fff1d6', '#ffe0ae', x, 1.75, z, 0, .4, 0); b.add(cone(2.3, 1.5, 4), '#e0733c', '#ffb56a', x, 3.2, z, 0, .4 + .785, 0); b.add(box(.6, 1, .1), '#2f7f9c', null, x + .4, 1.5, z + .98, 0, .4, 0); } }
  if (key === 'desert') for (const [x, z, s] of [[-9.5, -17, 1.15], [10, -13, .75], [-12.5, -7, .5]]) b.add(cone(6, 6.6, 4), '#c9793c', '#ffe3a6', x, 3.2 * s, z, 0, .6, 0, s);
  if (key === 'snow') for (const [x, z, s] of [[-9.5, -18, 1.2], [10, -15, .85], [-13, -6, .55]]) { b.add(cone(5, 8.4, 6), '#7f9ccc', '#d8e8fb', x, 3.5 * s, z, 0, s, 0, s); b.add(cone(2.3, 3.9, 6), '#fff', '#fff', x, 5.85 * s, z, 0, s, 0, s); }
  if (key === 'lava') { b.add(cyl(1.7, 7, 8.5, 11), '#38242d', '#7d4a48', -7.5, 3.6, -18.5); g.add(cyl(1.45, 1.45, .3, 11), '#ff5a1f', '#ffd24a', -7.5, 7.85, -18.5); for (const a of [.2, 1.1, 1.9]) g.add(box(.42, 7.2, .3), '#ff4a18', '#ffcf4a', -7.5 + sin(a) * 4.42, 3.9, -18.5 + cos(a) * 4.42, .64 * cos(a) * -1, 0, .64 * sin(a)); b.add(cone(4, 5.4, 7), '#38242d', '#6b464a', 10.5, 2.2, -13); }
  if (key === 'space') { g.add(sph(3.6, 22, 16), '#ff8a5c', '#ffe08a', -9, 11.5, -24); g.add(new T.RingGeometry(4.6, 6.2, 48), '#ffd9a0', '#fff1d0', -9, 11.5, -24, 1.25, .3, 0); g.add(sph(1.5, 16, 12), '#53d6e8', '#e0fdff', 11, 13, -22); for (const [x, z, s] of [[-10, -14, 1], [10.5, -13, .8]]) b.add(cone(4, 7, 6), '#4a3596', '#b49cf5', x, 3 * s, z, 0, s, 0, s); }
}

/* ---------- الحارس ---------- */
function makeBoss(i) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const pal = [['#7a5a3c', '#4fae45'], ['#f0654a', '#ffd9b0'], ['#d99148', '#7a3f22'], ['#9fd2f5', '#ffffff'], ['#4a2f38', '#ff6a24'], ['#5a45b5', '#36e0d8']][i];
  const m = (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: .8, flatShading: true, ...o }), m1 = m(pal[0]), m2 = m(pal[1], i > 3 ? { emissive: pal[1], emissiveIntensity: .7 } : {});
  const W = new T.MeshBasicMaterial({ color: '#fff' }), D = new T.MeshBasicMaterial({ color: '#241a33' });
  const add = (p, g, mt, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => { const o = new T.Mesh(g, mt); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
  add(body, ico(1.45, i === 4 || i === 2 ? 1 : 2), m1, 0, 1.55, 0, 1.08, 1, .95);
  add(body, ico(1, 1), i > 3 ? m1 : m2, 0, 1.2, .62, .82, .75, .72);
  const arms = [-1, 1].map(s => { const a = new T.Group(); a.position.set(s * 1.45, 1.75, .1); body.add(a); add(a, new T.CapsuleGeometry(.26, .6, 4, 8), m1, s * .18, -.45, 0); add(a, ico(.46, 1), i === 1 ? m1 : m2, s * .25, -1, .1); if (i === 1) { add(a, cone(.2, .55, 6), m1, s * .1, -1.5, .15).rotation.x = Math.PI; add(a, cone(.2, .55, 6), m1, s * .45, -1.45, .15).rotation.x = Math.PI; } a.userData.s = s; return a; });
  [-1, 1].forEach(s => add(root, ico(.45, 1), m1, s * .62, .3, .2, 1, .75, 1.2));
  const eyes = [-1, 1].map(s => { const e = new T.Group(); e.position.set(s * .46, 1.98, 1.14); e.rotation.set(-.22, s * .3, 0); body.add(e); add(e, sph(.31, 18, 14), W, 0, 0, 0, 1, 1.08, .5); add(e, sph(.16, 14, 10), D, -s * .04, -.02, .11, 1, 1.15, .5); add(e, sph(.055, 8, 6), W, .03, .07, .2); return e; });
  const brows = [-1, 1].map(s => { const b = add(body, new T.CapsuleGeometry(.075, .42, 4, 8), D, s * .46, 2.42, 1.12); b.rotation.set(-.2, 0, 1.57 + s * .4); return b; });
  const mouth = add(body, new T.TorusGeometry(.3, .055, 8, 20, Math.PI), D, 0, 1.28, 1.34);
  if (i === 0) { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; add(body, ico(.5, 1), m2, cos(a) * .85, 2.75 + (k % 2) * .2, sin(a) * .7 - .1); } add(body, ico(.7, 1), m2, 0, 3.05, -.1); for (const s of [-1, 1]) add(body, cyl(.05, .11, .9, 5), m1, s * .8, 3.4, 0).rotation.z = -s * .5; }
  if (i === 1) { for (const s of [-1, 1]) { add(body, cyl(.06, .08, .7, 6), m1, s * .46, 2.75, .5); add(body, ico(.13, 1), m2, s * .46, 3.12, .5); for (let k = 0; k < 3; k++) add(body, cone(.12, .9, 5), m1, s * 1.35, .75, -.5 + k * .4).rotation.z = s * 2.2; } }
  if (i === 2) { add(body, cone(1.2, 1.3, 4), m2, 0, 3.2, -.05).rotation.y = .785; add(body, ico(.2), m('#ffd34d', { emissive: '#ffb02a', emissiveIntensity: .6 }), 0, 3.95, -.05); for (let k = 0; k < 5; k++) add(body, box(.5, .3, .3), m2, sin(k * 1.3) * 1.35, 1 + k * .3, -.3 - k * .12).rotation.y = k; }
  if (i === 3) { for (let k = 0; k < 7; k++) { const a = -1.2 + k * .4; add(body, cone(.18, .9 + (k % 2) * .4, 5), m('#6fc4ff', { emissive: '#3a9cf0', emissiveIntensity: .35 }), sin(a) * 1.05, 2.72 + cos(a) * .4, -.1).rotation.z = -a * .7; } }
  if (i === 4) { for (let k = 0; k < 11; k++) { const a = k * 2.4, y = -.7 + k * .14, q = Math.sqrt(1 - y * y * .9); add(body, box(.13, .5, .12), m2, sin(a) * q * 1.5, 1.6 + y * 1.3, cos(a) * q * 1.32).rotation.set(0, a, k); } add(body, cyl(.75, 1, .5, 9), m1, 0, 2.95, -.1); add(body, cyl(.6, .6, .1, 9), m2, 0, 3.2, -.1); }
  if (i === 5) { for (const s of [-1, 1]) { add(body, cyl(.04, .05, .9, 5), m2, s * .45, 3.2, 0).rotation.z = -s * .35; add(body, ico(.18, 1), m2, s * .62, 3.65, 0); } const q = add(body, new T.TorusGeometry(2, .1, 8, 40), m2, 0, 1.5, 0); q.rotation.set(1.25, .2, 0); root.userData.ring = q; }
  root.scale.setScalar(.82);
  const s = { t: 0, hit: 0, atk: 0, happy: false };
  return {
    root, s,
    set(happy) { s.happy = happy; mouth.rotation.z = happy ? Math.PI : 0; mouth.position.y = happy ? 1.42 : 1.2; brows.forEach((b, k) => { const q = k ? 1 : -1; b.rotation.z = 1.57 + q * (happy ? -.18 : .4); b.position.y = happy ? 2.52 : 2.4; }); },
    hit() { s.hit = 1; }, attack() { s.atk = 1; },
    update(dt) {
      s.t += dt; s.hit = max(0, s.hit - dt * 1.6); s.atk = max(0, s.atk - dt * 1.4);
      const w = sin(s.t * 2); body.scale.set(1 + w * .015 + s.hit * .12, 1 - w * .02 - s.hit * .18, 1 + w * .015 + s.hit * .12);
      body.position.z = sin(s.atk * Math.PI) * 1.1 - s.hit * .5; body.position.y = s.happy ? abs(sin(s.t * 3)) * .25 : 0; body.rotation.z = sin(s.hit * 20) * s.hit * .16;
      arms.forEach(a => { const q = a.userData.s; a.rotation.z = q * (s.happy ? 2.4 + w * .2 : .25 + w * .06 + sin(s.atk * Math.PI) * 1.6); });
      eyes.forEach(e => e.scale.y = s.hit > .1 ? .25 : (s.t % 3.4 < .13 ? .1 : 1)); if (root.userData.ring) root.userData.ring.rotation.z += dt;
    },
  };
}

/* ---------- العالم ---------- */
export class World {
  constructor(canvas, counts, opts = {}) {
    const low = this.low = !!opts.low; this.still = !!opts.still;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
    r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.16; r.shadowMap.enabled = !low; r.shadowMap.type = T.PCFShadowMap;
    const sc = this.scene = new T.Scene(); sc.fog = new T.Fog('#fff', 40, 150);
    this.cam = new T.PerspectiveCamera(38, 1, .5, 900);
    this.hemi = new T.HemisphereLight('#fff', '#a89070', 1.5); this.sun = new T.DirectionalLight('#fff', 2.6); sc.add(this.hemi, this.sun, this.sun.target);
    if (!low) { const q = this.sun.shadow; this.sun.castShadow = true; q.mapSize.set(2048, 2048); Object.assign(q.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 }); q.bias = -.0006; q.normalBias = .04; }
    this.wide = innerWidth > innerHeight;
    // الترتيب متعرّج من الأقرب إلى الأبعد، ويبدأ من اليمين
    this.centers = this.wide ? [[50, 34], [0, 34], [-50, 34], [-50, -38], [0, -38], [50, -38]] : [[25, 70], [-25, 70], [-25, 0], [25, 0], [25, -70], [-25, -70]];
    this.solid = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .88 });
    this.glow = new T.MeshBasicMaterial({ vertexColors: true });
    // ما يقف بين الكاميرا والبطلة يتلاشى بنقش منقّط فلا يحجبها
    this.see = { uH: { value: new T.Vector3() }, uR: { value: 0 } };
    for (const m of [this.solid, this.glow]) m.onBeforeCompile = s => { Object.assign(s.uniforms, this.see); s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vSee;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvSee=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vSee;uniform vec3 uH;uniform float uR;
void main() { if(uR>0.){vec3 q=uH-cameraPosition;float L=length(q);vec3 d=q/L,v=vSee-cameraPosition;float t=dot(v,d),r=length(v-d*t);float k=smoothstep(uR,uR*.6,r)*step(t,L-1.4);k=max(k,smoothstep(4.5,3.,t));vec2 g=mod(floor(gl_FragCoord.xy),2.);if(k*1.25>(g.x*2.+g.y*3.-4.*g.x*g.y+.5)/4.)discard;}`); };
    this._sky(); this._sea(); this.islands = counts.map((n, i) => this._island(i, n));
    this.hero = makeHero(); sc.add(this.hero.root);
    this.boss = makeBoss(0); this._fx(); this._clouds();
    this.cur = 0; this.view = 'title'; this.pan = 0; this.shift = { x: 0, y: 0, tx: 0, ty: 0 };
    this.cp = new T.Vector3(0, 60, 160); this.cl = new T.Vector3(); this.gp = new T.Vector3(); this.gl = new T.Vector3(); this.biome = null; this.tw = []; this.t = 0; this.focus = null;
    this.resize(); this.last = performance.now(); this._loop = this._loop.bind(this);
  }
  start() { requestAnimationFrame(this._loop); }
  _sky() {
    this.skyU = { a: { value: C('#fff') }, b: { value: C('#fff') }, st: { value: 0 }, sun: { value: new T.Vector3(.3, .32, -.9).normalize() }, sc: { value: C('#fff') } };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 a,b,sun,sc;uniform float st;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.2,37.7)))*43758.5);}
      void main(){vec3 n=normalize(d);float y=smoothstep(-.02,.62,n.y);vec3 c=mix(b,a,y);float s=max(0.,dot(n,sun));c+=sc*(pow(s,420.)*.9+pow(s,9.)*.16)*(1.-st*.8);
      vec3 q=floor(n*95.);float k=h(q);vec3 f=fract(n*95.)-.5;c+=st*step(.985,k)*smoothstep(.32,.0,length(f))*vec3(1.,.95,.85)*smoothstep(-.05,.2,n.y);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }` });
    this.sky = new T.Mesh(new T.SphereGeometry(600, 32, 20), m); this.sky.frustumCulled = false; this.scene.add(this.sky);
  }
  _sea() {
    this.seaU = { t: { value: 0 }, a: { value: C('#fff') }, b: { value: C('#fff') }, f: { value: C('#fff') }, near: { value: 40 }, far: { value: 150 }, c: { value: this.centers.map(c => new T.Vector2(...c)) } };
    const m = new T.ShaderMaterial({ uniforms: this.seaU, vertexShader: 'varying vec3 w;varying float z;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 v=viewMatrix*p;z=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: `uniform float t,near,far;uniform vec3 a,b,f;uniform vec2 c[6];varying vec3 w;varying float z;
      float n(vec2 p){return sin(p.x*1.3+sin(p.y*.9+t*.5))*sin(p.y*1.1+sin(p.x*.7-t*.4));}
      void main(){float e=9.;for(int i=0;i<6;i++){vec2 q=(w.xz-c[i])/vec2(${A}.,${B}.);e=min(e,length(q)+.035*sin(atan(q.y,q.x)*5.+float(i)*2.)+.02*sin(atan(q.y,q.x)*11.));}
      float s=smoothstep(1.55,.95,e);vec3 k=mix(a,b,s*.9);float r=n(w.xz*.55)+.5*n(w.zx*1.3+3.);k+=(b-a)*.16*smoothstep(.35,.9,r);
      float g=n(w.xz*2.1+t*.2)*n(w.zx*1.7-t*.13);k+=vec3(.55)*smoothstep(.55,.8,g)*smoothstep(90.,20.,z);
      float o=e*26.-t*.55;float w1=smoothstep(.80,.98,sin(o))*smoothstep(1.24,1.02,e)*step(.98,e);w1*=.55+.45*n(w.xz*1.4);k=mix(k,vec3(1.),clamp(w1,0.,1.)*.75);
      k=mix(k,f,smoothstep(near,far,z));gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }` });
    const s = new T.Mesh(new T.PlaneGeometry(1400, 1400), m); s.rotation.x = -Math.PI / 2; this.scene.add(s);
  }
  _island(i, n) {
    const bi = BIOMES[i], r = new R(77 + i * 13), g = new T.Group(), [cx, cz] = this.centers[i]; g.position.set(cx, 0, cz); this.scene.add(g);
    const path = makePath(n), light = new T.Vector3(8.2, 0, -20.5), ph = r.f() * 6;
    const H = (x, z) => {
      const a = Math.atan2(z / B, x / A), e = hypot(x / A, z / B) + .035 * sin(a * 5 + i * 2) + .02 * sin(a * 11);
      let y = -2.6 + 3.7 * smooth(1.13, .80, e); const d = path.dist(x, z);
      y += (sin(x * .55 + ph) * cos(z * .43 + ph) * .38 + sin(x * 1.3 - z * .9) * .12) * smooth(2.2, 5, d) * smooth(1, .8, e) + (bi.key === 'desert' ? abs(sin(x * .35 + z * .22 + ph)) * .8 * smooth(3, 7, d) * smooth(.95, .7, e) : 0);
      const boss = hypot(x - path.nodes[n].x, z - path.nodes[n].z); const river = smooth(1.35, 2.15, d);
      if (e < 1.02) y = lerp(min(y, -.35), y, max(river, smooth(4.4, 3.6, boss))); y = lerp(.72, y, smooth(3.6, 5.4, boss)); return y;
    };
    const RG = 44, SG = 112, pos = [], col = [], idx = [], c0 = C(bi.shore), c1 = C(bi.land[0]), c2 = C(bi.land[1]), cr = C(bi.rock), t = C();
    for (let a = 0; a <= RG; a++) for (let s = 0; s < SG; s++) {
      const q = Math.pow(a / RG, .8) * 1.16, an = s / SG * TAU + (a % 2) * .028, x = cos(an) * q * A, z = sin(an) * q * B, y = H(x, z); pos.push(x, y, z);
      const nz = .5 + .5 * sin(x * 1.7 + z * 2.3) * sin(z * 1.1 - x * .6); t.copy(c1).lerp(c2, nz); if (y < .78) t.lerp(c0, smooth(.8, .5, y)); if (y < .1) t.lerp(cr, .35); col.push(t.r, t.g, t.b);
    }
    for (let a = 0; a < RG; a++) for (let s = 0; s < SG; s++) { const p = a * SG + s, q = a * SG + (s + 1) % SG; idx.push(p, q, p + SG, q, q + SG, p + SG); }
    const tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); tg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); tg.setIndex(idx); tg.computeVertexNormals();
    const land = new T.Mesh(tg, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: T.DoubleSide })); land.receiveShadow = true; g.add(land);
    // النهر الذي تعبره البطلة
    const rp = [], ru = [], ri = []; path.dense.forEach((p, k) => { const q = path.dense[min(k + 1, path.dense.length - 1)], o = path.dense[max(k - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = hypot(dx, dz); for (const s of [-1, 1]) { rp.push(p.x - dz / l * s * 2.05, .30, p.z + dx / l * s * 2.05); ru.push(s * .5 + .5, k / 14); } if (k) { const m = k * 2; ri.push(m - 2, m, m - 1, m - 1, m, m + 1); } });
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ru, 2)); rg.setIndex(ri);
    const rv = new T.Mesh(rg, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { t: this.seaU.t, a: { value: C(bi.river[0]) }, b: { value: C(bi.river[1]) }, f: this.seaU.f, near: this.seaU.near, far: this.seaU.far }, vertexShader: 'varying vec2 u;varying float z;void main(){u=uv;vec4 v=modelViewMatrix*vec4(position,1.);z=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: `uniform float t,near,far;uniform vec3 a,b,f;varying vec2 u;varying float z;void main(){float s=sin(u.x*9.+sin(u.y*3.+t)*1.4)*sin(u.y*7.-t*1.6+sin(u.x*6.));float e=smoothstep(.30,.48,abs(u.x-.5));vec3 k=mix(a,b,smoothstep(.45,.85,s)*.75+e*.55);k=mix(k,f,smoothstep(near,far,z));gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
      }` })); g.add(rv);
    // منصات المراحل
    const pads = new T.InstancedMesh(cyl(1.28, 1.42, .75, 20), new T.MeshStandardMaterial({ roughness: .8 }), n + 1), rings = new T.InstancedMesh(new T.TorusGeometry(1.12, .1, 8, 32), new T.MeshStandardMaterial({ roughness: .4, emissiveIntensity: .3 }), n + 1);
    path.nodes.forEach((p, k) => { const s = k === n ? 2.35 : 1; M.compose(P.set(p.x, .48, p.z), Q.identity(), S.set(s, 1.08, s)); pads.setMatrixAt(k, M); pads.setColorAt(k, C(bi.pad)); M.compose(P.set(p.x, .88, p.z), Q.setFromEuler(E.set(Math.PI / 2, 0, 0)), S.set(s, s, 1)); rings.setMatrixAt(k, M); rings.setColorAt(k, C('#fff')); });
    pads.receiveShadow = rings.receiveShadow = true; pads.castShadow = true; g.add(pads, rings);
    // أحجار العبور: خمسة بين كل منصتين
    const stones = new T.InstancedMesh(cyl(.52, .60, .5, 9), new T.MeshStandardMaterial({ roughness: .75, flatShading: true, color: bi.stone }), n * 5); stones.castShadow = stones.receiveShadow = true; stones.frustumCulled = false; g.add(stones);
    const sp = []; const L = path.curve.getLength(); for (let k = 0; k < n; k++) { const u0 = k / n + (1.35) / L, u1 = (k + 1) / n - (k === n - 1 ? 3 : 1.35) / L; for (let j = 0; j < 5; j++) { const p = path.curve.getPointAt(lerp(u0, u1, (j + 1) / 6)); sp.push({ x: p.x, z: p.z, y: -.6, r: r.f() * 6 }); } }
    // زخارف
    const b = new Batch(), gl = new Batch(); backdrop(bi.key, b, gl, r); b.at(0, 0, 0); gl.at(0, 0, 0);
    let placed = 0; const used = []; for (let tr = 0; tr < 900 && placed < 74; tr++) {
      const an = r.f() * TAU, q = Math.sqrt(r.f()) * .84, x = cos(an) * q * A, z = sin(an) * q * B; if (path.dist(x, z) < 3.1 || hypot(x - light.x, z - light.z) < 3 || hypot(x - path.nodes[n].x, z - path.nodes[n].z) < 5.2) continue;
      if (used.some(u => hypot(u[0] - x, u[1] - z) < 1.75)) continue; const y = H(x, z); if (y < .7) continue; used.push([x, z]); placed++;
      const s = .8 + r.f() * .5, ry = (r.f() - .5) * 1.2; b.at(x, y - .05, z, ry, s); gl.at(x, y - .05, z, ry, s); PROPS[bi.key](b, gl, r, r.f());
    }
    // المنارة
    const ly = max(.9, H(light.x, light.z)); b.at(light.x, ly, light.z); b.add(cyl(1.5, 1.7, .6, 14), '#cfc6bd', '#efe8df', 0, .2, 0); for (let k = 0; k < 5; k++) b.add(cyl(1.02 - k * .1, 1.12 - k * .1, 1.12, 14), k % 2 ? '#ffffff' : bi.accent, null, 0, 1 + k * 1.1, 0); b.add(cyl(.95, .8, .25, 14), '#fff', null, 0, 6.1, 0); b.add(cone(.85, .9, 14), bi.accent, null, 0, 7.75, 0); for (let k = 0; k < 6; k++) b.add(cyl(.045, .045, 1.1, 5), '#4a4060', null, cos(k * 1.047) * .6, 6.75, sin(k * 1.047) * .6);
    const sm = b.mesh(this.solid); sm.castShadow = sm.receiveShadow = true; g.add(sm); const gm = gl.mesh(this.glow); if (gm) g.add(gm);
    const lamp = new T.Mesh(sph(.48, 16, 12), new T.MeshBasicMaterial({ color: '#5c5670' })); lamp.position.set(light.x, ly + 6.75, light.z); g.add(lamp);
    const beam = new T.Group(); beam.position.copy(lamp.position); for (const s of [0, Math.PI]) { const q = new T.ConeGeometry(1.7, 15, 20, 1, true); q.translate(0, -7.5, 0); q.rotateZ(Math.PI / 2); const m = new T.Mesh(q, new T.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .20, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); m.rotation.y = s; beam.add(m); } beam.visible = false; g.add(beam);
    const dock = new Batch(); for (let k = 0; k < 5; k++) dock.add(box(2, .16, .62), k % 2 ? '#a8754a' : '#c08d5e', null, path.nodes[0].x, .55, path.nodes[0].z + 1.7 + k * .72); for (const s of [-1, 1]) for (const z of [2, 4.4]) dock.add(cyl(.12, .14, 1.8, 7), '#7f5535', null, path.nodes[0].x + s * .95, .2, path.nodes[0].z + z); const dm = dock.mesh(this.solid); dm.castShadow = dm.receiveShadow = true; g.add(dm);
    const isl = { g, i, n, path, pads, rings, stones, sp, lamp, beam, r }; this._stones(isl); return isl;
  }
  _stones(l) { l.sp.forEach((p, k) => { M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(0, p.r, 0)), S.set(1, 1, 1)); l.stones.setMatrixAt(k, M); }); l.stones.instanceMatrix.needsUpdate = true; }
  _fx() {
    const n = 170; this.conf = new T.InstancedMesh(new T.OctahedronGeometry(.13), new T.MeshBasicMaterial(), n); this.conf.frustumCulled = false; this.cp0 = Array.from({ length: n }, () => ({ l: 0, p: new T.Vector3(0, -99, 0), v: new T.Vector3(), s: 1 })); for (let i = 0; i < n; i++) this.conf.setColorAt(i, C('#fff')); this.ci = 0; this.scene.add(this.conf);
    const N = 150, g = new T.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < N; i++) a.set([(Math.random() - .5) * 34, Math.random() * 14, (Math.random() - .5) * 34], i * 3); g.setAttribute('position', new T.BufferAttribute(a, 3));
    const cv = document.createElement('canvas'); cv.width = cv.height = 32; const x = cv.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#fffc'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    this.dust = new T.Points(g, new T.PointsMaterial({ size: .24, map: new T.CanvasTexture(cv), transparent: true, depthWrite: false })); this.dust.frustumCulled = false; this.scene.add(this.dust);
    const st = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .2 : .44, q = i / 10 * TAU + 1.57; st[i ? 'lineTo' : 'moveTo'](cos(q) * r, sin(q) * r); } const sg = new T.ExtrudeGeometry(st, { depth: .12, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); sg.center();
    const sm = new T.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ff9d00', emissiveIntensity: .55, roughness: .35 }); this.mark = new T.Mesh(sg, sm); this.shot = new T.Mesh(sg, sm); this.shot.visible = false; this.scene.add(this.mark, this.shot);
  }
  _clouds() { const b = new Batch(), r = new R(5); for (let i = 0; i < 16; i++) { b.at((r.f() - .5) * 300, 26 + r.f() * 16, -150 + r.f() * 60 - 40, 0, 2 + r.f() * 2); for (let k = 0; k < 5; k++) b.add(ico(1.5 - abs(k - 2) * .3, 1), '#dfe9f5', '#ffffff', k * 1.5 - 3, sin(k * 2) * .2, 0, 0, k, 0, 1, .7); } this.clouds = b.mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .9, fog: false })); this.scene.add(this.clouds); }

  /* --- واجهة التحكم --- */
  pos(i, k, off) { const l = this.islands[i], p = l.path.nodes[k]; return new T.Vector3(p.x + l.g.position.x + (off || 0), .9, p.z + l.g.position.z); }
  stone(i, k, j) { const l = this.islands[i], p = l.sp[k * 5 + j]; return new T.Vector3(p.x + l.g.position.x, .74, p.z + l.g.position.z); }
  // حالة الجزيرة: عدد المراحل المنجزة، هل هُزم الحارس
  sync(i, done, lit, cur) {
    const l = this.islands[i], gold = C('#ffc52e'), wh = C('#ffffff'), gr = C('#8d8a9c'), ac = C(BIOMES[i].accent);
    for (let k = 0; k <= l.n; k++) l.rings.setColorAt(k, k === 0 ? wh : done[k - 1] ? gold : k === cur ? ac : gr); l.rings.instanceColor.needsUpdate = true;
    for (let k = 0; k < l.n; k++) for (let j = 0; j < 5; j++) l.sp[k * 5 + j].y = done[k] ? .5 : -.6; this._stones(l);
    l.lamp.material.color.set(lit ? '#fff3a8' : '#5c5670'); l.beam.visible = lit;
  }
  show(view, i = this.cur, node = null) { this.view = view; this.cur = i; this.node = node; this.pan = 0; if (this.boss.root.parent) this.boss.root.parent.remove(this.boss.root); if (view !== 'map' && view !== 'title') { if (this.boss.i !== i) { this.boss = makeBoss(i); this.boss.i = i; } const l = this.islands[i], p = l.path.nodes[l.n]; this.boss.root.position.set(p.x + .7, .88, p.z - .6); this.boss.root.rotation.y = 0; l.g.add(this.boss.root); } }
  place(i, k) { this.hero.root.position.copy(this.pos(i, k)); if (k === this.islands[i].n) { const nar = this.w < this.h; this.hero.root.position.x -= nar ? 1.05 : 2.1; this.hero.root.position.z += nar ? 2.7 : 2.1; } this.hero.mode('idle'); this.hero.face(.35); }
  snap() { this._goal(); this.cp.copy(this.gp); this.cl.copy(this.gl); this._biome(1); }
  setShift(x, y) { this.shift.tx = x; this.shift.ty = y; }
  tween(d, f) { return new Promise(r => this.tw.push({ t: 0, d: this.still ? .01 : d, f, r })); }
  async raise(i, k, j) { const l = this.islands[i], p = l.sp[k * 5 + j]; if (p.y > .4) return; const w = this.stone(i, k, j); this.burst(w, 10, [BIOMES[i].river[1], '#fff'], .5); await this.tween(.32, q => { p.y = lerp(-.6, .5, 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2); this._stones(l); }); }
  async hop(to, h = 1) { const a = this.hero.root.position.clone(); this.hero.face(Math.atan2(to.x - a.x, to.z - a.z)); this.hero.mode('hop'); await this.tween(.42, q => { this.hero.root.position.lerpVectors(a, to, q); this.hero.root.position.y = lerp(a.y, to.y, q) + sin(q * Math.PI) * h; }); this.hero.mode('idle'); this.hero.face(.4); }
  async throwStar() { const a = this.hero.root.position.clone().add(P.set(.3, 1.3, 0)), b = this.boss.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 1.6, 1)); this.hero.face(Math.PI); this.hero.mode('throw'); this.shot.visible = true; await this.tween(.5, q => { this.shot.position.lerpVectors(a, b, q); this.shot.position.y += sin(q * Math.PI) * 1.4; this.shot.rotation.set(0, q * 14, q * 6); }); this.shot.visible = false; this.boss.hit(); this.burst(b, 34, ['#ffd23f', '#fff', BIOMES[this.cur].accent]); this.hero.mode('idle'); this.hero.face(.5); }
  burst(p, n = 26, cols = ['#ffd23f', '#ff7fb0', '#5db8e8', '#7fe08a'], pw = 1) { if (this.still) n = min(n, 6); for (let i = 0; i < n; i++) { const k = this.ci = (this.ci + 1) % this.cp0.length, q = this.cp0[k]; q.l = 1; q.s = .6 + Math.random() * .9; q.p.copy(p); q.v.set((Math.random() - .5) * 7 * pw, 3 + Math.random() * 5 * pw, (Math.random() - .5) * 7 * pw); this.conf.setColorAt(k, C(cols[i % cols.length])); } this.conf.instanceColor.needsUpdate = true; }
  project(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, on: p.z < 1 && abs(p.x) < 1.15 && abs(p.y) < 1.15 }; }
  resize() { this.w = innerWidth; this.h = innerHeight; this.r.setPixelRatio(this.low ? 1 : min(devicePixelRatio, this.w < 700 ? 1.6 : 2)); this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); }
  _goal() {
    const asp = this.w / this.h, h = this.hero.root.position, nar = clamp((1.1 - asp) / .7); let fog = [45, 170];
    if (this.view === 'title') { const c = this.islands[0].g.position, a = this.still ? 0 : sin(this.t * .12) * .1; this.gl.set(h.x - lerp(1.5, 0, nar), 1.75 + nar * .05, h.z - 1); this.gp.set(h.x + 1.1 + a * 8, 2.6, h.z + lerp(7.4, 9.2, nar)); fog = [30, 120]; }
    else if (this.view === 'map') { const W = this.wide, bx = W ? 77 : 50, bz = W ? 82 : 116; const vf = Math.tan(19 * Math.PI / 180), d = max(bx / (vf * asp), bz * .86 / vf) * (W ? .98 : .97) + 26; this.gl.set(0, 0, W ? 4 : 2); this.gp.set(0, d * .83, d * .56 + (W ? 4 : 2)); fog = [d * 1.15, d * 2.4]; }
    else if (this.view === 'boss') { const l = this.islands[this.cur], p = l.path.nodes[l.n], x = p.x + l.g.position.x, z = p.z + l.g.position.z; this.gl.set(x - nar * .55, 1.9, z); this.gp.set(x + lerp(3.4, .5, nar), 4.2, z + lerp(10.5, 14.5, nar)); fog = [30, 120]; }
    else if (this.view === 'play') { this.gl.set(h.x * .9 + this.islands[this.cur].g.position.x * .1, 1.15, h.z - .7); this.gp.set(this.gl.x + 1.6, 4.3, h.z + lerp(8, 9.4, nar)); fog = [24, 100]; }
    else { const l = this.islands[this.cur], z = clamp(h.z + this.pan, l.g.position.z - 18, l.g.position.z + 24); this.gl.set(l.g.position.x + (h.x - l.g.position.x) * lerp(.35, .75, nar), .6, z - 4.6); this.gp.set(this.gl.x + 1, lerp(12, 14.5, nar), z + lerp(11.5, 13, nar)); fog = [30, 110]; }
    this.fogT = fog;
  }
  _biome(k) {
    const b = BIOMES[this.view === 'map' ? 0 : this.cur], u = this.skyU, s = this.seaU, q = (c, v) => c.lerp(C(v), k);
    q(u.a.value, b.sky[0]); q(u.b.value, b.sky[1]); q(u.sc.value, b.sun); q(s.a.value, b.sea[0]); q(s.b.value, b.sea[1]); q(s.f.value, b.fog); q(this.scene.fog.color, b.fog); q(this.sun.color, b.sun); u.st.value = lerp(u.st.value, b.stars, k); this.hemi.intensity = lerp(this.hemi.intensity, b.amb + .15, k);
    const f = this.scene.fog; f.near = lerp(f.near, this.fogT[0], k); f.far = lerp(f.far, this.fogT[1], k); s.near.value = f.near; s.far.value = f.far; this.dust.material.color.lerp(C(b.dust[0]), k); this.dust.geometry.setDrawRange(0, this.view === 'map' ? 0 : b.dust[2]); this.dv = b.dust[1]; this.clouds.visible = this.cur !== 5 && this.view !== 'map';
  }
  _loop(now) {
    requestAnimationFrame(this._loop); if (document.hidden) { this.last = now; return; }
    const real = min(.3, (now - this.last) / 1000), dt = min(.05, real); this.last = now; this.t += dt; this.seaU.t.value = this.still ? 0 : this.t;
    for (const w of this.tw.slice()) { w.t += dt; const q = min(1, w.t / w.d); w.f(q); if (q === 1) { this.tw.splice(this.tw.indexOf(w), 1); w.r(); } }
    this._goal(); const k = 1 - Math.exp(-real * (this.still ? 60 : 2.8)); this.cp.lerp(this.gp, k); this.cl.lerp(this.gl, k); this.cam.position.copy(this.cp); this.cam.lookAt(this.cl); this._biome(1 - Math.exp(-real * 2.4)); this.see.uH.value.copy(this.view === 'boss' ? this.gl : this.hero.root.position).y += this.view === 'boss' ? .4 : 1; this.see.uR.value = ['play', 'boss'].includes(this.view) ? (this.view === 'boss' ? 4 : 2.1) : 0;
    const s = this.shift; s.x = lerp(s.x, s.tx, k); s.y = lerp(s.y, s.ty, k); this.cam.setViewOffset(this.w, this.h, s.x, s.y, this.w, this.h);
    this.sky.position.copy(this.cp); this.clouds.position.set(this.cp.x + (this.still ? 0 : (this.t * .8) % 60 - 30), 0, this.cp.z);
    const H = this.hero.root; H.scale.setScalar(this.view === 'map' ? 5.2 : 1); this.hero.update(dt, this.still); this.boss.update(dt);
    const f = this.view === 'map' ? this.gl : H.position; this.sun.target.position.copy(f); this.sun.position.set(f.x + 13, f.y + 24, f.z + 12); this.sun.castShadow = !this.low && this.view !== 'map';
    this.islands.forEach((l, i) => { l.beam.rotation.y += dt * .5; l.g.visible = this.view === 'map' || i === this.cur || hypot(l.g.position.x - this.cp.x, l.g.position.z - this.cp.z) < 95; });
    if (this.node != null && this.view === 'island') { const p = this.pos(this.cur, this.node); this.mark.visible = true; this.mark.position.set(p.x, 2.35 + sin(this.t * 3) * .15, p.z); this.mark.rotation.y += dt * 2; if (this.node === this.islands[this.cur].n) this.mark.position.y = 4.9; } else this.mark.visible = false;
    const v = new T.Vector3(); this.cp0.forEach((q, i) => { if (q.l > 0) { q.l -= dt * .85; q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); } M.compose(q.l > 0 ? q.p : v.set(0, -99, 0), Q.setFromEuler(E.set(q.l * 9, q.l * 7, 0)), S.setScalar(max(.001, q.s * min(1, q.l * 2)))); this.conf.setMatrixAt(i, M); }); this.conf.instanceMatrix.needsUpdate = true;
    const a = this.dust.geometry.attributes.position; if (!this.still) { for (let i = 0; i < a.count; i++) { let y = a.getY(i) + this.dv * dt; if (y > 14) y -= 14; if (y < 0) y += 14; a.setY(i, y); a.setX(i, a.getX(i) + sin(this.t + i) * dt * .3); } a.needsUpdate = true; } this.dust.position.set(H.position.x, 0, H.position.z);
    this.r.render(this.scene, this.cam); this.onframe && this.onframe(dt);
  }
}
