// الألعاب المصغّرة: كل نوع دالة تستقبل (العنصر، المسألة، الواجهة api)
// api.good() صحيح جزئيًا، api.bad(سبب) خطأ، api.done(تعليل) انتهت الجولة، api.keys(دالة) لوحة المفاتيح
import * as V from './viz.js';
import { R } from './rng.js';
import { n, words, PLACES, probTest } from './content.js';
import { put, txt } from './text.js';

const $ = (h, p) => { const t = document.createElement('div'); put(t, h); const e = t.firstElementChild; if (p) p.append(e); return e; };
const on = (e, f) => e.addEventListener('click', f), all = (p, s) => [...p.querySelectorAll(s)];
const shake = e => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
const head = (el, q) => { $(`<p class="q">${q.q}</p>`, el); if (q.visual) $(`<div class="vis">${q.visual}</div>`, el); };
const checkBtn = (el, f, t = 'تحقّق') => { const b = $(`<button class="btn go check">${t}</button>`, el); on(b, f); return b; };

function keypad(el, api, ok) { // يعيد كائنًا يحمل القيمة المكتوبة
  const k = { v: '', show: () => { }, set(v) { k.v = v; k.show(v); } };
  const w = $(`<div class="pad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(d => `<button data-k="${d}">${d}</button>`).join('')}<button data-k="b" class="del" aria-label="مسح">⌫</button><button data-k="e" class="ent">تمّ</button></div>`, el);
  const press = c => { if (c === 'b') k.set(k.v.slice(0, -1)); else if (c === 'e') { if (k.v !== '') ok(+k.v); } else if (k.v.length < 7) k.set(k.v + c); api.tap(); };
  w.addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
  api.keys(e => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key >= '٠' && e.key <= '٩') press(String(e.key.charCodeAt(0) - 1632)); else if (e.key === 'Backspace') press('b'); else if (e.key === 'Enter' && !(document.activeElement && document.activeElement.closest('.pad'))) press('e'); else return; e.preventDefault(); });
  k.el = w; return k;
}

