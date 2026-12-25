var ae=1024;var xe=48,_e=256,He=1<<20,he=(t,r)=>t+r>>>2,Ye=ae*32,Je=ae*4,Ke=_e*xe;function be(t,r){let i=t[0],e=t[1],a=t[2],n=t[3],v=t[4],w=t[5],s=t[6],p=t[7],u=t[8],f=t[9],o=t[10],c=t[11],l=t[12],d=t[13],x=t[14],_=t[15],y=i*w-e*v,b=i*s-a*v,T=i*p-n*v,E=e*s-a*w,k=e*p-n*w,$=a*p-n*s,h=u*d-f*l,F=u*x-o*l,O=u*_-c*l,R=f*x-o*d,z=f*_-c*d,V=o*_-c*x,B=y*V-b*z+T*R+E*O-k*F+$*h;if(!(Math.abs(B)>1e-30)||!Number.isFinite(B))return!1;let g=1/B;return r[0]=(w*V-s*z+p*R)*g,r[1]=(a*z-e*V-n*R)*g,r[2]=(d*$-x*k+_*E)*g,r[3]=(o*k-f*$-c*E)*g,r[4]=(s*O-v*V-p*F)*g,r[5]=(i*V-a*O+n*F)*g,r[6]=(x*T-l*$-_*b)*g,r[7]=(u*$-o*T+c*b)*g,r[8]=(v*z-w*O+p*h)*g,r[9]=(e*O-i*z-n*h)*g,r[10]=(l*k-d*T+_*y)*g,r[11]=(f*T-u*k-c*y)*g,r[12]=(w*F-v*R-s*h)*g,r[13]=(i*R-e*F+a*h)*g,r[14]=(d*b-l*E-x*y)*g,r[15]=(u*E-f*b+o*y)*g,!0}var S="0.25",ye=`fn ycocg(c: vec3<f32>) -> vec3<f32> {
  return vec3(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * c.r - 0.5 * c.b, -0.25 * c.r + 0.5 * c.g - 0.25 * c.b);
}
fn rgb(y: vec3<f32>) -> vec3<f32> { return vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z); }
fn lum(c: vec3<f32>) -> f32 { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
fn clip_box(lo: vec3<f32>, hi: vec3<f32>, p: vec3<f32>) -> vec3<f32> {
  let c = 0.5 * (hi + lo);
  let e = 0.5 * (hi - lo) + vec3(1e-5);
  let v = p - c;
  let a = abs(v / e);
  let m = max(a.x, max(a.y, a.z));
  return select(p, c + v / m, m > 1.0);
}
@vertex
fn vs_taa(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function ge(t,r=!0,i=!1,e=!1){return`struct Taa { reproj: mat4x4<f32>, a: vec4<f32>, b: vec4<f32> }
@group(0) @binding(0) var<uniform> u: Taa;
@group(0) @binding(1) var scene: texture_2d<f32>;
@group(0) @binding(2) var depth_tex: ${t?"texture_depth_multisampled_2d":"texture_depth_2d"};
@group(0) @binding(3) var hist: texture_2d<f32>;
@group(0) @binding(4) var samp: sampler;${i?`
@group(0) @binding(5) var vel_tex: texture_2d<f32>; // M4-F3b: the velocity slot`:""}
${ye}
fn cl(q: vec2<i32>) -> vec2<i32> { return clamp(q, vec2<i32>(0), vec2<i32>(u.b.zw) - 1); }
@fragment
fn fs_taa(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
${e?`  let uv = fc.xy / u.b.xy;
  let pj = uv * u.b.zw + u.a.xy * vec2(0.5, -0.5) * u.b.zw;
  let q = vec2<i32>(floor(pj));
  let d0 = fract(pj) - 0.5;
  let k = u.b.xy / u.b.zw;
  var near = vec4(0.0);
  var wide = vec4(0.0);`:`  let q = vec2<i32>(fc.xy);
  let c = textureLoad(scene, q, 0).rgb;`}
  var m1 = vec3(0.0);
  var m2 = vec3(0.0);
  var mn = vec3(1e30);
  var mx = vec3(-1e30);
  var dz = 0.0;
  var dq = q;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let p = cl(q + vec2(x, y));
${e?`      let t = textureLoad(scene, p, 0).rgb;
      let e = d0 - vec2(f32(x), f32(y));
      near += vec4(t, 1.0) * exp(-4.0 * dot(e * k, e * k));
      wide += vec4(t, 1.0) * exp(-2.29 * dot(e, e));
      let s = ycocg(t);`:"      let s = ycocg(textureLoad(scene, p, 0).rgb);"}
      m1 += s; m2 += s * s; mn = min(mn, s); mx = max(mx, s);
      let d = textureLoad(depth_tex, p, 0);
      if (d > dz) { dz = d; dq = p; }
    }
  }
${e?"  let c = wide.rgb / wide.w;":"  let uv = (vec2<f32>(q) + 0.5) / u.b.xy;"}
  if (u.a.w < 0.5) { return vec4(c, 1.0); }
  let ndc = vec2(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0)${e?"":" - u.a.xy"};
  var pn: vec2<f32>;
${i?`  let mv = textureLoad(vel_tex, dq, 0);
  let px = max(-mv.z, 0.0)${e?" * k.x":""};
  let hold = ${S} / (${S} + px);
  let keep = min(u.a.z, hold);
  if (mv.z > 0.5) {
    pn = ndc - mv.xy${e?"":" + u.a.xy"};
  } else {
`:`  {
`}  let pc = u.reproj * vec4(ndc, dz, 1.0);
  if (!(pc.w > 1e-6)) { return vec4(c, 1.0); }
${e?"  pn = pc.xy / pc.w;":`  // + the jitter again: the history is the pixel-grid image (at a still camera it is read at the pixel centre)
  pn = pc.xy / pc.w + u.a.xy;`}
  }
  let puv = vec2(pn.x * 0.5 + 0.5, 0.5 - pn.y * 0.5);
  if (any(puv < vec2(0.0)) || any(puv > vec2(1.0))) { return vec4(c, 1.0); }
  let mean = m1 / 9.0;
  let sd = sqrt(max(m2 / 9.0 - mean * mean, vec3(0.0)));
  let lo = ${e?"mean - 3.0 * sd":"max(mean - 1.25 * sd, mn)"};
  let hi = ${e?"mean + 3.0 * sd":"min(mean + 1.25 * sd, mx)"};
  let hy = ycocg(textureSampleLevel(hist, samp, puv, 0.0).rgb);
  let h = rgb(${r?"clip_box(lo, hi, hy)":"hy"});
