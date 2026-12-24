var lt=e=>{let r=e.lutSize*e.lutSize*4;for(let a=0;a<e.mipCount;a++)r+=6*Math.max(1,e.cubeSize>>a)**2*8;return r},nt=`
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

`,ge=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,me=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,ot=`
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

`,ct=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,ut=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,ft=256,qe=1024;var dt=48,gt=256,Mt=1<<20,Vt=qe*32,It=qe*4,Ct=gt*dt,mt=`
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
`,vt=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,We=(e,r,a)=>`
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
`,pt=`
fn fog_share(p: vec3<f32>) -> f32 {${We("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,_t=`
float fog_share(vec3 p) {${We("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,_e="sh9_irradiance(N) / PI * occlusion";function te(e,r,a,u){return`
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
${r?r.decl+r.fn:""}${u?u.decl+u.fn:""}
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

${mt}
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

${vt}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${u?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${u?.vsOut??""}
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
  o.uv = v.uv;${u?.vs??""}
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

${pt}
// M4-C7b: the lighting of fs_pbr (the sun, up to 4 punctual lights, the diffuse [ambient] the
// caller made, specular IBL), shared with other fragment stages. Same arithmetic and order as before.
fn pbr_light(world: vec3<f32>, N: vec3<f32>, Ng: vec3<f32>, V: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, rough: f32, occlusion: f32, ambient: vec3<f32>) -> vec3<f32> {
  let a = rough * rough;
  var color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?" * shadow_factor(world, Ng)":""};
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
  if (!front) { N = -N; }
${r?`  let Ng = N;
`:""}  let tp = i.t.xyz - N * dot(N, i.t.xyz);
  let tl = length(tp);
  let T = select(vec3(1.0, 0.0, 0.0), tp / max(tl, 1e-6), tl > 1e-4);
  let B = cross(N, T) * i.t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  let V = normalize(frame.camera_pos - i.world);
  let diffuse = base.rgb * (1.0 - metallic);
  let f0 = mix(vec3(0.04), base.rgb, metallic);
  var color = pbr_light(i.world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${u?u.ambient(_e):_e});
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
`}var bt="int ii = gl_InstanceID + int(dh.x);",Ke=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function Ve(e,r){return`#version 300 es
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
  ${e?Ke:bt}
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
}`}var be=256;function le(e,r,a){return`#version 300 es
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
${_t}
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
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?" * shadow_factor(world, Ng)":""};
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${be}) * 6 + k, m / ${be}), 0); }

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
  if (!gl_FrontFacing) N = -N;
${r?`  vec3 Ng = N;
`:""}  vec3 tp = v_t.xyz - N * dot(N, v_t.xyz);
  float tl = length(tp);
  vec3 T = tl > 1e-4 ? tp / tl : vec3(1.0, 0.0, 0.0);
  vec3 B = cross(N, T) * v_t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 diffuse = base.rgb * (1.0 - metallic);
  vec3 f0 = mix(vec3(0.04), base.rgb, metallic);
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${a?a.ambient(_e):_e});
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
}`}var Ie="if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth",Ce="if (base.a < alphaUv.x) discard;";function ht(e){return e.includes(Ie)?O(e.replace(Ie,"let cov = select((base.a - p.alpha_uv.x) / max(fwidth(base.a), 1e-4) + 0.5, 1.0, p.alpha_uv.x <= 0.0); // review I2: cutoff 0 = OPAQUE (pipeline 30)"),"var alpha = select(1.0, base.a, ALPHA_BLEND);","var alpha = cov;","coverage"):null}function xt(e){return e.includes(Ce)?O(e.replace(Ce,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}function O(e,r,a,u="ssao"){let o=e.indexOf(r);if(o<0||e.indexOf(r,o+1)>=0)throw new Error("render-pbr: "+u+" anchor "+r.slice(0,40));return e.slice(0,o)+a+e.slice(o+r.length)}var Ge=`fn cov_mask(c: f32, fc: vec2<f32>) -> u32 {
  let r = (u32(fc.x) & 1u) + 2u * (u32(fc.y) & 1u);
  let n = u32(clamp(floor(c * 4.0 + (f32((0x1320u >> (r * 4u)) & 15u) + 0.5) * 0.25), 0.0, 4.0));
  let m = (1u << n) - 1u;
  return ((m << r) | (m >> (4u - r))) & 15u;
}
`,Oe=`  let cov_m = cov_mask(cov, i.pos.xy);
`;function yt(e){let r="mask";if(e.includes("struct FsSsao {")){let u=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\(\d+\) s: vec4<f32>(?= \})/.exec(e)?.[0]??"struct FsSsao { c, s }",o=O(e,u,u+", @builtin(sample_mask) m: u32",r);return o=O(o,"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }",Oe+"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn, cov_m); }",r),o=O(o,"  return FsSsao(vec4(out, alpha), sn);","  return FsSsao(vec4(out, alpha), sn, cov_m);",r),Ge+o}let a=O(e,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsCov {
  let p = materials[dh.user1];`,r);return a=O(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",Oe+"  if (HDR) { return FsCov(vec4(color * lighting.exposure_flags.x, alpha), cov_m); }",r),a=O(a,"  return vec4(out, alpha);","  return FsCov(vec4(out, alpha), cov_m);",r),`struct FsCov { @location(0) c: vec4<f32>, @builtin(sample_mask) m: u32 }
`+Ge+a}var Ne=`  color += ambient;
`,je=`  ssao_ind = color;
`+Ne,Qe=` * occlusion);
  return color;`,Ye=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function wt(e,r){let a=O(O(e,Ne,je),Qe,Ye);return a=O(a,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsSsao {
  let p = materials[dh.user1];`),a=O(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",`  let sn = vec4(N * 0.5 + 0.5, select(clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0), 0.0, unlit));
  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }`),a=O(a,"  return vec4(out, alpha);","  return FsSsao(vec4(out, alpha), sn);"),`struct FsSsao { @location(0) c: vec4<f32>, @location(${r}) s: vec4<f32> }
