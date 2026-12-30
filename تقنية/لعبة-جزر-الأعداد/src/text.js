// كل نص يمر من هنا: يحوّل الأرقام إلى صورة الكتاب (١٢٣) أو (123) بحسب الإعداد، ولا يمس وسوم HTML
export const cfg = { ar: true };
const conv = s => s.replace(/(\d),(?=\d{3})/g, '$1٬').replace(/\d/g, d => String.fromCharCode(1632 + +d));
// النقطة بعد رقم عربي تُقرأ صفرًا (١٠.)، فنحذفها آخر الجملة ونجعلها فاصلة في وسطها
const dot = h => h.replace(/(\d(?:\s*<\/[a-z]+>)*)\.(?=(\s*[^\s<])?)(?=\s|<|$)/g, (m, d, more) => d + (more ? '،' : ''));
export const num = h => { h = String(h); return cfg.ar ? dot(h).split(/(<[a-zA-Z\/][^>]*>)/).map((s, i) => i % 2 ? s.replace(/aria-label="[^"]*"/g, conv) : conv(s)).join('') : h; };
export const put = (el, h) => { el.innerHTML = num(h).replace(/□/g, '<i class="bx">؟</i>'); return el; };
export const txt = h => String(h).replace(/<[^>]*>/g, '');