${i?`  let own = min(hold / max(u.a.z, 1e-6), 1.0);
`:""}  ${i&&!e?"var":"let"} n = ${e?i?"mix(c, near.rgb / near.w, own)":"near.rgb / near.w":"c"};
${i&&!e?`  n = mix(textureSampleLevel(scene, samp, uv + u.a.xy * vec2(0.5, -0.5), 0.0).rgb, c, own);
`:""}  let wc = (1.0 - ${i?"keep":"u.a.z"})${e?i?" * mix(1.0, exp(-4.0 * dot(d0 * k, d0 * k)), own)":" * exp(-4.0 * dot(d0 * k, d0 * k))":""} / (1.0 + lum(n)${i?" * own":""});
  let wh = ${i?"keep":"u.a.z"} / (1.0 + max(lum(h), 0.0)${i?" * own":""});
  let o = (n * wc + max(h, vec3(0.0)) * wh) / (wc + wh);
  if (!(all(o == o)) || any(abs(o) > vec3(65504.0))) { return vec4(c, 1.0); }
  return vec4(o, 1.0);
}
`}var Te=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,$e=(t=!0,r=!1,i=!1)=>`#version 300 es
precision highp float;
precision highp int;
uniform mat4 u_reproj;
uniform vec4 u_a;
uniform vec4 u_b;
uniform highp sampler2D u_scene;
uniform highp sampler2D u_depth;
uniform highp sampler2D u_hist;${r?`
uniform highp sampler2D u_vel; // M4-F3b: the velocity slot`:""}
out vec4 o;
vec3 ycocg(vec3 c) { return vec3(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * c.r - 0.5 * c.b, -0.25 * c.r + 0.5 * c.g - 0.25 * c.b); }
vec3 rgb(vec3 y) { return vec3(y.x + y.y - y.z, y.x + y.z, y.x - y.y - y.z); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 clip_box(vec3 lo, vec3 hi, vec3 p) {
  vec3 c = 0.5 * (hi + lo), e = 0.5 * (hi - lo) + vec3(1e-5), v = p - c, a = abs(v / e);
  float m = max(a.x, max(a.y, a.z));
  return m > 1.0 ? c + v / m : p;
}
ivec2 cl(ivec2 q) { return clamp(q, ivec2(0), ivec2(u_b.zw) - 1); }
void main() {
${i?`  vec2 uv = gl_FragCoord.xy / u_b.xy;
  vec2 pj = uv * u_b.zw + u_a.xy * 0.5 * u_b.zw;
  ivec2 q = ivec2(floor(pj));
  vec2 d0 = fract(pj) - 0.5, k = u_b.xy / u_b.zw;
  vec4 near = vec4(0.0), wide = vec4(0.0);`:`  ivec2 q = ivec2(gl_FragCoord.xy);
  vec3 c = texelFetch(u_scene, q, 0).rgb;`}
  vec3 m1 = vec3(0.0), m2 = vec3(0.0), mn = vec3(1e30), mx = vec3(-1e30);
  float dz = 0.0;
  ivec2 dq = q;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 p = cl(q + ivec2(x, y));
${i?`    vec3 t = texelFetch(u_scene, p, 0).rgb;
    vec2 e = d0 - vec2(float(x), float(y));
    near += vec4(t, 1.0) * exp(-4.0 * dot(e * k, e * k));
    wide += vec4(t, 1.0) * exp(-2.29 * dot(e, e));
    vec3 s = ycocg(t);`:"    vec3 s = ycocg(texelFetch(u_scene, p, 0).rgb);"}
    m1 += s; m2 += s * s; mn = min(mn, s); mx = max(mx, s);
    float d = texelFetch(u_depth, p, 0).r;
    if (d > dz) { dz = d; dq = p; }
  }
${i?"  vec3 c = wide.rgb / wide.w;":"  vec2 uv = (vec2(q) + 0.5) / u_b.xy;"}
  o = vec4(c, 1.0);
  if (u_a.w < 0.5) return;
  vec2 ndc = uv * 2.0 - 1.0${i?"":" - u_a.xy"};
  vec2 pn;
${r?`  vec4 mv = texelFetch(u_vel, dq, 0);
  float px = max(-mv.z, 0.0)${i?" * k.x":""}, hold = ${S} / (${S} + px), keep = min(u_a.z, hold);
  if (mv.z > 0.5) {
    pn = ndc - mv.xy${i?"":" + u_a.xy"};
  } else `:""}{
    vec4 pc = u_reproj * vec4(ndc, dz, 1.0);
    if (!(pc.w > 1e-6)) return;
    pn = pc.xy / pc.w${i?"":" + u_a.xy"};
  }
  vec2 puv = pn * 0.5 + 0.5;
  if (any(lessThan(puv, vec2(0.0))) || any(greaterThan(puv, vec2(1.0)))) return;
  vec3 mean = m1 / 9.0, sd = sqrt(max(m2 / 9.0 - mean * mean, vec3(0.0)));
  vec3 lo = ${i?"mean - 3.0 * sd":"max(mean - 1.25 * sd, mn)"}, hi = ${i?"mean + 3.0 * sd":"min(mean + 1.25 * sd, mx)"};
  vec3 hy = ycocg(textureLod(u_hist, puv, 0.0).rgb);
  vec3 h = rgb(${t?"clip_box(lo, hi, hy)":"hy"});
${r?`  float own = min(hold / max(u_a.z, 1e-6), 1.0);
`:""}  vec3 n = ${i?r?"mix(c, near.rgb / near.w, own)":"near.rgb / near.w":"c"};
${r&&!i?`  n = mix(textureLod(u_scene, uv + u_a.xy * 0.5, 0.0).rgb, c, own);
`:""}  float wc = (1.0 - ${r?"keep":"u_a.z"})${i?r?" * mix(1.0, exp(-4.0 * dot(d0 * k, d0 * k)), own)":" * exp(-4.0 * dot(d0 * k, d0 * k))":""} / (1.0 + lum(n)${r?" * own":""}), wh = ${r?"keep":"u_a.z"} / (1.0 + max(lum(h), 0.0)${r?" * own":""});
  vec3 r = (n * wc + max(h, vec3(0.0)) * wh) / (wc + wh);
  if (any(isnan(r)) || any(greaterThan(abs(r), vec3(65504.0)))) return;
  o = vec4(r, 1.0);
}`,D=23,U=48,P=0;function Fe(t,r,i){for(let e=0;e<4;e++)for(let a=0;a<4;a++)i[e*4+a]=t[a]*r[e*4]+t[4+a]*r[e*4+1]+t[8+a]*r[e*4+2]+t[12+a]*r[e*4+3]}var Ee=class{data=new Float32Array(24);on=!1;scale=1;blended=0;#e=null;#t=new Float64Array(16);#i=new Float64Array(16);#a=new Float64Array(16);#o=new Float64Array(16);#r=!1;#c=NaN;#n=0;#l=0;frame(t){let r=t.u32;(this.#e===null||this.#e.buffer!==r.buffer)&&(this.#e=new Float32Array(r.buffer));let i=this.#e,e=t.base+r[he(t.desc,80)]>>>2;if(this.on=(r[e+D]&8)!==0,!this.on)return this.#r=!1,!1;let a=r[e+D]>>>8&255;this.scale=a>=25&&a<100?a/100:1;let n=this.data,v=i[e+U],w=i[e+U+1],s=i[e+U+2],p=i[e+U+3],u=r[e+D]>>>26,f=r[e+D]>>>16&1023,o=this.#t;for(let l=0;l<4;l++){let d=i[e+P+l*4+3];o[l*4]=i[e+P+l*4]-v*d,o[l*4+1]=i[e+P+l*4+1]-w*d,o[l*4+2]=i[e+P+l*4+2],o[l*4+3]=d}u!==this.#c&&(this.#c=u,this.#r=!1);let c=this.#r&&be(o,this.#a);if(c){let l=this.#i;for(let d=0;d<4;d++)l[12+d]-=l[d]*s+l[8+d]*p;Fe(this.#i,this.#a,this.#o);for(let d=0;d<16;d++)n[d]=this.#o[d]}return n[16]=v,n[17]=w,n[18]=f<=980?f/1e3:.9,n[19]=c?1:0,!0}draw(t,r,i,e,a){let n=this.data;return(t!==this.#n||r!==this.#l||!a)&&(n[19]=0,this.#n=t,this.#l=r),n[20]=t,n[21]=r,n[22]=i,n[23]=e,n[19]===1&&this.blended++,this.#i.set(this.#t),this.#r=!0,i!==t||e!==r}},ze=["dof-coc","exposure-lum","bloom-down0","post"],H=t=>t==="rg11b10f"?"rgba16f":t,oe=class{constructor(t,r,i,e,a){this.g=t,this.node=r,this.src=i,this.desc=e,this.report=a}st=new Ee;#e=!1;#t=1;get active(){return this.#e}frame(t,r){let i=this.st.frame(t)&&!r,e=i?this.st.scale:1;if(e!==this.#t&&(this.#t=e,this.g.setScale(e)),i!==this.#e){if(this.#e=i,i){this.g.declareTarget("taa",this.desc);let a="post";for(let n of this.g.passes)if(ze.includes(n.name)){a=n.name;break}this.g.addPass(this.node,a),this.g.alias("post-in","taa")}else this.g.alias("post-in",this.src),this.g.removePass("taa"),this.g.dropTarget("taa");this.report?.({active:i})}}},K=27,Q=28,Z=29,ee=30;function qe(t,r,i,e,a=!0,n=null){let v=t.gl,w=t.st,s=t.graph;s.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let p=[!1,!0].map(o=>{let c={p:null,r:null,a:null,b:null};return c.p=t.compile(Te,$e(a,n!==null,o),l=>{let d=x=>v.getUniformLocation(l,x);w.useProgram(l),v.uniform1i(d("u_scene"),K),v.uniform1i(d("u_depth"),Q),v.uniform1i(d("u_hist"),Z),n&&v.uniform1i(d("u_vel"),ee),c.r=d("u_reproj"),c.a=d("u_a"),c.b=d("u_b")}),c}),u=null,f={name:"taa",reads:n?[r,"depth-copy","velocity"]:[r,"depth-copy"],writes:["taa"],needCopies:()=>u!==null&&u.active,run(o,c){let l=u.st,d=l.draw(c.width("taa"),c.height("taa"),c.rectW(r),c.rectH(r),c.historyValid("taa"));n?.copy();let x=l.data,_=p[d?1:0];w.useProgram(_.p),o.uniformMatrix4fv(_.r,!1,x,0,16),o.uniform4f(_.a,x[16],x[17],x[18],x[19]),o.uniform4f(_.b,x[20],x[21],x[22],x[23]),w.bindVertexArray(t.emptyVao),w.depth(!1),w.blend(!1),w.cull(!1),o.activeTexture(o.TEXTURE0+K),o.bindTexture(o.TEXTURE_2D,c.texture(r)),o.activeTexture(o.TEXTURE0+Q),o.bindTexture(o.TEXTURE_2D,c.texture("depth-copy")),o.activeTexture(o.TEXTURE0+Z),o.bindTexture(o.TEXTURE_2D,c.prevTexture("taa")),n&&(o.activeTexture(o.TEXTURE0+ee),o.bindTexture(o.TEXTURE_2D,c.texture("velocity"))),o.activeTexture(o.TEXTURE0),o.drawArrays(o.TRIANGLES,0,3)}};return u=new oe(s,f,r,{format:H(i),sampled:!0,filter:"linear",history:!0},e)}function Re(t,r,i,e,a=!0,n=null){let v=t.device,w=t.graph,s=GPUShaderStage.FRAGMENT,p=t.main.samples===4;w.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples});let u=v.createBuffer({label:"taa",size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=v.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),o=v.createBindGroupLayout({label:"taa",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,texture:{sampleType:"float"}},{binding:2,visibility:s,texture:{sampleType:"depth",multisampled:p}},{binding:3,visibility:s,texture:{sampleType:"float"}},{binding:4,visibility:s,sampler:{type:"filtering"}},...n?[{binding:5,visibility:s,texture:{sampleType:"unfilterable-float"}}]:[]]}),c=H(i)===i?w.gpuFormat(r):"rgba16float",l=v.createPipelineLayout({bindGroupLayouts:[o]}),[d,x]=[!1,!0].map($=>{let h=$?"taa-up":"taa",F=v.createShaderModule({label:h,code:ge(p,a,n!==null,$)});return v.createRenderPipeline({label:h,layout:l,vertex:{module:F,entryPoint:"vs_taa"},fragment:{module:F,entryPoint:"fs_taa",targets:[{format:c}]},primitive:{topology:"triangle-list"}})}),_=null,y=-1,b=[null,null],T={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},E={label:"taa",colorAttachments:[T]},k={name:"taa",reads:n?[r,"depth","velocity"]:[r,"depth"],writes:["taa"],encode($,h){let F=_.st,O=F.draw(h.width("taa"),h.height("taa"),h.rectW(r),h.rectH(r),h.historyValid("taa"));h.epoch!==y&&(y=h.epoch,b[0]=b[1]=null);let R=h.current("taa");b[R]===null&&(b[R]=v.createBindGroup({label:"taa",layout:o,entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:h.view(r)},{binding:2,resource:h.view("depth")},{binding:3,resource:h.prev("taa")},{binding:4,resource:f},...n?[{binding:5,resource:h.view("velocity")}]:[]]})),n?.copy($),v.queue.writeBuffer(u,0,F.data),T.view=h.view("taa"),T.storeOp=h.storeOp(k.index,0);let z=$.beginRenderPass(E);z.setPipeline(O?x:d),z.setBindGroup(0,b[R]),z.draw(3),z.end()}};return _=new oe(w,k,r,{format:H(i),sampled:!0,filter:"linear",history:!0},e)}var q=1024,te=256,N=1024;function ce(t,r){let i=0,e=q*2,a={rows:{pal:-1,rec:-1,inst:0},width:e,inst:0};return t&&(a.pal={y:i,w:te*3,h:Math.ceil(t.joints/te)},i+=a.pal.h),r&&(a.rec={y:i,w:N*3,h:Math.ceil(r.records/N)},i+=a.rec.h,e=Math.max(e,N*3)),a.rows={pal:a.pal?.y??-1,rec:a.rec?.y??-1,inst:i},a.width=e,a.inst=i,a}var ne=t=>t.u32[t.desc+112>>>2],le=(t,r)=>{let i=ne(t)>>>16;return i===0||i>r?r:i},Y=t=>(t.store?.rows??t.caps.maxRenderSlots+t.caps.streamRows)/q,se=(t,r)=>{let i=ne(t);return i===0?r:i&65535};function ve(t,r,i,e,a){let n=Math.min(t,r,i),v=Math.min(t-r,e-i);n>0&&a(0,0,n),v>0&&a(r,i,v)}function ke(t,r,i,e){let a=t.device,n=()=>Y(t),v=null,w=(u,f)=>a.createTexture({label:"prev-instances",size:[u.width,u.inst+f],format:"rgba32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.COPY_SRC}),s=()=>{if(v)return v;let u=r.anim?.paletteBuffer?r.anim:void 0,f=r.crowd?.recordBuffer?r.crowd:void 0,o=ce(u,f),c=n(),l=w(o,c);return v={tex:l,view:l.createView(),p:o,rows:c,used:0,base:0},t.store?.use(p),i?.(v.view,o.rows),v},p=(u,f)=>{let o=v,c=o.tex,l=n(),d=a.createCommandEncoder({label:"prev-instances"});o.tex=w(o.p,l),o.view=o.tex.createView(),o.rows=l;let x=(_,y,b,T=q*2)=>d.copyTextureToTexture({texture:c,origin:[0,_]},{texture:o.tex,origin:[0,y]},[T,b]);o.p.inst>0&&x(0,0,o.p.inst,o.p.width),ve(o.used,o.base,f/q,l,(_,y,b)=>x(o.p.inst+_,o.p.inst+y,b)),o.base=f/q,a.queue.submit([d.finish()]),c.destroy(),e?.(o.view)};return{get view(){return s().view},get rows(){return s().p.rows},copy(u){let f=s(),{tex:o,p:c}=f,l=f.used=le(t.frame,f.rows);f.base=se(t.frame,f.rows),u.copyBufferToTexture({buffer:t.store?.use()??t.instances,bytesPerRow:q*32,rowsPerImage:l},{texture:o,origin:[0,c.inst]},[q*2,l]),c.pal&&u.copyBufferToTexture({buffer:r.anim.paletteBuffer(),bytesPerRow:c.pal.w*16,rowsPerImage:c.pal.h},{texture:o,origin:[0,c.pal.y]},[c.pal.w,c.pal.h]),c.rec&&u.copyBufferToTexture({buffer:r.crowd.recordBuffer(),bytesPerRow:c.rec.w*16,rowsPerImage:c.rec.h},{texture:o,origin:[0,c.rec.y]},[c.rec.w,c.rec.h])}}}function Oe(t,r,i){let e=t.gl,a=q*2,n=null,v=(o,c)=>{e.bindFramebuffer(e.FRAMEBUFFER,o),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,c,0)},w=(o,c)=>{let l=e.createTexture();return e.activeTexture(e.TEXTURE0+31),e.bindTexture(e.TEXTURE_2D,l),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,o.width,o.inst+c),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),l},s=(o,c,l,d)=>e.blitFramebuffer(0,l,o,l+c,0,d,o,d+c,e.COLOR_BUFFER_BIT,e.NEAREST),p=()=>e.bindFramebuffer(e.FRAMEBUFFER,t.st.framebuffer??null),u=()=>{if(n)return n;let o=r.anim?.paletteTexture?.(),c=r.crowd?.recordTexture?.(),l=ce(o?r.anim:void 0,c?r.crowd:void 0),d=Y(t),x=w(l,d),_=T=>{let E=e.createFramebuffer();return v(E,T),E},y=[{fb:_(t.instanceTex),y:l.inst,w:a,h:d}];l.pal&&y.push({fb:_(o),y:l.pal.y,w:l.pal.w,h:l.pal.h}),l.rec&&y.push({fb:_(c),y:l.rec.y,w:l.rec.w,h:l.rec.h});let b=_(x);return p(),n={p:l,tex:x,rows:d,used:0,base:0,to:b,from:y},t.store?.use(f),i?.(l.rows),n},f=(o,c)=>{let l=n,d=l.tex,x=l.to,_=Y(t);l.tex=w(l.p,_),l.rows=_,v(l.to=e.createFramebuffer(),l.tex),e.bindFramebuffer(e.READ_FRAMEBUFFER,x),l.p.inst>0&&s(l.p.width,l.p.inst,0,0),ve(l.used,l.base,c/q,_,(y,b,T)=>s(a,T,l.p.inst+y,l.p.inst+b)),l.base=c/q,v(l.from[0].fb,o),p(),e.deleteFramebuffer(x),e.deleteTexture(d)};return{get rows(){return u().p.rows},copy(){let o=u();o.from[0].h=o.used=le(t.frame,o.rows),o.base=se(t.frame,o.rows),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,o.to);for(let c of o.from)e.bindFramebuffer(e.READ_FRAMEBUFFER,c.fb),s(c.w,c.h,0,c.y);p()}}}function m(t,r,i,e){let a=t.indexOf(r);if(a<0||t.indexOf(r,a+1)>=0)throw new Error("render-pbr: "+e+" anchor "+r.slice(0,40));return t.slice(0,a)+i+t.slice(a+r.length)}var j=1024,Ve=6,J=`// M4-F3b: this frame's unjittered NDC - last frame's of a point (w = 1); 0 where no last position (pw.w = 0:
// skinned, foliage, crowd stages) or behind last frame's camera (the TAA pass then reprojects with the depth)
fn weft_vel(w: vec3<f32>, pw: vec4<f32>) -> vec4<f32> {
  if (pw.w < 0.5) { return vec4(0.0); }
  let c = frame.view_proj * vec4(w, 1.0);
  let q = vec4(pw.xyz, 1.0);
  let pc = vec3(dot(frame.prev_x, q), dot(frame.prev_y, q), dot(frame.prev_w, q));
  if (!(c.w > 1e-6) || !(pc.z > 1e-6)) { return vec4(0.0); }
  return vec4(c.xy / c.w - frame.taa.xy - pc.xy / pc.z, 1.0, 1.0);
}
`,ue=(t,r)=>t.inst>0?`${r} + ${t.inst}`:r,A={pal:-1,rec:-1,inst:0},De=t=>`@group(0) @binding(18) var prev_xf: texture_2d<f32>; // M4-F3b: last frame's instance transforms
// M4-F3b: last frame's world position of this vertex (the transform at instance [i] in last frame's store); scale 0
// (a hidden row, a slot not written yet) = no motion of the object
fn weft_pw(o0: VsOut, v: VbIn, i: u32) -> VsOut {
  var o = o0;
  let tc = vec2<i32>(i32(i % ${j}u) * 2, ${ue(t,`i32(i / ${j}u)`)});
  let ps = textureLoad(prev_xf, tc, 0);
  if (ps.w > 0.0) {
    let m = meshes[dh.user0];
    o.pw = vec4(qrot(textureLoad(prev_xf, tc + vec2<i32>(1, 0), 0), (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * ps.w) + ps.xyz + vec3(frame.taa.z, 0.0, frame.taa.w), 1.0);
  } else {
    o.pw = vec4(o.world, 1.0);
  }
  return o;
}

`;function L(t,r,i){let e=t.indexOf(r);if(e<0||t.indexOf(r,e+1)>=0)throw new Error("render-pbr: "+i+" anchor "+r.slice(0,40));let a=t.indexOf(`
}
`,e);if(a<0)throw new Error("render-pbr: "+i+" end of "+r.slice(0,40));return t.slice(e,a+3)}function fe(t){let r="velocity draw";if(t.includes("var<uniform> dh: DrawHeader;"))return m(t,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",`struct VelDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, vel_a: vec4<u32>, vel_b: vec4<u32>, prev: vec4<u32>, }
@group(2) @binding(0) var<uniform> dh: VelDraw;`,r);if(t.includes("var<uniform> dh: CrowdDraw;"))return m(t,"joints: vec4<u32>, }","joints: vec4<u32>, vel_b: vec4<u32>, prev: vec4<u32>, }",r);if(t.includes("var<uniform> dh: FoliageDraw;"))return m(t,"wind: vec4<f32>, }","wind: vec4<f32>, prev: vec4<f32>, }",r);if(t.includes("var<uniform> dh: TerrainDraw;"))return t;throw new Error("render-pbr: velocity: no draw uniform")}var C="vec4(m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz, 1.0)";function Ue(t,r){let i="velocity",e=fe(t),a="";if(e.includes("fn vs_pbr_skinned(")){if(r.pal<0)throw new Error("render-pbr: velocity: skinned stage without a palette region");a+=`// M4-F3b-2: joint j of last frame's palette (3 texels a joint, 256 a row, from row ${r.pal})
fn weft_prev_joint(j: u32) -> mat3x4<f32> {
  let tc = vec2<i32>(i32((j % 256u) * 3u), i32(${r.pal}u + j / 256u));
  return mat3x4<f32>(textureLoad(prev_xf, tc, 0), textureLoad(prev_xf, tc + vec2<i32>(1, 0), 0), textureLoad(prev_xf, tc + vec2<i32>(2, 0), 0));
}
fn weft_prev_skin(base: u32, s: SkinIn) -> mat3x4<f32> {
  return weft_prev_joint(base + s.joints.x) * s.weights.x + weft_prev_joint(base + s.joints.y) * s.weights.y
    + weft_prev_joint(base + s.joints.z) * s.weights.z + weft_prev_joint(base + s.joints.w) * s.weights.w;
}
`;let n=`  o.world = ${C} * k;
`;e=m(e,n,n+`  if (dh.prev.x != 0u) { o.pw = vec4(${C} * weft_prev_skin(dh.prev.x - 1u + ii * (dh.flags >> 8u), s) + vec3(frame.taa.z, 0.0, frame.taa.w), 1.0); }
`,i)}if(e.includes("fn vs_pbr_crowd(")){if(r.rec<0)throw new Error("render-pbr: velocity: crowd stage without a record region");a+=`// M4-F3b-2: texel t of record r of last frame (3 texels a record, 1024 a row, from row ${r.rec})
fn weft_prev_rec(r: u32, t: u32) -> vec4<f32> {
  return textureLoad(prev_xf, vec2<i32>(i32((r % 1024u) * 3u + t), i32(${r.rec}u + r / 1024u)), 0);
}
`;let n=`  o.world = pos.xyz + crowd_qrot(rot, model * pos.w);
`;e=m(e,n,n+`  if (dh.prev.x != 0u) {
    let pr = dh.prev.x - 1u + ii;
    let pp = weft_prev_rec(pr, 0u);
    let pk = crowd_skin(weft_prev_rec(pr, 2u), dh.joints.x, s);
    o.pw = vec4(pp.xyz + vec3(frame.taa.z, 0.0, frame.taa.w) + crowd_qrot(weft_prev_rec(pr, 1u), (${C} * pk) * pp.w), 1.0);
  }
