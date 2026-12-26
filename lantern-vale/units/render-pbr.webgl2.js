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

`;function Ke(e,r,s=!1){let{gl:l,st:n}=e,c=l.createFramebuffer(),T=[];n.bindFramebuffer(c);let x=(y,R)=>{let N=l.createRenderbuffer();T.push(N),l.bindRenderbuffer(l.RENDERBUFFER,N),s&&e.main.samples>1?l.renderbufferStorageMultisample(l.RENDERBUFFER,e.main.samples,R,4,4):l.renderbufferStorage(l.RENDERBUFFER,R,4,4),l.framebufferRenderbuffer(l.FRAMEBUFFER,y,l.RENDERBUFFER,N)};return r.forEach((y,R)=>x(l.COLOR_ATTACHMENT0+R,y)),l.drawBuffers(r.map((y,R)=>l.COLOR_ATTACHMENT0+R)),s&&x(l.DEPTH_ATTACHMENT,l.DEPTH_COMPONENT32F),l.bindRenderbuffer(l.RENDERBUFFER,null),n.bindFramebuffer(null),{fb:c,free(){l.deleteFramebuffer(c);for(let y of T)l.deleteRenderbuffer(y)}}}var Qe=(e,r)=>{let s=e.graph.desc(r)?.format;return s==="rg11b10f"?e.gl.R11F_G11F_B10F:s==="rgba16f"?e.gl.RGBA16F:s==="rgba32f"?e.gl.RGBA32F:e.gl.RGBA8},Ze=(e,r)=>Je(e,e.graph.passes.find(s=>s.name===r)?.writes??[]),Je=(e,r)=>["main-color",...r.filter(s=>s.startsWith("out:"))].map(s=>Qe(e,s));function je(e,r,s){let{gl:l,st:n}=e,c=l.createVertexArray();return n.bindVertexArray(c),l.bindBuffer(l.ARRAY_BUFFER,r),[[4,l.UNSIGNED_SHORT,!0,8],[4,l.BYTE,!0,4],[2,l.HALF_FLOAT,!1,4]].forEach(([T,x,y,R],N)=>{l.enableVertexAttribArray(N),l.vertexAttribPointer(N,T,x,y,R,0)}),s&&(l.enableVertexAttribArray(3),l.vertexAttribIPointer(3,4,l.UNSIGNED_BYTE,8,0),l.enableVertexAttribArray(4),l.vertexAttribPointer(4,4,l.UNSIGNED_BYTE,!0,8,4)),c}var et=16,tt=58,rt=19,at=42,lt=44;function st(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var it=[[255,255,255,255],[128,128,255,255]],Ne=e=>!e.skinned&&!e.meshless;function nt(e,r,s){let l=[{ids:r.map((n,c)=>e+c),vs:[...r],k:0}];for(let n=1;n<=(s?.count??0);n++)l.push({ids:r.flatMap((c,T)=>c.meshless||c.terrain?[]:[e+T|n<<6]),vs:r.filter(c=>!c.meshless&&!c.terrain),k:n});return l}var ke=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,Fe=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,ot=5,ct=300;function Oe(e,r,s,l,n){if(clearTimeout(e.timer),!(!e.again||e.gone))if(r.on){let c=e.cube;e.cube=null,n(),c!==null&&l(c)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(c=>{!e.gone&&!r.on&&(e.cube=s(c),n()),e.waited=0}).catch(c=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",c),e.waited=Math.min(e.waited?e.waited*2:ot,ct),!e.gone&&!r.on&&(e.timer=setTimeout(()=>Oe(e,r,s,l,n),e.waited*1e3))}).finally(()=>{e.busy=!1}))}var fe=1,ce=2,ue=4,we=e=>(e>>>8&15)<<6,Se=e=>{let r=(e&ce?e&ue?14:12:4+(e&fe?2:0)+(e&ue?4:0))|we(e);return[r,r+1]},ft=(e,r)=>{let s=(e&ue)!==0,l=e&ce?s?50:48:e&fe?s?52:20:s?46:18;return(r?[l,...e&ce?[s?46:18]:[],e&fe&&!(e&ce)?38:36]:[l]).map(n=>n|we(e))},De=e=>[(e&ue?30:(e&3)===fe?28:26)|we(e)],ut=class{constructor(e){this.h=e}defs=new Map;made=new Map;flags=new Set;hasFoliage=!1;other=!1;stats={made:0,of:0,late:0,failed:0,waited:0};changed;add(e){for(let r of e)r.ids.forEach((s,l)=>this.defs.set(s,{v:r.vs[l],k:r.k}));this.stats.of=this.defs.size}variant(){return this.other=!0,this.all([...this.made.keys()],[this.h.mode^1])}async all(e,r){let s=new Map;for(let l of e){let n=this.defs.get(l).k;s.set(n,[...s.get(n)??[],l])}await Promise.all(r.flatMap(l=>[...s].map(([n,c])=>this.h.build(l,c,c.map(T=>this.defs.get(T).v),{async:!0},n))))}need(e,r){let s=[...new Set(e)].filter(c=>this.defs.has(c)),l=s.filter(c=>!this.made.has(c));if(l.length>0){let c=performance.now(),T=this.all(l,this.other?[this.h.mode,this.h.mode^1]:[this.h.mode]).then(()=>this.h.firstDraws?.(l)).then(()=>{this.stats.made+=l.length,this.stats.waited=Math.max(this.stats.waited,Math.round(performance.now()-c)),this.changed?.()},x=>{for(let y of l)this.made.delete(y);throw this.stats.failed+=l.length,this.changed?.(),new Error(`render-pbr pipelines ${l.join(", ")}: ${x instanceof Error?x.message:String(x)}`)});T.catch(()=>{});for(let x of l)this.made.set(x,T)}let n=Promise.all(s.map(c=>this.made.get(c))).then(()=>{},c=>{throw console.error(`[weft/render-pbr] ${r} cannot be drawn: ${c.message}`),{assetError:4}});return n.catch(()=>{}),n}material(e,r){return this.flags.add(e),this.need(this.hasFoliage?[...Se(e),...De(e)]:Se(e),r)}skinned(e,r){return this.need(ft(e,this.h.crowd),r)}foliage(e){return this.hasFoliage=!0,this.need([...this.flags].flatMap(De),e)}late(e){let r=this.defs.get(e);if(!r)return 0;try{this.h.build(this.h.mode,[e],[r.v],void 0,r.k)}catch(s){return this.defs.delete(e),console.error(`[weft/render-pbr] pipeline ${e}: ${s instanceof Error?s.message:String(s)}`),0}return this.made.has(e)||(this.made.set(e,Promise.resolve()),this.other&&this.all([e],[this.h.mode^1]).catch(()=>{})),this.stats.made++,this.stats.late++,this.changed?.(),console.warn(`[weft/render-pbr] pipeline ${e} was made in the frame that draws it: no loader asked for it`),this.h.classOf(r.v)}},Ce=(e,r,s)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${r}v = p - frame.camera_time.xyz;
  ${e}L = length(v);
  ${e}s = frame.fog_params.w;
  ${e}len = L - s;
  if (len <= 0.0) { return 0.0; }
  ${e}k = frame.fog_params.y;
  ${e}y0 = frame.camera_time.y + v.y * (s / L);
  ${e}h = k * v.y * (len / L);
  ${e}ca = clamp(k * (y0 - frame.fog_params.z), -80.0, 80.0);
  ${e}cb = clamp(k * (y0 - frame.fog_params.z) + h, -80.0, 80.0);
  ${e}shape = ${s("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,zt=`
