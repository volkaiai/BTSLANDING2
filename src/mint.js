// The mint: strikes engraved coins from drawn height maps. No image files needed.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const SANS = '"Mona Sans Variable", sans-serif'
const g = (v) => `rgb(${v},${v},${v})`

/* Emblems, drawn in a -1..1 box. Brighter means higher relief. */
const poly = (x, pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = fill; x.fill() }
const slope = (x, a, b, from, to) => { const l = x.createLinearGradient(...a, ...b); l.addColorStop(0, g(from)); l.addColorStop(1, g(to)); return l }
function glyph(x, text, size, y = 0.04) { x.save(); x.scale(0.01, 0.01); x.font = `800 ${size * 100}px ${SANS}`; x.fontStretch = 'expanded'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, y * 100); x.restore() }
const EMBLEM = {
  BTC(x) {
    x.rotate(0.24); x.fillStyle = g(235)
    for (const dx of [-0.24, 0.1]) { x.fillRect(dx, -1.0, 0.17, 0.4); x.fillRect(dx, 0.6, 0.17, 0.4) }
    x.beginPath(); x.moveTo(-0.62, -0.74); x.lineTo(0.16, -0.74); x.bezierCurveTo(0.76, -0.74, 0.76, -0.1, 0.34, -0.04); x.bezierCurveTo(0.92, 0.04, 0.84, 0.74, 0.2, 0.74); x.lineTo(-0.62, 0.74); x.lineTo(-0.62, 0.54); x.lineTo(-0.4, 0.54); x.lineTo(-0.4, -0.54); x.lineTo(-0.62, -0.54); x.closePath()
    x.moveTo(-0.08, -0.5); x.lineTo(-0.08, -0.14); x.lineTo(0.08, -0.14); x.bezierCurveTo(0.38, -0.14, 0.38, -0.5, 0.08, -0.5); x.closePath()
    x.moveTo(-0.08, 0.1); x.lineTo(-0.08, 0.5); x.lineTo(0.14, 0.5); x.bezierCurveTo(0.46, 0.5, 0.46, 0.1, 0.14, 0.1); x.closePath(); x.fill('evenodd')
  },
  ETH(x) {
    poly(x, [[0, -1], [-0.6, 0.02], [0, 0.36]], slope(x, [-0.6, 0], [0, 0], 120, 250)); poly(x, [[0, -1], [0.6, 0.02], [0, 0.36]], slope(x, [0, 0], [0.6, 0], 250, 130))
    poly(x, [[0, -0.25], [-0.6, 0.02], [0, 0.36]], slope(x, [-0.5, 0], [0, 0.2], 150, 205)); poly(x, [[0, -0.25], [0.6, 0.02], [0, 0.36]], slope(x, [0, 0.2], [0.5, 0], 200, 150))
    poly(x, [[-0.6, 0.18], [0, 0.52], [0, 1]], slope(x, [-0.6, 0], [0, 0], 120, 240)); poly(x, [[0.6, 0.18], [0, 0.52], [0, 1]], slope(x, [0, 0], [0.6, 0], 240, 130))
  },
  SOL(x) { [-0.56, 0, 0.56].forEach((y, i) => { const s = i === 1 ? -1 : 1; poly(x, [[-0.75 + 0.12 * s + 0.12, y - 0.18], [0.75 + 0.12 * s, y - 0.18], [0.75 - 0.12 * s - 0.12, y + 0.18], [-0.75 - 0.12 * s, y + 0.18]], slope(x, [-0.8, 0], [0.8, 0], 190, 250)) }) },
  BNB(x) {
    const d = (cx, cy, r) => poly(x, [[cx, cy - r], [cx + r, cy], [cx, cy + r], [cx - r, cy]], g(238)); d(0, 0, 0.24); d(-0.68, 0, 0.2); d(0.68, 0, 0.2)
    for (const s of [-1, 1]) poly(x, [[0, s * 0.92], [0.56, s * 0.36], [0.36, s * 0.16], [0, s * 0.52], [-0.36, s * 0.16], [-0.56, s * 0.36]], g(238))
  },
  XRP(x) { x.strokeStyle = g(238); x.lineWidth = 0.2; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(-0.76, s * 0.76); x.lineTo(-0.34, s * 0.36); x.quadraticCurveTo(0, s * 0.04, 0.34, s * 0.36); x.lineTo(0.76, s * 0.76); x.stroke() } },
  DOGE(x) { x.fillStyle = g(238); glyph(x, 'D', 1.7); x.fillRect(-0.82, -0.09, 0.85, 0.2) },
  ADA(x) { x.fillStyle = g(238); const dot = (a, r, s) => { x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, s, 0, 7); x.fill() }; for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; dot(a, 0.34, 0.135); dot(a + Math.PI / 6, 0.58, 0.095); dot(a, 0.74, 0.075); dot(a + Math.PI / 6, 0.92, 0.05) } },
}

