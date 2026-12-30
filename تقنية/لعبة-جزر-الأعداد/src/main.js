import { World, BIOMES } from './world.js';
import { HIJABS, DRESSES } from './hero.js';
import { CHAPTERS as CH, allLessons, RANKS } from './content.js';
import { play } from './games.js';
import { R } from './rng.js';
import { cfg, put, num, txt } from './text.js';
import { fx, snd } from './sfx.js';

const q$ = (s, p = document) => p.querySelector(s), qa = (s, p = document) => [...p.querySelectorAll(s)], el = (h, p) => { const d = document.createElement('div'); put(d, h); const e = d.firstElementChild; if (p) p.append(e); return e; };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), wait = ms => new Promise(r => setTimeout(r, ms));
const ROUNDS = 5, PASS = .8;

/* ---------- الأيقونات ---------- */
const I = { star: '<path d="M12 2l3 6.6 7 .8-5.200 4.900 1.500 7.100L12 17.800 5.700 21.400l1.500-7.100L2 9.400l7-.8z"/>', gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20L12 21 8 9l4-6 4 6-4 12" fill="#fff" fill-opacity=".35"/>', map: '<path d="M9 3L3 5.500v15.500l6-2.500 6 2.500 6-2.500V3l-6 2.500zM9 3v15.500M15 5.500V21" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>', snd: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8q3 4 0 8M19 5q5 7 0 14" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>', mute: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>', gear: '<path d="M10 2h4l.6 2.700 2.300 1.300 2.600-.9 2 3.500-2 1.800v2.700l2 1.800-2 3.500-2.600-.9-2.300 1.300L14 22h-4l-.6-2.700-2.300-1.300-2.600.9-2-3.500 2-1.800v-2.700l-2-1.800 2-3.500 2.600.9 2.300-1.300z"/><circle cx="12" cy="12" r="3.300" fill="#fff"/>', book: '<path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2z"/><path d="M12 6v15" stroke="#fff" stroke-width="2"/>', dress: '<path d="M9 2q3 3 6 0l1.500 6-1.500 3 4.500 11h-15L9 11 7.500 8z"/>', chart: '<path d="M3 21h18" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><rect x="4" y="11" width="4" height="8" rx="1"/><rect x="10" y="4" width="4" height="15" rx="1"/><rect x="16" y="8" width="4" height="11" rx="1"/>', again: '<path d="M20 12a8 8 0 1 1-2.500-5.800" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M20 2v6h-6z"/>', lock: '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/>', bulb: '<path d="M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2z"/><rect x="8.500" y="18.500" width="7" height="3" rx="1.500"/>', x: '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>' };
const ic = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`, stars = (k, c = '') => `<span class="stars ${c}" role="img" aria-label="${k} من 3 نجوم">${[1, 2, 3].map(i => ic('star', i <= k ? 'on' : '')).join('')}</span>`;

/* ---------- الحفظ ---------- */
const KEY = 'jazaer-alaadad-1', blank = () => ({ name: '', gems: 0, stars: {}, boss: {}, pre: {}, miss: {}, time: {}, box: [], hijab: 0, dress: 0, own: ['h0', 'd0'], mute: false, ar: true, fs: 1, low: null, teacher: false, seenIntro: false });
let st = blank(); try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
const day = (d = 0) => { const t = new Date(); t.setDate(t.getDate() + d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const sid = (c, l) => CH[c].lessons[l].id, passed = c => (st.boss[c]?.best || 0) >= PASS, done = (c, l) => !!st.stars[sid(c, l)], okL = (c, l) => done(c, l) || !!st.pre[sid(c, l)];
const openC = c => st.teacher || c === 0 || passed(c - 1), openL = (c, l) => st.teacher || l === 0 || okL(c, l - 1), openB = c => st.teacher || CH[c].lessons.every((_, l) => okL(c, l));
const totalStars = () => Object.values(st.stars).reduce((a, b) => a + b, 0) + Object.values(st.boss).reduce((a, b) => a + (b.stars || 0), 0), maxStars = allLessons.length * 3 + CH.length * 3;
const rank = () => RANKS.filter(r => totalStars() >= r[0]).pop()[1], due = () => st.box.filter(b => b.due <= day());

/* ---------- العالم أو البديل إن تعذّر WebGL ---------- */
const ui = q$('#ui'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, weak = st.low ?? ((navigator.hardwareConcurrency || 4) <= 3 || (navigator.deviceMemory || 4) <= 2); let W, gl = true;
try { W = new World(q$('#c'), CH.map(c => c.lessons.length + 1), { low: weak, still }); }
catch (e) { gl = false; document.body.classList.add('nogl'); const nop = () => Promise.resolve(); W = { hero: { root: { position: { x: 0, y: 0, z: 0 } }, cheer() { }, mode() { }, face() { }, colors() { } }, boss: { set() { }, hit() { }, attack() { } }, show(v) { this.view = v; }, sync() { }, place() { }, snap() { }, setShift() { }, raise: nop, hop: nop, throwStar: nop, burst() { }, resize() { }, start() { }, pos: () => null, stone: () => null, project: () => null, wide: innerWidth > innerHeight }; }
const paint = () => W.hero.colors(HIJABS[st.hijab][1], DRESSES[st.dress][1]);
const syncAll = () => CH.forEach((c, i) => W.sync(i, [...c.lessons.map((_, l) => done(i, l)), passed(i)], passed(i), nextNode(i)));
const nextNode = c => { const k = CH[c].lessons.findIndex((_, l) => !okL(c, l)); return k < 0 ? CH[c].lessons.length + 1 : k + 1; };

/* ---------- الواجهة العامة ---------- */
let screen = '', cur = Math.min(5, CH.findIndex((_, c) => !passed(c)) < 0 ? 5 : CH.findIndex((_, c) => !passed(c))), keyFn = null, tags = [], modal = null, prevFocus = null;
const theme = c => { document.documentElement.style.setProperty('--ac', c < 0 ? '#e0447c' : CH[c].color); };
const clear = s => { screen = s; ui.replaceChildren(); ui.className = 's-' + s; tags = []; keyFn = null; W.setShift(0, 0); if (ro) { ro.disconnect(); ro = null; } };
let ro = null;
const hud = (title, back) => { const h = el(`<header class="hud">${back ? `<button class="round" data-a="back" aria-label="رجوع">${ic(back === 'map' ? 'map' : 'x')}</button>` : ''}<b class="ttl">${title}</b><span class="chip">${ic('star', 'on')}<i>${totalStars()}</i></span><span class="chip g">${ic('gem')}<i>${st.gems}</i></span><button class="round" data-a="snd" aria-label="${st.mute ? 'تشغيل الصوت' : 'كتم الصوت'}">${ic(st.mute ? 'mute' : 'snd')}</button></header>`, ui); q$('[data-a=snd]', h).onclick = e => { st.mute = snd.mute = !st.mute; save(); const b = e.currentTarget; put(b, ic(st.mute ? 'mute' : 'snd')); b.setAttribute('aria-label', st.mute ? 'تشغيل الصوت' : 'كتم الصوت'); fx.tap(); }; return h; };
const upHud = () => { const c = qa('.hud .chip i'); if (c[0]) { put(c[0], totalStars()); put(c[1], st.gems); } };
function open(html, cls = '', onclose) { close(); prevFocus = document.activeElement; const m = modal = el(`<div class="veil"><section class="modal ${cls}" role="dialog" aria-modal="true" tabindex="-1">${html}</section></div>`, document.body); m.onclose_ = onclose; m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(true); }); q$('.modal', m).focus({ preventScroll: true }); return q$('.modal', m); }
function close(user) { if (!modal) return; const m = modal; modal = null; m.remove(); prevFocus?.isConnected && prevFocus.focus?.(); if (user && m.onclose_) m.onclose_(); }
const X = `<button class="round close" data-x aria-label="إغلاق">${ic('x')}</button>`;

/* ---------- البداية ---------- */
const titleShift = () => innerWidth > 760 && innerWidth > innerHeight ? W.setShift(innerWidth * .2, 0) : W.setShift(0, innerHeight * .2);
function title() {
  clear('title'); theme(-1); W.show('title', 0); W.place(0, 0); W.hero.face(.2); titleShift(); W.snap(); const has = totalStars() > 0;
  const t = el(`<main class="title"><h1>نور<br>وجزر الأعداد</h1><p>انطفأت منارات الجزر الست، وحرّاسها غاضبون. ساعد نور على عبور الأنهار بحلّ المسائل، وأعد الضوء إلى كل منارة.</p><label for="nm">اسم اللاعب</label><input id="nm" maxlength="24" autocomplete="off" placeholder="اكتب اسمك" value="${esc(st.name)}"><button class="btn go big" id="go">${has ? 'متابعة الرحلة' : 'ابدأ الرحلة'}</button><small>رياضيات رابع ابتدائي، الفصل الدراسي الأول</small></main>`, ui);
  const go = () => { st.name = q$('#nm', t).value.trim(); save(); fx.whoosh(); if (st.seenIntro) return map(); st.seenIntro = true; save(); how(map); }; q$('#go', t).onclick = go; q$('#nm', t).onkeydown = e => { if (e.key === 'Enter') go(); };
}
const how = next => { const m = open(`${X}<h2>كيف نلعب؟</h2><ol class="how"><li><b>اختر جزيرة</b>، ففي كل جزيرة فصل من الكتاب.</li><li><b>حُلّ خمس مسائل</b> في كل مرحلة. كل حل يرفع حجرًا فتقفز نور إلى الأمام.</li><li><b>واجه الحارس</b> في آخر الجزيرة: 7 إجابات صحيحة من 8 تضيء المنارة.</li></ol><p>أخطأت؟ لا بأس، ستعرف السبب وتحاول مرة أخرى.</p><button class="btn go big" data-x>هيا بنا</button>`, '', next); return m; };

/* ---------- خريطة الجزر ---------- */
function map() {
  clear('map'); theme(-1); syncAll(); W.show('map', cur); W.place(cur, Math.max(0, Math.min(nextNode(cur) - 1, CH[cur].lessons.length))); W.setShift(0, 26); hud(st.name ? `رحلة ${esc(st.name)}` : 'خريطة الجزر');
  const g = el('<main class="isles"></main>', ui);
  CH.forEach((c, i) => { const o = openC(i), s = c.lessons.reduce((a, l) => a + (st.stars[l.id] || 0), 0) + (st.boss[i]?.stars || 0), mx = c.lessons.length * 3 + 3; const b = el(`<button class="isle ${o ? '' : 'locked'} ${passed(i) ? 'lit' : ''} ${i === cur ? 'cur' : ''}" style="--ac:${c.color}"><b>${o ? '' : ic('lock')}${c.isle}</b><span>${c.title}</span><i class="bar"><i style="width:${s / mx * 100}%"></i></i></button>`, g); b.onclick = () => { if (!o) { fx.bad(); return toast(`أضئ منارة ${CH[i - 1].isle} أولًا. ويمكنك قراءة الدروس من «الملخص».`); } fx.whoosh(); cur = i; island(i); }; const p = W.islands && W.islands[i].g.position.clone(); if (p) p.z += W.wide ? 27 : 24; tags.push([b, p]); });
  const d = due().length, n = el(`<nav class="dock"><button data-a="book">${ic('book')}<span>الملخص</span></button><button data-a="rev">${ic('again')}<span>المراجعة</span>${d ? `<em>${d}</em>` : ''}</button><button data-a="wear">${ic('dress')}<span>الخزانة</span></button><button data-a="rep">${ic('chart')}<span>تقدّمي</span></button><button data-a="set">${ic('gear')}<span>الإعدادات</span></button></nav>`, ui);
  n.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; fx.tap(); ({ book, rev: review, wear: wardrobe, rep: report, set: settings })[a](); };
}
let toastT; const toast = s => { q$('.toast')?.remove(); const t = el(`<div class="toast" role="status">${s}</div>`, document.body); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3600); };

/* ---------- داخل الجزيرة ---------- */
function island(c, sel) {
  clear('island'); cur = c; theme(c); syncAll(); const N = CH[c].lessons.length, nx = Math.min(nextNode(c), N + 1); sel = sel ?? nx; W.show('island', c, sel); W.place(c, Math.max(0, sel - 1)); W.boss.set(passed(c)); W.setShift(0, 60);
  const h = hud(CH[c].isle, 'map'); q$('[data-a=back]', h).onclick = () => { fx.whoosh(); map(); };
  const g = el('<main class="nodes"></main>', ui), card = el('<section class="lcard"></section>', ui);
  for (let k = 1; k <= N + 1; k++) { const boss = k > N, o = boss ? openB(c) : openL(c, k - 1), s = boss ? st.boss[c]?.stars || 0 : st.stars[sid(c, k - 1)] || 0; const b = el(`<button class="node ${o ? '' : 'locked'} ${s ? 'done' : ''} ${boss ? 'boss' : ''}" data-k="${k}" aria-label="${boss ? CH[c].guard : CH[c].lessons[k - 1].t}">${o ? (boss ? 'الحارس' : k) : ic('lock')}${s ? stars(s) : ''}</button>`, g); b.onclick = () => { fx.tap(); choose(k); }; const p = W.pos(c, k); if (p) { p.y = boss ? 4.6 : .6; if (!boss) p.z += 1.75; } tags.push([b, p]); }
  function choose(k, first) {
    sel = k; W.node = k; if (!first) W.place(c, k - 1); W.pan = 0; qa('.node', g).forEach(b => b.classList.toggle('sel', +b.dataset.k === k)); const boss = k > N, l = CH[c].lessons[k - 1], o = boss ? openB(c) : openL(c, k - 1);
    put(card, `<button class="round pv" aria-label="المرحلة السابقة" ${k === 1 ? 'disabled' : ''}>›</button><div><small>${boss ? 'التحدي الأخير' : `المرحلة ${k} من ${N}`}</small><h2>${boss ? CH[c].guard : l.t}</h2>${boss ? `<p>8 أسئلة من كل دروس الجزيرة. تحتاج 7 صحيحة لتضيء المنارة.</p>` : st.pre[l.id] && !done(c, k - 1) ? '<p class="pre">متقن مبدئيًّا. يمكنك تجاوزها.</p>' : stars(st.stars[l.id] || 0, 'big')}<div class="rowb">${boss ? '' : `<button class="btn" data-a="learn">${ic('book')}تعلّم</button>`}<button class="btn go" data-a="play" ${o ? '' : 'disabled'}>${o ? (boss ? 'واجه الحارس' : 'العب') : 'مقفلة'}</button></div>${k === 1 && !Object.keys(st.pre).some(x => x.startsWith(CH[c].id)) && !done(c, 0) ? '<button class="link" data-a="pre">أعرف هذا الفصل: اختبار القفز</button>' : ''}</div><button class="round nx" aria-label="المرحلة التالية" ${k === N + 1 ? 'disabled' : ''}>‹</button>`);
    card.onclick = e => { const b = e.target.closest('button'); if (!b) return; fx.tap(); if (b.classList.contains('pv')) choose(k - 1); else if (b.classList.contains('nx')) choose(k + 1); else if (b.dataset.a === 'learn') learn(c, k - 1, () => stage(c, k - 1)); else if (b.dataset.a === 'pre') pretest(c); else if (b.dataset.a === 'play') { if (boss) fight(c); else if (done(c, k - 1)) stage(c, k - 1); else learn(c, k - 1, () => stage(c, k - 1)); } };
  }
  choose(sel, true); keyFn = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') sel <= N && choose(sel + 1); else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') sel > 1 && choose(sel - 1); };
}
// سحب الجزيرة للاستكشاف
{ let y0 = null; const c = q$('#c'); c.addEventListener('pointerdown', e => { y0 = e.clientY; }); addEventListener('pointermove', e => { if (y0 !== null && screen === 'island') { W.pan = Math.max(-40, Math.min(30, W.pan - (e.clientY - y0) * .05)); y0 = e.clientY; } }); addEventListener('pointerup', () => { y0 = null; }); addEventListener('wheel', e => { if (screen === 'island' && !modal) W.pan = Math.max(-40, Math.min(30, W.pan + e.deltaY * .02)); }, { passive: true }); }

/* ---------- بطاقات التعلّم ---------- */
function learn(c, l, go, label = 'هيا نلعب') {
  const L = CH[c].lessons[l]; let i = 0; const m = open(`${X}<small class="k">${CH[c].title}</small><div class="card"></div><div class="dots"></div><div class="rowb"><button class="btn" data-a="p">السابق</button><button class="btn go" data-a="n"></button></div>`, 'learn'); m.style.setProperty('--ac', CH[c].color);
  const [p, n] = qa('.rowb button', m), dr = () => { put(q$('.card', m), L.cards[i]); q$('.card', m).scrollTop = 0; put(q$('.dots', m), L.cards.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('')); p.disabled = !i; p.hidden = L.cards.length < 2; const last = i === L.cards.length - 1; n.textContent = last ? (go ? label : 'فهمت') : 'التالي'; }; dr();
  p.onclick = () => { fx.tap(); i--; dr(); }; n.onclick = () => { fx.tap(); if (++i < L.cards.length) return dr(); close(); go && go(); };
}

/* ---------- لوحة اللعب المشتركة ---------- */
function panel(title, total) {
  const p = el(`<section class="panel"><div class="ptop"><button class="round" data-a="quit" aria-label="خروج">${ic('x')}</button><div class="prog" role="img" aria-label="التقدم">${'<i></i>'.repeat(total)}</div><button class="round" data-a="help" aria-label="راجع الدرس">${ic('bulb')}</button></div><div class="pbody" aria-live="polite"></div><div class="fb" role="status" hidden></div></section>`, ui); p.setAttribute('aria-label', txt(title));
  const fit = () => { const side = innerWidth > 760 && innerWidth > innerHeight; p.classList.toggle('side', side); if (side) W.setShift(-p.offsetWidth / 2 - (screen === 'boss' ? 40 : 8), 0); else W.setShift(0, p.offsetHeight / 2 - 26); }; ro = new ResizeObserver(fit); ro.observe(p); fit();
  return { p, body: q$('.pbody', p), fb: q$('.fb', p), dots: qa('.prog i', p), quit: q$('[data-a=quit]', p), help: q$('[data-a=help]', p) };
}
const PRAISE = ['أحسنت!', 'رائع!', 'ممتاز!', 'إجابة موفقة!', 'بارك الله فيك!', 'ما شاء الله!']; let streak = 0;
const spark = e => { if (!e || still) return; const r = e.getBoundingClientRect(); for (let i = 0; i < 9; i++) { const s = document.createElement('i'); s.className = 'sp'; s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--a:${i * 40}deg;--c:${['#ffd23f', '#ff7fb0', '#5db8e8'][i % 3]}`; document.body.append(s); setTimeout(() => s.remove(), 650); } };
// جولة واحدة: تعيد {miss} بعد أن يُتم اللاعب المسألة
function round(P, q, { once = false, onbad, gate } = {}) {
  window.__game.q = q; return new Promise(res => { let miss = 0, over = false; const say = (h, c) => { P.fb.hidden = false; P.fb.className = 'fb ' + c; put(P.fb, h); }; P.fb.hidden = true;
    const next = async (auto) => { if (auto) { await wait(still ? 500 : 950); return res({ miss }); } const b = el('<button class="btn go">التالي</button>', P.fb); b.onclick = () => { fx.tap(); res({ miss }); }; b.focus({ preventScroll: true }); };
    play(P.body, q, { still, once, tap: fx.tap, keys: f => { keyFn = f; },
      good: e => { fx.good(streak); spark(e); if (!over && P.fb.classList.contains('no')) P.fb.hidden = true; },
      bad: (why, ex, reveal) => { miss++; streak = 0; fx.bad(); onbad && onbad(); const rv = reveal && miss >= 3 ? ` <b>${reveal()}</b>` : ''; if (once) { over = true; keyFn = null; say(`<p><b>لا بأس.</b> ${why || ''}</p><p>${ex || ''}</p>`, 'no'); next(); } else say(`<p>${why}${rv}</p>`, 'no'); },
      done: (ex, e) => { if (over) return; over = true; keyFn = null; if (!miss) streak++; fx.good(streak); spark(e); say(`<p><b>${PRAISE[Math.floor(Math.random() * PRAISE.length)]}</b> ${ex || ''}</p>${streak > 2 && !miss ? `<span class="combo">سلسلة ${streak}</span>` : ''}`, 'ok'); P.gate = gate; next(!(ex && txt(ex).length > 46)); } });
  });
}
const addBox = x => { const k = `${x.k}${x.c}-${x.l}-${x.i}`; st.box = st.box.filter(b => b.id !== k); st.box.unshift({ ...x, id: k, box: 1, due: day() }); st.box = st.box.slice(0, 60); };
const missL = (c, l, n) => { if (n) st.miss[sid(c, l)] = (st.miss[sid(c, l)] || 0) + n; };
let run = 0; const seedN = () => Math.floor(Math.random() * 2 ** 31);