var<private> ssao_ind: vec3<f32>;
const SSAO_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
`+a}function Et(e,r){let a=O(O(e,Ne,je),Qe,Ye);return a=O(a,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),O(a,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function Se(e,r,a){let u=e.indexOf("in vec3 v_world;"),o=e.indexOf("out vec4 o;"),g=e.indexOf(`
void main() {`);if(u<0||o<u||g<o)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,u)+r+e.slice(o,g)+`
`+a}var Ee=`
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
`,Tt=`#version 300 es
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
  ${Ke.replace("dh.x","u_first")}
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
}`,Te=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${be}) * 6 + k, m / ${be}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,Xe=nt+ge+me,Pe=ot+ct+ut,Q=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],Je=16,Ze=19,et=42,tt=44,He=["repeat","clamp-to-edge","mirror-repeat","repeat"],de=4,Le=9,ke=10;function rt(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var at=[[255,255,255,255],[128,128,255,255]],Ue=e=>!e.skinned&&!e.meshless;function it(e,r,a){let u=[{ids:r.map((o,g)=>e+g),vs:[...r],k:0}];for(let o=1;o<=(a?.count??0);o++)u.push({ids:r.flatMap((g,x)=>g.meshless||g.terrain?[]:[e+x|o<<6]),vs:r.filter(g=>!g.meshless&&!g.terrain),k:o});return u}var he=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,st=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387;function Pt(e,r,a,u,o,g,x=0,y,k,D,M,V,J,Z,ce,Y){let C=k?.prevView?k.velocity:0,t=e.device,U=GPUShaderStage.FRAGMENT,v=GPUShaderStage.VERTEX,w=t.createBuffer({size:e.caps.maxMaterials*96,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),X=t.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),p=t.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:U,sampler:{type:"filtering"}},...[1,2,3,4,5].map(f=>({binding:f,visibility:f===1?v|U:U,texture:{sampleType:"float"}}))]}),T=at.map(f=>{let s=t.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return t.queue.writeTexture({texture:s},new Uint8Array(f),{bytesPerRow:4},[1,1]),s.createView()}),F=new Map([[0,X]]),N=f=>{let s=F.get(f);if(s===void 0){let l=(f&48)===0&&f>>>6!==1;s=t.createSampler({addressModeU:He[f&3],addressModeV:He[f>>>2&3],magFilter:f&16?"nearest":"linear",minFilter:f&32?"nearest":"linear",mipmapFilter:f>>>6===1?"nearest":"linear",lodMaxClamp:f>>>6===2?0:32,maxAnisotropy:l&&!(f>>>6)?4:1}),F.set(f,s)}return s},G=(f,s,l,h=0)=>{t.queue.writeBuffer(w,l*96,f);let _=s.map((P,I)=>{let j=P?e.texture(P)??P.raw:void 0;return j?j.createView():T[I===2?1:0]});e.matBinds[l]=t.createBindGroup({layout:p,entries:[{binding:0,resource:N(h)},..._.map((P,I)=>({binding:I+1,resource:P}))]}),e.materialLive[l]=1,e.dropBundles()};G(rt(),[null,null,null,null,null],0);let S=t.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:v|U,buffer:{type:"uniform"}},{binding:1,visibility:v,buffer:{type:"read-only-storage"}},{binding:2,visibility:v,buffer:{type:"read-only-storage"}},{binding:3,visibility:v|U,buffer:{type:"uniform"}},{binding:4,visibility:v,buffer:{type:"read-only-storage"}},{binding:5,visibility:v|U,buffer:{type:"read-only-storage"}},{binding:6,visibility:U,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:U,texture:{sampleType:"float"}},{binding:8,visibility:U,sampler:{type:"filtering"}},...r?r.bglEntries():[],...a?[a.bglEntry()]:[],...u?[u.bglEntry()]:[],...o?[o.bglEntry()]:[],...o?.cull?[o.cull.listBglEntry()]:[],...g?g.bglEntries():[],...C>0?[{binding:18,visibility:v,texture:{sampleType:"unfilterable-float"}}]:[],...D?D.bglEntries():[],...M?M.bglEntries():[],...V?V.bglEntries():[],...Y?Y.bglEntries():[],...y?.fluid?y.fluid.bglEntries():[]]}),R=t.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),z=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,L=(f,s,l)=>t.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.instances}},{binding:2,resource:{buffer:e.index}},{binding:3,resource:{buffer:e.ring,offset:ft,size:512}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},{binding:6,resource:(J?.on?J.cube:f).createView({dimension:"cube"})},{binding:7,resource:s.createView()},{binding:8,resource:R},...r?r.bindEntries():[],...a?[a.bindEntry()]:[],...u?[{binding:13,resource:u.view(l)}]:[],...o?[o.bindEntry()]:[],...o?.cull?[o.cull.listBindEntry()]:[],...g?g.bindEntries():[],...C>0?[{binding:18,resource:k.prevView}]:[],...D?D.bindEntries():[],...M?M.bindEntries():[],...V?V.bindEntries():[],...Y?Y.bindEntries():[],...y?.fluid?y.fluid.bindEntries():[]]}),B=null,$=()=>B??={cube:t.createTexture({size:[1,1,6],format:"rgba16float",usage:z,label:"env-none"}),lut:t.createTexture({size:[1,1],format:"rg16float",usage:z,label:"env-lut-none"}),binds:new Map},q=new Map,W=0,c=0,n=(f,s)=>{let l=(f!==0?q.get(f):void 0)??$(),h=l.binds.get(s);return h||l.binds.set(s,h=L(l.cube,l.lut,s)),h};for(let f of[M,V,J,y?.fluid])f&&(f.changed=()=>{for(let s of q.values())s.binds.clear();B?.binds.clear(),d.length!==0&&ne(n(W,c))});let i=()=>n(0,0),d=[],b=null,E=f=>f===e.mode?e.main:b.main,A=f=>f===e.mode?e.setPipeline:b.setPipeline,H=a?[...Q,a.vbLayout]:Q,K=u?[...Q,u.vbLayout]:Q;if(u?.onChange(()=>{for(let f of q.values())f.binds.clear();B?.binds.clear(),d.length!==0&&ne(n(W,c))}),r&&o){let f=t.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:v,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:v,buffer:{type:"read-only-storage"}},{binding:5,visibility:U,buffer:{type:"read-only-storage"}},o.bglEntry()]}),s=o.stages.caster,l=t.createShaderModule({code:e.structs+ge+me+s.wgsl,label:"foliage-caster"});r.addCaster({p:Je,cls:806307,vb:[0,1,2],material:!0,bind:t.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},o.bindEntry()]}),desc:{label:"foliage-caster",layout:t.createPipelineLayout({bindGroupLayouts:[f,p,e.drawBgl]}),vertex:{module:l,entryPoint:s.vsEntry,buffers:Q},fragment:{module:l,entryPoint:s.fsEntry,targets:[]}}})}r&&Y?.caster(r);let re=r?.casterList?.();if(r&&re){let f=t.createBindGroupLayout({label:"frame-mask-caster",entries:[{binding:0,visibility:v,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:v,buffer:{type:"read-only-storage"}},{binding:2,visibility:v,buffer:{type:"read-only-storage"}},{binding:4,visibility:v,buffer:{type:"read-only-storage"}},{binding:5,visibility:U,buffer:{type:"read-only-storage"}}]}),s=t.createShaderModule({code:e.structs+ge+me+Ee,label:"mask-caster"});r.addCaster({p:Ze,cls:672043,vb:[0,2],material:!0,bind:t.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.instances}},{binding:2,resource:{buffer:re}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}}]}),desc:{label:"mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[f,p,e.drawBgl]}),vertex:{module:s,entryPoint:"vs_mask_caster",buffers:[Q[0],Q[2]]},fragment:{module:s,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a){let f=t.createBindGroupLayout({label:"frame-skin-mask-caster",entries:[{binding:0,visibility:v,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:v,buffer:{type:"read-only-storage"}},{binding:5,visibility:U,buffer:{type:"read-only-storage"}},a.bglEntry()]}),s=a.stages,l=t.createShaderModule({code:e.structs+ge+me+Ee+s.maskCasterWgsl,label:"skin-mask-caster"});r.addCaster({p:et,cls:20779,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},a.bindEntry()]}),desc:{label:"skin-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[f,p,e.drawBgl]}),vertex:{module:l,entryPoint:s.maskCasterEntry,buffers:[Q[0],Q[2],a.vbLayout]},fragment:{module:l,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a&&g){let f=t.createBindGroupLayout({label:"frame-crowd-mask-caster",entries:[{binding:0,visibility:v,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:v,buffer:{type:"read-only-storage"}},{binding:5,visibility:U,buffer:{type:"read-only-storage"}},...g.bglEntries()]}),s=g.stages,l=e.structs+ge+me+Ee.split(s.draw.wgslFrom).join(s.draw.wgslTo)+s.maskCasterWgsl,h=t.createShaderModule({code:l,label:"crowd-mask-caster"});r.addCaster({p:tt,cls:90411,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:w}},...g.bindEntries()]}),desc:{label:"crowd-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[f,p,e.drawBgl]}),vertex:{module:h,entryPoint:s.maskCasterEntry,buffers:[Q[0],Q[2],a.vbLayout]},fragment:{module:h,entryPoint:"fs_mask_caster",targets:[]}}})}let ae=null,ne=f=>{if(f!==ae){ae=f;for(let s=0;s<d.length;s++){let l=d[s];(l.t===e.mode?e.setPipeline:b.setPipeline)(l.p,l.pipe,f,l.vb,!0,l.c)}e.dropBundles()}};if(ce){let f=D?D.wgsl(te({mask:!1,blend:!1},r?.wgsl)):te({mask:!1,blend:!1},r?.wgsl);ce.lit({code:e.structs+Xe+(V?V.wgsl(f):f),layout:S,group:()=>ae})}let ue=(f,s,l,h,_)=>{let P=E(f),I=m=>t.createPipelineLayout({bindGroupLayouts:[S,m,e.drawBgl]}),j=I(p),ie=new Map;ae??=i();let ve=(m,se)=>{let oe=l[m].meshless?0:l[m].skinned||u&&!l[m].foliage&&!l[m].terrain?4:3,fe=st(l[m]);d.push({p:s[m],pipe:se,vb:oe,t:f,c:fe}),A(f)(s[m],se,ae,oe,!0,fe)},Re=l.map(m=>{let se=D?D.wgsl(m.wgsl):m.wgsl,oe=_>0?y.wgsl(se,_):se,fe=Ue(m)&&M?M.wgsl(oe):oe,xe=!m.meshless&&V?V.wgsl(fe):fe,pe=P.samples>1&&!m.meshless?ht(xe):null,ze=x>0&&!m.blend&&!m.meshless,Ae=ze?wt(pe??xe,x):pe??xe,De=pe!==null&&/a(8|16)/.test(P.colors[0]),ye=pe!==null&&!De?yt(Ae):Ae,Fe=C>0&&!m.blend,Be=Fe?m.meshless?k.shaders.meshlessWgsl(ye,C,m.meshless.fs):k.shaders.wgsl(ye,C):ye,Me=Z!==void 0&&!m.blend,we=Me?Z.wgsl(Be,m.meshless?.fs):Be,ee=ie.get(we);return ee||(ee=t.createShaderModule({code:e.structs+Xe+we,label:"unit-pipeline"}),ie.set(we,ee)),{layout:m.terrain?I(Y.material):j,vertex:m.meshless?{module:ee,entryPoint:m.meshless.vs,buffers:[]}:m.crowd?{module:ee,entryPoint:g.stages.pbrEntry,buffers:H}:m.skinned?{module:ee,entryPoint:a.stages.pbrEntry,buffers:H}:m.foliage?{module:ee,entryPoint:o.stages.pbrEntry,buffers:Q}:m.terrain?{module:ee,entryPoint:"vs_terrain",buffers:Q}:{module:ee,entryPoint:m.indexed?"vs_pbr_indexed":"vs_pbr",buffers:K},fragment:{module:ee,entryPoint:m.meshless?.fs??"fs_pbr",constants:{HDR:P.hdr?1:0},targets:P.targets(m.blend?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,(ze?1<<x:0)|(Fe?1<<C:0)|(Me?3<<Z.slot:0)||void 0)},primitive:{topology:m.meshless?.strip?"triangle-strip":"triangle-list",cullMode:m.cull},depthStencil:{format:P.depthFormat,depthWriteEnabled:m.depthWrite,depthCompare:P.depthCompare},multisample:De?{count:P.samples,alphaToCoverageEnabled:!0}:{count:P.samples}}});if(!h?.async){Re.forEach((m,se)=>ve(se,t.createRenderPipeline(m)));return}return Promise.all(Re.map(m=>t.createRenderPipelineAsync(m))).then(m=>m.forEach((se,oe)=>ve(oe,se)))};return{addPipelines(f,s,l){let h=it(f,s,y),_=he(h.map(I=>ue(e.mode,I.ids,I.vs,l,I.k))),P=e.addVariant(I=>(b=I,he(h.map(j=>ue(e.mode^1,j.ids,j.vs,l,j.k)))));return _ instanceof Promise||P instanceof Promise?Promise.all([_,P]).then(()=>{}):void 0},createEnvironment(f,s,l){let h=t.createTexture({size:[s.cubeSize,s.cubeSize,6],format:"rgba16float",mipLevelCount:s.mipCount,usage:z,label:"env-cube"}),_=0;for(let j=0;j<s.mipCount;j++){let ie=Math.max(1,s.cubeSize>>j),ve=6*ie*ie*8;t.queue.writeTexture({texture:h,mipLevel:j},f,{offset:_,bytesPerRow:ie*8,rowsPerImage:ie},[ie,ie,6]),_+=ve}let P=t.createTexture({size:[s.lutSize,s.lutSize],format:"rg16float",usage:z,label:"env-lut"});t.queue.writeTexture({texture:P},f,{offset:_,bytesPerRow:s.lutSize*4},[s.lutSize,s.lutSize]);let I={cube:h,lut:P,binds:new Map};return I.binds.set(c,L(h,P,c)),q.set(l,I),{destroy:()=>{q.get(l)===I&&q.delete(l),d.length!==0&&ne(n(W,c)),h.destroy(),P.destroy()}}},beginFrame(f,s){d.length!==0&&(W=f,c=u?s:0,ne(n(W,c)))},createMaterial(f,s,l,h=0){G(f,s,l,h);let _=e.matBinds[l];return{destroy:()=>{e.matBinds[l]===_&&(e.matBinds[l]=void 0,e.materialLive[l]=0,e.dropBundles())}}}}}function Lt(e,r,a,u,o,g,x=0,y,k,D,M,V,J,Z,ce,Y){let C=k?.velocity??0,t=e.gl,U=e.st,v=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,v),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),U.invalidate();let w=at.map(c=>{let n=t.createTexture();return U.bindTexture0(n),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(c)),n}),X=new Map,p=t.getExtension("EXT_texture_filter_anisotropic"),T=c=>{if(c===0)return null;let n=X.get(c);if(n===void 0){n=t.createSampler();let i=E=>E===1?t.CLAMP_TO_EDGE:E===2?t.MIRRORED_REPEAT:t.REPEAT,d=c>>>6,b=(c&32)!==0;t.samplerParameteri(n,t.TEXTURE_WRAP_S,i(c&3)),t.samplerParameteri(n,t.TEXTURE_WRAP_T,i(c>>>2&3)),t.samplerParameteri(n,t.TEXTURE_MAG_FILTER,c&16?t.NEAREST:t.LINEAR),t.samplerParameteri(n,t.TEXTURE_MIN_FILTER,d===2?b?t.NEAREST:t.LINEAR:d===1?b?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:b?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),p&&(c&48)===0&&d===0&&t.samplerParameterf(n,p.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(p.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),X.set(c,n)}return n},F=(c,n,i,d=0)=>{U.bindTexture0(v),t.texSubImage2D(t.TEXTURE_2D,0,i%256*6,Math.floor(i/256),6,1,t.RGBA,t.FLOAT,c),e.matTex[i]=n.map((b,E)=>(b?e.texture(b)??b.raw:void 0)??w[E===2?1:0]),e.matSmp[i]=T(d),e.materialLive[i]=1};F(rt(),[null,null,null,null,null],0);let N=(c,n,i,d)=>{let b=t.createTexture(),E=t.createTexture();t.activeTexture(t.TEXTURE0+Le),t.bindTexture(t.TEXTURE_CUBE_MAP,b),t.texStorage2D(t.TEXTURE_CUBE_MAP,n,t.RGBA16F,c,c);let A=0;for(let H=0;H<n;H++){let K=Math.max(1,c>>H);for(let re=0;re<6;re++,A+=K*K*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+re,H,0,0,K,K,t.RGBA,t.HALF_FLOAT,d?d.subarray(A,A+K*K*4):new Uint16Array(K*K*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.activeTexture(t.TEXTURE0+ke),t.bindTexture(t.TEXTURE_2D,E),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,i,i),t.texSubImage2D(t.TEXTURE_2D,0,0,0,i,i,t.RG,t.HALF_FLOAT,d?d.subarray(A,A+i*i*2):new Uint16Array(i*i*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.activeTexture(t.TEXTURE0),U.invalidate(),S&&R(S),{cube:b,lut:E}},G=new Map,S=null,R=c=>{S=c,t.activeTexture(t.TEXTURE0+Le),t.bindTexture(t.TEXTURE_CUBE_MAP,J?.on?J.cube:c.cube),t.activeTexture(t.TEXTURE0+ke),t.bindTexture(t.TEXTURE_2D,c.lut),t.activeTexture(t.TEXTURE0)},z=N(1,1,1,null);if(J&&(J.changed=()=>R(S??z)),r&&o){let c=o.stages.caster;r.addCaster({p:Je,cls:806307,vs:c.glslVs,fs:c.glslFs,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_materials"),3),o.glProgram(n)}})}if(r&&Y?.caster(r),r&&r.indexUnit!==void 0){let c=r.indexUnit;r.addCaster({p:Ze,cls:672043,vs:Tt,fs:Te,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_instances"),0),t.uniform1i(t.getUniformLocation(n,"u_index"),c),t.uniform1i(t.getUniformLocation(n,"u_materials"),3)}})}if(r&&a){let c=a.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:et,cls:20779,vs:c,fs:Te,material:!0,setup(n){t.uniform1i(t.getUniformLocation(n,"u_materials"),3),a.glProgram(n)}})}if(r&&a&&g){let c=g.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),n=Te.split(g.stages.draw.glslFrom).join(g.stages.draw.glslTo);r.addCaster({p:tt,cls:90411,vs:c,fs:n,material:!0,setup(i){t.uniform1i(t.getUniformLocation(i,"u_materials"),3),g.glProgram(i)}})}let L=null,B=c=>c===e.mode?e.main:L.main,$=c=>c===e.mode?e.setPipeline:L.setPipeline,q=c=>{t.useProgram(c);let n=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",de],["t_mr",de+1],["t_normal",de+2],["t_occlusion",de+3],["t_emissive",de+4],["t_env",Le],["t_lut",ke],["u_prev_xf",31]];for(let[i,d]of n)t.uniform1i(t.getUniformLocation(c,i),d);r?.glProgram(c),D?.glProgram(c)};ce?.lit({source(c,n,i){let d=le({mask:!1,blend:!1},r?.glsl),b=D?D.glsl(d):d;return Se(V?V.glsl(b):b,c,n).replace("GLSL_STRUCTS",`#define HDR ${i?1:0}
`+e.structs+Pe)},program(c){q(c),V?.glProgram(c),U.invalidate(),R(S??z)}});let W=(c,n,i,d,b)=>{let E=B(c);e.meshTable();let A=`#define HDR ${E.hdr?1:0}
#define ALPHA_BLEND`,H=i.map(s=>{let l=D?D.glsl(s.glsl.fs):s.glsl.fs,h=b>0?y.glsl(l,b):l,_=Ue(s)&&M?M.glsl(h):h;return!s.meshless&&V?V.glsl(_):_}),K=i.map((s,l)=>E.samples>1&&!s.meshless?xt(H[l]):null),re=i.map(s=>x>0&&!s.blend&&!s.meshless),ae=i.map(s=>C>0&&!s.blend),ne=i.map(s=>Z!==void 0&&!s.blend),ue=(s,l)=>{let h=re[l]?Et(K[l]??H[l],x):K[l]??H[l],_=ae[l]?k.shaders.glslVs(s.glsl.vs):s.glsl.vs,P=ae[l]?k.shaders.glslFs(h,C):h,I=ne[l]?Z.glsl(P,!!s.meshless):P;return[_.replace("GLSL_STRUCTS",e.structs+Pe),I.replace("GLSL_STRUCTS",e.structs+Pe).replace("#define ALPHA_BLEND",A)]},f=s=>{i.forEach((l,h)=>{let _=s[h];t.uniformBlockBinding(_,t.getUniformBlockIndex(_,"Frame"),0),t.uniformBlockBinding(_,t.getUniformBlockIndex(_,"Draw"),1),t.uniformBlockBinding(_,t.getUniformBlockIndex(_,"Lighting"),2),q(_),b>0&&y.fluid?.glProgram(_),Ue(l)&&M?.glProgram(_),l.meshless||V?.glProgram(_),!l.skinned&&!l.foliage&&!l.terrain&&u?.glProgram(_),l.crowd?g?.glProgram(_):l.skinned&&a?.glProgram(_),l.foliage&&o?.glProgram(_),l.terrain&&Y?.glProgram(_),$(c)(n[h],_,{cull:l.cull==="back",blend:l.blend,depthWrite:l.depthWrite,a2c:K[h]!==null,outputs:(re[h]?1<<x:0)|(ae[h]?1<<C:0)|(ne[h]?3<<Z.slot:0)},st(l))}),U.invalidate(),R(S??z)};if(!d?.async){f(i.map((s,l)=>{let[h,_]=ue(s,l);return e.compile(h,_)}));return}return e.compileAsync(i.map(ue)).then(f)};return{addPipelines(c,n,i){let d=it(c,n,y),b=he(d.map(A=>W(e.mode,A.ids,A.vs,i,A.k))),E=e.addVariant(A=>(L=A,he(d.map(H=>W(e.mode^1,H.ids,H.vs,i,H.k)))));return b instanceof Promise||E instanceof Promise?Promise.all([b,E]).then(()=>{}):void 0},createEnvironment(c,n,i){let d=new Uint16Array(c.buffer,c.byteOffset,c.byteLength>>>1),b=N(n.cubeSize,n.mipCount,n.lutSize,d);return G.set(i,b),{destroy:()=>{G.get(i)===b&&G.delete(i),S===b&&R(z),t.deleteTexture(b.cube),t.deleteTexture(b.lut)}}},beginFrame(c,n){let i=(c!==0?G.get(c):void 0)??z;i!==S&&R(i),u?.glBind(n)},createMaterial(c,n,i,d=0){F(c,n,i,d);let b=e.matTex[i];return{destroy:()=>{e.matTex[i]===b&&(e.matTex[i]=void 0,e.matSmp[i]=void 0,e.materialLive[i]=0)}}}}}function kt(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let a=e.ext.ssao?.slot??0,u=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?Pt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,u,e.ext.water,e.ext.terrain):Lt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,u,e.ext.water,e.ext.terrain)}var $e=19799,Ut=5;function Nt(e,r){let a=[],u=e?.wgsl,o=e?.glsl,g=r?.wgsl,x=r?.glsl;for(let y=0;y<8;y++){let k=(y&1)===1,D=(y&2)===2,M=(y&4)===4;a.push({wgsl:te({mask:D,blend:!1},u,void 0,g),glsl:{vs:Ve(k,x),fs:le({mask:D,blend:!1},o,x)},indexed:k,cull:M?"none":"back",blend:!1,depthWrite:!0})}for(let y of[!1,!0])for(let k of[!1,!0])a.push({wgsl:te({mask:!1,blend:!0},u,void 0,g),glsl:{vs:Ve(k,x),fs:le({mask:!1,blend:!0},o,x)},indexed:k,cull:y?"none":"back",blend:!0,depthWrite:!1});return a}var St=[18,20,46,48,50,52];function Rt(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([a,u,o])=>({wgsl:te({mask:a,blend:u},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:le({mask:a,blend:u},r?.glsl)},indexed:!1,cull:o?"none":"back",blend:u,depthWrite:!u,skinned:!0}))}function zt(e,r){let a=e.stages,u=a.draw,o=(g,x,y)=>{if(!g.includes(x))throw new Error("render-pbr: the crowd draw uniform line is missing ("+x+")");return g.replace(x,y)};return[!1,!0].map(g=>({wgsl:o(te({mask:g,blend:!1},r?.wgsl,a.pbrWgsl),u.wgslFrom,u.wgslTo),glsl:{vs:a.pbrGlslVs,fs:o(le({mask:g,blend:!1},r?.glsl),u.glslFrom,u.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function At(e,r){let a=e.stages,u=a.draw,o=(g,x,y)=>{if(!g.includes(x))throw new Error("render-pbr: the foliage draw uniform line is missing ("+x+")");return g.replace(x,y)};return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([g,x])=>({wgsl:o(te({mask:g,blend:!1},r?.wgsl,a.pbrWgsl),u.wgslFrom,u.wgslTo),glsl:{vs:a.pbrGlslVs,fs:o(le({mask:g,blend:!1},r?.glsl),u.glslFrom,u.glslTo)},indexed:!1,cull:x,blend:!1,depthWrite:!0,foliage:!0}))}function Dt(e,r){let a=e.stages,u=a.draw,o=a.impostor,g=(x,y,k)=>{if(!x.includes(y))throw new Error("render-pbr: the foliage draw uniform line is missing ("+y+")");return x.replace(y,k)};return{wgsl:g(te({mask:!0,blend:!1},r?.wgsl,a.pbrWgsl+o.wgsl),u.wgslFrom,u.wgslTo),glsl:{vs:o.glslVs,fs:Se(g(le({mask:!0,blend:!1},r?.glsl),u.glslFrom,u.glslTo),o.glslFsIns,o.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:o.vsEntry,fs:o.fsEntry}}}function Ft(e,r){let a=e.stages,u=a.draw,o=a.grass,g=(x,y,k)=>{if(!x.includes(y))throw new Error("render-pbr: the foliage draw uniform line is missing ("+y+")");return x.replace(y,k)};return{wgsl:g(te({mask:!1,blend:!1},r?.wgsl,a.pbrWgsl+o.wgsl),u.wgslFrom,u.wgslTo),glsl:{vs:o.glslVs,fs:Se(g(le({mask:!1,blend:!1},r?.glsl),u.glslFrom,u.glslTo),o.glslFsIns,o.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:o.vsEntry,fs:o.fsEntry,strip:!0}}}var Bt=(e,r)=>{let a={mask:!1,blend:!1};return e.variant(te(a,r?.wgsl,e.stages),le(a,r?.glsl))};function Gt(e){kt(e.render);let r=performance.now(),a=Nt(e.render.ext?.shadow,e.render.ext?.lightmap),u=e.render.seam,o=e.options?.pipelines==="sync",g=!o&&(!u||!("parallelCompile"in u)||u.parallelCompile),x=e.render.ext?.anim,y=x?Rt(x,e.render.ext?.shadow):[],k=e.render.ext?.crowd,D=k&&x?zt(k,e.render.ext?.shadow):[],M=e.render.ext?.foliage,V=M?At(M,e.render.ext?.shadow):[],J=M?[Dt(M,e.render.ext?.shadow),Ft(M,e.render.ext?.shadow)]:[],Z=e.render.ext?.terrain,ce=Promise.all([...Z?[e.render.addPipelines(54,[Bt(Z,e.render.ext?.shadow)],{async:!o})]:[],e.render.addPipelines(4,a,{async:!o}),...y.map((v,w)=>e.render.addPipelines(St[w],[v],{async:!o})),...D.map((v,w)=>e.render.addPipelines(36+2*w,[v],{async:!o})),...V.map((v,w)=>e.render.addPipelines(26+2*w,[v],{async:!o})),...J.map((v,w)=>e.render.addPipelines(32+2*w,[v],{async:!o}))]).then(()=>{e.report?.("render-pbr.pipelines",{count:a.length+y.length+D.length+V.length+J.length+(Z?1:0),ms:+(performance.now()-r).toFixed(1),async:g})});e.addLoader({kind:13,async load(v,w,X){let p=new Uint8Array(await(await e.fetchBytes(v,w)).arrayBuffer()),T=new DataView(p.buffer,p.byteOffset,p.byteLength),F=p.byteLength>=8&&T.getUint16(0,!0)===$e,N=F?T.getUint16(2,!0):0,G=F?T.getUint32(4,!0):0;if(!F||N!==1||G<184||G>p.byteLength)throw{assetError:4};let S=p.subarray(0,G),R=e.render.ext?.pbr;if(!R)return{resource:{destroy(){}},residentKib:0,meta:S};let z=8,L={cubeSize:T.getUint32(z+148,!0),mipCount:T.getUint32(z+152,!0),lutSize:T.getUint32(z+156,!0)},B=T.getUint32(z+160,!0);if(L.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:S};let $=lt(L);if(L.cubeSize===0||L.cubeSize>2048||L.mipCount>12||L.cubeSize>>L.mipCount-1===0||L.lutSize===0||L.lutSize>1024||B<G||(B&1)!==0||B+$>p.byteLength)throw{assetError:4};return{resource:R.createEnvironment(p.subarray(B,B+$),L,X),residentKib:Math.ceil($/1024),meta:S}}});let Y=(v,w,X,p)=>{let T=[],F=0;for(let N=0;N<Ut;N++){if(!(p&1<<N)){T.push(null);continue}if(X+8*(F+1)>v.byteLength)throw{assetError:4};T.push(w.getBigUint64(X+8*F++,!0))}return T},C={pending:0,swapped:0,failed:0},t=()=>e.report?.("render-pbr.textures",{...C}),U=(v,w,X,p,T,F,N)=>{let G=new Float32Array(v.buffer.slice(v.byteOffset+X,v.byteOffset+p)),S=Y(v,w,T,F),R=G.slice();for(let n=0;n<4;n++)R[n]*=w.getFloat32(p+16+4*n,!0);let z=w.getUint32(p+4,!0);if(F&16){let n=z&2?w.getUint32(p+8,!0):0,i=2**-(n>>>24)/255;for(let d=0;d<3;d++)R[4+d]*=(n>>>8*d&255)*i}if(F&2&&z&2){let n=w.getUint32(p+12,!0);R[9]*=(n&255)/255,R[8]*=(n>>>8&255)/255}w.getUint32(X+48+12,!0)&1&&(R[3]=1);let L=new AbortController,B=[],$=0;for(let n of S){if(n===null){B.push(Promise.resolve(null));continue}$+=e.depResidentKib?.(n)??0,B.push(e.loadDep(n,L.signal,{low:!0,stream:!0}))}let q=e.render.createMaterial(R,[null,null,null,null,null],N),W=!1,c=[];return C.pending++,t(),Promise.allSettled(B).then(n=>{C.pending--;let i=[],d=null;for(let E of n)E.status==="fulfilled"?E.value&&i.push(E.value.resource):d??=E.reason;if(W||d!==null){for(let E of i)E.destroy();if(!W){C.failed++;let E=d?.assetError!==void 0?`asset error ${d.assetError}`:String(d);console.warn(`weft: material ${N}: a texture did not load (${E}); it stays in its average colour`)}t();return}let b=n.map(E=>{let A=E.value;return A?A.inner??A.resource:null});try{q=e.render.createMaterial(G,b,N,z>>>8&255),c=i,C.swapped++}catch(E){for(let A of i)A.destroy();C.failed++,console.warn(`weft: material ${N}: ${String(E)}`)}t()}),{resource:{destroy:()=>{W=!0,L.abort(),q.destroy();for(let n of c)n.destroy()}},residentKib:$}};return e.addLoader({kind:3,gpuKind:"material",async load(v,w,X){let p=new Uint8Array(await(await e.fetchBytes(v,w)).arrayBuffer()),T=new DataView(p.buffer,p.byteOffset,p.byteLength),F=8,N=F+96,G=N+0,S=N+32;if(p.byteLength<S||T.getUint16(0,!0)!==$e||T.getUint32(4,!0)!==p.byteLength)throw{assetError:4};let R=T.getUint32(G,!0);if((T.getUint32(N+4,!0)&1)!==0)return U(p,T,F,N,S,R,X);let z=Y(p,T,S,R).map(i=>i===null?null:e.loadDep(i,w,{stream:!0})),L=await Promise.allSettled(z.map(i=>i??Promise.resolve(null))),B=[],$=null;for(let i of L)i.status==="fulfilled"?i.value&&B.push(i.value.resource):$??=i.reason;if($!==null||w.aborted){for(let i of B)i.destroy();throw $??w.reason??new Error("aborted")}let q=L.map(i=>{let d=i.value;return d?d.inner??d.resource:null}),W=new Float32Array(p.buffer.slice(p.byteOffset+F,p.byteOffset+N)),c;try{c=e.render.createMaterial(W,q,X,T.getUint32(N+4,!0)>>>8&255)}catch(i){for(let d of B)d.destroy();throw i}let n=L.reduce((i,d)=>i+(d.value?.residentKib??0),0);return{resource:{destroy:()=>{c.destroy();for(let i of B)i.destroy()}},residentKib:n}}}),ce}export{St as SKINNED_IDS,Gt as installWorker,zt as pbrCrowdVariants,At as pbrFoliageVariants,Ft as pbrGrassVariant,Dt as pbrImpostorVariant,Rt as pbrSkinnedVariants,Nt as pbrVariants};
