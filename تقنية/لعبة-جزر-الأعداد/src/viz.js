// رسوم توضيحية صغيرة (SVG وHTML) تستعملها المسائل وبطاقات التعلّم
export const PAL = ['#ff6b6b', '#2aa7d8', '#ffb52e', '#4fb866', '#9b6be0'];
export const table = (head, rows) => `<table class="tb"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
export const io = (ins, outs) => `<table class="tb io"><tr><th>المدخلة</th>${ins.map(x => `<td>${x}</td>`).join('')}</tr><tr><th>المخرجة</th>${outs.map(x => `<td>${x}</td>`).join('')}</tr></table>`;
export function bars(cats, vals, step, maxV) {
  const top = maxV || Math.ceil(Math.max(...vals) / step) * step, n = top / step, W = 300, H = 150, x0 = 34, bw = (W - x0 - 8) / cats.length; let s = '';
  for (let i = 0; i <= n; i++) { const y = H - i / n * (H - 14); s += `<path d="M${x0} ${y}H${W}" stroke="#2b1d4e" stroke-opacity="${i ? .16 : .9}"/><text x="${x0 - 7}" y="${y + 4}" text-anchor="end" font-size="13">${i * step}</text>`; }
  cats.forEach((c, i) => { const h = vals[i] / top * (H - 14), x = x0 + i * bw + bw * .2; s += `<rect x="${x}" y="${H - h}" width="${bw * .6}" height="${h}" rx="5" fill="${PAL[i]}"/><text x="${x + bw * .3}" y="${H + 18}" text-anchor="middle" font-size="14">${c}</text>`; });
  return `<svg class="ch" direction="ltr" viewBox="0 0 ${W} ${H + 26}" role="img" aria-label="تمثيل بالأعمدة: ${cats.map((c, i) => c + ' ' + vals[i]).join('، ')}">${s}</svg>`;
}
export function line(cats, vals, step) {
  const top = Math.ceil(Math.max(...vals) / step) * step, n = top / step, W = 300, H = 140, x0 = 34, g = (W - x0 - 40) / (cats.length - 1); let s = '';
  for (let i = 0; i <= n; i++) { const y = H - i / n * (H - 14); s += `<path d="M${x0} ${y}H${W}" stroke="#2b1d4e" stroke-opacity="${i ? .16 : .9}"/><text x="${x0 - 7}" y="${y + 4}" text-anchor="end" font-size="13">${i * step}</text>`; }
  const P = vals.map((v, i) => [x0 + 20 + i * g, H - v / top * (H - 14)]); s += `<path d="M${P.map(p => p.join(' ')).join('L')}" fill="none" stroke="${PAL[1]}" stroke-width="4" stroke-linejoin="round"/>`;
  P.forEach((p, i) => { s += `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="#fff" stroke="${PAL[1]}" stroke-width="4"/><text x="${p[0]}" y="${H + 18}" text-anchor="middle" font-size="13">${cats[i]}</text>`; });
  return `<svg class="ch" direction="ltr" viewBox="0 0 ${W} ${H + 26}" role="img" aria-label="تمثيل بالخطوط: ${cats.map((c, i) => c + ' ' + vals[i]).join('، ')}">${s}</svg>`;
}
export function pie(cats, parts) { // parts مجموعها 1
  let a = -Math.PI / 2, s = ''; parts.forEach((p, i) => { const b = a + p * Math.PI * 2, m = (a + b) / 2, f = q => `${70 + 64 * Math.cos(q)} ${70 + 64 * Math.sin(q)}`; s += `<path d="M70 70L${f(a)}A64 64 0 ${p > .5 ? 1 : 0} 1 ${f(b)}Z" fill="${PAL[i]}" stroke="#fff" stroke-width="3"/><text x="${70 + 40 * Math.cos(m)}" y="${75 + 40 * Math.sin(m)}" text-anchor="middle" font-size="13" font-weight="800" fill="#2b1d4e">${cats[i]}</text>`; a = b; });
  return `<svg class="ch pie" viewBox="0 0 140 140" role="img" aria-label="تمثيل بالقطاعات الدائرية">${s}</svg>`;
}
export function bag(red, blue) {
  let s = ''; const all = [...Array(red).fill('#f0474f'), ...Array(blue).fill('#2f8fe0')]; const o = all.map((c, i) => [c, (i * 7) % all.length]).sort((a, b) => a[1] - b[1]);
  o.forEach(([c], i) => { const row = Math.floor(i / 4), n = Math.min(4, all.length - row * 4), x = 70 + ((i % 4) - (n - 1) / 2) * 25, y = 116 - row * 23; s += `<circle cx="${x}" cy="${y}" r="11.5" fill="${c}"/><circle cx="${x - 4}" cy="${y - 4}" r="3" fill="#fff" fill-opacity=".7"/>`; });
  return `<svg class="ch bagv" viewBox="0 0 140 140" role="img" aria-label="كيس فيه ${red} حمراء و${blue} زرقاء"><path d="M34 34C6 70 6 134 40 134H100C134 134 134 70 106 34Z" fill="#f3d9a8" stroke="#b9803f" stroke-width="4"/><path d="M30 28Q70 44 110 28L104 14Q70 26 36 14Z" fill="#d99f56" stroke="#b9803f" stroke-width="4" stroke-linejoin="round"/>${s}</svg>`;
}
export const rows = (r, c) => `<div class="rows" style="--c:${c}" role="img" aria-label="${r} صفوف في كل صف ${c}">${'<i></i>'.repeat(r * c)}</div>`;
export const area = (a, b, cur = -1) => { const A = [Math.floor(a / 10) * 10, a % 10], B = [Math.floor(b / 10) * 10, b % 10]; return `<div class="area" role="img" aria-label="نموذج المساحة">${`<span></span>${A.map(x => `<b>${x}</b>`).join('')}`}${B.map(y => `<b>${y}</b>${A.map(x => `<em>${x} × ${y}</em>`).join('')}`).join('')}</div>`; };
