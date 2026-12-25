var He=e=>{let r=e.lutSize*e.lutSize*4;for(let s=0;s<e.mipCount;s++)r+=6*Math.max(1,e.cubeSize>>s)**2*8;return r},We=`
struct LightingBlock {
  vec4 sun_dir_intensity; // offset 0
  vec4 sun_color_count; // offset 16
  vec4 light_pos_range[4]; // offset 32
  vec4 light_color_intensity[4]; // offset 96
  vec4 light_dir_inner[4]; // offset 160
  vec4 light_outer_type[4]; // offset 224
  vec4 sh[9]; // offset 288
  vec4 exposure_flags; // offset 432
  vec4 ibl; // offset 448
  vec4 ibl_reserved; // offset 464
  vec4 bloom; // offset 480
  vec4 grade; // offset 496
}; // size 512

`,qe=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,Ye=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`;function Ke(e,r,s=!1){let{gl:l,st:n}=e,c=l.createFramebuffer(),T=[];n.bindFramebuffer(c);let w=(y,L)=>{let z=l.createRenderbuffer();T.push(z),l.bindRenderbuffer(l.RENDERBUFFER,z),s&&e.main.samples>1?l.renderbufferStorageMultisample(l.RENDERBUFFER,e.main.samples,L,4,4):l.renderbufferStorage(l.RENDERBUFFER,L,4,4),l.framebufferRenderbuffer(l.FRAMEBUFFER,y,l.RENDERBUFFER,z)};return r.forEach((y,L)=>w(l.COLOR_ATTACHMENT0+L,y)),l.drawBuffers(r.map((y,L)=>l.COLOR_ATTACHMENT0+L)),s&&w(l.DEPTH_ATTACHMENT,l.DEPTH_COMPONENT32F),l.bindRenderbuffer(l.RENDERBUFFER,null),n.bindFramebuffer(null),{fb:c,free(){l.deleteFramebuffer(c);for(let y of T)l.deleteRenderbuffer(y)}}}var Ze=(e,r)=>{let s=e.graph.desc(r)?.format;return s==="rg11b10f"?e.gl.R11F_G11F_B10F:s==="rgba16f"?e.gl.RGBA16F:s==="rgba32f"?e.gl.RGBA32F:e.gl.RGBA8},Je=(e,r)=>["main-color",...(e.graph.passes.find(s=>s.name===r)?.writes??[]).filter(s=>s.startsWith("out:"))].map(s=>Ze(e,s)),je=16,Qe=58,et=19,tt=42,rt=44;function at(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var st=[[255,255,255,255],[128,128,255,255]],Ne=e=>!e.skinned&&!e.meshless;function lt(e,r,s){let l=[{ids:r.map((n,c)=>e+c),vs:[...r],k:0}];for(let n=1;n<=(s?.count??0);n++)l.push({ids:r.flatMap((c,T)=>c.meshless||c.terrain?[]:[e+T|n<<6]),vs:r.filter(c=>!c.meshless&&!c.terrain),k:n});return l}var Fe=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,ke=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,it=5,ot=300;function Oe(e,r,s,l,n){if(clearTimeout(e.timer),!(!e.again||e.gone))if(r.on){let c=e.cube;e.cube=null,n(),c!==null&&l(c)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(c=>{!e.gone&&!r.on&&(e.cube=s(c),n()),e.waited=0}).catch(c=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",c),e.waited=Math.min(e.waited?e.waited*2:it,ot),!e.gone&&!r.on&&(e.timer=setTimeout(()=>Oe(e,r,s,l,n),e.waited*1e3))}).finally(()=>{e.busy=!1}))}var ge=1,me=2,he=4,Ue=e=>(e>>>8&15)<<6,Se=e=>{let r=(e&me?e&he?14:12:4+(e&ge?2:0)+(e&he?4:0))|Ue(e);return[r,r+1]},nt=(e,r)=>{let s=(e&he)!==0,l=e&me?s?50:48:e&ge?s?52:20:s?46:18;return(r?[l,...e&me?[s?46:18]:[],e&ge&&!(e&me)?38:36]:[l]).map(n=>n|Ue(e))},De=e=>[(e&he?30:(e&3)===ge?28:26)|Ue(e)],ct=class{constructor(e){this.h=e}defs=new Map;made=new Map;flags=new Set;hasFoliage=!1;other=!1;stats={made:0,of:0,late:0,failed:0,waited:0};changed;add(e){for(let r of e)r.ids.forEach((s,l)=>this.defs.set(s,{v:r.vs[l],k:r.k}));this.stats.of=this.defs.size}variant(){return this.other=!0,this.all([...this.made.keys()],[this.h.mode^1])}async all(e,r){let s=new Map;for(let l of e){let n=this.defs.get(l).k;s.set(n,[...s.get(n)??[],l])}await Promise.all(r.flatMap(l=>[...s].map(([n,c])=>this.h.build(l,c,c.map(T=>this.defs.get(T).v),{async:!0},n))))}need(e,r){let s=[...new Set(e)].filter(c=>this.defs.has(c)),l=s.filter(c=>!this.made.has(c));if(l.length>0){let c=performance.now(),T=this.all(l,this.other?[this.h.mode,this.h.mode^1]:[this.h.mode]).then(()=>this.h.firstDraws?.(l)).then(()=>{this.stats.made+=l.length,this.stats.waited=Math.max(this.stats.waited,Math.round(performance.now()-c)),this.changed?.()},w=>{for(let y of l)this.made.delete(y);throw this.stats.failed+=l.length,this.changed?.(),new Error(`render-pbr pipelines ${l.join(", ")}: ${w instanceof Error?w.message:String(w)}`)});T.catch(()=>{});for(let w of l)this.made.set(w,T)}let n=Promise.all(s.map(c=>this.made.get(c))).then(()=>{},c=>{throw console.error(`[weft/render-pbr] ${r} cannot be drawn: ${c.message}`),{assetError:4}});return n.catch(()=>{}),n}material(e,r){return this.flags.add(e),this.need(this.hasFoliage?[...Se(e),...De(e)]:Se(e),r)}skinned(e,r){return this.need(nt(e,this.h.crowd),r)}foliage(e){return this.hasFoliage=!0,this.need([...this.flags].flatMap(De),e)}late(e){let r=this.defs.get(e);if(!r)return 0;try{this.h.build(this.h.mode,[e],[r.v],void 0,r.k)}catch(s){return this.defs.delete(e),console.error(`[weft/render-pbr] pipeline ${e}: ${s instanceof Error?s.message:String(s)}`),0}return this.made.has(e)||(this.made.set(e,Promise.resolve()),this.other&&this.all([e],[this.h.mode^1]).catch(()=>{})),this.stats.made++,this.stats.late++,this.changed?.(),console.warn(`[weft/render-pbr] pipeline ${e} was made in the frame that draws it: no loader asked for it`),this.h.classOf(r.v)}},Ce=(e,r,s)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${r}v = p - frame.camera_pos;
  ${e}L = length(v);
  ${e}s = frame.fog_params.w;
  ${e}len = L - s;
  if (len <= 0.0) { return 0.0; }
  ${e}k = frame.fog_params.y;
  ${e}y0 = frame.camera_pos.y + v.y * (s / L);
  ${e}h = k * v.y * (len / L);
  ${e}ca = clamp(k * (y0 - frame.fog_params.z), -80.0, 80.0);
  ${e}cb = clamp(k * (y0 - frame.fog_params.z) + h, -80.0, 80.0);
  ${e}shape = ${s("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,St=`