const G = {
  choice(el, q, api) {
    head(el, q); const long = q.opts.some(o => txt(o.t).length > 17); const w = $(`<div class="opts ${long ? 'long' : ''}">${q.opts.map((o, i) => `<button data-i="${i}">${o.t}</button>`).join('')}</div>`, el), B = all(w, 'button'); let over = false;
    const pick = i => { if (over || !B[i] || B[i].disabled) return; if (i === q.a) { over = true; B[i].classList.add('ok'); B.forEach(b => b.disabled = true); api.done(q.ex, B[i]); } else { B[i].classList.add('no'); B[i].disabled = true; shake(B[i]); if (api.once) { over = true; B[q.a].classList.add('ok'); B.forEach(b => b.disabled = true); } api.bad(q.opts[i].why, q.ex); } };
    B.forEach((b, i) => on(b, () => pick(i))); api.keys(e => { if (/^[1-4]$/.test(e.key)) pick(+e.key - 1); });
  },
  fill(el, q, api) {
    head(el, q); let i = 0; const w = $('<div class="lines"></div>', el); const L = q.lines.map(l => $(`<div class="ln"><span class="eq">${l.t.replace('□', '<b class="in"></b>')}</span></div>`, w));
    const k = keypad(el, api, v => { const l = q.lines[i]; if (v === l.ans) { api.good(L[i]); L[i].className = 'ln ok'; put(L[i].querySelector('.in'), n(l.ans)); if (++i === q.lines.length) { k.el.classList.add('off'); return api.done(); } act(); } else { shake(L[i]); k.set(''); api.bad(l.hint || 'راجع الحساب مرة أخرى.', null, () => `الجواب ${n(l.ans)}`); } });
    const act = () => { L.forEach((x, j) => { x.classList.toggle('on', j === i); x.classList.toggle('wait', j > i); }); const b = L[i].querySelector('.in'); k.show = v => put(b, v || ''); k.set(''); L[i].scrollIntoView({ block: 'nearest' }); }; act();
  },
  build(el, q, api) {
    head(el, q); $(`<p class="say">${q.show}</p>`, el); const v = Array(q.places).fill(0), PER = ['p0', 'p1', 'p2'];
    const w = $(`<div class="build" dir="ltr">${v.map((_, j) => q.places - 1 - j).map(k => `<div class="col ${PER[Math.floor(k / 3)]}" data-k="${k}"><button aria-label="زد ${PLACES[k]}">▲</button><output>0</output><button aria-label="أنقص ${PLACES[k]}">▼</button><small>${['آحاد', 'عشرات', 'مئات'][k % 3]}</small></div>`).join('')}</div>`, el);
    $(`<div class="periods" dir="ltr" style="--n:${q.places}">${q.places > 6 ? '<i class="p2" style="flex:1">الملايين</i>' : ''}<i class="p1" style="flex:${Math.min(3, q.places - 3)}">الألوف</i><i class="p0" style="flex:3">الآحاد</i></div>`, el);
    const cs = all(w, '.col'); cs.forEach(c => { const k = +c.dataset.k, o = c.querySelector('output'), [u, d] = all(c, 'button'); const f = s => { v[k] = (v[k] + s + 10) % 10; put(o, String(v[k])); c.classList.remove('no'); api.tap(); }; on(u, () => f(1)); on(d, () => f(-1)); });
    checkBtn(el, () => { const wr = cs.filter(c => v[+c.dataset.k] !== Math.floor(q.value / 10 ** +c.dataset.k) % 10); if (!wr.length) return api.done(`${n(q.value)}: ${words(q.value)}`, w); wr.forEach(c => c.classList.add('no')); shake(w); const k = +wr[0].dataset.k; api.bad(`راجع منزلة ${PLACES[k]}${Math.floor(q.value / 10 ** k) % 10 === 0 ? '. إن لم تُذكر المنزلة فضع فيها 0.' : '.'}`); });
  },
  compare(el, q, api) {
    head(el, q); const w = $(`<div class="cmp"><b class="eq">${q.ta || n(q.a)}</b><i>؟</i><b class="eq">${q.tb || n(q.b)}</b></div>`, el), a = q.a < q.b ? '<' : q.a > q.b ? '>' : '=';
    const o = $(`<div class="opts three">${[['>', 'أكبر من'], ['=', 'يساوي'], ['<', 'أصغر من']].map(([s, t]) => `<button data-s="${s === '<' ? 'l' : s === '>' ? 'g' : 'e'}"><b>${s === '<' ? '&lt;' : s === '>' ? '&gt;' : s}</b><small>${t}</small></button>`).join('')}</div>`, el), M = { l: '<', g: '>', e: '=' }; let over = false;
    all(o, 'button').forEach(b => on(b, () => { if (over) return; const s = M[b.dataset.s]; if (s === a) { over = true; w.querySelector('i').textContent = s; w.classList.add('ok'); b.classList.add('ok'); api.done(`${q.ta || n(q.a)} ${s === '<' ? '&lt;' : s === '>' ? '&gt;' : s} ${q.tb || n(q.b)}`, w); } else { b.disabled = true; b.classList.add('no'); shake(b); api.bad(q.hint); } }));
  },
  order(el, q, api) {
    head(el, q); const S = $(`<div class="slots">${q.items.map((_, i) => `<span>${i + 1}</span>`).join('')}</div>`, el), slots = all(S, 'span'); let i = 0; const r = new R(q.items.join('').length * 31 + txt(q.items[0]).charCodeAt(0)); let sh = r.shuffle(q.items); if (sh[0] === q.items[0]) sh.push(sh.shift());
    const w = $(`<div class="opts">${sh.map(t => `<button>${t}</button>`).join('')}</div>`, el);
    all(w, 'button').forEach((b, k) => on(b, () => { if (b.disabled) return; if (sh[k] === q.items[i]) { put(slots[i], sh[k]); slots[i].className = 'ok'; b.disabled = true; b.classList.add('gone'); api.good(slots[i]); if (++i === q.items.length) api.done(null, S); } else { shake(b); api.bad(q.hint); } }));
  },
  line(el, q, api) {
    head(el, q); const X = v => 40 + (v - q.lo) / (q.hi - q.lo) * 320, m = (q.lo + q.hi) / 2, step = (q.hi - q.lo) / 10; let t = '';
    for (let i = 0; i <= 10; i++) t += `<path d="M${X(q.lo + i * step)} ${i % 5 ? 74 : 68}V${i % 5 ? 86 : 92}" stroke="#2b1d4e" stroke-width="${i % 5 ? 2 : 4}" stroke-linecap="round"/>`;
    const w = $(`<div class="nl"><svg direction="ltr" viewBox="0 0 400 120" role="img" aria-label="خط أعداد من ${q.lo} إلى ${q.hi}"><path d="M22 80H378" stroke="#2b1d4e" stroke-width="5" stroke-linecap="round"/>${t}<text x="${X(m)}" y="112" text-anchor="middle" font-size="16">${n(m)}</text><g class="mk" style="transform:translateX(${X(q.x)}px)"><path d="M0 72L-9 54H9Z" fill="#ff5f7d"/><rect x="-32" y="22" width="64" height="32" rx="12" fill="#ff5f7d"/><text y="44" text-anchor="middle" font-size="18" font-weight="800" fill="#fff">${n(q.x)}</text></g></svg><div class="ends" dir="ltr"><button>${n(q.lo)}</button><button>${n(q.hi)}</button></div></div>`, el);
    const B = all(w, 'button'), V2 = [q.lo, q.hi]; let over = false; B.forEach((b, i) => on(b, () => { if (over) return; if (V2[i] === q.ans) { over = true; b.classList.add('ok'); w.querySelector('.mk').style.transform = `translateX(${X(q.ans)}px)`; api.done(`${n(q.x)} أقرب إلى ${n(q.ans)}`, b); } else { b.classList.add('no'); b.disabled = true; shake(b); api.bad(`المنتصف هو ${n(m)}. هل العدد قبله أم بعده؟`); } }));
  },
  column(el, q, api) {
    head(el, q); const mul = q.op === '×', sub = q.op === '−', res = mul ? q.a * q.b : sub ? q.a - q.b : q.a + q.b, dg = x => String(x).split('').reverse().map(Number), A = dg(q.a), Bd = dg(q.b), N = Math.max(String(res).length, A.length, Bd.length), t = [...A]; let k = 0, c = 0;
    const row = (cls, f, op = '') => `<div class="r ${cls}"><i>${op}</i>${Array.from({ length: N }, (_, j) => N - 1 - j).map(j => `<b data-j="${j}">${f(j)}</b>`).join('')}</div>`;
    const wrap = $('<div class="colw"></div>', el), w = $(`<div class="vcol" dir="ltr" style="--n:${N + 1}">${row('car', () => '')}${row('a', j => A[j] ?? '')}${row('b', j => Bd[j] ?? '', q.op)}<hr>${row('res', () => '')}</div>`, wrap), side = $('<div class="ask"></div>', wrap);
    const cell = (r, j) => w.querySelector(`.${r} [data-j="${j}"]`), wait = ms => new Promise(r => setTimeout(r, api.still ? 0 : ms));
    let kp = null, exp = 0, why = ''; const pad = () => { if (!kp) kp = keypad(el, api, answer); kp.el.classList.remove('off'); kp.show = v => { const b = side.querySelector('.in'); if (b) put(b, v); }; kp.set(''); };
    const hl = () => { all(w, 'b').forEach(b => b.classList.toggle('on', +b.dataset.j === k)); };
    const ask = (s, e, h) => { exp = e; why = h; put(side, `<small>${PLACES[k]}</small><span class="eq">${s} = <b class="in"></b></span>`); pad(); };
    const fin = () => { all(w, 'b').forEach(b => b.classList.remove('on')); kp && kp.el.classList.add('off'); put(side, ''); w.classList.add('ok'); api.done(`${n(q.a)} ${q.op} ${n(q.b)} = ${n(res)}`, w); };
    async function answer(v) {
      if (v !== exp) { shake(side); kp.set(''); return api.bad(why, null, () => `الجواب ${exp}`); } api.good(cell('res', k));
      const last = sub ? false : mul ? k === A.length - 1 : k >= Math.max(A.length, Bd.length) - 1;
      if (last && v > 9) { put(cell('res', k), v % 10); put(cell('res', k + 1), Math.floor(v / 10)); return fin(); }
      put(cell('res', k), v % 10); c = Math.floor(v / 10); if (last) return fin(); k++; if (c) { put(cell('car', k), c); cell('car', k).classList.add('pop'); } next();
    }
    async function borrow() { let j = k + 1; while (!t[j]) j++; const mark = i => { cell('a', i).classList.add('cut'); put(cell('car', i), t[i]); cell('car', i).classList.add('pop'); }; t[j]--; mark(j); await wait(260); for (let i = j - 1; i > k; i--) { t[i] = 9; mark(i); await wait(260); } t[k] += 10; mark(k); }
    function next() {
      hl(); const bd = Bd[k] || 0;
      if (mul) return ask(c ? `${A[k]} × ${q.b} + ${c}` : `${A[k]} × ${q.b}`, A[k] * q.b + c, c ? 'اضرب أولًا، ثم أضف العدد المحتفظ به.' : `تذكّر جدول ضرب ${q.b}.`);
      if (!sub) { const l = [A[k], Bd[k]].filter(x => x !== undefined); if (c) l.push(c); return l.length < 2 ? ask(`${l[0]}`, l[0], 'أنزل الرقم كما هو.') : ask(l.join(' + '), l.reduce((x, y) => x + y), c ? 'لا تنسَ ما أعدت تجميعه.' : 'اجمع الرقمين.'); }
      if (t.slice(k).every((x, i) => x === (Bd[k + i] || 0))) return k ? fin() : ask(`${t[k]} − ${bd}`, 0, '');
      const need = t[k] < bd, go = async y => { if (y !== need) { shake(side); return api.bad(need ? `${t[k]} أصغر من ${bd}، فلا نستطيع الطرح مباشرة. أعد التجميع.` : `${t[k]} يكفي لطرح ${bd}، فلا حاجة إلى إعادة التجميع.`); } api.good(cell('a', k)); put(side, ''); if (need) await borrow(); ask(`${t[k]} − ${bd}`, t[k] - bd, 'اطرح الرقم السفلي من العلوي.'); };
      if (Bd[k] === undefined) return ask(`${t[k]} − 0`, t[k], 'أنزل الرقم كما هو.');
      kp && kp.el.classList.add('off'); put(side, `<small>${PLACES[k]}</small><span>هل نستطيع <span class="eq">${t[k]} − ${bd}</span>؟</span><button class="btn">نعم، نطرح</button><button class="btn">لا، نعيد التجميع</button>`); const B = all(side, 'button'); on(B[0], () => go(false)); on(B[1], () => go(true));
    }
    next();
  },
  zeros(el, q, api) {
    const B = q.b * 10 ** q.z, res = q.a * B; head(el, q); $(`<p class="say eq">${q.a} × ${n(B)}</p>`, el); const w = $(`<div class="zer"><span class="eq">${q.a} × ${q.b} = <b class="in"></b></span></div>`, el), box = w.querySelector('.in');
    const k = keypad(el, api, v => { if (v !== q.a * q.b) { shake(w); k.set(''); return api.bad('اضرب الرقمين الأساسيين أولًا، ودع الأصفار.', null, () => `الجواب ${q.a * q.b}`); } api.good(w); k.el.remove(); api.keys(null); let z = 0;
      const p = $(`<div class="rocket" dir="ltr"><b>${v}</b><span></span></div>`, el), sp = p.querySelector('span'), c = $('<div class="rowb"><button class="btn">أضف 0</button><button class="btn">احذف 0</button></div>', el), [x, y] = all(c, 'button'); const dr = () => put(sp, '<b>0</b>'.repeat(z)); on(x, () => { if (z < 5) z++; dr(); api.tap(); }); on(y, () => { if (z) z--; dr(); api.tap(); });
      checkBtn(el, () => { if (z === q.z) { p.classList.add('ok'); api.done(`${q.a} × ${n(B)} = ${n(res)}`, p); } else { shake(p); api.bad(`عُدّ أصفار ${n(B)}: كم صفرًا فيها بعد الرقم ${q.b}؟`); } }); }); k.show = v => put(box, v);
  },
  tally(el, q, api) {
    head(el, q); const C = [['أحمر', '#f0474f'], ['أزرق', '#2f8fe0'], ['أصفر', '#ffb52e']], r = new R(q.seed), items = r.shuffle(q.vals.flatMap((v, i) => Array(v).fill(i))), cols = 7, tent = (c, i) => { const x = (i % cols) * 40 + 24 + r.int(-5, 5), y = Math.floor(i / cols) * 40 + 24 + r.int(-4, 4); return `<g transform="translate(${x} ${y})"><path d="M0 -15L17 13H-17Z" fill="${c}"/><path d="M0 -15L17 13H8Z" fill="#000" fill-opacity=".16"/><path d="M0 0L6 13H-6Z" fill="#2b1d4e"/></g>`; };
    $(`<svg class="ch tents" viewBox="0 0 288 ${Math.ceil(items.length / cols) * 40 + 8}" role="img" aria-label="خيام ملونة">${items.map((c, i) => tent(C[c][1], i)).join('')}</svg>`, el);
    const v = [0, 0, 0], w = $(`<div class="tal">${C.map(([t, c], i) => `<div data-i="${i}"><b style="--c:${c}">${t}</b><button aria-label="أنقص ${t}">−</button><output>0</output><button aria-label="زد ${t}">+</button><span class="marks" dir="ltr"></span></div>`).join('')}</div>`, el);
    const marks = x => { let s = ''; while (x > 0) { const g = Math.min(5, x); s += `<svg viewBox="0 0 26 20" width="26" height="20">${Array.from({ length: Math.min(4, g) }, (_, i) => `<path d="M${4 + i * 6} 2V18"/>`).join('')}${g === 5 ? '<path d="M1 16L25 4"/>' : ''}</svg>`; x -= g; } return s; };
    all(w, '[data-i]').forEach((d, i) => { const [m, p] = all(d, 'button'), f = s => { v[i] = Math.max(0, Math.min(15, v[i] + s)); put(d.querySelector('output'), String(v[i])); d.querySelector('.marks').innerHTML = marks(v[i]); d.classList.remove('no'); api.tap(); }; on(m, () => f(-1)); on(p, () => f(1)); });
    checkBtn(el, () => { const wr = [0, 1, 2].filter(i => v[i] !== q.vals[i]); if (!wr.length) return api.done(`التكرارات: ${q.vals.join('، ')}، والمجموع ${items.length}.`, w); wr.forEach(i => all(w, '[data-i]')[i].classList.add('no')); shake(w); api.bad(`أعد عدّ الخيام ذات اللون الـ${C[wr[0]][0]}.`); });
  },
  bars(el, q, api) {
    const v = q.vals.map(() => 0); $(`<p class="q">${q.q}</p>`, el); const g = $(`<div class="barg"><div class="bc"></div></div>`, el), bc = g.querySelector('.bc'), dr = () => put(bc, V.bars(q.cats, v, q.step, 7 * q.step)); dr();
    const w = $(`<div class="tal">${q.cats.map((t, i) => `<div data-i="${i}"><b style="--c:${V.PAL[i]}">${t}</b><span class="want">التكرار <strong>${q.vals[i]}</strong></span><button aria-label="اخفض ${t}">−</button><button aria-label="ارفع ${t}">+</button></div>`).join('')}</div>`, el);
    all(w, '[data-i]').forEach((d, i) => { const [m, p] = all(d, 'button'), f = s => { v[i] = Math.max(0, Math.min(7 * q.step, v[i] + s * q.step)); dr(); d.classList.remove('no'); api.tap(); }; on(m, () => f(-1)); on(p, () => f(1)); });
    checkBtn(el, () => { const wr = v.findIndex((x, i) => x !== q.vals[i]); if (wr < 0) return api.done('كل عمود يطابق تكراره.', bc); all(w, '[data-i]')[wr].classList.add('no'); shake(w); api.bad(`عمود «${q.cats[wr]}» عند ${v[wr]}، والجدول يقول ${q.vals[wr]}. كل خطوة ${q.step}.`); });
  },
  bag(el, q, api) {
    let [a, b] = q.start; head(el, q); const w = $('<div class="bagw"><div class="bv"></div><div class="tal"></div></div>', el), dr = () => put(w.firstElementChild, V.bag(a, b)); dr();
    const t = w.lastElementChild; [['حمراء', '#f0474f'], ['زرقاء', '#2f8fe0']].forEach(([s, c], i) => { const d = $(`<div><b style="--c:${c}">${s}</b><button aria-label="أخرج ${s}">−</button><button aria-label="أضف ${s}">+</button></div>`, t), [m, p] = all(d, 'button'), f = z => { const k = i ? b : a; const x = Math.max(0, Math.min(6, k + z)); if (i) b = x; else a = x; dr(); api.tap(); }; on(m, () => f(-1)); on(p, () => f(1)); });
    checkBtn(el, () => probTest(q.k, a, b) ? api.done(q.hint, w) : (shake(w), api.bad(q.hint)));
  },
  machine(el, q, api) {
    head(el, q); let i = q.hide ? 2 : 0; const cur = () => q.ins[i]; const w = $(`<div class="mach"><b class="chip in1"></b><div class="box"><span class="gear"></span><strong>${q.hide ? '؟' : q.name}</strong><span class="gear g2"></span></div><b class="chip out"></b></div>`, el), T = $(`<div>${V.io(q.ins, q.outs.map((o, k) => k < i ? o : '؟'))}</div>`, el), out = w.querySelector('.out'), outs = () => all(T, 'tr:last-child td');
    const play = () => { let k; const step = () => { put(w.querySelector('.in1'), String(cur())); k.show = v => put(out, v || '؟'); k.set(''); outs().forEach((c, j) => c.classList.toggle('on', j === i)); }; k = keypad(el, api, v => { if (v !== q.outs[i]) { shake(out); k.set(''); return api.bad(`طبّق القاعدة «${q.name}» على ${cur()}.`, null, () => `الجواب ${q.outs[i]}`); } w.classList.remove('run'); void w.offsetWidth; w.classList.add('run'); put(outs()[i], String(v)); outs()[i].className = 'ok'; api.good(out); if (++i === q.ins.length) { k.el.classList.add('off'); return api.done(`القاعدة: ${q.name}`); } step(); }); step(); };
    if (!q.hide) return play();
    put(w.querySelector('.in1'), String(q.ins[0])); put(out, String(q.outs[0])); $('<p class="q sm">القاعدة مخفية. اكتشفها من العمودين الأولين:</p>', el); const r = new R(q.k * 97 + q.ins[0]);
    const O = r.shuffle([{ t: q.name, ok: 1 }, ...q.wr.filter((x, j, l) => l.findIndex(y => y[0] === x[0]) === j).slice(0, 3).map(([t]) => ({ t }))]), o = $(`<div class="opts">${O.map(x => `<button>${x.t}</button>`).join('')}</div>`, el);
    all(o, 'button').forEach((b, j) => on(b, () => { if (O[j].ok) { api.good(b); o.previousElementSibling.remove(); o.remove(); put(w.querySelector('strong'), q.name); play(); } else { b.disabled = true; b.classList.add('no'); shake(b); api.bad('جرّبها على العمودين الأول والثاني معًا.'); } }));
  },
  balance(el, q, api) {
    head(el, q); let v = 0; const s = q.a + q.x, w = $(`<div class="bal"><p class="say eq">${q.flip ? '' : q.a + ' + '}<b class="in">0</b>${q.flip ? ' + ' + q.a : ''} = ${s}</p><div class="sv"></div><div class="tal"><div><b style="--c:#ff8a3d">الصندوق المجهول</b><button aria-label="أنقص">−</button><button aria-label="زد">+</button></div></div></div>`, el), sv = w.querySelector('.sv');
    const W = (x, y, t, c, z) => `<g transform="translate(${x} ${y})"><rect x="${-z / 2}" y="${-z}" width="${z}" height="${z}" rx="7" fill="${c}"/><rect x="${-z / 2}" y="${-z}" width="${z}" height="${z * .3}" rx="7" fill="#fff" fill-opacity=".25"/><text y="${-z / 2 + 7}" text-anchor="middle" font-size="19" font-weight="800" fill="#fff">${t}</text></g>`;
    const dr = () => { const d = Math.max(-13, Math.min(13, (q.a + v - s) * 2.2)); put(sv, `<svg class="ch" viewBox="0 0 320 168" role="img" aria-label="ميزان: في كفة ${q.a} و${v}، وفي الأخرى ${s}"><path d="M160 40L186 158H134Z" fill="#6d4fc2"/><rect x="112" y="152" width="96" height="12" rx="6" fill="#4a3391"/><g class="beam" style="transform:rotate(${d}deg)"><rect x="40" y="36" width="240" height="10" rx="5" fill="#ffb52e"/></g>${[[56, 1], [264, -1]].map(([x, z]) => { const y = 41 - z * 104 * Math.sin(d * Math.PI / 180); return `<g class="pan" style="transform:translateY(${y - 41}px)"><path d="M${x} 41L${x - 46} 112M${x} 41L${x + 46} 112" stroke="#4a3391" stroke-width="2.5"/><path d="M${x - 52} 112H${x + 52}Q${x} 142 ${x - 52} 112Z" fill="#ffd36b"/>${z === 1 ? W(x, 112, s, '#2aa7d8', 46) : W(x + (q.flip ? -24 : 24), 112, q.a, '#4fb866', 40) + W(x + (q.flip ? 22 : -22), 112, v, '#ff8a3d', 38)}</g>`; }).join('')}<circle cx="160" cy="41" r="10" fill="#ff5f7d"/></svg>`); put(w.querySelector('.in'), String(v)); }; dr();
    const [m, p] = all(w, 'button'); on(m, () => { v = Math.max(0, v - 1); dr(); api.tap(); }); on(p, () => { v = Math.min(18, v + 1); dr(); api.tap(); });
    checkBtn(el, () => v === q.x ? api.done(`${q.a} + ${q.x} = ${s}`, sv) : (shake(sv), api.bad(v < q.x ? 'كفة المجهول أخف. زد فيها.' : 'كفة المجهول أثقل. أنقص منها.')));
  },
  bubbles(el, q, api) {
    head(el, q); let left = q.items.filter(x => x.ok).length; const c = $(`<p class="left">بقي <b>${left}</b></p>`, el), w = $(`<div class="bub">${q.items.map((x, i) => `<button style="--i:${i};--c:${V.PAL[i % 5]}">${x.t}</button>`).join('')}</div>`, el);
    all(w, 'button').forEach((b, i) => on(b, () => { if (b.disabled) return; const x = q.items[i]; b.disabled = true; if (x.ok) { b.classList.add('pop'); api.good(b); put(c, `بقي <b>${--left}</b>`); if (!left) { all(w, 'button').forEach(z => z.disabled = true); api.done(); } } else { b.classList.add('no'); shake(b); api.bad(x.why); } }));
  },
  sort(el, q, api) {
    head(el, q); let i = 0; const c = $('<div class="scard"></div>', el), w = $(`<div class="bins n${q.bins.length}">${q.bins.map(b => `<button><span>${b}</span><i></i></button>`).join('')}</div>`, el), B = all(w, 'button');
    const show = () => { c.classList.remove('fly'); put(c, `<b>${q.items[i].t}</b><small>${i + 1} من ${q.items.length}</small>`); }; show(); let busy = false;
    B.forEach((b, k) => on(b, () => { if (busy) return; if (q.items[i].b === k) { b.querySelector('i').append('●'); api.good(b); busy = true; const x = b.offsetLeft + b.offsetWidth / 2 - w.offsetWidth / 2; c.style.setProperty('--x', x + 'px'); c.classList.add('fly'); if (++i === q.items.length) return api.done(null, b); setTimeout(() => { busy = false; show(); }, api.still ? 0 : 330); } else { shake(c); api.bad(q.items[i].why); } }));
    api.keys(e => { if (/^[1-4]$/.test(e.key)) B[+e.key - 1]?.click(); });
  },
  logic(el, q, api) {
    head(el, q); let k = 0, out = new Set(), got = 0; const c = $('<div class="clue"></div>', el), w = $(`<div class="cells">${q.cells.map(x => `<button>${x}</button>`).join('')}</div>`, el), B = all(w, 'button');
    const show = () => put(c, `<small>الدليل ${k + 1} من ${q.clues.length}</small><b>${q.clues[k].t}</b><span>استبعد ${q.clues[k].out.length - got === 1 ? 'عددًا واحدًا' : `${q.clues[k].out.length - got} أعداد`}</span>`); show();
    B.forEach((b, i) => on(b, () => { if (b.disabled) return; const x = q.cells[i]; if (!q.clues[k].out.includes(x)) { shake(b); return api.bad(`${x} يحقق الدليل «${q.clues[k].t}»، فأبقِه.`); } b.disabled = true; b.classList.add('cross'); api.good(b); if (++got === q.clues[k].out.length) { got = 0; if (++k === q.clues.length) { B[q.cells.indexOf(q.ans)].classList.add('ok'); put(c, `<b>وجدته: ${q.ans}</b>`); return api.done(null, B[q.cells.indexOf(q.ans)]); } } show(); }));
  },
};
export const play = (el, q, api) => { el.replaceChildren(); api.keys(null); G[q.type](el, q, api); };
