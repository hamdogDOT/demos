var Q={rgba8:"rgba8unorm","rgba8-srgb":"rgba8unorm-srgb",rg11b10f:"rg11b10ufloat",rgba16f:"rgba16float",rgba32f:"rgba32float",r8:"r8unorm",rg16f:"rg16float",r32f:"r32float",depth24:"depth24plus",depth24s8:"depth24plus-stencil8",depth32f:"depth32float",canvas:"bgra8unorm"},z=1024;var V=48,X=256,K=1<<20,B=(t,e)=>t+e>>>2,Z=z*32,j=z*4,ee=X*V,U=22,W=16,$=16,Y=64,C=0,O=[["dof-coc",["depth"],["dof-coc"]],["dof-half",["dof-coc","dof-in"],["dof-half"]],["dof-tile",["dof-half"],["dof-tile"]],["dof-reach",["dof-tile"],["dof-reach"]],["dof-gather",["dof-half","dof-reach"],["dof-bg","dof-fg"]],["dof-fill",["dof-bg","dof-fg","dof-reach"],["dof-bg2","dof-fg2"]],["dof",["dof-in","dof-coc","dof-bg2","dof-fg2"],["dof"]]],y={format:"rgba16f",sampled:!0,scale:1/2},R={format:"r32f",sampled:!0,scale:1/16},k=[["dof-half",y],["dof-tile",R],["dof-reach",R],["dof-bg",y],["dof-fg",y],["dof-bg2",y],["dof-fg2",y]],E=class{constructor(t,e,o,r,a){this.g=t,this.nodes=e,this.up=o,this.ready=r,this.report=a}u=new Float32Array(W);steady=!1;#e=!1;#r=-1;#o=!1;#t=null;frame(t,e,o){let r=e?-1:I(t);if(r>=0&&!o&&!this.#o&&(this.#o=!0,console.warn("[weft/render-dof] no float render targets: no depth of field")),!(r>=0&&o&&this.#a(t,r)&&this.ready())){this.#e&&this.#i();return}let a=this.g;if(this.#e&&a.version===this.#r)return;let i=a.resolve("post-in");i!=="dof"&&a.alias("dof-in",i);let f=a.resolve("dof-in")==="taa",s=this.#e;if(!s||f!==this.steady){this.steady=f;let c={format:"rgba16f",sampled:!0};a.declareTarget("dof-coc",f?{...c,history:!0}:c)}if(!s){this.#e=!0;for(let[u,p]of k)a.declareTarget(u,p);a.declareTarget("dof",{format:a.desc("main-out").format,sampled:!0,filter:"linear"});let c=a.passes.find(u=>u.name==="exposure-lum"||u.name==="bloom-down0"||u.name==="post")?.name;for(let u of this.nodes)a.addPass(u,c);this.report(!0)}i!=="dof"&&a.alias("post-in","dof"),this.#r=a.version}sizes(t){let e=this.u,o=this.g,r=o.height("canvas"),a=o.width("dof-in"),i=o.height("dof-in"),f=o.rectW("dof-in"),s=o.rectH("dof-in"),c=Math.min(e[2]*r,Y);e[0]=e[0]*r,e[1]=e[1]*r,e[2]=c,e[3]=this.steady&&t?.95:0,e[4]=o.rectW("depth"),e[5]=o.rectH("depth"),e[6]=o.width("canvas"),e[7]=r,e[8]=f/a,e[9]=s/i,e[10]=(f-.5)/a,e[11]=(s-.5)/i}#a(t,e){let o=t.u32;(this.#t===null||this.#t.buffer!==o.buffer)&&(this.#t=new Float32Array(o.buffer));let r=this.#t,a=t.base+o[B(t.desc,80)]>>>2,i=a+C,f=this.u;if(r[i+3]===0&&r[i+7]===0&&r[i+11]===0)return!1;let s=r[e],c=r[e+1],u=Math.hypot(r[i+1],r[i+5],r[i+9]),p=c*u/(4*s);if(!(p>0&&p<1/0&&r[e+2]>0))return!1;f[0]=p,f[1]=p*s/r[i+14],f[2]=r[e+2];let w=(o[a+23]&8)!==0,g=a+48;return f[12]=w?r[g]*.5:0,f[13]=w?r[g+1]*.5*this.up:0,!0}#i(){let t=this.g;this.#e=!1,t.resolve("post-in")==="dof"&&t.alias("post-in",t.resolve("dof-in"));for(let e of this.nodes)t.removePass(e.name);for(let[e]of k)t.dropTarget(e);t.dropTarget("dof-coc"),t.dropTarget("dof"),this.report(!1)}};function I(t){let e=t.u32,o=e[B(t.desc,36)],r=t.base+e[B(t.desc,32)]>>>2;for(let a=0;a<o;a++){let i=r+a*4;if(e[i]===U)return e[i+3]<$?-1:e[i+2]>>>2}return-1}var b=`
struct U { a: vec4<f32>, b: vec4<f32>, c: vec4<f32>, d: vec4<f32> }
@group(0) @binding(0) var<uniform> u: U;
@vertex
fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
fn lim(t: texture_2d<f32>) -> vec2<i32> { return vec2<i32>(textureDimensions(t)) - 1; }
`,A=t=>`
@group(0) @binding(1) var t_in: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
@group(0) @binding(3) var t_coc: texture_2d<f32>;
fn picture(p: vec2<f32>) -> vec3<f32> {
  let c = textureSampleLevel(t_in, samp, min(p / u.b.zw * u.c.xy, u.c.zw), 0.0).rgb;
  return select(vec3(0.0), min(c, vec3(${t})), c >= vec3(0.0));
}
`,M=`
const TURN = mat2x2<f32>(-0.7373688, 0.6754903, -0.6754903, -0.7373688);
struct Out { @location(0) bg: vec4<f32>, @location(1) fg: vec4<f32> }
`,S=(t,e)=>[`${b}
@group(0) @binding(1) var t_depth: ${t?"texture_depth_multisampled_2d":"texture_depth_2d"};
${e?"@group(0) @binding(2) var t_was: texture_2d<f32>;":""}
fn one(d: f32) -> vec2<f32> {
  let r = clamp(u.a.x - u.a.y * d, -u.a.z, u.a.z);
  return vec2(r, smoothstep(0.5, 1.5, abs(r)));
}
fn coc(p: vec2<i32>) -> vec2<f32> {
  let q = clamp(p, vec2(0), vec2<i32>(u.b.xy) - 1);
  ${t?`var o = one(textureLoad(t_depth, q, 0));
  for (var i = 1; i < 4; i++) {
    let s = one(textureLoad(t_depth, q, i));
    o = vec2(min(o.x, s.x), o.y + s.y);
  }
  return vec2(o.x, o.y * 0.25);`:"return one(textureLoad(t_depth, q, 0));"}
}
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let q = vec2<i32>(floor((pos.xy / u.b.zw + u.d.xy) * u.b.xy));
  let now = coc(q);
  ${e?`var lo = now;
  var hi = now;
  for (var i = 0; i < 9; i++) {
    let s = coc(q + vec2(i % 3, i / 3) - 1);
    lo = min(lo, s);
    hi = max(hi, s);
  }
  let was = textureLoad(t_was, vec2<i32>(pos.xy), 0).xyz;
  let m = mix(now, clamp(was.zy, lo, hi), u.a.w);
  let t = mix(m.x, clamp(was.x, lo.x, hi.x), u.a.w * 0.5);
  var n = now.x;
  for (var i = 0; i < 9; i++) {
    let s = coc(q + vec2(i % 3, i / 3) - 1).x;
    n = select(n, s, abs(s - t) < abs(n - t));
  }
  let near = 1.0 + 0.1 * abs(n);
  return vec4(clamp(m.x, n - near, n + near), m.y, m.x, 1.0);`:"return vec4(now, 0.0, 1.0);"}
}`,`${b}${A("1024.0")}
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(pos.xy) * 2;
  let e = lim(t_coc);
  var m = vec2(1e9, 0.0);
  for (var i = 0; i < 4; i++) {
    let s = textureLoad(t_coc, min(p + vec2(i & 1, i >> 1u), e), 0).xy;
    m = select(m, s, s.x < m.x);
  }
  var c = vec4(0.0);
  for (var i = 0; i < 4; i++) {
    let q = min(p + vec2(i & 1, i >> 1u), e);
    let x = picture(vec2<f32>(q) + 0.5);
    c += vec4(x, 1.0) * max(1.0 - abs(textureLoad(t_coc, q, 0).x - m.x) / (1.0 + 0.25 * abs(m.x)), 0.0) / (1.0 + max(x.r, max(x.g, x.b)));
  }
  return vec4(c.rgb / c.a, m.x * m.y * 0.4825);
}`,`${b}
@group(0) @binding(1) var t_half: texture_2d<f32>;
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(pos.xy) * 8;
  let e = lim(t_half);
  var r = 0.0;
  for (var i = 0; i < 64; i++) { r = max(r, -textureLoad(t_half, min(p + vec2(i & 7, i >> 3u), e), 0).a); }
  return vec4(r, 0.0, 0.0, 1.0);
}`,`${b}
@group(0) @binding(1) var t_tile: texture_2d<f32>;
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let e = lim(t_tile);
  var r = 0.0;
  for (var i = 0; i < 81; i++) {
    let o = vec2(i % 9, i / 9) - 4;
    let s = textureLoad(t_tile, clamp(vec2<i32>(pos.xy) + o, vec2(0), e), 0).r;
    r = max(r, s * step(length(vec2<f32>(max(abs(o) - 1, vec2(0)))) * 8.0, s));
  }
  return vec4(r, 0.0, 0.0, 1.0);
}`,`${b}${M}
@group(0) @binding(1) var t_half: texture_2d<f32>;
@group(0) @binding(2) var t_reach: texture_2d<f32>;
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> Out {
  let p = vec2<i32>(pos.xy);
  let e = lim(t_half);
  let own = textureLoad(t_half, p, 0);
  let near = clamp(-own.a * 2.0, 0.0, 1.0);
  let rf = textureLoad(t_reach, p / 8, 0).r + 0.5;
  let rb = max(max(own.a, 0.0) + 0.5, rf * near);
  var bg = vec4(own.rgb, 1.0) * 1e-3;
  var fg = vec4(own.rgb, 1.0) * near * rf * rf / max(own.a * own.a, 0.25);
  var seen = 0.0;
  var dir = vec2(1.0, 0.0);
  for (var i = 0; i < 48; i++) {
    let o = dir * sqrt((f32(i) + 0.5) / 48.0);
    dir = TURN * dir;
    let ob = floor(o * rb + 0.5);
    let b = textureLoad(t_half, clamp(p + vec2<i32>(ob), vec2(0), e), 0);
    bg += vec4(b.rgb, 1.0) * clamp(mix(b.a - length(ob) + 0.5, 1.0 + b.a * 2.0, near), 0.0, 1.0) * mix(rb * rb / max(b.a * b.a, 1.0), 1.0, near);
    let og = floor(o * rf + 0.5);
    let f = textureLoad(t_half, clamp(p + vec2<i32>(og), vec2(0), e), 0);
    let a = clamp(-f.a * 2.0, 0.0, 1.0);
    fg += vec4(f.rgb, 1.0) * a * clamp(-f.a - length(og) + 0.5, 0.0, 1.0) * rf * rf / max(f.a * f.a, 0.25);
    seen += 1.0 - a;
  }
  return Out(vec4(bg.rgb / bg.a, own.a), fg / max(fg.a + seen, 1e-3));
}`,`${b}${M}
@group(0) @binding(1) var t_bg: texture_2d<f32>;
@group(0) @binding(2) var t_fg: texture_2d<f32>;
@group(0) @binding(3) var t_reach: texture_2d<f32>;
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> Out {
  let p = vec2<i32>(pos.xy);
  let e = lim(t_bg);
  let own = textureLoad(t_bg, p, 0);
  let near = clamp(-own.a * 2.0, 0.0, 1.0);
  let rf = textureLoad(t_reach, p / 8, 0).r * 0.27;
  let rb = max(max(own.a, 0.0) * 0.27, rf * near);
  var bg = vec4(own.rgb, 1.0);
  var fg = textureLoad(t_fg, p, 0);
  var dir = vec2(1.0, 0.0);
  for (var i = 0; i < 12; i++) {
    let o = dir * sqrt((f32(i) + 0.5) / 12.0);
    dir = TURN * dir;
    let ob = floor(o * rb + 0.5);
    let b = textureLoad(t_bg, clamp(p + vec2<i32>(ob), vec2(0), e), 0);
    bg += vec4(b.rgb, 1.0) * clamp(mix(b.a - length(ob) + 0.5, 1.0, near), 0.0, 1.0);
    fg += textureLoad(t_fg, clamp(p + vec2<i32>(floor(o * rf + 0.5)), vec2(0), e), 0);
  }
  return Out(vec4(bg.rgb / bg.a, own.a), fg / 13.0);
}`,`${b}${A("64512.0")}
@group(0) @binding(4) var t_bg: texture_2d<f32>;
@group(0) @binding(5) var t_fg: texture_2d<f32>;
@fragment
fn fs(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let r = textureLoad(t_coc, vec2<i32>(pos.xy), 0).xy;
  let own = r.x * r.y * 0.4825;
  let h = pos.xy * 0.5 - 0.5;
  let e = lim(t_bg);
  var bg = vec4(0.0);
  var fg = vec4(0.0);
  for (var i = 0; i < 4; i++) {
    let o = vec2(i & 1, i >> 1u);
    let q = clamp(vec2<i32>(floor(h)) + o, vec2(0), e);
    let f = mix(1.0 - fract(h), fract(h), vec2<f32>(o));
    let b = textureLoad(t_bg, q, 0);
    bg += vec4(b.rgb, 1.0) * f.x * f.y * (max(1.0 - abs(b.a - own) / (1.0 + 0.25 * abs(own)), 0.0) + 1e-3);
    fg += textureLoad(t_fg, q, 0) * f.x * f.y;
  }
  return vec4(mix(picture(pos.xy), bg.rgb / bg.a, r.y) * (1.0 - fg.a) + fg.rgb, 1.0);
}`];function J(t,e){let o=t.device,r=t.graph,a=t.main.samples===4,i=null,f=null,s=!1,c=[],u=()=>{if(i===null){i=o.createBuffer({label:"dof",size:W*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),f=o.createSampler({magFilter:"linear",minFilter:"linear"});let g=Q[r.desc("main-out").format],x=(l,n)=>{let m=O[l][0],L=o.createShaderModule({label:m,code:n}),h=l===2||l===3?"r32float":l===6?g:"rgba16float";return o.createRenderPipelineAsync({label:m,layout:"auto",vertex:{module:L,entryPoint:"vs"},fragment:{module:L,entryPoint:"fs",targets:O[l][2].map(()=>({format:h}))}})};Promise.all([...S(a,!0).map((l,n)=>x(n,l)),x(0,S(a,!1)[0])]).then(l=>{c.push(...l),s=!0},l=>console.error("[weft/render-dof] pipeline",l))}return s},p=null,w=O.map(([g,x,l],n)=>{let m=l.map(()=>({view:void 0,loadOp:"clear",storeOp:"store"})),L={label:g,colorAttachments:m},h=[null,null,null,null],N=-1;return{name:g,reads:x,writes:l,encode(D,v){let _=p,F=c[n===0&&!_.steady?7:n];n===0&&(_.sizes(_.steady&&v.historyValid("dof-coc")),o.queue.writeBuffer(i,0,_.u)),v.epoch!==N&&(N=v.epoch,h.fill(null));let T=(n===0||n===1||n===6?v.slot("dof-coc"):0)+(n===1||n===6?v.slot("dof-in")*2:0);if(h[T]===null){let d=P=>v.view(P),G=(n===0?[d("depth"),..._.steady?[v.prev("dof-coc")]:[]]:n===1?[d("dof-in"),f,d("dof-coc")]:n===6?[d("dof-in"),f,d("dof-coc"),d("dof-bg2"),d("dof-fg2")]:x.map(d)).map((P,H)=>({binding:H+1,resource:P}));(n===0||n===1||n===6)&&G.unshift({binding:0,resource:{buffer:i}}),h[T]=o.createBindGroup({label:g,layout:F.getBindGroupLayout(0),entries:G})}for(let d=0;d<m.length;d++)m[d].view=v.view(l[d]);let q=D.beginRenderPass(L);q.setPipeline(F),q.setBindGroup(0,h[T]),q.draw(3),q.end()}}});return p=new E(r,w,-1,u,e)}function te(t){let e=t.render.seam,o=t.render.ext;if(!e||!o)return;e.kind==="webgpu"?e.graph.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:e.main.samples}):e.graph.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"});let r=i=>t.report?.("render-dof",{active:i}),a=e.kind==="webgpu"?J(e,r):null(e,r);o.dof={frame:(i,f)=>a.frame(i,f,e.main.hdr)},(o.targets??=[])[U]={cap:$,unit:$,dstUnit:$,block:1,upload(){}},r(!1)}export{te as installWorker};
