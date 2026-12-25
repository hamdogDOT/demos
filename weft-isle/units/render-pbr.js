var ut=e=>{let r=e.lutSize*e.lutSize*4;for(let a=0;a<e.mipCount;a++)r+=6*Math.max(1,e.cubeSize>>a)**2*8;return r},ft=`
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

`,be=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,_e=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,dt=`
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

`,gt=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,mt=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,vt=256,Ze=1024;var pt=48,bt=256,Xt=1<<20,$t=Ze*32,Ot=Ze*4,qt=bt*pt,_t=`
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
`,ht=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,Je=(e,r,a)=>`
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
  ${e}shape = ${a("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,xt=`
fn fog_share(p: vec3<f32>) -> f32 {${Je("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,yt=`
float fog_share(vec3 p) {${Je("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,xe="sh9_irradiance(N) / PI * occlusion";function ne(e,r,a,o){return`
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

${_t}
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

${ht}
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
${a??""}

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

${xt}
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
  var color = pbr_light(i.world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${o?o.ambient(xe):xe});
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
`}var wt="int ii = gl_InstanceID + int(dh.x);",et=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function $e(e,r){return`#version 300 es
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
  ${e?et:wt}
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
}`}var ye=256;function ce(e,r,a){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${e.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${a?a.decl+a.fn:""}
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
${a?.fsIn??""}out vec4 o;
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
${yt}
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ye}) * 6 + k, m / ${ye}), 0); }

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
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${a?a.ambient(xe):xe});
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
}`}var Oe="if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth",qe="if (base.a < alphaUv.x) discard;";function Et(e){return e.includes(Oe)?q(e.replace(Oe,"let cov = select((base.a - p.alpha_uv.x) / max(fwidth(base.a), 1e-4) + 0.5, 1.0, p.alpha_uv.x <= 0.0); // review I2: cutoff 0 = OPAQUE (pipeline 30)"),"var alpha = select(1.0, base.a, ALPHA_BLEND);","var alpha = cov;","coverage"):null}function Tt(e){return e.includes(qe)?q(e.replace(qe,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}function q(e,r,a,o="ssao"){let s=e.indexOf(r);if(s<0||e.indexOf(r,s+1)>=0)throw new Error("render-pbr: "+o+" anchor "+r.slice(0,40));return e.slice(0,s)+a+e.slice(s+r.length)}var We=`fn cov_mask(c: f32, fc: vec2<f32>) -> u32 {
  let r = (u32(fc.x) & 1u) + 2u * (u32(fc.y) & 1u);
  let n = u32(clamp(floor(c * 4.0 + (f32((0x1320u >> (r * 4u)) & 15u) + 0.5) * 0.25), 0.0, 4.0));
  let m = (1u << n) - 1u;
  return ((m << r) | (m >> (4u - r))) & 15u;
}
`,Ke=`  let cov_m = cov_mask(cov, i.pos.xy);
`;function Lt(e){let r="mask";if(e.includes("struct FsSsao {")){let o=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\(\d+\) s: vec4<f32>(?= \})/.exec(e)?.[0]??"struct FsSsao { c, s }",s=q(e,o,o+", @builtin(sample_mask) m: u32",r);return s=q(s,"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }",Ke+"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn, cov_m); }",r),s=q(s,"  return FsSsao(vec4(out, alpha), sn);","  return FsSsao(vec4(out, alpha), sn, cov_m);",r),We+s}let a=q(e,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsCov {
  let p = materials[dh.user1];`,r);return a=q(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",Ke+"  if (HDR) { return FsCov(vec4(color * lighting.exposure_flags.x, alpha), cov_m); }",r),a=q(a,"  return vec4(out, alpha);","  return FsCov(vec4(out, alpha), cov_m);",r),`struct FsCov { @location(0) c: vec4<f32>, @builtin(sample_mask) m: u32 }
`+We+a}var De=`  color += ambient;
`,tt=`  ssao_ind = color;
`+De,rt=` * occlusion);
  return color;`,at=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function Pt(e,r){let a=q(q(e,De,tt),rt,at);return a=q(a,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsSsao {
  let p = materials[dh.user1];`),a=q(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",`  let sn = vec4(N * 0.5 + 0.5, select(clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0), 0.0, unlit));
  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }`),a=q(a,"  return vec4(out, alpha);","  return FsSsao(vec4(out, alpha), sn);"),`struct FsSsao { @location(0) c: vec4<f32>, @location(${r}) s: vec4<f32> }
var<private> ssao_ind: vec3<f32>;
const SSAO_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
`+a}function kt(e,r){let a=q(q(e,De,tt),rt,at);return a=q(a,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),q(a,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function Fe(e,r,a){let o=e.indexOf("in vec3 v_world;"),s=e.indexOf("out vec4 o;"),f=e.indexOf(`
void main() {`);if(o<0||s<o||f<s)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,o)+r+e.slice(s,f)+`
`+a}var Pe=`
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
`,St=`#version 300 es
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
  ${et.replace("dh.x","u_first")}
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
}`,ke=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ye}) * 6 + k, m / ${ye}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,Ye=ft+be+_e,Se=dt+gt+mt,J=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],Ne=16,ze=58,Ae=19,it=42,st=44,je=["repeat","clamp-to-edge","mirror-repeat","repeat"],pe=4,Re=9,Ue=10;function lt(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var nt=[[255,255,255,255],[128,128,255,255]],Me=e=>!e.skinned&&!e.meshless;function ot(e,r,a){let o=[{ids:r.map((s,f)=>e+f),vs:[...r],k:0}];for(let s=1;s<=(a?.count??0);s++)o.push({ids:r.flatMap((f,x)=>f.meshless||f.terrain?[]:[e+x|s<<6]),vs:r.filter(f=>!f.meshless&&!f.terrain),k:s});return o}var we=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,ct=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,Rt=5,Ut=300;function Be(e,r,a,o,s){if(clearTimeout(e.timer),!(!e.again||e.gone))if(r.on){let f=e.cube;e.cube=null,s(),f!==null&&o(f)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(f=>{!e.gone&&!r.on&&(e.cube=a(f),s()),e.waited=0}).catch(f=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",f),e.waited=Math.min(e.waited?e.waited*2:Rt,Ut),!e.gone&&!r.on&&(e.timer=setTimeout(()=>Be(e,r,a,o,s),e.waited*1e3))}).finally(()=>{e.busy=!1}))}function Nt(e,r,a,o,s,f,x=0,y,U,M,V,I,D,ae,ge,ee){let X=U?.prevView?U.velocity:0,t=e.device,N=GPUShaderStage.FRAGMENT,p=GPUShaderStage.VERTEX,w=t.createBuffer({size:e.caps.maxMaterials*96,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),K=t.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),_=t.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:N,sampler:{type:"filtering"}},...[1,2,3,4,5].map(l=>({binding:l,visibility:l===1?p|N:N,texture:{sampleType:"float"}}))]}),R=nt.map(l=>{let u=t.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return t.queue.writeTexture({texture:u},new Uint8Array(l),{bytesPerRow:4},[1,1]),u.createView()}),F=new Map([[0,K]]),z=l=>{let u=F.get(l);if(u===void 0){let c=(l&48)===0&&l>>>6!==1;u=t.createSampler({addressModeU:je[l&3],addressModeV:je[l>>>2&3],magFilter:l&16?"nearest":"linear",minFilter:l&32?"nearest":"linear",mipmapFilter:l>>>6===1?"nearest":"linear",lodMaxClamp:l>>>6===2?0:32,maxAnisotropy:c&&!(l>>>6)?4:1}),F.set(l,u)}return u},Y=(l,u,c,g=0)=>{t.queue.writeBuffer(w,c*96,l);let E=u.map((v,C)=>{let j=v?e.texture(v)??v.raw:void 0;return j?j.createView():R[C===2?1:0]});e.matBinds[c]=t.createBindGroup({layout:_,entries:[{binding:0,resource:z(g)},...E.map((v,C)=>({binding:C+1,resource:v}))]}),e.materialLive[c]=1,e.dropBundles()};Y(lt(),[null,null,null,null,null],0);let W=t.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:p|N,buffer:{type:"uniform"}},{binding:1,visibility:p,buffer:{type:"read-only-storage"}},{binding:2,visibility:p,buffer:{type:"read-only-storage"}},{binding:3,visibility:p|N,buffer:{type:"uniform"}},{binding:4,visibility:p,buffer:{type:"read-only-storage"}},{binding:5,visibility:p|N,buffer:{type:"read-only-storage"}},{binding:6,visibility:N,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:N,texture:{sampleType:"float"}},{binding:8,visibility:N,sampler:{type:"filtering"}},...r?r.bglEntries():[],...a?[a.bglEntry()]:[],...o?[o.bglEntry()]:[],...s?[s.bglEntry()]:[],...s?.cull?[s.cull.listBglEntry()]:[],...f?f.bglEntries():[],...X>0?[{binding:18,visibility:p,texture:{sampleType:"unfilterable-float"}}]:[],...M?M.bglEntries():[],...V?V.bglEntries():[],...I?I.bglEntries():[],...ee?ee.bglEntries():[],...y?.fluid?y.fluid.bglEntries():[]]}),$=t.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),A=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,T=(l,u,c)=>t.createBindGroup({layout:W,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.store?.use()??e.instances}},{binding:2,resource:{buffer:e.index}},{binding:3,resource:{buffer:e.ring,offset:vt,size:512}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},{binding:6,resource:(D&&(D.on||l===null)?D.cube:l).createView({dimension:"cube"})},{binding:7,resource:u.createView()},{binding:8,resource:$},...r?r.bindEntries():[],...a?[a.bindEntry()]:[],...o?[{binding:13,resource:o.view(c)}]:[],...s?[s.bindEntry()]:[],...s?.cull?[s.cull.listBindEntry()]:[],...f?f.bindEntries():[],...X>0?[{binding:18,resource:U.prevView}]:[],...M?M.bindEntries():[],...V?V.bindEntries():[],...I?I.bindEntries():[],...ee?ee.bindEntries():[],...y?.fluid?y.fluid.bindEntries():[]]}),k=null,H=()=>k??={cube:t.createTexture({size:[1,1,6],format:"rgba16float",usage:A,label:"env-none"}),lut:t.createTexture({size:[1,1],format:"rg16float",usage:A,label:"env-lut-none"}),binds:new Map},O=new Map,te=0,Q=0,L=(l,u)=>{let c=(l!==0?O.get(l):void 0)??H(),g=c.binds.get(u);return g||c.binds.set(u,g=T(c.cube,c.lut,u)),g},h=()=>{for(let l of O.values())l.binds.clear();k?.binds.clear(),n.length!==0&&fe(L(te,Q))};for(let l of[V,I,y?.fluid])l&&(l.changed=h);e.store?.use(h),U&&(U.prevMoved=h);let i=null;s&&(s.moved=l=>{h(),l&&i?.()}),D&&(D.changed=()=>{h();for(let l of O.values())Be(l,D,l.make,u=>u.destroy(),h)});let d=()=>L(0,0),n=[],b=null,P=l=>l===e.mode?e.main:b.main,B=l=>l===e.mode?e.setPipeline:b.setPipeline,S=a?[...J,a.vbLayout]:J,G=o?[...J,o.vbLayout]:J;if(o?.onChange(h),r&&s){let l=t.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:p,buffer:{type:"read-only-storage"}},{binding:5,visibility:p|N,buffer:{type:"read-only-storage"}},s.bglEntry()]}),u=()=>t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},s.bindEntry()]}),c=u();i=()=>{let v=u();r.rebind(Ne,v),r.rebind(ze,v)};let g=t.createPipelineLayout({bindGroupLayouts:[l,_,e.drawBgl]}),E=(v,C,j,ie,se,oe)=>{let m=t.createShaderModule({code:e.structs+be+_e+ie.wgsl,label:v});r.addCaster({p:C,cls:j,vb:se,material:!0,bind:c,desc:{label:v,layout:g,vertex:{module:m,entryPoint:ie.vsEntry,buffers:oe},fragment:{module:m,entryPoint:ie.fsEntry,targets:[]}}})};E("foliage-caster",Ne,806307,s.stages.caster,[0,1,2],J),E("impostor-caster",ze,7097769,s.stages.impostorCaster,[],[])}r&&ee?.caster(r);let me=r?.casterList?.();if(r&&me){let l=t.createBindGroupLayout({label:"frame-mask-caster",entries:[{binding:0,visibility:p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:p,buffer:{type:"read-only-storage"}},{binding:2,visibility:p,buffer:{type:"read-only-storage"}},{binding:4,visibility:p,buffer:{type:"read-only-storage"}},{binding:5,visibility:N,buffer:{type:"read-only-storage"}}]}),u=t.createShaderModule({code:e.structs+be+_e+Pe,label:"mask-caster"}),c=g=>t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:g}},{binding:2,resource:{buffer:me}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}}]});r.addCaster({p:Ae,cls:672043,vb:[0,2],material:!0,bind:c(e.store?.use(g=>r.rebind(Ae,c(g)))??e.instances),desc:{label:"mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,_,e.drawBgl]}),vertex:{module:u,entryPoint:"vs_mask_caster",buffers:[J[0],J[2]]},fragment:{module:u,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a){let l=t.createBindGroupLayout({label:"frame-skin-mask-caster",entries:[{binding:0,visibility:p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:p,buffer:{type:"read-only-storage"}},{binding:5,visibility:N,buffer:{type:"read-only-storage"}},a.bglEntry()]}),u=a.stages,c=t.createShaderModule({code:e.structs+be+_e+Pe+u.maskCasterWgsl,label:"skin-mask-caster"});r.addCaster({p:it,cls:20779,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},a.bindEntry()]}),desc:{label:"skin-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,_,e.drawBgl]}),vertex:{module:c,entryPoint:u.maskCasterEntry,buffers:[J[0],J[2],a.vbLayout]},fragment:{module:c,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a&&f){let l=t.createBindGroupLayout({label:"frame-crowd-mask-caster",entries:[{binding:0,visibility:p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:p,buffer:{type:"read-only-storage"}},{binding:5,visibility:N,buffer:{type:"read-only-storage"}},...f.bglEntries()]}),u=f.stages,c=e.structs+be+_e+Pe.split(u.draw.wgslFrom).join(u.draw.wgslTo)+u.maskCasterWgsl,g=t.createShaderModule({code:c,label:"crowd-mask-caster"});r.addCaster({p:st,cls:90411,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:l,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},...f.bindEntries()]}),desc:{label:"crowd-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[l,_,e.drawBgl]}),vertex:{module:g,entryPoint:u.maskCasterEntry,buffers:[J[0],J[2],a.vbLayout]},fragment:{module:g,entryPoint:"fs_mask_caster",targets:[]}}})}let ue=null,fe=l=>{if(l!==ue){ue=l;for(let u=0;u<n.length;u++){let c=n[u];(c.t===e.mode?e.setPipeline:b.setPipeline)(c.p,c.pipe,l,c.vb,!0,c.c)}e.dropBundles()}};if(ge){let l=M?M.wgsl(ne({mask:!1,blend:!1},r?.wgsl)):ne({mask:!1,blend:!1},r?.wgsl);ge.lit({code:e.structs+Ye+(I?I.wgsl(l):l),layout:W,group:()=>ue})}let ve=(l,u,c,g,E)=>{let v=P(l),C=m=>t.createPipelineLayout({bindGroupLayouts:[W,m,e.drawBgl]}),j=C(_),ie=new Map;ue??=d();let se=(m,re)=>{let Z=c[m].meshless?0:c[m].skinned||o&&!c[m].foliage&&!c[m].terrain?4:3,de=ct(c[m]);n.push({p:u[m],pipe:re,vb:Z,t:l,c:de}),B(l)(u[m],re,ue,Z,!0,de)},oe=c.map(m=>{let re=M?M.wgsl(m.wgsl):m.wgsl,Z=E>0?y.wgsl(re,E):re,de=Me(m)&&V?V.wgsl(Z):Z,Ee=!m.meshless&&I?I.wgsl(de):de,he=v.samples>1&&!m.meshless?Et(Ee):null,Ce=x>0&&!m.blend&&!m.meshless,Ve=Ce?Pt(he??Ee,x):he??Ee,Ie=he!==null&&/a(8|16)/.test(v.colors[0]),Te=he!==null&&!Ie?Lt(Ve):Ve,He=X>0&&!m.blend,Ge=He?m.meshless?U.shaders.meshlessWgsl(Te,X,m.meshless.fs):U.shaders.wgsl(Te,X):Te,Xe=ae!==void 0&&!m.blend,Le=Xe?ae.wgsl(Ge,m.meshless?.fs):Ge,le=ie.get(Le);return le||(le=t.createShaderModule({code:e.structs+Ye+Le,label:"unit-pipeline"}),ie.set(Le,le)),{layout:m.terrain?C(ee.material):j,vertex:m.meshless?{module:le,entryPoint:m.meshless.vs,buffers:[]}:m.crowd?{module:le,entryPoint:f.stages.pbrEntry,buffers:S}:m.skinned?{module:le,entryPoint:a.stages.pbrEntry,buffers:S}:m.foliage?{module:le,entryPoint:s.stages.pbrEntry,buffers:J}:m.terrain?{module:le,entryPoint:"vs_terrain",buffers:J}:{module:le,entryPoint:m.indexed?"vs_pbr_indexed":"vs_pbr",buffers:G},fragment:{module:le,entryPoint:m.meshless?.fs??"fs_pbr",constants:{HDR:v.hdr?1:0},targets:v.targets(m.blend?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,(Ce?1<<x:0)|(He?1<<X:0)|(Xe?3<<ae.slot:0)||void 0)},primitive:{topology:m.meshless?.strip?"triangle-strip":"triangle-list",cullMode:m.cull},depthStencil:{format:v.depthFormat,depthWriteEnabled:m.depthWrite,depthCompare:v.depthCompare},multisample:Ie?{count:v.samples,alphaToCoverageEnabled:!0}:{count:v.samples}}});if(!g?.async){oe.forEach((m,re)=>se(re,t.createRenderPipeline(m)));return}return Promise.all(oe.map(m=>t.createRenderPipelineAsync(m))).then(m=>m.forEach((re,Z)=>se(Z,re)))};return{addPipelines(l,u,c){let g=ot(l,u,y),E=we(g.map(C=>ve(e.mode,C.ids,C.vs,c,C.k))),v=e.addVariant(C=>(b=C,we(g.map(j=>ve(e.mode^1,j.ids,j.vs,c,j.k)))));return E instanceof Promise||v instanceof Promise?Promise.all([E,v]).then(()=>{}):void 0},createEnvironment(l,u,c,g){let E=Array.from({length:u.mipCount},(oe,m)=>Math.max(1,u.cubeSize>>m)),v=E.reduce((oe,m)=>oe+6*m*m*8,0),C=oe=>{let m=t.createTexture({size:[u.cubeSize,u.cubeSize,6],format:"rgba16float",mipLevelCount:u.mipCount,usage:A,label:"env-cube"}),re=0;return E.forEach((Z,de)=>{t.queue.writeTexture({texture:m,mipLevel:de},oe,{offset:re,bytesPerRow:Z*8,rowsPerImage:Z},[Z,Z,6]),re+=6*Z*Z*8}),m},j=D?.on&&g?null:C(l),ie=t.createTexture({size:[u.lutSize,u.lutSize],format:"rg16float",usage:A,label:"env-lut"});t.queue.writeTexture({texture:ie},l,{offset:v,bytesPerRow:u.lutSize*4},[u.lutSize,u.lutSize]);let se={cube:j,lut:ie,binds:new Map,again:D?g:void 0,make:C};return se.binds.set(Q,T(j,ie,Q)),O.set(c,se),{destroy:()=>{O.get(c)===se&&O.delete(c),n.length!==0&&fe(L(te,Q)),se.gone=!0,se.cube?.destroy(),ie.destroy()}}},beginFrame(l,u){n.length!==0&&(te=l,Q=o?u:0,fe(L(te,Q)))},createMaterial(l,u,c,g=0){Y(l,u,c,g);let E=e.matBinds[c];return{destroy:()=>{e.matBinds[c]===E&&(e.matBinds[c]=void 0,e.materialLive[c]=0,e.dropBundles())}}}}}function zt(e,r,a,o,s,f,x=0,y,U,M,V,I,D,ae,ge,ee){let X=U?.velocity??0,t=e.gl,N=e.st,p=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,p),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),N.invalidate();let w=nt.map(i=>{let d=t.createTexture();return N.bindTexture0(d),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(i)),d}),K=new Map,_=t.getExtension("EXT_texture_filter_anisotropic"),R=i=>{if(i===0)return null;let d=K.get(i);if(d===void 0){d=t.createSampler();let n=B=>B===1?t.CLAMP_TO_EDGE:B===2?t.MIRRORED_REPEAT:t.REPEAT,b=i>>>6,P=(i&32)!==0;t.samplerParameteri(d,t.TEXTURE_WRAP_S,n(i&3)),t.samplerParameteri(d,t.TEXTURE_WRAP_T,n(i>>>2&3)),t.samplerParameteri(d,t.TEXTURE_MAG_FILTER,i&16?t.NEAREST:t.LINEAR),t.samplerParameteri(d,t.TEXTURE_MIN_FILTER,b===2?P?t.NEAREST:t.LINEAR:b===1?P?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:P?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),_&&(i&48)===0&&b===0&&t.samplerParameterf(d,_.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(_.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),K.set(i,d)}return d},F=(i,d,n,b=0)=>{N.bindTexture0(p),t.texSubImage2D(t.TEXTURE_2D,0,n%256*6,Math.floor(n/256),6,1,t.RGBA,t.FLOAT,i),e.matTex[n]=d.map((P,B)=>(P?e.texture(P)??P.raw:void 0)??w[B===2?1:0]),e.matSmp[n]=R(b),e.materialLive[n]=1};F(lt(),[null,null,null,null,null],0);let z=i=>new Uint16Array(i.buffer,i.byteOffset,i.byteLength>>>1),Y=()=>{t.activeTexture(t.TEXTURE0),N.invalidate(),T&&k(T)},W=(i,d,n)=>{let b=t.createTexture();t.activeTexture(t.TEXTURE0+Re),t.bindTexture(t.TEXTURE_CUBE_MAP,b),t.texStorage2D(t.TEXTURE_CUBE_MAP,d,t.RGBA16F,i,i);let P=0;for(let B=0;B<d;B++){let S=Math.max(1,i>>B);for(let G=0;G<6;G++,P+=S*S*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+G,B,0,0,S,S,t.RGBA,t.HALF_FLOAT,n?n.subarray(P,P+S*S*4):new Uint16Array(S*S*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),Y(),b},$=(i,d,n)=>{let b=t.createTexture();return t.activeTexture(t.TEXTURE0+Ue),t.bindTexture(t.TEXTURE_2D,b),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,i,i),t.texSubImage2D(t.TEXTURE_2D,0,0,0,i,i,t.RG,t.HALF_FLOAT,d?d.subarray(n,n+i*i*2):new Uint16Array(i*i*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),Y(),b},A=new Map,T=null,k=i=>{T=i,t.activeTexture(t.TEXTURE0+Re),t.bindTexture(t.TEXTURE_CUBE_MAP,D&&(D.on||i.cube===null)?D.cube:i.cube),t.activeTexture(t.TEXTURE0+Ue),t.bindTexture(t.TEXTURE_2D,i.lut),t.activeTexture(t.TEXTURE0)},H={cube:W(1,1,null),lut:$(1,null,0)};if(D&&(D.changed=()=>{let i=()=>k(T??H);i();for(let d of A.values())Be(d,D,d.make,n=>t.deleteTexture(n),i)}),r&&s){let i=b=>{t.uniform1i(t.getUniformLocation(b,"u_materials"),3),s.glProgram(b)},d=s.stages.caster,n=s.stages.impostorCaster;r.addCaster({p:Ne,cls:806307,vs:d.glslVs,fs:d.glslFs,material:!0,setup:i}),r.addCaster({p:ze,cls:7097769,vs:n.glslVs,fs:n.glslFs,material:!0,setup:i})}if(r&&ee?.caster(r),r&&r.indexUnit!==void 0){let i=r.indexUnit;r.addCaster({p:Ae,cls:672043,vs:St,fs:ke,material:!0,setup(d){t.uniform1i(t.getUniformLocation(d,"u_instances"),0),t.uniform1i(t.getUniformLocation(d,"u_index"),i),t.uniform1i(t.getUniformLocation(d,"u_materials"),3)}})}if(r&&a){let i=a.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:it,cls:20779,vs:i,fs:ke,material:!0,setup(d){t.uniform1i(t.getUniformLocation(d,"u_materials"),3),a.glProgram(d)}})}if(r&&a&&f){let i=f.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),d=ke.split(f.stages.draw.glslFrom).join(f.stages.draw.glslTo);r.addCaster({p:st,cls:90411,vs:i,fs:d,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_materials"),3),f.glProgram(n)}})}let O=null,te=i=>i===e.mode?e.main:O.main,Q=i=>i===e.mode?e.setPipeline:O.setPipeline,L=i=>{t.useProgram(i);let d=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",pe],["t_mr",pe+1],["t_normal",pe+2],["t_occlusion",pe+3],["t_emissive",pe+4],["t_env",Re],["t_lut",Ue],["u_prev_xf",31]];for(let[n,b]of d)t.uniform1i(t.getUniformLocation(i,n),b);r?.glProgram(i),M?.glProgram(i)};ge?.lit({source(i,d,n){let b=ce({mask:!1,blend:!1},r?.glsl),P=M?M.glsl(b):b;return Fe(I?I.glsl(P):P,i,d).replace("GLSL_STRUCTS",`#define HDR ${n?1:0}
`+e.structs+Se)},program(i){L(i),I?.glProgram(i),N.invalidate(),k(T??H)}});let h=(i,d,n,b,P)=>{let B=te(i);e.meshTable();let S=`#define HDR ${B.hdr?1:0}
#define ALPHA_BLEND`,G=n.map(c=>{let g=M?M.glsl(c.glsl.fs):c.glsl.fs,E=P>0?y.glsl(g,P):g,v=Me(c)&&V?V.glsl(E):E;return!c.meshless&&I?I.glsl(v):v}),me=n.map((c,g)=>B.samples>1&&!c.meshless?Tt(G[g]):null),ue=n.map(c=>x>0&&!c.blend&&!c.meshless),fe=n.map(c=>X>0&&!c.blend),ve=n.map(c=>ae!==void 0&&!c.blend),l=(c,g)=>{let E=ue[g]?kt(me[g]??G[g],x):me[g]??G[g],v=fe[g]?U.shaders.glslVs(c.glsl.vs):c.glsl.vs,C=fe[g]?U.shaders.glslFs(E,X):E,j=ve[g]?ae.glsl(C,!!c.meshless):C;return[v.replace("GLSL_STRUCTS",e.structs+Se),j.replace("GLSL_STRUCTS",e.structs+Se).replace("#define ALPHA_BLEND",S)]},u=c=>{n.forEach((g,E)=>{let v=c[E];t.uniformBlockBinding(v,t.getUniformBlockIndex(v,"Frame"),0),t.uniformBlockBinding(v,t.getUniformBlockIndex(v,"Draw"),1),t.uniformBlockBinding(v,t.getUniformBlockIndex(v,"Lighting"),2),L(v),P>0&&y.fluid?.glProgram(v),Me(g)&&V?.glProgram(v),g.meshless||I?.glProgram(v),!g.skinned&&!g.foliage&&!g.terrain&&o?.glProgram(v),g.crowd?f?.glProgram(v):g.skinned&&a?.glProgram(v),g.foliage&&s?.glProgram(v),g.terrain&&ee?.glProgram(v),Q(i)(d[E],v,{cull:g.cull==="back",blend:g.blend,depthWrite:g.depthWrite,a2c:me[E]!==null,outputs:(ue[E]?1<<x:0)|(fe[E]?1<<X:0)|(ve[E]?3<<ae.slot:0)},ct(g))}),N.invalidate(),k(T??H)};if(!b?.async){u(n.map((c,g)=>{let[E,v]=l(c,g);return e.compile(E,v)}));return}return e.compileAsync(n.map(l)).then(u)};return{addPipelines(i,d,n){let b=ot(i,d,y),P=we(b.map(S=>h(e.mode,S.ids,S.vs,n,S.k))),B=e.addVariant(S=>(O=S,we(b.map(G=>h(e.mode^1,G.ids,G.vs,n,G.k)))));return P instanceof Promise||B instanceof Promise?Promise.all([P,B]).then(()=>{}):void 0},createEnvironment(i,d,n,b){let P=0;for(let G=0;G<d.mipCount;G++)P+=24*Math.max(1,d.cubeSize>>G)**2;let B=G=>W(d.cubeSize,d.mipCount,z(G)),S={cube:D?.on&&b?null:B(i),lut:$(d.lutSize,z(i),P),again:D?b:void 0,make:B};return A.set(n,S),{destroy:()=>{A.get(n)===S&&A.delete(n),T===S&&k(H),S.gone=!0,t.deleteTexture(S.cube),t.deleteTexture(S.lut)}}},beginFrame(i,d){let n=(i!==0?A.get(i):void 0)??H;n!==T&&k(n),o?.glBind(d)},createMaterial(i,d,n,b=0){F(i,d,n,b);let P=e.matTex[n];return{destroy:()=>{e.matTex[n]===P&&(e.matTex[n]=void 0,e.matSmp[n]=void 0,e.materialLive[n]=0)}}}}}function At(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let a=e.ext.ssao?.slot??0,o=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?Nt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,o,e.ext.water,e.ext.terrain):zt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,o,e.ext.water,e.ext.terrain)}var Qe=19799,Mt=5;function Dt(e,r){let a=[],o=e?.wgsl,s=e?.glsl,f=r?.wgsl,x=r?.glsl;for(let y=0;y<8;y++){let U=(y&1)===1,M=(y&2)===2,V=(y&4)===4;a.push({wgsl:ne({mask:M,blend:!1},o,void 0,f),glsl:{vs:$e(U,x),fs:ce({mask:M,blend:!1},s,x)},indexed:U,cull:V?"none":"back",blend:!1,depthWrite:!0})}for(let y of[!1,!0])for(let U of[!1,!0])a.push({wgsl:ne({mask:!1,blend:!0},o,void 0,f),glsl:{vs:$e(U,x),fs:ce({mask:!1,blend:!0},s,x)},indexed:U,cull:y?"none":"back",blend:!0,depthWrite:!1});return a}var Ft=[18,20,46,48,50,52];function Bt(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([a,o,s])=>({wgsl:ne({mask:a,blend:o},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:ce({mask:a,blend:o},r?.glsl)},indexed:!1,cull:s?"none":"back",blend:o,depthWrite:!o,skinned:!0}))}function Ct(e,r){let a=e.stages,o=a.draw,s=(f,x,y)=>{if(!f.includes(x))throw new Error("render-pbr: the crowd draw uniform line is missing ("+x+")");return f.replace(x,y)};return[!1,!0].map(f=>({wgsl:s(ne({mask:f,blend:!1},r?.wgsl,a.pbrWgsl),o.wgslFrom,o.wgslTo),glsl:{vs:a.pbrGlslVs,fs:s(ce({mask:f,blend:!1},r?.glsl),o.glslFrom,o.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function Vt(e,r){let a=e.stages,o=a.draw,s=(f,x,y)=>{if(!f.includes(x))throw new Error("render-pbr: the foliage draw uniform line is missing ("+x+")");return f.replace(x,y)};return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([f,x])=>({wgsl:s(ne({mask:f,blend:!1,leaf:x==="none"},r?.wgsl,a.pbrWgsl),o.wgslFrom,o.wgslTo),glsl:{vs:a.pbrGlslVs,fs:s(ce({mask:f,blend:!1,leaf:x==="none"},r?.glsl),o.glslFrom,o.glslTo)},indexed:!1,cull:x,blend:!1,depthWrite:!0,foliage:!0}))}function It(e,r){let a=e.stages,o=a.draw,s=a.impostor,f=(x,y,U)=>{if(!x.includes(y))throw new Error("render-pbr: the foliage draw uniform line is missing ("+y+")");return x.replace(y,U)};return{wgsl:f(ne({mask:!0,blend:!1},r?.wgsl,a.pbrWgsl+s.wgsl),o.wgslFrom,o.wgslTo),glsl:{vs:s.glslVs,fs:Fe(f(ce({mask:!0,blend:!1},r?.glsl),o.glslFrom,o.glslTo),s.glslFsIns,s.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:s.vsEntry,fs:s.fsEntry}}}function Ht(e,r){let a=e.stages,o=a.draw,s=a.grass,f=(x,y,U)=>{if(!x.includes(y))throw new Error("render-pbr: the foliage draw uniform line is missing ("+y+")");return x.replace(y,U)};return{wgsl:f(ne({mask:!1,blend:!1},r?.wgsl,a.pbrWgsl+s.wgsl),o.wgslFrom,o.wgslTo),glsl:{vs:s.glslVs,fs:Fe(f(ce({mask:!1,blend:!1},r?.glsl),o.glslFrom,o.glslTo),s.glslFsIns,s.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:s.vsEntry,fs:s.fsEntry,strip:!0}}}var Gt=(e,r)=>{let a={mask:!1,blend:!1};return e.variant(ne(a,r?.wgsl,e.stages),ce(a,r?.glsl))};function Wt(e){At(e.render);let r=performance.now(),a=Dt(e.render.ext?.shadow,e.render.ext?.lightmap),o=e.render.seam,s=e.options?.pipelines==="sync",f=!s&&(!o||!("parallelCompile"in o)||o.parallelCompile),x=e.render.ext?.anim,y=x?Bt(x,e.render.ext?.shadow):[],U=e.render.ext?.crowd,M=U&&x?Ct(U,e.render.ext?.shadow):[],V=e.render.ext?.foliage,I=V?Vt(V,e.render.ext?.shadow):[],D=V?[It(V,e.render.ext?.shadow),Ht(V,e.render.ext?.shadow)]:[],ae=e.render.ext?.terrain,ge=Promise.all([...ae?[e.render.addPipelines(54,[Gt(ae,e.render.ext?.shadow)],{async:!s})]:[],e.render.addPipelines(4,a,{async:!s}),...y.map((p,w)=>e.render.addPipelines(Ft[w],[p],{async:!s})),...M.map((p,w)=>e.render.addPipelines(36+2*w,[p],{async:!s})),...I.map((p,w)=>e.render.addPipelines(26+2*w,[p],{async:!s})),...D.map((p,w)=>e.render.addPipelines(32+2*w,[p],{async:!s}))]).then(()=>{e.report?.("render-pbr.pipelines",{count:(a.length+y.length+M.length+I.length)*(1+(e.render.ext?.hooks?.count??0))+D.length+(ae?1:0),ms:+(performance.now()-r).toFixed(1),async:f})});e.addLoader({kind:13,async load(p,w,K){let _=new Uint8Array(await(await e.fetchBytes(p,w)).arrayBuffer()),R=new DataView(_.buffer,_.byteOffset,_.byteLength),F=_.byteLength>=8&&R.getUint16(0,!0)===Qe,z=F?R.getUint16(2,!0):0,Y=F?R.getUint32(4,!0):0;if(!F||z!==1||Y<184||Y>_.byteLength)throw{assetError:4};let W=_.subarray(0,Y),$=e.render.ext?.pbr;if(!$)return{resource:{destroy(){}},residentKib:0,meta:W};let A=8,T={cubeSize:R.getUint32(A+148,!0),mipCount:R.getUint32(A+152,!0),lutSize:R.getUint32(A+156,!0)},k=R.getUint32(A+160,!0);if(T.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:W};let H=ut(T);if(T.cubeSize===0||T.cubeSize>2048||T.mipCount>12||T.cubeSize>>T.mipCount-1===0||T.lutSize===0||T.lutSize>1024||k<Y||(k&1)!==0||k+H>_.byteLength)throw{assetError:4};let O=async()=>new Uint8Array(await(await e.fetchBytes(p,new AbortController().signal)).arrayBuffer()).subarray(k,k+H);return{resource:$.createEnvironment(_.subarray(k,k+H),T,K,O),residentKib:Math.ceil(H/1024),meta:W}}});let ee=(p,w,K,_)=>{let R=[],F=0;for(let z=0;z<Mt;z++){if(!(_&1<<z)){R.push(null);continue}if(K+8*(F+1)>p.byteLength)throw{assetError:4};R.push(w.getBigUint64(K+8*F++,!0))}return R},X={pending:0,swapped:0,failed:0},t=()=>e.report?.("render-pbr.textures",{...X}),N=(p,w,K,_,R,F,z)=>{let Y=new Float32Array(p.buffer.slice(p.byteOffset+K,p.byteOffset+_)),W=ee(p,w,R,F),$=Y.slice();for(let L=0;L<4;L++)$[L]*=w.getFloat32(_+16+4*L,!0);let A=w.getUint32(_+4,!0);if(F&16){let L=A&2?w.getUint32(_+8,!0):0,h=2**-(L>>>24)/255;for(let i=0;i<3;i++)$[4+i]*=(L>>>8*i&255)*h}if(F&2&&A&2){let L=w.getUint32(_+12,!0);$[9]*=(L&255)/255,$[8]*=(L>>>8&255)/255}w.getUint32(K+48+12,!0)&1&&($[3]=1);let T=new AbortController,k=[],H=0;for(let L of W){if(L===null){k.push(Promise.resolve(null));continue}H+=e.depResidentKib?.(L)??0,k.push(e.loadDep(L,T.signal,{low:!0,stream:!0}))}let O=e.render.createMaterial($,[null,null,null,null,null],z),te=!1,Q=[];return X.pending++,t(),Promise.allSettled(k).then(L=>{X.pending--;let h=[],i=null;for(let n of L)n.status==="fulfilled"?n.value&&h.push(n.value.resource):i??=n.reason;if(te||i!==null){for(let n of h)n.destroy();if(!te){X.failed++;let n=i?.assetError!==void 0?`asset error ${i.assetError}`:String(i);console.warn(`weft: material ${z}: a texture did not load (${n}); it stays in its average colour`)}t();return}let d=L.map(n=>{let b=n.value;return b?b.inner??b.resource:null});try{O=e.render.createMaterial(Y,d,z,A>>>8&255),Q=h,X.swapped++}catch(n){for(let b of h)b.destroy();X.failed++,console.warn(`weft: material ${z}: ${String(n)}`)}t()}),{resource:{destroy:()=>{te=!0,T.abort(),O.destroy();for(let L of Q)L.destroy()}},residentKib:H}};return e.addLoader({kind:3,gpuKind:"material",async load(p,w,K){let _=new Uint8Array(await(await e.fetchBytes(p,w)).arrayBuffer()),R=new DataView(_.buffer,_.byteOffset,_.byteLength),F=8,z=F+96,Y=z+0,W=z+32;if(_.byteLength<W||R.getUint16(0,!0)!==Qe||R.getUint32(4,!0)!==_.byteLength)throw{assetError:4};let $=R.getUint32(Y,!0);if((R.getUint32(z+4,!0)&1)!==0)return N(_,R,F,z,W,$,K);let A=ee(_,R,W,$).map(h=>h===null?null:e.loadDep(h,w,{stream:!0})),T=await Promise.allSettled(A.map(h=>h??Promise.resolve(null))),k=[],H=null;for(let h of T)h.status==="fulfilled"?h.value&&k.push(h.value.resource):H??=h.reason;if(H!==null||w.aborted){for(let h of k)h.destroy();throw H??w.reason??new Error("aborted")}let O=T.map(h=>{let i=h.value;return i?i.inner??i.resource:null}),te=new Float32Array(_.buffer.slice(_.byteOffset+F,_.byteOffset+z)),Q;try{Q=e.render.createMaterial(te,O,K,R.getUint32(z+4,!0)>>>8&255)}catch(h){for(let i of k)i.destroy();throw h}let L=T.reduce((h,i)=>h+(i.value?.residentKib??0),0);return{resource:{destroy:()=>{Q.destroy();for(let h of k)h.destroy()}},residentKib:L}}}),ge}export{Ft as SKINNED_IDS,Wt as installWorker,Ct as pbrCrowdVariants,Vt as pbrFoliageVariants,Ht as pbrGrassVariant,It as pbrImpostorVariant,Bt as pbrSkinnedVariants,Dt as pbrVariants};