fn fog_share(p: vec3<f32>) -> f32 {${Ce("let ","let ",(e,r,s)=>`select(${r}, ${e}, ${s})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,ft=`
float fog_share(vec3 p) {${Ce("float ","vec3 ",(e,r,s)=>`${s} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Me="sh9_irradiance(N) / PI * occlusion",ut="int ii = gl_InstanceID + int(dh.x);",$e=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function ze(e,r){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // instance_base, flags, mesh gpu_id, material gpu_id
uniform sampler2D u_instances;
uniform highp usampler2D u_index;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 1) in vec4 a_nt;
layout(location = 2) in vec2 a_uv;
${r?.vsIn??""}out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}

void main() {
  ${e?$e:ut}
  ivec2 tc = ivec2((ii % 1024) * 2, ii / 1024);
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  v_world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_n = qrot(rot, oct_decode(a_nt.xy));
  float neg = step(0.5, a_pos.w); // bit 15 = tangent sign, bits 0-14 = vertex occlusion
  v_t = vec4(qrot(rot, oct_decode(a_nt.zw)), 1.0 - 2.0 * neg);
  v_ao = 1.0 - (a_pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  v_uv = a_uv;${r?.vs??""}
}`}var ve=256;function ye(e,r,s){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${e.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${s?s.decl+s.fn:""}
uniform sampler2D u_materials;
uniform sampler2D t_base;
uniform sampler2D t_mr;
uniform sampler2D t_normal;
uniform sampler2D t_occlusion;
uniform sampler2D t_emissive;
uniform samplerCube t_env;
uniform sampler2D t_lut;
${r?r.decl+r.fn:""}in vec3 v_world;
in vec3 v_n;
in vec4 v_t;
in vec2 v_uv;
in float v_ao;
${s?.fsIn??""}out vec4 o;
const float PI = 3.14159265;

float d_ggx(float NoH, float a) {
  float a2 = a * a;
  float f = (NoH * a2 - NoH) * NoH + 1.0;
  return a2 / (PI * f * f);
}

float v_smith_ggx_correlated(float NoV, float NoL, float a) {
  float a2 = a * a;
  float gv = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
  float gl = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
  return 0.5 / (gv + gl);
}

vec3 f_schlick(vec3 f0, float VoH) { return f0 + (vec3(1.0) - f0) * pow(1.0 - VoH, 5.0); }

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

vec3 sh9_irradiance(vec3 n) {
  vec3 e = lighting.sh[0].xyz * 0.282095;
  e += lighting.sh[1].xyz * (0.488603 * n.y);
  e += lighting.sh[2].xyz * (0.488603 * n.z);
  e += lighting.sh[3].xyz * (0.488603 * n.x);
  e += lighting.sh[4].xyz * (1.092548 * n.x * n.y);
  e += lighting.sh[5].xyz * (1.092548 * n.y * n.z);
  e += lighting.sh[6].xyz * (0.315392 * (3.0 * n.z * n.z - 1.0));
  e += lighting.sh[7].xyz * (1.092548 * n.x * n.z);
  e += lighting.sh[8].xyz * (0.546274 * (n.x * n.x - n.y * n.y));
  return max(e, vec3(0.0));
}

vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}

vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
#ifndef HDR
#define HDR 0
#endif
${ft}
// R2a-1: the exposed linear colour out: as is for the HDR main pass (render-post tonemaps), else tonemapped here
vec3 out_rgb(vec3 c) {
#if HDR
  return c;
#else
  return srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)));
#endif
}

vec3 brdf(vec3 N, vec3 V, vec3 L, vec3 diffuse, vec3 f0, float a) {
  vec3 H = normalize(V + L);
  float NoV = max(dot(N, V), 1e-4);
  float NoL = clamp(dot(N, L), 0.0, 1.0);
  float NoH = clamp(dot(N, H), 0.0, 1.0);
  float LoH = clamp(dot(L, H), 0.0, 1.0);
  vec3 spec = d_ggx(NoH, a) * v_smith_ggx_correlated(NoV, NoL, a) * f_schlick(f0, LoH);
  return (diffuse / PI + spec) * NoL;
}

// M4-C7b: the lighting of main (the sun, lights, the caller's diffuse [ambient], specular IBL), shared with other fragment stages.
vec3 pbr_light(vec3 world, vec3 N, vec3 Ng, vec3 V, vec3 diffuse, vec3 f0, float rough, float occlusion, vec3 ambient) {
  float a = rough * rough;
  vec3 color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?`${r.sun??""} * shadow_factor(world, Ng)`:""};
  int count = min(int(lighting.sun_color_count.w), 4);
  for (int k = 0; k < 4; k++) {
    if (k >= count) break;
    vec3 lv = lighting.light_pos_range[k].xyz - world;
    float d2 = max(dot(lv, lv), 1e-8);
    vec3 L = lv * inversesqrt(d2);
    float range = lighting.light_pos_range[k].w;
    float att = 1.0 / d2;
    if (range > 0.0) {
      float r = d2 / (range * range);
      float w = clamp(1.0 - r * r, 0.0, 1.0);
      att = w / d2; // KHR_lights_punctual recommended window (not squared)
    }
    if (lighting.light_outer_type[k].y > 0.5) {
      float cosOuter = lighting.light_outer_type[k].x;
      float scale = 1.0 / max(0.001, lighting.light_dir_inner[k].w - cosOuter);
      float sp = clamp(dot(-L, normalize(lighting.light_dir_inner[k].xyz)) * scale - cosOuter * scale, 0.0, 1.0);
      att *= sp * sp;
    }
    color += brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;
  }
  color += ambient;
  // Specular IBL (B2a; same as the WGSL): prefiltered cube x (FssEss + FmsEms).
  float NoV = clamp(dot(N, V), 0.0, 1.0);
  vec2 lut = textureLod(t_lut, vec2(NoV, rough), 0.0).rg;
  vec3 prefiltered = textureLod(t_env, reflect(-V, N), rough * lighting.ibl.y).rgb;
  vec3 fss = f0 * lut.x + lut.y;
  float ems = 1.0 - (lut.x + lut.y);
  vec3 f_avg = f0 + (vec3(1.0) - f0) / 21.0;
  vec3 fms = ems * fss * f_avg / max(vec3(1.0) - f_avg * ems, vec3(1e-4)); // f0 = 1 with the black LUT: 0 / 0 without the floor
  color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);
  return color;
}

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ve}) * 6 + k, m / ${ve}), 0); }

