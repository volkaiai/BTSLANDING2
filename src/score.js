// The score: a small synthesised drone, a shimmer, and air that follows your speed.
export function createScore() {
  let ctx, out, air, tone, hall, on = false, here = ''; const voices = []
  function build() {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; const comp = ctx.createDynamicsCompressor(); out.connect(comp).connect(ctx.destination)
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 420; tone.Q.value = 0.8; tone.connect(out)
    const len = ctx.sampleRate * 4, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) }
    hall = ctx.createConvolver(); hall.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; hall.connect(wet).connect(out)
    for (const [f, g] of [[55, 0.2], [55.3, 0.18], [82.4, 0.11], [110.2, 0.09], [164.8, 0.045], [220.6, 0.03]]) { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), m = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; a.gain.value = g; l.frequency.value = 0.04 + Math.random() * 0.09; m.gain.value = g * 0.5; l.connect(m).connect(a.gain); o.connect(a).connect(tone); o.start(); l.start(); voices.push(o) }
    tone.connect(hall)
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6; air = ctx.createGain(); air.gain.value = 0; n.connect(bp).connect(air).connect(out); n.start()
    const chime = () => { if (on) { const f = [440, 659.3, 880, 987.8, 1318.5][Math.floor(Math.random() * 5)], o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.035, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); o.connect(a).connect(hall); o.start(); o.stop(t + 3.5) } setTimeout(chime, 2200 + Math.random() * 3800) }; chime()
  }
  const thud = (f0, f1, len, g, type = 'sine') => { const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.5); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a); a.connect(out); a.connect(hall); o.start(); o.stop(t + len) }
  const hiss = (f, len, g, sweep = 1) => { const t = ctx.currentTime, n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); n.buffer = b; const q = ctx.createBiquadFilter(), a = ctx.createGain(); q.type = 'bandpass'; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(f * sweep, t + len); a.gain.value = g; n.connect(q).connect(a); a.connect(out); a.connect(hall); n.start() }
  const HIT = {
    strike() { thud(120, 34, 2.2, 0.9); for (const [f, g] of [[523, 0.12], [1318, 0.09], [2217, 0.06], [3520, 0.04]]) thud(f, f * 0.995, 4.5, g); hiss(5000, 0.7, 0.35, 0.4) },
    lock() { for (let i = 0; i < 6; i++) setTimeout(() => { thud(190, 80, 0.16, 0.3, 'triangle'); hiss(2600, 0.08, 0.25) }, i * 130) },
    door() { thud(62, 28, 4, 0.9); thud(93, 41, 3, 0.4, 'triangle'); hiss(160, 3.2, 0.5, 2.2) },
    splash() { hiss(900, 1.6, 0.5, 0.18); thud(80, 30, 1.6, 0.6) },
  }
  const A = 55, CHORD = { top: [1, 1.005, 1.5, 2, 3, 4], coins: [1, 1.005, 1.5, 2, 2.5, 3.75], treasury: [0.8, 0.804, 1.2, 1.6, 2, 3], heatmap: [0.89, 0.894, 1.335, 1.78, 2.67, 4], movers: [0.75, 0.754, 1.125, 1.5, 1.8, 3.2], sentiment: [0.667, 0.67, 1, 1.5, 2.25, 3.75], board: [0.89, 0.894, 1.335, 1.78, 2.25, 3.56], etf: [0.8, 0.804, 1.2, 1.6, 2.4, 3], join: [1, 1.005, 1.5, 2, 2.52, 4] }
  return {
    hit(k) { if (on && ctx) HIT[k]?.() },
    scene(id) { if (!ctx || id === here || !CHORD[id]) return; here = id; voices.forEach((o, i) => o.frequency.setTargetAtTime(A * CHORD[id][i], ctx.currentTime, 1.3)) },
    get on() { return on },
    toggle(v = !on) { on = v; if (on && !ctx) build(); if (!ctx) return; ctx.resume(); out.gain.setTargetAtTime(on ? 0.42 : 0, ctx.currentTime, on ? 1.4 : 0.25) },
    motion(speed, under) { if (!on || !ctx) return; air.gain.setTargetAtTime(Math.min(speed * 0.05, 0.16), ctx.currentTime, 0.25); tone.frequency.setTargetAtTime(under ? 170 : 420 + speed * 260, ctx.currentTime, 0.5) },
  }
}
