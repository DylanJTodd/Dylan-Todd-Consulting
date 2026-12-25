/* The thread. It comes in tangled, goes through the gates and leaves as cloth.
   Everything is drawn from lines in plain WebGL2, with no library and no model files. */

/* where a thread is at x. v is its lane, -1 to 1. Shared by the long threads, the cross threads and the dark cloth behind them */
const PATH = `
uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uS; /* time, half width in px, half height in px, smallest line */
uniform float uG[5],uTi; uniform vec4 uM; /* loose, strips, flaws, pictures */
const float H=12.5;
float h1(float n){return fract(sin(n*127.1)*43758.5453);} float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float st(float x,float g){return smoothstep(-.3,2.6,x-g);}
float near(float x){float d=1e3;for(int k=0;k<5;k++)d=min(d,abs(x-uG[k]));return smoothstep(0.,17.,d);}
struct P{vec3 p;float bad;float a;float weave;float pic;float c;};
P thread(float x,float v,float r){
  P o; float t=uS.x, a0=st(x,uG[0]),a1=st(x,uG[1]),a2=st(x,uG[2]),a3=st(x,uG[3]),a4=st(x,uG[4]), n=near(x);
  /* the cloth */
  float s=x*.075-t*.32, th=(.50*sin(x*.031-t*.10+.7)+.16*sin(x*.071+t*.13))*n, w=1.+.22*a4*n, y=v*H*w;
  vec3 p=vec3(x,y*cos(th)+sin(s*.9+v*.7)*1.5*n,y*sin(th)+(sin(s*1.25+v*1.5)*2.9+sin(s*2.6-v*2.1)*.9)*n);
  float bad=0.,al=1.;
  /* after the first gate it is combed, though still loose */
  float lo=max(0.,a0-a2)*uM.x; p.yz+=lo*n*vec2(sin(x*.16+r*40.)*1.5+sin(x*.37+r*90.)*.6,cos(x*.13+r*60.)*3.4);
  /* many tries at once: strips, most of them wrong */
  float q=max(0.,a1-a2)*uM.y; if(q>.001){ float k=floor((v*.5+.5)*7.999), hk=h1(k+3.), pr=clamp((x-uG[1])/max(1.,uG[2]-uG[1]),0.,1.), e=smoothstep(.02,.34,pr)*(1.-smoothstep(.80,.98,pr)); bool good=k>2.5&&k<3.5;
    float vc=(k+.5)/4.-1.; float roll=(hk-.5)*1.5*e*sin(x*.05+k*2.); vec2 loc=vec2((v-vc)*H,0.); loc=mat2(cos(roll),-sin(roll),sin(roll),cos(roll))*loc;
    vec3 sp=vec3(x,vc*H*(1.+.85*e)+loc.x+sin(x*.11+k*1.7+t*.3)*1.1*e,loc.y+(good?.0:(h1(k+9.)-.5)*30.)*e+sin(x*.07+k*3.)*2.*e); if(good)sp.z+=13.*e;
    float fall=good?0.:smoothstep(.45,.95,pr); sp.y-=fall*fall*26.; if(!good){ sp.x+=fall*4.*sin(k); float jag=smoothstep(.2,.4,pr); sp.yz+=jag*vec2(sin(x*1.1+r*50.)*.45,cos(x*.9+r*30.)*.6); }
    p=mix(p,sp,q); bad=good?0.:smoothstep(.26,.44,pr)*q; al*=good?1.:1.-smoothstep(.72,.95,pr)*q; }
  /* mistakes in the cloth, until the check takes them out */
  float f=max(0.,a2-a3)*uM.z; if(f>.001){ vec2 g=vec2((x-t*2.2)/11.,v*2.4+7.),id=floor(g),fr=fract(g)-.5; float on=step(.60,h2(id+3.)); float d=1.-smoothstep(.10,.46,length(fr*vec2(1.,.95))); d*=on*f; p.z+=d*(1.6+2.4*sin(r*70.+x*1.6)); p.y+=d*sin(x*2.1+r*30.)*.9; bad=max(bad,smoothstep(.12,.45,d)); }
  /* the mess it all starts from */
  float c=smoothstep(.8+r*5.,12.+h1(r*71.)*15.,(uG[0]-x)*uTi); if(c>.0){ float r2=h1(r*91.),r3=h1(r*37.+2.),r4=h1(r*53.+7.), z=x*(.75+.5*r2); float b=1.-.35*smoothstep(40.,95.,uG[0]-x);
    vec3 k=vec3(x+12.*sin(z*.19+r3*6.28+t*.06)+4.*sin(z*.37+r*20.), (13.*sin(z*(.10+.08*r)+r*6.28+t*.08*(r2-.5))+7.*sin(z*(.21+.12*r3)+r2*6.28-t*.06)+1.6*sin(z*.47+r4*6.28))*b, (13.*cos(z*(.11+.07*r2)+r4*6.28-t*.07)+7.*sin(z*(.23+.10*r)+r3*6.28)+1.6*cos(z*.43+r*9.))*b);
    p=mix(p,k,c*c*(3.-2.*c)); bad=max(bad,step(.90,h1(r*17.+4.))*c); }
  o.p=p;o.bad=bad;o.a=al;o.weave=a2*(1.-q);o.pic=a4*uM.w*n;o.c=c;return o;
}`;
const THREAD_VS = `#version 300 es
precision highp float; ${PATH}
uniform vec4 uW; /* from, to, count, segments */ uniform vec4 uK; /* thickness, cross threads?, spacing, share that only live in the tangle */ uniform vec4 uQ;
out float vE; out vec4 vC; /* bad, picture, tangle, lane */ out float vA; out float vX; out float vR; out vec2 vN; out float vPx; out float vZ;
void main(){
  float i=float(gl_InstanceID),u=float(gl_VertexID>>1)/uW.w,sd=float(gl_VertexID&1)*2.-1.,r=h1(i+1.),x,v,r1=r; P a,b; float al=1.;
  if(uK.y<.5){ float only=step(uW.z*(1.-uK.w),i); v=only>.5?h1(i*3.3)*2.-1.:(i+.5)/(uW.z*(1.-uK.w))*2.-1.; x=mix(uW.x,uW.y,u); a=thread(x,v,r); b=thread(x+.12,v,r); if(only>.5)al*=smoothstep(.05,.5,a.c); }
  else { x=(floor(uW.x/uK.z)+i)*uK.z; v=u*2.-1.; r1=.5; a=thread(x,v,h1(floor((v*.5+.5)*150.)+1.)); b=thread(x,v+.01,h1(floor((v*.5+.5)*150.)+1.)); a.p.x=mix(a.p.x,x,1.); al*=a.weave*(1.-a.c); r=h1(i+uW.x); }
  vec4 A=uVP*vec4(a.p,1.),B=uVP*vec4(b.p,1.); vec2 s=uS.yz,d=(B.xy/max(B.w,.1)-A.xy/max(A.w,.1))*s; float l=length(d); d=l>1e-5?d/l:vec2(1.,0.);
  float dist=distance(a.p,uEye), px=uK.x*(.65+.7*r)*s.y*1.9/max(A.w,.5); if(a.pic>0.)px*=1.; float wpx=max(px,uS.w);
  al*=a.a*min(1.,px/uS.w+.12)*(1.-smoothstep(85.,140.,dist))*smoothstep(3.,mix(9.,24.,a.c),A.w)*smoothstep(0.,.03,u)*smoothstep(1.,.97,u); if(uK.y>.5)al*=1.;
  gl_Position=A; gl_Position.xy+=vec2(-d.y,d.x)*sd*(wpx+.8)/s*A.w; vE=sd*(wpx+.8)/wpx; vPx=wpx; if(al<.004)gl_Position=vec4(2.,2.,2.,1.);
  vec2 sc=A.xy/max(A.w,.1); al*=mix(uQ.z,1.,smoothstep(uQ.x,uQ.y,uQ.w>.5?-sc.y:sc.x));
  vZ=mix(1.,.16+.84*smoothstep(-24.,17.,a.p.z),a.c*uK.x/uK.x); vA=al; vC=vec4(a.bad,a.pic,a.c,v); vX=x; vR=r; vN=d;
}`;
const OPAL = `vec3 opal(float p){return .5+.5*cos(6.2832*(p+vec3(.02,.36,.62)));}`;
const THREAD_FS = `#version 300 es
precision highp float; in float vE; in vec4 vC; in float vA; in float vX; in float vR; in vec2 vN; in float vPx; in float vZ; out vec4 o;
uniform vec3 uInk,uBad,uMess; uniform vec4 uL; /* time, daylight, brightness, soft glow pass */ uniform vec4 uKf; uniform sampler2D uT; uniform vec4 uP; ${OPAL}
void main(){
  float e=abs(vE); float t=uL.x;
  vec3 op=opal(vC.w*.26+vX*.0085+vR*.10-t*.015+.10); vec3 lite=mix(uInk,op*.55+.45,.62),deep=mix(uInk,pow(op,vec3(1.3))*.62,.50); vec3 c=mix(lite,deep,uL.y);
  c=mix(c,mix(uMess,c,.35)*(.42+.62*vR),vC.z*.92);
  if(vC.y>.01){ vec2 q=vec2((vX-uP.x)/uP.y,.5-vC.w*.5); float id=floor(q.x),fx=(fract(q.x)-.06)/.88; if(id>=0.&&id<4.&&fx>0.&&fx<1.){ vec3 im=texture(uT,vec2((id+fx)*.25,q.y)).rgb; c=mix(c,im*1.25+.06,vC.y*smoothstep(0.,.02,fx)*smoothstep(1.,.98,fx)); } }
  c=mix(c,uBad,vC.x); c*=vZ;
  float pu=fract(vX*.011-t*(.05+.05*vR)+vR); float pulse=step(.55,fract(vR*7.3))*smoothstep(.972,1.,pu)*smoothstep(1.,.998,pu)*(1.-uKf.y)*(1.-.7*vC.z);
  if(uL.w>.5){ float g=exp(-e*e*3.2); o=vec4(mix(c,vec3(1.),pulse*.4),g*vA*uL.z*(.045+.35*pulse+.09*vC.x)*mix(1.,.10*vZ,vC.z)); return; }
  float n=sqrt(max(0.,1.-e*e)); float thick=smoothstep(1.2,3.,vPx); float side=vE*sign(vN.x+.001); float lit=mix(1.,.38+.62*n+.45*pow(max(0.,n*.8+side*.45),6.),thick);
  c=c*lit*uL.z; c=mix(c,mix(vec3(1.),uInk,uL.y),pulse*.8);
  float a=vA*(1.-smoothstep(1.-.8/vPx,1.+.4/vPx,e)); a*=uKf.y>.5?.62:1.; o=vec4(c,a);
}`;
const CLOTH_VS = `#version 300 es
precision highp float; ${PATH}
uniform vec4 uW; uniform vec4 uQ; out vec4 vC; out float vX; out vec3 vN; out vec3 vV; out float vA; out float vq;
void main(){ float cx=float(gl_VertexID>>1)/uW.w,j=float(gl_InstanceID)+float(gl_VertexID&1); float x=mix(uW.x,uW.y,cx),v=j/uW.z*2.-1.; float r=.5; P a=thread(x,v,r),b=thread(x+.4,v,r),c=thread(x,v+(v>.9?-.03:.03),r); vec3 n=normalize(cross(b.p-a.p,(c.p-a.p)*(v>.9?-1.:1.)));
  vN=n; vV=uEye-a.p; gl_Position=uVP*vec4(a.p,1.); gl_Position.z+=.0009*gl_Position.w; vC=vec4(a.bad,a.pic,a.c,v); vX=x; vec2 sc=gl_Position.xy/max(gl_Position.w,.1); vq=mix(uQ.z,1.,smoothstep(uQ.x,uQ.y,uQ.w>.5?-sc.y:sc.x));
  vA=a.weave*(1.-a.c)*a.a*(1.-smoothstep(90.,140.,length(vV))); }`;