/* ---------- المرحلة: خمس مسائل، وكل حل يرفع حجرًا ---------- */
async function stage(c, l) {
  const me = ++run, L = CH[c].lessons[l], t0 = Date.now(); clear('play'); theme(c); W.show('play', c); W.place(c, l); if (W.islands) { const I2 = W.islands[c]; for (let j = 0; j < 5; j++) I2.sp[l * 5 + j].y = -.6; W._stones(I2); } hud(L.t); const P = panel(L.t, ROUNDS); let mist = 0, best = 0;
  P.quit.onclick = () => { run++; island(c, l + 1); }; P.help.onclick = () => learn(c, l, () => { }, 'العودة إلى اللعب');
  for (let i = 0; i < ROUNDS; i++) {
    P.dots[i].className = 'on'; const seed = seedN(), r = await round(P, L.round(new R(seed), i), { onbad: () => { W.hero.mode('sad'); setTimeout(() => W.hero.mode('idle'), 900); } }); if (me !== run) return;
    mist += r.miss; best = Math.max(best, streak); missL(c, l, r.miss); if (r.miss) addBox({ k: 's', c, l, i, seed }); save(); P.dots[i].className = r.miss ? 'mid' : 'ok'; P.p.classList.add('dim'); fx.rise(); await W.raise(c, l, i); fx.hop(); await W.hop(W.stone(c, l, i)); P.p.classList.remove('dim'); if (me !== run) return;
  }
  fx.hop(); await W.hop(W.pos(c, l + 1), 1.4); if (me !== run) return; W.hero.cheer(3); fx.win(); W.burst(W.pos(c, l + 1)?.clone().setY(2.4), 70);
  const s = mist <= 1 ? 3 : mist <= 4 ? 2 : 1, g = s * 5 + Math.min(10, best); st.stars[L.id] = Math.max(st.stars[L.id] || 0, s); st.gems += g; st.time[c] = (st.time[c] || 0) + Math.round((Date.now() - t0) / 1000); save(); upHud(); keyFn = null;
  const N = CH[c].lessons.length, last = l + 1 >= N; P.p.classList.add('res'); put(P.p, `<div class="result"><h2>عبرت نور النهر!</h2>${stars(s, 'huge')}<p>${mist === 0 ? 'بلا أي خطأ. إتقان كامل!' : mist <= 1 ? 'خطأ واحد فقط. إتقان جميل!' : `صححت ${mist} أخطاء وأكملت. ستجدها في «المراجعة».`}</p><span class="chip g">${ic('gem')}<i>+${g}</i></span><div class="rowb"><button class="btn" data-a="a">أعد المرحلة</button><button class="btn go" data-a="n">${last ? (openB(c) ? 'إلى الحارس' : 'إلى الجزيرة') : 'المرحلة التالية'}</button></div></div>`);
  P.p.onclick = e => { const a = e.target.closest('button')?.dataset.a; if (a) fx.tap(); if (a === 'a') stage(c, l); if (a === 'n') island(c, last ? undefined : l + 2); }; q$('.go', P.p).focus({ preventScroll: true });
}