`,i)}return e.includes("fn vs_pbr_foliage(")&&(a+=L(e,"fn wind_offset(",i).replace("fn wind_offset(","fn weft_wind_prev(").replace("let w = dh.wind;","let w = vec4(dh.prev.xyz, dh.wind.w);"),e=m(e,`  o.world = o.world + wind_offset(o.world - at, root, yl, unpack2x16float(foliage[i].w).y);
`,`  let wb = o.world;
  let ws = unpack2x16float(foliage[i].w).y;
  o.world = wb + wind_offset(wb - at, root, yl, ws);
  o.pw = vec4(o.world, 1.0);
  if (dh.prev.w > 0.5) { o.pw = vec4(wb + weft_wind_prev(wb - at, root, yl, ws), 1.0); }
`,i)),a===""?e:e+`
`+a}function Pe(t,r,i=A){let e="velocity",a=m(t.replace(/textureSample\((t_\w+, (?:samp, uv|tile, [^)]*))\)/g,"textureSampleBias($1, frame.exposure_speed.w)"),"  @location(4) ao: f32,",`  @location(4) ao: f32,
  @location(${Ve}) pw: vec4<f32>,`,e);a=Ue(a,i),a=m(a,`@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }`,De(i)+`@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { let i = dh.instance_base + ii; return weft_pw(shade(v, load_xf(i)), v, i); }`,e),a=m(a,"fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }","fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { let i = indices[dh.instance_base + ii]; return weft_pw(shade(v, load_xf(i)), v, i); }",e);let n=`@fragment
