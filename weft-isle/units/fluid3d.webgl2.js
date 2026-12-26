var $e={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},Z={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},ge=(e,i)=>e+i>>>2,_e=class{constructor(e,i,r){this.u32=e,this.word=i,this.ids=r}bytes=0;#i=[];#o=0;#a=!1;add(e,i){(this.u32[this.word>>>2]&256)===0&&this.#r(i),this.#i.push({id:e,e:i}),this.#a=!0}remove(e){let i=this.#i.findIndex(r=>r.e===e);i>=0&&this.#i.splice(i,1),this.#l(e)}hold(e){if(!(e.held||e.failed))try{this.#r(e)}catch(i){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",i)}}#r(e){if(!e.held){try{e.fill()}catch(i){throw e.drop(),i}e.held=!0,this.bytes+=e.poolBytes}}#l(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#o&&!this.#a)return;this.#o=e,this.#a=!1;let i=e&255,r=this.ids>>>2,o=!1;for(let{id:l,e:s}of this.#i){let t=!1;for(let a=0;a<i;a++)this.u32[r+a]===l&&(t=!0);if(t)this.#l(s),s.failed=!1;else if(!s.held&&!s.failed){if(o||(e&256)!==0){this.#a=!0;continue}this.hold(s),o=!0}}}},j=8,E=2,V=.9,ae=.65,ne=1,ze=4*ne*ne,ce=.5,de=.01,G=.001,Ee=.1,Fe=1/(j*4/3*Math.PI*ae**3),B=8,X=4,D=4+2*B,H=D+2*X,U=H+2*X,re=U+1,se=256,Y=64,ie=1023,Me=.16,Ae=[.8,3.5],Te=[.25,.8],De=.022,Pe=[1.2,3],Ie=[7,3],Re=1-1/70,J=4,ue=[.05,.24],Ue=.75,Ne=5,Ce=2.5,qe=.6,xe=64,Se=65535*xe,ke=256,K="liquid-foam",Le={format:"r8",sampled:!0,dynamic:!0},ee=8,Oe=768,O=1/120;function Ve(e,i,r=3){let o=new DataView(e.buffer,e.byteOffset,e.byteLength),l=8;if(e.byteLength<l+332||o.getUint16(0,!0)!==19799||o.getUint16(2,!0)!==1||o.getUint32(4,!0)!==e.byteLength)return null;let s=v=>o.getUint32(l+v,!0),t=(v,m)=>Array.from({length:m},($,P)=>o.getFloat32(l+v+4*P,!0)),a=8*r+(i?4:0),d=s(140+a),f=s(12),c=t(0,3),n=t(24,3),[h,w,b]=[20,36,40].map(v=>t(v,1)[0]),g=Array.from({length:Math.min(f,4)},(v,m)=>t(44+24*m,6));if(d===0)return 0;let F=t(204+a,1)[0],p=[0,4,8].map(v=>s(236+3*a+v)),z=p[0]*p[1]*p[2];if(d<1024||d>65536||f>4||!(w>0)||!(h>=0)||!c.every(v=>v>0)||!(Math.abs(F**3*d/(j*w)-1)<.001)||!(z<=Se)||!p.every((v,m)=>v<=ke&&v>=2+2*E&&(v-2*E)*F>.9999*c[m])||!(b>=0)||![h,b,...n].every(Number.isFinite)||!g.every(v=>[0,1,2].every(m=>v[m]>=0&&v[m+3]>v[m]&&v[m+3]<=c[m])))return null;let u=s(172+a);return u!==0&&(u<l+332||u+Math.ceil(z/8)>e.byteLength)?null:{cell:F,dim:p,cells:z,tiles:Math.ceil(Math.sqrt(p[2]*p[1]/p[0])),count:d-d%xe,volume:w,viscosity:h,absorb:n,foam:b,boxes:g,solid:Be(p,u===0?null:e.subarray(u))}}function Be(e,i){let[r,o,l]=e,s=r*o*l,t=new Uint8Array(Math.ceil(s/4)*4),a=[1,r,r*o],d=(f,c)=>f>=E&&f<c-E;for(let f=0,c=0;f<l;f++)for(let n=0;n<o;n++)for(let h=0;h<r;h++,c++)(!d(h,r)||!d(n,o)||!d(f,l)||i!==null&&(i[c>>3]>>(c&7)&1)!==0)&&(t[c]=64);for(let f=0;f<s;f++)for(let c=0;c<6;c++){let n=f+(c%2===0?-1:1)*a[c>>1];(n<0||n>=s||(t[n]&64)!==0)&&(t[f]|=1<<c)}return t}function je(e,i){let r=new Float32Array(e.count*i),o=e.boxes.reduce((f,c)=>f+(c[3]-c[0])*(c[4]-c[1])*(c[5]-c[2]),0),l=1,s=0,t=0,a=0,d=()=>(l=Math.imul(l,1664525)+1013904223>>>0,l/42949672960-.05);e.boxes.forEach((f,c)=>{let n=[0,1,2].map(z=>(f[z+3]-f[z])/e.cell),h=s;t+=n[0]*n[1]*n[2]*j;let w=c===e.boxes.length-1&&o>.999*e.volume?e.count:Math.min(Math.round(t),e.count),b=w-h,g=Math.max(Math.round(n[0]*2),1),F=Math.max(Math.round(n[2]*2),1),p=Math.ceil(b/(g*F));for(;s<w;s++){let z=s-h,u=[z%g,Math.floor(z/(g*F)),Math.floor(z/g)%F],v=[g,p,F];for(let m=0;m<3;m++)r[a*i+m]=Math.min(Math.max(E+f[m]/e.cell+(u[m]+.5)/v[m]*n[m]+d(),E+G),e.dim[m]-E-G);(e.solid[Math.floor(r[a*i])+e.dim[0]*(Math.floor(r[a*i+1])+e.dim[1]*Math.floor(r[a*i+2]))]&64)===0&&(r[a++*i+3]=j)}});for(let f=a;f<e.count;f++)r.fill(E+G,f*i,f*i+3);return{a:r,live:a}}var Ge=class{constructor(e,i,r,o){this.off=i,this.stats=r,this.fr=o,this.#o=new Uint32Array(e.buffer),this.#a=new Float32Array(e.buffer),this.#r=new _e(this.#o,i+4,i+16),this.#l=this.#o[i>>>2]}u=new Float32Array(4*re);#i=new Map;#o;#a;#r;#l;#e(e,i){return this.off+Oe*(1+e)+i>>>2}#t(e,i){return this.#o[this.#e(e,i)]}#n(e){return(this.#t(e,36)&1)!==0?this.#i.get(this.#t(e,28)):void 0}frame(e){let i=this.stats,r=this.#o[this.off>>>2],o=r!==this.#l;this.#l=r,i.steps=i.draws=i.skipped=0,this.#r.frame();for(let l=0;l<ee;l++){let s=this.#t(l,28),t=o?Math.min(this.#t(l,40),4):0;if(s===0||t===0&&(this.#t(l,36)&1)===0)continue;let a=this.#i.get(s);if(a!==void 0&&this.#r.hold(a),a===void 0||!a.held){i.skipped++;continue}let d=this.#t(l,32);a.epoch!==d&&(a.epoch=d,a.first=a.start()%a.water.count,a.due.fill(0)),this.#c(l,a.water),e(a,t,this.#t(l,44)>0,this.#s(l,a,t)),i.steps+=t}i.totalSteps+=i.steps,i.bytes=this.#r.bytes}#c(e,i){let r=this.u,o=this.#a,l=1/i.cell,s=this.#e(e,16),t=this.#e(e,0),a=this.#e(e,48),d=this.#e(e,176);for(let n=0;n<3;n++)r[n]=i.dim[n],r[4+n]=o[s+n]*O*O*l,r[8+n]=o[t+n]-E*i.cell,r[12+n]=i.absorb[n]*Fe;r[3]=i.viscosity*O*l*l,r[7]=1-o[this.#e(e,12)],r[11]=i.cell,r[15]=i.tiles;let f=this.#t(e,44);for(let n=0;n<8;n++)for(let h=0;h<4;h++){let w=4*n+h,b=n<f?l:0;r[16+w]=o[a+w]*b+(h<3?E:0),r[48+w]=o[d+w]*b*O}r[4*(4+B)+3]=1-(o[this.#e(e,304)]+Ee)*O,r[4*(5+B)+3]=i.foam*Math.max(1-o[this.#e(e,304)]*Math.sqrt(Math.max(i.dim[0],i.dim[2])*i.cell)/6.5,0);let c=this.#e(e,448);for(let n=0;n<2*X;n+=2){for(let h=0;h<3;h++)r[4*(H+n)+h]=o[c+4*n+h]*l+E,r[4*(H+n)+4+h]=i.cell/o[c+4*n+4+h];r[4*(H+n)+3]=o[c+4*n+3]}r[4*U+1]=i.count,r[4*U+2]=Math.min(this.#t(e,312),X)}#s(e,i,r){let o=this.u,l=this.#a,s=i.water,t=1/s.cell,a=this.#e(e,320),d=this.#t(e,308),f=0;for(let c=0;c<X;c++){let n=a+8*c,h=4*(D+2*c),w=c<d?l[n+3]*O*t*t*t:0,b=0;for(let p=0;p<3;p++)o[h+p]=l[n+p]*t+E,o[h+4+p]=l[n+4+p]*O*t,b+=o[h+4+p]**2;if(b=Math.sqrt(b),b>V)for(let p=4;p<7;p++)o[h+p]*=V/b;o[h+3]=Math.sqrt(w/(Math.PI*Math.min(b,V)+1e-9));let g=w>0?i.due[c]+w*j*r:0,F=Math.min(Math.floor(g),s.count-f);i.due[c]=g-Math.floor(g),o[h+7]=f+=F}return o[4*U]=i.first,o[4*U+3]=r,i.first=(i.first+f)%s.count,f}scan(e){let{fr:i}=this,r=this.#a,o=i.base+i.u32[ge(i.desc,48)]+64>>>2,l=0,s=1/0,t=0;for(let a=0;a<ee;a++){let d=this.#n(a);if(d===void 0)continue;let f=this.#e(a,0),c=0;for(let n=0;n<3;n++){let h=r[o+n]-r[f+n],w=h-Math.min(Math.max(h,0),(d.water.dim[n]-2*E)*d.water.cell);c+=w*w}l++,s=Math.min(s,c),t=Math.max(t,2*ae*d.water.cell)}return e.near=Math.sqrt(s),e.smooth=t,l}draw(e,i,r=!1){for(let o=0;o<ee;o++){let l=this.#n(o);l===void 0||!l.held||l.epoch!==this.#t(o,32)||r&&l.water.foam===0||(i(e,l),r||this.stats.draws++)}}add(e,i){this.#r.add(e,i),this.#i.set(e,i),this.stats.waters++;let r=!1;return{bytes:i.poolBytes,destroy:()=>{r||(r=!0,this.#i.get(e)===i&&this.#i.delete(e),this.stats.waters--,this.#r.remove(i))}}}},x=e=>Number.isInteger(e)?e.toFixed(1):String(e),fe=x(E+G),ve=["3242174889u","2447445415u"],W=(e,[i,r])=>`clamp((${e} - ${x(i)}) * ${(1/(r-i)).toFixed(6)}, 0.0, 1.0)`,Xe=(e,i,r,o)=>`${e} per = ${r} * 120.0;
  ${e} had = floor(${i} * ${x(1/Y)}) * ${x(1/ie)};
  ${e} torn = 0.5 * per * sqrt(dot(E[0], E[0]) + dot(E[1], E[1]) + dot(E[2], E[2]));
  ${e} fast = per * length(v);
  ${e} air = ${o} * (${x(Me)} * ${W("torn",Ae)} * ${W("fast",Te)} + ${x(De)} * ${W("fast",Pe)} * ${W("rho",Ie)});
  ${e} white = floor(min(mix(had, min(${o}, 1.0), min(air, 1.0)), ${o}) * ${x(Re*ie)});
`,me="0.9",He=(e,i,r,o,l,s,t)=>`${e==="let"?"var":"uint"} h = ${l}(ii) * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  ${e==="let"?"let":"vec4"} a = ${i} / 255.0;
  ${e} wide = mix(${x(ue[0])}, ${x(ue[1])}, a.w * a.w) * ${s} * clamp(floor(${r} * ${x(1/Y)}) * ${x(J/ie)} - ${o}, 0.0, 1.0);
  ${e} tall = ${t};`,Ye=(e,i)=>`${e} r = max(wide, 0.75 * at.w / (tall * length(${i}(vp[0].y, vp[1].y, vp[2].y)))) * step(1e-6, wide);`,Ke=(e,i)=>`${e==="let"?"let":"vec3"} side = go - z * dot(go, z) + ${i}(1e-6, 2e-6, 0.0);
  ${e} way = length(side);
  ${e==="let"?"let":"vec3"} x = side / way;
  ${e} reach = way * ${x(Ce)};`,We=(e,i,r)=>`${x(qe)} * ${i}.y * pow(max(1.0 - dot(${e}, ${e}), 0.0), 1.5) * clamp(1.0 - (${i}.x - over) / (${r} * ${x(Ne)}), 0.0, 1.0)`,we=e=>`${e}(0.0, 1.0, 0.0), ${e}(1.0, 0.0, 0.0)`,Ze=e=>i=>{let r=e?"vec3<f32>":"vec3",o=(s,t,a)=>{if(!s.includes(t))throw new Error(`fluid3d foam: ${t}`);return s.replace(t,()=>a)},l=e?`@group(1) @binding(3) var li_foam: texture_2d<f32>;
${i}`:o(i,"uniform highp sampler2D t_li_scene;",`uniform highp sampler2D t_li_scene;
uniform highp sampler2D t_li_foam;`);return o(o(o(l,"cover < 0.05) { discard; }",`cover < 0.05) { discard; }
  ${e?"let sud = textureLoad(li_foam, vec2<i32>(i.pos.xy), 0).r":"float sud = texelFetch(t_li_foam, ivec2(gl_FragCoord.xy), 0).r"};
  ${e?"let":"float"} lace = sud * (0.35 + 0.55 * sud);`),"exp(-m.rgb) * (1.0 - F)","exp(-m.rgb) * ((1.0 - F) * (1.0 - lace))"),`${r}(0.0), ${r}(0.02), 0.08, 1.0, ${r}(0.0))`,`${r}(${me} * lace), ${r}(0.02 - 0.02 * lace), mix(0.08, 1.0, lace), 1.0, ${r}(${me} * lace) * sh9_irradiance(N) / PI)`)},S=()=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 u[${re}];
uniform highp usampler2D t4;
#define N u[0].xyz
ivec2 tile(int z) { int t = int(u[3].w); return ivec2(z % t, z / t) * ivec2(N); }
`,te=()=>`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,oe="ivec2(i & 255, i >> 8)",pe=()=>`int byte(ivec3 c) { return int(texelFetch(t4, c.xy + tile(c.z), 0).r); }
vec3 low(int m) { return vec3((ivec3(m) >> ivec3(0, 2, 4)) & 1); }
`,ye=`void fold(vec2 t, vec2 f, vec2 l, vec2 h, out vec2 P, out vec2 M, out vec2 D, out vec2 E) {
  vec2 d = t - f, e = 1.5 - abs(d), a = max(-t, 0.0), b = max(t, 0.0), c = 1.0 - a - b;
  vec2 w = mix(0.5 * e * e, 0.75 - d * d, c) * (1.0 - a * l - b * h), x = 0.5 * (0.5 - f) * (0.5 - f) * c * l, y = 0.5 * (0.5 + f) * (0.5 + f) * c * h;
  P = w + x + y;
  M = w - x - y;
  x *= -1.0 - f;
  y *= 1.0 - f;
  D = w * d + x + y;
  E = w * d - x - y;
}
`,Je=()=>`${S()}${pe()}${ye}uniform sampler2D t0;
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
  ivec2 at = ${oe};
  vec4 a = texelFetch(t0, at, 0), b = texelFetch(t1, at, 0), c = texelFetch(t2, at, 0), d = texelFetch(t3, at, 0);
  mat3 C = mat3(c.xyz, d.xyz, vec3(c.w, d.w, b.w));
  float rho = a.w - ${x(Y)} * floor(a.w * ${x(1/Y)});
  mat3 A = C + mat3(${x(ze)} * max(rho - ${x(j)}, 0.0) / max(rho, ${x(de)})) - 4.0 * u[0].w * (C + transpose(C));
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
}`,Qe=()=>`#version 300 es
precision highp float;
precision highp int;
flat in vec2 f;
flat in ivec2 org;
flat in vec4 m0;
flat in vec3 ax;
flat in vec3 ay;
flat in vec4 s;
out vec4 o;
${ye}void main() {
  vec2 P, M, D, E;
  fold(vec2(ivec2(gl_FragCoord.xy) - org) - 1.0, f, s.xy, s.zw, P, M, D, E);
  vec3 x = vec3(M.x, P.x, P.x), y = vec3(P.y, M.y, P.y);
  o = vec4(x * y * m0.xyz + vec3(E.x, D.x, D.x) * y * ax + x * vec3(D.y, E.y, D.y) * ay, P.x * P.y * m0.w);
}`,he=e=>`${S()}uniform sampler2D t0;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 q = texelFetch(t0, p, 0);
  vec3 v = q.xyz / max(q.w, 1e-6) * u[${4+B}].w + u[1].xyz;
