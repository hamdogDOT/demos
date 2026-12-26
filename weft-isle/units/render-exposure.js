var H=(e,r)=>e+r>>>2,B="-2.473931188",X="vec3(0.2125, 0.7154, 0.0721)",P=`
struct P { uv: vec4<f32>, ev: vec4<f32>, sp: vec4<f32> }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var src: texture_2d<f32>;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }
@vertex
fn vs(@builtin(vertex_index) i: u32) -> VsOut {
  let q = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VsOut;
  o.pos = vec4(q * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2(q.x, 1.0 - q.y);
  return o;
}`,U={lum:P+`
@group(0) @binding(2) var samp: sampler;
fn one(uv: vec2<f32>) -> vec2<f32> {
  let c = textureSampleLevel(src, samp, min(uv * p.uv.xy, p.uv.zw), 0.0).rgb;
  let l = dot(max(c, vec3(0.0)), ${X});
  if (l >= exp2(p.ev.x)) { return vec2(log2(min(l, exp2(p.ev.y))), 1.0); }
  return vec2(0.0);
}
@fragment
fn fs(i: VsOut) -> @location(0) vec4<f32> {
  let d = 0.25 / 128.0;
  let s = one(i.uv + vec2(-d, -d)) + one(i.uv + vec2(d, -d)) + one(i.uv + vec2(-d, d)) + one(i.uv + vec2(d, d));
  return vec4(s * 0.25, 0.0, 1.0);
}`,reduce:P+`
@fragment
fn fs(i: VsOut) -> @location(0) vec4<f32> {
  let o = vec2<i32>(i.pos.xy) * 8;
  var s = vec2(0.0);
  for (var y = 0; y < 8; y++) { for (var x = 0; x < 8; x++) { s += textureLoad(src, o + vec2(x, y), 0).rg; } }
  return vec4(s * (1.0 / 64.0), 0.0, 1.0);
}`,adapt:P+`
@group(0) @binding(2) var state: texture_2d<f32>;
@fragment
fn fs(i: VsOut) -> @location(0) vec4<f32> {
  var s = vec2(0.0);
  for (var y = 0; y < 16; y++) { for (var x = 0; x < 16; x++) { s += textureLoad(src, vec2(x, y), 0).rg; } }
  let avg = select(p.ev.x, s.x / s.y, s.y > 0.0);
  let tg = ${B} - avg + p.ev.z;
  let e = textureLoad(state, vec2(0, 0), 0).r;
  let delta = tg - e;
  var n = tg;
  if (p.sp.w == 0.0 && abs(e) <= 64.0) { // NaN or a runaway state: start over from the target
    if (delta > 0.0) { let v = p.sp.y * p.sp.z; n = e + min(v, delta * v / p.ev.w); }
    else { let v = p.sp.x * p.sp.z; n = e + max(-v, delta * v / p.ev.w); }
  }
  return vec4(clamp(n, -64.0, 64.0), 0.0, 0.0, 1.0);
}`,copy:P+`
@fragment
fn fs(i: VsOut) -> @location(0) vec4<f32> { return vec4(textureLoad(src, vec2(0, 0), 0).r, 0.0, 0.0, 1.0); }`},z=e=>`#version 300 es
// exposure ${e}
precision highp float;
uniform vec4 u_uv;
uniform vec4 u_ev;
uniform vec4 u_sp;
uniform highp sampler2D u_src;
in vec2 v_uv;
out vec4 o;`,L={lum:z("lum")+`
vec2 one(vec2 uv) {
  vec3 c = textureLod(u_src, min(uv * u_uv.xy, u_uv.zw), 0.0).rgb;
  float l = dot(max(c, vec3(0.0)), ${X});
  return l >= exp2(u_ev.x) ? vec2(log2(min(l, exp2(u_ev.y))), 1.0) : vec2(0.0);
}
void main() {
  float d = 0.25 / 128.0;
  vec2 s = one(v_uv + vec2(-d, -d)) + one(v_uv + vec2(d, -d)) + one(v_uv + vec2(-d, d)) + one(v_uv + vec2(d, d));
  o = vec4(s * 0.25, 0.0, 1.0);
}`,reduce:z("reduce")+`
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 8;
  vec2 s = vec2(0.0);
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) s += texelFetch(u_src, b + ivec2(x, y), 0).rg;
  o = vec4(s * (1.0 / 64.0), 0.0, 1.0);
}`,adapt:z("adapt")+`
uniform highp sampler2D u_state;
void main() {
  vec2 s = vec2(0.0);
  for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) s += texelFetch(u_src, ivec2(x, y), 0).rg;
  float avg = s.y > 0.0 ? s.x / s.y : u_ev.x;
  float t = ${B} - avg + u_ev.z;
  float e = texelFetch(u_state, ivec2(0), 0).r, delta = t - e, n = t;
  if (u_sp.w == 0.0 && abs(e) <= 64.0) {
    if (delta > 0.0) { float v = u_sp.y * u_sp.z; n = e + min(v, delta * v / u_ev.w); }
    else { float v = u_sp.x * u_sp.z; n = e + max(-v, delta * v / u_ev.w); }
  }
  o = vec4(clamp(n, -64.0, 64.0), 0.0, 0.0, 1.0);
}`,copy:z("copy")+`
void main() { o = vec4(texelFetch(u_src, ivec2(0), 0).r, 0.0, 0.0, 1.0); }`},W=`
@group(0) @binding(5) var expo: texture_2d<f32>;
var<private> ex: f32 = 1.0;
fn expo_ev() -> f32 { return select(1.0, exp2(textureLoad(expo, vec2(0, 0), 0).r * params.d.x), params.d.x > 0.0); }`,C=`
uniform highp sampler2D u_exp;
uniform float u_expk;
float ex = 1.0;
float expo_ev() { return u_expk > 0.0 ? exp2(texelFetch(u_exp, ivec2(0), 0).r * u_expk) : 1.0; }`,j=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,J=["exposure-lum","exposure-reduce","exposure-adapt","exposure-copy"],D=29,M=30,k=[["exposure-lum",{format:"rg16f",sampled:!0,size:{w:128,h:128}}],["exposure-reduce",{format:"rg16f",sampled:!0,size:{w:16,h:16}}],["exposure-scratch",{format:"r32f",sampled:!0,size:{w:1,h:1}}]],q={format:"r32f",sampled:!0,size:{w:1,h:1}},O=[["exposure-lum","","exposure-lum"],["exposure-reduce","exposure-lum","exposure-reduce"],["exposure-adapt","exposure-reduce","exposure-scratch"],["exposure-copy","exposure-scratch","exposure"]];function $(e,r,t,l,s,p){let n=r-e;if(n>0){let d=s*t;return e+Math.min(d,n*d/p)}let v=l*t;return e+Math.max(-v,n*v/p)}var I=class{constructor(e,r){this.g=e,this.nodes=r,this.p[0]=this.p[1]=this.p[2]=this.p[3]=1}k=0;p=new Float32Array(12);#o=!1;#t=NaN;#r=!0;#a=NaN;#e=null;frame(e,r){let t=e.u32,l=e.base+t[H(e.desc,48)]>>>2,s=((r?0:t[l+23])&2)!==0;if(s!==this.#o)if(this.#o=s,s){for(let[a,u]of k)this.g.declareTarget(a,u);for(let a of this.nodes)this.g.addPass(a,"post");this.#r=!0}else{for(let a of J)this.g.removePass(a);for(let[a]of k)this.g.dropTarget(a);this.#t=NaN}if(this.k=s?1:0,!s)return;(this.#e===null||this.#e.buffer!==t.buffer)&&(this.#e=new Float32Array(t.buffer));let p=this.#e,n=this.p,v=l+32,d=l+36,w=p[l+16+3],_=w-this.#t;this.#t=w,n[4]=p[v],n[5]=p[v+1],n[6]=p[v+2],n[7]=p[v+3],n[8]=p[d],n[9]=p[d+1],n[10]=_>0?Math.min(_,.25):0;let c=p[d+2];n[11]=this.#r||c!==this.#a?1:0,this.#a=c,this.#r=!1}};function Q(e){let r=e.render.seam??e.gpu.seam,t=e.render.ext??e.gpu.ext;!r||!t||(t.exposure={wgsl:W,glsl:C,attach:l=>r.kind==="webgpu"?Z(r,l):K(r,l)})}function Z(e,r){let t=e.device,l=e.graph,s=GPUShaderStage.FRAGMENT;l.declareTarget("exposure",q);let p=t.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"exposure-params"}),n=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),v=(x,o)=>({binding:x,visibility:s,texture:{sampleType:o}}),d={binding:0,visibility:s,buffer:{type:"uniform"}},w=[[d,v(1,"float"),{binding:2,visibility:s,sampler:{type:"filtering"}}],[d,v(1,"unfilterable-float")],[d,v(1,"unfilterable-float"),v(2,"unfilterable-float")],[d,v(1,"unfilterable-float")]].map((x,o)=>t.createBindGroupLayout({label:O[o][0],entries:x})),_=[U.lum,U.reduce,U.adapt,U.copy].map((x,o)=>{let b=O[o][0],f=t.createShaderModule({code:x,label:b});return t.createRenderPipeline({label:b,layout:t.createPipelineLayout({bindGroupLayouts:[w[o]]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:o<2?"rg16float":"r32float"}]},primitive:{topology:"triangle-list"}})}),c=[null,null,null,null,null],a=-1,u=-1,i={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},h={colorAttachments:[i]},T=null,g=O.map(([x,o,b],f)=>{let N=f===0?[r]:f===2?[o,"exposure"]:[o],R={name:x,reads:N,writes:[b],encode(Y,m){if(f===0){let y=T.p;if(m.scaleEpoch!==u){u=m.scaleEpoch;let S=m.width(r),A=m.height(r),G=m.rectW(r),V=m.rectH(r);y[0]=G/S,y[1]=V/A,y[2]=(G-.5)/S,y[3]=(V-.5)/A}t.queue.writeBuffer(p,0,y),m.epoch!==a&&(a=m.epoch,c.fill(null))}let F=f===0&&m.slot(r)===1?4:f;if(c[F]===null){let y=[{binding:0,resource:{buffer:p}},{binding:1,resource:m.view(N[0])}];f===0&&y.push({binding:2,resource:n}),f===2&&y.push({binding:2,resource:m.view("exposure")}),c[F]=t.createBindGroup({label:x,layout:w[f],entries:y})}i.view=m.view(b),i.storeOp=m.storeOp(R.index,0);let E=Y.beginRenderPass(h);E.setPipeline(_[f]),E.setBindGroup(0,c[F]),E.draw(3),E.end()}};return R});return T=new I(l,g)}function K(e,r){let t=e.gl,l=e.graph,s=e.st;if(!l.supports("r32f")||!l.supports("rg16f"))return console.info("[weft/render-exposure] r32f or rg16f targets cannot be drawn: no auto exposure"),null;l.declareTarget("exposure",q);let p=[L.lum,L.reduce,L.adapt,L.copy].map(_=>{let c={p:null,uv:null,ev:null,sp:null};return c.p=e.compile(j,_,a=>{s.useProgram(a),t.uniform1i(t.getUniformLocation(a,"u_src"),D);let u=t.getUniformLocation(a,"u_state");u!==null&&t.uniform1i(u,M),c.uv=t.getUniformLocation(a,"u_uv"),c.ev=t.getUniformLocation(a,"u_ev"),c.sp=t.getUniformLocation(a,"u_sp")}),c}),n=-1,v=new Float32Array(16).fill(NaN),d=null,w=O.map(([_,c,a],u)=>({name:_,reads:u===0?[r]:u===2?[c,"exposure"]:[c],writes:[a],run(i,h){let T=p[u],g=d.p;if(s.useProgram(T.p),u===0&&h.scaleEpoch!==n){n=h.scaleEpoch;let x=h.width(r),o=h.height(r),b=h.rectW(r),f=h.rectH(r);i.uniform4f(T.uv,b/x,f/o,(b-.5)/x,(f-.5)/o)}if(u===0||u===2){let x=!1;for(let o=0;o<4;o++)v[4*u+o]!==g[4+o]&&(v[4*u+o]=g[4+o],x=!0);x&&i.uniform4f(T.ev,g[4],g[5],g[6],g[7])}u===2&&i.uniform4f(T.sp,g[8],g[9],g[10],g[11]),s.bindVertexArray(e.emptyVao),s.depth(!1),s.blend(!1),s.cull(!1),i.activeTexture(i.TEXTURE0+D),i.bindTexture(i.TEXTURE_2D,h.texture(u===0?r:c)),u===2&&(i.activeTexture(i.TEXTURE0+M),i.bindTexture(i.TEXTURE_2D,h.texture("exposure"))),i.activeTexture(i.TEXTURE0),i.drawArrays(i.TRIANGLES,0,3)}}));return d=new I(l,w)}var ee=721822535;export{J as EXPOSURE_PASSES,ee as abi,$ as adaptEv,Q as installWorker};
