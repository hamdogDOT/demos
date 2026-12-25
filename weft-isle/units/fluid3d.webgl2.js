var he={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},G={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},ae=1024;var de=48,me=256,Se=1<<20,xe=(e,i)=>e+i>>>2,Le=ae*32,Be=ae*4,Oe=me*de,ye=class{constructor(e,i,o){this.u32=e,this.word=i,this.ids=o}bytes=0;#t=[];#a=0;#r=!1;add(e,i){(this.u32[this.word>>>2]&256)===0&&this.#o(i),this.#t.push({id:e,e:i}),this.#r=!0}remove(e){let i=this.#t.findIndex(o=>o.e===e);i>=0&&this.#t.splice(i,1),this.#l(e)}hold(e){if(!(e.held||e.failed))try{this.#o(e)}catch(i){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",i)}}#o(e){if(!e.held){try{e.fill()}catch(i){throw e.drop(),i}e.held=!0,this.bytes+=e.poolBytes}}#l(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#a&&!this.#r)return;this.#a=e,this.#r=!1;let i=e&255,o=this.ids>>>2,l=!1;for(let{id:s,e:v}of this.#t){let t=!1;for(let r=0;r<i;r++)this.u32[o+r]===s&&(t=!0);if(t)this.#l(v),v.failed=!1;else if(!v.held&&!v.failed){if(l||(e&256)!==0){this.#r=!0;continue}this.hold(v),l=!0}}}},B=8,M=2,L=.9,H=.65,J=1,we=4*J*J,ee=.5,le=.01,O=.001,be=.1,pe=1/(B*4/3*Math.PI*H**3),X=8,V=4,A=4+2*X,j=A+2*V,R=j+2*V,Z=R+1,te=256,ne=64,ge=65535*ne,ze=256,W=8,$e=768,S=1/120;function Ee(e,i,o=3){let l=new DataView(e.buffer,e.byteOffset,e.byteLength),s=8;if(e.byteLength<s+328||l.getUint16(0,!0)!==19799||l.getUint16(2,!0)!==1||l.getUint32(4,!0)!==e.byteLength)return null;let v=f=>l.getUint32(s+f,!0),t=(f,y)=>Array.from({length:y},(p,D)=>l.getFloat32(s+f+4*D,!0)),r=8*o+(i?4:0),d=v(136+r),u=v(12),n=t(0,3),a=t(24,3),[h,m]=[t(20,1)[0],t(36,1)[0]],g=Array.from({length:Math.min(u,4)},(f,y)=>t(40+24*y,6));if(d===0)return 0;let z=t(200+r,1)[0],b=[0,4,8].map(f=>v(232+3*r+f)),c=b[0]*b[1]*b[2];if(d<1024||d>65536||u>4||!(m>0)||!(h>=0)||!n.every(f=>f>0)||!(Math.abs(z**3*d/(B*m)-1)<.001)||!(c<=ge)||!b.every((f,y)=>f<=ze&&f>=2+2*M&&(f-2*M)*z>.9999*n[y])||![h,...a].every(Number.isFinite)||!g.every(f=>[0,1,2].every(y=>f[y]>=0&&f[y+3]>f[y]&&f[y+3]<=n[y])))return null;let x=v(168+r);return x!==0&&(x<s+328||x+Math.ceil(c/8)>e.byteLength)?null:{cell:z,dim:b,cells:c,tiles:Math.ceil(Math.sqrt(b[2]*b[1]/b[0])),count:d-d%ne,volume:m,viscosity:h,absorb:a,boxes:g,solid:Me(b,x===0?null:e.subarray(x))}}function Me(e,i){let[o,l,s]=e,v=o*l*s,t=new Uint8Array(Math.ceil(v/4)*4),r=[1,o,o*l],d=(u,n)=>u>=M&&u<n-M;for(let u=0,n=0;u<s;u++)for(let a=0;a<l;a++)for(let h=0;h<o;h++,n++)(!d(h,o)||!d(a,l)||!d(u,s)||i!==null&&(i[n>>3]>>(n&7)&1)!==0)&&(t[n]=64);for(let u=0;u<v;u++)for(let n=0;n<6;n++){let a=u+(n%2===0?-1:1)*r[n>>1];(a<0||a>=v||(t[a]&64)!==0)&&(t[u]|=1<<n)}return t}function _e(e,i){let o=new Float32Array(e.count*i),l=e.boxes.reduce((u,n)=>u+(n[3]-n[0])*(n[4]-n[1])*(n[5]-n[2]),0),s=1,v=0,t=0,r=0,d=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/42949672960-.05);e.boxes.forEach((u,n)=>{let a=[0,1,2].map(x=>(u[x+3]-u[x])/e.cell),h=v;t+=a[0]*a[1]*a[2]*B;let m=n===e.boxes.length-1&&l>.999*e.volume?e.count:Math.min(Math.round(t),e.count),g=m-h,z=Math.max(Math.round(a[0]*2),1),b=Math.max(Math.round(a[2]*2),1),c=Math.ceil(g/(z*b));for(;v<m;v++){let x=v-h,f=[x%z,Math.floor(x/(z*b)),Math.floor(x/z)%b],y=[z,c,b];for(let p=0;p<3;p++)o[r*i+p]=Math.min(Math.max(M+u[p]/e.cell+(f[p]+.5)/y[p]*a[p]+d(),M+O),e.dim[p]-M-O);(e.solid[Math.floor(o[r*i])+e.dim[0]*(Math.floor(o[r*i+1])+e.dim[1]*Math.floor(o[r*i+2]))]&64)===0&&(o[r++*i+3]=B)}});for(let u=r;u<e.count;u++)o.fill(M+O,u*i,u*i+3);return{a:o,live:r}}var Te=class{constructor(e,i,o,l){this.off=i,this.stats=o,this.fr=l,this.#a=new Uint32Array(e.buffer),this.#r=new Float32Array(e.buffer),this.#o=new ye(this.#a,i+4,i+16),this.#l=this.#a[i>>>2]}u=new Float32Array(4*Z);#t=new Map;#a;#r;#o;#l;#i(e,i){return this.off+$e*(1+e)+i>>>2}#e(e,i){return this.#a[this.#i(e,i)]}#n(e){return(this.#e(e,36)&1)!==0?this.#t.get(this.#e(e,28)):void 0}frame(e){let i=this.stats,o=this.#a[this.off>>>2],l=o!==this.#l;this.#l=o,i.steps=i.draws=i.skipped=0,this.#o.frame();for(let s=0;s<W;s++){let v=this.#e(s,28),t=l?Math.min(this.#e(s,40),4):0;if(v===0||t===0&&(this.#e(s,36)&1)===0)continue;let r=this.#t.get(v);if(r!==void 0&&this.#o.hold(r),r===void 0||!r.held){i.skipped++;continue}let d=this.#e(s,32);r.epoch!==d&&(r.epoch=d,r.first=r.start()%r.water.count,r.due.fill(0)),this.#s(s,r.water),e(r,t,this.#e(s,44)>0,this.#c(s,r,t)),i.steps+=t}i.totalSteps+=i.steps,i.bytes=this.#o.bytes}#s(e,i){let o=this.u,l=this.#r,s=1/i.cell,v=this.#i(e,16),t=this.#i(e,0),r=this.#i(e,48),d=this.#i(e,176);for(let a=0;a<3;a++)o[a]=i.dim[a],o[4+a]=l[v+a]*S*S*s,o[8+a]=l[t+a]-M*i.cell,o[12+a]=i.absorb[a]*pe;o[3]=i.viscosity*S*s*s,o[7]=1-l[this.#i(e,12)],o[11]=i.cell,o[15]=i.tiles;let u=this.#e(e,44);for(let a=0;a<8;a++)for(let h=0;h<4;h++){let m=4*a+h,g=a<u?s:0;o[16+m]=l[r+m]*g+(h<3?M:0),o[48+m]=l[d+m]*g*S}o[4*(4+X)+3]=1-(l[this.#i(e,304)]+be)*S;let n=this.#i(e,448);for(let a=0;a<2*V;a+=2){for(let h=0;h<3;h++)o[4*(j+a)+h]=l[n+4*a+h]*s+M,o[4*(j+a)+4+h]=i.cell/l[n+4*a+4+h];o[4*(j+a)+3]=l[n+4*a+3]}o[4*R+1]=i.count,o[4*R+2]=Math.min(this.#e(e,312),V)}#c(e,i,o){let l=this.u,s=this.#r,v=i.water,t=1/v.cell,r=this.#i(e,320),d=this.#e(e,308),u=0;for(let n=0;n<V;n++){let a=r+8*n,h=4*(A+2*n),m=n<d?s[a+3]*S*t*t*t:0,g=0;for(let c=0;c<3;c++)l[h+c]=s[a+c]*t+M,l[h+4+c]=s[a+4+c]*S*t,g+=l[h+4+c]**2;if(g=Math.sqrt(g),g>L)for(let c=4;c<7;c++)l[h+c]*=L/g;l[h+3]=Math.sqrt(m/(Math.PI*Math.min(g,L)+1e-9));let z=m>0?i.due[n]+m*B*o:0,b=Math.min(Math.floor(z),v.count-u);i.due[n]=z-Math.floor(z),l[h+7]=u+=b}return l[4*R]=i.first,l[4*R+3]=o,i.first=(i.first+u)%v.count,u}scan(e){let{fr:i}=this,o=this.#r,l=i.base+i.u32[xe(i.desc,80)]+64>>>2,s=0,v=1/0,t=0;for(let r=0;r<W;r++){let d=this.#n(r);if(d===void 0)continue;let u=this.#i(r,0),n=0;for(let a=0;a<3;a++){let h=o[l+a]-o[u+a],m=h-Math.min(Math.max(h,0),(d.water.dim[a]-2*M)*d.water.cell);n+=m*m}s++,v=Math.min(v,n),t=Math.max(t,2*H*d.water.cell)}return e.near=Math.sqrt(v),e.smooth=t,s}draw(e,i){for(let o=0;o<W;o++){let l=this.#n(o);l===void 0||!l.held||l.epoch!==this.#e(o,32)||(i(e,l),this.stats.draws++)}}add(e,i){this.#o.add(e,i),this.#t.set(e,i),this.stats.waters++;let o=!1;return{bytes:i.poolBytes,destroy:()=>{o||(o=!0,this.#t.get(e)===i&&this.#t.delete(e),this.stats.waters--,this.#o.remove(i))}}}},E=e=>Number.isInteger(e)?e.toFixed(1):String(e),ie=E(M+O),re=["3242174889u","2447445415u"],se=e=>`${e}(0.0, 1.0, 0.0), ${e}(1.0, 0.0, 0.0)`,N=()=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 u[${Z}];
uniform highp usampler2D t4;
#define N u[0].xyz
ivec2 tile(int z) { int t = int(u[3].w); return ivec2(z % t, z / t) * ivec2(N); }
`,Y=()=>`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,ce="ivec2(i & 255, i >> 8)",ue=()=>`int byte(ivec3 c) { return int(texelFetch(t4, c.xy + tile(c.z), 0).r); }
vec3 low(int m) { return vec3((ivec3(m) >> ivec3(0, 2, 4)) & 1); }
`,fe=`void fold(vec2 t, vec2 f, vec2 l, vec2 h, out vec2 P, out vec2 M, out vec2 D, out vec2 E) {
  vec2 d = t - f, e = 1.5 - abs(d), a = max(-t, 0.0), b = max(t, 0.0), c = 1.0 - a - b;
  vec2 w = mix(0.5 * e * e, 0.75 - d * d, c) * (1.0 - a * l - b * h), x = 0.5 * (0.5 - f) * (0.5 - f) * c * l, y = 0.5 * (0.5 + f) * (0.5 + f) * c * h;
  P = w + x + y;
  M = w - x - y;
  x *= -1.0 - f;
  y *= 1.0 - f;
  D = w * d + x + y;
  E = w * d - x - y;
}
`,Fe=()=>`${N()}${ue()}${fe}uniform sampler2D t0;
uniform sampler2D t1;
uniform sampler2D t2;
uniform sampler2D t3;
uniform vec2 size;
flat out vec2 f;
flat out ivec2 org;
flat out vec4 m0;
flat out vec3 ax;
flat out vec3 ay;
flat out vec4 s;
void main() {
  int i = gl_VertexID;
  ivec2 at = ${ce};
  vec4 a = texelFetch(t0, at, 0), b = texelFetch(t1, at, 0), c = texelFetch(t2, at, 0), d = texelFetch(t3, at, 0);
  mat3 C = mat3(c.xyz, d.xyz, vec3(c.w, d.w, b.w));
  mat3 A = C + mat3(${E(we)} * max(a.w - ${E(B)}, 0.0) / max(a.w, ${E(le)})) - 4.0 * u[0].w * (C + transpose(C));
  vec3 mid = floor(a.xyz), r = a.xyz - mid - 0.5;
  int m = byte(ivec3(mid));
  vec3 l = low(m), h = low(m >> 1);
  vec2 P, M, D, E;
  fold(vec2(gl_InstanceID - 1), r.zz, l.zz, h.zz, P, M, D, E);
  vec3 w = vec3(P.x, P.x, M.x);
  f = r.xy;
  s = vec4(l.xy, h.xy);
  org = ivec2(mid.xy) - 1 + tile(int(mid.z) - 1 + gl_InstanceID);
  m0 = vec4(w * b.xyz + vec3(D.x, D.x, E.x) * A[2], P.x);
  ax = w * A[0];
  ay = w * A[1];
  gl_PointSize = 3.0;
  gl_Position = vec4((vec2(org) + 1.5) / size * 2.0 - 1.0, 2.0 - 2.0 * sign(a.w), 1.0);
}`,Ae=()=>`#version 300 es
precision highp float;
precision highp int;
flat in vec2 f;
flat in ivec2 org;
flat in vec4 m0;
flat in vec3 ax;
flat in vec3 ay;
flat in vec4 s;
out vec4 o;
${fe}void main() {
  vec2 P, M, D, E;
  fold(vec2(ivec2(gl_FragCoord.xy) - org) - 1.0, f, s.xy, s.zw, P, M, D, E);
  vec3 x = vec3(M.x, P.x, P.x), y = vec3(P.y, M.y, P.y);
  o = vec4(x * y * m0.xyz + vec3(E.x, D.x, D.x) * y * ax + x * vec3(D.y, E.y, D.y) * ay, P.x * P.y * m0.w);
}`,oe=e=>`${N()}uniform sampler2D t0;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 q = texelFetch(t0, p, 0);
  vec3 v = q.xyz / max(q.w, 1e-6) * u[${4+X}].w + u[1].xyz;
${e?`  ivec2 t = p / ivec2(N);
  vec3 c = vec3(p - t * ivec2(N), t.y * int(u[3].w) + t.x) + 0.5;
  for (int i = 4; i < ${4+X}; i++) {
    vec3 d = c - u[i].xyz;
    v = mix(v, u[i + ${X}].xyz, float(dot(d, d) < u[i].w * u[i].w));
  }
`:""}  o = vec4(clamp(v, -${E(L)}, ${E(L)}), q.w);
}`,De=()=>`${N()}${ue()}uniform sampler2D t0;
uniform sampler2D t1;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
layout(location = 3) out vec4 o3;
void main() {
  vec4 p = texelFetch(t1, ivec2(gl_FragCoord.xy), 0);
  vec3 x = p.xyz, mid = floor(x), f = x - mid - 0.5;
  ivec3 b = ivec3(mid);
  int m = byte(b);
  vec3 l = low(m), h = low(m >> 1), T[3] = vec3[3](1.0 - 2.0 * l, vec3(1.0), 1.0 - 2.0 * h);
  ivec3 R[3] = ivec3[3](ivec3(l) - 1, ivec3(0), 1 - ivec3(h));
  vec3 w[3] = vec3[3](0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f));
  vec4 s = vec4(0.0);
  mat3 C = mat3(0.0);
  for (int k = 0; k < 3; k++) {
    ivec2 t = b.xy + tile(b.z + R[k].z);
    for (int j = 0; j < 3; j++) for (int i = 0; i < 3; i++) {
      vec4 q = w[i].x * w[j].y * w[k].z * vec4(T[i].x, T[j].y, T[k].z, 1.0) * texelFetch(t0, t + ivec2(R[i].x, R[j].y), 0);
      vec3 d = 4.0 * (vec3(i, j, k) - 1.0 - f);
      s += q;
      C += mat3(q.xyz * d.x, q.xyz * d.y, q.xyz * d.z);
    }
  }
  vec3 v = clamp(s.xyz, -${E(L)}, ${E(L)});
  float rho = s.w * (1.0 - clamp(C[0].x + C[1].y + C[2].z, -${E(ee)}, ${E(ee)}));
  vec3 to = clamp(x + v, mid + mix(vec3(-1.0), vec3(${E(O)}), l), mid + mix(vec3(2.0), vec3(${E(1-O)}), h)), e = abs(to - x);
  float ex = step(max(e.y, e.z), e.x), ey = (1.0 - ex) * step(e.z, e.y), on = sign(p.w) * float(1 - ((m >> 6) & 1));
  vec3 n = x + (to - x) * mix(vec3(1.0), vec3(ex, ey, 1.0 - ex - ey), float((byte(ivec3(to)) >> 6) & 1));
  for (int i = ${j}; i < ${j} + 2 * int(u[${R}].z); i += 2) {
    vec3 q = abs((n - u[i].xyz) * u[i + 1].xyz);
    on *= step(1.0, mix(max(q.x, max(q.y, q.z)), length(q), u[i].w));
  }
  o0 = vec4(n, on * max(rho, ${E(le)}));
  o1 = vec4(v, C[2].z);
  o2 = vec4(C[0], C[2].x);
  o3 = vec4(C[1], C[2].y);
}`,Pe=()=>`${N()}uniform sampler2D t0;
flat out vec3 x;
flat out vec3 v;
bool swims(uint i) { return texelFetch(t0, ivec2(i & 255u, i >> 8), 0).w > 0.0; }
void main() {
  float j = float(gl_VertexID), a = step(u[${A+1}].w, j), b = step(u[${A+3}].w, j), c = step(u[${A+5}].w, j);
  int i = ${A} + 2 * int(a + b + c);
  float first = max(a * u[${A+1}].w, max(b * u[${A+3}].w, c * u[${A+5}].w)), size = u[${R}].y;
  v = u[i + 1].xyz;
  vec3 z = v / max(length(v), 1e-9), y = normalize(cross(mix(${se("vec3")}, step(0.99, abs(z.y))), z));
  uint all = uint(size), n = uint(u[${A+7}].w), own = all / n, by = (own + ${te-1}u) / ${te}u, from = uint(u[${R}].x), me = uint(gl_VertexID), k = (from + me) % all, to = k;
  for (uint q = 1u; q * by < own && swims(to); q++) to = (from + q * by * n + (me + q) % n) % all;
  if (swims(to)) to = k;
  float r = u[i].w * sqrt(float(k * ${re[0]}) / 4294967296.0), t = float(k * ${re[1]}) / 4294967296.0 * 6.2831853;
  vec3 p = u[i].xyz + (y * cos(t) + cross(z, y) * sin(t)) * r + v * ((j - first + 0.5) / (u[i + 1].w - first) * u[${R}].w);
  x = clamp(p, vec3(${ie}), N - ${ie});
  gl_PointSize = 1.0;
  gl_Position = vec4((vec2(to & 255u, to >> 8) + 0.5) / vec2(256.0, ceil(size / 256.0)) * 2.0 - 1.0, 0.0, 1.0);
}`,Ie=()=>`#version 300 es
precision highp float;
flat in vec3 x;
flat in vec3 v;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
layout(location = 3) out vec4 o3;
void main() { o0 = vec4(x, ${E(B)}); o1 = vec4(v, 0.0); o2 = o3 = vec4(0.0); }`,Re=e=>`${N()}${e}
layout(std140) uniform Frame { FrameUniforms frame; };
uniform sampler2D t0;
uniform sampler2D t1;
out vec2 v_uv;
flat out vec2 v_ball;
void main() {
  int i = gl_InstanceID;
  ivec2 at = ${ce};
  v_uv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec4 a = texelFetch(t0, at, 0);
  vec3 p = u[2].xyz + (a.xyz - texelFetch(t1, at, 0).xyz * u[1].w) * u[2].w;
  float r = ${E(H)} * u[2].w * sign(a.w);
  vec3 z = normalize(frame.camera_pos - p), x = normalize(cross(mix(${se("vec3")}, step(0.99, abs(z.y))), z));
  v_ball = vec2((frame.view_proj * vec4(p, 1.0)).w, r);
  gl_Position = frame.view_proj * vec4(p + (x * v_uv.x + cross(z, x) * v_uv.y) * r, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,Ue=e=>`${N()}${e}
in vec2 v_uv;
flat in vec2 v_ball;
out vec4 o;
void main() { o = liquid_splat(gl_FragCoord.xy, v_uv, u[3].xyz, v_ball); }`,P=4,I=256;function Ce(e,i,o,l,s,v){let{gl:t,st:r}=e,d=new Float32Array(4);if(!e.graph.supports("rgba32f"))return"EXT_color_buffer_float";t.getExtension("EXT_float_blend")===null&&(v=!0);let u=new Te(i,o,l,e.frame),n,a=null,h=async()=>{n=(await e.compileAsync([[Fe(),Ae()],[Y(),oe(!1)],[Y(),oe(!0)],[Y(),De()],[Re(e.structs),Ue(s.splat)],[Pe(),Ie()]])).map((c,x)=>{let f=y=>t.getUniformLocation(c,y);r.useProgram(c);for(let y=0;y<5;y++)t.uniform1i(f(`t${y}`),P+y);return x===4&&(t.uniformBlockBinding(c,t.getUniformBlockIndex(c,"Frame"),0),s.program(c)),{p:c,u:f("u"),size:f("size"),k:f("u_li_k")}})},m=(c,x,f,y,p)=>{r.useProgram(c.p),r.bindFramebuffer(x),r.viewport(0,0,f,y),p&&t.uniform4fv(c.u,u.u)},g=(c,x,f,y)=>{if(c.u.set(u.u),x===0)return;let{dim:p,tiles:D,count:U}=c.water,C=p[0]*D,q=p[1]*Math.ceil(p[2]/D),k=n[0],$=n[f?2:1];r.depth(!1),r.cull(!1),r.coverage(!1),r.bindVertexArray(e.emptyVao),t.blendFunc(t.ONE,t.ONE),r.bindTextureUnit(P+4,c.tex[10]),y>0&&(r.blend(!1),m(n[5],c.fbs[c.side],I,Math.ceil(U/I),!0),r.bindTextureUnit(P,c.tex[4*(c.side^1)]),t.drawArrays(t.POINTS,0,y));for(let w=0;w<x;w++){let F=4*c.side;m(k,c.fbs[2],C,q,w===0),t.uniform2f(k.size,C,q),t.clearBufferfv(t.COLOR,0,d);for(let _=0;_<4;_++)r.bindTextureUnit(P+_,c.tex[F+_]);r.blend(!0),t.drawArraysInstanced(t.POINTS,0,U,3),r.blend(!1),m($,c.fbs[3],C,q,w===0),r.bindTextureUnit(P,c.tex[8]),t.drawArrays(t.TRIANGLES,0,3),m(n[3],c.fbs[c.side^=1],I,Math.ceil(U/I),w===0),r.bindTextureUnit(P,c.tex[9]),r.bindTextureUnit(P+1,c.tex[F]),t.drawArrays(t.TRIANGLES,0,3)}};e.graph.addPass({name:"fluid3d",reads:[],writes:[],run(){u.frame(g),l.steps!==0&&(r.bindFramebuffer(null),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA))}},"main");let z=(c,x)=>{let f=n[4];r.useProgram(f.p),r.bindTextureUnit(P,x.tex[4*x.side]),r.bindTextureUnit(P+1,x.tex[4*x.side+1]),t.uniform4fv(f.u,x.u),t.uniform1f(f.k,b.near),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,x.water.count)},b={near:0,smooth:0,scan:()=>u.scan(b),simulate(){},draw(){r.bindVertexArray(e.emptyVao),r.bindRange(0,e.frame.ring,0,256),u.draw(void 0,z)}};return s.attach(b),{async create(c,x){await(a??=h());let{dim:f,tiles:y,count:p}=x,D=f[0]*y,U=f[1]*Math.ceil(f[2]/y),C=Math.ceil(p/I),q=(w,F,_=t.RGBA32F)=>{let T=t.createTexture();$.tex.push(T),r.bindTexture0(T),t.texStorage2D(t.TEXTURE_2D,1,_,w,F),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST)},k=(w,F)=>{let _=t.createFramebuffer(),T=Array.from({length:F},(Q,K)=>t.COLOR_ATTACHMENT0+K);$.fbs.push(_),r.bindFramebuffer(_),T.forEach((Q,K)=>t.framebufferTexture2D(t.FRAMEBUFFER,Q,t.TEXTURE_2D,$.tex[w+K],0)),t.drawBuffers(T);let ve=t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE;if(r.bindFramebuffer(null),!ve)throw new Error("a float texture cannot be drawn to")},$={water:x,epoch:-1,first:0,due:new Float64Array(V),held:!1,poolBytes:128*I*C+(v?25:33)*D*U,side:0,tex:[],fbs:[],u:new Float32Array(4*Z),fill(){for(let w=0;w<8;w++)q(I,C);q(D,U,v?t.RGBA16F:t.RGBA32F),q(D,U),q(D,U,t.R8UI),t.pixelStorei(t.UNPACK_ALIGNMENT,1);for(let w=0,F=f[0]*f[1];w<f[2];w++)t.texSubImage2D(t.TEXTURE_2D,0,w%y*f[0],Math.floor(w/y)*f[1],f[0],f[1],t.RED_INTEGER,t.UNSIGNED_BYTE,x.solid,w*F);t.pixelStorei(t.UNPACK_ALIGNMENT,4),r.bindTexture0(null),k(0,4),k(4,4),k(8,1),k(9,1)},drop(){for(let w of $.fbs)t.deleteFramebuffer(w);for(let w of $.tex)t.deleteTexture(w);$.fbs=[],$.tex=[],$.epoch=-1},start(){let w=new Float32Array(4*I*C),{a:F,live:_}=_e(x,4);w.set(F),$.side=0,r.bindFramebuffer($.fbs[0]);for(let T=0;T<4;T++)t.clearBufferfv(t.COLOR,T,d);r.bindFramebuffer(null);for(let T of[$.tex[0],$.tex[4]])r.bindTexture0(T),t.texSubImage2D(t.TEXTURE_2D,0,0,0,I,C,t.RGBA,t.FLOAT,w);return r.bindTexture0(null),_}};return u.add(c,$)}}}var qe=53;function ke(e){let i=new DataView(e.buffer),o=i.getUint32(G.addr+16,!0);for(let l=0;l<o;l++){let s=G.addr+G.bytes+l*16;if(i.getUint32(s+0,!0)===qe)return i.getUint32(s+4,!0)}return 0}function Ve(e){let i=e.render.seam,o=(e.render.ext??e.gpu.ext)?.liquid,l=e.core?ke(e.core):0,s={supported:!1,waters:0,steps:0,draws:0,skipped:0,totalSteps:0,bytes:0};e.report?.("fluid3d",s);let v="unit render-liquid";i&&e.core&&l!==0&&o&&(v=i.kind==="webgpu"?null(i,e.core,l,s,o):Ce(i,e.core,l,s,o,e.options?.fluid3d==="16f")),typeof v=="string"?console.warn(`[weft/fluid3d] no water: ${v} is missing`):s.supported=!0;let t=e.core?new DataView(e.core.buffer).getUint32(G.addr+he.runtimeCaps+16,!0)&255:0;e.addLoader({kind:32,async load(r,d,u){let n=new Uint8Array(await(await e.fetchBytes(r,d)).arrayBuffer()),a=Ee(n,i?.kind==="webgl2",t===0?3:t-1);if(a===null)throw{assetError:4};let h=n.slice(0,336);if(a===0||typeof v=="string")return{resource:{destroy(){}},residentKib:0,meta:h};try{let m=await v.create(u,a);if(d.aborted)throw m.destroy(),d.reason??new Error("aborted");return{resource:m,residentKib:Math.ceil(m.bytes/1024),meta:h}}catch(m){throw d.aborted?m:(console.warn(`[weft/fluid3d] ${r.artifact}: ${m?.message??m}`),{assetError:4})}}})}export{Ve as installWorker};