const CLOTH_FS = `#version 300 es
precision highp float; in vec4 vC; in float vX; in vec3 vN; in vec3 vV; in float vA; in float vq; out vec4 o; uniform vec3 uGround,uInk,uBad; uniform vec4 uL; uniform sampler2D uT; uniform vec4 uP; ${OPAL}
void main(){ vec3 N=normalize(vN),V=normalize(vV); float f=1.-abs(dot(N,V)),k=abs(dot(N,normalize(vec3(-.35,.75,.55)))); vec3 op=opal(vC.w*.26+vX*.0085-uL.x*.015+.10+f*.35);
  vec3 c=mix(uGround*(.55+.6*k),op*(.32+.30*k),.26+.34*f); vec3 d=mix(uGround*(.86+.16*k),op*.6+.4,.20+.30*f); c=mix(c,d,uL.y);
  if(vC.y>.01){ vec2 q=vec2((vX-uP.x)/uP.y,.5-vC.w*.5); float id=floor(q.x),fx=(fract(q.x)-.06)/.88; if(id>=0.&&id<4.&&fx>0.&&fx<1.){ vec3 im=texture(uT,vec2((id+fx)*.25,q.y)).rgb; c=mix(c,im*(.72+.35*k),vC.y); } }
  c=mix(c,uBad*.5,vC.x*.5); o=vec4(c,vA*.95*smoothstep(uL.w,1.,vq)); if(o.a<.02)discard; }`;