/* ---------- مواجهة الحارس ---------- */
async function fight(c) {
  const me = ++run, t0 = Date.now(), N = CH[c].lessons.length; clear('boss'); theme(c); W.show('boss', c); W.place(c, N + 1); W.boss.set(false); const B = CH[c].boss, hb = el(`<header class="hud bossbar"><b class="ttl">${CH[c].guard}</b><div class="hp" role="img" aria-label="غضب الحارس">${'<i></i>'.repeat(B.length)}</div></header>`, ui), hp = qa('.hp i', hb), P = panel(CH[c].guard, B.length); P.help.hidden = true; let ok = 0; const wrongL = [];
  P.quit.onclick = () => { run++; island(c, N + 1); };
  for (let i = 0; i < B.length; i++) {
    const [l, , f] = B[i], seed = seedN(); P.dots[i].className = 'on'; const pr = round(P, f(new R(seed)), { once: true, onbad: () => { W.boss.attack(); setTimeout(() => W.hero.mode('sad'), 350); } }); const r = await pr; if (me !== run) return;
    if (r.miss) { P.dots[i].className = 'no'; missL(c, l, 1); wrongL.push(l); addBox({ k: 'b', c, l, i, seed }); W.hero.mode('idle'); } else { P.dots[i].className = 'ok'; P.p.classList.add('dim'); await W.throwStar(); fx.hit(); hp[ok++].className = 'off'; await wait(still ? 0 : 350); P.p.classList.remove('dim'); } if (me !== run) return; save();
  }
  const pct = ok / B.length, win = pct >= PASS, was = passed(c), o = st.boss[c] || {}; st.boss[c] = { best: Math.max(o.best || 0, pct), stars: Math.max(o.stars || 0, win ? (ok === B.length ? 3 : 2) : 0), tries: (o.tries || 0) + 1 }; st.time[c] = (st.time[c] || 0) + Math.round((Date.now() - t0) / 1000); const g = win ? 40 + (ok === B.length ? 20 : 0) : ok * 2; st.gems += g; save(); syncAll(); keyFn = null;
  if (win) { W.boss.set(true); W.hero.cheer(4); fx.win(); W.burst(W.pos(c, N + 1)?.clone().setY(3), 120); }
  const all6 = CH.every((_, i) => passed(i)), wl = [...new Set(wrongL)]; P.p.classList.add('res'); put(P.p, `<div class="result"><h2>${win ? 'أضاءت المنارة!' : 'الحارس ما زال غاضبًا'}</h2>${win ? stars(st.boss[c].stars, 'huge') : ''}<p>${ok} من ${B.length} إجابات صحيحة. ${win ? (was || c === 5 ? `صار ${CH[c].guard} صديقًا لك.` : `انفتحت ${CH[c + 1].isle}.`) : 'تحتاج 7 لتضيء المنارة.'}</p><span class="chip g">${ic('gem')}<i>+${g}</i></span>${wl.length ? `<p class="k">دروس تستحق مراجعة:</p><div class="wl">${wl.map(l => `<button class="btn" data-l="${l}">${CH[c].lessons[l].t}</button>`).join('')}</div>` : ''}<div class="rowb"><button class="btn" data-a="${win ? 'i' : 'i'}">الجزيرة</button><button class="btn go" data-a="${win ? (all6 ? 'c' : 'm') : 'a'}">${win ? (all6 ? 'شهادتي' : 'خريطة الجزر') : 'حاول مرة أخرى'}</button></div></div>`);
  P.p.onclick = e => { const b = e.target.closest('button'); if (!b) return; fx.tap(); if (b.dataset.l) return learn(c, +b.dataset.l); ({ a: () => fight(c), i: () => island(c, N + 1), c: () => { map(); report(); }, m: () => { if (c < 5) cur = c + 1; map(); } })[b.dataset.a]?.(); }; q$('.go', P.p).focus({ preventScroll: true });
}

