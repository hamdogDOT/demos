var q="canvas",ee=`
fn pbr_neutral(c_in: vec3<f32>) -> vec3<f32> {
  let start = 0.8 - 0.04;
  let desat = 0.15;
  let x = min(c_in.r, min(c_in.g, c_in.b));
  let off = select(0.04, x - 6.25 * x * x, x < 0.08);
  var c = c_in - vec3(off);
  let peak = max(c.r, max(c.g, c.b));
  if (peak < start) { return c; }
  let d = 1.0 - start;
  let np = 1.0 - d * d / (peak + d - start);
  c = c * (np / peak);
  let g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}
`,re=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,ae=`
vec3 pbr_neutral(vec3 c) {
  const float start = 0.8 - 0.04;
  const float desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  const float d = 1.0 - start;
  float np = 1.0 - d * d / (peak + d - start);
  c *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}
`,te=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,ne=`
fn ign(p: vec2<f32>) -> f32 { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
fn dith(p: vec2<f32>) -> f32 { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`;function ie(e=!1,s="",r=""){return`
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct PostParams { a: vec4<f32>, b: vec4<f32>, c: vec4<f32>${r?", d: vec4<f32>":""} }
@group(0) @binding(2) var<uniform> params: PostParams;
${e?"@group(0) @binding(3) var bloom_tex: texture_2d<f32>;":""}
${s}
${r}
${ee}
${re}
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }

@vertex
fn vs_post(@builtin(vertex_index) i: u32) -> VsOut {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VsOut;
  o.pos = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2(p.x, 1.0 - p.y);
  return o;
}

fn uv_scale(uv: vec2<f32>) -> vec2<f32> { return min(uv * params.b.xy, params.b.zw); }
fn scene(uv: vec2<f32>) -> vec3<f32> {
  let s = uv_scale(uv);
  ${e?"let c = textureSampleLevel(hdr, samp, s, 0.0).rgb * params.c.x + textureSampleLevel(bloom_tex, samp, uv, 0.0).rgb * params.c.y;":"let c = textureSampleLevel(hdr, samp, s, 0.0).rgb;"}
  return c${r?" * ex":""};
}

fn luma(c: vec3<f32>) -> f32 { return sqrt(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0)); }
fn tap(uv: vec2<f32>) -> vec4<f32> { let c = scene(uv); return vec4(srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0))), luma(c)); }
${ne}
@fragment
fn fs_post(i: VsOut) -> @location(0) vec4<f32> {${r?`
  ex = expo_ev();`:""}
  return vec4(${s?"grade(aa(i.uv))":"aa(i.uv)"} + vec3(dith(i.pos.xy)), 1.0);
}

fn aa(uv: vec2<f32>) -> vec3<f32> {
  let m = tap(uv);
  if (params.a.z == 0.0) { return m.rgb; }
  let px = params.a.xy;
  let nw = luma(scene(uv + vec2(-1.0, -1.0) * px));
  let ne = luma(scene(uv + vec2(1.0, -1.0) * px));
  let sw = luma(scene(uv + vec2(-1.0, 1.0) * px));
  let se = luma(scene(uv + vec2(1.0, 1.0) * px));
  let lm = m.w;
  let lmin = min(lm, min(min(nw, ne), min(sw, se)));
  let lmax = max(lm, max(max(nw, ne), max(sw, se)));
  if (lmax - lmin < max(0.0625, lmax * 0.125)) { return m.rgb; }
  var dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  let reduce = max((nw + ne + sw + se) * (0.25 * 0.125), 1.0 / 128.0);
  let rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
  let a = 0.5 * (tap(uv + dir * (1.0 / 3.0 - 0.5)) + tap(uv + dir * (2.0 / 3.0 - 0.5)));
  let b = a * 0.5 + 0.25 * (tap(uv - dir * 0.5) + tap(uv + dir * 0.5));
  return select(b, a, b.w < lmin || b.w > lmax).rgb;
}
`}var le=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function se(e,s=!1,r="",x=""){return`#version 300 es
precision highp float;
uniform sampler2D u_hdr;
${s?`uniform sampler2D u_bloom;
uniform vec2 u_mix;`:""}
uniform vec4 u_px;
uniform vec4 u_uv;
${r}
${x}
in vec2 v_uv;
out vec4 o;
${e?"":ae+te+`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float dith(vec2 p) { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`}
vec3 scene(vec2 uv) {
  vec2 s = min(uv * u_uv.xy, u_uv.zw);
  vec3 c = textureLod(u_hdr, s, 0.0).rgb;
  ${s?"c = c * u_mix.x + textureLod(u_bloom, uv, 0.0).rgb * u_mix.y;":""}
  return c${x&&!e?" * ex":""};
}
float luma(vec3 c) { return ${e?"dot(c, vec3(0.2126, 0.7152, 0.0722))":"sqrt(clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0))"}; }
vec4 tap(vec2 uv) { vec3 c = scene(uv); return vec4(${e?"c":"srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)))"}, luma(c)); }
vec3 aa(vec2 uv) {
  vec4 m = tap(uv);
  if (u_px.z == 0.0) return m.rgb;
  vec2 px = u_px.xy;
  float nw = luma(scene(uv + vec2(-1.0, -1.0) * px));
  float ne = luma(scene(uv + vec2(1.0, -1.0) * px));
  float sw = luma(scene(uv + vec2(-1.0, 1.0) * px));
  float se = luma(scene(uv + vec2(1.0, 1.0) * px));
  float lm = m.w;
  float lmin = min(lm, min(min(nw, ne), min(sw, se)));
  float lmax = max(lm, max(max(nw, ne), max(sw, se)));
  if (lmax - lmin < max(0.0625, lmax * 0.125)) return m.rgb;
  vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  float reduce = max((nw + ne + sw + se) * (0.25 * 0.125), 1.0 / 128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
  vec4 a = 0.5 * (tap(uv + dir * (1.0 / 3.0 - 0.5)) + tap(uv + dir * (2.0 / 3.0 - 0.5)));
  vec4 b = a * 0.5 + 0.25 * (tap(uv - dir * 0.5) + tap(uv + dir * 0.5));
  return (b.w < lmin || b.w > lmax ? a : b).rgb;
}
void main() { ${x?"ex = expo_ev(); ":""}o = vec4(${r?"grade(aa(v_uv))":"aa(v_uv)"}${e?"":" + dith(vec2(gl_FragCoord.x, 1.0 / u_px.y - gl_FragCoord.y))"}, 1.0); }`}function Z(e,s){if(e==="rgba8")return null;for(let r of e==="rgba16f"?["rgba16f"]:["rg11b10f","rgba16f"])if(s(r))return r;return null}function me(e){let s=e.render.seam??e.gpu.seam,r=e.options,x=r?.fxaa!=="0";if(!s)return;let a=s.graph,n=e.render.ext??e.gpu.ext,w=s.kind==="webgl2"?{depthBits:s.gl.getParameter(s.gl.DEPTH_BITS)}:{};if(r?.post==="0"){e.report?.("render-post",{mode:"direct",format:"canvas",...w,post:!1,switching:!1,variantMs:0});return}let h,_,p;if(s.kind==="webgl2"){let t=Z(r?.scene,f=>a.supports(f));_=ce(s,x,t,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),h={mode:t?"hdr":"ldr",format:t??"rgba8",...w},p=t?()=>s.variant(!1).ready:null}else{let t=Z(r?.scene==="rgba8"?void 0:r?.scene,f=>a.supports(f));_=ue(s,x,t,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),h={mode:"hdr",format:t},p=()=>s.variant(s.format).ready}let i=(t,f,g,v)=>e.report?.("render-post",v?{...h,post:t,switching:f,variantMs:g,failed:v}:{...h,post:t,switching:f,variantMs:g});if(n){let t=oe(p,()=>s.swapMain(),_,i);n.post={want:t.want,flags:f=>{t.flags(f),_.frame()}}}i(!0,!1,0,!1)}function oe(e,s,r,x){let a=!1,n=!1,w=e===null,h=!1,_=!1,p=!1,i=0,t=()=>x(!a,n!==a,i,_),f=g=>{if(!(g===n||_)){if(n=g,n!==a&&!w&&!h){h=!0;let v=performance.now(),T;try{T=e()}catch(M){T=Promise.reject(M)}T.then(()=>{w=!0,h=!1,i=Math.round(performance.now()-v),t()},M=>{h=!1,_=!0,console.error("[weft/render-post] the direct pipelines failed; post stays on for this session",M),n=a,t()})}t()}};return{want:f,flags(g){let v=(g&1)!==0;v!==p&&(p=v,f(v)),!(n===a||!w)&&(e!==null&&s(),n?r.toDirect():r.toPost(),a=n,t())}}}var d="post-in",S=25;function ce(e,s,r,x,a,n,w,h,_){let p=e.gl,i=e.graph,t=e.st,f=r?"hdr":"ldr";r?e.setMainHdr(!0):console.info("[weft/render-post] WebGL2 without float render targets: LDR scene (shader-end tonemap), FXAA only, no bloom");let g={format:r??"rgba8",sampled:!0,filter:"linear",dynamic:!0};i.declareTarget(f,g),i.alias("main-out",f),i.alias(d,f);let v=x&&r?x.chain(d,r):null,T=n&&r?n.attach(d):null,M=w?w.attach(f,r??"rgba8"):null,H=l=>{let c={p:null,px:null,uv:null,mix:null,gr:null,ek:null};return c.p=e.compile(le,se(!r,l,a?.glsl,T?n.glsl:""),E=>{let u=b=>p.getUniformLocation(E,b);t.useProgram(E),p.uniform1i(u("u_hdr"),S),T&&p.uniform1i(u("u_exp"),S+5),a&&p.uniform1i(u("u_lut"),a.unit),l&&p.uniform1i(u("u_bloom"),S+2),c.px=u("u_px"),c.uv=u("u_uv"),c.mix=u("u_mix"),c.gr=u("u_grade"),c.ek=u("u_expk")}),c},V=H(!1),X=v!==null?H(!0):V,m=NaN,y=null,R=-1,A=NaN,U=NaN,N=null,B=-1,F=NaN,G=NaN,W=null,O=null,I=v!==null?[d,"bloom0"]:[d];T&&I.push("exposure");let z={name:"post",reads:I,writes:[q],run(l,c){let E=v!==null&&v.active,u=E?X:V,b=u.p;if(t.useProgram(b),t.bindVertexArray(e.emptyVao),t.depth(!1),t.blend(!1),t.cull(!1),c.epoch!==R||b!==N||c.scaleEpoch!==B){let o=N;if(c.epoch!==R||b!==o){let[$,P]=c.size;l.uniform4f(u.px,1/$,1/P,s?1:0,0)}if(c.scaleEpoch!==B||b!==o){let $=c.width(d),P=c.height(d),D=c.rectW(d),C=c.rectH(d);l.uniform4f(u.uv,D/$,C/P,(D-.5)/$,(C-.5)/P)}R=c.epoch,N=b,B=c.scaleEpoch}E&&(v.a!==A||v.b!==U)&&(A=v.a,U=v.b,l.uniform2f(u.mix,A,U)),a&&((a.k!==F||a.n!==G||b!==W)&&(F=a.k,G=a.n,W=b,l.uniform2f(u.gr,F,G)),a.tex!==O&&(O=a.tex,l.activeTexture(l.TEXTURE0+a.unit),l.bindTexture(l.TEXTURE_3D,O))),T&&((T.k!==m||b!==y)&&(m=T.k,y=b,l.uniform1f(u.ek,m)),l.activeTexture(l.TEXTURE0+S+5),l.bindTexture(l.TEXTURE_2D,c.texture("exposure"))),l.activeTexture(l.TEXTURE0+S),l.bindTexture(l.TEXTURE_2D,c.texture(d)),E&&(l.activeTexture(l.TEXTURE0+S+2),l.bindTexture(l.TEXTURE_2D,c.texture("bloom0"))),l.activeTexture(l.TEXTURE0),l.drawArrays(l.TRIANGLES,0,3),t.takeCovered()}};i.addPass(z),r&&e.setClearTransform(Y);let L,k=!1;return{toDirect(){v?.off(),L=i.passes[i.passIndex("post")+1]?.name,i.alias("main-out",q),i.removePass("post"),i.dropTarget(f),e.setClearTransform(null),k=!0},toPost(){i.declareTarget(f,g),i.alias("main-out",f),i.addPass(z,L!==void 0&&i.hasPass(L)?L:void 0),r&&e.setClearTransform(Y),k=!1},frame(){h?.frame(e.frame,k),_?.water?.frame(e.frame,k),M?.frame(e.frame,k),_?.dof?.frame(e.frame,k),a?.frame(e.frame),T?.frame(e.frame,k),v!==null&&v.frame(e.frame,k?0:x.strength(e.frame),"post")}}}function ue(e,s,r,x,a,n,w,h,_){let p=e.device,i=e.graph;e.setMainFormat(r==="rg11b10f"?"rg11b10ufloat":"rgba16float"),i.declareTarget("hdr",{format:r,sampled:!0,dynamic:!0}),i.alias("main-out","hdr"),i.alias(d,"hdr");let t=GPUShaderStage.FRAGMENT,f=a?[{binding:4,visibility:t,texture:{sampleType:"float",viewDimension:"3d"}}]:[],g=n?n.attach(d):null,v=w?w.attach("hdr",r):null;g&&f.push({binding:5,visibility:t,texture:{sampleType:"unfilterable-float"}});let T=p.createBindGroupLayout({label:"post",entries:[{binding:0,visibility:t,texture:{sampleType:"float"}},{binding:1,visibility:t,sampler:{type:"filtering"}},{binding:2,visibility:t,buffer:{type:"uniform"}},...f]}),M=(b,o,$)=>{let P=p.createShaderModule({code:ie($,a?.wgsl,g?n.wgsl:""),label:b});return p.createRenderPipeline({label:b,layout:p.createPipelineLayout({bindGroupLayouts:[o]}),vertex:{module:P,entryPoint:"vs_post"},fragment:{module:P,entryPoint:"fs_post",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}})},H=M("post",T,!1),V=p.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),X=p.createBuffer({size:g?64:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"post-params"}),m=new Float32Array(g?16:12);m[4]=1,m[5]=1,m[6]=1,m[7]=1;let y=x?x.chain(d,r):null,R=y===null?null:p.createBindGroupLayout({label:"post-bloom",entries:[{binding:0,visibility:t,texture:{sampleType:"float"}},{binding:1,visibility:t,sampler:{type:"filtering"}},{binding:2,visibility:t,buffer:{type:"uniform"}},{binding:3,visibility:t,texture:{sampleType:"float"}},...f]}),A=R===null?null:M("post-bloom",R,!0),U=[null,null],N=[null,null],B=NaN,F=NaN,G={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},W={colorAttachments:[G]},O=-1,I=-1,z=-1,L=-1,k=y!==null?[d,"bloom0"]:[d];g&&k.push("exposure");let l=b=>{let o=a?[{binding:4,resource:a.view}]:[];return g&&o.push({binding:5,resource:b.view("exposure")}),o},c={name:"post",reads:k,writes:[q],encode(b,o){let $=y!==null&&y.active,P=!1;if(o.epoch!==I){I=o.epoch;let[j,K]=o.size;m[0]=1/j,m[1]=1/K,m[2]=s?1:0,P=!0}if(o.scaleEpoch!==z){z=o.scaleEpoch;let j=o.width(d),K=o.height(d),J=o.rectW(d),Q=o.rectH(d);m[4]=J/j,m[5]=Q/K,m[6]=(J-.5)/j,m[7]=(Q-.5)/K,P=!0}(O!==o.epoch||a&&L!==a.epoch)&&(O=o.epoch,L=a?.epoch??-1,N[0]=N[1]=U[0]=U[1]=null);let D=o.slot(d);$?U[D]===null&&(U[D]=p.createBindGroup({layout:R,entries:[{binding:0,resource:o.view(d)},{binding:1,resource:V},{binding:2,resource:{buffer:X}},{binding:3,resource:o.view("bloom0")},...l(o)]})):N[D]===null&&(N[D]=p.createBindGroup({layout:T,entries:[{binding:0,resource:o.view(d)},{binding:1,resource:V},{binding:2,resource:{buffer:X}},...l(o)]})),a&&(a.k!==m[10]||a.n!==m[11])&&(m[10]=a.k,m[11]=a.n,P=!0),g&&g.k!==m[12]&&(m[12]=g.k,P=!0),$&&(y.a!==B||y.b!==F)&&(B=m[8]=y.a,F=m[9]=y.b,P=!0),P&&p.queue.writeBuffer(X,0,m),G.view=o.view(q),G.storeOp=o.storeOp(c.index,0);let C=b.beginRenderPass(W);C.setPipeline($?A:H),C.setBindGroup(0,$?U[D]:N[D]),C.draw(3),C.end()}};i.addPass(c),e.setClearTransform(Y);let E,u=!1;return{toDirect(){y?.off(),E=i.passes[i.passIndex("post")+1]?.name,i.alias("main-out",q),i.removePass("post"),i.dropTarget("hdr"),e.setClearTransform(null),u=!0},toPost(){i.declareTarget("hdr",{format:r,sampled:!0,dynamic:!0}),i.alias("main-out","hdr"),i.addPass(c,E!==void 0&&i.hasPass(E)?E:void 0),e.setClearTransform(Y),u=!1},frame(){h?.frame(e.frame,u),_?.water?.frame(e.frame,u),v?.frame(e.frame,u),_?.dof?.frame(e.frame,u),a?.frame(e.frame),g?.frame(e.frame,u),y!==null&&y.frame(e.frame,u?0:x.strength(e.frame),"post")}}}function Y(e){let s=h=>h<=.04045?h/12.92:Math.pow((h+.055)/1.055,2.4),r=s(e.r),x=s(e.g),a=s(e.b),n=Math.min(r,x,a),w=n>=.04?.04:Math.sqrt(n/6.25)-n;e.r=r+w,e.g=x+w,e.b=a+w}var pe=721822535;export{pe as abi,me as installWorker,oe as postToggle,Z as sceneFormat,Y as sceneLinearClear};
