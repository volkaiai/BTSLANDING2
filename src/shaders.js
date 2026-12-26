import * as THREE from 'three'
export const NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }`

// Lit smoke behind everything
export const smoke = new THREE.ShaderMaterial({
  depthWrite: false, side: THREE.DoubleSide, uniforms: { uTint: { value: new THREE.Color() }, uTime: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0, -1) } },
  vertexShader: `varying vec3 vD; void main(){ mat4 P=projectionMatrix; vec3 v=vec3((position.x+P[2][0])/P[0][0],(position.y+P[2][1])/P[1][1],-1.); vD=transpose(mat3(viewMatrix))*v; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: `varying vec3 vD; uniform vec3 uTint,uDir; uniform float uTime; ${NOISE}
  void main(){ vec3 d=normalize(vD); vec2 p=vec2(atan(d.x,-d.z)*2.2,d.y*2.6); float w=fbm(p*1.3+uTime*.02); float f=fbm(p*1.7+w*2.2-vec2(0.,uTime*.03));
    float glow=pow(max(dot(d,uDir),0.),5.); float hz=exp(-abs(d.y+.02)*3.2);
    vec3 c=uTint*(glow*(.35+1.15*f)+hz*.16*f*1.6)+uTint*uTint*.05; gl_FragColor=vec4(c+vec3(.006,.004,.003),1.); }`,
})

// Polished black marble with gold veins, over a live mirror
export const marble = {
  name: 'Marble', uniforms: { tDiffuse: { value: null }, textureMatrix: { value: null }, color: { value: null }, uTint: { value: new THREE.Color() }, uGlow: { value: 1 } },
  vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vW; void main(){ vUv=textureMatrix*vec4(position,1.); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uTint; varying vec4 vUv; varying vec3 vW; ${NOISE}
  void main(){ float d=distance(vW,cameraPosition); vec2 p=vW.xz*.055; float w=fbm(p*1.5+3.); float a=abs(fbm(p*1.1+w*1.6)-.47); float b=abs(fbm(p*3.1+w*2.5+9.)-.48);
    float fade=exp(-d*.012); float vein=(smoothstep(.013,.0,a)+smoothstep(.007,.0,b)*.4)*fade;
    vec3 v=normalize(cameraPosition-vW); float fr=.16+.84*pow(1.-max(v.y,0.),4.);
    vec2 uv=vUv.xy/vUv.w+(vec2(w,vn(p*9.))-.5)*.006; vec3 r=vec3(0.); float s=.0016+.0035*w; 
    for(int i=0;i<4;i++){ float t=float(i)*2.4; r+=min(texture2D(tDiffuse,uv+vec2(cos(t),sin(t)*1.8)*s*sqrt(float(i))).rgb,vec3(6.)); } r/=4.;
    vec3 c=vec3(.011,.008,.006)*(.5+w)+r*fr*.8+vec3(1.,.62,.2)*vein*(.09+.5*dot(r,vec3(.33)));
    c=mix(uTint*.05,c,exp(-pow(d*.0085,2.))); gl_FragColor=vec4(c,1.); }`,
}

export const molten = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uTint: { value: new THREE.Color() } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; uniform float uTime; uniform vec3 uTint; ${NOISE}
  float H(vec2 p){ float w=fbm(p*.5+uTime*.05); return fbm(p+w*2.4+vec2(uTime*.06,-uTime*.04)); }
  void main(){ vec2 p=vW.xz*.13; float e=.06; float h=H(p); vec3 n=normalize(vec3((h-H(p+vec2(e,0.)))*2.6/e*.35,1.,(h-H(p+vec2(0.,e)))*2.6/e*.35));
    vec3 v=normalize(vW-cameraPosition); float under=step(cameraPosition.y,vW.y); if(under>.5) n.y*=-1.; vec3 r=reflect(v,n); float d=distance(vW,cameraPosition);
    float env=.05+.35*pow(max(abs(r.y),0.),1.5)+1.5*smoothstep(.75,1.,sin(r.x*6.+r.z*2.))*smoothstep(.0,.35,abs(r.y))+2.6*smoothstep(.93,1.,dot(r,normalize(vec3(-.4,.35,-.8))));
    vec3 gold=vec3(1.,.55,.13); float heat=smoothstep(.56,.8,h);
    vec3 c=gold*env*.8+vec3(1.8,.55,.08)*heat*heat*1.7+gold*pow(1.-abs(dot(v,n)),4.)*.35;
    if(under>.5) c=vec3(1.5,.42,.07)*(pow(h,3.)*2.6+heat*.9)+vec3(.12,.02,.005);
    float f=exp(-pow(d*mix(.0095,.016,under),2.)); gl_FragColor=vec4(mix(mix(uTint*.12,vec3(.05,.008,.003),under),c,f),1.); }`,
})