/* ---------- اختبار القفز والمراجعة الذكية ---------- */
async function quizRun(c, list, titleT, finish) {
  const me = ++run; clear('play'); theme(c); W.show('play', c); W.place(c, 0); hud(titleT); const P = panel(titleT, list.length); P.help.hidden = true; P.quit.onclick = () => { run++; map(); }; const out = [];
  for (let i = 0; i < list.length; i++) { P.dots[i].className = 'on'; const r = await round(P, list[i].q, { once: list[i].once, onbad: () => W.hero.mode('sad') }); if (me !== run) return; out.push(!r.miss); W.hero.mode('idle'); P.dots[i].className = r.miss ? 'no' : 'ok'; if (!r.miss) { W.hero.cheer(.9); W.burst(W.hero.root.position.clone?.().setY(2.5), 16); } }
  keyFn = null; P.p.classList.add('res'); const [h, t] = finish(out); save(); put(P.p, `<div class="result"><h2>${h}</h2><p>${t}</p><div class="rowb"><button class="btn go">متابعة</button></div></div>`); const b = q$('.go', P.p); b.onclick = () => { fx.tap(); titleT === 'المراجعة' ? map() : island(c); }; b.focus({ preventScroll: true });
}
const pretest = c => { const ls = CH[c].lessons.map((_, l) => l), pick = ls.map(l => CH[c].boss.find(b => b[0] === l)); quizRun(c, pick.map(b => ({ q: b[2](new R(seedN())), once: true })), 'اختبار القفز', o => { o.forEach((ok, l) => { st.pre[sid(c, l)] = ok ? 1 : 0; if (!ok) missL(c, l, 1); }); const k = o.filter(Boolean).length; return ['انتهى الاختبار', k ? `${k} من ${o.length} دروس متقنة مبدئيًّا، ويمكنك تجاوز مراحلها أو لعبها لجمع النجوم.` : 'لنبدأ من المرحلة الأولى خطوة خطوة.']; }); };
function review() {
  const d = due().slice(0, 8); if (!d.length) return open(`${X}<h2>المراجعة</h2><p>${st.box.length ? `عندك ${st.box.length} مسائل تعود إليك في يوم آخر.` : 'لا توجد مسائل للمراجعة. كل مسألة تخطئ فيها ستظهر هنا.'}</p><p>تخرج المسألة من المراجعة بعد أن تحلها صحيحة في يومين مختلفين.</p><button class="btn go" data-x>حسنًا</button>`);
  quizRun(d[0].c, d.map(b => ({ q: b.k === 'b' ? CH[b.c].boss[b.i][2](new R(b.seed)) : CH[b.c].lessons[b.l].round(new R(b.seed), b.i) })), 'المراجعة', o => { o.forEach((ok, i) => { const b = d[i]; if (!ok) { b.box = 1; b.due = day(1); } else if (++b.box > 2) { st.box = st.box.filter(x => x !== b); if (st.miss[sid(b.c, b.l)]) st.miss[sid(b.c, b.l)]--; } else b.due = day(1); }); const k = o.filter(Boolean).length; st.gems += k * 3; return ['انتهت مراجعة اليوم', `${k} من ${o.length} صحيحة من أول محاولة، وكسبت ${k * 3} جواهر.`]; });
}