fn fs_pbr(i: VsOut, @builtin(front_facing) front: bool) -> `,v=a.indexOf(n);if(v<0||a.indexOf(n,v+1)>=0)throw new Error("render-pbr: velocity anchor fs_pbr");let w=a.indexOf(` {
`,v+n.length),s=a.slice(v+n.length,w),p=s==="@location(0) vec4<f32>";if(!p&&s!=="FsSsao"&&s!=="FsCov")throw new Error("render-pbr: velocity: fs_pbr returns "+s);let u=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\((\d+)\) s: vec4<f32>/.exec(a),f=s!=="FsSsao"?s==="FsCov":/struct FsSsao \{[^}]*@builtin\(sample_mask\) m: u32/.test(a);a=a.slice(0,v)+`fn fs_pbr_body(i: VsOut, front: bool) -> ${p?"vec4<f32>":s}`+a.slice(w);let o=["@location(0) c: vec4<f32>"],c=[p?"r":"r.c"];return s==="FsSsao"&&(o.push(`@location(${u[1]}) s: vec4<f32>`),c.push("r.s")),f&&(o.push("@builtin(sample_mask) m: u32"),c.push("r.m")),o.push(`@location(${r}) v: vec4<f32>`),c.push("weft_vel(i.world, i.pw)"),`struct FsVel { ${o.join(", ")} }
`+a+`
`+J+`@fragment
fn fs_pbr(i: VsOut, @builtin(front_facing) front: bool) -> FsVel {
  let r = fs_pbr_body(i, front);
  return FsVel(${c.join(", ")});
}
`}var Me=10,G=["  var hd = face * (",`  o.world = root + across * ((f32(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z);
`],re=`  o.world = flat_p + wind_offset(flat_p - at, root, (flat_p.y - at.y) / s, s);
`;function de(t,r,i,e){let a=t.indexOf(r),n=t.indexOf(i,a);if(a<0||t.indexOf(r,a+1)>=0||n<0)throw new Error("render-pbr: "+e+" anchor "+r.slice(0,40));return t.slice(a,n+i.length)}function Se(t,r,i){let e="velocity meshless",a=fe(t),n=i==="fs_impostor"?"ImpOut":i==="fs_grass"?"GrassOut":"";if(n==="")throw new Error("render-pbr: velocity: meshless entry "+i);a=m(a,`struct ${n} {
  @builtin(position) pos: vec4<f32>,
`,`struct ${n} {
  @builtin(position) pos: vec4<f32>,
  @location(${Me}) pw: vec4<f32>,
`,e);let v="";if(n==="ImpOut")v=L(a,"fn wind_offset(",e).replace("fn wind_offset(","fn weft_wind_prev(").replace("let w = dh.wind;","let w = vec4(dh.prev.xyz, dh.wind.w);"),a=m(a,re,re+`  o.pw = vec4(o.world, 1.0);
  if (dh.prev.w > 0.5) { o.pw = vec4(flat_p + weft_wind_prev(flat_p - at, root, (flat_p.y - at.y) / s, s), 1.0); }
`,e);else{let s=de(a,G[0],G[1],e),p=m(m(s,"let w = dh.wind;","let w = vec4(dh.prev.xyz, dh.wind.w);",e),G[1],`  o.pw = vec4(root + across * ((f32(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z), 1.0);
`,e);a=m(a,s,s+`  o.pw = vec4(o.world, 1.0);
  if (dh.prev.w > 0.5) {
`+p+`  }
`,e)}let w=`@fragment
fn ${i}(i: ${n}) -> @location(0) vec4<f32> {`;return a=m(a,w,`fn ${i}_body(i: ${n}) -> vec4<f32> {`,e),a+`
`+v+J+`struct FsVelM { @location(0) c: vec4<f32>, @location(${r}) v: vec4<f32> }
@fragment
fn ${i}(i: ${n}) -> FsVelM { return FsVelM(${i}_body(i), weft_vel(i.world, i.pw)); }
`}var pe=`// M4-F3b: weft_vel of the WGSL (velocityWgsl)
vec4 weft_vel(vec3 w, vec4 pw) {
  if (pw.w < 0.5) return vec4(0.0);
  vec4 c = frame.view_proj * vec4(w, 1.0);
  vec4 q = vec4(pw.xyz, 1.0);
  vec3 pc = vec3(dot(frame.prev_x, q), dot(frame.prev_y, q), dot(frame.prev_w, q));
  if (!(c.w > 1e-6) || !(pc.z > 1e-6)) return vec4(0.0);
  return vec4(c.xy / c.w - frame.taa.xy - pc.xy / pc.z, 1.0, 1.0);
}
`;function we(t){let r="velocity draw";if(t.includes("uniform Draw { uvec4 dh; };"))return m(t,"uniform Draw { uvec4 dh; };","uniform Draw { uvec4 dh; uvec4 dvela; uvec4 dvelb; uvec4 dprev; };",r);if(t.includes("uniform Draw { uvec4 dh; uvec4 dcrowd; };"))return m(t,"uniform Draw { uvec4 dh; uvec4 dcrowd; };","uniform Draw { uvec4 dh; uvec4 dcrowd; uvec4 dvelb; uvec4 dprev; };",r);if(t.includes("uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };"))return m(t,"uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };","uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; vec4 dprev; };",r);if(t.includes("uniform Draw { uvec4 dh; vec4 ta;"))return t;throw new Error("render-pbr: velocity: no Draw block")}function je(t,r){let i="velocity",e=m(we(t).replace(/texture\((t_\w+, (?:uv|vec3\(uv \* emissive[^)]*\)))\)/g,"texture($1, frame.exposure_speed.w)"),"in vec3 v_world;",`in vec3 v_world;
in vec4 v_pw;`,i);e=e.includes("layout(location = 0) out vec4 o;")?m(e,"layout(location = 0) out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_vel;`,i):m(e,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_vel;`,i),e=m(e,`
void main() {`,`
`+pe+"void main() {",i);let a=e.includes("  vec3 outc = out_rgb(")?"  vec3 outc = out_rgb(":"  o = vec4(out_rgb(";return m(e,a,`  o_vel = weft_vel(v_world, v_pw);
`+a,i)}function me(t){return t.replaceAll("dwind.w","@hw").replaceAll("dwind","dprev").replaceAll("@hw","dwind.w")}function ie(t,r){return me(L(t,"vec3 wind_offset(vec3 p, vec3 root, float yl, float s) {",r)).replace("vec3 wind_offset(","vec3 weft_wind_prev(")}var X=`  v_world = flatP + wind_offset(flatP - at, f.xyz, (flatP.y - at.y) / s, s);
`,M=["  vec3 hd = face * (",`  v_world = root + across * ((float(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z);
`],W=`  v_world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
`;function Ie(t,r=A){let i="velocity",e=m(we(t),"out vec3 v_world;",`out vec3 v_world;
out vec4 v_pw;`,i),a="",n=`
uniform highp sampler2D u_prev_xf; // M4-F3b: last frame's instances (taa/prev.ts)
`;if(e.includes(W))e=m(e,W,W+`  vec4 pps = texelFetch(u_prev_xf, ${I(r,0)}, 0);
  v_pw = pps.w > 0.0 ? vec4(qrot(texelFetch(u_prev_xf, ${I(r,1)}, 0), (of.xyz + a_pos.xyz * sc.xyz) * pps.w) + pps.xyz + vec3(frame.taa.z, 0.0, frame.taa.w), 1.0) : vec4(v_world, 1.0);
`,i);else if(e.includes(X))a+=ie(e,i),e=m(e,X,X+`  v_pw = vec4(dprev.w > 0.5 ? flatP + weft_wind_prev(flatP - at, f.xyz, (flatP.y - at.y) / s, s) : v_world, 1.0);
`,i);else if(e.includes(M[1])){let s=de(e,M[0],M[1],i),p=m(me(s),M[1],`  v_pw = vec4(root + across * ((float(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z), 1.0);
`,i);e=m(e,s,s+`  v_pw = vec4(v_world, 1.0);
  if (dprev.w > 0.5) {
`+p+`  }
`,i)}else if(e.includes("skin_rows(int(dh.x) + gl_InstanceID * int(dh.y >> 8u), r0, r1, r2);")){if(r.pal<0)throw new Error("render-pbr: velocity: skinned stage without a palette region");a+=`void weft_prev_skin(int base, out vec4 r0, out vec4 r1, out vec4 r2) {
  r0 = vec4(0.0); r1 = vec4(0.0); r2 = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    int j = base + int(a_joints[k]);
    ivec2 tc = ivec2((j % 256) * 3, ${r.pal} + j / 256);
    float w = a_weights[k];
    r0 += texelFetch(u_prev_xf, tc, 0) * w;
    r1 += texelFetch(u_prev_xf, tc + ivec2(1, 0), 0) * w;
    r2 += texelFetch(u_prev_xf, tc + ivec2(2, 0), 0) * w;
  }
}
`;let s=`  v_world = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
`;e=m(e,s,s+`  if (dprev.x != 0u) { vec4 q0, q1, q2; weft_prev_skin(int(dprev.x) - 1 + gl_InstanceID * int(dh.y >> 8u), q0, q1, q2); v_pw = vec4(dot(q0, p) + frame.taa.z, dot(q1, p), dot(q2, p) + frame.taa.w, 1.0); }
`,i)}else if(e.includes("void crowd_instance(")){if(r.rec<0)throw new Error("render-pbr: velocity: crowd stage without a record region");let s=L(e,"void crowd_instance(",i),p=/ivec2 rc = ivec2\((.*), (r \/ \d+)\);/.exec(s);if(!p)throw new Error("render-pbr: velocity: crowd record address");a+=s.replace("void crowd_instance(","void weft_prev_crowd(").replaceAll("u_crowd_rec","u_prev_xf").replace(p[0],`ivec2 rc = ivec2(${p[1]}, ${r.rec} + ${p[2]});`);let u=`  v_world = pos.xyz + crowd_qrot(rot, model * pos.w);
`;e=m(e,u,u+`  if (dprev.x != 0u) { vec4 pp, pq, q0, q1, q2; weft_prev_crowd(int(dprev.x) - 1 + gl_InstanceID, dcrowd.x, pp, pq, q0, q1, q2); v_pw = vec4(pp.xyz + vec3(frame.taa.z, 0.0, frame.taa.w) + crowd_qrot(pq, vec3(dot(q0, p), dot(q1, p), dot(q2, p)) * pp.w), 1.0); }
`,i)}else if(e.includes("vec3 wind_offset(vec3 p, vec3 root, float yl, float s) {")){a+=ie(e,i);let s=`  v_world = lp + at + wind_offset(lp, f.xyz, pl.y, s);
`;e=m(e,s,s+`  v_pw = vec4(dprev.w > 0.5 ? lp + at + weft_wind_prev(lp, f.xyz, pl.y, s) : v_world, 1.0);
`,i)}let v=e.indexOf("layout(std140) uniform Frame"),w=v<0?-1:e.indexOf(`
`,v);if(w<0)throw new Error("render-pbr: velocity: no Frame block");return e=e.slice(0,w)+n.slice(0,-1)+e.slice(w),m(e,`
void main() {`,`
`+a+`void main() {
  v_pw = vec4(0.0);`,i)}function I(t,r){return r===0&&t.inst===0?"tc":`tc + ivec2(${r}, ${t.inst})`}function Ae(t,r,i=A){let e="velocity cube",a=m(t,"struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) n: vec3<f32> }","struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) n: vec3<f32>, @location(1) world: vec3<f32>, @location(2) pw: vec4<f32> }",e);return a=m(a,`  o.n = qrot(t.rot, NORMALS[vi / 6u]);
`,`  o.n = qrot(t.rot, NORMALS[vi / 6u]);
  o.world = world;
`,e),a=m(a,"  return shade(vi, load_xf(dh.instance_base + ii));",`  let i = dh.instance_base + ii;
  return weft_cube_pw(shade(vi, load_xf(i)), vi, i);`,e),a=m(a,"  return shade(vi, load_xf(indices[dh.instance_base + ii]));",`  let i = indices[dh.instance_base + ii];
  return weft_cube_pw(shade(vi, load_xf(i)), vi, i);`,e),a=m(a,`@vertex
fn vs(`,`@group(0) @binding(18) var prev_xf: texture_2d<f32>; // M4-F3b: last frame's instance transforms
// M4-F3b-2b: last frame's world position of this corner (the transform at instance [i] in last frame's store)
fn weft_cube_pw(o0: VsOut, vi: u32, i: u32) -> VsOut {
  var o = o0;
  let tc = vec2<i32>(i32(i % ${j}u) * 2, ${ue(i,`i32(i / ${j}u)`)});
  let ps = textureLoad(prev_xf, tc, 0);
  o.pw = select(vec4(o.world, 1.0), vec4(qrot(textureLoad(prev_xf, tc + vec2<i32>(1, 0), 0), CORNERS[INDICES[vi]] * ps.w) + ps.xyz + vec3(frame.taa.z, 0.0, frame.taa.w), 1.0), ps.w > 0.0);
  return o;
}

@vertex
fn vs(`,e),a=m(a,`@fragment
fn fs(i: VsOut) -> @location(0) vec4<f32> {`,"fn fs_body(i: VsOut) -> vec4<f32> {",e),a+`
`+J+`struct FsVelM { @location(0) c: vec4<f32>, @location(${r}) v: vec4<f32> }
@fragment
fn fs(i: VsOut) -> FsVelM { return FsVelM(fs_body(i), weft_vel(i.world, i.pw)); }
`}function Le(t,r=A){let i="velocity cube",e=m(t,`out vec3 v_n;
`,`out vec3 v_n;
out vec3 v_world;
out vec4 v_pw;
uniform highp sampler2D u_prev_xf; // M4-F3b: last frame's instances
`,i),a=`  vec3 world = qrot(rot, CORNERS[INDICES[gl_VertexID]] * ps.w) + ps.xyz;
`;return e=m(e,a,a+`  v_world = world;
  vec4 pps = texelFetch(u_prev_xf, ${I(r,0)}, 0);
  v_pw = pps.w > 0.0 ? vec4(qrot(texelFetch(u_prev_xf, ${I(r,1)}, 0), CORNERS[INDICES[gl_VertexID]] * pps.w) + pps.xyz + vec3(frame.taa.z, 0.0, frame.taa.w), 1.0) : vec4(world, 1.0);
`,i),e}function Be(t,r,i){let e="velocity cube",a=m(t,`in vec3 v_n;
out vec4 o;
`,`precision highp int;
${i}
layout(std140) uniform Frame { FrameUniforms frame; };
in vec3 v_n;
in vec3 v_world;
in vec4 v_pw;
layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_vel;
${pe}`,e);return m(a,`void main() {
`,`void main() {
  o_vel = weft_vel(v_world, v_pw);
`,e)}function Ne(t,r){let i="@fragment fn fs(v: VOut) -> @location(0) vec4<f32> {",e=t.indexOf(i);if(e<0||t.indexOf(i,e+1)>=0)throw new Error("[weft/render-taa] vfx velocity: no cooked fs");return t.slice(0,e)+"fn fs_color(v: VOut) -> vec4<f32> {"+t.slice(e+i.length)+`
struct FsVel { @location(0) c: vec4<f32>, @location(${r}) v: vec4<f32> }
@fragment fn fs(v: VOut) -> FsVel { return FsVel(fs_color(v), vec4<f32>(0.0)); }
`}function Ce(t,r){let i="out vec4 frag;",e="void main() {";if(!t.includes(i)||!t.includes(e))throw new Error("[weft/render-taa] vfx velocity: no cooked fs");return t.replace(i,`layout(location = 0) out vec4 frag;
layout(location = ${r}) out vec4 o_vel;`).replace(e,e+`
  o_vel = vec4(0.0);`)}var Ge=256;function Xe(t,r,i,e){let a=t.device,n=GPUShaderStage.VERTEX,v=GPUShaderStage.FRAGMENT,w=a.createBindGroupLayout({label:"taa-cube-frame",entries:[{binding:0,visibility:n|v,buffer:{type:"uniform"}},{binding:1,visibility:n,buffer:{type:"read-only-storage"}},{binding:2,visibility:n,buffer:{type:"read-only-storage"}},{binding:18,visibility:n,texture:{sampleType:"unfilterable-float"}}]}),s=c=>a.createBindGroup({layout:w,label:"taa-cube-frame",entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:Ge}},{binding:1,resource:{buffer:t.store?.use()??t.instances}},{binding:2,resource:{buffer:t.index}},{binding:18,resource:c}]}),p=s(i),u=a.createPipelineLayout({bindGroupLayouts:[w,t.emptyBgl,t.drawBgl]}),f=a.createShaderModule({code:Ae(t.coreWgsl,r,e),label:"mesh_unlit-velocity"}),o=(c,l)=>{["vs","vs_indexed"].forEach((d,x)=>l(x,a.createRenderPipeline({layout:u,vertex:{module:f,entryPoint:d},fragment:{module:f,entryPoint:"fs",constants:{HDR:c.hdr?1:0},targets:c.targets(void 0,1<<r)},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:c.depthFormat,depthWriteEnabled:!0,depthCompare:c.depthCompare},multisample:{count:c.samples}}),p,0,!1,37748741))};return o(t.main,t.setPipeline),t.addVariant(c=>o(c.main,c.setPipeline)),t.dropBundles(),c=>{p=s(c),t.store.setGroup(0,p),t.store.setGroup(1,p)}}function We(t,r,i){let e=t.gl,a=(n,v)=>{t.rows.forEach((w,s)=>{let p=t.compile(Le(t.coreVs,i).replace("GLSL_STRUCTS",t.structs).replace("INSTANCE_ROW",w),Be(n,r,t.structs),u=>{e.uniformBlockBinding(u,e.getUniformBlockIndex(u,"Frame"),0),e.uniformBlockBinding(u,e.getUniformBlockIndex(u,"Draw"),1),e.useProgram(u),e.uniform1i(e.getUniformLocation(u,"u_instances"),0),e.uniform1i(e.getUniformLocation(u,"u_index"),1),e.uniform1i(e.getUniformLocation(u,"u_prev_xf"),31)});v(s,p,{cull:!0,blend:!1,depthWrite:!0,outputs:1<<r},37748741)}),e.useProgram(null),t.st.invalidate()};a(t.unlitFs,t.setPipeline),t.addVariant(n=>a(n.unlitFs,n.setPipeline))}function Qe(t){let r=t.render.seam??t.gpu.seam,i=t.render.ext??t.gpu.ext;if(!r||!i)return;let e={},a=f=>t.report?.("render-taa",{...e,...f}),n=(t.options?.taa??"").split(/[\s+,]+/),v=!n.includes("noclip"),w=Number(n.find(f=>f.startsWith("max:"))?.slice(4)??1);w>=.5&&w<1&&(r.graph.maxScale=w);let s=n.includes("novel")?"?taa=novel":r.mainOutput("velocity","rgba16f"),p=s!==""?0:r.kind==="webgpu"?r.main.targets().length-1:r.main.outputs,u=null;if(p>0){let f=p;if(r.kind==="webgpu"){let o=null;u=ke(r,i,(c,l)=>{o=Xe(r,f,c,l)},c=>{o?.(c),i.taa.prevMoved?.()})}else r.graph.supports("rgba32f")?u=Oe(r,i,o=>We(r,f,o)):(p=0,s="no float render target for the last instances")}s!==""&&s!=="?taa=novel"&&console.warn("[weft/render-taa] no velocity slot: "+s),i.taa={velocity:p,shaders:{wgsl:(f,o)=>Pe(f,o,u.rows),meshlessWgsl:Se,glslFs:je,glslVs:f=>Ie(f,u.rows),vfxWgsl:Ne,vfxGlsl:Ce},attach:(f,o)=>r.kind==="webgpu"?Re(r,f,o,a,v,u):qe(r,f,o,a,v,u)},u&&r.kind==="webgpu"&&Object.defineProperty(i.taa,"prevView",{get:()=>u.view}),e={velocity:p,reason:s},a({active:!1})}export{Qe as installWorker};
