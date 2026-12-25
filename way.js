/* "Working with me": one thread runs through four pictures and turns into what happens in each */
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = a => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); }, sm = (v, a, b) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
const STEP = 11.2, CX = k => k * STEP; /* one card is 10 wide */

/* a smooth line through points [x, y, z, radius, how much it moves with its picture] */
function smooth(P, per = 14, closed) {
  const out = [], n = P.length, at = i => closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < per; j++) { const t = j / per, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push(b.map((_, q) => { const A = a[q], B = b[q], C = c[q], D = d[q]; const v = .5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t * t + (3 * B - A - 3 * C + D) * t * t * t); return q === 3 ? Math.max(.03, v) : v; })); }
  out.push(at(closed ? 0 : n - 1).slice()); return out;
}

function build() {
  const V = [], I = []; let order = 0;
  const sheet = (Q, x, z, g, at) => { const b = V.length / 12, m = Q.reduce((a, q) => [a[0] + q[0] / Q.length, a[1] + q[1] / Q.length], [0, 0]); [m, ...Q].forEach(q => V.push(x + q[0], q[1], z, 0, 0, 1, q[0] * .1, q[1], at + 9 + q[1], g, 1, 4)); for (let i = 1; i < Q.length; i++) I.push(b, b + i, b + i + 1 > b + Q.length ? b + 1 : b + i + 1); };
  const tube = (P, o = {}) => { /* P: [x,y,z,r,w]; o.g group, o.k colour kind, o.s0 when it gets drawn, o.sides */
    if (o.cap !== false) P = [P[0], ...P, P[P.length - 1]]; const n = P.length, S = o.sides || 14, base = V.length / 12; let N = null, s = 0; const s0 = o.at ?? order;
    for (let i = 0; i < n; i++) {
      const p = P[i], T = nrm(sub(P[Math.min(n - 1, i + 2)], P[Math.max(0, i - 2)])); if (i) s += Math.hypot(...sub(p, P[i - 1]).slice(0, 3));
      if (!N) { N = nrm(crs(T, Math.abs(T[2]) < .9 ? [0, 0, 1] : [1, 0, 0])); } N = nrm(sub(N, mul(T, dot(N, T)))); const B = crs(T, N), cap = (o.cap !== false && (i === 0 || i === n - 1)) ? .02 : p[3];
      for (let j = 0; j <= S; j++) { const a = j / S * 6.28318, d = add(mul(N, Math.cos(a)), mul(B, Math.sin(a))); V.push(...add(p.slice(0, 3), mul(d, cap)), ...d, j / S, s, s0 + s * (o.fast || 1), o.g || 0, p[4] ?? 1, o.k || 0); }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < S; j++) { const a = base + i * (S + 1) + j, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    if (o.at == null) order = s0 + s * (o.fast || 1); return s0 + s * (o.fast || 1);
  };
  const th = .10, marks = {}; let L = [];
  /* 1. a mess of thread becomes the curly cord of a phone */
  { const x = CX(0); let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5; const K = [];
    for (let i = 0; i < 46; i++) { const f = i / 45; K.push([x - 6.4 + f * 3.6 + R() * 5.0, -3.6 + R() * 5.4, R() * 5, th, 0]); }
    K.push([x - 1.8, -5.0, 0, th, 0]); L = smooth(K, 16);
    const A = [x - 1.2, -4.9, 0], B = [x - 1.6, -2.0, 1.1], C = []; for (let i = 0; i <= 190; i++) { const f = i / 190, a = f * 6.28318 * 9, c = [mix(A[0], B[0], f) + Math.sin(f * 3.14) * 1.5, mix(A[1], B[1], f), mix(A[2], B[2], f)], e = sm(f, 0, .06) * sm(1 - f, 0, .06) * .52; C.push([c[0] + Math.cos(a) * e, c[1] + Math.sin(a) * e * .35, c[2] + Math.sin(a) * e, th, f]); } L.push(...C);
    /* the handset, fat at both ends */
    const H = [[-1.55, -1.55, 1.1, .92], [-1.75, -1.25, .9, 1.02], [-2.05, -.75, .5, .98], [-2.35, -.05, 0, .66], [-2.2, .85, -.4, .50], [-1.55, 1.95, -.6, .47], [-.3, 2.95, -.65, .47], [.95, 3.45, -.5, .50], [1.85, 3.5, 0, .66], [2.55, 3.15, .5, .98], [3.0, 2.75, .9, 1.02], [3.25, 2.45, 1.1, .92]].map(p => [x + p[0], p[1] - .3, p[2], p[3], 1]);
    tube(L, { g: 1, k: 0, fast: .26, cap: false }); tube(smooth(H, 12), { g: 1, k: 1, sides: 22 }); marks.phone = order;
    L = smooth([[x + 3.2, 2.1, 1.1, th, 1], [x + 3.7, 1.0, .6, th, .8], [x + 3.5, -.6, -.6, th, .4], [x + 4.1, -2.6, -.6, th, .1], [x + 5.6, -3.9, 0, th, 0], [x + 7.0, -4.35, .1, th, 0]], 16); }
  /* 2. the line writes the page */
  { const x = CX(1), pg = [[-3.0, -4.35], [3.0, -4.35], [3.0, 2.9], [1.6, 4.3], [-3.0, 4.3], [-3.0, -4.35]], Q = []; const seg = (a, b, w, r = .17) => { for (let i = 0; i <= 26; i++) { const f = i / 26; Q.push([x + mix(a[0], b[0], f), mix(a[1], b[1], f), .05, r, w]); } };
    L.push(...smooth([[x - 4.2, -4.35, .1, th, .2], [x - 3.0, -4.35, .05, .17, 1]], 10)); for (let i = 0; i < 5; i++) seg(pg[i], pg[i + 1], 1);
    const W = [[-3.0, -4.35, .05], [-3.3, -1, .9], [-2.8, 2.2, .8], [-2.1, 2.75, .3]]; Q.push(...smooth(W.map(p => [x + p[0], p[1], p[2], .09, 1]), 14));
    [2.75, 1.15, -.45, -2.05].forEach((y, r) => { const x0 = r ? -1.05 : -2.1, x1 = [1.0, 2.3, 1.9, 2.2][r]; for (let i = 0; i <= 90; i++) { const f = i / 90; Q.push([x + mix(x0, x1, f), y + Math.sin(f * (x1 - x0) * 5.2 + r) * .20 * (1 - .4 * Math.sin(f * 19 + r * 3)), .28, r ? .075 : .12, 1]); } if (r < 3) Q.push(...smooth([[x + x1, y, .28, .06, 1], [x + x1 + .3, y - .6, 1.1, .05, 1], [x - .2, y - 1.0, 1.4, .05, 1], [x - 1.05, y - 1.6, .28, .075, 1]], 9)); });
    Q.push(...smooth([[x + 2.2, -2.05, .28, .075, 1], [x + 2.9, -2.6, 1.0, th, .8], [x + 3.6, -3.2, .7, th, .4], [x + 4.6, -2.6, 0, th, .05], [x + 5.7, -1.7, 0, th, 0]], 14)); L.push(...Q); sheet(pg, x, .02, 2, order + 6);
    tube(L, { g: 2, fast: .5 }); marks.page = order;
    [1.15, -.45, -2.05].forEach((y, i) => tube(smooth([[x - 2.3, y + .05, .3, .10, 1], [x - 2.0, y - .32, .36, .15, 1], [x - 1.45, y + .45, .42, .09, 1]], 14), { g: 2, k: 2, at: order - 9 + i * 5, sides: 12 })); }
  /* 3. it drives the gears */
  { const x = CX(2), gear = (cx, cy, r, n, g, ph, z) => { const O = []; for (let i = 0; i < n; i++) [[-.31, 0], [-.20, 1], [.20, 1], [.31, 0]].forEach(([a, t]) => { const q = (i + a) / n * 6.28318 + ph, d = r + (t ? .52 : -.18); O.push([cx + Math.cos(q) * d, cy + Math.sin(q) * d, z, .19, 1]); });
      const D = []; for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length]; for (let j = 0; j < 6; j++) D.push(a.map((v, q) => mix(v, b[q], j / 6))); } D.push(D[0].slice()); tube(D, { g, k: 1, at: marks['g' + g], cap: false, sides: 12 });
      const C = []; for (let i = 0; i <= 60; i++) { const q = i / 60 * 6.28318; C.push([cx + Math.cos(q) * r * .42, cy + Math.sin(q) * r * .42, z, .24, 1]); } tube(C, { g, k: 1, at: marks['g' + g] + 4, cap: false, sides: 14 });
      for (let i = 0; i < 5; i++) { const q = i / 5 * 6.28318 + ph; tube([0, .25, .5, .75, 1].map(f => { const d = mix(r * .46, r - .22, f); return [cx + Math.cos(q) * d, cy + Math.sin(q) * d, z, .13, 1]; }), { g, k: 1, at: marks['g' + g] + 8, sides: 10 }); } };
    const S = order; marks.g3 = S + 3; marks.g4 = S + 9; gear(x - 1.15, 1.35, 2.35, 10, 3, .1, 0); gear(x + 1.95, -2.05, 1.72, 8, 4, .34, 0);
    const arc = (cx, cy, r, a, b, m) => { const o = []; for (let i = 0; i <= m; i++) { const q = mix(a, b, i / m); o.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r, 1.0, th, 0]); } return o; };
    L = smooth([[x - 5.5, -1.7, 0, th, 0], [x - 4.4, -1.2, .5, th, 0], [x - 3.2, .1, .9, th, 0], [x - 2.55, .75, 1, th, 0]], 14); L = L.concat(arc(x - 1.15, 1.35, 1.52, 3.55, -.95, 44), arc(x + 1.95, -2.05, 1.12, 2.35, 5.9, 40), smooth([[x + 3.0, -2.45, 1, th, 0], [x + 3.7, -.9, .8, th, 0], [x + 4.6, 1.4, .3, th, 0], [x + 5.7, 2.6, 0, th, 0]], 14)); tube(L, { fast: .7 }); marks.gear = order;
    tube(smooth([[x - 3.6, -3.55, .6, .10, 1], [x - 2.75, -4.45, .7, .26, 1], [x - 1.15, -2.35, .8, .12, 1]], 16), { g: 0, k: 2, at: order - 4, sides: 14 }); }
  /* 4. and ends in a bow, tied to the key */
  { const x = CX(3), y = 2.55; L = smooth([[x - 5.5, 2.6, 0, th, 0], [x - 4.2, 3.4, .2, .11, 0], [x - 2.2, 3.3, .4, .14, 0], [x - .3, y + .1, .5, .17, 0], [x + 1.5, y + 1.6, .9, .20, 0], [x + 3.2, y + 1.55, .5, .20, 0], [x + 3.35, y + .35, 0, .20, 0], [x + 1.7, y - .25, .2, .19, 0], [x + .1, y, .75, .19, 0], [x - 1.5, y + 1.55, .1, .20, 0], [x - 3.15, y + 1.75, .2, .20, 0], [x - 3.45, y + .5, .6, .20, 0], [x - 1.8, y - .2, .7, .19, 0], [x - .1, y - .05, .35, .18, 0], [x + 1.0, y - 1.3, .7, .17, 0], [x + 1.75, y - 2.6, .5, .15, 0], [x + 2.6, y - 3.5, .8, .10, 0]], 18); tube(L, { fast: .8, k: 1 }); marks.bow = order;
    tube(smooth([[x - .15, y, .7, .16, 0], [x - 1.1, y - 1.2, .9, .17, 0], [x - 1.7, y - 2.5, .5, .15, 0], [x - 2.7, y - 3.2, .7, .10, 0]], 16), { k: 1, at: order - 6 });
    const ky = -.35, C = []; for (let i = 0; i <= 80; i++) { const q = i / 80 * 6.28318 + 1.57; C.push([x + Math.cos(q) * 1.28, ky + Math.sin(q) * 1.28, 0, .33, 1]); } const at = order - 10; tube(C, { g: 5, k: 3, at, cap: false, sides: 18 });
    tube(smooth([[x, y + .15, .25, .12, 0], [x + .32, y - .9, .55, .12, .5], [x + .1, ky + 1.0, .45, .12, 1], [x, ky + 1.62, -.4, .12, .7], [x - .3, y - .8, -.2, .12, .3], [x, y + .1, .3, .12, 0]], 14), { g: 5, k: 1, at: at - 3 });
    tube([0, .2, .4, .6, .8, 1].map(f => [x, ky - 1.5 - f * 3.7, 0, .30, 1]), { g: 5, k: 3, at: at + 5, sides: 18 }); [[-4.1, 1.15], [-5.0, 1.45]].forEach(([yy, l]) => tube([0, .33, .66, 1].map(f => [x + .1 + l * f, yy, 0, .25, 1]), { g: 5, k: 3, at: at + 8, sides: 14 })); }
  return { marks: [marks.phone + 9, marks.page + 6, marks.gear + 4, order + 2], V: new Float32Array(V), I: new Uint32Array(I), end: order + 2 };
}

