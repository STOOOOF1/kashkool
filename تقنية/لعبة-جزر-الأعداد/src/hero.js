// نور: بطلة اللعبة، فتاة محجبة مبنية كلها من أشكال هندسية (بلا نماذج خارجية)
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const HIJABS = [
  ['وردي', '#f28cae', 0], ['سماوي', '#5db8e8', 60], ['بنفسجي', '#9b7be0', 60], ['نعناعي', '#5cc9a7', 90],
  ['مشمشي', '#f7a35c', 90], ['كحلي', '#33457f', 120], ['أبيض لؤلؤي', '#f3eee6', 150], ['ذهبي', '#e8b93c', 200],
];
export const DRESSES = [
  ['بنفسجي', '#6d4fc2', 0], ['فيروزي', '#178f9c', 60], ['توتي', '#b83a6b', 60], ['أخضر', '#2f8f5b', 90],
  ['نيلي', '#2f4fa8', 90], ['عنابي', '#8c2f39', 120], ['رملي', '#c79a63', 150], ['ليلي', '#2a2550', 200],
];

const std = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .75, ...o });

// قماش الحجاب: سطح يبدأ من حافة الوجه البيضوية ويلتف إلى خلف الرأس
function shell(r, open, back) {
  const U = 48, V = 20, pos = [], idx = [];
  for (let v = 0; v <= V; v++) for (let u = 0; u <= U; u++) {
    const a = u / U * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    const th0 = open * (1 + .10 * s - .04 * c * c);
    const k = v / V, th = th0 + (Math.PI - th0) * k;
    const rr = r * (1 - .10 * Math.pow(1 - k, 6)) * (1 + back * Math.sin(k * Math.PI) * (.5 + .5 * s));
    pos.push(Math.sin(th) * c * rr, Math.sin(th) * s * rr * 1.03, Math.cos(th) * rr * (th > 1.57 ? 1.08 : 1));
  }
  for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) {
    const i = v * (U + 1) + u, j = i + U + 1;
    idx.push(i, j, i + 1, j, j + 1, i + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const rim = []; for (let u = 0; u < U; u++) rim.push(new T.Vector3().fromArray(pos, u * 3));
  return { g, rim: new T.CatmullRomCurve3(rim, true) };
}

export function makeHero(hijab = HIJABS[0][1], dress = DRESSES[0][1]) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const mH = std(hijab, { roughness: .82, side: T.DoubleSide }), mD = std(dress), mTrim = std('#ffe2a0', { roughness: .5 });
  const mSkin = std('#f6c9a4', { roughness: .62 }), mDark = std('#33202a', { roughness: .25 }), mW = new T.MeshBasicMaterial({ color: '#fff' });
  const mShoe = std('#fff4e6'), mBag = std('#ff8f4d'), mBag2 = std('#ffc94d');
  const add = (p, g, m, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) => {
    const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o;
  };
  const ball = new T.SphereGeometry(1, 28, 20), V2 = (a, b) => new T.Vector2(a, b);

  // الفستان الطويل
  add(body, new T.LatheGeometry([V2(.0, .14), V2(.50, .14), V2(.535, .19), V2(.50, .32), V2(.42, .55), V2(.345, .8), V2(.31, .98), V2(.25, 1.1), V2(.1, 1.18)].map(p => p), 40), mD);
  add(body, new T.TorusGeometry(.518, .035, 10, 44), mTrim, 0, .235, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(body, ball, mTrim, Math.cos(a) * .475, .40, Math.sin(a) * .475, .026); }
  // الحذاء
  const feet = [-1, 1].map(s => add(root, ball, mShoe, s * .17, .085, .10, .125, .085, .19));
  // الذراعان
  const arms = [-1, 1].map(s => {
    const p = new T.Group(); p.position.set(s * .29, 1.02, 0); body.add(p);
    add(p, new T.CapsuleGeometry(.092, .30, 6, 14), mD, 0, -.19, 0);
    add(p, new T.CylinderGeometry(.108, .125, .09, 18), mTrim, 0, -.375, 0);
    add(p, ball, mSkin, 0, -.45, .01, .082);
    p.userData.s = s; return p;
  });
  // حقيبة الظهر
  add(body, new RoundedBoxGeometry(.46, .46, .22, 5, .09), mBag, 0, .72, -.43);
  add(body, new RoundedBoxGeometry(.47, .2, .235, 5, .08), mBag2, 0, .88, -.435);
  add(body, new RoundedBoxGeometry(.28, .17, .1, 4, .045), mBag2, 0, .63, -.54);
  add(body, ball, std('#fff'), 0, .80, -.555, .028);

  // الرأس
  const head = new T.Group(); head.position.y = 1.52; body.add(head);
  add(head, ball, mSkin, 0, 0, .03, .425, .415, .40);
  const outer = shell(.485, .92, .05); add(head, outer.g, mH, 0, .0, .02);
  add(head, new T.TubeGeometry(outer.rim, 64, .032, 10, true), mH, 0, 0, .02);
  // بطانة رفيعة فوق الجبين
  const inner = shell(.462, .82, 0); add(head, new T.TubeGeometry(inner.rim, 64, .018, 8, true), std('#fff7ef'), 0, .004, .035);
  // انسدال الحجاب على الكتفين والصدر
  add(body, new T.LatheGeometry([V2(.30, 1.30), V2(.34, 1.22), V2(.385, 1.10), V2(.425, .97), V2(.43, .91), V2(.405, .90), V2(.36, .96)], 40), mH, 0, 0, .0, 1, 1, .95);
  const fold = add(body, new T.TorusGeometry(.335, .055, 12, 40, 3.7), mH, 0, 1.19, .02); fold.rotation.set(Math.PI / 2 - .22, .1, -.35);
  add(body, ball, mH, .13, .93, .33, .15, .22, .07).rotation.z = .22;
  add(body, ball, mH, 0, 1.08, -.26, .30, .24, .16);
  // دبوس نجمة
  const star = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .035 : .078, a = i / 10 * 6.283 + 1.57; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const pin = add(head, new T.ExtrudeGeometry(star, { depth: .02, bevelSize: .008, bevelThickness: .008, bevelSegments: 2 }), std('#ffd34d', { metalness: .3, roughness: .3 }), .345, .245, .27); pin.rotation.y = .85; pin.rotation.x = -.35;

  // ملامح الوجه
  const eyes = [-1, 1].map(s => {
    const e = new T.Group(); e.position.set(s * .15, .005, .398); e.rotation.y = s * .33; head.add(e);
    add(e, ball, mW, 0, 0, 0, .078, .098, .028);
    add(e, ball, std('#5a3420', { roughness: .2 }), -s * .006, -.004, .012, .062, .084, .026);
    add(e, ball, mDark, -s * .006, -.004, .022, .036, .052, .022);
    add(e, ball, mW, .018, .034, .042, .019); add(e, ball, mW, -.018, -.036, .040, .010);
    const l = add(e, new T.TorusGeometry(.082, .012, 8, 20, 2.3), mDark, 0, .012, .012); l.rotation.z = .42; l.scale.y = 1.15;
    const w = add(e, new T.CapsuleGeometry(.009, .035, 4, 8), mDark, s * .083, .05, .006); w.rotation.z = -s * .95;
    return e;
  });
  const brows = [-1, 1].map(s => { const b = add(head, new T.TorusGeometry(.085, .0125, 8, 16, 1.35), std('#5a3826'), s * .15, .072, .398); b.rotation.set(-.18, s * .33, .9); return b; });
  add(head, ball, std('#f0b893'), 0, -.082, .425, .022, .018, .018);
  const mBl = new T.MeshBasicMaterial({ color: '#ff8b8b', transparent: true, opacity: .42, depthWrite: false });
  [-1, 1].forEach(s => { const b = add(head, new T.CircleGeometry(.055, 20), mBl, s * .238, -.112, .366, 1, .7, 1); b.rotation.y = s * .62; b.castShadow = false; });
  const smile = add(head, new T.TorusGeometry(.062, .0115, 8, 20, Math.PI * .82), std('#b4483f'), 0, -.128, .400); smile.rotation.z = Math.PI + .28; smile.rotation.x = .12;
  const open = add(head, new T.CircleGeometry(.066, 24, Math.PI, Math.PI), new T.MeshBasicMaterial({ color: '#a33b3b' }), 0, -.135, .413); open.rotation.x = .12; open.visible = false;

  const st = { mode: 'idle', t: 0, blink: 2, ang: 0, want: 0, happy: 0 };
  const hero = {
    root, st,
    colors(h, d) { mH.color.set(h); mD.color.set(d); },
    mode(m) { if (st.mode !== m) { st.mode = m; st.t = 0; } },
    face(a) { st.want = a; },
    cheer(s = 1.5) { st.happy = s; },
    update(dt, still) {
      st.t += dt; const t = st.t, m = st.happy > 0 ? 'cheer' : st.mode;
      if (st.happy > 0) st.happy -= dt;
      let d = (st.want - st.ang + Math.PI * 3) % (Math.PI * 2) - Math.PI; st.ang += d * Math.min(1, dt * 9); root.rotation.y = st.ang;
      let by = 0, ax = [0, 0], az = [.16, .16], fx = [0, 0], fy = [0, 0], hx = 0, hz = 0, rz = 0, L = Math.sin(t * 2.1);
      if (m === 'idle') { by = L * .012; az = [.17 + L * .02, .17 + L * .02]; hz = Math.sin(t * .8) * .04; }
      if (m === 'walk') { const w = t * 11, s = Math.sin(w); ax = [s * .7, -s * .7]; fx = [-s * .16, s * .16]; fy = [Math.max(0, Math.cos(w)) * .07, Math.max(0, -Math.cos(w)) * .07]; by = Math.abs(Math.cos(w)) * .05; rz = s * .035; }
      if (m === 'hop') { az = [1.15, 1.15]; fy = [.05, .02]; hx = -.08; }
      if (m === 'sad') { hx = .32; az = [.08, .08]; hz = Math.sin(t * 7) * .10 * Math.max(0, 1 - t); }
      if (m === 'think') { ax = [0, -1.9]; az = [.17, -.35]; hz = .14 + L * .02; hx = -.05; }
      if (m === 'throw') { const k = Math.min(1, t * 4); ax = [0, -2.6 + k * 1.7]; az = [.4, .1]; }
      if (m === 'cheer') { const j = still ? 0 : Math.abs(Math.sin(st.happy * 7)); by = j * .32; az = [2.55 + j * .2, 2.55 + j * .2]; fy = [j * .3, j * .3]; hx = -.12; }
      const k = Math.min(1, dt * 14), mix = (o, p, v) => { o[p] += (v - o[p]) * k; };
      mix(body.position, 'y', by); mix(body.rotation, 'z', rz); mix(head.rotation, 'x', hx); mix(head.rotation, 'z', hz);
      arms.forEach((a, i) => { mix(a.rotation, 'x', ax[i]); mix(a.rotation, 'z', a.userData.s * az[i]); });
      feet.forEach((f, i) => { f.position.z = .10 + fx[i] * -1; f.position.y = .085 + fy[i]; });
      st.blink -= dt; if (st.blink < -.13) st.blink = 1.8 + Math.random() * 3;
      const e = m === 'cheer' ? .8 : st.blink < 0 ? .12 : 1; eyes.forEach(o => o.scale.y = e);
      const joy = m === 'cheer' || m === 'hop'; open.visible = joy; smile.visible = !joy;
      smile.rotation.z = m === 'sad' ? .28 : Math.PI + .28; smile.position.y = m === 'sad' ? -.20 : -.128;
      brows.forEach((b, i) => b.position.y = .072 + (joy ? .025 : m === 'sad' ? -.012 : 0));
    },
  };
  return hero;
}
