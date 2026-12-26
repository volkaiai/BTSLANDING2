// The architecture: one colossal mint, from nave to vault to observatory.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { NOISE, molten } from './shaders.js'

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler()
const uTime = molten.uniforms.uTime, V2 = (a) => a.map((p) => new THREE.Vector2(...p))
export const BRONZE = new THREE.MeshStandardMaterial({ color: '#5a3a1c', metalness: 1, roughness: 0.44 }), GILT = new THREE.MeshStandardMaterial({ color: '#ffbd45', metalness: 1, roughness: 0.24 }), AGED = new THREE.MeshStandardMaterial({ color: '#6a4212', metalness: 1, roughness: 0.55 }), DARK = new THREE.MeshStandardMaterial({ color: '#24160b', metalness: 0.85, roughness: 0.5 })
const inst = (g, geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((o, i) => m.setMatrixAt(i, M.compose(P.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1)))); m.frustumCulled = false; g.add(m); return m }

/* Fluted columns with gilt capitals */
const shaft = new THREE.CylinderGeometry(0.86, 1, 1, 80, 1, true).translate(0, 0.5, 0); { const p = shaft.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 - 0.075 * Math.pow(Math.abs(Math.cos(a * 10)), 0.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } shaft.computeVertexNormals() }
const cap = new THREE.LatheGeometry(V2([[0.8, 0], [1.02, 0.08], [1.02, 0.22], [0.86, 0.3], [0.9, 0.7], [1.35, 1.25], [1.5, 1.3], [1.5, 1.6], [0, 1.6]]), 40), foot = new THREE.LatheGeometry(V2([[1.55, 0], [1.55, 0.3], [1.3, 0.38], [1.36, 0.6], [1.22, 0.82], [1.0, 0.95]]), 40)
export function columns(g, list, h, r = 2) {
  inst(g, shaft, BRONZE, list.map((c) => ({ ...c, y: 0, sx: r, sz: r, sy: h }))); inst(g, cap, GILT, list.map((c) => ({ ...c, y: h - 1.6 * r * 0.8, sx: r, sz: r, sy: r * 0.8 }))); inst(g, foot, GILT, list.map((c) => ({ ...c, y: 0, sx: r, sz: r, sy: r })))
}
const half = (r, t, a = 10, b = 56) => new THREE.TorusGeometry(r, t, a, b, Math.PI)
export function arches(g, list, r, h, t = 1) { inst(g, half(r, t), BRONZE, list.map((c) => ({ ...c, y: h, sz: 1.5 }))); for (const [dr, dz] of [[-t * 0.95, 0.9], [-t * 0.95, -0.9], [t * 0.9, 1.1]]) inst(g, half(r + dr, t * 0.13, 6), GILT, list.map((c) => ({ ...c, y: h, z: c.z + dz * t }))) }
export function arcade(g, z, n, gap, h, r = 1.4) { const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap); columns(g, xs.map((x) => ({ x, z })), h, r); arches(g, xs.slice(1).map((x) => ({ x: x - gap / 2, z })), gap / 2, h, 0.6) }

