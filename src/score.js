// The score: a small synthesised drone, a shimmer, and air that follows your speed.
export function createScore() {
  let ctx, out, air, tone, on = false
  function build() {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0; const comp = ctx.createDynamicsCompressor(); out.connect(comp).connect(ctx.destination)
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 420; tone.Q.value = 0.8; tone.connect(out)
    const len = ctx.sampleRate * 4, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) }
    const hall = ctx.createConvolver(); hall.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.55; hall.connect(wet).connect(out)
    for (const [f, g] of [[55, 0.2], [55.3, 0.18], [82.4, 0.11], [110.2, 0.09], [164.8, 0.045], [220.6, 0.03]]) { const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), m = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; a.gain.value = g; l.frequency.value = 0.04 + Math.random() * 0.09; m.gain.value = g * 0.5; l.connect(m).connect(a.gain); o.connect(a).connect(tone); o.start(); l.start() }
    tone.connect(hall)
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1
    const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.6; air = ctx.createGain(); air.gain.value = 0; n.connect(bp).connect(air).connect(out); n.start()
    const chime = () => { if (on) { const f = [440, 659.3, 880, 987.8, 1318.5][Math.floor(Math.random() * 5)], o = ctx.createOscillator(), a = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(0.035, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + 3.4); o.connect(a).connect(hall); o.start(); o.stop(t + 3.5) } setTimeout(chime, 2200 + Math.random() * 3800) }; chime()
  }
  return {
    get on() { return on },
    toggle(v = !on) { on = v; if (on && !ctx) build(); if (!ctx) return; ctx.resume(); out.gain.setTargetAtTime(on ? 0.42 : 0, ctx.currentTime, on ? 1.4 : 0.25) },
    motion(speed, under) { if (!on || !ctx) return; air.gain.setTargetAtTime(Math.min(speed * 0.05, 0.16), ctx.currentTime, 0.25); tone.frequency.setTargetAtTime(under ? 170 : 420 + speed * 260, ctx.currentTime, 0.5) },
  }
}
