var B=1024;var Q=48,W=256,te=1<<20,H=(e,r)=>e+r>>>2,re=B*32,ae=B*4,oe=W*Q,N="-2.473931188",q="vec3(0.2125, 0.7154, 0.0721)",P=`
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
  let tg = ${N} - avg + p.ev.z;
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
  float t = ${N} - avg + u_ev.z;
  float e = texelFetch(u_state, ivec2(0), 0).r, delta = t - e, n = t;
  if (u_sp.w == 0.0 && abs(e) <= 64.0) {
    if (delta > 0.0) { float v = u_sp.y * u_sp.z; n = e + min(v, delta * v / u_ev.w); }
    else { float v = u_sp.x * u_sp.z; n = e + max(-v, delta * v / u_ev.w); }
  }
  o = vec4(clamp(n, -64.0, 64.0), 0.0, 0.0, 1.0);
}`,copy:L("copy")+`
void main() { o = vec4(texelFetch(u_src, ivec2(0), 0).r, 0.0, 0.0, 1.0); }`},Z=`
@group(0) @binding(5) var expo: texture_2d<f32>;
var<private> ex: f32 = 1.0;
fn expo_ev() -> f32 { return select(1.0, exp2(textureLoad(expo, vec2(0, 0), 0).r * params.d.x), params.d.x > 0.0); }`,Y=`
uniform highp sampler2D u_exp;
uniform float u_expk;
float ex = 1.0;
float expo_ev() { return u_expk > 0.0 ? exp2(texelFetch(u_exp, ivec2(0), 0).r * u_expk) : 1.0; }`,j=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,K=["exposure-lum","exposure-reduce","exposure-adapt","exposure-copy"],X=29,$=30,k=[["exposure-lum",{format:"rg16f",sampled:!0,size:{w:128,h:128}}],["exposure-reduce",{format:"rg16f",sampled:!0,size:{w:16,h:16}}],["exposure-scratch",{format:"r32f",sampled:!0,size:{w:1,h:1}}]],I={format:"r32f",sampled:!0,size:{w:1,h:1}},V=[["exposure-lum","","exposure-lum"],["exposure-reduce","exposure-lum","exposure-reduce"],["exposure-adapt","exposure-reduce","exposure-scratch"],["exposure-copy","exposure-scratch","exposure"]];function ue(e,r,t,s,i,n){let l=r-e;if(l>0){let d=i*t;return e+Math.min(d,l*d/n)}let c=s*t;return e+Math.max(-c,l*c/n)}var U=class{constructor(e,r){this.g=e,this.nodes=r,this.p[0]=this.p[1]=this.p[2]=this.p[3]=1}k=0;p=new Float32Array(12);#a=!1;#t=NaN;#r=!0;#o=NaN;#e=null;frame(e,r){let t=e.u32,s=e.base+t[H(e.desc,80)]>>>2,i=((r?0:t[s+23])&2)!==0;if(i!==this.#a)if(this.#a=i,i){for(let[v,p]of k)this.g.declareTarget(v,p);for(let v of this.nodes)this.g.addPass(v,"post");this.#r=!0}else{for(let v of K)this.g.removePass(v);for(let[v]of k)this.g.dropTarget(v);this.#t=NaN}if(this.k=i?1:0,!i)return;(this.#e===null||this.#e.buffer!==t.buffer)&&(this.#e=new Float32Array(t.buffer));let n=this.#e,l=this.p,c=s+32,d=s+36,w=n[s+19],_=w-this.#t;this.#t=w,l[4]=n[c],l[5]=n[c+1],l[6]=n[c+2],l[7]=n[c+3],l[8]=n[d],l[9]=n[d+1],l[10]=_>0?Math.min(_,.25):0;let o=n[d+2];l[11]=this.#r||o!==this.#o?1:0,this.#o=o,this.#r=!1}};function ie(e){let r=e.render.seam??e.gpu.seam,t=e.render.ext??e.gpu.ext;!r||!t||(t.exposure={wgsl:Z,glsl:Y,attach:s=>r.kind==="webgpu"?J(r,s):ee(r,s)})}function J(e,r){let t=e.device,s=e.graph,i=GPUShaderStage.FRAGMENT;s.declareTarget("exposure",I);let n=t.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"exposure-params"}),l=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),c=(x,a)=>({binding:x,visibility:i,texture:{sampleType:a}}),d={binding:0,visibility:i,buffer:{type:"uniform"}},w=[[d,c(1,"float"),{binding:2,visibility:i,sampler:{type:"filtering"}}],[d,c(1,"unfilterable-float")],[d,c(1,"unfilterable-float"),c(2,"unfilterable-float")],[d,c(1,"unfilterable-float")]].map((x,a)=>t.createBindGroupLayout({label:V[a][0],entries:x})),_=[z.lum,z.reduce,z.adapt,z.copy].map((x,a)=>{let b=V[a][0],f=t.createShaderModule({code:x,label:b});return t.createRenderPipeline({label:b,layout:t.createPipelineLayout({bindGroupLayouts:[w[a]]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:a<2?"rg16float":"r32float"}]},primitive:{topology:"triangle-list"}})}),o=[null,null,null,null,null],v=-1,p=-1,u={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},h={colorAttachments:[u]},T=null,g=V.map(([x,a,b],f)=>{let R=f===0?[r]:f===2?[a,"exposure"]:[a],S={name:x,reads:R,writes:[b],encode(C,m){if(f===0){let y=T.p;if(m.scaleEpoch!==p){p=m.scaleEpoch;let A=m.width(r),G=m.height(r),D=m.rectW(r),M=m.rectH(r);y[0]=D/A,y[1]=M/G,y[2]=(D-.5)/A,y[3]=(M-.5)/G}t.queue.writeBuffer(n,0,y),m.epoch!==v&&(v=m.epoch,o.fill(null))}let F=f===0&&m.slot(r)===1?4:f;if(o[F]===null){let y=[{binding:0,resource:{buffer:n}},{binding:1,resource:m.view(R[0])}];f===0&&y.push({binding:2,resource:l}),f===2&&y.push({binding:2,resource:m.view("exposure")}),o[F]=t.createBindGroup({label:x,layout:w[f],entries:y})}u.view=m.view(b),u.storeOp=m.storeOp(S.index,0);let E=C.beginRenderPass(h);E.setPipeline(_[f]),E.setBindGroup(0,o[F]),E.draw(3),E.end()}};return S});return T=new U(s,g)}function ee(e,r){let t=e.gl,s=e.graph,i=e.st;if(!s.supports("r32f")||!s.supports("rg16f"))return console.info("[weft/render-exposure] r32f or rg16f targets cannot be drawn: no auto exposure"),null;s.declareTarget("exposure",I);let n=[O.lum,O.reduce,O.adapt,O.copy].map(_=>{let o=e.compile(j,_);i.useProgram(o),t.uniform1i(t.getUniformLocation(o,"u_src"),X);let v=t.getUniformLocation(o,"u_state");return v!==null&&t.uniform1i(v,$),{p:o,uv:t.getUniformLocation(o,"u_uv"),ev:t.getUniformLocation(o,"u_ev"),sp:t.getUniformLocation(o,"u_sp")}}),l=-1,c=new Float32Array(16).fill(NaN),d=null,w=V.map(([_,o,v],p)=>({name:_,reads:p===0?[r]:p===2?[o,"exposure"]:[o],writes:[v],run(u,h){let T=n[p],g=d.p;if(i.useProgram(T.p),p===0&&h.scaleEpoch!==l){l=h.scaleEpoch;let x=h.width(r),a=h.height(r),b=h.rectW(r),f=h.rectH(r);u.uniform4f(T.uv,b/x,f/a,(b-.5)/x,(f-.5)/a)}if(p===0||p===2){let x=!1;for(let a=0;a<4;a++)c[4*p+a]!==g[4+a]&&(c[4*p+a]=g[4+a],x=!0);x&&u.uniform4f(T.ev,g[4],g[5],g[6],g[7])}p===2&&u.uniform4f(T.sp,g[8],g[9],g[10],g[11]),i.bindVertexArray(e.emptyVao),i.depth(!1),i.blend(!1),i.cull(!1),u.activeTexture(u.TEXTURE0+X),u.bindTexture(u.TEXTURE_2D,h.texture(p===0?r:o)),p===2&&(u.activeTexture(u.TEXTURE0+$),u.bindTexture(u.TEXTURE_2D,h.texture("exposure"))),u.activeTexture(u.TEXTURE0),u.drawArrays(u.TRIANGLES,0,3)}}));return d=new U(s,w)}export{K as EXPOSURE_PASSES,ue as adaptEv,ie as installWorker};