/* Light you can almost touch */
const shaftMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime, uC: { value: new THREE.Color('#ffc878') } },
  vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.); vD=-m.z; gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec2 vUv; varying float vD; uniform float uTime; uniform vec3 uC; ${NOISE} void main(){ float e=smoothstep(0.,.35,vUv.x)*smoothstep(1.,.65,vUv.x); float n=.55+.9*vn(vec2(vUv.x*5.+uTime*.05,vUv.y*2.-uTime*.06)); gl_FragColor=vec4(uC*e*n*vUv.y*smoothstep(1.,.86,vUv.y)*.3*smoothstep(4.,18.,vD)*exp(-vD*.007),1.); }` })
export const shafts = (g, list) => { const m = inst(g, new THREE.PlaneGeometry(1, 1), shaftMat, list); m.userData.fx = true; return m }

/* The great nave */
export function nave(g, from, to, gap) {
  const z = []; for (let k = from; k >= to; k -= gap) z.push(k); const X = 23
  columns(g, z.flatMap((k) => [{ x: -X, z: k }, { x: X, z: k }]), 34, 2.3); arches(g, z.map((k) => ({ x: 0, z: k })), X, 34, 1.3)
  const len = Math.abs(to - from) + gap, mid = (from + to) / 2; inst(g, new THREE.BoxGeometry(1.4, 1.2, len), GILT, [-1, 1].map((s) => ({ x: s * X, y: 34.5, z: mid })))
  inst(g, new THREE.BoxGeometry(0.16, 0.05, len), GILT, [-1, 1].map((s) => ({ x: s * 17, y: 0.03, z: mid })))
  shafts(g, z.filter((_, i) => i % 2).map((k, i) => ({ x: (i % 2 ? -1 : 1) * 11, y: 17, z: k - gap / 2, rz: (i % 2 ? 1 : -1) * 0.6, ry: 0, sx: 9, sy: 46 })))
}

/* The vault door. open: 0 shut, 1 wide */
export function vaultDoor(g, Zd) {
  const C = 15.6, R = 14.6, wall = new THREE.Shape(V2([[-70, 0], [70, 0], [70, 60], [-70, 60]])), hole = new THREE.Path(); hole.absarc(0, C, R + 0.5, 0, Math.PI * 2, true); wall.holes.push(hole)
  const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: 4, bevelEnabled: false, curveSegments: 80 }), DARK); w.position.z = Zd - 4; g.add(w)
  const tor = (r, t, m, z, o = g, y = C) => { const k = new THREE.Mesh(new THREE.TorusGeometry(r, t, 16, 140), m); k.position.set(0, y, z); o.add(k); return k }
  tor(R + 1.2, 0.75, GILT, Zd); tor(R + 3, 0.18, GILT, Zd); tor(R + 5.6, 0.3, GILT, Zd)
  inst(g, new THREE.SphereGeometry(0.62, 20, 14), GILT, Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return { x: Math.cos(a) * (R + 4.3), y: C + Math.sin(a) * (R + 4.3), z: Zd + 0.1 } }))
  const hinge = new THREE.Group(), d = new THREE.Group(); hinge.position.set(R + 0.6, C, Zd - 0.4); d.position.x = -(R + 0.6); hinge.add(d); g.add(hinge)
  const cyl = (r, h, m, z) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 120).rotateX(Math.PI / 2), m); k.position.z = z; d.add(k); return k }
  cyl(R, 3, BRONZE, -1.5); cyl(10.6, 0.7, DARK, 0.1); cyl(4.4, 1.2, BRONZE, 0.5); for (const [r, t, z] of [[R - 0.35, 0.34, 0], [12.3, 0.12, 0.05], [10.6, 0.26, 0.45], [7.3, 0.1, 0.48], [4.4, 0.22, 1.1]]) tor(r, t, GILT, z, d, 0)
  inst(d, new THREE.SphereGeometry(0.4, 16, 12), GILT, Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * Math.PI * 2; return { x: Math.cos(a) * 13.3, y: Math.sin(a) * 13.3, z: 0.1 } }))
  const bolts = Array.from({ length: 12 }, (_, i) => { const b = new THREE.Group(), a = (i / 12) * Math.PI * 2, m = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 6.4, 24).rotateZ(Math.PI / 2), GILT), c = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2, 1.7), BRONZE); c.position.x = 11.4; b.rotation.z = a; b.position.z = 0.75; b.add(m, c); m.position.x = 11.4; d.add(b); return m })
  const gear = (r, n) => { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.86; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q) } const h = new THREE.Path(); h.absarc(0, 0, r * 0.5, 0, 7, true); s.holes.push(h); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }), GILT); d.add(m); return m }
  const gears = [0, 1, 2].map((i) => { const a = i * 2.094 + 0.5, m = gear(2.5, 18); m.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 0.55); return m })
  const wheel = new THREE.Group(); wheel.position.z = 2.3; tor(3.7, 0.3, GILT, 0, wheel, 0); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, s = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 4.6, 16).translate(0, 2.3, 0), GILT), k = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14), GILT); s.rotation.z = a; k.position.set(-Math.sin(a) * 4.7, Math.cos(a) * 4.7, 0); wheel.add(s, k) } const hub = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), GILT); wheel.add(hub); d.add(wheel)
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 0 } }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vUv; uniform float uO; void main(){ float d=length((vUv-.5)*vec2(1.17,1.)); gl_FragColor=vec4(vec3(1.,.62,.22)*exp(-d*d*16.)*uO*1.5,1.); }` })); glow.position.set(0, C, Zd - 9); g.add(glow)
  const ease = (t) => t * t * (3 - 2 * t), seg = (o, a, b) => ease(Math.min(1, Math.max(0, (o - a) / (b - a))))
  return { center: new THREE.Vector3(0, C, Zd - 8), set(o, z) { const spin = seg(o, 0, 0.38), pull = seg(o, 0.22, 0.42), sw = seg(o, 0.4, 1); wheel.rotation.z = -spin * 7; gears.forEach((k, i) => (k.rotation.z = spin * 5 + i)); bolts.forEach((b) => (b.position.x = 11.4 - pull * 2.6)); hinge.rotation.y = sw * 1.95; glow.material.uniforms.uO.value = seg(o, 0.4, 0.62) * Math.min(1, Math.max(0, (z - Zd - 2) / 34)) } }
}