function boxBlur(src, n, r) {
  const tmp = new Float32Array(n * n), out = new Float32Array(n * n), k = 1 / (2 * r + 1)
  for (let y = 0; y < n; y++) { let s = 0; const o = y * n; for (let i = -r; i <= r; i++) s += src[o + Math.min(n - 1, Math.max(0, i))]; for (let i = 0; i < n; i++) { tmp[o + i] = s * k; s += src[o + Math.min(n - 1, i + r + 1)] - src[o + Math.max(0, i - r)] } }
  for (let c = 0; c < n; c++) { let s = 0; for (let i = -r; i <= r; i++) s += tmp[Math.min(n - 1, Math.max(0, i)) * n + c]; for (let i = 0; i < n; i++) { out[i * n + c] = s * k; s += tmp[Math.min(n - 1, i + r + 1) * n + c] - tmp[Math.max(0, i - r) * n + c] } }
  return out
}
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

const cache = new Map()
export function strike(sym, name, n = 1024) {
  const key = sym + n; if (cache.has(key)) return cache.get(key)
  const cv = canvas(n), x = cv.getContext('2d', { willReadFrequently: true }), c = n / 2
  x.fillStyle = g(70); x.fillRect(0, 0, n, n); x.translate(c, c)
  // Guilloche field, like banknote engraving
  x.strokeStyle = g(92); x.lineWidth = n / 1000
  for (let i = 0; i < 90; i++) { x.save(); x.rotate((i / 90) * Math.PI * 2); x.beginPath(); x.ellipse(c * 0.33, 0, c * 0.33, c * 0.15, 0, 0, 7); x.stroke(); x.restore() }
  // Inscription band
  x.lineWidth = c * 0.2; x.strokeStyle = g(58); x.beginPath(); x.arc(0, 0, c * 0.845, 0, 7); x.stroke()
  x.lineWidth = c * 0.014; x.strokeStyle = g(200); for (const r of [0.74, 0.715, 0.955]) { x.beginPath(); x.arc(0, 0, c * r, 0, 7); x.stroke() }
  x.fillStyle = g(190); for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * c * 0.982, Math.sin(a) * c * 0.982, c * 0.011, 0, 7); x.fill() }
  x.fillStyle = g(215); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fontStretch = 'expanded'
  const word = name.toUpperCase().slice(0, 14), size = c * 0.125; x.font = `750 ${size}px ${SANS}`
  const ring = (t, mid, flip) => { const w = [...t].map((ch) => x.measureText(ch).width + size * 0.2), R = c * 0.848, tot = w.reduce((a, b) => a + b, 0) / R; let a = mid - (flip ? -1 : 1) * tot / 2; [...t].forEach((ch, i) => { const h = w[i] / R / 2; a += flip ? -h : h; x.save(); x.rotate(a); x.translate(0, flip ? R : -R); x.fillText(ch, 0, 0); x.restore(); a += flip ? -h : h }) }
  ring(word, 0, false); ring(word, 0, true)
  for (const s of [-1, 1]) { x.save(); x.translate(s * c * 0.848, 0); x.rotate(Math.PI / 4); x.fillRect(-c * 0.035, -c * 0.035, c * 0.07, c * 0.07); x.restore() }
  // Emblem on a dished medallion
  const dish = x.createRadialGradient(0, 0, 0, 0, 0, c * 0.6); dish.addColorStop(0, 'rgba(40,40,40,.75)'); dish.addColorStop(0.85, 'rgba(60,60,60,.35)'); dish.addColorStop(1, 'rgba(70,70,70,0)')
  x.fillStyle = dish; x.beginPath(); x.arc(0, 0, c * 0.6, 0, 7); x.fill()
  x.save()
  if (EMBLEM[sym]) { x.scale(c * 0.54, c * 0.54); EMBLEM[sym](x) }
  else { x.fillStyle = g(238); let s = c * 0.62; do { x.font = `800 ${s}px ${SANS}`; s *= 0.94 } while (x.measureText(sym).width > c * 1.18); x.fillText(sym, 0, c * 0.02) }
  x.restore()

  const px = x.getImageData(0, 0, n, n).data, raw = new Float32Array(n * n); for (let i = 0; i < raw.length; i++) raw[i] = px[i * 4] / 255
  const u = n / 1024, fine = boxBlur(boxBlur(raw, n, Math.max(1, Math.round(1.2 * u))), n, 1), soft = boxBlur(boxBlur(raw, n, Math.round(6 * u) || 1), n, Math.round(6 * u) || 1)
  const nd = new ImageData(n, n), od = new ImageData(n, n), cd = new ImageData(n, n), K = 5.5 * u, L = 13 * u
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) {
    const o = y * n + i, l = y * n + Math.max(0, i - 1), r = y * n + Math.min(n - 1, i + 1), t = Math.max(0, y - 1) * n + i, b = Math.min(n - 1, y + 1) * n + i, q = o * 4
    const grain = (rnd() - 0.5) * 0.09 * (raw[o] < 0.6 ? 1 : 0.15)
    const nx = -((fine[r] - fine[l]) * K + (soft[r] - soft[l]) * L) + grain, ny = (fine[b] - fine[t]) * K + (soft[b] - soft[t]) * L + grain, len = Math.hypot(nx, ny, 1)
    nd.data[q] = (nx / len * 0.5 + 0.5) * 255; nd.data[q + 1] = (ny / len * 0.5 + 0.5) * 255; nd.data[q + 2] = (1 / len * 0.5 + 0.5) * 255; nd.data[q + 3] = 255
    const hi = Math.min(1, Math.max(0, (fine[o] - 0.3) / 0.45)) // raised metal is polished, the field is frosted
    od.data[q] = 255; od.data[q + 1] = 255 * (0.95 - hi * 0.62); od.data[q + 2] = 255; od.data[q + 3] = 255
    const occ = Math.min(1, Math.max(0.3, 0.62 + (raw[o] - soft[o]) * 1.5 + hi * 0.35)) * 255; cd.data[q] = cd.data[q + 1] = cd.data[q + 2] = occ; cd.data[q + 3] = 255
  }
  const tex = (d, srgb) => { const k = canvas(n); k.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(k); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t }
  const out = { normalMap: tex(nd), orm: tex(od), map: tex(cd, true) }; cache.set(key, out); return out
}

