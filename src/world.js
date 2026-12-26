import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { makeCoin, smallCoin, studio, METAL } from './mint.js'
import { nave, arcade, columns, shafts, vaultDoor, boxWall, cliffs, heavens, sun, strikeFx } from './sets.js'
import { smoke, marble, molten, beamMaterial, dust, lens, grade } from './shaders.js'

const { clamp, lerp, damp, smoothstep, degToRad } = THREE.MathUtils
const SANS = '"Mona Sans Variable", sans-serif'
const pct = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(Math.abs(v) < 1 ? 2 : 1)}%`
const V = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), col = new THREE.Color()

export const CAST = ['ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA']
const TINT = { ETH: '#5b78d8', BNB: '#c98a14', SOL: '#8a3fd0', XRP: '#5a7384', DOGE: '#b0642a', ADA: '#1f5de0' }
const Z = { btc: 0, cast: -84, step: 42, vault: -390, heat: -530, lake: -710, dial: -890, board: -1030, etf: -1150, end: -1310 }

// Each coin gets its own shot: [camera, look] on arrival, then [camera, look] up close, relative to the coin
const HALL = 0.8, DOOR = -335, MOVES = [
  [[-5, 1.4, 27], [8.5, 11, 0], [1, 2.2, 17], [8.8, 9.6, 0]],
  [[9, 12, 25], [-8, 8, 0], [3.5, 11, 15.5], [-8.8, 8.4, 0]],
  [[-8, 21, 24], [8, 8, 0], [1, 14, 16], [8.8, 8.2, 0]],
  [[6, 3, 28], [-8, 9, 0], [-3, 5, 17], [-8.8, 8.8, 0]],
  [[2, 15, 26], [8, 8, 0], [5, 7, 17], [8.8, 8.4, 0]],
  [[7, 6, 26], [-8, 9, 0], [0, 9, 18], [-8.8, 8.5, 0]],
]
/* THE FILM. at 0..1 spans the pinned part of a section; p camera, l look-at, ox pushes the subject
   away from the copy, ap aperture (depth of field), bg colour of the light in the smoke. */
const SHOTS = [
  { s: 'top', at: 0, p: [-7, 9, 32], l: [0, 12, 0], fov: 40, ox: 0.17, ap: 0.5, bg: '#7a3d0a' },
  { s: 'top', at: 0.45, p: [-3.5, 8.6, 11], l: [1.5, 13.4, 0.6], fov: 40, ox: 0.12, ap: 1.3, bg: '#8a4a0c' },
  { s: 'top', at: 0.74, p: [11.5, 13.5, 8.5], l: [2, 12.4, 0], fov: 44, ox: 0.1, ap: 1.2, bg: '#8a4a0c' },
  { s: 'top', at: 1, p: [17, 9, -14], l: [8, 9, -84], fov: 46, ox: 0, ap: 0.6, bg: '#3b3f7a' },
  ...CAST.flatMap((c, i) => { const s = i % 2 ? -1 : 1, z = Z.cast - i * Z.step, [p1, l1, p2, l2] = MOVES[i], w = (q) => [q[0], q[1], z + q[2]]
    return [{ s: 'coins', at: ((i + 0.3) / 6) * HALL, p: w(p1), l: w(l1), fov: 44, ox: s * 0.13, ap: 0.7, bg: TINT[c] }, { s: 'coins', at: ((i + 0.74) / 6) * HALL, p: w(p2), l: w(l2), fov: 42, ox: s * 0.13, ap: 0.9, bg: TINT[c] }] }),
  { s: 'coins', at: 0.84, p: [0, 5, -288], l: [0, 15, -335], fov: 46, ox: 0, ap: 0.3, bg: '#7a430c' },
  { s: 'coins', at: 0.93, p: [0, 8, -296], l: [0, 15.6, -335], fov: 46, ox: 0, ap: 0.3, bg: '#8a4a0c' },
  { s: 'coins', at: 1, p: [0, 13, -316], l: [0, 13, -365], fov: 50, ox: 0, ap: 0.4, bg: '#a85c10' },
  { s: 'treasury', at: -0.35, p: [-3, 10, -340], l: [-6, 6, Z.vault], fov: 48, ox: 0.04, ap: 0.7, bg: '#7a430c' },
  { s: 'treasury', at: 0, p: [-22, 3, -357], l: [-8, 12.2, Z.vault], tp: [-20, 4, -350], tl: [-15, 1, Z.vault], fov: 46, ox: 0.04, ap: 0.25, bg: '#8a4a0c' },
  { s: 'treasury', at: 0.5, p: [-2, 6, -350], l: [1, 12.2, Z.vault], tp: [0, 7, -346], tl: [2, 1, Z.vault], fov: 46, ox: 0.03, ap: 0.25, bg: '#8a4a0c' },
  { s: 'treasury', at: 1, p: [20, 17, -348], l: [1, 8, Z.vault], tp: [18, 12, -344], tl: [13, 0, Z.vault], fov: 46, ox: 0.05, ap: 0.4, bg: '#7a430c' },
  { s: 'heatmap', at: -0.45, p: [2, 30, -430], l: [0, 4, -520], fov: 46, ox: 0.05, ap: 0.5, bg: '#0c4a38' },
  { s: 'heatmap', at: 0, p: [-34, 19, -478], l: [0, 3, Z.heat + 4], fov: 46, ox: 0.2, ap: 0.5, bg: '#0d5a40' },
  { s: 'heatmap', at: 0.42, p: [-6, 34, -480], l: [0, 1, Z.heat], fov: 46, ox: 0.17, ap: 0.3, bg: '#0d5a40' },
  { s: 'heatmap', at: 1, p: [2, 70, -513], l: [0, 0, Z.heat], fov: 44, ox: 0.19, ap: 0.15, bg: '#0c4a38' },
  { s: 'movers', at: -0.45, p: [2, 34, -590], l: [0, 10, Z.lake], fov: 46, ox: 0.05, ap: 0.4, bg: '#8a3a08' },
  { s: 'movers', at: 0, p: [-13, 6, -655], l: [0, 14, Z.lake], fov: 46, ox: 0.195, ap: 0.6, bg: '#8a3a08' },
  { s: 'movers', at: 0.4, p: [5, 3, -660], l: [0, 13.5, Z.lake], fov: 46, ox: 0.195, ap: 0.6, bg: '#9a4208' },
  { s: 'movers', at: 0.6, p: [7, -11, -662], l: [0, -11, Z.lake], fov: 46, ox: 0.195, ap: 0.7, bg: '#6a1206' },
  { s: 'movers', at: 1, p: [-7, -14, -665], l: [0, -11.5, Z.lake], fov: 46, ox: 0.195, ap: 0.7, bg: '#6a1206' },
  { s: 'sentiment', at: -0.68, p: [-2, -38, -712], l: [0, -8, -800], fov: 52, ox: 0, ap: 0.5, bg: '#6a1206' },
  { s: 'sentiment', at: -0.3, p: [0, 9, -800], l: [0, 15, Z.dial], fov: 48, ox: 0, ap: 0.5, bg: '#1d2470' },
  { s: 'sentiment', at: 0, p: [-6, 9, -827], l: [0, 7.6, Z.dial], fov: 44, ox: 0, ap: 0.15, bg: '#1d2470' },
  { s: 'sentiment', at: 1, p: [5, 11, -831], l: [0, 7.8, Z.dial], fov: 44, ox: 0, ap: 0.15, bg: '#1d2470' },
  { s: 'board', at: -0.62, p: [4.8, 16, Z.dial], l: [0, 13, Z.board], fov: 58, ox: 0, ap: 0.4, bg: '#8a4a0c' },
  { s: 'board', at: 0, p: [-15, 7, -995], l: [-6, 13, Z.board], fov: 46, ox: 0, ap: 0.8, bg: '#6a3a10' },
  { s: 'board', at: 0.45, p: [0, 11, -979], l: [0, 10.2, Z.board], fov: 46, ox: 0, ap: 0.15, bg: '#6a3a10' },
  { s: 'derivatives', at: 1, p: [2, 12, -976], l: [0, 11, Z.board], fov: 46, ox: 0, ap: 0.8, bg: '#5a300c' },
  { s: 'etf', at: -0.6, p: [0, 50, -1014], l: [-6, 6, Z.etf], fov: 48, ox: 0, ap: 0.4, bg: '#123a70' },
  { s: 'etf', at: 0, p: [-32, 4, -1129], l: [-19, 7, Z.etf], tp: [-27, 6, -1118], tl: [-23, -2, Z.etf], fov: 46, ox: 0.05, ap: 0.9, bg: '#184a90' },
  { s: 'etf', at: 0.5, p: [0, 5, -1119], l: [0, 6.6, Z.etf], tp: [0, 6, -1116], tl: [0, -2, Z.etf], fov: 48, ox: 0, ap: 0.4, bg: '#184a90' },
  { s: 'etf', at: 1, p: [27, 8, -1126], l: [17, 6, Z.etf], tp: [27, 6, -1118], tl: [24, -2, Z.etf], fov: 46, ox: 0, ap: 0.6, bg: '#123a70' },
  { s: 'join', at: -0.5, p: [10, 28, -1175], l: [0, 16, Z.end], fov: 48, ox: 0, ap: 0.5, bg: '#8a4a0c' },
  { s: 'join', at: 0, p: [0, 4, -1262], l: [0, 15, Z.end], fov: 48, ox: 0, ap: 0.6, bg: '#7a430c' },
  { s: 'join', at: 1, p: [0, 10, -1269], l: [0, 10.4, Z.end], fov: 44, ox: 0, ap: 0.6, bg: '#7a3d08' },
]
function sampler(xs, ys) {
  const n = xs.length, d = [], m = []
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / Math.max(xs[i + 1] - xs[i], 1)
  for (let i = 0; i < n; i++) m[i] = i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0; while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}
function squarify(items, x, y, w, h, out = []) {
  if (!items.length) return out
  const k = (w * h) / items.reduce((a, i) => a + i.a, 0), short = Math.min(w, h); let row = [], best = Infinity, i = 0
  const worst = (r) => { const t = r.reduce((a, b) => a + b.a * k, 0) / short; return Math.max(...r.map((b) => Math.max((b.a * k) / t / t, (t * t) / (b.a * k)))) }
  while (i < items.length) { const q = worst([...row, items[i]]); if (q > best) break; best = q; row.push(items[i++]) }
  const t = row.reduce((a, b) => a + b.a * k, 0) / short; let o = 0
  for (const r of row) { const len = (r.a * k) / t; out.push(w >= h ? { ...r, x, y: y + o, w: t, h: len } : { ...r, x: x + o, y, w: len, h: t }); o += len }
  return w >= h ? squarify(items.slice(i), x + t, y, w - t, h, out) : squarify(items.slice(i), x, y + t, w, h - t, out)
}
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textBaseline = 'middle'; x.fontStretch = 'expanded'; return [c, x] }
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t }
const fit = (x, t, w, size, weight = 750) => { do { x.font = `${weight} ${size}px ${SANS}`; size *= 0.94 } while (x.measureText(t).width > w && size > 8) }
function label(lines, w = 512, h = 256) {
  const [c, x] = cv(w, h); x.textAlign = 'center'; for (const l of lines) { fit(x, l.t, w * 0.96, l.s, l.w); x.lineJoin = 'round'; x.lineWidth = l.s * 0.2; x.strokeStyle = 'rgba(8,4,1,.85)'; x.strokeText(l.t, w / 2, l.y); x.fillStyle = l.c || '#ffe9bd'; x.fillText(l.t, w / 2, l.y) }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, alphaTest: 0.3, fog: false, color: '#dcdcdc' }))
}
const free = (o) => { o.removeFromParent(); o.traverse((k) => { if (k.isSprite || k.userData.own) { k.material.map?.dispose(); k.material.metalnessMap?.dispose(); k.material.dispose(); if (!k.isSprite) k.geometry.dispose() } }) }

export function createWorld(canvas, { reduced }) {
  const small = Math.min(innerWidth, innerHeight) < 600
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(44, 1, 0.25, 420), fogC = new THREE.Color()
  scene.fog = new THREE.FogExp2(0, 0.0105); scene.environment = studio(renderer)
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), smoke); back.frustumCulled = false; back.renderOrder = 5; scene.add(back)
  const key = new THREE.DirectionalLight('#ffe3b5', 1.3), lampA = new THREE.PointLight('#ffcf8a', 420, 90, 2), lampB = new THREE.PointLight('#fff', 1000, 90, 2); scene.add(key, key.target, lampA, lampB)
  const floor = new Reflector(new THREE.PlaneGeometry(500, 500), { shader: marble, textureWidth: 512, textureHeight: 512, multisample: 0 }); floor.rotation.x = -Math.PI / 2; scene.add(floor)
  const beams = []
  const mirror = floor.onBeforeRender, veil = []; let odd = 0; floor.onBeforeRender = (...a) => { if (odd++ % 2) return; const hide = [motes, back, ...beams, ...veil, ...(camera.position.z > DOOR ? [sets.vault, sets.room] : [])].filter((o) => o.visible); hide.forEach((o) => (o.visible = false)); mirror.apply(floor, a); hide.forEach((o) => (o.visible = true)) } // half-rate reflections
  const motes = dust(small ? 500 : 1300); scene.add(motes)

  const sets = {}, set = (n, from, to) => { const o = new THREE.Group(); o.userData = { from, to }; scene.add(o); return (sets[n] = o) }
  const hot = {} // things that answer the pointer
  const coinGeo = smallCoin(20), metal = (k, more) => new THREE.MeshStandardMaterial({ color: METAL[k].color, metalness: 1, roughness: 0.26, envMapIntensity: 1.2, ...more })
  const beam = (g, c, x, z, r1, r2, h, p) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 48, 1, true), beamMaterial(c, p)); b.position.set(x, h / 2, z); g.add(b); beams.push(b); return b }

  /* 1 Genesis */
  const g1 = set('btc', 60, -45), btc = makeCoin('BTC', 'Bitcoin', METAL.BTC, { radius: 10, size: small ? 1024 : 2048 }); btc.position.set(0, 12, 0); g1.add(btc)

  const hall = set('hall', 60, DOOR - 3); nave(hall, -30, -303, 21)
  const fx = strikeFx(g1, 12), hotC = new THREE.Color('#ff5a12'); btc.userData.mats.forEach((m) => { m.emissive = hotC; m.emissiveMap = m.map; m.emissiveIntensity = 0 })
  const doorSet = set('door', -150, -372), door = vaultDoor(doorSet, DOOR)

  /* 2 The procession */
  const g2 = set('coins', 5, Z.vault + 30), NAMES = { ETH: 'Ethereum', BNB: 'BNB Chain', SOL: 'Solana', XRP: 'XRP Ledger', DOGE: 'Dogecoin', ADA: 'Cardano' }
  const cast = CAST.map((c, i) => { const s = i % 2 ? -1 : 1, z = Z.cast - i * Z.step, o = makeCoin(c, NAMES[c], METAL[c], { radius: 6.6 }); o.position.set(s * 9, 8.4, z); g2.add(o); o.userData.beam = beam(g2, TINT[c], s * 9, z - 1, 1.5, 9, 34, 0.8)
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.7, 96), metal('GOLD', { color: '#2a1a0c', roughness: 0.35 })), trim = new THREE.Mesh(new THREE.TorusGeometry(5.25, 0.07, 12, 128), metal('GOLD')); plinth.position.set(s * 9, 0.35, z); trim.position.set(s * 9, 0.7, z); trim.rotation.x = Math.PI / 2; g2.add(plinth, trim); return o })

  /* 3 The treasury: one coin is one billion dollars */
  const g3 = set('vault', -290, -450); g3.position.z = Z.vault
  const room = set('room', DOOR + 40, -432); boxWall(room, Z.vault - 34, 40, 8); columns(room, [-60, -36, 36, 60].flatMap((x) => [{ x, z: Z.vault + 12 }, { x, z: Z.vault - 24 }]), 30, 2.2); shafts(room, [-24, 4, 30].map((x, i) => ({ x, y: 20, z: Z.vault - 16 + i * 3, rz: 0.35, sx: 9, sy: 52 })))
  let pile = null, pileT = 0, pilePos = []
  function setTreasury(coins, total) {
    if (pile) { g3.remove(pile); pile.dispose() } g3.children.slice().forEach(free)
    const top = coins.slice(0, 7), rest = total - top.reduce((a, c) => a + c.mcap, 0), rows = [...top.map((c) => ({ k: c.sym, n: c.name, v: c.mcap })), { k: 'OTHER', n: 'All other coins', v: rest }]
    pilePos = []; let x = 0; const R = 2.12, PER = 48, sites = []
    for (const r of rows) {
      const n = Math.max(1, Math.round(r.v / 1e9)), st = Math.ceil(n / PER), cols = Math.max(1, Math.ceil(Math.sqrt(st * 1.15))), w = cols * R; let left = n
      for (let s = 0; s < st; s++) { const h = s === st - 1 ? left : Math.min(PER, Math.round(n / st)); const cx = x + (s % cols) * R + ((Math.floor(s / cols) % 2) * R) / 2 + 1, cz = -Math.floor(s / cols) * R * 0.9; for (let j = 0; j < h; j++) pilePos.push({ x: cx + (Math.random() - 0.5) * 0.09, y: 0.1 + j * 0.2, z: cz + (Math.random() - 0.5) * 0.09, r: Math.random() * 6, d: j * 0.018 + s * 0.045 + Math.random() * 0.05 + x * 0.018, k: r.k }); left -= h }
      sites.push({ r, x: x + w / 2, w, h: Math.min(PER, Math.ceil(n / st)) * 0.2 }); x += w + 2.4
    }
    const off = x / 2; pile = new THREE.InstancedMesh(coinGeo, metal('GOLD', { color: '#fff' }), pilePos.length); pile.frustumCulled = false
    pilePos.forEach((p, i) => { p.x -= off; pile.setColorAt(i, col.set((METAL[p.k] || METAL.OTHER).color)) }); g3.add(pile)
    for (const s of sites) { const l = label([{ t: s.r.n, s: 58, y: 80, w: 600 }, { t: `$${s.r.v >= 1e12 ? (s.r.v / 1e12).toFixed(2) + 'T' : Math.round(s.r.v / 1e9) + 'B'}`, s: 92, y: 172, w: 800, c: '#ffd27a' }]); const w = clamp(s.w * 0.8, 3.4, 6); l.scale.set(w, w / 2, 1); l.position.set(s.x - off, s.h + 0.5 + w / 4, 0); g3.add(l) }
    pileT = reduced ? 99 : 0; placePile()
  }
  function placePile() { pilePos.forEach((p, i) => { const t = clamp((pileT - p.d) / 0.55, 0, 1), y = p.y + (1 - t * t) * 34; Q.setFromEuler(E.set(-Math.PI / 2 + (1 - t) * (2 + p.r), (1 - t) * p.r, p.r)); pile.setMatrixAt(i, M.compose(V.set(p.x, y, p.z), Q, S.setScalar(t > 0 ? 1 : 0.001))) }); if (pile) pile.instanceMatrix.needsUpdate = true }

  /* 4 The heatmap: jewelled ingots */
  const g4 = set('heat', -425, -625); g4.position.z = Z.heat
  const court = set('court', -400, -625); columns(court, Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return { x: Math.sin(a) * 76, z: Z.heat + Math.cos(a) * 76 } }), 34, 2.6); shafts(court, [-30, 0, 34].map((x, i) => ({ x, y: 26, z: Z.heat - 30 + i * 8, rz: 0.3, sx: 12, sy: 66 })))
  let ingots = [], heatK = 'oi'; const gold = metal('GOLD', { roughness: 0.2 }), bronze = metal('GOLD', { color: '#7a4a16', roughness: 0.34 })
  const heatV = (d) => heatK === 'change' ? Math.abs(d.ch24) : Math.sqrt(heatK === 'oi' ? d.oi : d.vol)
  function setHeat(perps) {
    const tall = innerWidth / innerHeight < 0.9, cells = squarify(perps.slice(0, 40).map((d) => ({ d, a: Math.pow(d.vol, 0.42) })), ...(tall ? [-19, -28, 38, 56] : [-27, -21, 54, 42]))
    const same = ingots.length === cells.length && ingots.every((g, i) => g.d.sym === cells[i].d.sym && Math.abs(g.w - cells[i].w) < 0.4)
    if (!same) { g4.children.slice().forEach(free); ingots = [] }
    cells.forEach((c, i) => {
      const w = c.w - 0.45, h = c.h - 0.45; let g = ingots[i]
      if (!g) {
        const o = new THREE.Group(); o.position.set(c.x + c.w / 2, 0, c.y + c.h / 2); g4.add(o)
        const r = Math.min(w, h) * 0.08, a = w / 2 - 0.2, b = h / 2 - 0.2, sh = new THREE.Shape(); sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.quadraticCurveTo(a, -b, a, -b + r); sh.lineTo(a, b - r); sh.quadraticCurveTo(a, b, a - r, b); sh.lineTo(-a + r, b); sh.quadraticCurveTo(-a, b, -a, b - r); sh.lineTo(-a, -b + r); sh.quadraticCurveTo(-a, -b, -a + r, -b)
        const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.35, bevelEnabled: true, bevelSize: 0.2, bevelThickness: 0.2, bevelSegments: 4, curveSegments: 6 }).rotateX(-Math.PI / 2), gold), trunk = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 1, h - 0.3).translate(0, 0.5, 0), bronze)
        const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.75, h - 0.75).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 1, clearcoat: 0.35, clearcoatRoughness: 0.3, emissive: '#fff', emissiveIntensity: 0.95, envMapIntensity: 0.4 })); face.userData.own = true
        o.add(cap, trunk, face); g = { o, cap, trunk, face, now: 0.2, w: c.w }; ingots.push(g)
      }
      g.d = c.d; const t = pct(c.d.ch24); if (g.t !== t) {
        g.t = t; const W = 512, H = Math.round(clamp((W * h) / w, 180, 1100)), [a, x] = cv(W, H), [b, y] = cv(W, H), up = c.d.ch24 >= 0, k = clamp(Math.abs(c.d.ch24) / 5, 0, 1) ** 0.55
        const base = up ? ['#0b3b30', '#00a874'] : ['#431118', '#d0142f'], gr = x.createRadialGradient(W / 2, H * 0.4, 0, W / 2, H / 2, Math.max(W, H) * 0.7), c1 = new THREE.Color(base[0]).lerp(new THREE.Color(base[1]), k), c2 = c1.clone().multiplyScalar(0.42)
        gr.addColorStop(0, `#${c1.getHexString()}`); gr.addColorStop(1, `#${c2.getHexString()}`); x.fillStyle = gr; x.fillRect(0, 0, W, H); y.fillStyle = 'rgb(0,120,0)'; y.fillRect(0, 0, W, H)
        const put = (txt, size, yy, wt) => { for (const [q, f] of [[x, '#ffd585'], [y, 'rgb(0,130,170)']]) { q.textAlign = 'center'; fit(q, txt, W * 0.86, size, wt); q.fillStyle = f; q.fillText(txt, W / 2, yy) } }
        const fs = Math.min(W * 0.32, H * 0.38); put(c.d.sym, fs, H * 0.41, 800); put(t, fs * 0.62, H * 0.71, 650)
        const m = g.face.material; m.map?.dispose(); m.metalnessMap?.dispose(); m.map = m.emissiveMap = tex(a); m.metalnessMap = m.roughnessMap = tex(b, false); m.needsUpdate = true
      }
    })
    hot.heat = ingots.flatMap((g) => [g.cap, g.trunk, g.face].map((m) => ((m.userData.info = () => ({ kind: 'perp', ...g.d })), m))); goalHeat()
  }
  function goalHeat() { const max = Math.max(...ingots.map((g) => heatV(g.d)), 1e-9); ingots.forEach((g) => (g.goal = 0.5 + (heatV(g.d) / max) * 8.5)) }

  /* 5 The molten lake */
  const g5 = set('lake', -575, -790); g5.position.z = Z.lake
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(420, 300), molten); lake.rotation.x = -Math.PI / 2; g5.add(lake); const rocks = cliffs(g5)
  let movers = []; const SP = 420, spark = new Float32Array(SP * 3), sparkS = Array.from({ length: SP }, () => ({ i: 0, t: Math.random(), v: 0.25 + Math.random() * 0.6, a: Math.random() * 7, r: Math.random() }))
  const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spark, 3)), new THREE.PointsMaterial({ color: '#ffc05a', size: 0.22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); sparks.frustumCulled = false; g5.add(sparks)
  function setMovers(up, down) {
    up = up.slice(0, 6); down = down.slice(0, 6)
    movers.forEach((m) => { free(m.tag); g5.remove(m.coin, m.jet) }); const all = [...up.map((d) => ({ d, s: 1 })), ...down.map((d) => ({ d, s: -1 }))], max = Math.max(...all.map((a) => Math.abs(a.d.ch)), 0.01), tall = innerWidth / innerHeight < 0.9, gap = tall ? 5.2 : 6.9, R = tall ? 2.3 : 3
    movers = all.map(({ d, s }, j) => {
      const i = s > 0 ? j : j - up.length, n = s > 0 ? up.length : down.length, coin = makeCoin(d.sym, d.sym, s > 0 ? METAL[d.sym] || METAL.GOLD : METAL.RUBY, { radius: R, size: 512 }), x = (i - (n - 1) / 2) * gap
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.95, 1, 32, 1, true).translate(0, 0.5, 0), beamMaterial(s > 0 ? '#19e6a0' : '#ff2a14', s > 0 ? 1.5 : 1.1)); jet.position.set(x, 0, -i * 0.8)
      const tag = label([{ t: d.sym, s: 84, y: 76, w: 800 }, { t: pct(d.ch), s: 84, y: 178, w: 750, c: s > 0 ? '#5dffc4' : '#ff9d8a' }]); tag.scale.set(R * 2.1, R * 1.05, 1); g5.add(coin, jet, tag)
      coin.traverse((q) => (q.userData.info = () => ({ kind: 'mover', ...d })))
      return { d, s, coin, jet, tag, x, z: -i * 0.8, R, goal: s * (R + 2 + (Math.abs(d.ch) / max) * (21 - R)), now: s * 0.1, ph: Math.random() * 6 }
    })
    hot.lake = movers.flatMap((m) => m.coin.children)
  }

  /* 6 The astrolabe: Fear & Greed */
  const g6 = set('dial', -770, -965); g6.position.set(0, 15.5, Z.dial)
  const RUBY = new THREE.Color('#ff2b1c'), AMBER = new THREE.Color('#ffb02a'), JADE = new THREE.Color('#1fe08f'), moodC = new THREE.Color(), hue = (t, o) => (t < 0.5 ? o.copy(RUBY).lerp(AMBER, t * 2) : o.copy(AMBER).lerp(JADE, t * 2 - 1))
  const ring = (r, t, m = gold) => new THREE.Mesh(new THREE.TorusGeometry(r, t, 20, 200), m)
  g6.add(ring(12.6, 0.34), ring(10.6, 0.12))
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.24), new THREE.MeshBasicMaterial({ color: '#fff', fog: false }), 101), ang = (v) => degToRad(225 - 2.7 * v)
  for (let i = 0; i <= 100; i++) { const a = ang(i), l = i % 10 ? 0.8 : 1.35; ticks.setMatrixAt(i, M.compose(V.set(Math.cos(a) * 11.6, Math.sin(a) * 11.6, 0), Q.setFromEuler(E.set(0, 0, a - Math.PI / 2)), S.set(1, l, 1))); ticks.setColorAt(i, col.set(0)) } g6.add(ticks)
  for (let i = 0; i < 24; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), gold), a = (i / 24) * Math.PI * 2; s.position.set(Math.cos(a) * 12.6, Math.sin(a) * 12.6, 0.32); g6.add(s) }
  const hand = new THREE.Group(), blade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 6.4, 4).translate(0, 7.4, 0), gold), tip = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshBasicMaterial({ fog: false })); tip.position.y = 10.7; blade.scale.z = 0.4; hand.add(blade, tip); hand.position.z = 1; g6.add(hand)
  const gyros = [9.4, 8.1, 6.9].map((r, i) => { const o = new THREE.Group(); o.add(ring(r, 0.17 + i * 0.03)); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(coinGeo, gold), a = (k / 3) * Math.PI * 2 + i; c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); c.scale.setScalar(0.75); o.add(c) } g6.add(o); return o })
  const orb = new THREE.Mesh(new THREE.SphereGeometry(3.5, 64, 48), new THREE.ShaderMaterial({ uniforms: { uC: { value: moodC }, uTime: molten.uniforms.uTime }, vertexShader: `varying vec3 vN,vV,vP; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-m.xyz; gl_Position=projectionMatrix*m; }`, fragmentShader: `varying vec3 vN,vV,vP; uniform vec3 uC; uniform float uTime; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); float s=.5+.5*sin(vP.y*4.+sin(vP.x*3.+uTime)*2.+uTime*1.5); gl_FragColor=vec4(uC*(pow(f,2.2)*4.5+.05+s*f*.5),1.); }` })); g6.add(orb)
  let mood = 50, moodGoal = 50, figure = null, shownFig = -1
  function paintDial() { const v = Math.round(mood); hand.rotation.z = ang(mood) - Math.PI / 2; hue(mood / 100, moodC); tip.material.color.copy(moodC).multiplyScalar(3); if (v === shownFig) return; shownFig = v
    for (let i = 0; i <= 100; i++) { hue(i / 100, col).multiplyScalar(i <= v ? 2.6 : 0.09); ticks.setColorAt(i, col) } ticks.instanceColor.needsUpdate = true
    if (figure) free(figure); figure = label([{ t: String(v), s: 210, y: 134, w: 800, c: '#fff4dc' }]); figure.scale.set(5.6, 2.8, 1); figure.position.z = 10; g6.add(figure) }

  const night = set('night', -770, -1010); night.position.set(0, 0, Z.dial); const sky = heavens(night)

  /* 7 The board */
  const g7 = set('board', -884, -1062); g7.position.z = Z.board
  arcade(g7, -24, 9, 17, 17, 1.5); columns(g7, [-34, 34].map((x) => ({ x, z: 6 })), 40, 2.4); shafts(g7, [-28, 27].map((x, i) => ({ x, y: 20, z: -8, rz: i ? -0.3 : 0.3, sx: 9, sy: 50 })))
  const BR = 13, BW = 2048, BH = 104, COLX = [40, 650, 930, 1270, 1570, 1798], HEAD = ['Coin', 'Price', '24h', 'Funding', 'Volume', 'Open interest'], bend = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + (p.getX(i) ** 2) / 95); g.computeVertexNormals(); return g }
  const rowGeo = bend(new THREE.PlaneGeometry(42, 1.5, 40, 1)), slat = bend(new THREE.BoxGeometry(42.6, 1.62, 0.25, 40, 1, 1).translate(0, 0, -0.16)), lacquer = new THREE.MeshPhysicalMaterial({ color: '#0b0704', roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.5, metalness: 0, envMapIntensity: 0.35 })
  const slats = Array.from({ length: BR }, (_, i) => { const o = new THREE.Group(), [c, x] = cv(BW, BH), t = tex(c), f = new THREE.Mesh(rowGeo, new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: '#e2e2e2' })); o.add(new THREE.Mesh(slat, lacquer), f); o.position.y = 24.1 - i * 1.78; g7.add(o); return { o, x, t, turn: 1, key: '' } })
  for (const y of [25.45, 1.55]) { const b = new THREE.Mesh(bend(new THREE.BoxGeometry(44.4, 0.5, 0.8, 40)), gold); b.position.y = y; g7.add(b) }
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 27, 40), gold); b.position.set(s * 22.2, 13.5, 5.2); g7.add(b); for (const y of [0.4, 26.8]) { const k = new THREE.Mesh(new THREE.SphereGeometry(1.05, 32, 20), gold); k.position.set(s * 22.2, y, 5.2); g7.add(k) } }
  function setBoard(rows) { slats.forEach((s, i) => { const all = i ? rows[i - 1] : HEAD, r = tall ? all?.slice(0, 3) : all, k = JSON.stringify(r), X = tall ? [330, 1040, 1545] : COLX; if (!r || s.key === k) return; if (s.key && !reduced) s.turn = Math.max(s.turn, 0.35); s.key = k; const x = s.x; x.clearRect(0, 0, BW, BH)
    r.forEach((c, j) => { x.textAlign = j ? 'right' : 'left'; const t = String(c); fit(x, t, tall ? (j ? 520 : 400) : j === 3 ? 310 : 420, (i ? 60 : 40) * (tall ? 1.42 : 1), j ? 600 : 800); x.fillStyle = !i ? '#c79a55' : j === 2 || j === 3 ? (t[0] === '−' ? '#ff7a66' : '#4ff0b4') : j ? '#fff0d2' : '#ffcf73'; x.fillText(t, j ? X[j] + (j === 5 ? 210 : 130) : X[0], BH / 2 + 4) }); s.t.needsUpdate = true }) }

  /* 8 ETF vault: every bar is ten million dollars */
  const g8 = set('etf', -1000, -1235); g8.position.z = Z.etf
  const trap = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.4, 0.46], [-0.4, 0.46]].map((p) => new THREE.Vector2(...p))), bar = new THREE.ExtrudeGeometry(trap, { depth: 2, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).translate(0, 0.05, -1)
  const strong = set('strong', -1000, -1235); strong.position.z = Z.etf; arcade(strong, -30, 9, 24, 13, 1.8); shafts(strong, [-34, -4, 28].map((x, i) => ({ x, y: 20, z: -16 + i * 2, rz: 0.32, sx: 9, sy: 52 })))
  let bars = null, barPos = [], barT = 0
  function setEtf(days) {
    if (bars) { g8.remove(bars); bars.dispose() } g8.children.slice().forEach(free); barPos = []; hot.etf = []
    days.forEach((d, i) => { const n = Math.max(1, Math.round(Math.abs(d.t) / 1e7)), x = (i - (days.length - 1) / 2) * 4.3, up = d.t >= 0
      for (let j = 0; j < n; j++) { const ly = j >> 1, tw = ly % 2; const o = (j % 2 ? 0.56 : -0.56); barPos.push({ x: x + (tw ? 0 : o), z: tw ? o : 0, y: ly * 0.57, ry: tw ? Math.PI / 2 : 0, up, d: i * 0.07 + j * 0.025 }) }
      const l = label([{ t: `${up ? '+' : '−'}$${Math.abs(d.t / 1e6).toFixed(0)}M`, s: 96, y: 78, w: 800, c: up ? '#ffd98a' : '#ff9c88' }, { t: d.label, s: 62, y: 178, w: 550, c: '#d9c7a4' }]); l.scale.set(4, 2, 1); l.position.set(x, Math.ceil(n / 2) * 0.57 + 1.7, 0); g8.add(l) })
    bars = new THREE.InstancedMesh(bar, metal('GOLD', { color: '#fff', roughness: 0.24 }), barPos.length); bars.frustumCulled = false; barPos.forEach((p, i) => bars.setColorAt(i, col.set(p.up ? '#ffc04a' : '#b3231a'))); g8.add(bars); barT = reduced ? 99 : 0; placeBars()
  }
  function placeBars() { barPos.forEach((p, i) => { const t = clamp((barT - p.d) / 0.5, 0, 1); bars.setMatrixAt(i, M.compose(V.set(p.x, p.y + (1 - t * t) * 26, p.z), Q.setFromEuler(E.set(0, p.ry + (1 - t) * 1.2, 0)), S.setScalar(t > 0 ? 1 : 0.001))) }); if (bars) bars.instanceMatrix.needsUpdate = true }

  /* 9 The cyclone */
  const g9 = set('end', -1165, -1400), last = makeCoin('BTC', 'Bitcoin', METAL.BTC, { radius: 8, size: small ? 1024 : 2048 }); g9.position.z = Z.end; last.position.y = 16.5; g9.add(last)
  const SW = small ? 220 : 440, swirl = new THREE.InstancedMesh(coinGeo, gold, SW), sw = Array.from({ length: SW }, () => ({ a: Math.random() * 6.283, h: Math.random(), r: Math.random(), s: 0.4 + Math.random() * 0.75, w: Math.random() * 6 })); swirl.frustumCulled = false; g9.add(swirl); sun(g9, 16.5, -26)

  scene.traverse((o) => o.userData.fx && veil.push(o))

  /* The lens and the grade */
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }); rt.depthTexture = new THREE.DepthTexture(4, 4)
  const composer = new EffectComposer(renderer, rt), dof = new ShaderPass(lens), fin = new ShaderPass(grade), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.6, 1.15), base = dof.render.bind(dof)
  dof.render = (r, w, rd, ...a) => { dof.uniforms.tDepth.value = rd.depthTexture; base(r, w, rd, ...a) }
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(dof); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(fin)

  let doorY = [0, 1], T = null, W = 1, H = 1, tall = false, ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.2), lowered = false, quick = 0
  function layout() {
    W = innerWidth; H = innerHeight; tall = W / H < 0.9; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); composer.setPixelRatio(ratio); composer.setSize(W, H); bloom.setSize(W * ratio * 0.5, H * ratio * 0.5)
    dof.uniforms.uRes.value.set(W * ratio, H * ratio); dof.uniforms.uNF.value.set(camera.near, camera.far); motes.material.uniforms.uS.value = ratio * 1.3; camera.aspect = W / H
    const xs = SHOTS.map((k) => { const e = document.getElementById(k.s), top = e.getBoundingClientRect().top + scrollY, pin = Math.max(e.offsetHeight - H, 0); return k.at < 0 ? top + k.at * H : top + k.at * pin }), tr = (f) => sampler(xs, SHOTS.map(f)), cs = SHOTS.map((k) => new THREE.Color(k.bg))
    { const e = document.getElementById('coins'), top = e.getBoundingClientRect().top + scrollY, pin = e.offsetHeight - H; doorY = [top + pin * 0.835, top + pin * 0.985] }
    T = { p: [0, 1, 2].map((i) => tr((k) => ((tall && k.tp) || k.p)[i])), l: [0, 1, 2].map((i) => tr((k) => ((tall && k.tl) || k.l)[i])), fov: tr((k) => k.fov), ox: tr((k) => k.ox), ap: tr((k) => k.ap), c: ['r', 'g', 'b'].map((q) => sampler(xs, cs.map((c) => c[q]))) }
  }
  layout()

  const ptr = new THREE.Vector2(9, 9), sway = new THREE.Vector2(), ray = new THREE.Raycaster(), look = new THREE.Vector3(), tint = new THREE.Color()
  let y = scrollY, time = 0, intro = reduced ? 1 : 0, flash = 0, wasUnder = false, hoverCb = () => {}, prev = null, slow = 0, frames = 0, sT = 99, hitAt = 0, shake = 0, cue = () => {}, doorO = 0, latched = 0; const lightP = new THREE.Vector3(), INDIGO = new THREE.Color('#141c62')
  const face = (o, extra = 0) => Math.atan2(camera.position.x - o.position.x, camera.position.z - o.position.z) + extra
  function frame(dt) {
    dt = Math.min(dt, 0.05); const mdt = reduced ? 0 : dt; time += mdt; y = reduced ? scrollY : damp(y, scrollY, 4.5, dt)
    camera.position.set(T.p[0](y), T.p[1](y), T.p[2](y)); look.set(T.l[0](y), T.l[1](y), T.l[2](y)); let ap = T.ap(y), ox = T.ox(y)
    if (intro < 1) { intro = Math.min(1, Math.max(intro + dt / 4.2, 1 - (hitAt + 1700 - performance.now()) / 3200)); const e = 1 - Math.pow(1 - intro, 3); camera.position.lerpVectors(V.set(5.4, 9.2, 5.2), camera.position.clone(), e); look.lerpVectors(V.set(1.2, 13.2, 0.5), look.clone(), e); ap = lerp(1.8, ap, e); ox *= e }
    if (!reduced) { sway.x = damp(sway.x, ptr.x > 2 ? 0 : ptr.x, 2, dt); sway.y = damp(sway.y, ptr.y > 2 ? 0 : ptr.y, 2, dt); const k = clamp(camera.position.distanceTo(look) / 40, 0.12, 1); camera.position.x += (sway.x * 2.4 + Math.sin(time * 0.33) * 0.35) * k; if (Math.abs(camera.position.y) > 3) camera.position.y += (sway.y * 1.2 + Math.sin(time * 0.47) * 0.2) * k }
    if (sT < 9) { const was = sT; sT += dt; if (was < 0 && performance.now() > hitAt) sT = 0; if (was < 0 && (sT >= 0 || y > H * 0.6)) { cue('strike'); if (y > H * 0.6) sT = 99; else { flash = 1.5; shake = 1 } } }
    { const o = clamp((y - doorY[0]) / (doorY[1] - doorY[0]), 0, 1), step = o > 0.02 ? (o > 0.41 ? 2 : 1) : 0; if (step > latched) { cue(step === 1 ? 'lock' : 'door'); if (step === 2) shake = Math.max(shake, 0.45) } latched = step; doorO = o; if (sets.door.visible) door.set(o, camera.position.z) }
    if (shake > 0.002 && !reduced) { const k = shake * shake * 0.5; camera.position.x += Math.sin(time * 71) * k; camera.position.y += Math.sin(time * 83 + 1) * k; shake *= Math.exp(-dt * 3.2) }
    camera.lookAt(look); camera.fov = T.fov(y) * (tall ? 1.42 : 1); if (tall) camera.setViewOffset(W, H, 0, H * Math.min(Math.abs(ox) * 1.6, 0.17), W, H); else camera.setViewOffset(W, H, -W * ox, 0, W, H); camera.updateMatrixWorld()
    const cz = camera.position.z, under = camera.position.y < 0, molt = cz < -585 && cz > -790
    for (const g of Object.values(sets)) g.visible = cz < g.userData.from && cz > g.userData.to
    if (cz > DOOR && doorO < 0.38) sets.vault.visible = sets.room.visible = false // nothing to see until the door cracks open
    rocks.visible = !under
    if (sets.board.visible && cz < Z.board + 2) sets.board.visible = false
    if (under !== wasUnder) { flash = 0.55; cue('splash'); wasUnder = under } flash = Math.max(0, flash - dt * 1.6)

    tint.setRGB(T.c[0](y), T.c[1](y), T.c[2](y)); mood = reduced ? moodGoal : damp(mood, moodGoal, 3, dt); if (sets.dial.visible) { paintDial(); tint.lerp(col.copy(moodC).multiplyScalar(0.3).lerp(INDIGO, 0.62), smoothstep(-cz, 785, 815) * (1 - smoothstep(-cz, 890, 960))) }
    smoke.uniforms.uTint.value.copy(tint); smoke.uniforms.uDir.value.subVectors(look, camera.position).normalize(); smoke.uniforms.uTime.value = time; molten.uniforms.uTime.value = time; molten.uniforms.uTint.value.copy(tint); floor.material.uniforms.uTint.value.copy(tint)
    fogC.copy(tint).multiplyScalar(under ? 0.12 : 0.07); scene.fog.color.copy(fogC); scene.fog.density = under ? 0.0135 : 0.0092
    scene.environmentRotation.set(Math.sin(time * 0.17) * 0.25, time * 0.13 + y * 0.0004, 0); scene.environmentIntensity = under ? 0.5 : cz < -440 && cz > -580 ? 0.6 : cz < -920 && cz > -1020 ? 0.6 : 0.86
    key.position.copy(camera.position).add(V.set(-14, 22, 12)); key.target.position.copy(look); lampA.position.copy(look).add(V.set(Math.sin(time * 0.5) * 12, 9, 12)); lampB.color.copy(tint).multiplyScalar(2.2).lerp(col.set('#fff'), 0.12); lampB.position.copy(look).add(V.set(-9, 5, -11))
    floor.visible = !molt && !under; floor.position.x = camera.position.x; floor.position.z = cz; motes.material.uniforms.uC.value.copy(camera.position); motes.material.uniforms.uRise.value = molt ? 2.4 : 0.5

    if (sets.btc.visible) { const heat = sT < 0 ? 1 : Math.exp(-sT * 0.95); btc.userData.mats.forEach((m) => (m.emissiveIntensity = heat < 0.01 ? 0 : heat * 1.9)); hotC.setRGB(1, 0.07 + heat * 0.27, 0.005 + heat * heat * 0.06); fx.set(reduced ? -1 : sT); const top = T.p[2](y); btc.rotation.y = -0.18 + Math.sin(time * 0.4) * 0.16 + (1 - Math.pow(Math.min(intro * 1.1, 1), 0.5)) * -0.5 + smoothstep(-top, -7, 14) * 1.2; btc.position.y = 12 + Math.sin(time * 0.6) * 0.18 }
    if (sets.coins.visible) cast.forEach((o, i) => { const d = cz - o.position.z, n = 1 - smoothstep(Math.abs(d - 18), 5, 34); o.visible = d > -16 && d < 95; o.userData.beam.visible = d > 4 && d < 95; const q = 1 - n, sd = Math.sign(o.position.x), bob = 8.6 + Math.sin(time * 0.7 + o.position.z) * 0.22, wob = Math.sin(time * 0.55 + o.position.z) * 0.16; o.rotation.order = 'YXZ'
      const pitch = Math.atan2(o.position.y - camera.position.y, 20) * 0.55; let ry = wob, rx = pitch, rz = 0, yy = bob, xx = sd * 9
      if (i === 0) { yy += q * q * 26; ry += q * 5 } else if (i === 1) ry += q * Math.PI * 4; else if (i === 2) { rx += q * Math.PI * 3; yy += Math.sin(q * Math.PI) * 5 } else if (i === 3) { ry += q * 2.4; yy -= q * q * 13 } else if (i === 4) { xx += q * 20 * sd; rz = -q * 20 / 6.6 * sd; yy = lerp(yy, 7.3, q) } else { ry += q * Math.PI * 2; rz = q * 3 }
      o.position.x = xx; o.position.y = yy; o.rotation.set(rx, face(o, ry), rz) })
    if (sets.vault.visible && pileT < 6 && cz < -318) { pileT += dt; placePile() } else if (!reduced && cz > -240 && pileT > 0) { pileT = 0; placePile() }
    if (sets.heat.visible) ingots.forEach((g, i) => { g.now = reduced ? g.goal : damp(g.now, cz < -455 ? g.goal : 0.3, 3.2 - i * 0.045, dt); g.trunk.scale.y = g.now; g.cap.position.y = g.now + 0.18; g.face.position.y = g.now + 0.76 })
    if (sets.lake.visible) {
      movers.forEach((m, i) => { m.now = reduced ? m.goal : damp(m.now, cz < -628 ? m.goal : m.s * -m.R, 2.4 - (i % 7) * 0.17, dt); const yy = m.now + Math.sin(time * 0.9 + m.ph) * 0.3; m.coin.position.set(m.x, yy, m.z); m.coin.rotation.set(0, face(m.coin) + Math.sin(time * 0.8 + m.ph) * 0.35, m.s < 0 ? Math.sin(time * 0.5 + m.ph) * 0.25 : 0); m.jet.scale.set(1, m.s * Math.max(Math.abs(yy) - m.R * 0.96, 0.01), 1); m.tag.position.set(m.x, yy + m.s * (m.R + 1.7), m.z + 0.5); const on = (m.s > 0) !== under; m.coin.visible = m.jet.visible = m.tag.visible = on })
      if (movers.length) for (let i = 0; i < SP; i++) { const p = sparkS[i], m = movers[(i * 7 + p.i) % movers.length]; p.t += mdt * p.v; if (p.t > 1) { p.t = 0; p.i++ } const h = (m.s > 0 ? 1 - p.t : 1 - p.t) * m.now, q = m.R * (0.2 + (1 - Math.abs(h / (m.now || 1))) * 0.8) * p.r; spark[i * 3] = m.x + Math.cos(p.a + p.t * 4) * q; spark[i * 3 + 1] = (m.s > 0) !== under ? h : 999; spark[i * 3 + 2] = m.z + Math.sin(p.a + p.t * 4) * q } sparks.geometry.attributes.position.needsUpdate = true
    }
    if (sets.dial.visible) { const f = 0.18 + (1 - mood / 100) * 0.5; gyros[0].rotation.x += mdt * f; gyros[0].rotation.y += mdt * f * 0.4; gyros[1].rotation.y -= mdt * f * 1.2; gyros[1].rotation.x += mdt * f * 0.3; gyros[2].rotation.x -= mdt * f * 1.4; gyros[2].rotation.z += mdt * f }
    if (sets.board.visible) slats.forEach((s, i) => { const on = cz < -935; s.turn = reduced ? 0 : on ? (i * 0.09 < (s.wait = (s.wait || 0) + dt) ? damp(s.turn, 0, 5, dt) : s.turn) : 1; if (!on) s.wait = 0; s.o.rotation.x = -s.turn * Math.PI * 0.98 })
    if (sets.etf.visible && barT < 5 && cz < -1035) { barT += dt; placeBars() }
    if (sets.end.visible) { sw.forEach((c, i) => { const t = (c.h + time * 0.035) % 1, r = lerp(29, 10.5, Math.pow(t, 0.55)) + c.r * 4, a = c.a + time * (0.16 + 3 / r) + t * 5; swirl.setMatrixAt(i, M.compose(V.set(Math.cos(a) * r, 0.5 + t * 34 + c.r * 3, Math.sin(a) * r), Q.setFromEuler(E.set(c.w + time * 0.9, a, time * 0.7 + c.w)), S.setScalar(c.s * smoothstep(t, 0, 0.08) * (1 - smoothstep(t, 0.9, 1))))) }); swirl.instanceMatrix.needsUpdate = true; last.rotation.y = Math.sin(time * 0.45) * 0.45 }

    dof.uniforms.uFocus.value = camera.position.distanceTo(look); dof.uniforms.uAp.value = ap; fin.uniforms.uTime.value = time; fin.uniforms.uHeat.value = molt && !reduced ? (under ? 1 : 0.4) : 0; fin.uniforms.uFlash.value = reduced ? 0 : flash * 0.5
    { let k = 0; if (cz > -40) { lightP.set(9, 21, -30); k = 0.5 } else if (cz > DOOR && cz < -270) { lightP.copy(door.center); k = smoothstep(doorO, 0.4, 0.65) * 1.1 * smoothstep(cz, DOOR + 6, DOOR + 30) } else if (cz > -290) { lightP.set(0, 34, cz - 60); k = 0.45 } else if (molt && !under) { lightP.set(17, 14, Z.lake - 50); k = 0.6 } else if (sets.dial.visible && cz < -800) { lightP.set(0, 15.5, Z.dial); k = 0.7 } else if (cz < -1190) { lightP.set(0, 16.5, Z.end - 26); k = 0.4 }
      lightP.project(camera); if (lightP.z > 1) k = 0; k *= 1 - smoothstep(Math.max(Math.abs(lightP.x), Math.abs(lightP.y)), 1.1, 1.8); fin.uniforms.uL.value.set(lightP.x * 0.5 + 0.5, lightP.y * 0.5 + 0.5); fin.uniforms.uRay.value = damp(fin.uniforms.uRay.value, k, 3, dt); fin.uniforms.tRay.value = bloom.renderTargetsVertical[1].texture }
    sky.u.uS.value = ratio * 1.5; fx.u.uS.value = ratio * 1.6
    composer.render(dt); pick(cz)
    if (++frames > 90) { slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1); if (slow > 28 && ratio > 0.85) { ratio = Math.max(0.85, ratio * 0.86); slow = 0; frames = 0; lowered = true; layout() }
      quick = dt < 0.0178 ? quick + 1 : 0; if (quick > 150 && !lowered && ratio < Math.min(devicePixelRatio, 1.75)) { ratio = Math.min(devicePixelRatio, 1.75, ratio * 1.2); quick = 0; frames = 0; layout() } }
  }
  function pick(cz) {
    let info = null
    if (ptr.x < 2) { const l = cz < -455 && cz > -575 ? hot.heat : cz < -620 && cz > -705 ? hot.lake : null; if (l?.length) { ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(l.filter((o) => o.parent.visible), false)[0]; if (h) info = h.object.userData.info() } }
    if (info || prev) hoverCb(info); prev = info
  }
  return {
    frame, layout, setTreasury, setHeat, setMovers, setBoard, setEtf, setHeatMetric(k) { heatK = k; goalHeat() }, setMood(v, now) { moodGoal = v; if (now) mood = v },
    pointer(x, py) { x == null ? ptr.set(9, 9) : ptr.set((x / W) * 2 - 1, -(py / H) * 2 + 1) }, onHover(f) { hoverCb = f }, warm() { const seen = new Set(), up = (t) => { if (t?.isTexture && t.image && !seen.has(t)) { seen.add(t); renderer.initTexture(t) } }; const was = Object.values(sets).map((g) => g.visible); Object.values(sets).forEach((g) => (g.visible = true)); scene.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) up(m[k]) }); const culled = []; scene.traverse((o) => { if (o.isMesh && o.frustumCulled) { culled.push(o); o.frustumCulled = false } }); composer.render(0); culled.forEach((o) => (o.frustumCulled = true)); Object.values(sets).forEach((g, i) => (g.visible = was[i])) },
    onCue(f) { cue = f }, strike() { if (!reduced && y < H) { sT = 0; flash = 1.5; shake = 1 } }, begin() { const skip = reduced || scrollY > 80; intro = skip ? 1 : 0; sT = skip ? 99 : -1.3; hitAt = performance.now() + 1500; if (skip) cue('strike') }, settle() { y = scrollY; intro = 1 },
    dbg: import.meta.env.DEV ? { sets, scene, key, lampA, lampB, hall, fin, strike(t) { sT = t }, floor, dof, bloom, back, motes, cast, g2, renderer, setRatio(v) { ratio = v; layout() } } : null,
    get stats() { return { ratio, cam: camera.position.toArray().map((v) => +v.toFixed(1)) } },
  }
}