/* A wall of deposit boxes */
export function boxWall(g, z, nx, ny, w = 3.6, h = 2.5, gapX = 0) {
  const list = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i - (nx - 1) / 2) * w; if (Math.abs(x) >= gapX) list.push({ x, y: h * (j + 0.5), z: z + ((i * 7 + j * 13) % 11 === 0 ? 0.7 : 0) }) }
  const fr = new THREE.Shape(V2([[-w / 2 + 0.08, -h / 2 + 0.08], [w / 2 - 0.08, -h / 2 + 0.08], [w / 2 - 0.08, h / 2 - 0.08], [-w / 2 + 0.08, h / 2 - 0.08]])); fr.holes.push(new THREE.Path(V2([[-w / 2 + 0.22, -h / 2 + 0.22], [-w / 2 + 0.22, h / 2 - 0.22], [w / 2 - 0.22, h / 2 - 0.22], [w / 2 - 0.22, -h / 2 + 0.22]])))
  inst(g, new THREE.BoxGeometry(w - 0.12, h - 0.12, 1.4), DARK, list.map((c) => ({ ...c, z: c.z - 0.7 }))); inst(g, new THREE.ExtrudeGeometry(fr, { depth: 0.1, bevelEnabled: false }), AGED, list); inst(g, new THREE.TorusGeometry(0.22, 0.06, 8, 20), AGED, list.map((c) => ({ ...c, z: c.z + 0.12 })))
}

/* Basalt cliffs and falls of molten gold */
export function cliffs(g) {
  const o = new THREE.Group(); g.add(o); const rock = new THREE.MeshStandardMaterial({ color: '#2b1a12', roughness: 0.55, metalness: 0.55 }), l = []; let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 230; i++) { const x = -120 + rnd() * 240, d = rnd(); l.push({ x, y: -6, z: -52 - d * 26, ry: rnd() * 2, sx: 3 + rnd() * 2.6, sz: 3 + rnd() * 2.6, sy: 12 + d * 26 + Math.pow(Math.abs(x) / 120, 2) * 34 + rnd() * 11 }) }
  inst(o, new THREE.CylinderGeometry(1, 1.04, 1, 6).translate(0, 0.5, 0), rock, l)
  const fall = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime }, vertexShader: `varying vec2 vUv; varying float vS; void main(){ vUv=uv; vS=instanceMatrix[3].x; vec3 p=position; p.z+=sin(uv.x*3.14)*1.2/1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 vUv; varying float vS; uniform float uTime; ${NOISE} void main(){ float t=uTime*.55; vec2 p=vec2(vUv.x*5.+vS,pow(vUv.y,.8)*4.+t*2.4); float n=fbm(p*vec2(1.6,.55)); float e=smoothstep(0.,.22,vUv.x-.12*n)*smoothstep(1.,.78,vUv.x+.12*n); float h=smoothstep(.3,.78,n); vec3 c=mix(vec3(.55,.09,.01),vec3(3.,1.5,.36),h)+vec3(1.6,.6,.12)*exp(-vUv.y*16.); gl_FragColor=vec4(c,e*smoothstep(1.,.94,vUv.y)); }` })
  inst(o, new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), fall, [[-76, 14, 40], [-43, 7, 32], [49, 8, 36], [66, 13, 46]].map(([x, w, h]) => ({ x, y: 0, z: -50, sx: w, sy: h })))
  return o
}