const GATE_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform vec3 uEye; uniform vec4 uB; /* x, half height, half depth, thickness */ uniform vec4 uQ; out float vq; out vec3 vN; out vec3 vV; out vec2 vU;
void main(){ float seg=120.,ring=14.; float i=float(gl_VertexID>>1)/ring,s=(float(gl_InstanceID)+float(gl_VertexID&1))/seg; float a=s*6.28318; float e=.22; vec2 c=vec2(cos(a),sin(a)); vec2 q=sign(c)*pow(abs(c),vec2(e))*vec2(uB.y,uB.z);
  float a2=a+.01; vec2 c2=vec2(cos(a2),sin(a2)); vec2 q2=sign(c2)*pow(abs(c2),vec2(e))*vec2(uB.y,uB.z); vec2 d=normalize(q2-q+1e-5),n=vec2(d.y,-d.x); float b=i*6.28318; vec3 N=vec3(cos(b),n*sin(b)); vec3 p=vec3(uB.x,q)+N*vec3(uB.w*1.25,uB.w,uB.w);
  vN=N; vV=uEye-p; vU=vec2(i,s); gl_Position=uVP*vec4(p,1.); vec2 sc=gl_Position.xy/max(gl_Position.w,.1); vq=mix(uQ.z,1.,smoothstep(uQ.x,uQ.y,uQ.w>.5?-sc.y:sc.x)); }`;
const GATE_FS = `#version 300 es
precision highp float; in float vq; in vec3 vN; in vec3 vV; in vec2 vU; out vec4 o; uniform vec3 uGround,uInk; uniform vec4 uL; uniform float uOn;
void main(){ vec3 N=normalize(vN),V=normalize(vV); float nv=max(0.,dot(N,V)),k=max(0.,dot(N,normalize(vec3(-.45,.6,.65)))); float w=fwidth(vU.x*26.); float l=abs(fract(vU.x*26.)-.5)*2.; float cov=.18+.72*pow(k,1.1)+.35*pow(1.-nv,3.); float a=smoothstep(1.-cov-w,1.-cov+w,l); a=mix(a,cov,smoothstep(.5,1.1,w));
  vec3 body=mix(vec3(.02,.17,.16),vec3(.05,.36,.33),k),ink=mix(vec3(.55,.90,.80),vec3(.93,1.,.97),k); vec3 c=mix(body,ink,a); float d=length(vV); o=vec4(c,uOn*(1.-smoothstep(100.,150.,d))*smoothstep(3.,10.,d)*vq); }`;
const SKY_VS = `#version 300 es
out vec2 p; void main(){ vec2 q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); p=q; gl_Position=vec4(q,.9999,1.); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform vec3 uA,uB,uC,uGl; uniform vec4 uZ; /* glow x, y, size, strength */ uniform vec4 uY; /* aspect, stars, turn, flat */
float h(vec2 a){return fract(sin(dot(a,vec2(41.3,289.1)))*43758.5453);}
void main(){ float y=p.y*.5+.5; vec3 c=mix(uC,uB,smoothstep(0.,.46,y)); c=mix(c,uA,smoothstep(.40,1.,y)); vec2 d=(p-uZ.xy)*vec2(uY.x,1.); c=mix(c,uGl,uZ.w*exp(-dot(d,d)/(uZ.z*uZ.z)));
  if(uY.y>0.){ vec2 g=(p*vec2(uY.x,1.)+vec2(uY.z,0.))*34.,i=floor(g),f=fract(g)-.5; float r=h(i); vec2 q=f-(vec2(h(i+7.),h(i+3.))-.5)*.7; float s=step(.90,r)*smoothstep(.055+.05*h(i+1.),0.,length(q)); c+=s*uY.y*(.25+.6*h(i+5.))*smoothstep(.25,.8,y); }
  c+=(h(gl_FragCoord.xy)-.5)/255.*1.6; o=vec4(mix(c,uB,uY.w),1.); }`;

export const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(f, as, n, z) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]); },
  look(e, c, u) { const z = nrm(sub(e, c)), x = nrm(crs(u, z)), y = crs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); },
  at(m, v) { const o = []; for (let r = 0; r < 4; r++) o.push(m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r]); return o; }
};
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function engine(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  const TH = prog(THREAD_VS, THREAD_FS), CL = prog(CLOTH_VS, CLOTH_FS), GA = prog(GATE_VS, GATE_FS), SK = prog(SKY_VS, SKY_FS), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 60, 58, 255]));
  let W = 1, Hh = 1, dpr = 1, cam = null, pics = false;
  const E = {
    gl, get w() { return W; }, get h() { return Hh; },
    size(w, h, d) { dpr = d; W = Math.max(1, Math.round(w * d)); Hh = Math.max(1, Math.round(h * d)); if (canvas.width !== W || canvas.height !== Hh) { canvas.width = W; canvas.height = Hh; } gl.viewport(0, 0, W, Hh); },
    picture(img) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); pics = true; },
    camera(eye, to, fov, sh, up) { const P = M4.persp(fov * Math.PI / 180, W / Hh, 1, 500), v = M4.mul(P, M4.look(eye, to, up || [0, 1, 0])); const S = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, sh ? sh[0] : 0, sh ? sh[1] : 0, 0, 1]); cam = { vp: M4.mul(S, v), eye, fov, sh: sh || [0, 0], to }; },
    toPx(p) { const q = M4.at(cam.vp, p); return [(q[0] / q[3] * .5 + .5) * W / dpr, (.5 - q[1] / q[3] * .5) * Hh / dpr, q[3]]; },
    /* o: gates[5], t, sky {a,b,c,glow,at,size,k,stars,flat}, day 0..1, ink, bad, mess, ground, quiet, amount [loose, strips, flaws, pictures], n, span [from, to], pic [x, width], show (how many gates), bright */
    draw(o) {
      const z = o.sky, t = o.t, as = W / Hh; gl.bindVertexArray(vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(SK.p); let u = SK.u; gl.uniform3fv(u.uA, z.a); gl.uniform3fv(u.uB, z.b); gl.uniform3fv(u.uC, z.c); gl.uniform3fv(u.uGl, z.glow); gl.uniform4f(u.uZ, z.at[0], z.at[1], z.size, z.k); gl.uniform4f(u.uY, as, z.stars || 0, z.turn || 0, z.flat || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const path = u => { gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform4f(u.uS, t, W / 2, Hh / 2, .62 * dpr); gl.uniform1fv(u.uG, o.gates); gl.uniform1f(u.uTi, o.tight || 1); const m = o.amount; gl.uniform4f(u.uM, m[0], m[1], m[2], pics ? m[3] : 0); gl.uniform4f(u.uQ, ...(o.quiet || [-2, -1.9, 1, 0])); }, look = u => { gl.uniform3fv(u.uInk, o.ink); gl.uniform3fv(u.uBad, o.bad); gl.uniform4f(u.uP, o.pic[0], o.pic[1], 0, 0); gl.uniform1i(u.uT, 0); };
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); const [x0, x1] = o.span, len = x1 - x0;
      /* gates */
      gl.useProgram(GA.p); u = GA.u; gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniform3fv(u.uEye, cam.eye); gl.uniform4f(u.uQ, ...(o.quiet || [-2, -1.9, 1, 0])); for (let k = 0; k < 5; k++) { if (k && Math.abs(o.gates[k] - o.gates[k - 1]) < .8) continue; if (o.gates[k] < x0 || o.gates[k] > x1) continue; gl.uniform4f(u.uB, o.gates[k], o.frame ? o.frame[0] : 18.5, o.frame ? o.frame[1] : 11, .8); gl.uniform1f(u.uOn, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 30, 120); }
      /* the cloth, dark, so that threads behind it stay behind it */
      gl.useProgram(CL.p); u = CL.u; path(u); look(u); gl.uniform3fv(u.uGround, o.ground); gl.uniform4f(u.uL, t, o.day, 1, (o.quiet || [0, 0, 0])[2] * .98); const cs = Math.min(420, Math.round(len * 1.6)); gl.uniform4f(u.uW, x0, x1, 40, cs); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, cs * 2 + 2, 40);
      /* the threads */
      gl.depthMask(false); gl.useProgram(TH.p); u = TH.u; path(u); look(u); gl.uniform3fv(u.uMess, o.mess); const seg = Math.min(640, Math.round(len * (o.fine || 2.4))), n = o.n || 230, thick = o.thick || .085;
      const warp = (glow, k) => { gl.uniform4f(u.uL, t, o.day, o.bright || 1, glow); gl.uniform4f(u.uKf, 0, 0, 0, 0); gl.uniform4f(u.uK, thick * k, 0, 0, .34); gl.uniform4f(u.uW, x0, x1, n, seg); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, seg * 2 + 2, n); };
      if (x1 > o.gates[2]) { const sp = o.gap || .42, from = Math.max(x0, o.gates[2]), c = Math.min(700, Math.ceil((x1 - from) / sp)); gl.uniform4f(u.uL, t, o.day, o.bright || 1, 0); gl.uniform4f(u.uKf, 0, 1, 0, 0); gl.uniform4f(u.uK, thick * .8, 1, sp, 0); gl.uniform4f(u.uW, from, x1, c, 64); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 130, c); }
      warp(0, 1); if (o.day < .6 && !o.noGlow) { gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE); warp(1, 7); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); }
      gl.depthMask(true);
    }
  };
  return E;
}