/* ---------- الملخص والخزانة والإعدادات ---------- */
function book() { const m = open(`${X}<h2>ملخص الدروس</h2>${CH.map((c, i) => `<details style="--ac:${c.color}" ${i === cur ? 'open' : ''}><summary>الفصل ${i + 1}: ${c.title}</summary>${c.lessons.map((l, k) => `<button data-c="${i}" data-l="${k}"><span>${l.t}</span>${done(i, k) ? stars(st.stars[l.id]) : ''}</button>`).join('')}</details>`).join('')}`, 'book'); m.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { fx.tap(); learn(+b.dataset.c, +b.dataset.l, book, 'كل الدروس'); } }); }
function wardrobe() {
  clear('wear'); theme(-1); W.show('title', 0); W.place(0, 0); W.hero.face(.1); const h = hud('الخزانة', 'map'); q$('[data-a=back]', h).onclick = () => { fx.tap(); map(); }; const s = el('<section class="panel wear"></section>', ui); const fit = () => { const side = innerWidth > 760 && innerWidth > innerHeight; s.classList.toggle('side', side); side ? W.setShift(-s.offsetWidth / 3, 0) : W.setShift(0, s.offsetHeight / 2 - 40); }; ro = new ResizeObserver(fit); ro.observe(s);
  const dr = () => put(s, [['الحجاب', HIJABS, 'h', st.hijab], ['الفستان', DRESSES, 'd', st.dress]].map(([t, l, k, c]) => `<h2>${t}</h2><div class="sw">${l.map(([n, col, pr], i) => { const own = st.own.includes(k + i); return `<button data-k="${k}" data-i="${i}" class="${i === c ? 'on' : ''}" aria-pressed="${i === c}"><i style="background:${col}"></i><span>${n}</span><small>${own ? (i === c ? 'ترتديه' : 'لديك') : `${ic('gem')}${pr}`}</small></button>`; }).join('')}</div>`).join('')); dr();
  s.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, i } = b.dataset, L = k === 'h' ? HIJABS : DRESSES; if (!st.own.includes(k + i)) { if (st.gems < L[i][2]) { fx.bad(); return toast(`تحتاج ${L[i][2] - st.gems} جوهرة أخرى. العب مراحل أكثر.`); } st.gems -= L[i][2]; st.own.push(k + i); fx.win(); } else fx.tap(); if (k === 'h') st.hijab = +i; else st.dress = +i; save(); paint(); upHud(); dr(); W.hero.cheer(1.4); };
}
function settings() {
  const sw = (id, t, on) => `<button class="set" id="${id}" role="switch" aria-checked="${!!on}"><span>${t}</span><i></i></button>`, m = open(`${X}<h2>الإعدادات</h2>${sw('s1', 'المؤثرات الصوتية', !st.mute)}${sw('s2', 'أرقام الكتاب (١٢٣)', st.ar)}${sw('s3', 'رسوم أخف للأجهزة الضعيفة', weak)}<div class="set"><span>حجم الخط</span><span class="rowb"><button class="btn" id="fm" aria-label="تصغير الخط">أ−</button><button class="btn" id="fp" aria-label="تكبير الخط">أ+</button></span></div><button class="btn" id="hw">كيف نلعب؟</button><button class="btn" id="rs">ابدأ من جديد</button><p class="k">للمعلم وولي الأمر: أضف <bdi>#teacher</bdi> إلى آخر الرابط.</p>`);
  q$('#s1', m).onclick = () => { st.mute = snd.mute = !st.mute; save(); settings(); fx.tap(); if (screen === 'map') map0(); }; q$('#s2', m).onclick = () => { st.ar = cfg.ar = !st.ar; save(); map0(); settings(); }; q$('#s3', m).onclick = () => { st.low = !weak; save(); location.reload(); };
  const f = d => () => { st.fs = Math.max(.9, Math.min(1.3, +(st.fs + d).toFixed(2))); save(); document.documentElement.style.setProperty('--fs', st.fs); fx.tap(); }; q$('#fm', m).onclick = f(-.1); q$('#fp', m).onclick = f(.1); q$('#hw', m).onclick = () => how();
  q$('#rs', m).onclick = e => { const b = e.currentTarget; if (b.dataset.y) { const k = { mute: st.mute, ar: st.ar, fs: st.fs, low: st.low }; st = Object.assign(blank(), k); save(); cur = 0; paint(); close(); title(); } else { b.dataset.y = 1; b.textContent = 'اضغط مرة أخرى لمسح كل التقدم'; b.classList.add('danger'); } };
}
const map0 = () => { if (screen === 'map') map(); };

