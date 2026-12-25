var pe=`fn ssr_turn(v: vec3<f32>, m: mat4x4<f32>) -> vec3<f32> {
  let h = normalize(cross(vec3(m[0].x, m[1].x, m[2].x), vec3(m[0].y, m[1].y, m[2].y))) - vec3(0.0, 1.0, 0.0);
  let l = dot(h, h);
  return v - h * select(0.0, 2.0 * dot(v, h) / max(l, 1e-6), l > 1e-6);
}
`,me=`vec3 ssr_turn(vec3 v, mat4 m) {
  vec3 h = normalize(cross(vec3(m[0].x, m[1].x, m[2].x), vec3(m[0].y, m[1].y, m[2].y))) - vec3(0.0, 1.0, 0.0);
  float l = dot(h, h);
  return v - h * (l > 1e-6 ? 2.0 * dot(v, h) / l : 0.0);
}
`,Ce=pe+`fn ssr_pack(n: vec3<f32>, m: mat4x4<f32>) -> vec2<f32> {
  let t = ssr_turn(n, m);
  return t.xz / max(1.0 + t.y, 1e-3);
}
`,Ne=me+`vec2 ssr_pack(vec3 n, mat4 m) {
  vec3 t = ssr_turn(n, m);
  return t.xz / max(1.0 + t.y, 1e-3);
}
`,be=`fn ssr_facing(e: vec2<f32>) -> vec3<f32> {
  let k = 2.0 / (1.0 + dot(e, e));
  return vec3(e.x * k, k - 1.0, e.y * k);
}
`,ze=`vec3 ssr_facing(vec2 e) {
  float k = 2.0 / (1.0 + dot(e, e));
  return vec3(e.x * k, k - 1.0, e.y * k);
}
`,ke=pe+be+`fn ssr_normal(e: vec2<f32>, m: mat4x4<f32>) -> vec3<f32> { return ssr_turn(ssr_facing(e), m); }
`,qe=me+ze+`vec3 ssr_normal(vec2 e, mat4 m) { return ssr_turn(ssr_facing(e), m); }
`,R=8,he=44+R*4,xe="0.8824969, 0.6065307, 0.3246525, 0.1353353",J=`struct Ssao { inv_vp: mat4x4<f32>, vp: mat4x4<f32>, k: vec4<f32>, size: vec4<f32>, misc: vec4<f32>, kernel: array<vec4<f32>, ${R}> }
@group(0) @binding(0) var<uniform> u: Ssao;
@vertex
fn vs_ssao(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
fn full(q: vec2<i32>) -> vec2<i32> { return (q * 2 + 1) * vec2<i32>(u.size.xy) / (2 * vec2<i32>(u.size.zw)); }
`;function Pe(e){return J+`@group(0) @binding(1) var depth_tex: ${e?"texture_depth_multisampled_2d":"texture_depth_2d"};
@fragment
fn fs_depth(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  return vec4(textureLoad(depth_tex, full(vec2<i32>(fc.xy)), 0), 0.0, 0.0, 1.0);
}
`}function Te(e=!1){return J+(e?ke:"")+`@group(0) @binding(1) var hd: texture_2d<f32>;
@group(0) @binding(2) var tex2: texture_2d<f32>;
fn load_d(q: vec2<i32>) -> f32 { return textureLoad(hd, clamp(q, vec2<i32>(0), vec2<i32>(u.size.zw) - 1), 0).r; }
fn view_w(z: f32) -> f32 { return u.k.y / (z - u.k.x); }
@fragment
fn fs_occ(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let uv = fc.xy / u.size.zw;
  let d = load_d(vec2<i32>(fc.xy));
  let sn = textureLoad(tex2, full(vec2<i32>(fc.xy)), 0);
  if (d <= 0.0 || sn.${e?"z":"a"} <= 0.0 || u.k.y == 0.0) { return vec4(1.0); }
  let n = ${e?"ssr_normal(sn.xy, u.vp)":"normalize(sn.xyz * 2.0 - 1.0)"};
  let h = u.inv_vp * vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, d, 1.0);
  let p = h.xyz / h.w;
  let ang = 6.2831853 * fract(52.9829189 * fract(dot(fc.xy, vec2(0.06711056, 0.00583715))));
  let a = select(vec3(1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), abs(n.y) < 0.99);
  let t0 = normalize(cross(a, n));
  let b0 = cross(n, t0);
  let t = t0 * cos(ang) + b0 * sin(ang);
  let b = cross(n, t);
  let r = u.k.w;
  var occ = 0.0;
  for (var i = 0u; i < ${R}u; i++) {
    let kv = u.kernel[i].xyz;
    let c = u.vp * vec4(p + (t * kv.x + b * kv.y + n * kv.z) * r, 1.0);
    if (c.w <= 1e-4) { continue; }
    let su = vec2(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5);
    if (any(su < vec2(0.0)) || any(su >= vec2(1.0))) { continue; }
    let sd = load_d(vec2<i32>(su * u.size.zw));
    if (sd <= 0.0) { continue; }
    let diff = c.w - view_w(sd);
    occ += step(0.02, diff) * (1.0 - smoothstep(r * 0.5, r, diff));
  }
  let fade = 1.0 - smoothstep(75.0, 100.0, view_w(d));
  return vec4(clamp(1.0 - u.k.z * occ * fade / ${R}.0, 0.0, 1.0), 0.0, 0.0, 1.0);
}
const GW = array<f32, 4>(${xe});
fn blur(fc: vec4<f32>, dir: vec2<i32>) -> vec4<f32> {
  let q = vec2<i32>(fc.xy);
  let hi = vec2<i32>(u.size.zw) - 1;
  let c = textureLoad(tex2, q, 0).r;
  let dc = load_d(q);
  if (dc <= 0.0) { return vec4(c, 0.0, 0.0, 1.0); }
  let wc = view_w(dc);
  let tol = 1.0 / (0.1 * wc + 0.01);
  var sum = c;
  var ws = 1.0;
  for (var i = 1; i <= 4; i++) {
    for (var s = -1; s <= 1; s += 2) {
      let qq = clamp(q + dir * (i * s), vec2<i32>(0), hi);
      let dq = load_d(qq);
      let wq = select(1e9, view_w(dq), dq > 0.0);
      let wt = GW[i - 1] * clamp(1.0 - abs(wq - wc) * tol, 0.0, 1.0);
      sum += textureLoad(tex2, qq, 0).r * wt;
      ws += wt;
    }
  }
  return vec4(sum / ws, 0.0, 0.0, 1.0);
}
@fragment
fn fs_blur_h(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return blur(fc, vec2<i32>(1, 0)); }
@fragment
fn fs_blur_v(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return blur(fc, vec2<i32>(0, 1)); }
`}function Fe(){return J+`@group(0) @binding(1) var ao_tex: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var slot: texture_2d<f32>;
@fragment
fn fs_apply(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let share = textureLoad(slot, vec2<i32>(fc.xy), 0).a;
  let ao = textureSampleLevel(ao_tex, samp, fc.xy / u.misc.yz, 0.0).r;
  var f = 1.0 - share * (1.0 - ao);
  if (u.misc.x > 0.5) { f = pow(f, 1.0 / 2.2); }
  return vec4(f, f, f, 1.0);
}
`}var K=`#version 300 es
precision highp float;
precision highp int;
uniform mat4 u_ivp;
uniform mat4 u_vp;
uniform vec4 u_k;
uniform vec4 u_size;
uniform vec4 u_misc;
out vec4 o;
`,Ge=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,_e=`uniform highp sampler2D u_depth;
uniform highp sampler2D u_tex2;
float load_d(ivec2 q) { return texelFetch(u_depth, clamp(q, ivec2(0), ivec2(u_size.xy) - 1), 0).r; }
// The full-size pixel under the middle of half-size pixel q (whole numbers: that middle lies exactly between two
// pixels, and WebGL2 rounded it to one or the other from frame to frame: the AO flickered, M4-F4a).
ivec2 full(ivec2 q) { return (q * 2 + 1) * ivec2(u_size.xy) / (2 * ivec2(u_size.zw)); }
float view_w(float z) { return u_k.y / (z - u_k.x); }
`;function Le(e=!1){return K+`uniform vec4 u_kernel[${R}];
`+_e+(e?qe:"")+`void main() {
  vec2 uv = gl_FragCoord.xy / u_size.zw;
  ivec2 q = full(ivec2(gl_FragCoord.xy));
  float d = load_d(q);
  vec4 sn = texelFetch(u_tex2, q, 0);
  if (d <= 0.0 || sn.${e?"z":"a"} <= 0.0 || u_k.y == 0.0) { o = vec4(1.0); return; }
  vec3 n = ${e?"ssr_normal(sn.xy, u_vp)":"normalize(sn.xyz * 2.0 - 1.0)"};
  vec4 h = u_ivp * vec4(uv * 2.0 - 1.0, d, 1.0);
  vec3 p = h.xyz / h.w;
  float ang = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 a = abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 t0 = normalize(cross(a, n));
  vec3 b0 = cross(n, t0);
  vec3 t = t0 * cos(ang) + b0 * sin(ang);
  vec3 b = cross(n, t);
  float r = u_k.w;
  float occ = 0.0;
  for (int i = 0; i < ${R}; i++) {
    vec3 kv = u_kernel[i].xyz;
    vec4 c = u_vp * vec4(p + (t * kv.x + b * kv.y + n * kv.z) * r, 1.0);
    if (c.w <= 1e-4) continue;
    vec2 su = c.xy / c.w * 0.5 + 0.5;
    if (any(lessThan(su, vec2(0.0))) || any(greaterThanEqual(su, vec2(1.0)))) continue;
    float sd = load_d(ivec2(su * u_size.xy));
    if (sd <= 0.0) continue;
    float diff = c.w - view_w(sd);
    occ += step(0.02, diff) * (1.0 - smoothstep(r * 0.5, r, diff));
  }
  float fade = 1.0 - smoothstep(75.0, 100.0, view_w(d));
  o = vec4(clamp(1.0 - u_k.z * occ * fade / ${R}.0, 0.0, 1.0), 0.0, 0.0, 1.0);
}`}function se(e){return K+_e+`const float GW[4] = float[4](${xe});
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), hi = ivec2(u_size.zw) - 1, dir = ${e?"ivec2(1, 0)":"ivec2(0, 1)"};
  float c = texelFetch(u_tex2, q, 0).r;
  float dc = load_d(full(q));
  if (dc <= 0.0) { o = vec4(c, 0.0, 0.0, 1.0); return; }
  float wc = view_w(dc), tol = 1.0 / (0.1 * wc + 0.01), sum = c, ws = 1.0;
  for (int i = 1; i <= 4; i++) {
    for (int s = -1; s <= 1; s += 2) {
      ivec2 qq = clamp(q + dir * (i * s), ivec2(0), hi);
      float dq = load_d(full(qq));
      float wq = dq > 0.0 ? view_w(dq) : 1e9;
      float wt = GW[i - 1] * clamp(1.0 - abs(wq - wc) * tol, 0.0, 1.0);
      sum += texelFetch(u_tex2, qq, 0).r * wt;
      ws += wt;
    }
  }
  o = vec4(sum / ws, 0.0, 0.0, 1.0);
}`}function Oe(){return K+`uniform highp sampler2D u_ao;
uniform highp sampler2D u_slot;
void main() {
  float share = texelFetch(u_slot, ivec2(gl_FragCoord.xy), 0).a;
  float ao = textureLod(u_ao, gl_FragCoord.xy / u_misc.yz, 0.0).r;
  float f = 1.0 - share * (1.0 - ao);
  if (u_misc.x > 0.5) f = pow(f, 1.0 / 2.2);
  o = vec4(f, f, f, 1.0);
}`}var Ee=256,ye=1024;var Se=48,Be=256,$e=1<<20,le=(e,t)=>e+t>>>2,We=ye*32,De=ye*4,Ve=Be*Se;function Me(e,t){let c=e[0],l=e[1],i=e[2],s=e[3],a=e[4],n=e[5],r=e[6],p=e[7],_=e[8],T=e[9],g=e[10],F=e[11],G=e[12],L=e[13],O=e[14],E=e[15],z=c*n-l*a,S=c*r-i*a,B=c*p-s*a,k=l*r-i*n,q=l*p-s*n,v=i*p-s*r,d=_*L-T*G,y=_*O-g*G,w=_*E-F*G,m=T*O-g*L,P=T*E-F*L,x=g*E-F*O,f=z*x-S*P+B*m+k*w-q*y+v*d;if(!(Math.abs(f)>1e-30)||!Number.isFinite(f))return!1;let u=1/f;return t[0]=(n*x-r*P+p*m)*u,t[1]=(i*P-l*x-s*m)*u,t[2]=(L*v-O*q+E*k)*u,t[3]=(g*q-T*v-F*k)*u,t[4]=(r*w-a*x-p*y)*u,t[5]=(c*x-i*w+s*y)*u,t[6]=(O*B-G*v-E*S)*u,t[7]=(_*v-g*B+F*S)*u,t[8]=(a*P-n*w+p*d)*u,t[9]=(l*w-c*P-s*d)*u,t[10]=(G*q-L*B+E*z)*u,t[11]=(T*B-_*q-F*z)*u,t[12]=(n*y-a*m-r*d)*u,t[13]=(c*m-l*y+i*d)*u,t[14]=(L*S-G*k-O*z)*u,t[15]=(_*k-T*S+g*z)*u,!0}function Ae(e,t,c){let l=e[3]*e[3]+e[7]*e[7]+e[11]*e[11];if(!(l>1e-12)){t[c]=0,t[c+1]=0;return}let i=(e[2]*e[3]+e[6]*e[7]+e[10]*e[11])/l;t[c]=i,t[c+1]=e[14]-i*e[15]}function j(e){let t=e[0]=e[0]+2654435769>>>0;return t=Math.imul(t^t>>>16,2246822507)>>>0,t=Math.imul(t^t>>>13,3266489909)>>>0,((t^t>>>16)>>>0)/4294967296}function Re(e,t,c=0){let l=new Uint32Array([24301]);for(let i=0;i<e;i++){let s=0,a=0,n=0,r=0;do s=j(l)*2-1,a=j(l)*2-1,n=j(l),r=Math.hypot(s,a,n);while(!(r>.05&&r<=1)||n<.15*r);let p=i/e,_=(.1+.9*p*p)/r;t[c+i*4]=s*_,t[c+i*4+1]=a*_,t[c+i*4+2]=n*_,t[c+i*4+3]=0}}var Ue=118,ge=class{data=new Float32Array(he);ver=0;active=!1;want=!1;#e=null;#i=new Float64Array(16);#t=new Float32Array(16);#r=!1;constructor(){Re(R,this.data,44)}frame(e){let t=e.u32;(this.#e===null||this.#e.buffer!==t.buffer)&&(this.#e=new Float32Array(t.buffer));let c=this.#e,l=this.data,i=e.base+t[le(e.desc,80)]>>>2,s=!1;for(let r=0;r<16;r++){let p=c[i+0+r];p!==l[16+r]&&(p===p||l[16+r]===l[16+r])&&(l[16+r]=p,this.#t[r]=p,s=!0)}if(s){if(this.#r=Me(this.#t,this.#i),this.#r)for(let r=0;r<16;r++)l[r]=this.#i[r];Ae(this.#t,l,32),this.ver++}let a=0,n=0;if(t[le(e.desc,104)]===1){let r=i+(Ee>>>2)+Ue;a=c[r],n=c[r+1],a=a>0?Math.min(a,4):0,n=n>0?Math.min(n,1e3):0}return(a!==l[34]||n!==l[35])&&(l[34]=a,l[35]=n,this.ver++),this.active=this.#r&&a>0&&n>0}sizes(e,t,c,l,i,s){let a=this.data;a[36]===e&&a[37]===t&&a[38]===c&&a[39]===l&&a[41]===i&&a[42]===s||(a[36]=e,a[37]=t,a[38]=c,a[39]=l,a[41]=i,a[42]=s,this.ver++)}ldr(e){let t=e?1:0;this.data[40]!==t&&(this.data[40]=t,this.ver++)}},h="ssao-ao",C="ssao-blur",W="ssao-depth",ce={format:"r8",sampled:!0,filter:"linear",scale:.5};function ne(e,t,c=t,l=!1){let i=e.device,s=e.graph,a=GPUShaderStage.FRAGMENT,n=e.main.samples===4;s.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:e.main.samples}),s.declareTarget(h,{...ce}),s.declareTarget(C,{...ce}),s.declareTarget(W,{format:"r32f",sampled:!0,scale:.5});let r=new ge,p=i.createBuffer({label:"ssao",size:he*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),_=i.createBindGroupLayout({label:"ssao-depth",entries:[{binding:0,visibility:a,buffer:{type:"uniform"}},{binding:1,visibility:a,texture:{sampleType:"depth",multisampled:n}}]}),T=i.createBindGroupLayout({label:"ssao",entries:[{binding:0,visibility:a,buffer:{type:"uniform"}},{binding:1,visibility:a,texture:{sampleType:"unfilterable-float"}},{binding:2,visibility:a,texture:{sampleType:"unfilterable-float"}}]}),g=i.createBindGroupLayout({label:"ssao-apply",entries:[{binding:0,visibility:a,buffer:{type:"uniform"}},{binding:1,visibility:a,texture:{sampleType:"float"}},{binding:2,visibility:a,sampler:{type:"filtering"}},{binding:3,visibility:a,texture:{sampleType:"unfilterable-float"}}]}),F=i.createShaderModule({label:"ssao",code:Te(l)}),G=i.createShaderModule({label:"ssao-depth",code:Pe(n)}),L=i.createShaderModule({label:"ssao-apply",code:Fe()}),O=i.createPipelineLayout({bindGroupLayouts:[T]}),E=i.createPipelineLayout({bindGroupLayouts:[g]}),z=o=>i.createRenderPipeline({label:"ssao-"+o,layout:O,vertex:{module:F,entryPoint:"vs_ssao"},fragment:{module:F,entryPoint:o,targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),S=i.createRenderPipeline({label:"ssao-fs_depth",layout:i.createPipelineLayout({bindGroupLayouts:[_]}),vertex:{module:G,entryPoint:"vs_ssao"},fragment:{module:G,entryPoint:"fs_depth",targets:[{format:"r32float"}]},primitive:{topology:"triangle-list"}}),B=z("fs_occ"),k=z("fs_blur_h"),q=z("fs_blur_v"),v=o=>i.createRenderPipeline({label:"ssao-apply",layout:E,vertex:{module:L,entryPoint:"vs_ssao"},fragment:{module:L,entryPoint:"fs_apply",targets:[{format:o.colors[0],blend:{color:{srcFactor:"zero",dstFactor:"src",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"},multisample:{count:o.samples}}),d=[null,null],y=["",""],w=[0,0],m=()=>{let o=e.main,b=e.mode,M=o.colors[0];return(d[b]===null||y[b]!==M||w[b]!==o.samples)&&(d[b]=v(o),y[b]=M,w[b]=o.samples),d[b]},P=i.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),x=-1,f=-1,u=-1,N=-1,Q=null,I=null,ee=null,te=null,re=null,we=o=>{if(o.epoch!==x){x=o.epoch;let b={binding:0,resource:{buffer:p}},M=o.view(W);Q=i.createBindGroup({layout:_,entries:[b,{binding:1,resource:o.view("depth")}]});let H=Z=>i.createBindGroup({layout:T,entries:[b,{binding:1,resource:M},{binding:2,resource:o.view(Z)}]});I=H(t),ee=H(h),te=H(C),re=i.createBindGroup({layout:g,entries:[b,{binding:1,resource:o.view(h)},{binding:2,resource:P},{binding:3,resource:o.view(c)}]})}(o.scaleEpoch!==f||x!==u)&&(f=o.scaleEpoch,u=x,r.sizes(o.rectW("depth"),o.rectH("depth"),o.width(h),o.height(h),o.rectW("main-color"),o.rectH("main-color")))},D=(o,b,M,H,Z=!1)=>{let A={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:1,g:1,b:1,a:1}},ie={label:o,colorAttachments:[A]},$={name:o,reads:b,writes:[M],encode(ae,U){Z&&(we(U),r.ldr(!e.main.hdr),r.frame(e.frame),(r.active||r.want)&&r.ver!==N&&(N=r.ver,i.queue.writeBuffer(p,0,r.data)));let Y=M==="main-color";if(!r.active&&!(Z&&r.want)){if(!Y)return;let oe=U.resolveTarget($.index,0);if(oe===void 0)return;A.view=U.view(M),A.loadOp="load",A.storeOp=U.storeOp($.index,0),A.resolveTarget=oe,ae.beginRenderPass(ie).end();return}A.view=U.view(M),A.storeOp=U.storeOp($.index,0),Y&&(A.loadOp="load",A.resolveTarget=U.resolveTarget($.index,0));let X=ae.beginRenderPass(ie);Y&&U.viewport(X,$.index),H(X),X.draw(3),X.end()}};return $},V=s.hasPass("post")?"post":void 0;return s.addPass(D("ssao-depth",["depth"],W,o=>{o.setPipeline(S),o.setBindGroup(0,Q)},!0),V),s.addPass(D("ssao-occ",[W,t],h,o=>{o.setPipeline(B),o.setBindGroup(0,I)}),V),s.addPass(D("ssao-blur-h",[W,h],C,o=>{o.setPipeline(k),o.setBindGroup(0,ee)}),V),s.addPass(D("ssao-blur-v",[W,C],h,o=>{o.setPipeline(q),o.setBindGroup(0,te)}),V),s.addPass(D("ssao-apply",[h,c,"main-color"],"main-color",o=>{o.setPipeline(m()),o.setBindGroup(0,re)}),V),r}var ue=27,de=28,fe={format:"r8",sampled:!0,filter:"linear",scale:.5};function ve(e,t,c=t,l=!1){let i=e.gl,s=e.st,a=e.graph;a.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"}),a.declareTarget(h,{...fe}),a.declareTarget(C,{...fe});let n=new ge,r=n.data,p=r.subarray(0,16),_=r.subarray(16,32),T=r.subarray(44,44+R*4),g=(v,d,y)=>{let w=e.compile(Ge,v),m=f=>i.getUniformLocation(w,f);s.useProgram(w);let P=m(d),x=m(y);return P&&i.uniform1i(P,ue),x&&i.uniform1i(x,de),{p:w,ivp:m("u_ivp"),vp:m("u_vp"),k:m("u_k"),size:m("u_size"),misc:m("u_misc"),kernel:m("u_kernel[0]"),sent:-1}},F=g(Le(l),"u_depth","u_tex2"),G=g(se(!0),"u_depth","u_tex2"),L=g(se(!1),"u_depth","u_tex2"),O=g(Oe(),"u_ao","u_slot"),E=(v,d)=>{s.useProgram(d.p),d.sent!==n.ver&&(d.sent=n.ver,d.ivp&&v.uniformMatrix4fv(d.ivp,!1,p),d.vp&&v.uniformMatrix4fv(d.vp,!1,_),d.k&&v.uniform4f(d.k,r[32],r[33],r[34],r[35]),d.size&&v.uniform4f(d.size,r[36],r[37],r[38],r[39]),d.misc&&v.uniform4f(d.misc,r[40],r[41],r[42],r[43]),d.kernel&&v.uniform4fv(d.kernel,T))},z=(v,d,y)=>{v.activeTexture(v.TEXTURE0+d),v.bindTexture(v.TEXTURE_2D,y)},S=-1,B=-1,k=(v,d,y,w,m,P,x=!1)=>({name:v,reads:d,writes:[y],needCopies:x?()=>(n.ldr(!e.main.hdr),n.frame(e.frame)):()=>n.active,run(f,u){if(x&&(u.scaleEpoch!==S||u.epoch!==B)&&(S=u.scaleEpoch,B=u.epoch,n.sizes(u.rectW("depth"),u.rectH("depth"),u.width(h),u.height(h),u.rectW("main-color"),u.rectH("main-color"))),!n.active)return;E(f,w),s.bindVertexArray(e.emptyVao),s.depth(!1),s.cull(!1);let N=y==="main-color";s.blend(N),N&&f.blendFuncSeparate(f.ZERO,f.SRC_COLOR,f.ZERO,f.ONE),z(f,ue,u.texture(m)),z(f,de,u.texture(P)),f.activeTexture(f.TEXTURE0),f.drawArrays(f.TRIANGLES,0,3),N&&f.blendFuncSeparate(f.SRC_ALPHA,f.ONE_MINUS_SRC_ALPHA,f.ONE,f.ONE_MINUS_SRC_ALPHA)}}),q=a.hasPass("post")?"post":void 0;return a.addPass(k("ssao-occ",["depth-copy",t],h,F,"depth-copy",t,!0),q),a.addPass(k("ssao-blur-h",["depth-copy",h],C,G,"depth-copy",h),q),a.addPass(k("ssao-blur-v",["depth-copy",C],h,L,"depth-copy",C),q),a.addPass(k("ssao-apply",[h,c,"main-color"],"main-color",O,h,c),q),n}function He(e){let t=e.render.seam;if(t===void 0||e.render.ext===void 0)return;let c=e.options?.ssao!=="0"?e.render.ext.ssr:void 0;if(c){t.kind==="webgpu"?e.render.ext.ssao={slot:0,half:ne(t,"ssr","ssr-w",!0)}:(e.render.ext.ssao={slot:0},ve(t,"ssr","ssr-w",!0)),e.report?.("render-ssao",{slot:c.slot,reason:"",shared:!0});return}let l=e.render.ext.spareSlot??0,i=e.options?.ssao==="0"?"?ssao=0":"";i===""&&(l>0?t.graph.alias("ssao","ssr"):i=t.mainOutput("ssao","rgba8"));let s=i!==""?0:l>0?l:t.kind==="webgpu"?t.main.targets().length-1:t.main.outputs;s>0?(e.render.ext.ssao={slot:s},t.kind==="webgpu"?ne(t,"ssao"):ve(t,"ssao")):i!=="?ssao=0"&&console.warn("[weft/render-ssao] no slot: "+i),e.report?.("render-ssao",{slot:s,reason:i})}export{He as installWorker};
