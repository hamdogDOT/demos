var fe={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},I={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},ae=1024;var he=48,ve=256,je=1<<20,pe=(e,t)=>e+t>>>2,Ae=ae*32,Se=ae*4,Ee=ve*he,ye=class{constructor(e,t,r){this.u32=e,this.word=t,this.ids=r}bytes=0;#t=[];#l=0;#i=!1;add(e,t){(this.u32[this.word>>>2]&256)===0&&this.#a(t),this.#t.push({id:e,e:t}),this.#i=!0}remove(e){let t=this.#t.findIndex(r=>r.e===e);t>=0&&this.#t.splice(t,1),this.#o(e)}hold(e){if(!(e.held||e.failed))try{this.#a(e)}catch(t){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",t)}}#a(e){if(!e.held){try{e.fill()}catch(t){throw e.drop(),t}e.held=!0,this.bytes+=e.poolBytes}}#o(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#l&&!this.#i)return;this.#l=e,this.#i=!1;let t=e&255,r=this.ids>>>2,a=!1;for(let{id:o,e:l}of this.#t){let c=!1;for(let u=0;u<t;u++)this.u32[r+u]===o&&(c=!0);if(c)this.#o(l),l.failed=!1;else if(!l.held&&!l.failed){if(a||(e&256)!==0){this.#i=!0;continue}this.hold(l),a=!0}}}},L=8,_=2,E=.9,Q=.65,Z=1,me=4*Z*Z,X=.5,ee=.01,N=.001,we=.1,be=1/(L*4/3*Math.PI*Q**3),T=8,j=4,le=4+2*T,K=le+2*j,R=K+2*j,J=R+1,te=256,U=64,xe=65535*U,ge=256,W=8,ze=768,S=1/120;function $e(e,t,r=3){let a=new DataView(e.buffer,e.byteOffset,e.byteLength),o=8;if(e.byteLength<o+328||a.getUint16(0,!0)!==19799||a.getUint16(2,!0)!==1||a.getUint32(4,!0)!==e.byteLength)return null;let l=y=>a.getUint32(o+y,!0),c=(y,z)=>Array.from({length:z},(k,q)=>a.getFloat32(o+y+4*q,!0)),u=8*r+(t?4:0),f=l(136+u),n=l(12),s=c(0,3),i=c(24,3),[d,h]=[c(20,1)[0],c(36,1)[0]],b=Array.from({length:Math.min(n,4)},(y,z)=>c(40+24*z,6));if(f===0)return 0;let x=c(200+u,1)[0],w=[0,4,8].map(y=>l(232+3*u+y)),v=w[0]*w[1]*w[2];if(f<1024||f>65536||n>4||!(h>0)||!(d>=0)||!s.every(y=>y>0)||!(Math.abs(x**3*f/(L*h)-1)<.001)||!(v<=xe)||!w.every((y,z)=>y<=ge&&y>=2+2*_&&(y-2*_)*x>.9999*s[z])||![d,...i].every(Number.isFinite)||!b.every(y=>[0,1,2].every(z=>y[z]>=0&&y[z+3]>y[z]&&y[z+3]<=s[z])))return null;let g=l(168+u);return g!==0&&(g<o+328||g+Math.ceil(v/8)>e.byteLength)?null:{cell:x,dim:w,cells:v,tiles:Math.ceil(Math.sqrt(w[2]*w[1]/w[0])),count:f-f%U,volume:h,viscosity:d,absorb:i,boxes:b,solid:Me(w,g===0?null:e.subarray(g))}}function Me(e,t){let[r,a,o]=e,l=r*a*o,c=new Uint8Array(Math.ceil(l/4)*4),u=[1,r,r*a],f=(n,s)=>n>=_&&n<s-_;for(let n=0,s=0;n<o;n++)for(let i=0;i<a;i++)for(let d=0;d<r;d++,s++)(!f(d,r)||!f(i,a)||!f(n,o)||t!==null&&(t[s>>3]>>(s&7)&1)!==0)&&(c[s]=64);for(let n=0;n<l;n++)for(let s=0;s<6;s++){let i=n+(s%2===0?-1:1)*u[s>>1];(i<0||i>=l||(c[i]&64)!==0)&&(c[n]|=1<<s)}return c}function _e(e,t){let r=new Float32Array(e.count*t),a=e.boxes.reduce((n,s)=>n+(s[3]-s[0])*(s[4]-s[1])*(s[5]-s[2]),0),o=1,l=0,c=0,u=0,f=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/42949672960-.05);e.boxes.forEach((n,s)=>{let i=[0,1,2].map(g=>(n[g+3]-n[g])/e.cell),d=l;c+=i[0]*i[1]*i[2]*L;let h=s===e.boxes.length-1&&a>.999*e.volume?e.count:Math.min(Math.round(c),e.count),b=h-d,x=Math.max(Math.round(i[0]*2),1),w=Math.max(Math.round(i[2]*2),1),v=Math.ceil(b/(x*w));for(;l<h;l++){let g=l-d,y=[g%x,Math.floor(g/(x*w)),Math.floor(g/x)%w],z=[x,v,w];for(let k=0;k<3;k++)r[u*t+k]=Math.min(Math.max(_+n[k]/e.cell+(y[k]+.5)/z[k]*i[k]+f(),_+N),e.dim[k]-_-N);(e.solid[Math.floor(r[u*t])+e.dim[0]*(Math.floor(r[u*t+1])+e.dim[1]*Math.floor(r[u*t+2]))]&64)===0&&(r[u++*t+3]=L)}});for(let n=u;n<e.count;n++)r.fill(_+N,n*t,n*t+3);return{a:r,live:u}}var ke=class{constructor(e,t,r,a){this.off=t,this.stats=r,this.fr=a,this.#l=new Uint32Array(e.buffer),this.#i=new Float32Array(e.buffer),this.#a=new ye(this.#l,t+4,t+16),this.#o=this.#l[t>>>2]}u=new Float32Array(4*J);#t=new Map;#l;#i;#a;#o;#r(e,t){return this.off+ze*(1+e)+t>>>2}#e(e,t){return this.#l[this.#r(e,t)]}#s(e){return(this.#e(e,36)&1)!==0?this.#t.get(this.#e(e,28)):void 0}frame(e){let t=this.stats,r=this.#l[this.off>>>2],a=r!==this.#o;this.#o=r,t.steps=t.draws=t.skipped=0,this.#a.frame();for(let o=0;o<W;o++){let l=this.#e(o,28),c=a?Math.min(this.#e(o,40),4):0;if(l===0||c===0&&(this.#e(o,36)&1)===0)continue;let u=this.#t.get(l);if(u!==void 0&&this.#a.hold(u),u===void 0||!u.held){t.skipped++;continue}let f=this.#e(o,32);u.epoch!==f&&(u.epoch=f,u.first=u.start()%u.water.count,u.due.fill(0)),this.#u(o,u.water),e(u,c,this.#e(o,44)>0,this.#n(o,u,c)),t.steps+=c}t.totalSteps+=t.steps,t.bytes=this.#a.bytes}#u(e,t){let r=this.u,a=this.#i,o=1/t.cell,l=this.#r(e,16),c=this.#r(e,0),u=this.#r(e,48),f=this.#r(e,176);for(let i=0;i<3;i++)r[i]=t.dim[i],r[4+i]=a[l+i]*S*S*o,r[8+i]=a[c+i]-_*t.cell,r[12+i]=t.absorb[i]*be;r[3]=t.viscosity*S*o*o,r[7]=1-a[this.#r(e,12)],r[11]=t.cell,r[15]=t.tiles;let n=this.#e(e,44);for(let i=0;i<8;i++)for(let d=0;d<4;d++){let h=4*i+d,b=i<n?o:0;r[16+h]=a[u+h]*b+(d<3?_:0),r[48+h]=a[f+h]*b*S}r[4*(4+T)+3]=1-(a[this.#r(e,304)]+we)*S;let s=this.#r(e,448);for(let i=0;i<2*j;i+=2){for(let d=0;d<3;d++)r[4*(K+i)+d]=a[s+4*i+d]*o+_,r[4*(K+i)+4+d]=t.cell/a[s+4*i+4+d];r[4*(K+i)+3]=a[s+4*i+3]}r[4*R+1]=t.count,r[4*R+2]=Math.min(this.#e(e,312),j)}#n(e,t,r){let a=this.u,o=this.#i,l=t.water,c=1/l.cell,u=this.#r(e,320),f=this.#e(e,308),n=0;for(let s=0;s<j;s++){let i=u+8*s,d=4*(le+2*s),h=s<f?o[i+3]*S*c*c*c:0,b=0;for(let v=0;v<3;v++)a[d+v]=o[i+v]*c+_,a[d+4+v]=o[i+4+v]*S*c,b+=a[d+4+v]**2;if(b=Math.sqrt(b),b>E)for(let v=4;v<7;v++)a[d+v]*=E/b;a[d+3]=Math.sqrt(h/(Math.PI*Math.min(b,E)+1e-9));let x=h>0?t.due[s]+h*L*r:0,w=Math.min(Math.floor(x),l.count-n);t.due[s]=x-Math.floor(x),a[d+7]=n+=w}return a[4*R]=t.first,a[4*R+3]=r,t.first=(t.first+n)%l.count,n}scan(e){let{fr:t}=this,r=this.#i,a=t.base+t.u32[pe(t.desc,80)]+64>>>2,o=0,l=1/0,c=0;for(let u=0;u<W;u++){let f=this.#s(u);if(f===void 0)continue;let n=this.#r(u,0),s=0;for(let i=0;i<3;i++){let d=r[a+i]-r[n+i],h=d-Math.min(Math.max(d,0),(f.water.dim[i]-2*_)*f.water.cell);s+=h*h}o++,l=Math.min(l,s),c=Math.max(c,2*Q*f.water.cell)}return e.near=Math.sqrt(l),e.smooth=c,o}draw(e,t){for(let r=0;r<W;r++){let a=this.#s(r);a===void 0||!a.held||a.epoch!==this.#e(r,32)||(t(e,a),this.stats.draws++)}}add(e,t){this.#a.add(e,t),this.#t.set(e,t),this.stats.waters++;let r=!1;return{bytes:t.poolBytes,destroy:()=>{r||(r=!0,this.#t.get(e)===t&&this.#t.delete(e),this.stats.waters--,this.#a.remove(t))}}}},M=e=>Number.isInteger(e)?e.toFixed(1):String(e),re=M(_+N),ie=["3242174889u","2447445415u"],oe=e=>`${e}(0.0, 1.0, 0.0), ${e}(1.0, 0.0, 0.0)`,se=()=>`struct U { dim: vec3f, nu: f32, g: vec3f, back: f32, org: vec3f, cell: f32, opt: vec3f, tiles: f32, s: array<vec4f, ${T}>, sv: array<vec4f, ${T}>, e: array<vec4f, ${2*j}>, d: array<vec4f, ${2*j}>, n: vec4f }
struct P { x: vec3f, rho: f32, v: vec3f, c22: f32, c0: vec3f, c20: f32, c1: vec3f, c21: f32 }
`,qe=()=>`${se()}@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var<storage, read_write> ps: array<P>;
@group(0) @binding(2) var<storage, read_write> sums: array<atomic<i32>>;
@group(0) @binding(2) var<storage, read_write> ints: array<vec4i>;
@group(0) @binding(2) var<storage, read_write> cells: array<vec4f>;
@group(0) @binding(3) var<storage, read> solid: array<u32>;
const SCALE = 1048576.0;
fn at(c: vec3i) -> i32 { let d = vec3i(u.dim); return c.x + d.x * (c.y + d.y * c.z); }
fn kernel(f: vec3f) -> array<vec3f, 3> { return array<vec3f, 3>(0.5 * (0.5 - f) * (0.5 - f), 0.75 - f * f, 0.5 * (0.5 + f) * (0.5 + f)); }
fn byte(i: i32) -> u32 { return (solid[i >> 2] >> u32(8 * (i & 3))) & 255; }
fn low(m: u32) -> vec3f { return vec3f((vec3u(m) >> vec3u(0, 2, 4)) & vec3u(1)); }
fn cells_of(l: vec3f, h: vec3f) -> array<vec3i, 3> { let d = vec3i(u.dim); let s = vec3i(1, d.x, d.x * d.y); return array<vec3i, 3>(vec3i(l - 1.0) * s, vec3i(0), vec3i(1.0 - h) * s); }
fn turns_of(l: vec3f, h: vec3f) -> array<vec3f, 3> { return array<vec3f, 3>(1.0 - 2.0 * l, vec3f(1.0), 1.0 - 2.0 * h); }
@compute @workgroup_size(${U}) fn clear(@builtin(global_invocation_id) id: vec3u) { ints[id.x] = vec4i(0); }
@compute @workgroup_size(${U}) fn scatter(@builtin(global_invocation_id) id: vec3u) {
  let p = ps[id.x];
  let c = mat3x3f(p.c0, p.c1, vec3f(p.c20, p.c21, p.c22));
  let q = ${M(me)} * max(p.rho - ${M(L)}, 0.0) / max(p.rho, ${M(ee)});
  let a = c + mat3x3f(vec3f(q, 0.0, 0.0), vec3f(0.0, q, 0.0), vec3f(0.0, 0.0, q)) + (-4.0 * u.nu) * (c + transpose(c));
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
fn place(i: u32) -> vec3f { let d = vec3u(u.dim); return vec3f(vec3u(i % d.x, (i / d.x) % d.y, i / (d.x * d.y))); }
fn speed(i: u32) -> vec3f { let q = vec4f(ints[i]); return q.xyz / max(q.w, 1.0) * u.sv[0].w + u.g; }
fn put(i: u32, v: vec3f) { ints[i] = bitcast<vec4i>(vec4f(clamp(v, vec3f(-${M(E)}), vec3f(${M(E)})), f32(ints[i].w) / SCALE)); }
@compute @workgroup_size(${U}) fn grid(@builtin(global_invocation_id) id: vec3u) { put(id.x, speed(id.x)); }
@compute @workgroup_size(${U}) fn grid_bodies(@builtin(global_invocation_id) id: vec3u) {
  let c = place(id.x);
  var v = speed(id.x);
  for (var i = 0; i < ${T}; i++) {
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
  let v = clamp(s.xyz, vec3f(-${M(E)}), vec3f(${M(E)}));
  let rho = max(s.w * (1.0 - clamp(c[0].x + c[1].y + c[2].z, -${M(X)}, ${M(X)})), ${M(ee)});
  let to = clamp(x + v, mid + mix(vec3f(-1.0), vec3f(${M(N)}), l), mid + mix(vec3f(2.0), vec3f(${M(1-N)}), h));
  let e = abs(to - x);
  let ex = step(max(e.y, e.z), e.x);
  let ey = (1.0 - ex) * step(e.z, e.y);
  let n = x + (to - x) * mix(vec3f(1.0), vec3f(ex, ey, 1.0 - ex - ey), f32((byte(at(vec3i(floor(to)))) >> 6) & 1));
  var on = sign(ps[id.x].rho) * f32(1 - ((byte(own) >> 6) & 1));
  for (var i = 0; i < i32(u.n.z); i++) {
    let q = abs((n - u.d[2 * i].xyz) * u.d[2 * i + 1].xyz);
    on *= step(1.0, mix(max(q.x, max(q.y, q.z)), length(q), u.d[2 * i].w));
  }
  ps[id.x] = P(n, on * rho, v, c[2].z, c[0], c[2].x, c[1], c[2].y);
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
  let x = normalize(cross(mix(${oe("vec3f")}, step(0.99, abs(z.y))), z));
  let all = u32(u.n.y);
  let n = u32(u.e[7].w);
  let own = all / n;
  let by = (own + ${te-1}) / ${te};
  let k = (u32(u.n.x) + id.x) % all;
  var to = k;
  for (var q = 1u; q * by < own && ps[to].rho > 0.0; q++) { to = (u32(u.n.x) + q * by * n + (id.x + q) % n) % all; }
  to = select(to, k, ps[to].rho > 0.0);
  let r = u.e[i].w * sqrt(f32(k * ${ie[0]}) / 4294967296.0);
  let t = f32(k * ${ie[1]}) / 4294967296.0 * 6.2831853;
  let p = u.e[i].xyz + (x * cos(t) + cross(z, x) * sin(t)) * r + v.xyz * ((j - first + 0.5) / (v.w - first) * u.n.w);
  ps[to] = P(clamp(p, vec3f(${re}), u.dim - ${re}), ${M(L)}, v.xyz, 0.0, vec3f(0.0), 0.0, vec3f(0.0), 0.0);
}
`,Pe=(e,t)=>`${e}${t}${se()}@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var<uniform> u: U;
@group(1) @binding(1) var<storage, read> ps: array<P>;
struct V { @builtin(position) pos: vec4f, @location(0) uv: vec2f, @location(1) @interpolate(flat) ball: vec2f }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) i: u32) -> V {
  let q = vec2f(f32(vi & 1u), f32(vi >> 1u)) * 2.0 - 1.0;
  let p = u.org + (ps[i].x - ps[i].v * u.back) * u.cell;
  let r = ${M(Q)} * u.cell * sign(ps[i].rho);
  let z = normalize(frame.camera_pos - p);
  let x = normalize(cross(mix(${oe("vec3f")}, step(0.99, abs(z.y))), z));
  return V(frame.view_proj * vec4f(p + (x * q.x + cross(z, x) * q.y) * r, 1.0), q, vec2f((frame.view_proj * vec4f(p, 1.0)).w, r));
}
@fragment fn fs(v: V) -> @location(0) vec4f { return liquid_splat(v.pos.xy, v.uv, u.opt, v.ball); }
`;function Ue(e,t,r,a,o){let l=e.device,c=GPUShaderStage.VERTEX,u=GPUShaderStage.FRAGMENT,f=GPUShaderStage.COMPUTE,n="fluid3d",s=new ke(t,r,a,e.frame),i=(p,m,$)=>({binding:p,visibility:m,buffer:{type:$}}),d=l.createBindGroupLayout({label:n,entries:[i(0,f,"uniform"),i(1,f,"storage"),i(2,f,"storage"),i(3,f,"read-only-storage")]}),h=l.createBindGroupLayout({label:n,entries:[i(0,c,"uniform")]}),b=l.createBindGroupLayout({label:n,entries:[i(0,c|u,"uniform"),i(1,c,"read-only-storage")]}),x=(p,...m)=>l.createBindGroup({label:n,layout:p,entries:m.map(($,P)=>({binding:P,resource:{buffer:$}}))}),w=l.createBindGroup({label:n,layout:h,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}}]}),v,g,y=null,z=async()=>{let p=l.createShaderModule({label:n,code:qe()}),m=l.createPipelineLayout({bindGroupLayouts:[d]}),$=l.createShaderModule({label:"fluid3d-draw",code:Pe(e.structs,o.splat)});[g,...v]=await Promise.all([l.createRenderPipelineAsync({label:"fluid3d-draw",layout:l.createPipelineLayout({bindGroupLayouts:[h,b,o.layout]}),vertex:{module:$,entryPoint:"vs"},fragment:{module:$,entryPoint:"fs",targets:[o.target]},primitive:{topology:"triangle-strip"}}),...["clear","scatter","grid","grid_bodies","gather","pour"].map(P=>l.createComputePipelineAsync({label:`fluid3d-${P}`,layout:m,compute:{module:p,entryPoint:P}}))])},k,q=null,ue={label:n},C=(p,m,$)=>{p.setPipeline(m),p.dispatchWorkgroups(Math.ceil($/U))},ne=(p,m,$,P)=>{if(l.queue.writeBuffer(p.ubo,0,s.u),m===0)return;q??=k.beginComputePass(ue),q.setBindGroup(0,p.solve);let{cells:V,count:O}=p.water;P>0&&C(q,v[5],P);for(let A=0;A<m;A++)C(q,v[0],V),C(q,v[1],O),C(q,v[$?3:2],V),C(q,v[4],O)},ce={name:"fluid3d",reads:[],writes:[],encode(p){k=p,s.frame(ne),q?.end(),q=null}};e.graph.addPass(ce,"main");let de=(p,m)=>{p.setPipeline(g),p.setBindGroup(0,w),p.setBindGroup(1,m.draw),p.draw(4,m.water.count)},H={near:0,smooth:0,scan:()=>s.scan(H),simulate(){},draw(p){s.draw(p,de)}};return o.attach(H),{async create(p,m){await(y??=z());let $=[],{solid:P}=m,V=m.count*64,O=Math.ceil(m.cells/U)*U*16,A=(G,F)=>{let D=l.createBuffer({label:n,size:G,usage:F|GPUBufferUsage.COPY_DST});return $.push(D),D},B={water:m,epoch:-1,first:0,due:new Float64Array(j),held:!1,poolBytes:V+O+P.length+J*16,solve:null,draw:null,ubo:null,fill(){let G=A(V,GPUBufferUsage.STORAGE),F=B.ubo=A(J*16,GPUBufferUsage.UNIFORM),D=A(O,GPUBufferUsage.STORAGE),Y=A(P.length,GPUBufferUsage.STORAGE);l.queue.writeBuffer(Y,0,P),B.solve=x(d,F,G,D,Y),B.draw=x(b,F,G)},drop(){for(let G of $)G.destroy();$=[],B.solve=B.draw=B.ubo=null,B.epoch=-1},start(){let{a:G,live:F}=_e(m,16);return l.queue.writeBuffer($[0],0,G),F}};return s.add(p,B)}}}var Be=53;function Ge(e){let t=new DataView(e.buffer),r=t.getUint32(I.addr+16,!0);for(let a=0;a<r;a++){let o=I.addr+I.bytes+a*16;if(t.getUint32(o+0,!0)===Be)return t.getUint32(o+4,!0)}return 0}function Le(e){let t=e.render.seam,r=(e.render.ext??e.gpu.ext)?.liquid,a=e.core?Ge(e.core):0,o={supported:!1,waters:0,steps:0,draws:0,skipped:0,totalSteps:0,bytes:0};e.report?.("fluid3d",o);let l="unit render-liquid";t&&e.core&&a!==0&&r&&(l=t.kind==="webgpu"?Ue(t,e.core,a,o,r):null(t,e.core,a,o,r,e.options?.fluid3d==="16f")),typeof l=="string"?console.warn(`[weft/fluid3d] no water: ${l} is missing`):o.supported=!0;let c=e.core?new DataView(e.core.buffer).getUint32(I.addr+fe.runtimeCaps+16,!0)&255:0;e.addLoader({kind:32,async load(u,f,n){let s=new Uint8Array(await(await e.fetchBytes(u,f)).arrayBuffer()),i=$e(s,t?.kind==="webgl2",c===0?3:c-1);if(i===null)throw{assetError:4};let d=s.slice(0,336);if(i===0||typeof l=="string")return{resource:{destroy(){}},residentKib:0,meta:d};try{let h=await l.create(n,i);if(f.aborted)throw h.destroy(),f.reason??new Error("aborted");return{resource:h,residentKib:Math.ceil(h.bytes/1024),meta:d}}catch(h){throw f.aborted?h:(console.warn(`[weft/fluid3d] ${u.artifact}: ${h?.message??h}`),{assetError:4})}}})}export{Le as installWorker};