void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), emissive = mat(m, 1), mrno = mat(m, 2), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  vec4 base = baseColor * texture(t_base, uv);
  ${e.mask?"if (base.a < alphaUv.x) discard;":""}
  vec4 mr = texture(t_mr, uv);
  float metallic = clamp(mrno.x * mr.b, 0.0, 1.0);
  float rough = clamp(mrno.y * mr.g, 0.045, 1.0);
  float tex_occ = 1.0 + mrno.w * (texture(t_occlusion, uv).r - 1.0);
  float occlusion = tex_occ * v_ao;
  vec3 tn = texture(t_normal, uv).xyz * 2.0 - 1.0;
  tn.xy *= mrno.z;
  vec3 N = normalize(v_n);
${e.leaf?"":`  if (!gl_FrontFacing) N = -N;
`}${r?`  vec3 Ng = N;
`:""}  vec3 tp = v_t.xyz - N * dot(N, v_t.xyz);
  float tl = length(tp);
  vec3 T = tl > 1e-4 ? tp / tl : vec3(1.0, 0.0, 0.0);
  vec3 B = cross(N, T) * v_t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 diffuse = base.rgb * (1.0 - metallic);
  vec3 f0 = mix(vec3(0.04), base.rgb, metallic);
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${s?s.ambient(Me):Me});
  color += emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  bool unlit = (floatBitsToUint(alphaUv.w) & 8u) != 0u;
  if (unlit) color = base.rgb;
  float fog_f = fog_share(v_world); // M4-V1a-1, as the WGSL
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_f);
  vec3 outc = out_rgb(color * lighting.exposure_flags.x);