/* Night sky with gilt constellations */
export function heavens(g) {
  const n = 1500, p = new Float32Array(n * 3), r = new Float32Array(n), at = (a, h, R = 190) => [Math.sin(a) * R * Math.cos(h), Math.sin(h) * R, -Math.cos(a) * R * Math.cos(h)]
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) { p.set(at(rnd() * 6.283, Math.pow(rnd(), 1.4) * 1.5), i * 3); r[i] = rnd() }
  const u = { uTime, uS: { value: 1 } }, stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('r', new THREE.BufferAttribute(r, 1)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute float r; uniform float uTime,uS; varying float vA; void main(){ vA=.35+.65*pow(.5+.5*sin(uTime*(.5+r*2.)+r*80.),2.); vA*=r>.96?3.:1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=uS*(1.2+pow(r,9.)*6.); }`, fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.88,.66)*vA*smoothstep(.5,.0,d)*2.,1.); }` })); stars.frustumCulled = false
  const seg = [], node = []; for (let c = 0; c < 13; c++) { let a = -1.5 + (c % 7) * 0.5 + rnd() * 0.2, h = 0.13 + (c % 3) * 0.24 + rnd() * 0.1, q = at(a, h, 180); node.push(...q); for (let k = 0; k < 4 + (c % 3); k++) { a += (rnd() - 0.4) * 0.17; h = Math.max(0.06, h + (rnd() - 0.5) * 0.15); const w = at(a, h, 180); seg.push(...q, ...w); node.push(...w); q = w } }
  const G = (a) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(a, 3)), lines = new THREE.LineSegments(G(seg), new THREE.LineBasicMaterial({ color: '#ffc766', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, fog: false, depthWrite: false })), nodes = new THREE.Points(G(node), new THREE.PointsMaterial({ color: '#ffe0a0', size: 1.5, fog: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
  const o = new THREE.Group(); o.add(stars, lines, nodes); g.add(o); return { o, u }
}

/* The sun behind the last coin */
export function sun(g, y, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime; ${NOISE} void main(){ float r=length(vUv); vec2 d=vUv/max(r,1e-4); float n=fbm(d*3.2+uTime*.04)*.6+fbm(d*9.-uTime*.06)*.4; float R=.19; float x=max(r-R,0.); float core=smoothstep(R+.012,R-.01,r); float cor=smoothstep(R-.05,R+.01,r)*exp(-x*(10.-n*7.))*(.2+n*1.5); vec3 c=vec3(1.,.55,.16)*cor*.75+vec3(1.,.78,.4)*exp(-x*30.)*smoothstep(R-.03,R,r)*1.3-vec3(.0)*core; gl_FragColor=vec4(c*smoothstep(1.,.55,r),1.); }` })); m.position.set(0, y, z); g.add(m); return m
}

/* The strike: sparks that arc, bounce and die, and a ring across the floor */
export function strikeFx(g, y0) {
  const n = 900, pos = new Float32Array(n * 3), v = new Float32Array(n * 3), life = new Float32Array(n)
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)).setAttribute('v', new THREE.BufferAttribute(v, 3)).setAttribute('life', new THREE.BufferAttribute(life, 1)), u = { uT: { value: -1 }, uS: { value: 1 }, uY: { value: y0 } }
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, f = 6 + Math.pow(Math.random(), 1.6) * 30; pos.set([Math.cos(a) * 9.6, Math.sin(a) * 9.6, (Math.random() - 0.5)], i * 3); v.set([Math.cos(a) * f * 0.8, Math.sin(a) * f * 0.7 + 5, (Math.random() - 0.25) * 26], i * 3); life[i] = 0.9 + Math.random() * 2.6 }
  const p = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute vec3 v; attribute float life; uniform float uT,uS,uY; varying float vL; void main(){ float t=max(uT,0.); float k=(1.-exp(-t*.9))/.9; vec3 q=position+v*k; q.y-=6.5*t*t; float fl=-uY+.15; if(q.y<fl) q.y=fl+abs(sin(t*7.+life*9.))*1.4*exp(-t*1.3); vL=uT<0.?0.:pow(clamp(1.-t/life,0.,1.),1.4); vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=uS*(2.+life)*22./max(-m.z,1.)*step(.001,vL); }`, fragmentShader: `varying float vL; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(mix(vec3(1.6,.3,.03),vec3(4.,2.8,1.4),vL)*vL*smoothstep(.5,.05,d),1.); }` })); p.frustumCulled = false; p.position.y = y0
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 q; uniform float uT; void main(){ float t=max(uT,0.),r=length(q),R=t*46.; float w=exp(-pow((r-R)/(1.+t*3.),2.)); gl_FragColor=vec4(vec3(1.8,.8,.22)*w*exp(-t*2.1)*step(0.,uT),1.); }` })); ring.position.y = 0.06
  g.add(p, ring); return { u, set(t) { u.uT.value = t; p.visible = ring.visible = t >= 0 && t < 4 } }
}
