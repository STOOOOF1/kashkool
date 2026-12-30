// مؤثرات قصيرة مولّدة برمجيًا (بلا موسيقى ولا ملفات صوت)
let ac; export const snd = { mute: false };
const tone = (f, t = 0, d = .14, type = 'triangle', v = .16, to) => { if (snd.mute) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.0008, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .02); } catch { } };
export const fx = {
  tap: () => tone(520, 0, .05, 'sine', .07), good: (c = 0) => { const b = 520 * 2 ** (Math.min(c, 8) / 12); tone(b, 0, .1); tone(b * 1.5, .07, .16); },
  bad: () => tone(230, 0, .24, 'sawtooth', .07, 130), hop: () => tone(330, 0, .18, 'sine', .13, 760), rise: () => tone(160, 0, .3, 'sine', .12, 380),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .1, .26)), hit: () => { tone(900, 0, .3, 'square', .05, 120); tone(120, .04, .3, 'sine', .22, 50); }, whoosh: () => tone(200, 0, .45, 'sine', .08, 620),
};