/* Coin body: reeded edge, rolled rim, two recessed faces. Axis along z, radius 1. */
function body(seg, t, reeds) {
  const edge = new THREE.CylinderGeometry(1, 1, t * 0.82, reeds ? seg * 2 : seg, 1, true), p = edge.attributes.position
  if (reeds) { for (let i = 0; i < p.count; i++) if (Math.round((edge.attributes.uv.getX(i) * seg * 2)) % 2) { p.setX(i, p.getX(i) * 0.988); p.setZ(i, p.getZ(i) * 0.988) } edge.computeVertexNormals() }
  const prof = [[0.9, t * 0.34], [0.918, t * 0.36], [0.934, t * 0.48], [0.95, t * 0.5], [0.975, t * 0.5], [0.992, t * 0.47], [1, t * 0.41]].map(([a, b]) => new THREE.Vector2(a, b)).reverse()
  const top = new THREE.LatheGeometry(prof, seg), bot = top.clone().rotateX(Math.PI)
  return mergeGeometries([edge, top, bot].map((q) => q.rotateX(Math.PI / 2)))
}
let hiBody, faceGeo
export function makeCoin(sym, name, metal, { radius = 1, size = 1024, thick = 0.13 } = {}) {
  hiBody ??= body(180, 0.13, true); faceGeo ??= new THREE.CircleGeometry(0.905, 96)
  const m = strike(sym, name, size), base = { metalness: 1, color: metal.color, envMapIntensity: metal.env ?? 1.25 }
  const Mat = metal.iridescence ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, extra = metal.iridescence ? { iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 520 } : {}
  const face = new Mat({ ...base, ...extra, map: m.map, normalMap: m.normalMap, roughnessMap: m.orm, roughness: metal.rough ?? 0.5, normalScale: new THREE.Vector2(1.15, 1.15) })
  const rim = new Mat({ ...base, ...extra, roughness: 0.2 })
  const o = new THREE.Group(), z = 0.13 * 0.345
  const f = new THREE.Mesh(faceGeo, face), b = new THREE.Mesh(faceGeo, face); f.position.z = z; b.position.z = -z; b.rotation.y = Math.PI
  o.add(new THREE.Mesh(hiBody, rim), f, b); o.scale.set(radius, radius, radius * (thick / 0.13)); o.userData.mats = [face, rim]
  return o
}
export const smallCoin = (seg = 36) => mergeGeometries([body(seg, 0.2, false), new THREE.CircleGeometry(0.905, seg).translate(0, 0, 0.069), new THREE.CircleGeometry(0.905, seg).rotateY(Math.PI).translate(0, 0, -0.069)])

