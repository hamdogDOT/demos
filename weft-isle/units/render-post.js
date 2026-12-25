var q="canvas",ne=`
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
`,le=`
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
`,oe=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,se=`
fn ign(p: vec2<f32>) -> f32 { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
fn dith(p: vec2<f32>) -> f32 { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`;function ue(e=!1,s="",t=""){return`
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct PostParams { a: vec4<f32>, b: vec4<f32>, c: vec4<f32>${t?", d: vec4<f32>":""} }
@group(0) @binding(2) var<uniform> params: PostParams;
${e?"@group(0) @binding(3) var bloom_tex: texture_2d<f32>;":""}
${s}
${t}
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
fn tap(uv: vec2<f32>) -> vec3<f32> {
  let s = uv_scale(uv);
  ${e?"let c = textureSampleLevel(hdr, samp, s, 0.0).rgb * params.c.x + textureSampleLevel(bloom_tex, samp, uv, 0.0).rgb * params.c.y;":"let c = textureSampleLevel(hdr, samp, s, 0.0).rgb;"}
  return srgb_oetf(clamp(pbr_neutral(c${t?" * ex":""}), vec3(0.0), vec3(1.0)));
}

fn luma(c: vec3<f32>) -> f32 { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
${se}
@fragment
fn fs_post(i: VsOut) -> @location(0) vec4<f32> {${t?`
  ex = expo_ev();`:""}
  return vec4(${s?"grade(aa(i.uv))":"aa(i.uv)"} + vec3(dith(i.pos.xy)), 1.0);
}

fn aa(uv: vec2<f32>) -> vec3<f32> {
  let m = tap(uv);
  if (params.a.z == 0.0) { return m; }
  let px = params.a.xy;
  let nw = luma(tap(uv + vec2(-1.0, -1.0) * px));
  let ne = luma(tap(uv + vec2(1.0, -1.0) * px));
  let sw = luma(tap(uv + vec2(-1.0, 1.0) * px));
  let se = luma(tap(uv + vec2(1.0, 1.0) * px));
  let lm = luma(m);
  let lmin = min(lm, min(min(nw, ne), min(sw, se)));
  let lmax = max(lm, max(max(nw, ne), max(sw, se)));
  if (lmax - lmin < max(0.0625, lmax * 0.125)) { return m; }
  var dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  let reduce = max((nw + ne + sw + se) * (0.25 * 0.125), 1.0 / 128.0);
  let rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
  let a = 0.5 * (tap(uv + dir * (1.0 / 3.0 - 0.5)) + tap(uv + dir * (2.0 / 3.0 - 0.5)));
  let b = a * 0.5 + 0.25 * (tap(uv - dir * 0.5) + tap(uv + dir * 0.5));
  let lb = luma(b);
  return select(b, a, lb < lmin || lb > lmax);
}
`}var ce=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function me(e,s=!1,t="",g=""){return`#version 300 es
precision highp float;
uniform sampler2D u_hdr;
${s?`uniform sampler2D u_bloom;
uniform vec2 u_mix;`:""}
uniform vec4 u_px;
uniform vec4 u_uv;
${t}
${g}
in vec2 v_uv;
out vec4 o;
${e?"":le+oe+`
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float dith(vec2 p) { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`}
vec3 tap(vec2 uv) {
  vec2 s = min(uv * u_uv.xy, u_uv.zw);
  vec3 c = textureLod(u_hdr, s, 0.0).rgb;
  ${s?"c = c * u_mix.x + textureLod(u_bloom, uv, 0.0).rgb * u_mix.y;":""}
  ${e?"return c;":`return srgb_oetf(clamp(pbr_neutral(c${g?" * ex":""}), vec3(0.0), vec3(1.0)));`}
}
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 aa(vec2 uv) {
  vec3 m = tap(uv);
  if (u_px.z == 0.0) return m;
  vec2 px = u_px.xy;
  float nw = luma(tap(uv + vec2(-1.0, -1.0) * px));
  float ne = luma(tap(uv + vec2(1.0, -1.0) * px));
  float sw = luma(tap(uv + vec2(-1.0, 1.0) * px));
  float se = luma(tap(uv + vec2(1.0, 1.0) * px));
  float lm = luma(m);
  float lmin = min(lm, min(min(nw, ne), min(sw, se)));
  float lmax = max(lm, max(max(nw, ne), max(sw, se)));
  if (lmax - lmin < max(0.0625, lmax * 0.125)) return m;
  vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  float reduce = max((nw + ne + sw + se) * (0.25 * 0.125), 1.0 / 128.0);
  float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
  vec3 a = 0.5 * (tap(uv + dir * (1.0 / 3.0 - 0.5)) + tap(uv + dir * (2.0 / 3.0 - 0.5)));
  vec3 b = a * 0.5 + 0.25 * (tap(uv - dir * 0.5) + tap(uv + dir * 0.5));
  float lb = luma(b);
  return lb < lmin || lb > lmax ? a : b;
}
void main() { ${g?"ex = expo_ev(); ":""}o = vec4(${t?"grade(aa(v_uv))":"aa(v_uv)"}${e?"":" + dith(vec2(gl_FragCoord.x, 1.0 / u_px.y - gl_FragCoord.y))"}, 1.0); }`}function ae(e,s){if(e==="rgba8")return null;for(let t of e==="rgba16f"?["rgba16f"]:["rg11b10f","rgba16f"])if(s(t))return t;return null}function de(e){let s=e.render.seam??e.gpu.seam,t=e.options,g=t?.fxaa!=="0";if(!s)return;let r=s.graph,n=e.render.ext??e.gpu.ext,b=s.kind==="webgl2"?{depthBits:s.gl.getParameter(s.gl.DEPTH_BITS)}:{};if(t?.post==="0"){e.report?.("render-post",{mode:"direct",format:"canvas",...b,post:!1,switching:!1,variantMs:0});return}let x,_,i;if(s.kind==="webgl2"){let a=ae(t?.scene,f=>r.supports(f));_=pe(s,g,a,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),x={mode:a?"hdr":"ldr",format:a??"rgba8",...b},i=a?()=>s.variant(!1).ready:null}else{let a=ae(t?.scene==="rgba8"?void 0:t?.scene,f=>r.supports(f));_=ve(s,g,a,n?.bloom,n?.grade,n?.exposure,n?.taa,n?.ssr,n),x={mode:"hdr",format:a},i=()=>s.variant(s.format).ready}let l=(a,f,d,p)=>e.report?.("render-post",p?{...x,post:a,switching:f,variantMs:d,failed:p}:{...x,post:a,switching:f,variantMs:d});if(n){let a=fe(i,()=>s.swapMain(),_,l);n.post={want:a.want,flags:f=>{a.flags(f),_.frame()}}}l(!0,!1,0,!1)}function fe(e,s,t,g){let r=!1,n=!1,b=e===null,x=!1,_=!1,i=!1,l=0,a=()=>g(!r,n!==r,l,_),f=d=>{if(!(d===n||_)){if(n=d,n!==r&&!b&&!x){x=!0;let p=performance.now(),w;try{w=e()}catch($){w=Promise.reject($)}w.then(()=>{b=!0,x=!1,l=Math.round(performance.now()-p),a()},$=>{x=!1,_=!0,console.error("[weft/render-post] the direct pipelines failed; post stays on for this session",$),n=r,a()})}a()}};return{want:f,flags(d){let p=(d&1)!==0;p!==i&&(i=p,f(p)),!(n===r||!b)&&(e!==null&&s(),n?t.toDirect():t.toPost(),r=n,a())}}}var v="post-in",V=25;function pe(e,s,t,g,r,n,b,x,_){let i=e.gl,l=e.graph,a=e.st,f=t?"hdr":"ldr";t?e.setMainHdr(!0):console.info("[weft/render-post] WebGL2 without float render targets: LDR scene (shader-end tonemap), FXAA only, no bloom");let d={format:t??"rgba8",sampled:!0,filter:"linear",dynamic:!0};l.declareTarget(f,d),l.alias("main-out",f),l.alias(v,f);let p=g&&t?g.chain(v,t):null,w=n&&t?n.attach(v):null,$=b?b.attach(f,t??"rgba8"):null,j=o=>{let c=e.compile(ce,me(!t,o,r?.glsl,w?n.glsl:""));return a.useProgram(c),i.uniform1i(i.getUniformLocation(c,"u_hdr"),V),w&&i.uniform1i(i.getUniformLocation(c,"u_exp"),V+5),r&&i.uniform1i(i.getUniformLocation(c,"u_lut"),r.unit),o&&i.uniform1i(i.getUniformLocation(c,"u_bloom"),V+2),[c,i.getUniformLocation(c,"u_px")]},[N,B]=j(!1),[m,T]=p!==null?j(!0):[N,B],A=i.getUniformLocation(N,"u_uv"),ee=i.getUniformLocation(m,"u_uv"),M=i.getUniformLocation(m,"u_mix"),R=i.getUniformLocation(N,"u_grade"),Y=i.getUniformLocation(m,"u_grade"),J=i.getUniformLocation(N,"u_expk"),z=i.getUniformLocation(m,"u_expk"),I=NaN,H=null,C=-1,S=NaN,O=NaN,X=null,F=-1,G=NaN,D=NaN,U=null,L=null,u=p!==null?[v,"bloom0"]:[v];w&&u.push("exposure");let k={name:"post",reads:u,writes:[q],run(o,c){let P=p!==null&&p.active,E=P?m:N;if(a.useProgram(E),a.bindVertexArray(e.emptyVao),a.depth(!1),a.blend(!1),a.cull(!1),c.epoch!==C||E!==X||c.scaleEpoch!==F){let W=X;if(c.epoch!==C||E!==W){let[K,Q]=c.size;o.uniform4f(P?T:B,1/K,1/Q,s?1:0,0)}if(c.scaleEpoch!==F||E!==W){let K=c.width(v),Q=c.height(v),te=c.rectW(v),re=c.rectH(v);o.uniform4f(P?ee:A,te/K,re/Q,(te-.5)/K,(re-.5)/Q)}C=c.epoch,X=E,F=c.scaleEpoch}P&&(p.a!==S||p.b!==O)&&(S=p.a,O=p.b,o.uniform2f(M,S,O)),r&&((r.k!==G||r.n!==D||E!==U)&&(G=r.k,D=r.n,U=E,o.uniform2f(P?Y:R,G,D)),r.tex!==L&&(L=r.tex,o.activeTexture(o.TEXTURE0+r.unit),o.bindTexture(o.TEXTURE_3D,L))),w&&((w.k!==I||E!==H)&&(I=w.k,H=E,o.uniform1f(P?z:J,I)),o.activeTexture(o.TEXTURE0+V+5),o.bindTexture(o.TEXTURE_2D,c.texture("exposure"))),o.activeTexture(o.TEXTURE0+V),o.bindTexture(o.TEXTURE_2D,c.texture(v)),P&&(o.activeTexture(o.TEXTURE0+V+2),o.bindTexture(o.TEXTURE_2D,c.texture("bloom0"))),o.activeTexture(o.TEXTURE0),o.drawArrays(o.TRIANGLES,0,3),a.takeCovered()}};l.addPass(k),t&&e.setClearTransform(Z);let y,h=!1;return{toDirect(){p?.off(),y=l.passes[l.passIndex("post")+1]?.name,l.alias("main-out",q),l.removePass("post"),l.dropTarget(f),e.setClearTransform(null),h=!0},toPost(){l.declareTarget(f,d),l.alias("main-out",f),l.addPass(k,y!==void 0&&l.hasPass(y)?y:void 0),t&&e.setClearTransform(Z),h=!1},frame(){x?.frame(e.frame,h),_?.water?.frame(e.frame,h),$?.frame(e.frame,h),_?.dof?.frame(e.frame,h),r?.frame(e.frame),w?.frame(e.frame,h),p!==null&&p.frame(e.frame,h?0:g.strength(e.frame),"post")}}}function ve(e,s,t,g,r,n,b,x,_){let i=e.device,l=e.graph;e.setMainFormat(t==="rg11b10f"?"rg11b10ufloat":"rgba16float"),l.declareTarget("hdr",{format:t,sampled:!0,dynamic:!0}),l.alias("main-out","hdr"),l.alias(v,"hdr");let a=GPUShaderStage.FRAGMENT,f=r?[{binding:4,visibility:a,texture:{sampleType:"float",viewDimension:"3d"}}]:[],d=n?n.attach(v):null,p=b?b.attach("hdr",t):null;d&&f.push({binding:5,visibility:a,texture:{sampleType:"unfilterable-float"}});let w=i.createBindGroupLayout({label:"post",entries:[{binding:0,visibility:a,texture:{sampleType:"float"}},{binding:1,visibility:a,sampler:{type:"filtering"}},{binding:2,visibility:a,buffer:{type:"uniform"}},...f]}),$=(L,u,k)=>{let y=i.createShaderModule({code:ue(k,r?.wgsl,d?n.wgsl:""),label:L});return i.createRenderPipeline({label:L,layout:i.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:y,entryPoint:"vs_post"},fragment:{module:y,entryPoint:"fs_post",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}})},j=$("post",w,!1),N=i.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),B=i.createBuffer({size:d?64:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"post-params"}),m=new Float32Array(d?16:12);m[4]=1,m[5]=1,m[6]=1,m[7]=1;let T=g?g.chain(v,t):null,A=T===null?null:i.createBindGroupLayout({label:"post-bloom",entries:[{binding:0,visibility:a,texture:{sampleType:"float"}},{binding:1,visibility:a,sampler:{type:"filtering"}},{binding:2,visibility:a,buffer:{type:"uniform"}},{binding:3,visibility:a,texture:{sampleType:"float"}},...f]}),ee=A===null?null:$("post-bloom",A,!0),M=[null,null],R=[null,null],Y=NaN,J=NaN,z={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},I={colorAttachments:[z]},H=-1,C=-1,S=-1,O=-1,X=T!==null?[v,"bloom0"]:[v];d&&X.push("exposure");let F=L=>{let u=r?[{binding:4,resource:r.view}]:[];return d&&u.push({binding:5,resource:L.view("exposure")}),u},G={name:"post",reads:X,writes:[q],encode(L,u){let k=T!==null&&T.active,y=!1;if(u.epoch!==C){C=u.epoch;let[c,P]=u.size;m[0]=1/c,m[1]=1/P,m[2]=s?1:0,y=!0}if(u.scaleEpoch!==S){S=u.scaleEpoch;let c=u.width(v),P=u.height(v),E=u.rectW(v),W=u.rectH(v);m[4]=E/c,m[5]=W/P,m[6]=(E-.5)/c,m[7]=(W-.5)/P,y=!0}(H!==u.epoch||r&&O!==r.epoch)&&(H=u.epoch,O=r?.epoch??-1,R[0]=R[1]=M[0]=M[1]=null);let h=u.slot(v);k?M[h]===null&&(M[h]=i.createBindGroup({layout:A,entries:[{binding:0,resource:u.view(v)},{binding:1,resource:N},{binding:2,resource:{buffer:B}},{binding:3,resource:u.view("bloom0")},...F(u)]})):R[h]===null&&(R[h]=i.createBindGroup({layout:w,entries:[{binding:0,resource:u.view(v)},{binding:1,resource:N},{binding:2,resource:{buffer:B}},...F(u)]})),r&&(r.k!==m[10]||r.n!==m[11])&&(m[10]=r.k,m[11]=r.n,y=!0),d&&d.k!==m[12]&&(m[12]=d.k,y=!0),k&&(T.a!==Y||T.b!==J)&&(Y=m[8]=T.a,J=m[9]=T.b,y=!0),y&&i.queue.writeBuffer(B,0,m),z.view=u.view(q),z.storeOp=u.storeOp(G.index,0);let o=L.beginRenderPass(I);o.setPipeline(k?ee:j),o.setBindGroup(0,k?M[h]:R[h]),o.draw(3),o.end()}};l.addPass(G),e.setClearTransform(Z);let D,U=!1;return{toDirect(){T?.off(),D=l.passes[l.passIndex("post")+1]?.name,l.alias("main-out",q),l.removePass("post"),l.dropTarget("hdr"),e.setClearTransform(null),U=!0},toPost(){l.declareTarget("hdr",{format:t,sampled:!0,dynamic:!0}),l.alias("main-out","hdr"),l.addPass(G,D!==void 0&&l.hasPass(D)?D:void 0),e.setClearTransform(Z),U=!1},frame(){x?.frame(e.frame,U),_?.water?.frame(e.frame,U),p?.frame(e.frame,U),_?.dof?.frame(e.frame,U),r?.frame(e.frame),d?.frame(e.frame,U),T!==null&&T.frame(e.frame,U?0:g.strength(e.frame),"post")}}}function Z(e){let s=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4),t=s(e.r),g=s(e.g),r=s(e.b),n=Math.min(t,g,r),b=n>=.04?.04:Math.sqrt(n/6.25)-n;e.r=t+b,e.g=g+b,e.b=r+b}export{de as installWorker,fe as postToggle,ae as sceneFormat,Z as sceneLinearClear};
