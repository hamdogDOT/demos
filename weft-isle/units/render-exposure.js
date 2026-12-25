var B=1024;var W=48,H=256,re=1<<20,J=(e,t)=>e+t>>>2,te=B*32,ue=B*4,ae=H*W,X="-2.473931188",q="vec3(0.2125, 0.7154, 0.0721)",P=`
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
}`,z={lum:P+`
@group(0) @binding(2) var samp: sampler;
fn one(uv: vec2<f32>) -> vec2<f32> {
  let c = textureSampleLevel(src, samp, min(uv * p.uv.xy, p.uv.zw), 0.0).rgb;
  let l = dot(max(c, vec3(0.0)), ${q});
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
  let tg = ${X} - avg + p.ev.z;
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
fn fs(i: VsOut) -> @location(0) vec4<f32> { return vec4(textureLoad(src, vec2(0, 0), 0).r, 0.0, 0.0, 1.0); }`},L=e=>`#version 300 es
// exposure ${e}
precision highp float;
uniform vec4 u_uv;
uniform vec4 u_ev;
uniform vec4 u_sp;
uniform highp sampler2D u_src;
in vec2 v_uv;
out vec4 o;`,O={lum:L("lum")+`
vec2 one(vec2 uv) {
  vec3 c = textureLod(u_src, min(uv * u_uv.xy, u_uv.zw), 0.0).rgb;
  float l = dot(max(c, vec3(0.0)), ${q});
  return l >= exp2(u_ev.x) ? vec2(log2(min(l, exp2(u_ev.y))), 1.0) : vec2(0.0);
}
void main() {
  float d = 0.25 / 128.0;
  vec2 s = one(v_uv + vec2(-d, -d)) + one(v_uv + vec2(d, -d)) + one(v_uv + vec2(-d, d)) + one(v_uv + vec2(d, d));
  o = vec4(s * 0.25, 0.0, 1.0);
}`,reduce:L("reduce")+`
void main() {
  ivec2 b = ivec2(gl_FragCoord.xy) * 8;
  vec2 s = vec2(0.0);
  for (int y = 0; y < 8; y++) for (int x = 0; x < 8; x++) s += texelFetch(u_src, b + ivec2(x, y), 0).rg;
  o = vec4(s * (1.0 / 64.0), 0.0, 1.0);
}`,adapt:L("adapt")+`
uniform highp sampler2D u_state;
void main() {
  vec2 s = vec2(0.0);
  for (int y = 0; y < 16; y++) for (int x = 0; x < 16; x++) s += texelFetch(u_src, ivec2(x, y), 0).rg;
  float avg = s.y > 0.0 ? s.x / s.y : u_ev.x;
  float t = ${X} - avg + u_ev.z;
  float e = texelFetch(u_state, ivec2(0), 0).r, delta = t - e, n = t;
  if (u_sp.w == 0.0 && abs(e) <= 64.0) {
    if (delta > 0.0) { float v = u_sp.y * u_sp.z; n = e + min(v, delta * v / u_ev.w); }
    else { float v = u_sp.x * u_sp.z; n = e + max(-v, delta * v / u_ev.w); }
  }
  o = vec4(clamp(n, -64.0, 64.0), 0.0, 0.0, 1.0);
}`,copy:L("copy")+`
void main() { o = vec4(texelFetch(u_src, ivec2(0), 0).r, 0.0, 0.0, 1.0); }`},Y=`
@group(0) @binding(5) var expo: texture_2d<f32>;
var<private> ex: f32 = 1.0;
fn expo_ev() -> f32 { return select(1.0, exp2(textureLoad(expo, vec2(0, 0), 0).r * params.d.x), params.d.x > 0.0); }`,j=`
uniform highp sampler2D u_exp;
uniform float u_expk;
float ex = 1.0;
float expo_ev() { return u_expk > 0.0 ? exp2(texelFetch(u_exp, ivec2(0), 0).r * u_expk) : 1.0; }`,K=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,Z=["exposure-lum","exposure-reduce","exposure-adapt","exposure-copy"],M=29,$=30,k=[["exposure-lum",{format:"rg16f",sampled:!0,size:{w:128,h:128}}],["exposure-reduce",{format:"rg16f",sampled:!0,size:{w:16,h:16}}],["exposure-scratch",{format:"r32f",sampled:!0,size:{w:1,h:1}}]],I={format:"r32f",sampled:!0,size:{w:1,h:1}},V=[["exposure-lum","","exposure-lum"],["exposure-reduce","exposure-lum","exposure-reduce"],["exposure-adapt","exposure-reduce","exposure-scratch"],["exposure-copy","exposure-scratch","exposure"]];function oe(e,t,r,s,l,v){let n=t-e;if(n>0){let d=l*r;return e+Math.min(d,n*d/v)}let p=s*r;return e+Math.max(-p,n*p/v)}var U=class{constructor(e,t){this.g=e,this.nodes=t,this.p[0]=this.p[1]=this.p[2]=this.p[3]=1}k=0;p=new Float32Array(12);#u=!1;#r=NaN;#t=!0;#a=NaN;#e=null;frame(e,t){let r=e.u32,s=e.base+r[J(e.desc,80)]>>>2,l=((t?0:r[s+23])&2)!==0;if(l!==this.#u)if(this.#u=l,l){for(let[a,o]of k)this.g.declareTarget(a,o);for(let a of this.nodes)this.g.addPass(a,"post");this.#t=!0}else{for(let a of Z)this.g.removePass(a);for(let[a]of k)this.g.dropTarget(a);this.#r=NaN}if(this.k=l?1:0,!l)return;(this.#e===null||this.#e.buffer!==r.buffer)&&(this.#e=new Float32Array(r.buffer));let v=this.#e,n=this.p,p=s+32,d=s+36,w=v[s+19],_=w-this.#r;this.#r=w,n[4]=v[p],n[5]=v[p+1],n[6]=v[p+2],n[7]=v[p+3],n[8]=v[d],n[9]=v[d+1],n[10]=_>0?Math.min(_,.25):0;let c=v[d+2];n[11]=this.#t||c!==this.#a?1:0,this.#a=c,this.#t=!1}};function ie(e){let t=e.render.seam??e.gpu.seam,r=e.render.ext??e.gpu.ext;!t||!r||(r.exposure={wgsl:Y,glsl:j,attach:s=>t.kind==="webgpu"?Q(t,s):ee(t,s)})}function Q(e,t){let r=e.device,s=e.graph,l=GPUShaderStage.FRAGMENT;s.declareTarget("exposure",I);let v=r.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"exposure-params"}),n=r.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),p=(x,u)=>({binding:x,visibility:l,texture:{sampleType:u}}),d={binding:0,visibility:l,buffer:{type:"uniform"}},w=[[d,p(1,"float"),{binding:2,visibility:l,sampler:{type:"filtering"}}],[d,p(1,"unfilterable-float")],[d,p(1,"unfilterable-float"),p(2,"unfilterable-float")],[d,p(1,"unfilterable-float")]].map((x,u)=>r.createBindGroupLayout({label:V[u][0],entries:x})),_=[z.lum,z.reduce,z.adapt,z.copy].map((x,u)=>{let b=V[u][0],f=r.createShaderModule({code:x,label:b});return r.createRenderPipeline({label:b,layout:r.createPipelineLayout({bindGroupLayouts:[w[u]]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:u<2?"rg16float":"r32float"}]},primitive:{topology:"triangle-list"}})}),c=[null,null,null,null,null],a=-1,o=-1,i={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},h={colorAttachments:[i]},T=null,g=V.map(([x,u,b],f)=>{let R=f===0?[t]:f===2?[u,"exposure"]:[u],S={name:x,reads:R,writes:[b],encode(C,m){if(f===0){let y=T.p;if(m.scaleEpoch!==o){o=m.scaleEpoch;let A=m.width(t),G=m.height(t),N=m.rectW(t),D=m.rectH(t);y[0]=N/A,y[1]=D/G,y[2]=(N-.5)/A,y[3]=(D-.5)/G}r.queue.writeBuffer(v,0,y),m.epoch!==a&&(a=m.epoch,c.fill(null))}let F=f===0&&m.slot(t)===1?4:f;if(c[F]===null){let y=[{binding:0,resource:{buffer:v}},{binding:1,resource:m.view(R[0])}];f===0&&y.push({binding:2,resource:n}),f===2&&y.push({binding:2,resource:m.view("exposure")}),c[F]=r.createBindGroup({label:x,layout:w[f],entries:y})}i.view=m.view(b),i.storeOp=m.storeOp(S.index,0);let E=C.beginRenderPass(h);E.setPipeline(_[f]),E.setBindGroup(0,c[F]),E.draw(3),E.end()}};return S});return T=new U(s,g)}function ee(e,t){let r=e.gl,s=e.graph,l=e.st;if(!s.supports("r32f")||!s.supports("rg16f"))return console.info("[weft/render-exposure] r32f or rg16f targets cannot be drawn: no auto exposure"),null;s.declareTarget("exposure",I);let v=[O.lum,O.reduce,O.adapt,O.copy].map(_=>{let c={p:null,uv:null,ev:null,sp:null};return c.p=e.compile(K,_,a=>{l.useProgram(a),r.uniform1i(r.getUniformLocation(a,"u_src"),M);let o=r.getUniformLocation(a,"u_state");o!==null&&r.uniform1i(o,$),c.uv=r.getUniformLocation(a,"u_uv"),c.ev=r.getUniformLocation(a,"u_ev"),c.sp=r.getUniformLocation(a,"u_sp")}),c}),n=-1,p=new Float32Array(16).fill(NaN),d=null,w=V.map(([_,c,a],o)=>({name:_,reads:o===0?[t]:o===2?[c,"exposure"]:[c],writes:[a],run(i,h){let T=v[o],g=d.p;if(l.useProgram(T.p),o===0&&h.scaleEpoch!==n){n=h.scaleEpoch;let x=h.width(t),u=h.height(t),b=h.rectW(t),f=h.rectH(t);i.uniform4f(T.uv,b/x,f/u,(b-.5)/x,(f-.5)/u)}if(o===0||o===2){let x=!1;for(let u=0;u<4;u++)p[4*o+u]!==g[4+u]&&(p[4*o+u]=g[4+u],x=!0);x&&i.uniform4f(T.ev,g[4],g[5],g[6],g[7])}o===2&&i.uniform4f(T.sp,g[8],g[9],g[10],g[11]),l.bindVertexArray(e.emptyVao),l.depth(!1),l.blend(!1),l.cull(!1),i.activeTexture(i.TEXTURE0+M),i.bindTexture(i.TEXTURE_2D,h.texture(o===0?t:c)),o===2&&(i.activeTexture(i.TEXTURE0+$),i.bindTexture(i.TEXTURE_2D,h.texture("exposure"))),i.activeTexture(i.TEXTURE0),i.drawArrays(i.TRIANGLES,0,3)}}));return d=new U(s,w)}export{Z as EXPOSURE_PASSES,oe as adaptEv,ie as installWorker};