export const METAL = {
  BTC: { color: '#ffb638' }, ETH: { color: '#c9d4ee' }, BNB: { color: '#ffd24a' }, SOL: { color: '#d9c8ff', iridescence: true }, XRP: { color: '#8d9aa6', rough: 0.42 },
  DOGE: { color: '#d99a52', rough: 0.6 }, ADA: { color: '#86aeff' }, USDT: { color: '#48c79c' }, USDC: { color: '#5a9cff' }, TRX: { color: '#ff5a4a' }, HYPE: { color: '#8ff0d6' }, OTHER: { color: '#b88a5a' }, GOLD: { color: '#ffbd45' }, RUBY: { color: '#e8563c' },
}

/* A black studio with softboxes: what makes metal look like metal. */
export function studio(renderer) {
  const s = new THREE.Scene(), add = (c, k, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m) }
  s.background = new THREE.Color('#0b0603')
  add('#ffe2b0', 9, 9, 4, [0, 11, 3]); add('#fff1d8', 13, 1.3, 14, [-11, 2, 5]); add('#ffb765', 8, 1.6, 14, [11, 3, 2]); add('#ffd9a0', 5, 14, 1, [0, 3, 12]); add('#ff9440', 3, 12, 3, [0, -8, -8]); add('#8fb5ff', 2.4, 1.2, 9, [6, 4, -11]); add('#ffe9c4', 6, 1, 10, [-7, 3, -10])
  for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -5 + (i % 9) * 1.7; add('#ffdca0', 22, 0.35, 0.35, [Math.cos(a) * 12, y, Math.sin(a) * 12]) }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.012, 0.1, 60).texture; p.dispose(); return t
}