/* ---------- التقرير والشهادة ووضع المعلم ---------- */
const code = (n, p, d) => { let h = 2166136261; for (const c of `${n.trim()}|${p}|${d}|جزر`) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; let o = ''; for (let i = 0; i < 6; i++) { o += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[h % 24]; h = Math.floor(h / 24); } return o; };
const weakest = () => Object.entries(st.miss).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => allLessons.find(l => l.id === id)).filter(Boolean);
function report() {
  const fin = CH.every((_, c) => passed(c)), avg = Math.round(CH.reduce((a, _, c) => a + (st.boss[c]?.best || 0), 0) / 6 * 100); if (fin && !st.when) { st.when = day(); save(); } const nm = st.name || 'اللاعب', w = weakest(), min = c => Math.max(st.time[c] ? 1 : 0, Math.round((st.time[c] || 0) / 60)), cd = fin ? code(nm, avg, st.when) : '';
  const m = open(`${X}<div class="paper ${fin ? 'cert' : ''}">${fin ? `<h2>شهادة إتمام</h2><p>أضاء منارات الجزر الست وأتمّ رياضيات الصف الرابع، الفصل الدراسي الأول</p><h3>${esc(nm)}</h3><p>متوسط تحديات الحرّاس ${avg}٪ · التاريخ <bdi>${st.when}</bdi><br>رمز التحقق <bdi class="code">${cd}</bdi></p>` : `<h2>تقدّم ${esc(nm)}</h2>`}<p class="rk">${ic('star', 'on')}رتبة نور: <b>${rank()}</b> <span>${totalStars()} من ${maxStars} نجمة</span></p><table class="tb rep"><thead><tr><th>الفصل</th><th>المراحل</th><th>الحارس</th><th>الدقائق</th></tr></thead><tbody>${CH.map((c, i) => `<tr><td>${c.title}</td><td>${c.lessons.filter((_, l) => done(i, l)).length} من ${c.lessons.length}</td><td>${st.boss[i] ? Math.round(st.boss[i].best * 100) + '٪' : 'لم يُواجه'}</td><td>${min(i)}</td></tr>`).join('')}</tbody></table>${w.length ? `<p><b>يحتاج إلى مراجعة:</b> ${w.map(l => l.t).join('، ')}</p>` : ''}</div><div class="rowb"><button class="btn go" id="cp">انسخ التقرير</button>${top === self ? '<button class="btn" id="pr">اطبع</button>' : ''}</div>`, 'report');
  q$('#cp', m).onclick = async e => { const b = e.currentTarget, t = num(`تقرير ${nm} في «نور وجزر الأعداد»\n${totalStars()} من ${maxStars} نجمة، رتبة نور: ${rank()}\n${CH.map((c, i) => `• ${c.title}: ${c.lessons.filter((_, l) => done(i, l)).length} من ${c.lessons.length} مراحل، الحارس ${st.boss[i] ? Math.round(st.boss[i].best * 100) + '٪' : '-'}`).join('\n')}${w.length ? `\nيحتاج إلى مراجعة: ${w.map(l => l.t).join('، ')}` : ''}`) + (fin ? `\nرمز التحقق: ${cd} (${avg}٪، ${st.when})` : ''); try { await navigator.clipboard.writeText(t); b.textContent = 'نُسخ'; } catch { const a = document.createElement('textarea'); a.value = t; a.readOnly = true; b.parentNode.before(a); a.select(); b.textContent = 'حدّد النص وانسخه'; } }; const p = q$('#pr', m); if (p) p.onclick = () => print();
}
function teacher() {
  const m = open(`${X}<h2>وضع المعلم وولي الأمر</h2><label for="tc">الرمز</label><input id="tc" inputmode="numeric" maxlength="6" autocomplete="off"><button class="btn go" id="tg">دخول</button><p class="k" role="status"></p>`, 'teach'); const go = () => { if (q$('#tc', m).value.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632) !== '0000') { q$('.k', m).textContent = 'الرمز غير صحيح.'; return; } panelT(); }; q$('#tg', m).onclick = go; q$('#tc', m).onkeydown = e => { if (e.key === 'Enter') go(); };
  function panelT() { const m = open(`${X}<h2>وضع المعلم وولي الأمر</h2><button class="set" id="un" role="switch" aria-checked="${st.teacher}"><span>فتح كل الجزر والمراحل</span><i></i></button><h3>التحقق من شهادة</h3><div class="vf"><label>الاسم<input id="v1"></label><label>المتوسط ٪<input id="v2" inputmode="numeric"></label><label>التاريخ<input id="v3" placeholder="2026-12-30" dir="ltr"></label><label>الرمز<input id="v4" dir="ltr"></label></div><button class="btn" id="vg">تحقّق</button><p class="k" id="vr" role="status"></p><h3>نماذج أسئلة الحرّاس مع الإجابات</h3>${CH.map((c, i) => `<details style="--ac:${c.color}"><summary>الفصل ${i + 1}: ${c.title}</summary><ol>${c.boss.map(([l, bl, f]) => { const q = f(new R(4242 + i)); return `<li><div>${q.q}${q.visual || ''}</div><b>${q.opts[q.a].t}</b> <small>${bl} · ${c.lessons[l].t}</small></li>`; }).join('')}</ol></details>`).join('')}`, 'teach'); const D = s => s.trim().replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632); q$('#un', m).onclick = () => { st.teacher = !st.teacher; save(); map0(); panelT(); }; q$('#vg', m).onclick = () => { const v = i => q$('#v' + i, m).value; q$('#vr', m).textContent = code(v(1), +D(v(2)), D(v(3))) === v(4).trim().toUpperCase() ? 'الشهادة صحيحة.' : 'الرمز لا يطابق البيانات.'; }; }
}

/* ---------- التشغيل ---------- */
cfg.ar = st.ar; snd.mute = st.mute; document.documentElement.style.setProperty('--fs', st.fs); paint(); syncAll();
addEventListener('resize', () => { W.resize(); if (screen === 'title') titleShift(); });
addEventListener('keydown', e => { if (modal) { if (e.key === 'Escape') close(true); if (e.key === 'Tab') { const f = qa('button:not(:disabled),input,summary,textarea', modal), a = f[0], z = f[f.length - 1]; if (e.shiftKey && (document.activeElement === a || !modal.contains(document.activeElement))) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } } return; } if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey) return; keyFn && keyFn(e); });
// تثبيت بطاقات الجزر والمراحل فوق مواضعها في العالم
W.onframe = () => { for (const [b, p] of tags) { if (!p) continue; const s = W.project(p); b.style.transform = `translate(-50%,-50%) translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; b.style.visibility = s.on ? 'visible' : 'hidden'; } };
W.start(); title(); document.body.classList.add('ready');
const hash = () => { if (location.hash === '#teacher') teacher(); }; addEventListener('hashchange', hash); hash();
window.__game = { pretest, review, code, W, CH, get st() { return st; }, stage, fight, island, map, play, R };