#if ALPHA_BLEND
  float a = base.a;
  // demo D2 thin glass (cook flag 16): Fresnel opacity, as the WGSL
  if ((floatBitsToUint(alphaUv.w) & 16u) != 0u) { float fv = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0); a += (1.0 - a) * (0.04 + 0.96 * fv); }
  o = vec4(outc, a);
#else
  o = vec4(outc, 1.0);
#endif
}`}var pe="if (base.a < alphaUv.x) discard;",dt=(e,r)=>r.split("discard").length>e.split("discard").length;function mt(e){return e.includes(pe)?re(e.replace(pe,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}var gt="render-pbr: no alpha test";function ht(e){let r=e.indexOf(pe);if(r<0)throw new Error(gt);return e.slice(0,r)+pe+`
}`}var vt=e=>re(e,`
void main() {`,`
invariant gl_Position;
void main() {`,"first");function re(e,r,s,l="ssao"){let n=e.indexOf(r);if(n<0||e.indexOf(r,n+1)>=0)throw new Error("render-pbr: "+l+" anchor "+r.slice(0,40));return e.slice(0,n)+s+e.slice(n+r.length)}var Xe=`  color += ambient;
`,pt=`  ssao_ind = color;
`+Xe,_t=` * occlusion);
  return color;`,bt=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function xt(e,r){let s=re(re(e,Xe,pt),_t,bt);return s=re(s,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),re(s,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function Re(e,r,s){let l=e.indexOf("in vec3 v_world;"),n=e.indexOf("out vec4 o;"),c=e.indexOf(`
void main() {`);if(l<0||n<l||c<n)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,l)+r+e.slice(n,c)+`
`+s}var Et=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // DrawHeader: z = mesh, w = material
uniform uint u_first; // M4-Q format batch 2: DrawRecord.first_instance, the list start (no base instance)
uniform sampler2D u_instances;
uniform highp usampler2D u_index;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 2) in vec2 a_uv;
out vec2 v_uv;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }

void main() {
  ${$e.replace("dh.x","u_first")}
  ivec2 tc = ivec2((ii % 1024) * 2, ii / 1024);
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
  v_uv = a_uv;
}`,xe=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ve}) * 6 + k, m / ${ve}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,Ee=We+qe+Ye,oe=4,we=9,Te=10;function wt(e,r,s,l,n,c,T=0,w,y,L,z,K,V,Q,ae,ne){let H=y?.velocity??0,t=e.gl,R=e.st,W=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,W),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),R.invalidate();let se=st.map(a=>{let o=t.createTexture();return R.bindTexture0(o),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(a)),o}),ce=new Map,m=t.getExtension("EXT_texture_filter_anisotropic"),_=a=>{if(a===0)return null;let o=ce.get(a);if(o===void 0){o=t.createSampler();let i=E=>E===1?t.CLAMP_TO_EDGE:E===2?t.MIRRORED_REPEAT:t.REPEAT,d=a>>>6,v=(a&32)!==0;t.samplerParameteri(o,t.TEXTURE_WRAP_S,i(a&3)),t.samplerParameteri(o,t.TEXTURE_WRAP_T,i(a>>>2&3)),t.samplerParameteri(o,t.TEXTURE_MAG_FILTER,a&16?t.NEAREST:t.LINEAR),t.samplerParameteri(o,t.TEXTURE_MIN_FILTER,d===2?v?t.NEAREST:t.LINEAR:d===1?v?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:v?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),m&&(a&48)===0&&d===0&&t.samplerParameterf(o,m.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(m.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),ce.set(a,o)}return o},C=(a,o,i,d=0)=>{R.bindTexture0(W),t.texSubImage2D(t.TEXTURE_2D,0,i%256*6,Math.floor(i/256),6,1,t.RGBA,t.FLOAT,a),e.matTex[i]=o.map((v,E)=>(v?e.texture(v)??v.raw:void 0)??se[E===2?1:0]),e.matSmp[i]=_(d),e.materialLive[i]=1};C(at(),[null,null,null,null,null],0);let g=a=>new Uint16Array(a.buffer,a.byteOffset,a.byteLength>>>1),x=()=>{t.activeTexture(t.TEXTURE0),R.invalidate(),F&&P(F)},N=(a,o,i)=>{let d=t.createTexture();t.activeTexture(t.TEXTURE0+we),t.bindTexture(t.TEXTURE_CUBE_MAP,d),t.texStorage2D(t.TEXTURE_CUBE_MAP,o,t.RGBA16F,a,a);let v=0;for(let E=0;E<o;E++){let p=Math.max(1,a>>E);for(let f=0;f<6;f++,v+=p*p*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+f,E,0,0,p,p,t.RGBA,t.HALF_FLOAT,i?i.subarray(v,v+p*p*4):new Uint16Array(p*p*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),x(),d},U=(a,o,i)=>{let d=t.createTexture();return t.activeTexture(t.TEXTURE0+Te),t.bindTexture(t.TEXTURE_2D,d),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,a,a),t.texSubImage2D(t.TEXTURE_2D,0,0,0,a,a,t.RG,t.HALF_FLOAT,o?o.subarray(i,i+a*a*2):new Uint16Array(a*a*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),x(),d},B=new Map,F=null,P=a=>{F=a,t.activeTexture(t.TEXTURE0+we),t.bindTexture(t.TEXTURE_CUBE_MAP,V&&(V.on||a.cube===null)?V.cube:a.cube),t.activeTexture(t.TEXTURE0+Te),t.bindTexture(t.TEXTURE_2D,a.lut),t.activeTexture(t.TEXTURE0)},k={cube:N(1,1,null),lut:U(1,null,0)};if(V&&(V.changed=()=>{let a=()=>P(F??k);a();for(let o of B.values())Oe(o,V,o.make,i=>t.deleteTexture(i),a)}),r&&n){let a=d=>{t.uniform1i(t.getUniformLocation(d,"u_materials"),3),n.glProgram(d)},o=n.stages.caster,i=n.stages.impostorCaster;r.addCaster({p:je,cls:806307,vs:o.glslVs,fs:o.glslFs,material:!0,setup:a}),r.addCaster({p:Qe,cls:7097769,vs:i.glslVs,fs:i.glslFs,material:!0,setup:a})}if(r&&ne?.caster(r),r&&r.indexUnit!==void 0){let a=r.indexUnit;r.addCaster({p:et,cls:672043,vs:Et,fs:xe,material:!0,setup(o){t.uniform1i(t.getUniformLocation(o,"u_instances"),0),t.uniform1i(t.getUniformLocation(o,"u_index"),a),t.uniform1i(t.getUniformLocation(o,"u_materials"),3)}})}if(r&&s){let a=s.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:tt,cls:20779,vs:a,fs:xe,material:!0,setup(o){t.uniform1i(t.getUniformLocation(o,"u_materials"),3),s.glProgram(o)}})}if(r&&s&&c){let a=c.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),o=xe.split(c.stages.draw.glslFrom).join(c.stages.draw.glslTo);r.addCaster({p:rt,cls:90411,vs:a,fs:o,material:!0,setup(i){t.uniform1i(t.getUniformLocation(i,"u_materials"),3),c.glProgram(i)}})}let A=null,S=a=>a===e.mode?e.main:A.main,O=a=>a===e.mode?e.setPipeline:A.setPipeline,X=a=>{t.useProgram(a);let o=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",oe],["t_mr",oe+1],["t_normal",oe+2],["t_occlusion",oe+3],["t_emissive",oe+4],["t_env",we],["t_lut",Te],["u_prev_xf",31]];for(let[i,d]of o)t.uniform1i(t.getUniformLocation(a,i),d);r?.glProgram(a),L?.glProgram(a)};ae?.lit({source(a,o,i){let d=ye({mask:!1,blend:!1},r?.glsl),v=L?L.glsl(d):d;return Re(K?K.glsl(v):v,a,o).replace("GLSL_STRUCTS",`#define HDR ${i?1:0}
`+e.structs+Ee)},program(a){X(a),K?.glProgram(a),R.invalidate(),P(F??k)}});let q=new Map,ee=async a=>{let o=(e.frame.u32[e.frame.desc+0>>>2]>>>17&1)!==0,i=a.flatMap(f=>{let M=q.get(f);return q.delete(f),!M||o&&(f&63)<16&&(f&1)===0?[]:M.state.first?[{...M,prog:M.state.first,late:!1},{...M,late:!0}]:[{...M,late:!0}]});if(i.length===0)return;let d=Je(e,"main"),v=Ke(e,d,!0),E=t.createBuffer(),p=[!1,!0].map(f=>{let M=t.createVertexArray();return R.bindVertexArray(M),t.bindBuffer(t.ARRAY_BUFFER,E),[[4,t.UNSIGNED_SHORT,!0,8],[4,t.BYTE,!0,4],[2,t.HALF_FLOAT,!1,4]].forEach(([Y,fe,le,ue],ie)=>{t.enableVertexAttribArray(ie),t.vertexAttribPointer(ie,Y,fe,le,ue,0)}),f&&(t.enableVertexAttribArray(3),t.vertexAttribIPointer(3,4,t.UNSIGNED_BYTE,8,0),t.enableVertexAttribArray(4),t.vertexAttribPointer(4,4,t.UNSIGNED_BYTE,!0,8,4)),M});t.bindBuffer(t.ARRAY_BUFFER,E),t.bufferData(t.ARRAY_BUFFER,1024,t.STATIC_DRAW),R.bindVertexArray(e.emptyVao),await e.firstDraws(i.map(f=>()=>{R.bindFramebuffer(v.fb),t.drawBuffers(d.map((M,Y)=>Y===0||(f.state.outputs??0)>>Y&1?t.COLOR_ATTACHMENT0+Y:t.NONE)),R.viewport(0,0,4,4),R.depth(!0),R.depthFunc(f.late&&f.state.first?t.EQUAL:t.GREATER),R.depthMask(!f.late||f.state.depthWrite),R.cull(f.state.cull),R.blend(f.state.blend),R.coverage(f.state.a2c===!0),t.colorMask(f.late,f.late,f.late,f.late),R.useProgram(f.prog);for(let M of[0,1,2])t.bindBufferBase(t.UNIFORM_BUFFER,M,E);R.bindVertexArray(f.v.meshless?e.emptyVao:p[f.v.skinned?1:0]),t.drawArraysInstanced(f.v.meshless?.strip?t.TRIANGLE_STRIP:t.TRIANGLES,0,3,1)}),()=>{v.free();for(let f of p)t.deleteVertexArray(f);t.deleteBuffer(E)})},b=(a,o,i,d,v)=>{let E=S(a);e.meshTable();let p=`#define HDR ${E.hdr?1:0}
#define ALPHA_BLEND`,f=[],M=i.map(h=>{let u=L?L.glsl(h.glsl.fs):h.glsl.fs,G=v>0?w.glsl(u,v):u;f.push(dt(u,G));let I=Ne(h)&&z?z.glsl(G):G;return!h.meshless&&K?K.glsl(I):I}),Y=i.map((h,u)=>E.samples>1&&!h.meshless?mt(M[u]):null),fe=i.map(h=>T>0&&!h.blend&&!h.meshless),le=i.map(h=>H>0&&!h.blend),ue=i.map(h=>Q!==void 0&&!h.blend),ie=(h,u)=>h.depthFirst===!0&&E.samples===1&&!f[u],Ge=(h,u)=>{let G=fe[u]?xt(Y[u]??M[u],T):Y[u]??M[u],I=le[u]?y.shaders.glslVs(h.glsl.vs):h.glsl.vs,D=le[u]?y.shaders.glslFs(G,H):G,de=ue[u]?Q.glsl(D,!!h.meshless):D;return[(ie(h,u)?vt(I):I).replace("GLSL_STRUCTS",e.structs+Ee),de.replace("GLSL_STRUCTS",e.structs+Ee).replace("#define ALPHA_BLEND",p)]},te=i.map(Ge),_e=i.flatMap((h,u)=>ie(h,u)?[u]:[]),Ae=[...te,..._e.map(h=>[te[h][0],ht(te[h][1])])],Pe=h=>{h.forEach((u,G)=>{let I=G<te.length?G:_e[G-te.length],D=i[I];if(t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Frame"),0),t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Draw"),1),t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Lighting"),2),X(u),v>0&&w.fluid?.glProgram(u),Ne(D)&&z?.glProgram(u),D.meshless||K?.glProgram(u),!D.skinned&&!D.foliage&&!D.terrain&&l?.glProgram(u),D.crowd?c?.glProgram(u):D.skinned&&s?.glProgram(u),D.foliage&&n?.glProgram(u),D.terrain&&ne?.glProgram(u),G!==I)return;let de=_e.indexOf(I),be=de<0?void 0:h[te.length+de],Le={cull:D.cull==="back",blend:D.blend,depthWrite:D.depthWrite&&!be,...be?{first:be}:{},a2c:Y[I]!==null,outputs:(fe[I]?1<<T:0)|(le[I]?1<<H:0)|(ue[I]?3<<Q.slot:0)};O(a)(o[I],u,Le,ke(D)),a===e.mode&&q.set(o[I],{prog:u,v:D,state:Le})}),R.invalidate(),P(F??k)};if(!d?.async){Pe(Ae.map(([h,u])=>e.compile(h,u)));return}return e.compileAsync(Ae).then(Pe)},$;return{get use(){return $},addPipelines(a,o,i){let d=lt(a,o,w);if(i?.lazy){if(!$){let p=$=new ct({get mode(){return e.mode},build:b,classOf:ke,crowd:c!==void 0,firstDraws:ee});e.addVariant(f=>(A=f,p.variant()))}$.add(d);return}let v=Fe(d.map(p=>b(e.mode,p.ids,p.vs,i,p.k))),E=e.addVariant(p=>(A=p,Fe(d.map(f=>b(e.mode^1,f.ids,f.vs,i,f.k)))));return v instanceof Promise||E instanceof Promise?Promise.all([v,E]).then(()=>{}):void 0},createEnvironment(a,o,i,d){let v=0;for(let f=0;f<o.mipCount;f++)v+=24*Math.max(1,o.cubeSize>>f)**2;let E=f=>N(o.cubeSize,o.mipCount,g(f)),p={cube:V?.on&&d?null:E(a),lut:U(o.lutSize,g(a),v),again:V?d:void 0,make:E};return B.set(i,p),{destroy:()=>{B.get(i)===p&&B.delete(i),F===p&&P(k),p.gone=!0,t.deleteTexture(p.cube),t.deleteTexture(p.lut)}}},beginFrame(a,o){let i=(a!==0?B.get(a):void 0)??k;i!==F&&P(i),l?.glBind(o)},createMaterial(a,o,i,d=0){C(a,o,i,d);let v=e.matTex[i];return{destroy:()=>{e.matTex[i]===v&&(e.matTex[i]=void 0,e.matSmp[i]=void 0,e.materialLive[i]=0)}}}}}var Z=(...e)=>"",Be=(...e)=>ze===null?"":ze(...e),J=(...e)=>ye===null?"":ye(...e),Ve=(...e)=>Re===null?"":Re(...e),j=(e,r,s)=>{if(e!==""&&!e.includes(r))throw new Error("render-pbr: the draw uniform line is missing ("+r+")");return e.replace(r,s)},Ie=19799,Tt=5;function yt(e,r){let s=[],l=e?.wgsl,n=e?.glsl,c=r?.wgsl,T=r?.glsl;for(let w=0;w<8;w++){let y=(w&1)===1,L=(w&2)===2,z=(w&4)===4;s.push({wgsl:Z({mask:L,blend:!1},l,void 0,c),glsl:{vs:Be(y,T),fs:J({mask:L,blend:!1},n,T)},indexed:y,cull:z?"none":"back",blend:!1,depthWrite:!0})}for(let w of[!1,!0])for(let y of[!1,!0])s.push({wgsl:Z({mask:!1,blend:!0},l,void 0,c),glsl:{vs:Be(y,T),fs:J({mask:!1,blend:!0},n,T)},indexed:y,cull:w?"none":"back",blend:!0,depthWrite:!1});return s}var Rt=[18,20,46,48,50,52];function Ut(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([s,l,n])=>({wgsl:Z({mask:s,blend:l},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:J({mask:s,blend:l},r?.glsl)},indexed:!1,cull:n?"none":"back",blend:l,depthWrite:!l,skinned:!0}))}function At(e,r){let s=e.stages,l=s.draw;return[!1,!0].map(n=>({wgsl:j(Z({mask:n,blend:!1},r?.wgsl,s.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:s.pbrGlslVs,fs:j(J({mask:n,blend:!1},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function Pt(e,r){let s=e.stages,l=s.draw;return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([n,c])=>({wgsl:j(Z({mask:n,blend:!1,leaf:c==="none"},r?.wgsl,s.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:s.pbrGlslVs,fs:j(J({mask:n,blend:!1,leaf:c==="none"},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:c,blend:!1,depthWrite:!0,foliage:!0,...n?{depthFirst:!0}:{}}))}function Lt(e,r){let s=e.stages,l=s.draw,n=s.impostor;return{wgsl:j(Z({mask:!0,blend:!1},r?.wgsl,s.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:Ve(j(J({mask:!0,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry}}}function Nt(e,r){let s=e.stages,l=s.draw,n=s.grass;return{wgsl:j(Z({mask:!1,blend:!1},r?.wgsl,s.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:Ve(j(J({mask:!1,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry,strip:!0}}}var Ft=(e,r)=>{let s={mask:!1,blend:!1};return e.variant(Z(s,r?.wgsl,e.stages),J(s,r?.glsl))};function Dt(e){kt(e.render);let r=performance.now(),s=yt(e.render.ext?.shadow,e.render.ext?.lightmap),l=e.render.seam,n=e.options?.pipelines==="sync",c=!n&&(!l||!("parallelCompile"in l)||l.parallelCompile),T=e.render.ext?.anim,w=T?Ut(T,e.render.ext?.shadow):[],y=e.render.ext?.crowd,L=y&&T?At(y,e.render.ext?.shadow):[],z=e.render.ext?.foliage,K=e.options?.pipelines==="once",V=z?Pt(z,e.render.ext?.shadow).map(m=>K?{...m,depthFirst:!1}:m):[],Q=z?[Lt(z,e.render.ext?.shadow),Nt(z,e.render.ext?.shadow)]:[],ae=e.render.ext?.terrain,ne=c&&e.options?.pipelines!=="all",H={async:!n,lazy:ne},t=Promise.all([...ae?[e.render.addPipelines(54,[Ft(ae,e.render.ext?.shadow)],H)]:[],e.render.addPipelines(4,s,H),...w.map((m,_)=>e.render.addPipelines(Rt[_],[m],H)),...L.map((m,_)=>e.render.addPipelines(36+2*_,[m],H)),...V.map((m,_)=>e.render.addPipelines(26+2*_,[m],H)),...Q.map((m,_)=>e.render.addPipelines(32+2*_,[m],H))]).then(()=>{let m=e.render.ext?.pbr?.use;if(m){m.changed=()=>e.report?.("render-pbr.pipelines",{...m.stats}),m.changed();return}e.report?.("render-pbr.pipelines",{count:(s.length+w.length+L.length+V.length)*(1+(e.render.ext?.hooks?.count??0))+Q.length+(ae?1:0),ms:+(performance.now()-r).toFixed(1),async:c})});e.addLoader({kind:13,async load(m,_,C){let g=new Uint8Array(await(await e.fetchBytes(m,_)).arrayBuffer()),x=new DataView(g.buffer,g.byteOffset,g.byteLength),N=g.byteLength>=8&&x.getUint16(0,!0)===Ie,U=N?x.getUint16(2,!0):0,B=N?x.getUint32(4,!0):0;if(!N||U!==1||B<184||B>g.byteLength)throw{assetError:4};let F=g.subarray(0,B),P=e.render.ext?.pbr;if(!P)return{resource:{destroy(){}},residentKib:0,meta:F};let k=8,A={cubeSize:x.getUint32(k+148,!0),mipCount:x.getUint32(k+152,!0),lutSize:x.getUint32(k+156,!0)},S=x.getUint32(k+160,!0);if(A.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:F};let O=He(A);if(A.cubeSize===0||A.cubeSize>2048||A.mipCount>12||A.cubeSize>>A.mipCount-1===0||A.lutSize===0||A.lutSize>1024||S<B||(S&1)!==0||S+O>g.byteLength)throw{assetError:4};let X=async()=>new Uint8Array(await(await e.fetchBytes(m,new AbortController().signal)).arrayBuffer()).subarray(S,S+O);return{resource:P.createEnvironment(g.subarray(S,S+O),A,C,X),residentKib:Math.ceil(O/1024),meta:F}}});let R=(m,_,C,g)=>{let x=[],N=0;for(let U=0;U<Tt;U++){if(!(g&1<<U)){x.push(null);continue}if(C+8*(N+1)>m.byteLength)throw{assetError:4};x.push(_.getBigUint64(C+8*N++,!0))}return x},W={pending:0,swapped:0,failed:0},se=()=>e.report?.("render-pbr.textures",{...W}),ce=(m,_,C,g,x,N,U)=>{let B=new Float32Array(m.buffer.slice(m.byteOffset+C,m.byteOffset+g)),F=R(m,_,x,N),P=B.slice();for(let b=0;b<4;b++)P[b]*=_.getFloat32(g+16+4*b,!0);let k=_.getUint32(g+4,!0);if(N&16){let b=k&2?_.getUint32(g+8,!0):0,$=2**-(b>>>24)/255;for(let a=0;a<3;a++)P[4+a]*=(b>>>8*a&255)*$}if(N&2&&k&2){let b=_.getUint32(g+12,!0);P[9]*=(b&255)/255,P[8]*=(b>>>8&255)/255}_.getUint32(C+48+12,!0)&1&&(P[3]=1);let A=new AbortController,S=[],O=0;for(let b of F){if(b===null){S.push(Promise.resolve(null));continue}O+=e.depResidentKib?.(b)??0,S.push(e.loadDep(b,A.signal,{low:!0,stream:!0}))}let X=e.render.createMaterial(P,[null,null,null,null,null],U),q=!1,ee=[];return W.pending++,se(),Promise.allSettled(S).then(b=>{W.pending--;let $=[],a=null;for(let i of b)i.status==="fulfilled"?i.value&&$.push(i.value.resource):a??=i.reason;if(q||a!==null){for(let i of $)i.destroy();if(!q){W.failed++;let i=a?.assetError!==void 0?`asset error ${a.assetError}`:String(a);console.warn(`weft: material ${U}: a texture did not load (${i}); it stays in its average colour`)}se();return}let o=b.map(i=>{let d=i.value;return d?d.inner??d.resource:null});try{X=e.render.createMaterial(B,o,U,k>>>8&255),ee=$,W.swapped++}catch(i){for(let d of $)d.destroy();W.failed++,console.warn(`weft: material ${U}: ${String(i)}`)}se()}),{resource:{destroy:()=>{q=!0,A.abort(),X.destroy();for(let b of ee)b.destroy()}},residentKib:O}};return e.addLoader({kind:3,gpuKind:"material",async load(m,_,C){let g=new Uint8Array(await(await e.fetchBytes(m,_)).arrayBuffer()),x=new DataView(g.buffer,g.byteOffset,g.byteLength),N=8,U=N+96,B=U+0,F=U+32;if(g.byteLength<F||x.getUint16(0,!0)!==Ie||x.getUint32(4,!0)!==g.byteLength)throw{assetError:4};let P=x.getUint32(B,!0),k=e.render.ext?.pbr?.use?.material(x.getUint32(N+48+12,!0),m.artifact);if((x.getUint32(U+4,!0)&1)!==0){let a=ce(g,x,N,U,F,P,C);try{if(await k,_.aborted)throw _.reason??new Error("aborted")}catch(o){throw a.resource.destroy(),o}return a}let A=R(g,x,F,P).map(a=>a===null?null:e.loadDep(a,_,{stream:!0})),S=await Promise.allSettled(A.map(a=>a??Promise.resolve(null))),O=[],X=null;for(let a of S)a.status==="fulfilled"?a.value&&O.push(a.value.resource):X??=a.reason;try{await k}catch(a){X??=a}if(X!==null||_.aborted){for(let a of O)a.destroy();throw X??_.reason??new Error("aborted")}let q=S.map(a=>{let o=a.value;return o?o.inner??o.resource:null}),ee=new Float32Array(g.buffer.slice(g.byteOffset+N,g.byteOffset+U)),b;try{b=e.render.createMaterial(ee,q,C,x.getUint32(U+4,!0)>>>8&255)}catch(a){for(let o of O)o.destroy();throw a}let $=S.reduce((a,o)=>a+(o.value?.residentKib??0),0);return{resource:{destroy:()=>{b.destroy();for(let a of O)a.destroy()}},residentKib:$}}}),t}function kt(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let s=e.ext.ssao?.slot??0,l=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?null(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,s,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain):wt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,s,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain)}export{Rt as SKINNED_IDS,kt as attachPbrGpu,Dt as installWorker,At as pbrCrowdVariants,Pt as pbrFoliageVariants,Nt as pbrGrassVariant,Lt as pbrImpostorVariant,Ut as pbrSkinnedVariants,yt as pbrVariants};
