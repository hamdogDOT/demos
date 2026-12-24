var q="canvas",re=`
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
`,ne=`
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
`,ie=`
fn ign(p: vec2<f32>) -> f32 { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
fn dith(p: vec2<f32>) -> f32 { return (ign(p) - ign(p + vec2(17.0, 31.0))) / 255.0; }`;function se(e=!1,s="",a=""){return`
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct PostParams { a: vec4<f32>, b: vec4<f32>, c: vec4<f32>${a?", d: vec4<f32>":""} }
@group(0) @binding(2) var<uniform> params: PostParams;
${e?"@group(0) @binding(3) var bloom_tex: texture_2d<f32>;":""}
${s}
${a}
${re}
${ne}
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
  return srgb_oetf(clamp(pbr_neutral(c${a?" * ex":""}), vec3(0.0), vec3(1.0)));
}

fn luma(c: vec3<f32>) -> f32 { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
${ie}
@fragment
fn fs_post(i: VsOut) -> @location(0) vec4<f32> {${a?`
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
`}var ue=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;function ce(e,s=!1,a="",g=""){return`#version 300 es
precision highp float;
uniform sampler2D u_hdr;
${s?`uniform sampler2D u_bloom;
uniform vec2 u_mix;`:""}
uniform vec4 u_px;
uniform vec4 u_uv;
${a}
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
void main() { ${g?"ex = expo_ev(); ":""}o = vec4(${a?"grade(aa(v_uv))":"aa(v_uv)"}${e?"":" + dith(vec2(gl_FragCoord.x, 1.0 / u_px.y - gl_FragCoord.y))"}, 1.0); }`}function te(e,s){if(e==="rgba8")return null;for(let a of e==="rgba16f"?["rgba16f"]:["rg11b10f","rgba16f"])if(s(a))return a;return null}function ve(e){let s=e.render.seam??e.gpu.seam,a=e.options,g=a?.fxaa!=="0";if(!s)return;let t=s.graph,r=e.render.ext??e.gpu.ext,h=s.kind==="webgl2"?{depthBits:s.gl.getParameter(s.gl.DEPTH_BITS)}:{};if(a?.post==="0"){e.report?.("render-post",{mode:"direct",format:"canvas",...h,post:!1,switching:!1,variantMs:0});return}let b,T,o;if(s.kind==="webgl2"){let n=te(a?.scene,f=>t.supports(f));T=fe(s,g,n,r?.bloom,r?.grade,r?.exposure,r?.taa,r?.ssr,r),b={mode:n?"hdr":"ldr",format:n??"rgba8",...h},o=n?()=>s.variant(!1).ready:null}else{let n=te(a?.scene==="rgba8"?void 0:a?.scene,f=>t.supports(f));T=pe(s,g,n,r?.bloom,r?.grade,r?.exposure,r?.taa,r?.ssr,r),b={mode:"hdr",format:n},o=()=>s.variant(s.format).ready}let i=(n,f,d,p)=>e.report?.("render-post",p?{...b,post:n,switching:f,variantMs:d,failed:p}:{...b,post:n,switching:f,variantMs:d});if(r){let n=me(o,()=>s.swapMain(),T,i);r.post={want:n.want,flags:f=>{n.flags(f),T.frame()}}}i(!0,!1,0,!1)}function me(e,s,a,g){let t=!1,r=!1,h=e===null,b=!1,T=!1,o=!1,i=0,n=()=>g(!t,r!==t,i,T),f=d=>{if(!(d===r||T)){if(r=d,r!==t&&!h&&!b){b=!0;let p=performance.now(),_;try{_=e()}catch(k){_=Promise.reject(k)}_.then(()=>{h=!0,b=!1,i=Math.round(performance.now()-p),n()},k=>{b=!1,T=!0,console.error("[weft/render-post] the direct pipelines failed; post stays on for this session",k),r=t,n()})}n()}};return{want:f,flags(d){let p=(d&1)!==0;p!==o&&(o=p,f(p)),!(r===t||!h)&&(e!==null&&s(),r?a.toDirect():a.toPost(),t=r,n())}}}var v="post-in",F=25;function fe(e,s,a,g,t,r,h,b,T){let o=e.gl,i=e.graph,n=e.st,f=a?"hdr":"ldr";a?e.setMainHdr(!0):console.info("[weft/render-post] WebGL2 without float render targets: LDR scene (shader-end tonemap), FXAA only, no bloom");let d={format:a??"rgba8",sampled:!0,filter:"linear",dynamic:!0};i.declareTarget(f,d),i.alias("main-out",f),i.alias(v,f);let p=g&&a?g.chain(v,a):null,_=r&&a?r.attach(v):null,k=h?h.attach(f,a??"rgba8"):null,j=l=>{let c=e.compile(ue,ce(!a,l,t?.glsl,_?r.glsl:""));return n.useProgram(c),o.uniform1i(o.getUniformLocation(c,"u_hdr"),F),_&&o.uniform1i(o.getUniformLocation(c,"u_exp"),F+5),t&&o.uniform1i(o.getUniformLocation(c,"u_lut"),t.unit),l&&o.uniform1i(o.getUniformLocation(c,"u_bloom"),F+2),[c,o.getUniformLocation(c,"u_px")]},[$,B]=j(!1),[m,y]=p!==null?j(!0):[$,B],V=o.getUniformLocation($,"u_uv"),Q=o.getUniformLocation(m,"u_uv"),R=o.getUniformLocation(m,"u_mix"),D=o.getUniformLocation($,"u_grade"),Y=o.getUniformLocation(m,"u_grade"),J=o.getUniformLocation($,"u_expk"),z=o.getUniformLocation(m,"u_expk"),I=NaN,H=null,C=-1,O=NaN,S=NaN,X=null,A=-1,M=NaN,N=NaN,E=null,L=p!==null?[v,"bloom0"]:[v];_&&L.push("exposure");let u={name:"post",reads:L,writes:[q],run(l,c){let P=p!==null&&p.active,w=P?m:$;if(n.useProgram(w),n.bindVertexArray(e.emptyVao),n.depth(!1),n.blend(!1),n.cull(!1),c.epoch!==C||w!==X||c.scaleEpoch!==A){let W=X;if(c.epoch!==C||w!==W){let[G,K]=c.size;l.uniform4f(P?y:B,1/G,1/K,s?1:0,0)}if(c.scaleEpoch!==A||w!==W){let G=c.width(v),K=c.height(v),ee=c.rectW(v),ae=c.rectH(v);l.uniform4f(P?Q:V,ee/G,ae/K,(ee-.5)/G,(ae-.5)/K)}C=c.epoch,X=w,A=c.scaleEpoch}P&&(p.a!==O||p.b!==S)&&(O=p.a,S=p.b,l.uniform2f(R,O,S)),t&&((t.k!==M||t.n!==N||w!==E)&&(M=t.k,N=t.n,E=w,l.uniform2f(P?Y:D,M,N)),l.activeTexture(l.TEXTURE0+t.unit),l.bindTexture(l.TEXTURE_3D,t.tex)),_&&((_.k!==I||w!==H)&&(I=_.k,H=w,l.uniform1f(P?z:J,I)),l.activeTexture(l.TEXTURE0+F+5),l.bindTexture(l.TEXTURE_2D,c.texture("exposure"))),l.activeTexture(l.TEXTURE0+F),l.bindTexture(l.TEXTURE_2D,c.texture(v)),P&&(l.activeTexture(l.TEXTURE0+F+2),l.bindTexture(l.TEXTURE_2D,c.texture("bloom0"))),l.activeTexture(l.TEXTURE0),l.drawArrays(l.TRIANGLES,0,3)}};i.addPass(u),a&&e.setClearTransform(Z);let U,x=!1;return{toDirect(){p?.off(),U=i.passes[i.passIndex("post")+1]?.name,i.alias("main-out",q),i.removePass("post"),i.dropTarget(f),e.setClearTransform(null),x=!0},toPost(){i.declareTarget(f,d),i.alias("main-out",f),i.addPass(u,U!==void 0&&i.hasPass(U)?U:void 0),a&&e.setClearTransform(Z),x=!1},frame(){b?.frame(e.frame,x),T?.water?.frame(e.frame,x),k?.frame(e.frame,x),t?.frame(e.frame),_?.frame(e.frame,x),p!==null&&p.frame(e.frame,x?0:g.strength(e.frame),"post")}}}function pe(e,s,a,g,t,r,h,b,T){let o=e.device,i=e.graph;e.setMainFormat(a==="rg11b10f"?"rg11b10ufloat":"rgba16float"),i.declareTarget("hdr",{format:a,sampled:!0,dynamic:!0}),i.alias("main-out","hdr"),i.alias(v,"hdr");let n=GPUShaderStage.FRAGMENT,f=t?[{binding:4,visibility:n,texture:{sampleType:"float",viewDimension:"3d"}}]:[],d=r?r.attach(v):null,p=h?h.attach("hdr",a):null;d&&f.push({binding:5,visibility:n,texture:{sampleType:"unfilterable-float"}});let _=o.createBindGroupLayout({label:"post",entries:[{binding:0,visibility:n,texture:{sampleType:"float"}},{binding:1,visibility:n,sampler:{type:"filtering"}},{binding:2,visibility:n,buffer:{type:"uniform"}},...f]}),k=(L,u,U)=>{let x=o.createShaderModule({code:se(U,t?.wgsl,d?r.wgsl:""),label:L});return o.createRenderPipeline({label:L,layout:o.createPipelineLayout({bindGroupLayouts:[u]}),vertex:{module:x,entryPoint:"vs_post"},fragment:{module:x,entryPoint:"fs_post",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}})},j=k("post",_,!1),$=o.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),B=o.createBuffer({size:d?64:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"post-params"}),m=new Float32Array(d?16:12);m[4]=1,m[5]=1,m[6]=1,m[7]=1;let y=g?g.chain(v,a):null,V=y===null?null:o.createBindGroupLayout({label:"post-bloom",entries:[{binding:0,visibility:n,texture:{sampleType:"float"}},{binding:1,visibility:n,sampler:{type:"filtering"}},{binding:2,visibility:n,buffer:{type:"uniform"}},{binding:3,visibility:n,texture:{sampleType:"float"}},...f]}),Q=V===null?null:k("post-bloom",V,!0),R=[null,null],D=[null,null],Y=NaN,J=NaN,z={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},I={colorAttachments:[z]},H=-1,C=-1,O=-1,S=-1,X=y!==null?[v,"bloom0"]:[v];d&&X.push("exposure");let A=L=>{let u=t?[{binding:4,resource:t.view}]:[];return d&&u.push({binding:5,resource:L.view("exposure")}),u},M={name:"post",reads:X,writes:[q],encode(L,u){let U=y!==null&&y.active,x=!1;if(u.epoch!==C){C=u.epoch;let[P,w]=u.size;m[0]=1/P,m[1]=1/w,m[2]=s?1:0,x=!0}if(u.scaleEpoch!==O){O=u.scaleEpoch;let P=u.width(v),w=u.height(v),W=u.rectW(v),G=u.rectH(v);m[4]=W/P,m[5]=G/w,m[6]=(W-.5)/P,m[7]=(G-.5)/w,x=!0}(H!==u.epoch||t&&S!==t.epoch)&&(H=u.epoch,S=t?.epoch??-1,D[0]=D[1]=R[0]=R[1]=null);let l=u.slot(v);U?R[l]===null&&(R[l]=o.createBindGroup({layout:V,entries:[{binding:0,resource:u.view(v)},{binding:1,resource:$},{binding:2,resource:{buffer:B}},{binding:3,resource:u.view("bloom0")},...A(u)]})):D[l]===null&&(D[l]=o.createBindGroup({layout:_,entries:[{binding:0,resource:u.view(v)},{binding:1,resource:$},{binding:2,resource:{buffer:B}},...A(u)]})),t&&(t.k!==m[10]||t.n!==m[11])&&(m[10]=t.k,m[11]=t.n,x=!0),d&&d.k!==m[12]&&(m[12]=d.k,x=!0),U&&(y.a!==Y||y.b!==J)&&(Y=m[8]=y.a,J=m[9]=y.b,x=!0),x&&o.queue.writeBuffer(B,0,m),z.view=u.view(q),z.storeOp=u.storeOp(M.index,0);let c=L.beginRenderPass(I);c.setPipeline(U?Q:j),c.setBindGroup(0,U?R[l]:D[l]),c.draw(3),c.end()}};i.addPass(M),e.setClearTransform(Z);let N,E=!1;return{toDirect(){y?.off(),N=i.passes[i.passIndex("post")+1]?.name,i.alias("main-out",q),i.removePass("post"),i.dropTarget("hdr"),e.setClearTransform(null),E=!0},toPost(){i.declareTarget("hdr",{format:a,sampled:!0,dynamic:!0}),i.alias("main-out","hdr"),i.addPass(M,N!==void 0&&i.hasPass(N)?N:void 0),e.setClearTransform(Z),E=!1},frame(){b?.frame(e.frame,E),T?.water?.frame(e.frame,E),p?.frame(e.frame,E),t?.frame(e.frame),d?.frame(e.frame,E),y!==null&&y.frame(e.frame,E?0:g.strength(e.frame),"post")}}}function Z(e){let s=b=>b<=.04045?b/12.92:Math.pow((b+.055)/1.055,2.4),a=s(e.r),g=s(e.g),t=s(e.b),r=Math.min(a,g,t),h=r>=.04?.04:Math.sqrt(r/6.25)-r;e.r=a+h,e.g=g+h,e.b=t+h}export{ve as installWorker,me as postToggle,te as sceneFormat,Z as sceneLinearClear};