${e?`  ivec2 t = p / ivec2(N);
  vec3 c = vec3(p - t * ivec2(N), t.y * int(u[3].w) + t.x) + 0.5;
  for (int i = 4; i < ${4+B}; i++) {
    vec3 d = c - u[i].xyz;
    v = mix(v, u[i + ${B}].xyz, float(dot(d, d) < u[i].w * u[i].w));
  }
`:""}  o = vec4(clamp(v, -${x(V)}, ${x(V)}), q.w);
}`,et=()=>`${S()}${pe()}uniform sampler2D t0;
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
  vec3 v = clamp(s.xyz, -${x(V)}, ${x(V)});
  float rho = clamp(s.w * (1.0 - clamp(C[0].x + C[1].y + C[2].z, -${x(ce)}, ${x(ce)})), ${x(de)}, ${x(Y-1)});
  mat3 E = C + transpose(C);
  ${Xe("float","p.w","u[2].w",`u[${5+B}].w`)}  vec3 to = clamp(x + v, mid + mix(vec3(-1.0), vec3(${x(G)}), l), mid + mix(vec3(2.0), vec3(${x(1-G)}), h)), e = abs(to - x);
  float ex = step(max(e.y, e.z), e.x), ey = (1.0 - ex) * step(e.z, e.y), on = sign(p.w) * float(1 - ((m >> 6) & 1));
  vec3 n = x + (to - x) * mix(vec3(1.0), vec3(ex, ey, 1.0 - ex - ey), float((byte(ivec3(to)) >> 6) & 1));
  for (int i = ${H}; i < ${H} + 2 * int(u[${U}].z); i += 2) {
    vec3 q = abs((n - u[i].xyz) * u[i + 1].xyz);
    on *= step(1.0, mix(max(q.x, max(q.y, q.z)), length(q), u[i].w));
  }
  o0 = vec4(n, on * (rho + ${x(Y)} * white));
  o1 = vec4(v, C[2].z);
  o2 = vec4(C[0], C[2].x);
  o3 = vec4(C[1], C[2].y);
}`,tt=()=>`${S()}uniform sampler2D t0;
flat out vec3 x;
flat out vec3 v;
bool swims(uint i) { return texelFetch(t0, ivec2(i & 255u, i >> 8), 0).w > 0.0; }
void main() {
  float j = float(gl_VertexID), a = step(u[${D+1}].w, j), b = step(u[${D+3}].w, j), c = step(u[${D+5}].w, j);
  int i = ${D} + 2 * int(a + b + c);
  float first = max(a * u[${D+1}].w, max(b * u[${D+3}].w, c * u[${D+5}].w)), size = u[${U}].y;
  v = u[i + 1].xyz;
  vec3 z = v / max(length(v), 1e-9), y = normalize(cross(mix(${we("vec3")}, step(0.99, abs(z.y))), z));
  uint all = uint(size), n = uint(u[${D+7}].w), own = all / n, by = (own + ${se-1}u) / ${se}u, from = uint(u[${U}].x), me = uint(gl_VertexID), k = (from + me) % all, to = k;
  for (uint q = 1u; q * by < own && swims(to); q++) to = (from + q * by * n + (me + q) % n) % all;
  if (swims(to)) to = k;
  float r = u[i].w * sqrt(float(k * ${ve[0]}) / 4294967296.0), t = float(k * ${ve[1]}) / 4294967296.0 * 6.2831853;
  vec3 p = u[i].xyz + (y * cos(t) + cross(z, y) * sin(t)) * r + v * ((j - first + 0.5) / (u[i + 1].w - first) * u[${U}].w);
  x = clamp(p, vec3(${fe}), N - ${fe});
  gl_PointSize = 1.0;
  gl_Position = vec4((vec2(to & 255u, to >> 8) + 0.5) / vec2(256.0, ceil(size / 256.0)) * 2.0 - 1.0, 0.0, 1.0);
}`,it=()=>`#version 300 es
precision highp float;
flat in vec3 x;
flat in vec3 v;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
layout(location = 3) out vec4 o3;
void main() { o0 = vec4(x, ${x(j)}); o1 = vec4(v, 0.0); o2 = o3 = vec4(0.0); }`,at=e=>`${S()}${e}
layout(std140) uniform Frame { FrameUniforms frame; };
uniform sampler2D t0;
uniform sampler2D t1;
out vec2 v_uv;
flat out vec2 v_ball;
void main() {
  int i = gl_InstanceID;
  ivec2 at = ${oe};
  v_uv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec4 a = texelFetch(t0, at, 0);
  vec3 p = u[2].xyz + (a.xyz - texelFetch(t1, at, 0).xyz * u[1].w) * u[2].w;
  float r = ${x(ae)} * u[2].w * sign(a.w);
  vec3 z = normalize(frame.camera_time.xyz - p), x = normalize(cross(mix(${we("vec3")}, step(0.99, abs(z.y))), z));
  v_ball = vec2((frame.view_proj * vec4(p, 1.0)).w, r);
  gl_Position = frame.view_proj * vec4(p + (x * v_uv.x + cross(z, x) * v_uv.y) * r, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,rt=e=>`${S()}${e}
in vec2 v_uv;
flat in vec2 v_ball;
out vec4 o;
void main() { o = liquid_splat(gl_FragCoord.xy, v_uv, u[3].xyz, v_ball); }`,ot=e=>`${S()}${e}
layout(std140) uniform Frame { FrameUniforms frame; };
uniform sampler2D t0;
uniform sampler2D t1;
uniform vec2 size;
out vec2 v_uv;
flat out vec2 v_ball;
void main() {
  int ii = gl_InstanceID, i = ii / ${J};
  ivec2 t = ${oe};
  v_uv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec4 b = texelFetch(t0, t, 0);
  mat4 vp = frame.view_proj;
  ${He("float","vec4(uvec4(h, h >> 8, h >> 16, h >> 24) & 255u)","b.w",`float(ii % ${J})`,"uint","u[2].w","size.x")}
  vec3 p = u[2].xyz + (b.xyz - texelFetch(t1, t, 0).xyz * u[1].w + (a.xyz * 2.0 - 1.0) * ${x(Ue)}) * u[2].w;
  vec4 at = vp * vec4(p, 1.0);
  ${Ye("float","vec3")}
  vec3 z = normalize(frame.camera_time.xyz - p), go = texelFetch(t1, t, 0).xyz * u[2].w;
  ${Ke("float","vec3")}
  v_ball = vec2(at.w, wide * wide / (r * r + 1e-12));
  gl_Position = vp * vec4(p + x * (v_uv.x * (r + reach * step(1e-9, r))) + cross(z, x) * (v_uv.y * r), 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,lt=e=>`${S()}${e}
in vec2 v_uv;
flat in vec2 v_ball;
out vec4 o;
void main() {
  float over = u_li_k - texelFetch(t_li_scene, ivec2(gl_FragCoord.xy * 0.5), 0).a;
  o = vec4(${We("v_uv","v_ball","u[2].w")});
}`,I=4,R=256;function nt(e,i,r,o,l,s){let{gl:t,st:a}=e,d=new Float32Array(4);if(!e.graph.supports("rgba32f"))return"EXT_color_buffer_float";t.getExtension("EXT_float_blend")===null&&(s=!0);let f=new Ge(i,r,o,e.frame),c,n=null,h=async()=>{c=(await e.compileAsync([[Je(),Qe()],[te(),he(!1)],[te(),he(!0)],[te(),et()],[at(e.structs),rt(l.splat)],[tt(),it()],[ot(e.structs),lt(l.splat)]])).map((u,v)=>{let m=$=>t.getUniformLocation(u,$);a.useProgram(u);for(let $=0;$<5;$++)t.uniform1i(m(`t${$}`),I+$);return(v===4||v===6)&&(t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Frame"),0),l.program(u)),{p:u,u:m("u"),size:m("size"),k:m("u_li_k")}})},w=(u,v,m,$,P)=>{a.useProgram(u.p),a.bindFramebuffer(v),a.viewport(0,0,m,$),P&&t.uniform4fv(u.u,f.u)},b=(u,v,m,$)=>{if(u.u.set(f.u),v===0)return;let{dim:P,tiles:k,count:N}=u.water,C=P[0]*k,q=P[1]*Math.ceil(P[2]/k),L=c[0],_=c[m?2:1];a.depth(!1),a.cull(!1),a.coverage(!1),a.bindVertexArray(e.emptyVao),t.blendFunc(t.ONE,t.ONE),a.bindTextureUnit(I+4,u.tex[10]),$>0&&(a.blend(!1),w(c[5],u.fbs[u.side],R,Math.ceil(N/R),!0),a.bindTextureUnit(I,u.tex[4*(u.side^1)]),t.drawArrays(t.POINTS,0,$));for(let y=0;y<v;y++){let T=4*u.side;w(L,u.fbs[2],C,q,y===0),t.uniform2f(L.size,C,q),t.clearBufferfv(t.COLOR,0,d);for(let M=0;M<4;M++)a.bindTextureUnit(I+M,u.tex[T+M]);a.blend(!0),t.drawArraysInstanced(t.POINTS,0,N,3),a.blend(!1),w(_,u.fbs[3],C,q,y===0),a.bindTextureUnit(I,u.tex[8]),t.drawArrays(t.TRIANGLES,0,3),w(c[3],u.fbs[u.side^=1],R,Math.ceil(N/R),y===0),a.bindTextureUnit(I,u.tex[9]),a.bindTextureUnit(I+1,u.tex[T]),t.drawArrays(t.TRIANGLES,0,3)}};e.graph.addPass({name:"fluid3d",reads:[],writes:[],run(){f.frame(b),o.steps!==0&&(a.bindFramebuffer(null),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA))}},"main");let g=(u,v,m)=>{a.useProgram(v.p),a.bindTextureUnit(I,u.tex[4*u.side]),a.bindTextureUnit(I+1,u.tex[4*u.side+1]),t.uniform4fv(v.u,u.u),t.uniform1f(v.k,z.near),m>1&&t.uniform2f(v.size,e.graph.rectH(K)*.5,0),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,m*u.water.count)},F=(u,v)=>g(v,c[4],1),p=(u,v)=>g(v,c[6],J),z={near:0,smooth:0,scan:()=>f.scan(z),simulate(){},draw(){a.bindVertexArray(e.emptyVao),a.bindRange(0,e.frame.ring,0,256),f.draw(void 0,F)}};return l.attach(z),l.foam({name:K,reads:["liquid-a"],writes:[K],run(){t.clearBufferfv(t.COLOR,0,d),l.surface(),a.bindVertexArray(e.emptyVao),a.bindRange(0,e.frame.ring,0,256),a.depth(!1),a.cull(!1),a.blend(!0),t.blendFunc(t.ONE,t.ONE),f.draw(void 0,p,!0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)}},K,Le,Ze(!1)),{async create(u,v){await(n??=h());let{dim:m,tiles:$,count:P}=v,k=m[0]*$,N=m[1]*Math.ceil(m[2]/$),C=Math.ceil(P/R),q=(y,T,M=t.RGBA32F)=>{let A=t.createTexture();_.tex.push(A),a.bindTexture0(A),t.texStorage2D(t.TEXTURE_2D,1,M,y,T),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST)},L=(y,T)=>{let M=t.createFramebuffer(),A=Array.from({length:T},(le,Q)=>t.COLOR_ATTACHMENT0+Q);_.fbs.push(M),a.bindFramebuffer(M),A.forEach((le,Q)=>t.framebufferTexture2D(t.FRAMEBUFFER,le,t.TEXTURE_2D,_.tex[y+Q],0)),t.drawBuffers(A);let be=t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE;if(a.bindFramebuffer(null),!be)throw new Error("a float texture cannot be drawn to")},_={water:v,epoch:-1,first:0,due:new Float64Array(X),held:!1,poolBytes:128*R*C+(s?25:33)*k*N,side:0,tex:[],fbs:[],u:new Float32Array(4*re),fill(){for(let y=0;y<8;y++)q(R,C);q(k,N,s?t.RGBA16F:t.RGBA32F),q(k,N),q(k,N,t.R8UI),t.pixelStorei(t.UNPACK_ALIGNMENT,1);for(let y=0,T=m[0]*m[1];y<m[2];y++)t.texSubImage2D(t.TEXTURE_2D,0,y%$*m[0],Math.floor(y/$)*m[1],m[0],m[1],t.RED_INTEGER,t.UNSIGNED_BYTE,v.solid,y*T);t.pixelStorei(t.UNPACK_ALIGNMENT,4),a.bindTexture0(null),L(0,4),L(4,4),L(8,1),L(9,1)},drop(){for(let y of _.fbs)t.deleteFramebuffer(y);for(let y of _.tex)t.deleteTexture(y);_.fbs=[],_.tex=[],_.epoch=-1},start(){let y=new Float32Array(4*R*C),{a:T,live:M}=je(v,4);y.set(T),_.side=0,a.bindFramebuffer(_.fbs[0]);for(let A=0;A<4;A++)t.clearBufferfv(t.COLOR,A,d);a.bindFramebuffer(null);for(let A of[_.tex[0],_.tex[4]])a.bindTexture0(A),t.texSubImage2D(t.TEXTURE_2D,0,0,0,R,C,t.RGBA,t.FLOAT,y);return a.bindTexture0(null),M}};return f.add(u,_)}}}var ct=53;function st(e){let i=new DataView(e.buffer),r=i.getUint32(Z.addr+16,!0);for(let o=0;o<r;o++){let l=Z.addr+Z.bytes+o*16;if(i.getUint32(l+0,!0)===ct)return i.getUint32(l+4,!0)}return 0}function ut(e){let i=e.render.seam,r=(e.render.ext??e.gpu.ext)?.liquid,o=e.core?st(e.core):0,l={supported:!1,waters:0,steps:0,draws:0,skipped:0,totalSteps:0,bytes:0};e.report?.("fluid3d",l);let s="unit render-liquid";i&&e.core&&o!==0&&r&&(s=i.kind==="webgpu"?null(i,e.core,o,l,r):nt(i,e.core,o,l,r,e.options?.fluid3d==="16f")),typeof s=="string"?console.warn(`[weft/fluid3d] no water: ${s} is missing`):l.supported=!0;let t=e.core?new DataView(e.core.buffer).getUint32(Z.addr+$e.runtimeCaps+16,!0)&255:0;e.addLoader({kind:32,async load(a,d,f){let c=new Uint8Array(await(await e.fetchBytes(a,d)).arrayBuffer()),n=Ve(c,i?.kind==="webgl2",t===0?3:t-1);if(n===null)throw{assetError:4};let h=c.slice(0,340);if(n===0||typeof s=="string")return{resource:{destroy(){}},residentKib:0,meta:h};try{let w=await s.create(f,n);if(d.aborted)throw w.destroy(),d.reason??new Error("aborted");return{resource:w,residentKib:Math.ceil(w.bytes/1024),meta:h}}catch(w){throw d.aborted?w:(console.warn(`[weft/fluid3d] ${a.artifact}: ${w?.message??w}`),{assetError:4})}}})}var ft=1700835424;export{ft as abi,ut as installWorker};