fn fog_share(p: vec3<f32>) -> f32 {${Ce("let ","let ",(e,r,s)=>`select(${r}, ${e}, ${s})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,dt=`
float fog_share(vec3 p) {${Ce("float ","vec3 ",(e,r,s)=>`${s} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,ze="sh9_irradiance(N) / PI * occlusion",mt="int ii = gl_InstanceID + int(dh.x);",$e=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function Me(e,r){return`#version 300 es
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
  ${e?$e:mt}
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
}`}var de=256;function Ee(e,r,s){return`#version 300 es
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
${dt}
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${de}) * 6 + k, m / ${de}), 0); }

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
  vec3 V = normalize(frame.camera_time.xyz - v_world);
  vec3 diffuse = base.rgb * (1.0 - metallic);
  vec3 f0 = mix(vec3(0.04), base.rgb, metallic);
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${s?s.ambient(ze):ze});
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
}`}var me="if (base.a < alphaUv.x) discard;",gt=(e,r)=>r.split("discard").length>e.split("discard").length;function vt(e){return e.includes(me)?re(e.replace(me,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}var ht="render-pbr: no alpha test";function pt(e){let r=e.indexOf(me);if(r<0)throw new Error(ht);return e.slice(0,r)+me+`
}`}var _t=e=>re(e,`
void main() {`,`
invariant gl_Position;
void main() {`,"first");function re(e,r,s,l="ssao"){let n=e.indexOf(r);if(n<0||e.indexOf(r,n+1)>=0)throw new Error("render-pbr: "+l+" anchor "+r.slice(0,40));return e.slice(0,n)+s+e.slice(n+r.length)}var Xe=`  color += ambient;
`,bt=`  ssao_ind = color;
`+Xe,xt=` * occlusion);
  return color;`,Et=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function Tt(e,r){let s=re(re(e,Xe,bt),xt,Et);return s=re(s,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),re(s,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function Te(e,r,s){let l=e.indexOf("in vec3 v_world;"),n=e.indexOf("out vec4 o;"),c=e.indexOf(`
void main() {`);if(l<0||n<l||c<n)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,l)+r+e.slice(n,c)+`
`+s}var wt=`#version 300 es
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
}`,pe=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${de}) * 6 + k, m / ${de}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,_e=We+qe+Ye,se=4,be=9,xe=10;function yt(e,r,s,l,n,c,T=0,x,y,R,N,Y,V,j,ae,ie){let H=y?.velocity??0,t=e.gl,U=e.st,W=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,W),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),U.invalidate();let le=it.map(a=>{let o=t.createTexture();return U.bindTexture0(o),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(a)),o}),ne=new Map,m=t.getExtension("EXT_texture_filter_anisotropic"),_=a=>{if(a===0)return null;let o=ne.get(a);if(o===void 0){o=t.createSampler();let i=w=>w===1?t.CLAMP_TO_EDGE:w===2?t.MIRRORED_REPEAT:t.REPEAT,d=a>>>6,h=(a&32)!==0;t.samplerParameteri(o,t.TEXTURE_WRAP_S,i(a&3)),t.samplerParameteri(o,t.TEXTURE_WRAP_T,i(a>>>2&3)),t.samplerParameteri(o,t.TEXTURE_MAG_FILTER,a&16?t.NEAREST:t.LINEAR),t.samplerParameteri(o,t.TEXTURE_MIN_FILTER,d===2?h?t.NEAREST:t.LINEAR:d===1?h?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:h?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),m&&(a&48)===0&&d===0&&t.samplerParameterf(o,m.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(m.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),ne.set(a,o)}return o},O=(a,o,i,d=0)=>{U.bindTexture0(W),t.texSubImage2D(t.TEXTURE_2D,0,i%256*6,Math.floor(i/256),6,1,t.RGBA,t.FLOAT,a),e.matTex[i]=o.map((h,w)=>(h?e.texture(h)??h.raw:void 0)??le[w===2?1:0]),e.matSmp[i]=_(d),e.materialLive[i]=1};O(st(),[null,null,null,null,null],0);let g=a=>new Uint16Array(a.buffer,a.byteOffset,a.byteLength>>>1),E=()=>{t.activeTexture(t.TEXTURE0),U.invalidate(),F&&L(F)},k=(a,o,i)=>{let d=t.createTexture();t.activeTexture(t.TEXTURE0+be),t.bindTexture(t.TEXTURE_CUBE_MAP,d),t.texStorage2D(t.TEXTURE_CUBE_MAP,o,t.RGBA16F,a,a);let h=0;for(let w=0;w<o;w++){let p=Math.max(1,a>>w);for(let f=0;f<6;f++,h+=p*p*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+f,w,0,0,p,p,t.RGBA,t.HALF_FLOAT,i?i.subarray(h,h+p*p*4):new Uint16Array(p*p*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),E(),d},A=(a,o,i)=>{let d=t.createTexture();return t.activeTexture(t.TEXTURE0+xe),t.bindTexture(t.TEXTURE_2D,d),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,a,a),t.texSubImage2D(t.TEXTURE_2D,0,0,0,a,a,t.RG,t.HALF_FLOAT,o?o.subarray(i,i+a*a*2):new Uint16Array(a*a*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),E(),d},M=new Map,F=null,L=a=>{F=a,t.activeTexture(t.TEXTURE0+be),t.bindTexture(t.TEXTURE_CUBE_MAP,V&&(V.on||a.cube===null)?V.cube:a.cube),t.activeTexture(t.TEXTURE0+xe),t.bindTexture(t.TEXTURE_2D,a.lut),t.activeTexture(t.TEXTURE0)},S={cube:k(1,1,null),lut:A(1,null,0)};if(V&&(V.changed=()=>{let a=()=>L(F??S);a();for(let o of M.values())Oe(o,V,o.make,i=>t.deleteTexture(i),a)}),r&&n){let a=d=>{t.uniform1i(t.getUniformLocation(d,"u_materials"),3),n.glProgram(d)},o=n.stages.caster,i=n.stages.impostorCaster;r.addCaster({p:et,cls:806307,vs:o.glslVs,fs:o.glslFs,material:!0,setup:a}),r.addCaster({p:tt,cls:7097769,vs:i.glslVs,fs:i.glslFs,material:!0,setup:a})}if(r&&ie?.caster(r),r&&r.indexUnit!==void 0){let a=r.indexUnit;r.addCaster({p:rt,cls:672043,vs:wt,fs:pe,material:!0,setup(o){t.uniform1i(t.getUniformLocation(o,"u_instances"),0),t.uniform1i(t.getUniformLocation(o,"u_index"),a),t.uniform1i(t.getUniformLocation(o,"u_materials"),3)}})}if(r&&s){let a=s.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:at,cls:20779,vs:a,fs:pe,material:!0,setup(o){t.uniform1i(t.getUniformLocation(o,"u_materials"),3),s.glProgram(o)}})}if(r&&s&&c){let a=c.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),o=pe.split(c.stages.draw.glslFrom).join(c.stages.draw.glslTo);r.addCaster({p:lt,cls:90411,vs:a,fs:o,material:!0,setup(i){t.uniform1i(t.getUniformLocation(i,"u_materials"),3),c.glProgram(i)}})}let P=null,D=a=>a===e.mode?e.main:P.main,I=a=>a===e.mode?e.setPipeline:P.setPipeline,X=a=>{t.useProgram(a);let o=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",se],["t_mr",se+1],["t_normal",se+2],["t_occlusion",se+3],["t_emissive",se+4],["t_env",be],["t_lut",xe],["u_prev_xf",31]];for(let[i,d]of o)t.uniform1i(t.getUniformLocation(a,i),d);r?.glProgram(a),R?.glProgram(a)};ae?.lit({source(a,o,i){let d=Ee({mask:!1,blend:!1},r?.glsl),h=R?R.glsl(d):d;return Te(Y?Y.glsl(h):h,a,o).replace("GLSL_STRUCTS",`#define HDR ${i?1:0}
`+e.structs+_e)},program(a){X(a),Y?.glProgram(a),U.invalidate(),L(F??S)}});let q=new Map,ee=async a=>{let o=(e.frame.u32[e.frame.desc+0>>>2]&2)!==0,i=a.flatMap(f=>{let $=q.get(f);return q.delete(f),!$||o&&(f&63)<16&&(f&1)===0?[]:$.state.first?[{...$,prog:$.state.first,late:!1},{...$,late:!0}]:[{...$,late:!0}]});if(i.length===0)return;let d=Ze(e,"main"),h=Ke(e,d,!0),w=t.createBuffer(),p=[!1,!0].map(f=>je(e,w,f));t.bindBuffer(t.ARRAY_BUFFER,w),t.bufferData(t.ARRAY_BUFFER,1024,t.STATIC_DRAW),U.bindVertexArray(e.emptyVao),await e.firstDraws(i.map(f=>()=>{U.bindFramebuffer(h.fb),t.drawBuffers(d.map(($,J)=>J===0||(f.state.outputs??0)>>J&1?t.COLOR_ATTACHMENT0+J:t.NONE)),U.viewport(0,0,4,4),U.depth(!0),U.depthFunc(f.late&&f.state.first?t.EQUAL:t.GREATER),U.depthMask(!f.late||f.state.depthWrite),U.cull(f.state.cull),U.blend(f.state.blend),U.coverage(f.state.a2c===!0),t.colorMask(f.late,f.late,f.late,f.late),U.useProgram(f.prog);for(let $ of[0,1,2])t.bindBufferBase(t.UNIFORM_BUFFER,$,w);U.bindVertexArray(f.v.meshless?e.emptyVao:p[f.v.skinned?1:0]),t.drawArraysInstanced(f.v.meshless?.strip?t.TRIANGLE_STRIP:t.TRIANGLES,0,3,1)}),()=>{h.free();for(let f of p)t.deleteVertexArray(f);t.deleteBuffer(w)})},b=(a,o,i,d,h)=>{let w=D(a);e.meshTable();let p=`#define HDR ${w.hdr?1:0}
#define ALPHA_BLEND`,f=[],$=i.map(v=>{let u=R?R.glsl(v.glsl.fs):v.glsl.fs,G=h>0?x.glsl(u,h):u;f.push(gt(u,G));let B=Ne(v)&&N?N.glsl(G):G;return!v.meshless&&Y?Y.glsl(B):B}),J=i.map((v,u)=>w.samples>1&&!v.meshless?vt($[u]):null),ye=i.map(v=>T>0&&!v.blend&&!v.meshless),ge=i.map(v=>H>0&&!v.blend),Re=i.map(v=>j!==void 0&&!v.blend),Ue=(v,u)=>v.depthFirst===!0&&w.samples===1&&!f[u],Ge=(v,u)=>{let G=ye[u]?Tt(J[u]??$[u],T):J[u]??$[u],B=ge[u]?y.shaders.glslVs(v.glsl.vs):v.glsl.vs,z=ge[u]?y.shaders.glslFs(G,H):G,oe=Re[u]?j.glsl(z,!!v.meshless):z;return[(Ue(v,u)?_t(B):B).replace("GLSL_STRUCTS",e.structs+_e),oe.replace("GLSL_STRUCTS",e.structs+_e).replace("#define ALPHA_BLEND",p)]},te=i.map(Ge),ve=i.flatMap((v,u)=>Ue(v,u)?[u]:[]),Ae=[...te,...ve.map(v=>[te[v][0],pt(te[v][1])])],Pe=v=>{v.forEach((u,G)=>{let B=G<te.length?G:ve[G-te.length],z=i[B];if(t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Frame"),0),t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Draw"),1),t.uniformBlockBinding(u,t.getUniformBlockIndex(u,"Lighting"),2),X(u),h>0&&x.fluid?.glProgram(u),Ne(z)&&N?.glProgram(u),z.meshless||Y?.glProgram(u),!z.skinned&&!z.foliage&&!z.terrain&&l?.glProgram(u),z.crowd?c?.glProgram(u):z.skinned&&s?.glProgram(u),z.foliage&&n?.glProgram(u),z.terrain&&ie?.glProgram(u),G!==B)return;let oe=ve.indexOf(B),he=oe<0?void 0:v[te.length+oe],Le={cull:z.cull==="back",blend:z.blend,depthWrite:z.depthWrite&&!he,...he?{first:he}:{},a2c:J[B]!==null,outputs:(ye[B]?1<<T:0)|(ge[B]?1<<H:0)|(Re[B]?3<<j.slot:0)};I(a)(o[B],u,Le,Fe(z)),a===e.mode&&q.set(o[B],{prog:u,v:z,state:Le})}),U.invalidate(),L(F??S)};if(!d?.async){Pe(Ae.map(([v,u])=>e.compile(v,u)));return}return e.compileAsync(Ae).then(Pe)},C;return{get use(){return C},addPipelines(a,o,i){let d=nt(a,o,x);if(i?.lazy){if(!C){let p=C=new ut({get mode(){return e.mode},build:b,classOf:Fe,crowd:c!==void 0,firstDraws:ee});e.addVariant(f=>(P=f,p.variant()))}C.add(d);return}let h=ke(d.map(p=>b(e.mode,p.ids,p.vs,i,p.k))),w=e.addVariant(p=>(P=p,ke(d.map(f=>b(e.mode^1,f.ids,f.vs,i,f.k)))));return h instanceof Promise||w instanceof Promise?Promise.all([h,w]).then(()=>{}):void 0},createEnvironment(a,o,i,d){let h=0;for(let f=0;f<o.mipCount;f++)h+=24*Math.max(1,o.cubeSize>>f)**2;let w=f=>k(o.cubeSize,o.mipCount,g(f)),p={cube:V?.on&&d?null:w(a),lut:A(o.lutSize,g(a),h),again:V?d:void 0,make:w};return M.set(i,p),{destroy:()=>{M.get(i)===p&&M.delete(i),F===p&&L(S),p.gone=!0,t.deleteTexture(p.cube),t.deleteTexture(p.lut)}}},beginFrame(a,o){let i=(a!==0?M.get(a):void 0)??S;i!==F&&L(i),l?.glBind(o)},createMaterial(a,o,i,d=0){O(a,o,i,d);let h=e.matTex[i];return{destroy:()=>{e.matTex[i]===h&&(e.matTex[i]=void 0,e.matSmp[i]=void 0,e.materialLive[i]=0)}}}}}var K=(...e)=>"",Be=(...e)=>Me===null?"":Me(...e),Q=(...e)=>Ee===null?"":Ee(...e),Ve=(...e)=>Te===null?"":Te(...e),Z=(e,r,s)=>{if(e!==""&&!e.includes(r))throw new Error("render-pbr: the draw uniform line is missing ("+r+")");return e.replace(r,s)},Ie=19799,Rt=5;function Ut(e,r){let s=[],l=e?.wgsl,n=e?.glsl,c=r?.wgsl,T=r?.glsl;for(let x=0;x<8;x++){let y=(x&1)===1,R=(x&2)===2,N=(x&4)===4;s.push({wgsl:K({mask:R,blend:!1},l,void 0,c),glsl:{vs:Be(y,T),fs:Q({mask:R,blend:!1},n,T)},indexed:y,cull:N?"none":"back",blend:!1,depthWrite:!0})}for(let x of[!1,!0])for(let y of[!1,!0])s.push({wgsl:K({mask:!1,blend:!0},l,void 0,c),glsl:{vs:Be(y,T),fs:Q({mask:!1,blend:!0},n,T)},indexed:y,cull:x?"none":"back",blend:!0,depthWrite:!1});return s}var At=[18,20,46,48,50,52];function Pt(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([s,l,n])=>({wgsl:K({mask:s,blend:l},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:Q({mask:s,blend:l},r?.glsl)},indexed:!1,cull:n?"none":"back",blend:l,depthWrite:!l,skinned:!0}))}function Lt(e,r){let s=e.stages,l=s.draw;return[!1,!0].map(n=>({wgsl:Z(K({mask:n,blend:!1},r?.wgsl,s.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:s.pbrGlslVs,fs:Z(Q({mask:n,blend:!1},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function Nt(e,r){let s=e.stages,l=s.draw;return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([n,c])=>({wgsl:Z(K({mask:n,blend:!1,leaf:c==="none"},r?.wgsl,s.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:s.pbrGlslVs,fs:Z(Q({mask:n,blend:!1,leaf:c==="none"},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:c,blend:!1,depthWrite:!0,foliage:!0,...n?{depthFirst:!0}:{}}))}function kt(e,r){let s=e.stages,l=s.draw,n=s.impostor;return{wgsl:Z(K({mask:!0,blend:!1},r?.wgsl,s.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:Ve(Z(Q({mask:!0,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry}}}function Ft(e,r){let s=e.stages,l=s.draw,n=s.grass;return{wgsl:Z(K({mask:!1,blend:!1},r?.wgsl,s.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:Ve(Z(Q({mask:!1,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry,strip:!0}}}var St=(e,r)=>{let s={mask:!1,blend:!1};return e.variant(K(s,r?.wgsl,e.stages),Q(s,r?.glsl))};function Mt(e){Dt(e.render);let r=performance.now(),s=Ut(e.render.ext?.shadow,e.render.ext?.lightmap),l=e.render.seam,n=e.options?.pipelines==="sync",c=!n&&(!l||!("parallelCompile"in l)||l.parallelCompile),T=e.render.ext?.anim,x=T?Pt(T,e.render.ext?.shadow):[],y=e.render.ext?.crowd,R=y&&T?Lt(y,e.render.ext?.shadow):[],N=e.render.ext?.foliage,Y=e.options?.pipelines==="once",V=N?Nt(N,e.render.ext?.shadow).map(m=>Y?{...m,depthFirst:!1}:m):[],j=N?[kt(N,e.render.ext?.shadow),Ft(N,e.render.ext?.shadow)]:[],ae=e.render.ext?.terrain,ie=c&&e.options?.pipelines!=="all",H={async:!n,lazy:ie},t=Promise.all([...ae?[e.render.addPipelines(54,[St(ae,e.render.ext?.shadow)],H)]:[],e.render.addPipelines(4,s,H),...x.map((m,_)=>e.render.addPipelines(At[_],[m],H)),...R.map((m,_)=>e.render.addPipelines(36+2*_,[m],H)),...V.map((m,_)=>e.render.addPipelines(26+2*_,[m],H)),...j.map((m,_)=>e.render.addPipelines(32+2*_,[m],H))]).then(()=>{let m=e.render.ext?.pbr?.use;if(m){m.changed=()=>e.report?.("render-pbr.pipelines",{...m.stats}),m.changed();return}e.report?.("render-pbr.pipelines",{count:(s.length+x.length+R.length+V.length)*(1+(e.render.ext?.hooks?.count??0))+j.length+(ae?1:0),ms:+(performance.now()-r).toFixed(1),async:c})});e.addLoader({kind:13,async load(m,_,O){let g=new Uint8Array(await(await e.fetchBytes(m,_)).arrayBuffer()),E=new DataView(g.buffer,g.byteOffset,g.byteLength),k=g.byteLength>=8&&E.getUint16(0,!0)===Ie,A=k?E.getUint16(2,!0):0,M=k?E.getUint32(4,!0):0;if(!k||A!==1||M<184||M>g.byteLength)throw{assetError:4};let F=g.subarray(0,M),L=e.render.ext?.pbr;if(!L)return{resource:{destroy(){}},residentKib:0,meta:F};let S=8,P={cubeSize:E.getUint32(S+148,!0),mipCount:E.getUint32(S+152,!0),lutSize:E.getUint32(S+156,!0)},D=E.getUint32(S+160,!0);if(P.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:F};let I=He(P);if(P.cubeSize===0||P.cubeSize>2048||P.mipCount>12||P.cubeSize>>P.mipCount-1===0||P.lutSize===0||P.lutSize>1024||D<M||(D&1)!==0||D+I>g.byteLength)throw{assetError:4};let X=async()=>new Uint8Array(await(await e.fetchBytes(m,new AbortController().signal)).arrayBuffer()).subarray(D,D+I);return{resource:L.createEnvironment(g.subarray(D,D+I),P,O,X),residentKib:Math.ceil(I/1024),meta:F}}});let U=(m,_,O,g)=>{let E=[],k=0;for(let A=0;A<Rt;A++){if(!(g&1<<A)){E.push(null);continue}if(O+8*(k+1)>m.byteLength)throw{assetError:4};E.push(_.getBigUint64(O+8*k++,!0))}return E},W={pending:0,swapped:0,failed:0},le=()=>e.report?.("render-pbr.textures",{...W}),ne=(m,_,O,g,E,k,A)=>{let M=new Float32Array(m.buffer.slice(m.byteOffset+O,m.byteOffset+g)),F=U(m,_,E,k),L=M.slice();for(let b=0;b<4;b++)L[b]*=_.getFloat32(g+16+4*b,!0);let S=_.getUint32(g+4,!0);if(k&16){let b=S&2?_.getUint32(g+8,!0):0,C=2**-(b>>>24)/255;for(let a=0;a<3;a++)L[4+a]*=(b>>>8*a&255)*C}if(k&2&&S&2){let b=_.getUint32(g+12,!0);L[9]*=(b&255)/255,L[8]*=(b>>>8&255)/255}_.getUint32(O+48+12,!0)&1&&(L[3]=1);let P=new AbortController,D=[],I=0;for(let b of F){if(b===null){D.push(Promise.resolve(null));continue}I+=e.depResidentKib?.(b)??0,D.push(e.loadDep(b,P.signal,{low:!0,stream:!0}))}let X=e.render.createMaterial(L,[null,null,null,null,null],A),q=!1,ee=[];return W.pending++,le(),Promise.allSettled(D).then(b=>{W.pending--;let C=[],a=null;for(let i of b)i.status==="fulfilled"?i.value&&C.push(i.value.resource):a??=i.reason;if(q||a!==null){for(let i of C)i.destroy();if(!q){W.failed++;let i=a?.assetError!==void 0?`asset error ${a.assetError}`:String(a);console.warn(`weft: material ${A}: a texture did not load (${i}); it stays in its average colour`)}le();return}let o=b.map(i=>{let d=i.value;return d?d.inner??d.resource:null});try{X=e.render.createMaterial(M,o,A,S>>>8&255),ee=C,W.swapped++}catch(i){for(let d of C)d.destroy();W.failed++,console.warn(`weft: material ${A}: ${String(i)}`)}le()}),{resource:{destroy:()=>{q=!0,P.abort(),X.destroy();for(let b of ee)b.destroy()}},residentKib:I}};return e.addLoader({kind:3,gpuKind:"material",async load(m,_,O){let g=new Uint8Array(await(await e.fetchBytes(m,_)).arrayBuffer()),E=new DataView(g.buffer,g.byteOffset,g.byteLength),k=8,A=k+96,M=A+0,F=A+32;if(g.byteLength<F||E.getUint16(0,!0)!==Ie||E.getUint32(4,!0)!==g.byteLength)throw{assetError:4};let L=E.getUint32(M,!0),S=e.render.ext?.pbr?.use?.material(E.getUint32(k+48+12,!0),m.artifact);if((E.getUint32(A+4,!0)&1)!==0){let a=ne(g,E,k,A,F,L,O);try{if(await S,_.aborted)throw _.reason??new Error("aborted")}catch(o){throw a.resource.destroy(),o}return a}let P=U(g,E,F,L).map(a=>a===null?null:e.loadDep(a,_,{stream:!0})),D=await Promise.allSettled(P.map(a=>a??Promise.resolve(null))),I=[],X=null;for(let a of D)a.status==="fulfilled"?a.value&&I.push(a.value.resource):X??=a.reason;try{await S}catch(a){X??=a}if(X!==null||_.aborted){for(let a of I)a.destroy();throw X??_.reason??new Error("aborted")}let q=D.map(a=>{let o=a.value;return o?o.inner??o.resource:null}),ee=new Float32Array(g.buffer.slice(g.byteOffset+k,g.byteOffset+A)),b;try{b=e.render.createMaterial(ee,q,O,E.getUint32(A+4,!0)>>>8&255)}catch(a){for(let o of I)o.destroy();throw a}let C=D.reduce((a,o)=>a+(o.value?.residentKib??0),0);return{resource:{destroy:()=>{b.destroy();for(let a of I)a.destroy()}},residentKib:C}}}),t}function Dt(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let s=e.ext.ssao?.slot??0,l=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?null(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,s,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain):yt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,s,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain)}var Bt=969017242;export{At as SKINNED_IDS,Bt as abi,Dt as attachPbrGpu,Mt as installWorker,Lt as pbrCrowdVariants,Nt as pbrFoliageVariants,Ft as pbrGrassVariant,kt as pbrImpostorVariant,Pt as pbrSkinnedVariants,Ut as pbrVariants};
