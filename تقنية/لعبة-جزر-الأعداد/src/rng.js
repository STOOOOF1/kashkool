// مولّد عشوائي ببذرة: البذرة نفسها تعيد المسألة نفسها (تعتمد عليه المراجعة الذكية)
export class R {
  constructor(seed) { let a = seed >>> 0; this.f = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  int(a, b) { return a + Math.floor(this.f() * (b - a + 1)); }
  pick(l) { return l[Math.floor(this.f() * l.length)]; }
  shuffle(l) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(this.f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
}
