var qe={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},Q={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},Me=(e,t)=>e+t>>>2,ke=class{constructor(e,t,i){this.u32=e,this.word=t,this.ids=i}bytes=0;#i=[];#l=0;#r=!1;add(e,t){(this.u32[this.word>>>2]&256)===0&&this.#a(t),this.#i.push({id:e,e:t}),this.#r=!0}remove(e){let t=this.#i.findIndex(i=>i.e===e);t>=0&&this.#i.splice(t,1),this.#o(e)}hold(e){if(!(e.held||e.failed))try{this.#a(e)}catch(t){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",t)}}#a(e){if(!e.held){try{e.fill()}catch(t){throw e.drop(),t}e.held=!0,this.bytes+=e.poolBytes}}#o(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#l&&!this.#r)return;this.#l=e,this.#r=!1;let t=e&255,i=this.ids>>>2,r=!1;for(let{id:l,e:o}of this.#i){let u=!1;for(let c=0;c<t;c++)this.u32[i+c]===l&&(u=!0);if(u)this.#o(o),o.failed=!1;else if(!o.held&&!o.failed){if(r||(e&256)!==0){this.#r=!0;continue}this.hold(o),r=!0}}}},C=8,z=2,F=.9,te=.65,se=1,Pe=4*se*se,ce=.5,ue=.01,R=.001,Ue=.1,Ge=1/(C*4/3*Math.PI*te**3),V=8,A=4,pe=4+2*V,W=pe+2*A,I=W+2*A,J=I+1,ne=256,D=64,ee=1023,je=.16,Be=[.8,3.5],Ae=[.25,.8],Ee=.022,Se=[1.2,3],Le=[7,3],Fe=1-1/70,K=4,fe=[.05,.24],Ce=.75,Oe=5,De=2.5,Re=.6,U=64,Ve=65535*U,Ne=256,T="liquid-foam",Te={format:"r8",sampled:!0,dynamic:!0},Z=8,Ie=768,L=1/120;function Xe(e,t,i=3){let r=new DataView(e.buffer,e.byteOffset,e.byteLength),l=8;if(e.byteLength<l+332||r.getUint16(0,!0)!==19799||r.getUint16(2,!0)!==1||r.getUint32(4,!0)!==e.byteLength)return null;let o=x=>r.getUint32(l+x,!0),u=(x,w)=>Array.from({length:w},(H,P)=>r.getFloat32(l+x+4*P,!0)),c=8*i+(t?4:0),d=o(140+c),n=o(12),s=u(0,3),a=u(24,3),[f,m,b]=[20,36,40].map(x=>u(x,1)[0]),$=Array.from({length:Math.min(n,4)},(x,w)=>u(44+24*w,6));if(d===0)return 0;let M=u(204+c,1)[0],h=[0,4,8].map(x=>o(236+3*c+x)),_=h[0]*h[1]*h[2];if(d<1024||d>65536||n>4||!(m>0)||!(f>=0)||!s.every(x=>x>0)||!(Math.abs(M**3*d/(C*m)-1)<.001)||!(_<=Ve)||!h.every((x,w)=>x<=Ne&&x>=2+2*z&&(x-2*z)*M>.9999*s[w])||!(b>=0)||![f,b,...a].every(Number.isFinite)||!$.every(x=>[0,1,2].every(w=>x[w]>=0&&x[w+3]>x[w]&&x[w+3]<=s[w])))return null;let G=o(172+c);return G!==0&&(G<l+332||G+Math.ceil(_/8)>e.byteLength)?null:{cell:M,dim:h,cells:_,tiles:Math.ceil(Math.sqrt(h[2]*h[1]/h[0])),count:d-d%U,volume:m,viscosity:f,absorb:a,foam:b,boxes:$,solid:Ye(h,G===0?null:e.subarray(G))}}function Ye(e,t){let[i,r,l]=e,o=i*r*l,u=new Uint8Array(Math.ceil(o/4)*4),c=[1,i,i*r],d=(n,s)=>n>=z&&n<s-z;for(let n=0,s=0;n<l;n++)for(let a=0;a<r;a++)for(let f=0;f<i;f++,s++)(!d(f,i)||!d(a,r)||!d(n,l)||t!==null&&(t[s>>3]>>(s&7)&1)!==0)&&(u[s]=64);for(let n=0;n<o;n++)for(let s=0;s<6;s++){let a=n+(s%2===0?-1:1)*c[s>>1];(a<0||a>=o||(u[a]&64)!==0)&&(u[n]|=1<<s)}return u}function Qe(e,t){let i=new Float32Array(e.count*t),r=e.boxes.reduce((n,s)=>n+(s[3]-s[0])*(s[4]-s[1])*(s[5]-s[2]),0),l=1,o=0,u=0,c=0,d=()=>(l=Math.imul(l,1664525)+1013904223>>>0,l/42949672960-.05);e.boxes.forEach((n,s)=>{let a=[0,1,2].map(_=>(n[_+3]-n[_])/e.cell),f=o;u+=a[0]*a[1]*a[2]*C;let m=s===e.boxes.length-1&&r>.999*e.volume?e.count:Math.min(Math.round(u),e.count),b=m-f,$=Math.max(Math.round(a[0]*2),1),M=Math.max(Math.round(a[2]*2),1),h=Math.ceil(b/($*M));for(;o<m;o++){let _=o-f,G=[_%$,Math.floor(_/($*M)),Math.floor(_/$)%M],x=[$,h,M];for(let w=0;w<3;w++)i[c*t+w]=Math.min(Math.max(z+n[w]/e.cell+(G[w]+.5)/x[w]*a[w]+d(),z+R),e.dim[w]-z-R);(e.solid[Math.floor(i[c*t])+e.dim[0]*(Math.floor(i[c*t+1])+e.dim[1]*Math.floor(i[c*t+2]))]&64)===0&&(i[c++*t+3]=C)}});for(let n=c;n<e.count;n++)i.fill(z+R,n*t,n*t+3);return{a:i,live:c}}var We=class{constructor(e,t,i,r){this.off=t,this.stats=i,this.fr=r,this.#l=new Uint32Array(e.buffer),this.#r=new Float32Array(e.buffer),this.#a=new ke(this.#l,t+4,t+16),this.#o=this.#l[t>>>2]}u=new Float32Array(4*J);#i=new Map;#l;#r;#a;#o;#e(e,t){return this.off+Ie*(1+e)+t>>>2}#t(e,t){return this.#l[this.#e(e,t)]}#s(e){return(this.#t(e,36)&1)!==0?this.#i.get(this.#t(e,28)):void 0}frame(e){let t=this.stats,i=this.#l[this.off>>>2],r=i!==this.#o;this.#o=i,t.steps=t.draws=t.skipped=0,this.#a.frame();for(let l=0;l<Z;l++){let o=this.#t(l,28),u=r?Math.min(this.#t(l,40),4):0;if(o===0||u===0&&(this.#t(l,36)&1)===0)continue;let c=this.#i.get(o);if(c!==void 0&&this.#a.hold(c),c===void 0||!c.held){t.skipped++;continue}let d=this.#t(l,32);c.epoch!==d&&(c.epoch=d,c.first=c.start()%c.water.count,c.due.fill(0)),this.#c(l,c.water),e(c,u,this.#t(l,44)>0,this.#u(l,c,u)),t.steps+=u}t.totalSteps+=t.steps,t.bytes=this.#a.bytes}#c(e,t){let i=this.u,r=this.#r,l=1/t.cell,o=this.#e(e,16),u=this.#e(e,0),c=this.#e(e,48),d=this.#e(e,176);for(let a=0;a<3;a++)i[a]=t.dim[a],i[4+a]=r[o+a]*L*L*l,i[8+a]=r[u+a]-z*t.cell,i[12+a]=t.absorb[a]*Ge;i[3]=t.viscosity*L*l*l,i[7]=1-r[this.#e(e,12)],i[11]=t.cell,i[15]=t.tiles;let n=this.#t(e,44);for(let a=0;a<8;a++)for(let f=0;f<4;f++){let m=4*a+f,b=a<n?l:0;i[16+m]=r[c+m]*b+(f<3?z:0),i[48+m]=r[d+m]*b*L}i[4*(4+V)+3]=1-(r[this.#e(e,304)]+Ue)*L,i[4*(5+V)+3]=t.foam*Math.max(1-r[this.#e(e,304)]*Math.sqrt(Math.max(t.dim[0],t.dim[2])*t.cell)/6.5,0);let s=this.#e(e,448);for(let a=0;a<2*A;a+=2){for(let f=0;f<3;f++)i[4*(W+a)+f]=r[s+4*a+f]*l+z,i[4*(W+a)+4+f]=t.cell/r[s+4*a+4+f];i[4*(W+a)+3]=r[s+4*a+3]}i[4*I+1]=t.count,i[4*I+2]=Math.min(this.#t(e,312),A)}#u(e,t,i){let r=this.u,l=this.#r,o=t.water,u=1/o.cell,c=this.#e(e,320),d=this.#t(e,308),n=0;for(let s=0;s<A;s++){let a=c+8*s,f=4*(pe+2*s),m=s<d?l[a+3]*L*u*u*u:0,b=0;for(let h=0;h<3;h++)r[f+h]=l[a+h]*u+z,r[f+4+h]=l[a+4+h]*L*u,b+=r[f+4+h]**2;if(b=Math.sqrt(b),b>F)for(let h=4;h<7;h++)r[f+h]*=F/b;r[f+3]=Math.sqrt(m/(Math.PI*Math.min(b,F)+1e-9));let $=m>0?t.due[s]+m*C*i:0,M=Math.min(Math.floor($),o.count-n);t.due[s]=$-Math.floor($),r[f+7]=n+=M}return r[4*I]=t.first,r[4*I+3]=i,t.first=(t.first+n)%o.count,n}scan(e){let{fr:t}=this,i=this.#r,r=t.base+t.u32[Me(t.desc,48)]+64>>>2,l=0,o=1/0,u=0;for(let c=0;c<Z;c++){let d=this.#s(c);if(d===void 0)continue;let n=this.#e(c,0),s=0;for(let a=0;a<3;a++){let f=i[r+a]-i[n+a],m=f-Math.min(Math.max(f,0),(d.water.dim[a]-2*z)*d.water.cell);s+=m*m}l++,o=Math.min(o,s),u=Math.max(u,2*te*d.water.cell)}return e.near=Math.sqrt(o),e.smooth=u,l}draw(e,t,i=!1){for(let r=0;r<Z;r++){let l=this.#s(r);l===void 0||!l.held||l.epoch!==this.#t(r,32)||i&&l.water.foam===0||(t(e,l),i||this.stats.draws++)}}add(e,t){this.#a.add(e,t),this.#i.set(e,t),this.stats.waters++;let i=!1;return{bytes:t.poolBytes,destroy:()=>{i||(i=!0,this.#i.get(e)===t&&this.#i.delete(e),this.stats.waters--,this.#a.remove(t))}}}},v=e=>Number.isInteger(e)?e.toFixed(1):String(e),de=v(z+R),ve=["3242174889u","2447445415u"],Y=(e,[t,i])=>`clamp((${e} - ${v(t)}) * ${(1/(i-t)).toFixed(6)}, 0.0, 1.0)`,Ke=(e,t,i,r)=>`${e} per = ${i} * 120.0;
  ${e} had = floor(${t} * ${v(1/D)}) * ${v(1/ee)};
  ${e} torn = 0.5 * per * sqrt(dot(E[0], E[0]) + dot(E[1], E[1]) + dot(E[2], E[2]));
  ${e} fast = per * length(v);
  ${e} air = ${r} * (${v(je)} * ${Y("torn",Be)} * ${Y("fast",Ae)} + ${v(Ee)} * ${Y("fast",Se)} * ${Y("rho",Le)});
  ${e} white = floor(min(mix(had, min(${r}, 1.0), min(air, 1.0)), ${r}) * ${v(Fe*ee)});
`,he="0.9",He=(e,t,i,r,l,o,u)=>`${e==="let"?"var":"uint"} h = ${l}(ii) * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  ${e==="let"?"let":"vec4"} a = ${t} / 255.0;
  ${e} wide = mix(${v(fe[0])}, ${v(fe[1])}, a.w * a.w) * ${o} * clamp(floor(${i} * ${v(1/D)}) * ${v(K/ee)} - ${r}, 0.0, 1.0);
  ${e} tall = ${u};`,Ze=(e,t)=>`${e} r = max(wide, 0.75 * at.w / (tall * length(${t}(vp[0].y, vp[1].y, vp[2].y)))) * step(1e-6, wide);`,Je=(e,t)=>`${e==="let"?"let":"vec3"} side = go - z * dot(go, z) + ${t}(1e-6, 2e-6, 0.0);
  ${e} way = length(side);
  ${e==="let"?"let":"vec3"} x = side / way;
  ${e} reach = way * ${v(De)};`,et=(e,t,i)=>`${v(Re)} * ${t}.y * pow(max(1.0 - dot(${e}, ${e}), 0.0), 1.5) * clamp(1.0 - (${t}.x - over) / (${i} * ${v(Oe)}), 0.0, 1.0)`,ye=e=>`${e}(0.0, 1.0, 0.0), ${e}(1.0, 0.0, 0.0)`,xe=()=>`struct U { dim: vec4f, g: vec4f, org: vec4f, opt: vec4f, s: array<vec4f, ${V}>, sv: array<vec4f, ${V}>, e: array<vec4f, ${2*A}>, d: array<vec4f, ${2*A}>, n: vec4f }
struct P { x: vec3f, rho: f32, v: vec3f, c22: f32, c0: vec3f, c20: f32, c1: vec3f, c21: f32 }
`,tt=()=>`${xe()}@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> ps: array<P>;
@group(0) @binding(2) var<storage, read_write> sums: array<atomic<i32>>;
@group(0) @binding(2) var<storage, read_write> ints: array<vec4i>;
@group(0) @binding(2) var<storage, read_write> cells: array<vec4f>;
@group(0) @binding(3) var<storage, read> solid: array<u32>;
const SCALE = 1048576.0;
fn at(c: vec3i) -> i32 { let d = vec3i(u.dim.xyz); return c.x + d.x * (c.y + d.y * c.z); }
fn kernel(f: vec3f) -> array<vec3f, 3> { return array<vec3f, 3>(0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f)); }
fn byte(i: i32) -> u32 { return (solid[i >> 2] >> u32(8 * (i & 3))) & 255; }
fn low(m: u32) -> vec3f { return vec3f((vec3u(m) >> vec3u(0, 2, 4)) & vec3u(1)); }
fn cells_of(l: vec3f, h: vec3f) -> array<vec3i, 3> { let d = vec3i(u.dim.xyz); let s = vec3i(1, d.x, d.x * d.y); return array<vec3i, 3>(vec3i(l - 1.0) * s, vec3i(0), vec3i(1.0 - h) * s); }
fn turns_of(l: vec3f, h: vec3f) -> array<vec3f, 3> { return array<vec3f, 3>(1.0 - 2.0 * l, vec3f(1.0), 1.0 - 2.0 * h); }
@compute @workgroup_size(${U}) fn clear(@builtin(global_invocation_id) id: vec3u) { ints[id.x] = vec4i(0); }
@compute @workgroup_size(${U}) fn scatter(@builtin(global_invocation_id) id: vec3u) {
  let p = ps[id.x];
  let c = mat3x3f(p.c0, p.c1, vec3f(p.c20, p.c21, p.c22));
  let rho = p.rho - ${v(D)} * floor(p.rho * ${v(1/D)});
  let q = ${v(Pe)} * max(rho - ${v(C)}, 0.0) / max(rho, ${v(ue)});
  let a = c + mat3x3f(vec3f(q, 0.0, 0.0), vec3f(0.0, q, 0.0), vec3f(0.0, 0.0, q)) + (-4.0 * u.dim.w) * (c + transpose(c));
  let mid = floor(p.x);
  let w = kernel(p.x - mid - 0.5);
  let own = at(vec3i(mid));
  let l = low(byte(own));
  let h = low(byte(own) >> 1);
  let r = cells_of(l, h);
  let t = turns_of(l, h);
  let some = SCALE * sign(p.rho);
  for (var k = 0; k < 3; k++) { for (var j = 0; j < 3; j++) { for (var i = 0; i < 3; i++) {
    let m = vec4i(round(w[i].x * w[j].y * w[k].z * some * vec4f(vec3f(t[i].x, t[j].y, t[k].z) * (p.v + a * (mid - 0.5 + vec3f(vec3i(i, j, k)) - p.x)), 1.0)));
    let o = 4 * (own + r[i].x + r[j].y + r[k].z);
    atomicAdd(&sums[o], m.x);
    atomicAdd(&sums[o + 1], m.y);
    atomicAdd(&sums[o + 2], m.z);
    atomicAdd(&sums[o + 3], m.w);
  } } }
}
fn place(i: u32) -> vec3f { let d = vec3u(u.dim.xyz); return vec3f(vec3u(i % d.x, (i / d.x) % d.y, i / (d.x * d.y))); }
fn speed(i: u32) -> vec3f { let q = vec4f(ints[i]); return q.xyz / max(q.w, 1.0) * u.sv[0].w + u.g.xyz; }
fn put(i: u32, v: vec3f) { ints[i] = bitcast<vec4i>(vec4f(clamp(v, vec3f(-${v(F)}), vec3f(${v(F)})), f32(ints[i].w) / SCALE)); }
@compute @workgroup_size(${U}) fn grid(@builtin(global_invocation_id) id: vec3u) { put(id.x, speed(id.x)); }
@compute @workgroup_size(${U}) fn grid_bodies(@builtin(global_invocation_id) id: vec3u) {
  let c = place(id.x);
  var v = speed(id.x);
  for (var i = 0; i < ${V}; i++) {
    let d = c + 0.5 - u.s[i].xyz;
    v = select(v, u.sv[i].xyz, dot(d, d) < u.s[i].w * u.s[i].w);
  }
  put(id.x, v);
}
@compute @workgroup_size(${U}) fn gather(@builtin(global_invocation_id) id: vec3u) {
  let x = ps[id.x].x;
  let mid = floor(x);
  let w = kernel(x - mid - 0.5);
  let own = at(vec3i(mid));
  let l = low(byte(own));
  let h = low(byte(own) >> 1);
  let r = cells_of(l, h);
  let t = turns_of(l, h);
  var s = vec4f(0.0);
  var c = mat3x3f();
  for (var k = 0; k < 3; k++) { for (var j = 0; j < 3; j++) { for (var i = 0; i < 3; i++) {
    let q = w[i].x * w[j].y * w[k].z * vec4f(t[i].x, t[j].y, t[k].z, 1.0) * cells[own + r[i].x + r[j].y + r[k].z];
    let d = 4.0 * (mid - 0.5 + vec3f(vec3i(i, j, k)) - x);
    s += q;
    c += mat3x3f(q.xyz * d.x, q.xyz * d.y, q.xyz * d.z);
  } } }
  let v = clamp(s.xyz, vec3f(-${v(F)}), vec3f(${v(F)}));
  let rho = clamp(s.w * (1.0 - clamp(c[0].x + c[1].y + c[2].z, -${v(ce)}, ${v(ce)})), ${v(ue)}, ${v(D-1)});
  let E = c + transpose(c);
  ${Ke("let","ps[id.x].rho","u.org.w","u.sv[1].w")}  let to = clamp(x + v, mid + mix(vec3f(-1.0), vec3f(${v(R)}), l), mid + mix(vec3f(2.0), vec3f(${v(1-R)}), h));
  let e = abs(to - x);
  let ex = step(max(e.y, e.z), e.x);
  let ey = (1.0 - ex) * step(e.z, e.y);
  let n = x + (to - x) * mix(vec3f(1.0), vec3f(ex, ey, 1.0 - ex - ey), f32((byte(at(vec3i(floor(to)))) >> 6) & 1));
  var on = sign(ps[id.x].rho) * f32(1 - ((byte(own) >> 6) & 1));
  for (var i = 0; i < i32(u.n.z); i++) {
    let q = abs((n - u.d[2 * i].xyz) * u.d[2 * i + 1].xyz);
    on *= step(1.0, mix(max(q.x, max(q.y, q.z)), length(q), u.d[2 * i].w));
  }
  ps[id.x] = P(n, on * (rho + ${v(D)} * white), v, c[2].z, c[0], c[2].x, c[1], c[2].y);
}
@compute @workgroup_size(${U}) fn pour(@builtin(global_invocation_id) id: vec3u) {
  let j = f32(id.x);
  if (j >= u.e[7].w) { return; }
  let a = step(u.e[1].w, j);
  let b = step(u.e[3].w, j);
  let c = step(u.e[5].w, j);
  let i = 2 * i32(a + b + c);
  let first = max(a * u.e[1].w, max(b * u.e[3].w, c * u.e[5].w));
  let v = u.e[i + 1];
  let z = v.xyz / max(length(v.xyz), 1e-9);
  let x = normalize(cross(mix(${ye("vec3f")}, step(0.99, abs(z.y))), z));
  let all = u32(u.n.y);
  let n = u32(u.e[7].w);
  let own = all / n;
  let by = (own + ${ne-1}) / ${ne};
  let k = (u32(u.n.x) + id.x) % all;
  var to = k;
  for (var q = 1u; q * by < own && ps[to].rho > 0.0; q++) { to = (u32(u.n.x) + q * by * n + (id.x + q) % n) % all; }
  to = select(to, k, ps[to].rho > 0.0);
  let r = u.e[i].w * sqrt(f32(k * ${ve[0]}) / 4294967296.0);
  let t = f32(k * ${ve[1]}) / 4294967296.0 * 6.2831853;
  let p = u.e[i].xyz + (x * cos(t) + cross(z, x) * sin(t)) * r + v.xyz * ((j - first + 0.5) / (v.w - first) * u.n.w);
  ps[to] = P(clamp(p, vec3f(${de}), u.dim.xyz - ${de}), ${v(C)}, v.xyz, 0.0, vec3f(0.0), 0.0, vec3f(0.0), 0.0);
}
`,it=(e,t)=>`${e}${t}${xe()}@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var<storage, read> ps: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) ball: vec2f }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let p = u.org.xyz + (ps[i].x - ps[i].v * u.g.w) * u.org.w;
  let r = ${v(te)} * u.org.w * sign(ps[i].rho);
  let z = normalize(frame.camera_time.xyz - p);
  let x = normalize(cross(mix(${ye("vec3f")}, step(0.99, abs(z.y))), z));
  return V(frame.view_proj * vec4f(p + (x * q.x + cross(z, x) * q.y) * r, 1.0), q, vec2f((frame.view_proj * vec4f(p, 1.0)).w, r));
}
@fragment fn fs(v: V) -> @location(0) vec4f { return liquid_splat(v.pos.xy, v.uv, u.opt.xyz, v.ball); }
@vertex fn vs_foam(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> V {
  let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let i = ii / ${K};
  let vp = frame.view_proj;
  ${He("let","vec4f((vec4u(h) >> vec4u(0, 8, 16, 24)) & vec4u(255))","ps[i].rho",`f32(ii % ${K})`,"u32","u.org.w","li.rect.y")}
  let p = u.org.xyz + (ps[i].x - ps[i].v * u.g.w + (a.xyz * 2.0 - 1.0) * ${v(Ce)}) * u.org.w;
  let at = vp * vec4f(p, 1.0);
  ${Ze("let","vec3f")}
  let z = normalize(frame.camera_time.xyz - p);
  let go = ps[i].v * u.org.w;
  ${Je("let","vec3f")}
  return V(vp * vec4f(p + x * (q.x * (r + reach * step(1e-9, r))) + cross(z, x) * (q.y * r), 1.0), q, vec2f(at.w, wide * wide / (r * r + 1e-12)));
}
@fragment fn fs_foam(v: V) -> @location(0) vec4f {
  let over = li.v.x - textureLoad(li_scene, vec2i(v.pos.xy * 0.5), 0).a;
  return vec4f(${et("v.uv","v.ball","u.org.w")});
}
`,rt=e=>t=>{let i=e?"vec3<f32>":"vec3",r=(o,u,c)=>{if(!o.includes(u))throw new Error(`fluid3d foam: ${u}`);return o.replace(u,()=>c)},l=e?`@group(1) @binding(3) var li_foam: texture_2d<f32>;
${t}`:r(t,"uniform highp sampler2D t_li_scene;",`uniform highp sampler2D t_li_scene;
uniform highp sampler2D t_li_foam;`);return r(r(r(l,"cover < 0.05) { discard; }",`cover < 0.05) { discard; }
  ${e?"let sud = textureLoad(li_foam, vec2<i32>(i.pos.xy), 0).r":"float sud = texelFetch(t_li_foam, ivec2(gl_FragCoord.xy), 0).r"};
  ${e?"let":"float"} lace = sud * (0.35 + 0.55 * sud);`),"exp(-m.rgb) * (1.0 - F)","exp(-m.rgb) * ((1.0 - F) * (1.0 - lace))"),`${i}(0.0), ${i}(0.02), 0.08, 1.0, ${i}(0.0))`,`${i}(${he} * lace), ${i}(0.02 - 0.02 * lace), mix(0.08, 1.0, lace), 1.0, ${i}(${he} * lace) * sh9_irradiance(N) / PI)`)},me={srcFactor:"one",dstFactor:"one"};function at(e,t,i,r,l){let o=e.device,u=GPUShaderStage.VERTEX,c=GPUShaderStage.FRAGMENT,d=GPUShaderStage.COMPUTE,n="fluid3d",s=new We(t,i,r,e.frame),a=(p,y,g)=>({binding:p,visibility:y,buffer:{type:g}}),f=o.createBindGroupLayout({label:n,entries:[a(0,d,"uniform"),a(1,d,"storage"),a(2,d,"storage"),a(3,d,"read-only-storage")]}),m=o.createBindGroupLayout({label:n,entries:[a(0,u,"uniform")]}),b=o.createBindGroupLayout({label:n,entries:[a(0,u|c,"uniform"),a(1,u,"read-only-storage")]}),$=(p,...y)=>o.createBindGroup({label:n,layout:p,entries:y.map((g,q)=>({binding:q,resource:{buffer:g}}))}),M=o.createBindGroup({label:n,layout:m,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}}]}),h,_,G,x=null,w=async()=>{let p=o.createShaderModule({label:n,code:tt()}),y=o.createPipelineLayout({bindGroupLayouts:[f]}),g=o.createShaderModule({label:"fluid3d-draw",code:it(e.structs,l.splat)}),q=(k,E)=>o.createRenderPipelineAsync({label:`fluid3d-draw${k}`,layout:o.createPipelineLayout({bindGroupLayouts:[m,b,l.layout]}),vertex:{module:g,entryPoint:`vs${k}`},fragment:{module:g,entryPoint:`fs${k}`,targets:[E]},primitive:{topology:"triangle-strip"}});[_,G,...h]=await Promise.all([q("",l.target),q("_foam",{format:"r8unorm",blend:{color:me,alpha:me}}),...["clear","scatter","grid","grid_bodies","gather","pour"].map(k=>o.createComputePipelineAsync({label:`fluid3d-${k}`,layout:y,compute:{module:p,entryPoint:k}}))])},H,P=null,we={label:n},N=(p,y,g)=>{p.setPipeline(y),p.dispatchWorkgroups(Math.ceil(g/U))},ge=(p,y,g,q)=>{if(o.queue.writeBuffer(p.ubo,0,s.u),y===0)return;P??=H.beginComputePass(we),P.setBindGroup(0,p.solve);let{cells:k,count:E}=p.water;q>0&&N(P,h[5],q);for(let S=0;S<y;S++)N(P,h[0],k),N(P,h[1],E),N(P,h[g?3:2],k),N(P,h[4],E)},be={name:"fluid3d",reads:[],writes:[],encode(p){H=p,s.frame(ge),P?.end(),P=null}};e.graph.addPass(be,"main");let ie=(p,y,g,q)=>{p.setPipeline(g),p.setBindGroup(0,M),p.setBindGroup(1,y.draw),p.draw(4,q*y.water.count)},$e=(p,y)=>ie(p,y,_,1),ze=(p,y)=>ie(p,y,G,K),re={near:0,smooth:0,scan:()=>s.scan(re),simulate(){},draw(p){s.draw(p,$e)}};l.attach(re);let ae={view:void 0,loadOp:"clear",storeOp:"store"},_e={label:T,colorAttachments:[ae]},le={name:T,reads:["liquid-a"],writes:[T],encode(p,y){ae.view=y.view(T);let g=p.beginRenderPass(_e);y.viewport(g,le.index),l.surface(g),s.draw(g,ze,!0),g.end()}};return l.foam(le,T,Te,rt(!0)),{async create(p,y){await(x??=w());let g=[],{solid:q}=y,k=y.count*64,E=Math.ceil(y.cells/U)*U*16,S=(B,O)=>{let X=o.createBuffer({label:n,size:B,usage:O|GPUBufferUsage.COPY_DST});return g.push(X),X},j={water:y,epoch:-1,first:0,due:new Float64Array(A),held:!1,poolBytes:k+E+q.length+J*16,solve:null,draw:null,ubo:null,fill(){let B=S(k,GPUBufferUsage.STORAGE),O=j.ubo=S(J*16,GPUBufferUsage.UNIFORM),X=S(E,GPUBufferUsage.STORAGE),oe=S(q.length,GPUBufferUsage.STORAGE);o.queue.writeBuffer(oe,0,q),j.solve=$(f,O,B,X,oe),j.draw=$(b,O,B)},drop(){for(let B of g)B.destroy();g=[],j.solve=j.draw=j.ubo=null,j.epoch=-1},start(){let{a:B,live:O}=Qe(y,16);return o.queue.writeBuffer(g[0],0,B),O}};return s.add(p,j)}}}var lt=53;function ot(e){let t=new DataView(e.buffer),i=t.getUint32(Q.addr+16,!0);for(let r=0;r<i;r++){let l=Q.addr+Q.bytes+r*16;if(t.getUint32(l+0,!0)===lt)return t.getUint32(l+4,!0)}return 0}function st(e){let t=e.render.seam,i=(e.render.ext??e.gpu.ext)?.liquid,r=e.core?ot(e.core):0,l={supported:!1,waters:0,steps:0,draws:0,skipped:0,totalSteps:0,bytes:0};e.report?.("fluid3d",l);let o="unit render-liquid";t&&e.core&&r!==0&&i&&(o=t.kind==="webgpu"?at(t,e.core,r,l,i):null(t,e.core,r,l,i,e.options?.fluid3d==="16f")),typeof o=="string"?console.warn(`[weft/fluid3d] no water: ${o} is missing`):l.supported=!0;let u=e.core?new DataView(e.core.buffer).getUint32(Q.addr+qe.runtimeCaps+16,!0)&255:0;e.addLoader({kind:32,async load(c,d,n){let s=new Uint8Array(await(await e.fetchBytes(c,d)).arrayBuffer()),a=Xe(s,t?.kind==="webgl2",u===0?3:u-1);if(a===null)throw{assetError:4};let f=s.slice(0,340);if(a===0||typeof o=="string")return{resource:{destroy(){}},residentKib:0,meta:f};try{let m=await o.create(n,a);if(d.aborted)throw m.destroy(),d.reason??new Error("aborted");return{resource:m,residentKib:Math.ceil(m.bytes/1024),meta:f}}catch(m){throw d.aborted?m:(console.warn(`[weft/fluid3d] ${c.artifact}: ${m?.message??m}`),{assetError:4})}}})}var ct=1700835424;export{ct as abi,st as installWorker};
