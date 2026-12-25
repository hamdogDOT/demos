var ht=e=>{let r=e.lutSize*e.lutSize*4;for(let i=0;i<e.mipCount;i++)r+=6*Math.max(1,e.cubeSize>>i)**2*8;return r},xt=`
struct LightingBlock {
  @align(16) sun_dir_intensity: vec4<f32>,
  @align(16) sun_color_count: vec4<f32>,
  @align(16) light_pos_range: array<vec4<f32>, 4>,
  @align(16) light_color_intensity: array<vec4<f32>, 4>,
  @align(16) light_dir_inner: array<vec4<f32>, 4>,
  @align(16) light_outer_type: array<vec4<f32>, 4>,
  @align(16) sh: array<vec4<f32>, 9>,
  @align(16) exposure_flags: vec4<f32>,
  @align(16) ibl: vec4<f32>,
  @align(16) ibl_reserved: vec4<f32>,
  @align(16) bloom: vec4<f32>,
  @align(16) grade: vec4<f32>,
}

`,xe=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,ye=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,yt=`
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

`,wt=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,Et=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,Tt=256,it=1024;var Pt=48,Lt=256,tr=1<<20,rr=it*32,ar=it*4,ir=Lt*Pt,kt=`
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
`,zt=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,st=(e,r,i)=>`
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
  ${e}shape = ${i("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,Ut=`