const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 P; layout(location=1) in vec3 N; layout(location=2) in vec4 A; /* round, along, when, group */ layout(location=3) in vec2 B; /* moves, colour */
uniform mat4 uVP; uniform vec4 uR[6]; uniform vec3 uC[6]; uniform vec3 uEye; out vec3 vN,vV; out vec4 vA; out float vK,vX;
void main(){ int g=int(A.w+.5); vec4 r=uR[g]*B.x; vec3 c=uC[g],p=P-c,n=N; float a=r.z,s=sin(a),k=cos(a); p.xy=mat2(k,s,-s,k)*p.xy; n.xy=mat2(k,s,-s,k)*n.xy; a=r.y; s=sin(a);k=cos(a); p.xz=mat2(k,-s,s,k)*p.xz; n.xz=mat2(k,-s,s,k)*n.xz; a=r.x; s=sin(a);k=cos(a); p.yz=mat2(k,s,-s,k)*p.yz; n.yz=mat2(k,s,-s,k)*n.yz; p+=c;
  vN=n; vV=uEye-p; vA=A; vK=B.y; vX=p.x; gl_Position=uVP*vec4(p,1.); }`;
const FS = `#version 300 es
precision highp float; in vec3 vN,vV; in vec4 vA; in float vK,vX; uniform float uT,uD,uE; out vec4 o; vec3 opal(float p){return .5+.5*cos(6.2832*(p+vec3(.02,.36,.62)));}
void main(){ if(vA.z>uD)discard; vec3 N=normalize(vN),V=normalize(vV); float nv=max(0.,dot(N,V)),k=max(0.,dot(N,normalize(vec3(-.4,.65,.65)))); float thick=step(.5,vK)*step(vK,1.5)+step(2.5,vK);
  float n=mix(7.,mix(22.,13.,step(2.5,vK)),thick),u=vA.x*n+vA.y*mix(.9,.35,thick),w=fwidth(vA.x)*n+fwidth(vA.y)*.6; w=min(w,1.); float l=abs(fract(u)-.5)*2.; float cov=.30+.62*k+.35*pow(1.-nv,3.); float a=smoothstep(1.-cov-w,1.-cov+w,l); a=mix(a,cov,smoothstep(.35,.9,w));
  if(vK>3.5){ float q=abs(fract(vA.y*6.)-.5)*2.,fw=fwidth(vA.y)*12.; vec3 b=mix(vec3(.10,.09,.25),vec3(.30,.20,.42),.5+vA.y*.07+k*.2); o=vec4(mix(b,b*1.45,smoothstep(.62-fw,.62+fw,q)*.5),1.); return; }
  vec3 op=opal(vA.y*.035+vX*.018+vA.x*.10-uT*.03); vec3 ink=mix(vec3(.77,.94,.88),op*.62+.42,.78),body=mix(vec3(.01,.10,.11),vec3(.04,.27,.27),k);
  if(vK>1.5&&vK<2.5){ ink=vec3(1.,.72,.60); body=vec3(.80,.24,.12)*(.55+.6*k); } if(vK>2.5){ ink=mix(vec3(1.,.88,.62),op*.5+.5,.28); body=mix(vec3(.22,.08,.06),vec3(.62,.29,.13),k); }
  vec3 c=mix(body,ink*(.62+.55*k),a); float pu=fract((vA.z-uT*9.)/46.); float glow=smoothstep(.955,1.,pu)*(1.-thick*.6); c=mix(c,vec3(1.),glow*.6); float edge=smoothstep(uD-1.6,uD,vA.z)*step(uD,uE); c=mix(c,vec3(1.),edge); c+=pow(nv*k,14.)*.35; o=vec4(c,1.); }`;

export function way(cards) {
  const gc = document.createElement('canvas'), gl = gc.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const M = build(), pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); } gl.linkProgram(pr); gl.useProgram(pr); const U = n => gl.getUniformLocation(pr, n), u = { vp: U('uVP'), r: U('uR'), c: U('uC'), e: U('uEye'), t: U('uT'), d: U('uD'), E: U('uE') };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, M.V, gl.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 2, 40]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.STATIC_DRAW); gl.enable(gl.DEPTH_TEST);
  gl.uniform3fv(u.c, new Float32Array([0, 0, 0, .3, 1.6, 0, CX(1), 0, 0, CX(2) - 1.15, 1.35, 0, CX(2) + 1.95, -2.05, 0, CX(3), 2.6, .2]));
  const ctx = cards.map(c => c.getContext('2d'));
  return { end: M.end, marks: M.marks, draw(t, d, mx, my, dpr) {
    cards.forEach((c, k) => { const r = c.getBoundingClientRect(); if (!r.width || r.bottom < -40 || r.top > innerHeight + 40) return; const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } if (gc.width !== w || gc.height !== h) { gc.width = w; gc.height = h; }
      const as = w / h, need = Math.max(6.1, 5 / as), fov = 26 * Math.PI / 180, D = need / Math.tan(fov / 2), e = [CX(k) + mx * 1.6, my * -1.2, D], f = 1 / Math.tan(fov / 2), z = nrm(sub(e, [CX(k), 0, 0])), x = nrm(crs([0, 1, 0], z)), y = crs(z, x), n = 4, far = 90;
      const vm = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1], pm = [f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0], m = new Float32Array(16); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { let s = 0; for (let q = 0; q < 4; q++) s += pm[q * 4 + b] * vm[a * 4 + q]; m[a * 4 + b] = s; }
      const ring = Math.max(0, Math.sin(t * .9)) ** 8 * Math.sin(t * 34) * .05, sp = t * .55;
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.vp, false, m); gl.uniform3fv(u.e, e); gl.uniform1f(u.t, t); gl.uniform1f(u.d, d); gl.uniform1f(u.E, M.end);
      gl.uniform4fv(u.r, new Float32Array([0, 0, 0, 0, Math.sin(t * .7) * .06, Math.sin(t * .5) * .22, ring + Math.sin(t * .6) * .03, 0, Math.sin(t * .43) * .07, Math.sin(t * .55 + 1) * .20, 0, 0, 0, 0, sp, 0, 0, 0, -sp * 10 / 8, 0, Math.sin(t * .8) * .08, Math.sin(t * .62) * .55, Math.sin(t * 1.1) * .10, 0]));
      gl.drawElements(gl.TRIANGLES, M.I.length, gl.UNSIGNED_INT, 0); const g = ctx[k]; g.clearRect(0, 0, w, h); if (dpr * r.width < 1100) { g.globalAlpha = .55; g.filter = `blur(${Math.round(7 * dpr)}px)`; g.drawImage(gc, 0, 0); g.filter = 'none'; g.globalAlpha = 1; } g.drawImage(gc, 0, 0); });
  } };
}
