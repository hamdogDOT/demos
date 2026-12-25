var W="canvas",ne=`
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
`,ie=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,oe=`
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
`,le=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,se=`
fn ign(p: vec2<f32>) -> f32 { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
fn dith(p: vec2<f32>) -> f32 { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`;function ce(e=!1,s="",r=""){return`
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct PostParams { a: vec4<f32>, b: vec4<f32>, c: vec4<f32>${r?", d: vec4<f32>":""} }
@group(0) @binding(2) var<uniform> params: PostParams;
${e?"@group(0) @binding(3) var bloom_tex: texture_2d<f32>;":""}
${s}
${r}
${ne}
${ie}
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
${se}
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
`}var ue=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function me(e,s=!1,r="",g=""){return`#version 300 es
precision highp float;
uniform sampler2D u_hdr;
${s?`uniform sampler2D u_bloom;
uniform vec2 u_mix;`:""}
uniform vec4 u_px;
uniform vec4 u_uv;
${r}
${g}
in vec2 v_uv;
out vec4 o;
${e?"":oe+le+`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float dith(vec2 p) { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`}
vec3 scene(vec2 uv) {
  vec2 s = min(uv * u_uv.xy, u_uv.zw);
  vec3 c = textureLod(u_hdr, s, 0.0).rgb;
  ${s?"c = c * u_mix.x + textureLod(u_bloom, uv, 0.0).rgb * u_mix.y;":""}
  return c${g&&!e?" * ex":""};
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
void main() { ${g?"ex = expo_ev(); ":""}o = vec4(${r?"grade(aa(v_uv))":"aa(v_uv)"}${e?"":" + dith(vec2(gl_FragCoord.x, 1.0 / u_px.y - gl_FragCoord.y))"}, 1.0); }`}function ae(e,s){if(e==="rgba8")return null;for(let r of e==="rgba16f"?["rgba16f"]:["rg11b10f","rgba16f"])if(s(r))return r;return null}function de(e){let s=e.render.seam??e.gpu.seam,r=e.options,g=r?.fxaa!=="0";if(!s)return;let t=s.graph,n=e.render.ext??e.gpu.ext,b=s.kind==="webgl2"?{depthBits:s.gl.getParameter(s.gl.DEPTH_BITS)}:{};if(r?.post==="0"){e.report?.("render-post",{mode:"direct",format:"canvas",...b,post:!1,switching:!1,variantMs:0});return}let x,_,i;if(s.kind==="webgl2"){let a=ae(r?.scene,f=>t.supports(f));_=pe(s,g,a,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),x={mode:a?"hdr":"ldr",format:a??"rgba8",...b},i=a?()=>s.variant(!1).ready:null}else{let a=ae(r?.scene==="rgba8"?void 0:r?.scene,f=>t.supports(f));_=ve(s,g,a,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),x={mode:"hdr",format:a},i=()=>s.variant(s.format).ready}let o=(a,f,d,p)=>e.report?.("render-post",p?{...x,post:a,switching:f,variantMs:d,failed:p}:{...x,post:a,switching:f,variantMs:d});if(n){let a=fe(i,()=>s.swapMain(),_,o);n.post={want:a.want,flags:f=>{a.flags(f),_.frame()}}}o(!0,!1,0,!1)}function fe(e,s,r,g){let t=!1,n=!1,b=e===null,x=!1,_=!1,i=!1,o=0,a=()=>g(!t,n!==t,o,_),f=d=>{if(!(d===n||_)){if(n=d,n!==t&&!b&&!x){x=!0;let p=performance.now(),w;try{w=e()}catch($){w=Promise.reject($)}w.then(()=>{b=!0,x=!1,o=Math.round(performance.now()-p),a()},$=>{x=!1,_=!0,console.error("[weft/render-post] the direct pipelines failed; post stays on for this session",$),n=t,a()})}a()}};return{want:f,flags(d){let p=(d&1)!==0;p!==i&&(i=p,f(p)),!(n===t||!b)&&(e!==null&&s(),n?r.toDirect():r.toPost(),t=n,a())}}}var v="post-in",V=25;function pe(e,s,r,g,t,n,b,x,_){let i=e.gl,o=e.graph,a=e.st,f=r?"hdr":"ldr";r?e.setMainHdr(!0):console.info("[weft/render-post] WebGL2 without float render targets: LDR scene (shader-end tonemap), FXAA only, no bloom");let d={format:r??"rgba8",sampled:!0,filter:"linear",dynamic:!0};o.declareTarget(f,d),o.alias("main-out",f),o.alias(v,f);let p=g&&r?g.chain(v,r):null,w=n&&r?n.attach(v):null,$=b?b.attach(f,r??"rgba8"):null,j=l=>{let u=e.compile(ue,me(!r,l,t?.glsl,w?n.glsl:""));return a.useProgram(u),i.uniform1i(i.getUniformLocation(u,"u_hdr"),V),w&&i.uniform1i(i.getUniformLocation(u,"u_exp"),V+5),t&&i.uniform1i(i.getUniformLocation(u,"u_lut"),t.unit),l&&i.uniform1i(i.getUniformLocation(u,"u_bloom"),V+2),[u,i.getUniformLocation(u,"u_px")]},[N,B]=j(!1),[m,T]=p!==null?j(!0):[N,B],A=i.getUniformLocation(N,"u_uv"),ee=i.getUniformLocation(m,"u_uv"),M=i.getUniformLocation(m,"u_mix"),R=i.getUniformLocation(N,"u_grade"),Y=i.getUniformLocation(m,"u_grade"),J=i.getUniformLocation(N,"u_expk"),z=i.getUniformLocation(m,"u_expk"),I=NaN,q=null,C=-1,S=NaN,O=NaN,X=null,F=-1,G=NaN,D=NaN,U=null,L=null,c=p!==null?[v,"bloom0"]:[v];w&&c.push("exposure");let k={name:"post",reads:c,writes:[W],run(l,u){let P=p!==null&&p.active,E=P?m:N;if(a.useProgram(E),a.bindVertexArray(e.emptyVao),a.depth(!1),a.blend(!1),a.cull(!1),u.epoch!==C||E!==X||u.scaleEpoch!==F){let H=X;if(u.epoch!==C||E!==H){let[K,Q]=u.size;l.uniform4f(P?T:B,1/K,1/Q,s?1:0,0)}if(u.scaleEpoch!==F||E!==H){let K=u.width(v),Q=u.height(v),re=u.rectW(v),te=u.rectH(v);l.uniform4f(P?ee:A,re/K,te/Q,(re-.5)/K,(te-.5)/Q)}C=u.epoch,X=E,F=u.scaleEpoch}P&&(p.a!==S||p.b!==O)&&(S=p.a,O=p.b,l.uniform2f(M,S,O)),t&&((t.k!==G||t.n!==D||E!==U)&&(G=t.k,D=t.n,U=E,l.uniform2f(P?Y:R,G,D)),t.tex!==L&&(L=t.tex,l.activeTexture(l.TEXTURE0+t.unit),l.bindTexture(l.TEXTURE_3D,L))),w&&((w.k!==I||E!==q)&&(I=w.k,q=E,l.uniform1f(P?z:J,I)),l.activeTexture(l.TEXTURE0+V+5),l.bindTexture(l.TEXTURE_2D,u.texture("exposure"))),l.activeTexture(l.TEXTURE0+V),l.bindTexture(l.TEXTURE_2D,u.texture(v)),P&&(l.activeTexture(l.TEXTURE0+V+2),l.bindTexture(l.TEXTURE_2D,u.texture("bloom0"))),l.activeTexture(l.TEXTURE0),l.drawArrays(l.TRIANGLES,0,3),a.takeCovered()}};o.addPass(k),r&&e.setClearTransform(Z);let y,h=!1;return{toDirect(){p?.off(),y=o.passes[o.passIndex("post")+1]?.name,o.alias("main-out",W),o.removePass("post"),o.dropTarget(f),e.setClearTransform(null),h=!0},toPost(){o.declareTarget(f,d),o.alias("main-out",f),o.addPass(k,y!==void 0&&o.hasPass(y)?y:void 0),r&&e.setClearTransform(Z),h=!1},frame(){x?.frame(e.frame,h),_?.water?.frame(e.frame,h),$?.frame(e.frame,h),_?.dof?.frame(e.frame,h),t?.frame(e.frame),w?.frame(e.frame,h),p!==null&&p.frame(e.frame,h?0:g.strength(e.frame),"post")}}}function ve(e,s,r,g,t,n,b,x,_){let i=e.device,o=e.graph;e.setMainFormat(r==="rg11b10f"?"rg11b10ufloat":"rgba16float"),o.declareTarget("hdr",{format:r,sampled:!0,dynamic:!0}),o.alias("main-out","hdr"),o.alias(v,"hdr");let a=GPUShaderStage.FRAGMENT,f=t?[{binding:4,visibility:a,texture:{sampleType:"float",viewDimension:"3d"}}]:[],d=n?n.attach(v):null,p=b?b.attach("hdr",r):null;d&&f.push({binding:5,visibility:a,texture:{sampleType:"unfilterable-float"}});let w=i.createBindGroupLayout({label:"post",entries:[{binding:0,visibility:a,texture:{sampleType:"float"}},{binding:1,visibility:a,sampler:{type:"filtering"}},{binding:2,visibility:a,buffer:{type:"uniform"}},...f]}),$=(L,c,k)=>{let y=i.createShaderModule({code:ce(k,t?.wgsl,d?n.wgsl:""),label:L});return i.createRenderPipeline({label:L,layout:i.createPipelineLayout({bindGroupLayouts:[c]}),vertex:{module:y,entryPoint:"vs_post"},fragment:{module:y,entryPoint:"fs_post",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}})},j=$("post",w,!1),N=i.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),B=i.createBuffer({size:d?64:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"post-params"}),m=new Float32Array(d?16:12);m[4]=1,m[5]=1,m[6]=1,m[7]=1;let T=g?g.chain(v,r):null,A=T===null?null:i.createBindGroupLayout({label:"post-bloom",entries:[{binding:0,visibility:a,texture:{sampleType:"float"}},{binding:1,visibility:a,sampler:{type:"filtering"}},{binding:2,visibility:a,buffer:{type:"uniform"}},{binding:3,visibility:a,texture:{sampleType:"float"}},...f]}),ee=A===null?null:$("post-bloom",A,!0),M=[null,null],R=[null,null],Y=NaN,J=NaN,z={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},I={colorAttachments:[z]},q=-1,C=-1,S=-1,O=-1,X=T!==null?[v,"bloom0"]:[v];d&&X.push("exposure");let F=L=>{let c=t?[{binding:4,resource:t.view}]:[];return d&&c.push({binding:5,resource:L.view("exposure")}),c},G={name:"post",reads:X,writes:[W],encode(L,c){let k=T!==null&&T.active,y=!1;if(c.epoch!==C){C=c.epoch;let[u,P]=c.size;m[0]=1/u,m[1]=1/P,m[2]=s?1:0,y=!0}if(c.scaleEpoch!==S){S=c.scaleEpoch;let u=c.width(v),P=c.height(v),E=c.rectW(v),H=c.rectH(v);m[4]=E/u,m[5]=H/P,m[6]=(E-.5)/u,m[7]=(H-.5)/P,y=!0}(q!==c.epoch||t&&O!==t.epoch)&&(q=c.epoch,O=t?.epoch??-1,R[0]=R[1]=M[0]=M[1]=null);let h=c.slot(v);k?M[h]===null&&(M[h]=i.createBindGroup({layout:A,entries:[{binding:0,resource:c.view(v)},{binding:1,resource:N},{binding:2,resource:{buffer:B}},{binding:3,resource:c.view("bloom0")},...F(c)]})):R[h]===null&&(R[h]=i.createBindGroup({layout:w,entries:[{binding:0,resource:c.view(v)},{binding:1,resource:N},{binding:2,resource:{buffer:B}},...F(c)]})),t&&(t.k!==m[10]||t.n!==m[11])&&(m[10]=t.k,m[11]=t.n,y=!0),d&&d.k!==m[12]&&(m[12]=d.k,y=!0),k&&(T.a!==Y||T.b!==J)&&(Y=m[8]=T.a,J=m[9]=T.b,y=!0),y&&i.queue.writeBuffer(B,0,m),z.view=c.view(W),z.storeOp=c.storeOp(G.index,0);let l=L.beginRenderPass(I);l.setPipeline(k?ee:j),l.setBindGroup(0,k?M[h]:R[h]),l.draw(3),l.end()}};o.addPass(G),e.setClearTransform(Z);let D,U=!1;return{toDirect(){T?.off(),D=o.passes[o.passIndex("post")+1]?.name,o.alias("main-out",W),o.removePass("post"),o.dropTarget("hdr"),e.setClearTransform(null),U=!0},toPost(){o.declareTarget("hdr",{format:r,sampled:!0,dynamic:!0}),o.alias("main-out","hdr"),o.addPass(G,D!==void 0&&o.hasPass(D)?D:void 0),e.setClearTransform(Z),U=!1},frame(){x?.frame(e.frame,U),_?.water?.frame(e.frame,U),p?.frame(e.frame,U),_?.dof?.frame(e.frame,U),t?.frame(e.frame),d?.frame(e.frame,U),T!==null&&T.frame(e.frame,U?0:g.strength(e.frame),"post")}}}function Z(e){let s=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4),r=s(e.r),g=s(e.g),t=s(e.b),n=Math.min(r,g,t),b=n>=.04?.04:Math.sqrt(n/6.25)-n;e.r=r+b,e.g=g+b,e.b=t+b}export{de as installWorker,fe as postToggle,ae as sceneFormat,Z as sceneLinearClear};