fn fog_share(p: vec3<f32>) -> f32 {${st("let ","let ",(e,r,i)=>`select(${r}, ${e}, ${i})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Nt=`
float fog_share(vec3 p) {${st("float ","vec3 ",(e,r,i)=>`${i} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Ee="sh9_irradiance(N) / PI * occlusion";function ce(e,r,i,o){return`
const ALPHA_BLEND = ${e.blend};
// B2a: true when the main pass is the rgba16float HDR target (unit render-post): linear colour x
// exposure out, the post pass tonemaps. Set per pipeline (constants), one shader string.
override HDR: bool = false;
const PI = 3.14159265;

@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<storage, read> instances: array<Transform>;
@group(0) @binding(2) var<storage, read> indices: array<u32>;
@group(0) @binding(3) var<uniform> lighting: LightingBlock;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(0) @binding(6) var t_env: texture_cube<f32>;
@group(0) @binding(7) var t_lut: texture_2d<f32>;
@group(0) @binding(8) var env_samp: sampler;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
@group(1) @binding(2) var t_mr: texture_2d<f32>;
@group(1) @binding(3) var t_normal: texture_2d<f32>;
@group(1) @binding(4) var t_occlusion: texture_2d<f32>;
@group(1) @binding(5) var t_emissive: texture_2d<f32>;
@group(2) @binding(0) var<uniform> dh: DrawHeader;
${r?r.decl+r.fn:""}${o?o.decl+o.fn:""}
fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn oct_decode(e: vec2<f32>) -> vec3<f32> {
  var n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) { n = vec3((1.0 - abs(e.yx)) * select(vec2(-1.0), vec2(1.0), e >= vec2(0.0)), n.z); }
  return normalize(n);
}

fn d_ggx(NoH: f32, a: f32) -> f32 {
  let a2 = a * a;
  let f = (NoH * a2 - NoH) * NoH + 1.0;
  return a2 / (PI * f * f);
}

fn v_smith_ggx_correlated(NoV: f32, NoL: f32, a: f32) -> f32 {
  let a2 = a * a;
  let gv = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
  let gl = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
  return 0.5 / (gv + gl);
}

fn f_schlick(f0: vec3<f32>, VoH: f32) -> vec3<f32> {
  return f0 + (vec3(1.0) - f0) * pow(1.0 - VoH, 5.0);
}

${kt}
fn sh9_irradiance(n: vec3<f32>) -> vec3<f32> {
  var e = lighting.sh[0].xyz * 0.282095;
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

${zt}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${o?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${o?.vsOut??""}
}

// Field by field, never the whole struct at once: Adreno 8xx WebGPU (Chrome 158) reads a whole
// Transform from storage wrong and every static mesh vanished (tools/test/shell/transform_load.test.mjs).
fn load_xf(i: u32) -> Transform {
  var t: Transform;
  t.pos = instances[i].pos;
  t.scale = instances[i].scale;
  t.rot = instances[i].rot;
  return t;
}

fn shade(v: VbIn, t: Transform) -> VsOut {
  let m = meshes[dh.user0];
  let local = (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * t.scale;
  var o: VsOut;
  o.world = qrot(t.rot, local) + t.pos;
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.n = qrot(t.rot, oct_decode(v.nt.xy));
  // pos.w (unorm16): bit 15 = tangent sign, bits 0-14 = cook-time vertex occlusion (0 = open)
  let neg = step(0.5, v.pos.w);
  o.t = vec4(qrot(t.rot, oct_decode(v.nt.zw)), 1.0 - 2.0 * neg);
  o.ao = 1.0 - (v.pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  o.uv = v.uv;${o?.vs??""}
  return o;
}

@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }

@vertex
fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }
${i??""}

fn uv_transform(uv: vec2<f32>, p: MaterialParams) -> vec2<f32> {
  let s = uv * p.uv_offset_scale.zw;
  let c = cos(p.alpha_uv.y);
  let sn = sin(p.alpha_uv.y);
  return p.uv_offset_scale.xy + vec2(c * s.x + sn * s.y, -sn * s.x + c * s.y);
}

fn brdf(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, a: f32) -> vec3<f32> {
  let H = normalize(V + L);
  let NoV = max(dot(N, V), 1e-4);
  let NoL = clamp(dot(N, L), 0.0, 1.0);
  let NoH = clamp(dot(N, H), 0.0, 1.0);
  let LoH = clamp(dot(L, H), 0.0, 1.0);
  let spec = d_ggx(NoH, a) * v_smith_ggx_correlated(NoV, NoL, a) * f_schlick(f0, LoH);
  return (diffuse / PI + spec) * NoL;
}

${Ut}
// M4-C7b: the lighting of fs_pbr (the sun, up to 4 punctual lights, the diffuse [ambient] the
// caller made, specular IBL), shared with other fragment stages. Same arithmetic and order as before.
fn pbr_light(world: vec3<f32>, N: vec3<f32>, Ng: vec3<f32>, V: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, rough: f32, occlusion: f32, ambient: vec3<f32>) -> vec3<f32> {
  let a = rough * rough;
  var color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?`${r.sun??""} * shadow_factor(world, Ng)`:""};
  let count = u32(lighting.sun_color_count.w);
  for (var k = 0u; k < min(count, 4u); k++) {
    let lv = lighting.light_pos_range[k].xyz - world;
    let d2 = max(dot(lv, lv), 1e-8);
    let L = lv * inverseSqrt(d2);
    let range = lighting.light_pos_range[k].w;
    var att = 1.0 / d2;
    if (range > 0.0) {
      let r = d2 / (range * range);
      let w = clamp(1.0 - r * r, 0.0, 1.0);
      att = w / d2; // KHR_lights_punctual recommended window (not squared)
    }
    if (lighting.light_outer_type[k].y > 0.5) {
      let cosOuter = lighting.light_outer_type[k].x;
      let scale = 1.0 / max(0.001, lighting.light_dir_inner[k].w - cosOuter);
      let s = clamp(dot(-L, normalize(lighting.light_dir_inner[k].xyz)) * scale - cosOuter * scale, 0.0, 1.0);
      att *= s * s;
    }
    color += brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;
  }
  color += ambient;
  // Specular IBL (B2a; split sum, Karis 2013): the cook's GGX-prefiltered cube at lod = roughness x
  // max lod and its BRDF LUT (scale, bias). ibl = (strength, max lod, bound 1/0, env gpu_id); with
  // no environment a black cube is bound and ibl is zero. Explicit lods: no derivatives needed.
  let NoV = clamp(dot(N, V), 0.0, 1.0);
  let lut = textureSampleLevel(t_lut, env_samp, vec2(NoV, rough), 0.0).rg;
  let prefiltered = textureSampleLevel(t_env, env_samp, reflect(-V, N), rough * lighting.ibl.y).rgb;
  // Roughness-dependent Fresnel and multiple scattering (Fdez-Aguera 2019; the reference renderer's form).
  let k_s = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - NoV, 5.0);
  let fss = k_s * lut.x + lut.y;
  let ems = 1.0 - (lut.x + lut.y);
  let f_avg = f0 + (vec3(1.0) - f0) / 21.0;
  let fms = ems * fss * f_avg / max(vec3(1.0) - f_avg * ems, vec3(1e-4)); // f0 = 1 with the black LUT: 0 / 0 without the floor
  color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);
  return color;
}

@fragment
fn fs_pbr(i: VsOut, @builtin(front_facing) front: bool) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];
  let uv = uv_transform(i.uv, p);
  let base = p.base_color * textureSample(t_base, samp, uv);
  ${e.mask?"if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth":""}
  let mr = textureSample(t_mr, samp, uv);
  let metallic = clamp(p.mrno.x * mr.b, 0.0, 1.0);
  let rough = clamp(p.mrno.y * mr.g, 0.045, 1.0);
  let tex_occ = 1.0 + p.mrno.w * (textureSample(t_occlusion, samp, uv).r - 1.0);
  let occlusion = tex_occ * i.ao;
  var tn = textureSample(t_normal, samp, uv).xyz * 2.0 - vec3(1.0);
  tn = vec3(tn.xy * p.mrno.z, tn.z);
  var N = normalize(i.n);
${e.leaf?"":`  if (!front) { N = -N; }
`}${r?`  let Ng = N;
`:""}  let tp = i.t.xyz - N * dot(N, i.t.xyz);
  let tl = length(tp);
  let T = select(vec3(1.0, 0.0, 0.0), tp / max(tl, 1e-6), tl > 1e-4);
  let B = cross(N, T) * i.t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  let V = normalize(frame.camera_pos - i.world);
  let diffuse = base.rgb * (1.0 - metallic);
  let f0 = mix(vec3(0.04), base.rgb, metallic);
  var color = pbr_light(i.world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${o?o.ambient(Ee):Ee});
  color += p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  let unlit = (bitcast<u32>(p.alpha_uv.w) & 8u) != 0u;
  if (unlit) { color = base.rgb; }
  var alpha = select(1.0, base.a, ALPHA_BLEND);
  // demo D2 thin glass (cook flag 16, KHR_materials_transmission): Schlick Fresnel raises the opacity at
  // grazing angles (the glass reflects there; straight-alpha blending would dim the reflection by alpha)
  if (ALPHA_BLEND && (bitcast<u32>(p.alpha_uv.w) & 16u) != 0u) {
    let fv = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    alpha = alpha + (1.0 - alpha) * (0.04 + 0.96 * fv);
  }
  // M4-V1a-1 fog: mixed before exposure as fog_color / exposure (= after exposure, Bevy)
  let fog_f = fog_share(i.world);
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_f);
  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }
  let out = srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0)));
  return vec4(out, alpha);
}
`}var St="int ii = gl_InstanceID + int(dh.x);",nt=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function Je(e,r){return`#version 300 es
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
  ${e?nt:St}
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
}`}var Te=256;function de(e,r,i){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${e.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${i?i.decl+i.fn:""}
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
${i?.fsIn??""}out vec4 o;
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
${Nt}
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
  vec3 k_s = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - NoV, 5.0);
  vec3 fss = k_s * lut.x + lut.y;
  float ems = 1.0 - (lut.x + lut.y);
  vec3 f_avg = f0 + (vec3(1.0) - f0) / 21.0;
  vec3 fms = ems * fss * f_avg / max(vec3(1.0) - f_avg * ems, vec3(1e-4)); // f0 = 1 with the black LUT: 0 / 0 without the floor
  color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);
  return color;
}

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${Te}) * 6 + k, m / ${Te}), 0); }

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
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${i?i.ambient(Ee):Ee});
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
}`}var Pe="if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth",Le="if (base.a < alphaUv.x) discard;",lt=(e,r)=>r.split("discard").length>e.split("discard").length;function Rt(e){return e.includes(Pe)?K(e.replace(Pe,"let cov = select((base.a - p.alpha_uv.x) / max(fwidth(base.a), 1e-4) + 0.5, 1.0, p.alpha_uv.x <= 0.0); // review I2: cutoff 0 = OPAQUE (pipeline 30)"),"var alpha = select(1.0, base.a, ALPHA_BLEND);","var alpha = cov;","coverage"):null}function At(e){return e.includes(Le)?K(e.replace(Le,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}var ot="render-pbr: no alpha test";function Ft(e){let r=e.indexOf(Pe),i=e.lastIndexOf("  let p = materials[dh.user1];",r);if(r<0)throw new Error(ot);return K(e,`struct VsOut {
  @builtin`,`struct VsOut {
  @invariant @builtin`,"first")+`
@fragment
fn fs_first(i: VsOut) {
`+e.slice(i,r)+Pe+`
}
`}function Mt(e){let r=e.indexOf(Le);if(r<0)throw new Error(ot);return e.slice(0,r)+Le+`
}`}var Dt=e=>K(e,`
void main() {`,`
invariant gl_Position;
void main() {`,"first");function K(e,r,i,o="ssao"){let s=e.indexOf(r);if(s<0||e.indexOf(r,s+1)>=0)throw new Error("render-pbr: "+o+" anchor "+r.slice(0,40));return e.slice(0,s)+i+e.slice(s+r.length)}var Ze=`fn cov_mask(c: f32, fc: vec2<f32>) -> u32 {
  let r = (u32(fc.x) & 1u) + 2u * (u32(fc.y) & 1u);
  let n = u32(clamp(floor(c * 4.0 + (f32((0x1320u >> (r * 4u)) & 15u) + 0.5) * 0.25), 0.0, 4.0));
  let m = (1u << n) - 1u;
  return ((m << r) | (m >> (4u - r))) & 15u;
}
`,et=`  let cov_m = cov_mask(cov, i.pos.xy);
`;function Bt(e){let r="mask";if(e.includes("struct FsSsao {")){let o=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\(\d+\) s: vec4<f32>(?= \})/.exec(e)?.[0]??"struct FsSsao { c, s }",s=K(e,o,o+", @builtin(sample_mask) m: u32",r);return s=K(s,"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }",et+"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn, cov_m); }",r),s=K(s,"  return FsSsao(vec4(out, alpha), sn);","  return FsSsao(vec4(out, alpha), sn, cov_m);",r),Ze+s}let i=K(e,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsCov {
  let p = materials[dh.user1];`,r);return i=K(i,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",et+"  if (HDR) { return FsCov(vec4(color * lighting.exposure_flags.x, alpha), cov_m); }",r),i=K(i,"  return vec4(out, alpha);","  return FsCov(vec4(out, alpha), cov_m);",r),`struct FsCov { @location(0) c: vec4<f32>, @builtin(sample_mask) m: u32 }
`+Ze+i}var Oe=`  color += ambient;
`,ct=`  ssao_ind = color;
`+Oe,ut=` * occlusion);
  return color;`,ft=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function Vt(e,r){let i=K(K(e,Oe,ct),ut,ft);return i=K(i,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsSsao {
  let p = materials[dh.user1];`),i=K(i,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",`  let sn = vec4(N * 0.5 + 0.5, select(clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0), 0.0, unlit));
  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }`),i=K(i,"  return vec4(out, alpha);","  return FsSsao(vec4(out, alpha), sn);"),`struct FsSsao { @location(0) c: vec4<f32>, @location(${r}) s: vec4<f32> }
var<private> ssao_ind: vec3<f32>;
const SSAO_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
`+i}function Ct(e,r){let i=K(K(e,Oe,ct),ut,ft);return i=K(i,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),K(i,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function He(e,r,i){let o=e.indexOf("in vec3 v_world;"),s=e.indexOf("out vec4 o;"),u=e.indexOf(`
void main() {`);if(o<0||s<o||u<s)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,o)+r+e.slice(s,u)+`
`+i}var Re=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<storage, read> instances: array<Transform>;
@group(0) @binding(2) var<storage, read> casters: array<u32>;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
@group(2) @binding(0) var<uniform> dh: DrawHeader;
struct McIn { @location(0) pos: vec4<f32>, @location(2) uv: vec2<f32>, }
struct McOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, }

fn mc_qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_mask_caster(v: McIn, @builtin(instance_index) ii: u32) -> McOut {
  let i = casters[ii]; // M4-Q format batch 2: first_instance is in instance_index
  // field by field (render-shadow's caster: Adreno reads a whole Transform from storage wrong)
  let pos = instances[i].pos;
  let sc = instances[i].scale;
  let rot = instances[i].rot;
  let m = meshes[dh.user0];
  let local = (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * sc;
  var o: McOut;
  o.pos = frame.view_proj * vec4(mc_qrot(rot, local) + pos, 1.0);
  o.pos.z = max(o.pos.z, -1e6 * abs(o.pos.w - 1.0)); // units/shadow/shaders.ts: the sun's views only
  o.uv = v.uv;
  return o;
}

@fragment
fn fs_mask_caster(i: McOut) {
  let p = materials[dh.user1];
  let s = i.uv * p.uv_offset_scale.zw;
  let c = cos(p.alpha_uv.y);
  let sn = sin(p.alpha_uv.y);
  let uv = p.uv_offset_scale.xy + vec2(c * s.x + sn * s.y, -sn * s.x + c * s.y);
  if (p.base_color.a * textureSample(t_base, samp, uv).a < p.alpha_uv.x) { discard; }
}
`,It=`#version 300 es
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
  ${nt.replace("dh.x","u_first")}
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
}`,Ae=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${Te}) * 6 + k, m / ${Te}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,tt=xt+xe+ye,Fe=yt+wt+Et,ie=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],Be=16,Ve=58,Ce=19,dt=42,gt=44,rt=["repeat","clamp-to-edge","mirror-repeat","repeat"],he=4,Me=9,De=10;function mt(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var pt=[[255,255,255,255],[128,128,255,255]],Ie=e=>!e.skinned&&!e.meshless;function vt(e,r,i){let o=[{ids:r.map((s,u)=>e+u),vs:[...r],k:0}];for(let s=1;s<=(i?.count??0);s++)o.push({ids:r.flatMap((u,b)=>u.meshless||u.terrain?[]:[e+b|s<<6]),vs:r.filter(u=>!u.meshless&&!u.terrain),k:s});return o}var ke=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,bt=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,Ot=5,Ht=300;function $e(e,r,i,o,s){if(clearTimeout(e.timer),!(!e.again||e.gone))if(r.on){let u=e.cube;e.cube=null,s(),u!==null&&o(u)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(u=>{!e.gone&&!r.on&&(e.cube=i(u),s()),e.waited=0}).catch(u=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",u),e.waited=Math.min(e.waited?e.waited*2:Ot,Ht),!e.gone&&!r.on&&(e.timer=setTimeout(()=>$e(e,r,i,o,s),e.waited*1e3))}).finally(()=>{e.busy=!1}))}function $t(e,r,i,o,s,u,b=0,_,S,H,X,Y,$,le,ge,se){let te=S?.prevView?S.velocity:0,t=e.device,R=GPUShaderStage.FRAGMENT,A=GPUShaderStage.VERTEX,y=t.createBuffer({size:e.caps.maxMaterials*96,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),L=t.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),I=t.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:R,sampler:{type:"filtering"}},...[1,2,3,4,5].map(l=>({binding:l,visibility:l===1?A|R:R,texture:{sampleType:"float"}}))]}),w=pt.map(l=>{let f=t.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return t.queue.writeTexture({texture:f},new Uint8Array(l),{bytesPerRow:4},[1,1]),f.createView()}),k=new Map([[0,L]]),q=l=>{let f=k.get(l);if(f===void 0){let m=(l&48)===0&&l>>>6!==1;f=t.createSampler({addressModeU:rt[l&3],addressModeV:rt[l>>>2&3],magFilter:l&16?"nearest":"linear",minFilter:l&32?"nearest":"linear",mipmapFilter:l>>>6===1?"nearest":"linear",lodMaxClamp:l>>>6===2?0:32,maxAnisotropy:m&&!(l>>>6)?4:1}),k.set(l,f)}return f},M=(l,f,m,E=0)=>{t.queue.writeBuffer(y,m*96,l);let W=f.map((T,G)=>{let v=T?e.texture(T)??T.raw:void 0;return v?v.createView():w[G===2?1:0]});e.matBinds[m]=t.createBindGroup({layout:I,entries:[{binding:0,resource:q(E)},...W.map((T,G)=>({binding:G+1,resource:T}))]}),e.materialLive[m]=1,e.dropBundles()};M(mt(),[null,null,null,null,null],0);let Q=t.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:A|R,buffer:{type:"uniform"}},{binding:1,visibility:A,buffer:{type:"read-only-storage"}},{binding:2,visibility:A,buffer:{type:"read-only-storage"}},{binding:3,visibility:A|R,buffer:{type:"uniform"}},{binding:4,visibility:A,buffer:{type:"read-only-storage"}},{binding:5,visibility:A|R,buffer:{type:"read-only-storage"}},{binding:6,visibility:R,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:R,texture:{sampleType:"float"}},{binding:8,visibility:R,sampler:{type:"filtering"}},...r?r.bglEntries():[],...i?[i.bglEntry()]:[],...o?[o.bglEntry()]:[],...s?[s.bglEntry()]:[],...s?.cull?[s.cull.listBglEntry()]:[],...u?u.bglEntries():[],...te>0?[{binding:18,visibility:A,texture:{sampleType:"unfilterable-float"}}]:[],...H?H.bglEntries():[],...X?X.bglEntries():[],...Y?Y.bglEntries():[],...se?se.bglEntries():[],..._?.fluid?_.fluid.bglEntries():[]]}),Z=t.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),D=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,B=(l,f,m)=>t.createBindGroup({layout:Q,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.store?.use()??e.instances}},{binding:2,resource:{buffer:e.index}},{binding:3,resource:{buffer:e.ring,offset:Tt,size:512}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:y}},{binding:6,resource:($&&($.on||l===null)?$.cube:l).createView({dimension:"cube"})},{binding:7,resource:f.createView()},{binding:8,resource:Z},...r?r.bindEntries():[],...i?[i.bindEntry()]:[],...o?[{binding:13,resource:o.view(m)}]:[],...s?[s.bindEntry()]:[],...s?.cull?[s.cull.listBindEntry()]:[],...u?u.bindEntries():[],...te>0?[{binding:18,resource:S.prevView}]:[],...H?H.bindEntries():[],...X?X.bindEntries():[],...Y?Y.bindEntries():[],...se?se.bindEntries():[],..._?.fluid?_.fluid.bindEntries():[]]}),z=null,F=()=>z??={cube:t.createTexture({size:[1,1,6],format:"rgba16float",usage:D,label:"env-none"}),lut:t.createTexture({size:[1,1],format:"rg16float",usage:D,label:"env-lut-none"}),binds:new Map},V=new Map,re=0,ee=0,ae=(l,f)=>{let m=(l!==0?V.get(l):void 0)??F(),E=m.binds.get(f);return E||m.binds.set(f,E=B(m.cube,m.lut,f)),E},x=()=>{for(let l of V.values())l.binds.clear();z?.binds.clear(),c.length!==0&&ve(ae(re,ee))};for(let l of[X,Y,_?.fluid])l&&(l.changed=x);e.store?.use(x),S&&(S.prevMoved=x);let a=null;s&&(s.moved=l=>{x(),l&&a?.()}),$&&($.changed=()=>{x();for(let l of V.values())$e(l,$,l.make,f=>f.destroy(),x)});let n=()=>ae(0,0),c=[],p=null,h=l=>l===e.mode?e.main:p.main,O=l=>l===e.mode?e.setPipeline:p.setPipeline,U=i?[...ie,i.vbLayout]:ie,j=o?[...ie,o.vbLayout]:ie;if(o?.onChange(x),r&&s){let l=t.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:A,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:A,buffer:{type:"read-only-storage"}},{binding:5,visibility:A|R,buffer:{type:"read-only-storage"}},s.bglEntry()]}),f=()=>t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:y}},s.bindEntry()]}),m=f();a=()=>{let T=f();r.rebind(Be,T),r.rebind(Ve,T)};let E=t.createPipelineLayout({bindGroupLayouts:[l,I,e.drawBgl]}),W=(T,G,v,g,C,N)=>{let P=t.createShaderModule({code:e.structs+xe+ye+g.wgsl,label:T});r.addCaster({p:G,cls:v,vb:C,material:!0,bind:m,desc:{label:T,layout:E,vertex:{module:P,entryPoint:g.vsEntry,buffers:N},fragment:{module:P,entryPoint:g.fsEntry,targets:[]}}})};W("foliage-caster",Be,806307,s.stages.caster,[0,1,2],ie),W("impostor-caster",Ve,7097769,s.stages.impostorCaster,[],[])}r&&se?.caster(r);let pe=r?.casterList?.();if(r&&pe){let l=t.createBindGroupLayout({label:"frame-mask-caster",entries:[{binding:0,visibility:A,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:A,buffer:{type:"read-only-storage"}},{binding:2,visibility:A,buffer:{type:"read-only-storage"}},{binding:4,visibility:A,buffer:{type:"read-only-storage"}},{binding:5,visibility:R,buffer:{type:"read-only-storage"}}]}),f=t.createShaderModule({code:e.structs+xe+ye+Re,label:"mask-caster"}),m=E=>t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:E}},{binding:2,resource:{buffer:pe}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:y}}]});r.addCaster({p:Ce,cls:672043,vb:[0,2],material:!0,bind:m(e.store?.use(E=>r.rebind(Ce,m(E)))??e.instances),desc:{label:"mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,I,e.drawBgl]}),vertex:{module:f,entryPoint:"vs_mask_caster",buffers:[ie[0],ie[2]]},fragment:{module:f,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&i){let l=t.createBindGroupLayout({label:"frame-skin-mask-caster",entries:[{binding:0,visibility:A,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:A,buffer:{type:"read-only-storage"}},{binding:5,visibility:R,buffer:{type:"read-only-storage"}},i.bglEntry()]}),f=i.stages,m=t.createShaderModule({code:e.structs+xe+ye+Re+f.maskCasterWgsl,label:"skin-mask-caster"});r.addCaster({p:dt,cls:20779,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:y}},i.bindEntry()]}),desc:{label:"skin-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,I,e.drawBgl]}),vertex:{module:m,entryPoint:f.maskCasterEntry,buffers:[ie[0],ie[2],i.vbLayout]},fragment:{module:m,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&i&&u){let l=t.createBindGroupLayout({label:"frame-crowd-mask-caster",entries:[{binding:0,visibility:A,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:A,buffer:{type:"read-only-storage"}},{binding:5,visibility:R,buffer:{type:"read-only-storage"}},...u.bglEntries()]}),f=u.stages,m=e.structs+xe+ye+Re.split(f.draw.wgslFrom).join(f.draw.wgslTo)+f.maskCasterWgsl,E=t.createShaderModule({code:m,label:"crowd-mask-caster"});r.addCaster({p:gt,cls:90411,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:y}},...u.bindEntries()]}),desc:{label:"crowd-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,I,e.drawBgl]}),vertex:{module:E,entryPoint:f.maskCasterEntry,buffers:[ie[0],ie[2],i.vbLayout]},fragment:{module:E,entryPoint:"fs_mask_caster",targets:[]}}})}let ue=null,ve=l=>{if(l!==ue){ue=l;for(let f=0;f<c.length;f++){let m=c[f];(m.t===e.mode?e.setPipeline:p.setPipeline)(m.p,m.pipe,l,m.vb,!0,m.c)}e.dropBundles()}};if(ge){let l=H?H.wgsl(ce({mask:!1,blend:!1},r?.wgsl)):ce({mask:!1,blend:!1},r?.wgsl);ge.lit({code:e.structs+tt+(Y?Y.wgsl(l):l),layout:Q,group:()=>ue})}let be=(l,f,m,E,W)=>{let T=h(l),G=d=>t.createPipelineLayout({bindGroupLayouts:[Q,d,e.drawBgl]}),v=G(I),g=new Map;ue??=n();let C=(d,J,me)=>{me&&e.depthFirst.set(J,me);let fe=m[d].meshless?0:m[d].skinned||o&&!m[d].foliage&&!m[d].terrain?4:3,_e=bt(m[d]);c.push({p:f[d],pipe:J,vb:fe,t:l,c:_e}),O(l)(f[d],J,ue,fe,!0,_e)},N=[],P=m.map((d,J)=>{let me=H?H.wgsl(d.wgsl):d.wgsl,fe=W>0?_.wgsl(me,W):me,_e=Ie(d)&&X?X.wgsl(fe):fe,ze=!d.meshless&&Y?Y.wgsl(_e):_e,we=T.samples>1&&!d.meshless?Rt(ze):null,Ge=b>0&&!d.blend&&!d.meshless,Xe=Ge?Vt(we??ze,b):we??ze,qe=we!==null&&/a(8|16)/.test(T.colors[0]),Ue=we!==null&&!qe?Bt(Xe):Xe,We=te>0&&!d.blend,Ke=We?d.meshless?S.shaders.meshlessWgsl(Ue,te,d.meshless.fs):S.shaders.wgsl(Ue,te):Ue,Ye=le!==void 0&&!d.blend,je=Ye?le.wgsl(Ke,d.meshless?.fs):Ke,Qe=d.depthFirst===!0&&T.samples===1&&!lt(me,fe),Ne=Qe?Ft(je):je,ne=g.get(Ne);ne||(ne=t.createShaderModule({code:e.structs+tt+Ne,label:"unit-pipeline"}),g.set(Ne,ne));let Se={layout:d.terrain?G(se.material):v,vertex:d.meshless?{module:ne,entryPoint:d.meshless.vs,buffers:[]}:d.crowd?{module:ne,entryPoint:u.stages.pbrEntry,buffers:U}:d.skinned?{module:ne,entryPoint:i.stages.pbrEntry,buffers:U}:d.foliage?{module:ne,entryPoint:s.stages.pbrEntry,buffers:ie}:d.terrain?{module:ne,entryPoint:"vs_terrain",buffers:ie}:{module:ne,entryPoint:d.indexed?"vs_pbr_indexed":"vs_pbr",buffers:j},fragment:{module:ne,entryPoint:d.meshless?.fs??"fs_pbr",constants:{HDR:T.hdr?1:0},targets:T.targets(d.blend?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,(Ge?1<<b:0)|(We?1<<te:0)|(Ye?3<<le.slot:0)||void 0)},primitive:{topology:d.meshless?.strip?"triangle-strip":"triangle-list",cullMode:d.cull},depthStencil:{format:T.depthFormat,depthWriteEnabled:d.depthWrite,depthCompare:T.depthCompare},multisample:qe?{count:T.samples,alphaToCoverageEnabled:!0}:{count:T.samples}};return Qe?(N[J]={...Se,fragment:{module:ne,entryPoint:"fs_first",targets:T.colors.map(_t=>({format:_t,writeMask:0}))}},{...Se,depthStencil:{format:T.depthFormat,depthWriteEnabled:!1,depthCompare:"equal"}}):Se});if(!E?.async){P.forEach((d,J)=>C(J,t.createRenderPipeline(d),N[J]&&t.createRenderPipeline(N[J])));return}let oe=d=>Promise.all(d.map(J=>J&&t.createRenderPipelineAsync(J)));return Promise.all([oe(P),oe(N)]).then(([d,J])=>d.forEach((me,fe)=>C(fe,me,J[fe])))};return{addPipelines(l,f,m){let E=vt(l,f,_),W=ke(E.map(G=>be(e.mode,G.ids,G.vs,m,G.k))),T=e.addVariant(G=>(p=G,ke(E.map(v=>be(e.mode^1,v.ids,v.vs,m,v.k)))));return W instanceof Promise||T instanceof Promise?Promise.all([W,T]).then(()=>{}):void 0},createEnvironment(l,f,m,E){let W=Array.from({length:f.mipCount},(N,P)=>Math.max(1,f.cubeSize>>P)),T=W.reduce((N,P)=>N+6*P*P*8,0),G=N=>{let P=t.createTexture({size:[f.cubeSize,f.cubeSize,6],format:"rgba16float",mipLevelCount:f.mipCount,usage:D,label:"env-cube"}),oe=0;return W.forEach((d,J)=>{t.queue.writeTexture({texture:P,mipLevel:J},N,{offset:oe,bytesPerRow:d*8,rowsPerImage:d},[d,d,6]),oe+=6*d*d*8}),P},v=$?.on&&E?null:G(l),g=t.createTexture({size:[f.lutSize,f.lutSize],format:"rg16float",usage:D,label:"env-lut"});t.queue.writeTexture({texture:g},l,{offset:T,bytesPerRow:f.lutSize*4},[f.lutSize,f.lutSize]);let C={cube:v,lut:g,binds:new Map,again:$?E:void 0,make:G};return C.binds.set(ee,B(v,g,ee)),V.set(m,C),{destroy:()=>{V.get(m)===C&&V.delete(m),c.length!==0&&ve(ae(re,ee)),C.gone=!0,C.cube?.destroy(),g.destroy()}}},beginFrame(l,f){c.length!==0&&(re=l,ee=o?f:0,ve(ae(re,ee)))},createMaterial(l,f,m,E=0){M(l,f,m,E);let W=e.matBinds[m];return{destroy:()=>{e.matBinds[m]===W&&(e.matBinds[m]=void 0,e.materialLive[m]=0,e.dropBundles())}}}}}function Gt(e,r,i,o,s,u,b=0,_,S,H,X,Y,$,le,ge,se){let te=S?.velocity??0,t=e.gl,R=e.st,A=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,A),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),R.invalidate();let y=pt.map(a=>{let n=t.createTexture();return R.bindTexture0(n),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(a)),n}),L=new Map,I=t.getExtension("EXT_texture_filter_anisotropic"),w=a=>{if(a===0)return null;let n=L.get(a);if(n===void 0){n=t.createSampler();let c=O=>O===1?t.CLAMP_TO_EDGE:O===2?t.MIRRORED_REPEAT:t.REPEAT,p=a>>>6,h=(a&32)!==0;t.samplerParameteri(n,t.TEXTURE_WRAP_S,c(a&3)),t.samplerParameteri(n,t.TEXTURE_WRAP_T,c(a>>>2&3)),t.samplerParameteri(n,t.TEXTURE_MAG_FILTER,a&16?t.NEAREST:t.LINEAR),t.samplerParameteri(n,t.TEXTURE_MIN_FILTER,p===2?h?t.NEAREST:t.LINEAR:p===1?h?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:h?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),I&&(a&48)===0&&p===0&&t.samplerParameterf(n,I.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(I.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),L.set(a,n)}return n},k=(a,n,c,p=0)=>{R.bindTexture0(A),t.texSubImage2D(t.TEXTURE_2D,0,c%256*6,Math.floor(c/256),6,1,t.RGBA,t.FLOAT,a),e.matTex[c]=n.map((h,O)=>(h?e.texture(h)??h.raw:void 0)??y[O===2?1:0]),e.matSmp[c]=w(p),e.materialLive[c]=1};k(mt(),[null,null,null,null,null],0);let q=a=>new Uint16Array(a.buffer,a.byteOffset,a.byteLength>>>1),M=()=>{t.activeTexture(t.TEXTURE0),R.invalidate(),B&&z(B)},Q=(a,n,c)=>{let p=t.createTexture();t.activeTexture(t.TEXTURE0+Me),t.bindTexture(t.TEXTURE_CUBE_MAP,p),t.texStorage2D(t.TEXTURE_CUBE_MAP,n,t.RGBA16F,a,a);let h=0;for(let O=0;O<n;O++){let U=Math.max(1,a>>O);for(let j=0;j<6;j++,h+=U*U*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+j,O,0,0,U,U,t.RGBA,t.HALF_FLOAT,c?c.subarray(h,h+U*U*4):new Uint16Array(U*U*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),M(),p},Z=(a,n,c)=>{let p=t.createTexture();return t.activeTexture(t.TEXTURE0+De),t.bindTexture(t.TEXTURE_2D,p),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,a,a),t.texSubImage2D(t.TEXTURE_2D,0,0,0,a,a,t.RG,t.HALF_FLOAT,n?n.subarray(c,c+a*a*2):new Uint16Array(a*a*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),M(),p},D=new Map,B=null,z=a=>{B=a,t.activeTexture(t.TEXTURE0+Me),t.bindTexture(t.TEXTURE_CUBE_MAP,$&&($.on||a.cube===null)?$.cube:a.cube),t.activeTexture(t.TEXTURE0+De),t.bindTexture(t.TEXTURE_2D,a.lut),t.activeTexture(t.TEXTURE0)},F={cube:Q(1,1,null),lut:Z(1,null,0)};if($&&($.changed=()=>{let a=()=>z(B??F);a();for(let n of D.values())$e(n,$,n.make,c=>t.deleteTexture(c),a)}),r&&s){let a=p=>{t.uniform1i(t.getUniformLocation(p,"u_materials"),3),s.glProgram(p)},n=s.stages.caster,c=s.stages.impostorCaster;r.addCaster({p:Be,cls:806307,vs:n.glslVs,fs:n.glslFs,material:!0,setup:a}),r.addCaster({p:Ve,cls:7097769,vs:c.glslVs,fs:c.glslFs,material:!0,setup:a})}if(r&&se?.caster(r),r&&r.indexUnit!==void 0){let a=r.indexUnit;r.addCaster({p:Ce,cls:672043,vs:It,fs:Ae,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_instances"),0),t.uniform1i(t.getUniformLocation(n,"u_index"),a),t.uniform1i(t.getUniformLocation(n,"u_materials"),3)}})}if(r&&i){let a=i.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:dt,cls:20779,vs:a,fs:Ae,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_materials"),3),i.glProgram(n)}})}if(r&&i&&u){let a=u.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),n=Ae.split(u.stages.draw.glslFrom).join(u.stages.draw.glslTo);r.addCaster({p:gt,cls:90411,vs:a,fs:n,material:!0,setup(c){t.uniform1i(t.getUniformLocation(c,"u_materials"),3),u.glProgram(c)}})}let V=null,re=a=>a===e.mode?e.main:V.main,ee=a=>a===e.mode?e.setPipeline:V.setPipeline,ae=a=>{t.useProgram(a);let n=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",he],["t_mr",he+1],["t_normal",he+2],["t_occlusion",he+3],["t_emissive",he+4],["t_env",Me],["t_lut",De],["u_prev_xf",31]];for(let[c,p]of n)t.uniform1i(t.getUniformLocation(a,c),p);r?.glProgram(a),H?.glProgram(a)};ge?.lit({source(a,n,c){let p=de({mask:!1,blend:!1},r?.glsl),h=H?H.glsl(p):p;return He(Y?Y.glsl(h):h,a,n).replace("GLSL_STRUCTS",`#define HDR ${c?1:0}
`+e.structs+Fe)},program(a){ae(a),Y?.glProgram(a),R.invalidate(),z(B??F)}});let x=(a,n,c,p,h)=>{let O=re(a);e.meshTable();let U=`#define HDR ${O.hdr?1:0}
#define ALPHA_BLEND`,j=[],pe=c.map(v=>{let g=H?H.glsl(v.glsl.fs):v.glsl.fs,C=h>0?_.glsl(g,h):g;j.push(lt(g,C));let N=Ie(v)&&X?X.glsl(C):C;return!v.meshless&&Y?Y.glsl(N):N}),ue=c.map((v,g)=>O.samples>1&&!v.meshless?At(pe[g]):null),ve=c.map(v=>b>0&&!v.blend&&!v.meshless),be=c.map(v=>te>0&&!v.blend),l=c.map(v=>le!==void 0&&!v.blend),f=(v,g)=>v.depthFirst===!0&&O.samples===1&&!j[g],m=(v,g)=>{let C=ve[g]?Ct(ue[g]??pe[g],b):ue[g]??pe[g],N=be[g]?S.shaders.glslVs(v.glsl.vs):v.glsl.vs,P=be[g]?S.shaders.glslFs(C,te):C,oe=l[g]?le.glsl(P,!!v.meshless):P;return[(f(v,g)?Dt(N):N).replace("GLSL_STRUCTS",e.structs+Fe),oe.replace("GLSL_STRUCTS",e.structs+Fe).replace("#define ALPHA_BLEND",U)]},E=c.map(m),W=c.flatMap((v,g)=>f(v,g)?[g]:[]),T=[...E,...W.map(v=>[E[v][0],Mt(E[v][1])])],G=v=>{v.forEach((g,C)=>{let N=C<E.length?C:W[C-E.length],P=c[N];if(t.uniformBlockBinding(g,t.getUniformBlockIndex(g,"Frame"),0),t.uniformBlockBinding(g,t.getUniformBlockIndex(g,"Draw"),1),t.uniformBlockBinding(g,t.getUniformBlockIndex(g,"Lighting"),2),ae(g),h>0&&_.fluid?.glProgram(g),Ie(P)&&X?.glProgram(g),P.meshless||Y?.glProgram(g),!P.skinned&&!P.foliage&&!P.terrain&&o?.glProgram(g),P.crowd?u?.glProgram(g):P.skinned&&i?.glProgram(g),P.foliage&&s?.glProgram(g),P.terrain&&se?.glProgram(g),C!==N)return;let oe=W.indexOf(N),d=oe<0?void 0:v[E.length+oe];ee(a)(n[N],g,{cull:P.cull==="back",blend:P.blend,depthWrite:P.depthWrite&&!d,...d?{first:d}:{},a2c:ue[N]!==null,outputs:(ve[N]?1<<b:0)|(be[N]?1<<te:0)|(l[N]?3<<le.slot:0)},bt(P))}),R.invalidate(),z(B??F)};if(!p?.async){G(T.map(([v,g])=>e.compile(v,g)));return}return e.compileAsync(T).then(G)};return{addPipelines(a,n,c){let p=vt(a,n,_),h=ke(p.map(U=>x(e.mode,U.ids,U.vs,c,U.k))),O=e.addVariant(U=>(V=U,ke(p.map(j=>x(e.mode^1,j.ids,j.vs,c,j.k)))));return h instanceof Promise||O instanceof Promise?Promise.all([h,O]).then(()=>{}):void 0},createEnvironment(a,n,c,p){let h=0;for(let j=0;j<n.mipCount;j++)h+=24*Math.max(1,n.cubeSize>>j)**2;let O=j=>Q(n.cubeSize,n.mipCount,q(j)),U={cube:$?.on&&p?null:O(a),lut:Z(n.lutSize,q(a),h),again:$?p:void 0,make:O};return D.set(c,U),{destroy:()=>{D.get(c)===U&&D.delete(c),B===U&&z(F),U.gone=!0,t.deleteTexture(U.cube),t.deleteTexture(U.lut)}}},beginFrame(a,n){let c=(a!==0?D.get(a):void 0)??F;c!==B&&z(c),o?.glBind(n)},createMaterial(a,n,c,p=0){k(a,n,c,p);let h=e.matTex[c];return{destroy:()=>{e.matTex[c]===h&&(e.matTex[c]=void 0,e.matSmp[c]=void 0,e.materialLive[c]=0)}}}}}function Xt(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let i=e.ext.ssao?.slot??0,o=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?$t(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,i,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,o,e.ext.water,e.ext.terrain):Gt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,i,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,o,e.ext.water,e.ext.terrain)}var at=19799,qt=5;function Wt(e,r){let i=[],o=e?.wgsl,s=e?.glsl,u=r?.wgsl,b=r?.glsl;for(let _=0;_<8;_++){let S=(_&1)===1,H=(_&2)===2,X=(_&4)===4;i.push({wgsl:ce({mask:H,blend:!1},o,void 0,u),glsl:{vs:Je(S,b),fs:de({mask:H,blend:!1},s,b)},indexed:S,cull:X?"none":"back",blend:!1,depthWrite:!0})}for(let _ of[!1,!0])for(let S of[!1,!0])i.push({wgsl:ce({mask:!1,blend:!0},o,void 0,u),glsl:{vs:Je(S,b),fs:de({mask:!1,blend:!0},s,b)},indexed:S,cull:_?"none":"back",blend:!0,depthWrite:!1});return i}var Kt=[18,20,46,48,50,52];function Yt(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([i,o,s])=>({wgsl:ce({mask:i,blend:o},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:de({mask:i,blend:o},r?.glsl)},indexed:!1,cull:s?"none":"back",blend:o,depthWrite:!o,skinned:!0}))}function jt(e,r){let i=e.stages,o=i.draw,s=(u,b,_)=>{if(!u.includes(b))throw new Error("render-pbr: the crowd draw uniform line is missing ("+b+")");return u.replace(b,_)};return[!1,!0].map(u=>({wgsl:s(ce({mask:u,blend:!1},r?.wgsl,i.pbrWgsl),o.wgslFrom,o.wgslTo),glsl:{vs:i.pbrGlslVs,fs:s(de({mask:u,blend:!1},r?.glsl),o.glslFrom,o.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function Qt(e,r){let i=e.stages,o=i.draw,s=(u,b,_)=>{if(!u.includes(b))throw new Error("render-pbr: the foliage draw uniform line is missing ("+b+")");return u.replace(b,_)};return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([u,b])=>({wgsl:s(ce({mask:u,blend:!1,leaf:b==="none"},r?.wgsl,i.pbrWgsl),o.wgslFrom,o.wgslTo),glsl:{vs:i.pbrGlslVs,fs:s(de({mask:u,blend:!1,leaf:b==="none"},r?.glsl),o.glslFrom,o.glslTo)},indexed:!1,cull:b,blend:!1,depthWrite:!0,foliage:!0,...u?{depthFirst:!0}:{}}))}function Jt(e,r){let i=e.stages,o=i.draw,s=i.impostor,u=(b,_,S)=>{if(!b.includes(_))throw new Error("render-pbr: the foliage draw uniform line is missing ("+_+")");return b.replace(_,S)};return{wgsl:u(ce({mask:!0,blend:!1},r?.wgsl,i.pbrWgsl+s.wgsl),o.wgslFrom,o.wgslTo),glsl:{vs:s.glslVs,fs:He(u(de({mask:!0,blend:!1},r?.glsl),o.glslFrom,o.glslTo),s.glslFsIns,s.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:s.vsEntry,fs:s.fsEntry}}}function Zt(e,r){let i=e.stages,o=i.draw,s=i.grass,u=(b,_,S)=>{if(!b.includes(_))throw new Error("render-pbr: the foliage draw uniform line is missing ("+_+")");return b.replace(_,S)};return{wgsl:u(ce({mask:!1,blend:!1},r?.wgsl,i.pbrWgsl+s.wgsl),o.wgslFrom,o.wgslTo),glsl:{vs:s.glslVs,fs:He(u(de({mask:!1,blend:!1},r?.glsl),o.glslFrom,o.glslTo),s.glslFsIns,s.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:s.vsEntry,fs:s.fsEntry,strip:!0}}}var er=(e,r)=>{let i={mask:!1,blend:!1};return e.variant(ce(i,r?.wgsl,e.stages),de(i,r?.glsl))};function sr(e){Xt(e.render);let r=performance.now(),i=Wt(e.render.ext?.shadow,e.render.ext?.lightmap),o=e.render.seam,s=e.options?.pipelines==="sync",u=!s&&(!o||!("parallelCompile"in o)||o.parallelCompile),b=e.render.ext?.anim,_=b?Yt(b,e.render.ext?.shadow):[],S=e.render.ext?.crowd,H=S&&b?jt(S,e.render.ext?.shadow):[],X=e.render.ext?.foliage,Y=e.options?.pipelines==="once",$=X?Qt(X,e.render.ext?.shadow).map(y=>Y?{...y,depthFirst:!1}:y):[],le=X?[Jt(X,e.render.ext?.shadow),Zt(X,e.render.ext?.shadow)]:[],ge=e.render.ext?.terrain,se=Promise.all([...ge?[e.render.addPipelines(54,[er(ge,e.render.ext?.shadow)],{async:!s})]:[],e.render.addPipelines(4,i,{async:!s}),..._.map((y,L)=>e.render.addPipelines(Kt[L],[y],{async:!s})),...H.map((y,L)=>e.render.addPipelines(36+2*L,[y],{async:!s})),...$.map((y,L)=>e.render.addPipelines(26+2*L,[y],{async:!s})),...le.map((y,L)=>e.render.addPipelines(32+2*L,[y],{async:!s}))]).then(()=>{e.report?.("render-pbr.pipelines",{count:(i.length+_.length+H.length+$.length)*(1+(e.render.ext?.hooks?.count??0))+le.length+(ge?1:0),ms:+(performance.now()-r).toFixed(1),async:u})});e.addLoader({kind:13,async load(y,L,I){let w=new Uint8Array(await(await e.fetchBytes(y,L)).arrayBuffer()),k=new DataView(w.buffer,w.byteOffset,w.byteLength),q=w.byteLength>=8&&k.getUint16(0,!0)===at,M=q?k.getUint16(2,!0):0,Q=q?k.getUint32(4,!0):0;if(!q||M!==1||Q<184||Q>w.byteLength)throw{assetError:4};let Z=w.subarray(0,Q),D=e.render.ext?.pbr;if(!D)return{resource:{destroy(){}},residentKib:0,meta:Z};let B=8,z={cubeSize:k.getUint32(B+148,!0),mipCount:k.getUint32(B+152,!0),lutSize:k.getUint32(B+156,!0)},F=k.getUint32(B+160,!0);if(z.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:Z};let V=ht(z);if(z.cubeSize===0||z.cubeSize>2048||z.mipCount>12||z.cubeSize>>z.mipCount-1===0||z.lutSize===0||z.lutSize>1024||F<Q||(F&1)!==0||F+V>w.byteLength)throw{assetError:4};let re=async()=>new Uint8Array(await(await e.fetchBytes(y,new AbortController().signal)).arrayBuffer()).subarray(F,F+V);return{resource:D.createEnvironment(w.subarray(F,F+V),z,I,re),residentKib:Math.ceil(V/1024),meta:Z}}});let te=(y,L,I,w)=>{let k=[],q=0;for(let M=0;M<qt;M++){if(!(w&1<<M)){k.push(null);continue}if(I+8*(q+1)>y.byteLength)throw{assetError:4};k.push(L.getBigUint64(I+8*q++,!0))}return k},t={pending:0,swapped:0,failed:0},R=()=>e.report?.("render-pbr.textures",{...t}),A=(y,L,I,w,k,q,M)=>{let Q=new Float32Array(y.buffer.slice(y.byteOffset+I,y.byteOffset+w)),Z=te(y,L,k,q),D=Q.slice();for(let x=0;x<4;x++)D[x]*=L.getFloat32(w+16+4*x,!0);let B=L.getUint32(w+4,!0);if(q&16){let x=B&2?L.getUint32(w+8,!0):0,a=2**-(x>>>24)/255;for(let n=0;n<3;n++)D[4+n]*=(x>>>8*n&255)*a}if(q&2&&B&2){let x=L.getUint32(w+12,!0);D[9]*=(x&255)/255,D[8]*=(x>>>8&255)/255}L.getUint32(I+48+12,!0)&1&&(D[3]=1);let z=new AbortController,F=[],V=0;for(let x of Z){if(x===null){F.push(Promise.resolve(null));continue}V+=e.depResidentKib?.(x)??0,F.push(e.loadDep(x,z.signal,{low:!0,stream:!0}))}let re=e.render.createMaterial(D,[null,null,null,null,null],M),ee=!1,ae=[];return t.pending++,R(),Promise.allSettled(F).then(x=>{t.pending--;let a=[],n=null;for(let p of x)p.status==="fulfilled"?p.value&&a.push(p.value.resource):n??=p.reason;if(ee||n!==null){for(let p of a)p.destroy();if(!ee){t.failed++;let p=n?.assetError!==void 0?`asset error ${n.assetError}`:String(n);console.warn(`weft: material ${M}: a texture did not load (${p}); it stays in its average colour`)}R();return}let c=x.map(p=>{let h=p.value;return h?h.inner??h.resource:null});try{re=e.render.createMaterial(Q,c,M,B>>>8&255),ae=a,t.swapped++}catch(p){for(let h of a)h.destroy();t.failed++,console.warn(`weft: material ${M}: ${String(p)}`)}R()}),{resource:{destroy:()=>{ee=!0,z.abort(),re.destroy();for(let x of ae)x.destroy()}},residentKib:V}};return e.addLoader({kind:3,gpuKind:"material",async load(y,L,I){let w=new Uint8Array(await(await e.fetchBytes(y,L)).arrayBuffer()),k=new DataView(w.buffer,w.byteOffset,w.byteLength),q=8,M=q+96,Q=M+0,Z=M+32;if(w.byteLength<Z||k.getUint16(0,!0)!==at||k.getUint32(4,!0)!==w.byteLength)throw{assetError:4};let D=k.getUint32(Q,!0);if((k.getUint32(M+4,!0)&1)!==0)return A(w,k,q,M,Z,D,I);let B=te(w,k,Z,D).map(a=>a===null?null:e.loadDep(a,L,{stream:!0})),z=await Promise.allSettled(B.map(a=>a??Promise.resolve(null))),F=[],V=null;for(let a of z)a.status==="fulfilled"?a.value&&F.push(a.value.resource):V??=a.reason;if(V!==null||L.aborted){for(let a of F)a.destroy();throw V??L.reason??new Error("aborted")}let re=z.map(a=>{let n=a.value;return n?n.inner??n.resource:null}),ee=new Float32Array(w.buffer.slice(w.byteOffset+q,w.byteOffset+M)),ae;try{ae=e.render.createMaterial(ee,re,I,k.getUint32(M+4,!0)>>>8&255)}catch(a){for(let n of F)n.destroy();throw a}let x=z.reduce((a,n)=>a+(n.value?.residentKib??0),0);return{resource:{destroy:()=>{ae.destroy();for(let a of F)a.destroy()}},residentKib:x}}}),se}export{Kt as SKINNED_IDS,sr as installWorker,jt as pbrCrowdVariants,Qt as pbrFoliageVariants,Zt as pbrGrassVariant,Jt as pbrImpostorVariant,Yt as pbrSkinnedVariants,Wt as pbrVariants};