export const beamMaterial = (color, power = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uP: { value: power }, uTime: molten.uniforms.uTime },
  vertexShader: `varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `varying vec2 vUv; varying vec3 vN,vV; uniform vec3 uC; uniform float uP,uTime; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),2.2); float y=clamp(vUv.y,0.,1.); gl_FragColor=vec4(uC*uP*f*y*y*(.8+.2*sin(uTime*1.7+vUv.y*9.)),1.); }`,
})

export const dust = (n) => {
  const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random()], i * 3); r[i] = Math.random() }
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: molten.uniforms.uTime, uC: { value: new THREE.Vector3() }, uS: { value: 1 }, uTint: { value: new THREE.Color('#ffc766') }, uRise: { value: 0.5 } },
    vertexShader: `attribute float r; uniform float uTime,uS,uRise; uniform vec3 uC; varying float vA; void main(){ vec3 B=vec3(70.,40.,70.); vec3 q=position*B+vec3(sin(uTime*.2+r*40.)*1.5,uTime*uRise*(.4+r),cos(uTime*.17+r*30.)*1.5); q=mod(q-uC+B*.5,B)-B*.5+uC; vec4 m=viewMatrix*vec4(q,1.); float d=-m.z; vA=smoothstep(.6,4.,d)*smoothstep(36.,14.,d)*(.25+.75*pow(.5+.5*sin(uTime*(1.+r*2.)+r*90.),3.)); gl_PointSize=uS*(.6+r*r*2.2)*16./max(d,1.); gl_Position=projectionMatrix*m; }`,
    fragmentShader: `varying float vA; uniform vec3 uTint; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uTint*vA*smoothstep(.5,.0,d)*1.6,1.); }` })
  const o = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)).setAttribute('r', new THREE.BufferAttribute(r, 1)), m); o.frustumCulled = false; return o
}

const FS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
// A real lens: out-of-focus depth blooms into discs
export const lens = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uFocus: { value: 20 }, uAp: { value: 0.3 }, uNF: { value: new THREE.Vector2(0.1, 500) }, uRes: { value: new THREE.Vector2() } },
  vertexShader: FS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse,tDepth; uniform float uFocus,uAp; uniform vec2 uNF,uRes;
  float Z(vec2 u){ float d=texture2D(tDepth,u).r; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
  float C(float z){ return clamp(abs(z-uFocus)/z*uAp,0.,1.); }
  void main(){ float z=Z(vUv),c=C(z); vec3 s=texture2D(tDiffuse,vUv).rgb; float w=1.; float R=uRes.y*.021; vec2 px=1./uRes;
    for(int i=1;i<17;i++){ float f=float(i),r=sqrt(f/17.),a=f*2.39996; vec2 u=vUv+vec2(cos(a),sin(a))*r*R*px*max(c,.35*uAp); float zz=Z(u),cc=C(zz); if(zz>z) cc=min(cc,c*1.5); float k=smoothstep(r*max(c,.35*uAp)-.08,r*max(c,.35*uAp)+.02,cc); vec3 t=min(texture2D(tDiffuse,u).rgb,vec3(14.)); k*=1.+dot(t,vec3(.12)); s+=t*k; w+=k; }
    gl_FragColor=vec4(s/w,1.); }`,
}
export const grade = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uHeat: { value: 0 }, uFlash: { value: 0 }, tRay: { value: null }, uL: { value: new THREE.Vector2() }, uRay: { value: 0 } }, vertexShader: FS,
  fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime,uHeat,uFlash,uRay; uniform sampler2D tRay; uniform vec2 uL; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 q=vUv-.5; vec2 u=vUv+uHeat*vec2(sin(vUv.y*26.+uTime*2.),cos(vUv.x*22.+uTime*1.6))*.0017; float r=dot(q,q); vec2 ca=q*r*.009;
    vec3 c=vec3(texture2D(tDiffuse,u+ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-ca).b);
    vec3 st=vec3(0.); for(int i=1;i<9;i++){ float o=float(i)*.013; vec3 a=texture2D(tDiffuse,u+vec2(o,0.)).rgb,b=texture2D(tDiffuse,u-vec2(o,0.)).rgb; float k=1.-float(i)/9.; st+=(smoothstep(.93,1.,min(a.r,a.g))*a+smoothstep(.93,1.,min(b.r,b.g))*b)*k; } c+=st*vec3(1.,.72,.4)*.045;
    if(uRay>.01){ vec2 dl=(uL-vUv)/10.; vec2 p=vUv+dl*h(vUv*vec2(1920.,1080.)); vec3 g=vec3(0.); float w=1.; for(int i=0;i<9;i++){ g+=min(texture2D(tRay,p).rgb,vec3(3.))*w; w*=.9; p+=dl; } g/=9.; c+=(1.-c)*(1.-exp(-g*vec3(1.,.8,.52)*uRay*1.5)); }
    c=mix(c,c*c*(3.-2.*c),.3); c*=vec3(1.02,1.,.965); c*=1.-smoothstep(.14,.62,r)*.62; c+=uFlash*vec3(1.,.86,.6); c+=(h(vUv*vec2(1920.,1080.)+fract(uTime))-.5)*.03; gl_FragColor=vec4(c,1.); }`,
}
