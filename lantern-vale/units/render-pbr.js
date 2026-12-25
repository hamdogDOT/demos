var Lt=e=>{let r=e.lutSize*e.lutSize*4;for(let a=0;a<e.mipCount;a++)r+=6*Math.max(1,e.cubeSize>>a)**2*8;return r},kt=`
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

`,zt=`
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

`,Ut=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,Nt=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,Rt=256,ft=1024;var St=48,Mt=256,cr=1<<20,ur=ft*32,fr=ft*4,dr=Mt*St,Te=1,Ee=2,Pe=4,Ge=e=>(e>>>8&15)<<6,at=e=>{let r=(e&Ee?e&Pe?14:12:4+(e&Te?2:0)+(e&Pe?4:0))|Ge(e);return[r,r+1]},Ft=(e,r)=>{let a=(e&Pe)!==0,l=e&Ee?a?50:48:e&Te?a?52:20:a?46:18;return(r?[l,...e&Ee?[a?46:18]:[],e&Te&&!(e&Ee)?38:36]:[l]).map(n=>n|Ge(e))},it=e=>[(e&Pe?30:(e&3)===Te?28:26)|Ge(e)],dt=class{constructor(e){this.h=e}defs=new Map;made=new Map;flags=new Set;hasFoliage=!1;other=!1;stats={made:0,of:0,late:0,failed:0,waited:0};changed;add(e){for(let r of e)r.ids.forEach((a,l)=>this.defs.set(a,{v:r.vs[l],k:r.k}));this.stats.of=this.defs.size}variant(){return this.other=!0,this.all([...this.made.keys()],[this.h.mode^1])}async all(e,r){let a=new Map;for(let l of e){let n=this.defs.get(l).k;a.set(n,[...a.get(n)??[],l])}await Promise.all(r.flatMap(l=>[...a].map(([n,o])=>this.h.build(l,o,o.map(b=>this.defs.get(b).v),{async:!0},n))))}need(e,r){let a=[...new Set(e)].filter(o=>this.defs.has(o)),l=a.filter(o=>!this.made.has(o));if(l.length>0){let o=performance.now(),b=this.all(l,this.other?[this.h.mode,this.h.mode^1]:[this.h.mode]).then(()=>{this.stats.made+=l.length,this.stats.waited=Math.max(this.stats.waited,Math.round(performance.now()-o)),this.changed?.()},_=>{for(let S of l)this.made.delete(S);throw this.stats.failed+=l.length,this.changed?.(),new Error(`render-pbr pipelines ${l.join(", ")}: ${_ instanceof Error?_.message:String(_)}`)});b.catch(()=>{});for(let _ of l)this.made.set(_,b)}let n=Promise.all(a.map(o=>this.made.get(o))).then(()=>{},o=>{throw console.error(`[weft/render-pbr] ${r} cannot be drawn: ${o.message}`),{assetError:4}});return n.catch(()=>{}),n}material(e,r){return this.flags.add(e),this.need(this.hasFoliage?[...at(e),...it(e)]:at(e),r)}skinned(e,r){return this.need(Ft(e,this.h.crowd),r)}foliage(e){return this.hasFoliage=!0,this.need([...this.flags].flatMap(it),e)}late(e){let r=this.defs.get(e);if(!r)return 0;try{this.h.build(this.h.mode,[e],[r.v],void 0,r.k)}catch(a){return this.defs.delete(e),console.error(`[weft/render-pbr] pipeline ${e}: ${a instanceof Error?a.message:String(a)}`),0}return this.made.has(e)||(this.made.set(e,Promise.resolve()),this.other&&this.all([e],[this.h.mode^1]).catch(()=>{})),this.stats.made++,this.stats.late++,this.changed?.(),console.warn(`[weft/render-pbr] pipeline ${e} was made in the frame that draws it: no loader asked for it`),this.h.classOf(r.v)}},At=`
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
`,Dt=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,gt=(e,r,a)=>`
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
`,Bt=`
fn fog_share(p: vec3<f32>) -> f32 {${gt("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Vt=`
float fog_share(vec3 p) {${gt("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Le="sh9_irradiance(N) / PI * occlusion";function ce(e,r,a,l){return`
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
${r?r.decl+r.fn:""}${l?l.decl+l.fn:""}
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

${At}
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

${Dt}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${l?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${l?.vsOut??""}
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
  o.uv = v.uv;${l?.vs??""}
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

${Bt}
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
  // The split sum and multiple scattering (Fdez-Aguera 2019) without his k_s, which counts a rough edge's Fresnel twice (as three.js, Bevy, Babylon.js).
  let fss = f0 * lut.x + lut.y;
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
  var color = pbr_light(i.world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${l?l.ambient(Le):Le});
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
`}var Ot="int ii = gl_InstanceID + int(dh.x);",mt=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function st(e,r){return`#version 300 es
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
  ${e?mt:Ot}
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
}`}var ke=256;function fe(e,r,a){return`#version 300 es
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
${Vt}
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ke}) * 6 + k, m / ${ke}), 0); }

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
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${a?a.ambient(Le):Le});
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
}`}var ze="if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth",Ue="if (base.a < alphaUv.x) discard;",vt=(e,r)=>r.split("discard").length>e.split("discard").length;function $t(e){return e.includes(ze)?Q(e.replace(ze,"let cov = select((base.a - p.alpha_uv.x) / max(fwidth(base.a), 1e-4) + 0.5, 1.0, p.alpha_uv.x <= 0.0); // review I2: cutoff 0 = OPAQUE (pipeline 30)"),"var alpha = select(1.0, base.a, ALPHA_BLEND);","var alpha = cov;","coverage"):null}function Ct(e){return e.includes(Ue)?Q(e.replace(Ue,"float fw = fwidth(base.a); float cov = alphaUv.x <= 0.0 ? 1.0 : (base.a - alphaUv.x) / max(fw, 1e-4) + 0.5;"),"o = vec4(outc, 1.0);","o = vec4(outc, cov);","coverage"):null}var pt="render-pbr: no alpha test";function It(e){let r=e.indexOf(ze),a=e.lastIndexOf("  let p = materials[dh.user1];",r);if(r<0)throw new Error(pt);return Q(e,`struct VsOut {
  @builtin`,`struct VsOut {
  @invariant @builtin`,"first")+`
@fragment
fn fs_first(i: VsOut) {
`+e.slice(a,r)+ze+`
}
`}function Ht(e){let r=e.indexOf(Ue);if(r<0)throw new Error(pt);return e.slice(0,r)+Ue+`
}`}var Xt=e=>Q(e,`
void main() {`,`
invariant gl_Position;
void main() {`,"first");function Q(e,r,a,l="ssao"){let n=e.indexOf(r);if(n<0||e.indexOf(r,n+1)>=0)throw new Error("render-pbr: "+l+" anchor "+r.slice(0,40));return e.slice(0,n)+a+e.slice(n+r.length)}var lt=`fn cov_mask(c: f32, fc: vec2<f32>) -> u32 {
  let r = (u32(fc.x) & 1u) + 2u * (u32(fc.y) & 1u);
  let n = u32(clamp(floor(c * 4.0 + (f32((0x1320u >> (r * 4u)) & 15u) + 0.5) * 0.25), 0.0, 4.0));
  let m = (1u << n) - 1u;
  return ((m << r) | (m >> (4u - r))) & 15u;
}
`,nt=`  let cov_m = cov_mask(cov, i.pos.xy);
`;function Gt(e){let r="mask";if(e.includes("struct FsSsao {")){let l=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\(\d+\) s: vec4<f32>(?= \})/.exec(e)?.[0]??"struct FsSsao { c, s }",n=Q(e,l,l+", @builtin(sample_mask) m: u32",r);return n=Q(n,"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }",nt+"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn, cov_m); }",r),n=Q(n,"  return FsSsao(vec4(out, alpha), sn);","  return FsSsao(vec4(out, alpha), sn, cov_m);",r),lt+n}let a=Q(e,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsCov {
  let p = materials[dh.user1];`,r);return a=Q(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",nt+"  if (HDR) { return FsCov(vec4(color * lighting.exposure_flags.x, alpha), cov_m); }",r),a=Q(a,"  return vec4(out, alpha);","  return FsCov(vec4(out, alpha), cov_m);",r),`struct FsCov { @location(0) c: vec4<f32>, @builtin(sample_mask) m: u32 }
`+lt+a}var qe=`  color += ambient;
`,ht=`  ssao_ind = color;
`+qe,bt=` * occlusion);
  return color;`,_t=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function qt(e,r){let a=Q(Q(e,qe,ht),bt,_t);return a=Q(a,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsSsao {
  let p = materials[dh.user1];`),a=Q(a,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",`  let sn = vec4(N * 0.5 + 0.5, select(clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0), 0.0, unlit));
  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }`),a=Q(a,"  return vec4(out, alpha);","  return FsSsao(vec4(out, alpha), sn);"),`struct FsSsao { @location(0) c: vec4<f32>, @location(${r}) s: vec4<f32> }
var<private> ssao_ind: vec3<f32>;
const SSAO_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
`+a}function Wt(e,r){let a=Q(Q(e,qe,ht),bt,_t);return a=Q(a,"out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = ${r}) out vec4 o_ssao;
vec3 ssao_ind;`),Q(a,"  vec3 outc = out_rgb(",`  const vec3 SSAO_Y = vec3(0.2126, 0.7152, 0.0722);
  o_ssao = vec4(N * 0.5 + 0.5, unlit ? 0.0 : clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0));
  vec3 outc = out_rgb(`)}function We(e,r,a){let l=e.indexOf("in vec3 v_world;"),n=e.indexOf("out vec4 o;"),o=e.indexOf(`
void main() {`);if(l<0||n<l||o<n)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return e.slice(0,l)+r+e.slice(n,o)+`
`+a}var De=`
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
`,Kt=`#version 300 es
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
  ${mt.replace("dh.x","u_first")}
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
}`,Be=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ke}) * 6 + k, m / ${ke}), 0); }
void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,ot=kt+xe+ye,Ve=zt+Ut+Nt,ae=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],Ce=16,Ie=58,He=19,xt=42,yt=44,ct=["repeat","clamp-to-edge","mirror-repeat","repeat"],_e=4,Oe=9,$e=10;function wt(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var Et=[[255,255,255,255],[128,128,255,255]],Xe=e=>!e.skinned&&!e.meshless;function Tt(e,r,a){let l=[{ids:r.map((n,o)=>e+o),vs:[...r],k:0}];for(let n=1;n<=(a?.count??0);n++)l.push({ids:r.flatMap((o,b)=>o.meshless||o.terrain?[]:[e+b|n<<6]),vs:r.filter(o=>!o.meshless&&!o.terrain),k:n});return l}var Ne=e=>e.some(r=>r instanceof Promise)?Promise.all(e).then(()=>{}):void 0,Re=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,jt=5,Qt=300;function Ke(e,r,a,l,n){if(clearTimeout(e.timer),!(!e.again||e.gone))if(r.on){let o=e.cube;e.cube=null,n(),o!==null&&l(o)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(o=>{!e.gone&&!r.on&&(e.cube=a(o),n()),e.waited=0}).catch(o=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",o),e.waited=Math.min(e.waited?e.waited*2:jt,Qt),!e.gone&&!r.on&&(e.timer=setTimeout(()=>Ke(e,r,a,l,n),e.waited*1e3))}).finally(()=>{e.busy=!1}))}function Zt(e,r,a,l,n,o,b=0,_,S,X,K,Z,G,oe,de,le){let ee=S?.prevView?S.velocity:0,t=e.device,F=GPUShaderStage.FRAGMENT,E=GPUShaderStage.VERTEX,ie=t.createBuffer({size:e.caps.maxMaterials*96,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),he=t.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),x=t.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:F,sampler:{type:"filtering"}},...[1,2,3,4,5].map(c=>({binding:c,visibility:c===1?E|F:F,texture:{sampleType:"float"}}))]}),T=Et.map(c=>{let f=t.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return t.queue.writeTexture({texture:f},new Uint8Array(c),{bytesPerRow:4},[1,1]),f.createView()}),re=new Map([[0,he]]),y=c=>{let f=re.get(c);if(f===void 0){let g=(c&48)===0&&c>>>6!==1;f=t.createSampler({addressModeU:ct[c&3],addressModeV:ct[c>>>2&3],magFilter:c&16?"nearest":"linear",minFilter:c&32?"nearest":"linear",mipmapFilter:c>>>6===1?"nearest":"linear",lodMaxClamp:c>>>6===2?0:32,maxAnisotropy:g&&!(c>>>6)?4:1}),re.set(c,f)}return f},P=(c,f,g,R=0)=>{t.queue.writeBuffer(ie,g*96,c);let $=f.map((w,C)=>{let J=w?e.texture(w)??w.raw:void 0;return J?J.createView():T[C===2?1:0]});e.matBinds[g]=t.createBindGroup({layout:x,entries:[{binding:0,resource:y(R)},...$.map((w,C)=>({binding:C+1,resource:w}))]}),e.materialLive[g]=1,e.dropBundles()};P(wt(),[null,null,null,null,null],0);let B=t.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:E|F,buffer:{type:"uniform"}},{binding:1,visibility:E,buffer:{type:"read-only-storage"}},{binding:2,visibility:E,buffer:{type:"read-only-storage"}},{binding:3,visibility:E|F,buffer:{type:"uniform"}},{binding:4,visibility:E,buffer:{type:"read-only-storage"}},{binding:5,visibility:E|F,buffer:{type:"read-only-storage"}},{binding:6,visibility:F,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:F,texture:{sampleType:"float"}},{binding:8,visibility:F,sampler:{type:"filtering"}},...r?r.bglEntries():[],...a?[a.bglEntry()]:[],...l?[l.bglEntry()]:[],...n?[n.bglEntry()]:[],...n?.cull?[n.cull.listBglEntry()]:[],...o?o.bglEntries():[],...ee>0?[{binding:18,visibility:E,texture:{sampleType:"unfilterable-float"}}]:[],...X?X.bglEntries():[],...K?K.bglEntries():[],...Z?Z.bglEntries():[],...le?le.bglEntries():[],..._?.fluid?_.fluid.bglEntries():[]]}),V=t.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),q=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,H=(c,f,g)=>t.createBindGroup({layout:B,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.store?.use()??e.instances}},{binding:2,resource:{buffer:e.index}},{binding:3,resource:{buffer:e.ring,offset:Rt,size:512}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ie}},{binding:6,resource:(G&&(G.on||c===null)?G.cube:c).createView({dimension:"cube"})},{binding:7,resource:f.createView()},{binding:8,resource:V},...r?r.bindEntries():[],...a?[a.bindEntry()]:[],...l?[{binding:13,resource:l.view(g)}]:[],...n?[n.bindEntry()]:[],...n?.cull?[n.cull.listBindEntry()]:[],...o?o.bindEntries():[],...ee>0?[{binding:18,resource:S.prevView}]:[],...X?X.bindEntries():[],...K?K.bindEntries():[],...Z?Z.bindEntries():[],...le?le.bindEntries():[],..._?.fluid?_.fluid.bindEntries():[]]}),O=null,j=()=>O??={cube:t.createTexture({size:[1,1,6],format:"rgba16float",usage:q,label:"env-none"}),lut:t.createTexture({size:[1,1],format:"rg16float",usage:q,label:"env-lut-none"}),binds:new Map},z=new Map,M=0,A=0,Y=(c,f)=>{let g=(c!==0?z.get(c):void 0)??j(),R=g.binds.get(f);return R||g.binds.set(f,R=H(g.cube,g.lut,f)),R},te=()=>{for(let c of z.values())c.binds.clear();O?.binds.clear(),N!==null&&me(Y(M,A))};for(let c of[K,Z,_?.fluid])c&&(c.changed=te);e.store?.use(te),S&&(S.prevMoved=te);let se=null;n&&(n.moved=c=>{te(),c&&se?.()}),G&&(G.changed=()=>{te();for(let c of z.values())Ke(c,G,c.make,f=>f.destroy(),te)});let i=[],u=null,s=c=>c===e.mode?e.main:u.main,v=c=>c===e.mode?e.setPipeline:u.setPipeline,p=a?[...ae,a.vbLayout]:ae,U=l?[...ae,l.vbLayout]:ae;if(l?.onChange(te),r&&n){let c=t.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:E,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:E,buffer:{type:"read-only-storage"}},{binding:5,visibility:E|F,buffer:{type:"read-only-storage"}},n.bglEntry()]}),f=()=>t.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ie}},n.bindEntry()]}),g=f();se=()=>{let w=f();r.rebind(Ce,w),r.rebind(Ie,w)};let R=t.createPipelineLayout({bindGroupLayouts:[c,x,e.drawBgl]}),$=(w,C,J,h,m,D)=>{let k=t.createShaderModule({code:e.structs+xe+ye+h.wgsl,label:w});r.addCaster({p:C,cls:J,vb:m,material:!0,bind:g,desc:{label:w,layout:R,vertex:{module:k,entryPoint:h.vsEntry,buffers:D},fragment:{module:k,entryPoint:h.fsEntry,targets:[]}}})};$("foliage-caster",Ce,806307,n.stages.caster,[0,1,2],ae),$("impostor-caster",Ie,7097769,n.stages.impostorCaster,[],[])}r&&le?.caster(r);let L=r?.casterList?.();if(r&&L){let c=t.createBindGroupLayout({label:"frame-mask-caster",entries:[{binding:0,visibility:E,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:E,buffer:{type:"read-only-storage"}},{binding:2,visibility:E,buffer:{type:"read-only-storage"}},{binding:4,visibility:E,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}}]}),f=t.createShaderModule({code:e.structs+xe+ye+De,label:"mask-caster"}),g=R=>t.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:R}},{binding:2,resource:{buffer:L}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ie}}]});r.addCaster({p:He,cls:672043,vb:[0,2],material:!0,bind:g(e.store?.use(R=>r.rebind(He,g(R)))??e.instances),desc:{label:"mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[c,x,e.drawBgl]}),vertex:{module:f,entryPoint:"vs_mask_caster",buffers:[ae[0],ae[2]]},fragment:{module:f,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a){let c=t.createBindGroupLayout({label:"frame-skin-mask-caster",entries:[{binding:0,visibility:E,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:E,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}},a.bglEntry()]}),f=a.stages,g=t.createShaderModule({code:e.structs+xe+ye+De+f.maskCasterWgsl,label:"skin-mask-caster"});r.addCaster({p:xt,cls:20779,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ie}},a.bindEntry()]}),desc:{label:"skin-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[c,x,e.drawBgl]}),vertex:{module:g,entryPoint:f.maskCasterEntry,buffers:[ae[0],ae[2],a.vbLayout]},fragment:{module:g,entryPoint:"fs_mask_caster",targets:[]}}})}if(r&&a&&o){let c=t.createBindGroupLayout({label:"frame-crowd-mask-caster",entries:[{binding:0,visibility:E,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:E,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}},...o.bglEntries()]}),f=o.stages,g=e.structs+xe+ye+De.split(f.draw.wgslFrom).join(f.draw.wgslTo)+f.maskCasterWgsl,R=t.createShaderModule({code:g,label:"crowd-mask-caster"});r.addCaster({p:yt,cls:90411,vb:[0,2,3],material:!0,bind:t.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ie}},...o.bindEntries()]}),desc:{label:"crowd-mask-caster",layout:t.createPipelineLayout({bindGroupLayouts:[c,x,e.drawBgl]}),vertex:{module:R,entryPoint:f.maskCasterEntry,buffers:[ae[0],ae[2],a.vbLayout]},fragment:{module:R,entryPoint:"fs_mask_caster",targets:[]}}})}let N=null,me=c=>{if(c!==N){N=c;for(let f=0;f<i.length;f++){let g=i[f];(g.t===e.mode?e.setPipeline:u.setPipeline)(g.p,g.pipe,c,g.vb,!0,g.c)}e.dropBundles()}};if(de){let c=X?X.wgsl(ce({mask:!1,blend:!1},r?.wgsl)):ce({mask:!1,blend:!1},r?.wgsl);de.lit({code:e.structs+ot+(Z?Z.wgsl(c):c),layout:B,group:()=>N??=Y(M,A)})}let ve=(c,f,g,R,$)=>{let w=s(c),C=d=>t.createPipelineLayout({bindGroupLayouts:[B,d,e.drawBgl]}),J=C(x),h=new Map;N??=Y(M,A);let m=(d,W,ge)=>{ge&&e.depthFirst.set(W,ge);let ue=g[d].meshless?0:g[d].skinned||l&&!g[d].foliage&&!g[d].terrain?4:3,be=Re(g[d]);i.push({p:f[d],pipe:W,vb:ue,t:c,c:be}),v(c)(f[d],W,N,ue,!0,be)},D=[],k=g.map((d,W)=>{let ge=X?X.wgsl(d.wgsl):d.wgsl,ue=$>0?_.wgsl(ge,$):ge,be=Xe(d)&&K?K.wgsl(ue):ue,Se=!d.meshless&&Z?Z.wgsl(be):be,we=w.samples>1&&!d.meshless?$t(Se):null,je=b>0&&!d.blend&&!d.meshless,Qe=je?qt(we??Se,b):we??Se,Ze=we!==null&&/a(8|16)/.test(w.colors[0]),Me=we!==null&&!Ze?Gt(Qe):Qe,Ye=ee>0&&!d.blend,Je=Ye?d.meshless?S.shaders.meshlessWgsl(Me,ee,d.meshless.fs):S.shaders.wgsl(Me,ee):Me,et=oe!==void 0&&!d.blend,tt=et?oe.wgsl(Je,d.meshless?.fs):Je,rt=d.depthFirst===!0&&w.samples===1&&!vt(ge,ue),Fe=rt?It(tt):tt,ne=h.get(Fe);ne||(ne=t.createShaderModule({code:e.structs+ot+Fe,label:"unit-pipeline"}),h.set(Fe,ne));let Ae={layout:d.terrain?C(le.material):J,vertex:d.meshless?{module:ne,entryPoint:d.meshless.vs,buffers:[]}:d.crowd?{module:ne,entryPoint:o.stages.pbrEntry,buffers:p}:d.skinned?{module:ne,entryPoint:a.stages.pbrEntry,buffers:p}:d.foliage?{module:ne,entryPoint:n.stages.pbrEntry,buffers:ae}:d.terrain?{module:ne,entryPoint:"vs_terrain",buffers:ae}:{module:ne,entryPoint:d.indexed?"vs_pbr_indexed":"vs_pbr",buffers:U},fragment:{module:ne,entryPoint:d.meshless?.fs??"fs_pbr",constants:{HDR:w.hdr?1:0},targets:w.targets(d.blend?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,(je?1<<b:0)|(Ye?1<<ee:0)|(et?3<<oe.slot:0)||void 0)},primitive:{topology:d.meshless?.strip?"triangle-strip":"triangle-list",cullMode:d.cull},depthStencil:{format:w.depthFormat,depthWriteEnabled:d.depthWrite,depthCompare:w.depthCompare},multisample:Ze?{count:w.samples,alphaToCoverageEnabled:!0}:{count:w.samples}};return rt?(D[W]={...Ae,fragment:{module:ne,entryPoint:"fs_first",targets:w.colors.map(Pt=>({format:Pt,writeMask:0}))}},{...Ae,depthStencil:{format:w.depthFormat,depthWriteEnabled:!1,depthCompare:"equal"}}):Ae});if(!R?.async){k.forEach((d,W)=>m(W,t.createRenderPipeline(d),D[W]&&t.createRenderPipeline(D[W])));return}let I=d=>Promise.all(d.map(W=>W&&t.createRenderPipelineAsync(W)));return Promise.all([I(k),I(D)]).then(([d,W])=>d.forEach((ge,ue)=>m(ue,ge,W[ue])))},pe;return{get use(){return pe},addPipelines(c,f,g){let R=Tt(c,f,_);if(g?.lazy){if(!pe){let C=pe=new dt({get mode(){return e.mode},build:ve,classOf:Re,crowd:o!==void 0});e.addVariant(J=>(u=J,C.variant()))}pe.add(R);return}let $=Ne(R.map(C=>ve(e.mode,C.ids,C.vs,g,C.k))),w=e.addVariant(C=>(u=C,Ne(R.map(J=>ve(e.mode^1,J.ids,J.vs,g,J.k)))));return $ instanceof Promise||w instanceof Promise?Promise.all([$,w]).then(()=>{}):void 0},createEnvironment(c,f,g,R){let $=Array.from({length:f.mipCount},(D,k)=>Math.max(1,f.cubeSize>>k)),w=$.reduce((D,k)=>D+6*k*k*8,0),C=D=>{let k=t.createTexture({size:[f.cubeSize,f.cubeSize,6],format:"rgba16float",mipLevelCount:f.mipCount,usage:q,label:"env-cube"}),I=0;return $.forEach((d,W)=>{t.queue.writeTexture({texture:k,mipLevel:W},D,{offset:I,bytesPerRow:d*8,rowsPerImage:d},[d,d,6]),I+=6*d*d*8}),k},J=G?.on&&R?null:C(c),h=t.createTexture({size:[f.lutSize,f.lutSize],format:"rg16float",usage:q,label:"env-lut"});t.queue.writeTexture({texture:h},c,{offset:w,bytesPerRow:f.lutSize*4},[f.lutSize,f.lutSize]);let m={cube:J,lut:h,binds:new Map,again:G?R:void 0,make:C};return m.binds.set(A,H(J,h,A)),z.set(g,m),{destroy:()=>{z.get(g)===m&&z.delete(g),N!==null&&me(Y(M,A)),m.gone=!0,m.cube?.destroy(),h.destroy()}}},beginFrame(c,f){M=c,A=l?f:0,N!==null&&me(Y(M,A))},createMaterial(c,f,g,R=0){P(c,f,g,R);let $=e.matBinds[g];return{destroy:()=>{e.matBinds[g]===$&&(e.matBinds[g]=void 0,e.materialLive[g]=0,e.dropBundles())}}}}}function Yt(e,r,a,l,n,o,b=0,_,S,X,K,Z,G,oe,de,le){let ee=S?.velocity??0,t=e.gl,F=e.st,E=t.createTexture();t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,E),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,256*6,Math.max(1,Math.ceil(e.caps.maxMaterials/256))),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA),F.invalidate();let ie=Et.map(i=>{let u=t.createTexture();return F.bindTexture0(u),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,1,1),t.texSubImage2D(t.TEXTURE_2D,0,0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,new Uint8Array(i)),u}),he=new Map,x=t.getExtension("EXT_texture_filter_anisotropic"),T=i=>{if(i===0)return null;let u=he.get(i);if(u===void 0){u=t.createSampler();let s=U=>U===1?t.CLAMP_TO_EDGE:U===2?t.MIRRORED_REPEAT:t.REPEAT,v=i>>>6,p=(i&32)!==0;t.samplerParameteri(u,t.TEXTURE_WRAP_S,s(i&3)),t.samplerParameteri(u,t.TEXTURE_WRAP_T,s(i>>>2&3)),t.samplerParameteri(u,t.TEXTURE_MAG_FILTER,i&16?t.NEAREST:t.LINEAR),t.samplerParameteri(u,t.TEXTURE_MIN_FILTER,v===2?p?t.NEAREST:t.LINEAR:v===1?p?t.NEAREST_MIPMAP_NEAREST:t.LINEAR_MIPMAP_NEAREST:p?t.NEAREST_MIPMAP_LINEAR:t.LINEAR_MIPMAP_LINEAR),x&&(i&48)===0&&v===0&&t.samplerParameterf(u,x.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,t.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),he.set(i,u)}return u},re=(i,u,s,v=0)=>{F.bindTexture0(E),t.texSubImage2D(t.TEXTURE_2D,0,s%256*6,Math.floor(s/256),6,1,t.RGBA,t.FLOAT,i),e.matTex[s]=u.map((p,U)=>(p?e.texture(p)??p.raw:void 0)??ie[U===2?1:0]),e.matSmp[s]=T(v),e.materialLive[s]=1};re(wt(),[null,null,null,null,null],0);let y=i=>new Uint16Array(i.buffer,i.byteOffset,i.byteLength>>>1),P=()=>{t.activeTexture(t.TEXTURE0),F.invalidate(),H&&O(H)},B=(i,u,s)=>{let v=t.createTexture();t.activeTexture(t.TEXTURE0+Oe),t.bindTexture(t.TEXTURE_CUBE_MAP,v),t.texStorage2D(t.TEXTURE_CUBE_MAP,u,t.RGBA16F,i,i);let p=0;for(let U=0;U<u;U++){let L=Math.max(1,i>>U);for(let N=0;N<6;N++,p+=L*L*4)t.texSubImage2D(t.TEXTURE_CUBE_MAP_POSITIVE_X+N,U,0,0,L,L,t.RGBA,t.HALF_FLOAT,s?s.subarray(p,p+L*L*4):new Uint16Array(L*L*4))}return t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_CUBE_MAP,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),P(),v},V=(i,u,s)=>{let v=t.createTexture();return t.activeTexture(t.TEXTURE0+$e),t.bindTexture(t.TEXTURE_2D,v),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,i,i),t.texSubImage2D(t.TEXTURE_2D,0,0,0,i,i,t.RG,t.HALF_FLOAT,u?u.subarray(s,s+i*i*2):new Uint16Array(i*i*2)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),P(),v},q=new Map,H=null,O=i=>{H=i,t.activeTexture(t.TEXTURE0+Oe),t.bindTexture(t.TEXTURE_CUBE_MAP,G&&(G.on||i.cube===null)?G.cube:i.cube),t.activeTexture(t.TEXTURE0+$e),t.bindTexture(t.TEXTURE_2D,i.lut),t.activeTexture(t.TEXTURE0)},j={cube:B(1,1,null),lut:V(1,null,0)};if(G&&(G.changed=()=>{let i=()=>O(H??j);i();for(let u of q.values())Ke(u,G,u.make,s=>t.deleteTexture(s),i)}),r&&n){let i=v=>{t.uniform1i(t.getUniformLocation(v,"u_materials"),3),n.glProgram(v)},u=n.stages.caster,s=n.stages.impostorCaster;r.addCaster({p:Ce,cls:806307,vs:u.glslVs,fs:u.glslFs,material:!0,setup:i}),r.addCaster({p:Ie,cls:7097769,vs:s.glslVs,fs:s.glslFs,material:!0,setup:i})}if(r&&le?.caster(r),r&&r.indexUnit!==void 0){let i=r.indexUnit;r.addCaster({p:He,cls:672043,vs:Kt,fs:Be,material:!0,setup(u){t.uniform1i(t.getUniformLocation(u,"u_instances"),0),t.uniform1i(t.getUniformLocation(u,"u_index"),i),t.uniform1i(t.getUniformLocation(u,"u_materials"),3)}})}if(r&&a){let i=a.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024));r.addCaster({p:xt,cls:20779,vs:i,fs:Be,material:!0,setup(u){t.uniform1i(t.getUniformLocation(u,"u_materials"),3),a.glProgram(u)}})}if(r&&a&&o){let i=o.stages.maskCasterGlslVs.replace(/MESH_ROW/g,String(1024)),u=Be.split(o.stages.draw.glslFrom).join(o.stages.draw.glslTo);r.addCaster({p:yt,cls:90411,vs:i,fs:u,material:!0,setup(s){t.uniform1i(t.getUniformLocation(s,"u_materials"),3),o.glProgram(s)}})}let z=null,M=i=>i===e.mode?e.main:z.main,A=i=>i===e.mode?e.setPipeline:z.setPipeline,Y=i=>{t.useProgram(i);let u=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",_e],["t_mr",_e+1],["t_normal",_e+2],["t_occlusion",_e+3],["t_emissive",_e+4],["t_env",Oe],["t_lut",$e],["u_prev_xf",31]];for(let[s,v]of u)t.uniform1i(t.getUniformLocation(i,s),v);r?.glProgram(i),X?.glProgram(i)};de?.lit({source(i,u,s){let v=fe({mask:!1,blend:!1},r?.glsl),p=X?X.glsl(v):v;return We(Z?Z.glsl(p):p,i,u).replace("GLSL_STRUCTS",`#define HDR ${s?1:0}
`+e.structs+Ve)},program(i){Y(i),Z?.glProgram(i),F.invalidate(),O(H??j)}});let te=(i,u,s,v,p)=>{let U=M(i);e.meshTable();let L=`#define HDR ${U.hdr?1:0}
#define ALPHA_BLEND`,N=[],me=s.map(h=>{let m=X?X.glsl(h.glsl.fs):h.glsl.fs,D=p>0?_.glsl(m,p):m;N.push(vt(m,D));let k=Xe(h)&&K?K.glsl(D):D;return!h.meshless&&Z?Z.glsl(k):k}),ve=s.map((h,m)=>U.samples>1&&!h.meshless?Ct(me[m]):null),pe=s.map(h=>b>0&&!h.blend&&!h.meshless),c=s.map(h=>ee>0&&!h.blend),f=s.map(h=>oe!==void 0&&!h.blend),g=(h,m)=>h.depthFirst===!0&&U.samples===1&&!N[m],R=(h,m)=>{let D=pe[m]?Wt(ve[m]??me[m],b):ve[m]??me[m],k=c[m]?S.shaders.glslVs(h.glsl.vs):h.glsl.vs,I=c[m]?S.shaders.glslFs(D,ee):D,d=f[m]?oe.glsl(I,!!h.meshless):I;return[(g(h,m)?Xt(k):k).replace("GLSL_STRUCTS",e.structs+Ve),d.replace("GLSL_STRUCTS",e.structs+Ve).replace("#define ALPHA_BLEND",L)]},$=s.map(R),w=s.flatMap((h,m)=>g(h,m)?[m]:[]),C=[...$,...w.map(h=>[$[h][0],Ht($[h][1])])],J=h=>{h.forEach((m,D)=>{let k=D<$.length?D:w[D-$.length],I=s[k];if(t.uniformBlockBinding(m,t.getUniformBlockIndex(m,"Frame"),0),t.uniformBlockBinding(m,t.getUniformBlockIndex(m,"Draw"),1),t.uniformBlockBinding(m,t.getUniformBlockIndex(m,"Lighting"),2),Y(m),p>0&&_.fluid?.glProgram(m),Xe(I)&&K?.glProgram(m),I.meshless||Z?.glProgram(m),!I.skinned&&!I.foliage&&!I.terrain&&l?.glProgram(m),I.crowd?o?.glProgram(m):I.skinned&&a?.glProgram(m),I.foliage&&n?.glProgram(m),I.terrain&&le?.glProgram(m),D!==k)return;let d=w.indexOf(k),W=d<0?void 0:h[$.length+d];A(i)(u[k],m,{cull:I.cull==="back",blend:I.blend,depthWrite:I.depthWrite&&!W,...W?{first:W}:{},a2c:ve[k]!==null,outputs:(pe[k]?1<<b:0)|(c[k]?1<<ee:0)|(f[k]?3<<oe.slot:0)},Re(I))}),F.invalidate(),O(H??j)};if(!v?.async){J(C.map(([h,m])=>e.compile(h,m)));return}return e.compileAsync(C).then(J)},se;return{get use(){return se},addPipelines(i,u,s){let v=Tt(i,u,_);if(s?.lazy){if(!se){let L=se=new dt({get mode(){return e.mode},build:te,classOf:Re,crowd:o!==void 0});e.addVariant(N=>(z=N,L.variant()))}se.add(v);return}let p=Ne(v.map(L=>te(e.mode,L.ids,L.vs,s,L.k))),U=e.addVariant(L=>(z=L,Ne(v.map(N=>te(e.mode^1,N.ids,N.vs,s,N.k)))));return p instanceof Promise||U instanceof Promise?Promise.all([p,U]).then(()=>{}):void 0},createEnvironment(i,u,s,v){let p=0;for(let N=0;N<u.mipCount;N++)p+=24*Math.max(1,u.cubeSize>>N)**2;let U=N=>B(u.cubeSize,u.mipCount,y(N)),L={cube:G?.on&&v?null:U(i),lut:V(u.lutSize,y(i),p),again:G?v:void 0,make:U};return q.set(s,L),{destroy:()=>{q.get(s)===L&&q.delete(s),H===L&&O(j),L.gone=!0,t.deleteTexture(L.cube),t.deleteTexture(L.lut)}}},beginFrame(i,u){let s=(i!==0?q.get(i):void 0)??j;s!==H&&O(s),l?.glBind(u)},createMaterial(i,u,s,v=0){re(i,u,s,v);let p=e.matTex[s];return{destroy:()=>{e.matTex[s]===p&&(e.matTex[s]=void 0,e.matSmp[s]=void 0,e.materialLive[s]=0)}}}}}function Jt(e){let r=e.seam;if(!r||!e.ext||e.ext.pbr)return;let a=e.ext.ssao?.slot??0,l=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=r.kind==="webgpu"?Zt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain):Yt(r,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,a,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,l,e.ext.water,e.ext.terrain)}var ut=19799,er=5;function tr(e,r){let a=[],l=e?.wgsl,n=e?.glsl,o=r?.wgsl,b=r?.glsl;for(let _=0;_<8;_++){let S=(_&1)===1,X=(_&2)===2,K=(_&4)===4;a.push({wgsl:ce({mask:X,blend:!1},l,void 0,o),glsl:{vs:st(S,b),fs:fe({mask:X,blend:!1},n,b)},indexed:S,cull:K?"none":"back",blend:!1,depthWrite:!0})}for(let _ of[!1,!0])for(let S of[!1,!0])a.push({wgsl:ce({mask:!1,blend:!0},l,void 0,o),glsl:{vs:st(S,b),fs:fe({mask:!1,blend:!0},n,b)},indexed:S,cull:_?"none":"back",blend:!0,depthWrite:!1});return a}var rr=[18,20,46,48,50,52];function ar(e,r){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([a,l,n])=>({wgsl:ce({mask:a,blend:l},r?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:fe({mask:a,blend:l},r?.glsl)},indexed:!1,cull:n?"none":"back",blend:l,depthWrite:!l,skinned:!0}))}function ir(e,r){let a=e.stages,l=a.draw,n=(o,b,_)=>{if(!o.includes(b))throw new Error("render-pbr: the crowd draw uniform line is missing ("+b+")");return o.replace(b,_)};return[!1,!0].map(o=>({wgsl:n(ce({mask:o,blend:!1},r?.wgsl,a.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:a.pbrGlslVs,fs:n(fe({mask:o,blend:!1},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function sr(e,r){let a=e.stages,l=a.draw,n=(o,b,_)=>{if(!o.includes(b))throw new Error("render-pbr: the foliage draw uniform line is missing ("+b+")");return o.replace(b,_)};return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([o,b])=>({wgsl:n(ce({mask:o,blend:!1,leaf:b==="none"},r?.wgsl,a.pbrWgsl),l.wgslFrom,l.wgslTo),glsl:{vs:a.pbrGlslVs,fs:n(fe({mask:o,blend:!1,leaf:b==="none"},r?.glsl),l.glslFrom,l.glslTo)},indexed:!1,cull:b,blend:!1,depthWrite:!0,foliage:!0,...o?{depthFirst:!0}:{}}))}function lr(e,r){let a=e.stages,l=a.draw,n=a.impostor,o=(b,_,S)=>{if(!b.includes(_))throw new Error("render-pbr: the foliage draw uniform line is missing ("+_+")");return b.replace(_,S)};return{wgsl:o(ce({mask:!0,blend:!1},r?.wgsl,a.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:We(o(fe({mask:!0,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry}}}function nr(e,r){let a=e.stages,l=a.draw,n=a.grass,o=(b,_,S)=>{if(!b.includes(_))throw new Error("render-pbr: the foliage draw uniform line is missing ("+_+")");return b.replace(_,S)};return{wgsl:o(ce({mask:!1,blend:!1},r?.wgsl,a.pbrWgsl+n.wgsl),l.wgslFrom,l.wgslTo),glsl:{vs:n.glslVs,fs:We(o(fe({mask:!1,blend:!1},r?.glsl),l.glslFrom,l.glslTo),n.glslFsIns,n.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:n.vsEntry,fs:n.fsEntry,strip:!0}}}var or=(e,r)=>{let a={mask:!1,blend:!1};return e.variant(ce(a,r?.wgsl,e.stages),fe(a,r?.glsl))};function gr(e){Jt(e.render);let r=performance.now(),a=tr(e.render.ext?.shadow,e.render.ext?.lightmap),l=e.render.seam,n=e.options?.pipelines==="sync",o=!n&&(!l||!("parallelCompile"in l)||l.parallelCompile),b=e.render.ext?.anim,_=b?ar(b,e.render.ext?.shadow):[],S=e.render.ext?.crowd,X=S&&b?ir(S,e.render.ext?.shadow):[],K=e.render.ext?.foliage,Z=e.options?.pipelines==="once",G=K?sr(K,e.render.ext?.shadow).map(x=>Z?{...x,depthFirst:!1}:x):[],oe=K?[lr(K,e.render.ext?.shadow),nr(K,e.render.ext?.shadow)]:[],de=e.render.ext?.terrain,le=o&&e.options?.pipelines!=="all",ee={async:!n,lazy:le},t=Promise.all([...de?[e.render.addPipelines(54,[or(de,e.render.ext?.shadow)],ee)]:[],e.render.addPipelines(4,a,ee),..._.map((x,T)=>e.render.addPipelines(rr[T],[x],ee)),...X.map((x,T)=>e.render.addPipelines(36+2*T,[x],ee)),...G.map((x,T)=>e.render.addPipelines(26+2*T,[x],ee)),...oe.map((x,T)=>e.render.addPipelines(32+2*T,[x],ee))]).then(()=>{let x=e.render.ext?.pbr?.use;if(x){x.changed=()=>e.report?.("render-pbr.pipelines",{...x.stats}),x.changed();return}e.report?.("render-pbr.pipelines",{count:(a.length+_.length+X.length+G.length)*(1+(e.render.ext?.hooks?.count??0))+oe.length+(de?1:0),ms:+(performance.now()-r).toFixed(1),async:o})});e.addLoader({kind:13,async load(x,T,re){let y=new Uint8Array(await(await e.fetchBytes(x,T)).arrayBuffer()),P=new DataView(y.buffer,y.byteOffset,y.byteLength),B=y.byteLength>=8&&P.getUint16(0,!0)===ut,V=B?P.getUint16(2,!0):0,q=B?P.getUint32(4,!0):0;if(!B||V!==1||q<184||q>y.byteLength)throw{assetError:4};let H=y.subarray(0,q),O=e.render.ext?.pbr;if(!O)return{resource:{destroy(){}},residentKib:0,meta:H};let j=8,z={cubeSize:P.getUint32(j+148,!0),mipCount:P.getUint32(j+152,!0),lutSize:P.getUint32(j+156,!0)},M=P.getUint32(j+160,!0);if(z.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:H};let A=Lt(z);if(z.cubeSize===0||z.cubeSize>2048||z.mipCount>12||z.cubeSize>>z.mipCount-1===0||z.lutSize===0||z.lutSize>1024||M<q||(M&1)!==0||M+A>y.byteLength)throw{assetError:4};let Y=async()=>new Uint8Array(await(await e.fetchBytes(x,new AbortController().signal)).arrayBuffer()).subarray(M,M+A);return{resource:O.createEnvironment(y.subarray(M,M+A),z,re,Y),residentKib:Math.ceil(A/1024),meta:H}}});let F=(x,T,re,y)=>{let P=[],B=0;for(let V=0;V<er;V++){if(!(y&1<<V)){P.push(null);continue}if(re+8*(B+1)>x.byteLength)throw{assetError:4};P.push(T.getBigUint64(re+8*B++,!0))}return P},E={pending:0,swapped:0,failed:0},ie=()=>e.report?.("render-pbr.textures",{...E}),he=(x,T,re,y,P,B,V)=>{let q=new Float32Array(x.buffer.slice(x.byteOffset+re,x.byteOffset+y)),H=F(x,T,P,B),O=q.slice();for(let i=0;i<4;i++)O[i]*=T.getFloat32(y+16+4*i,!0);let j=T.getUint32(y+4,!0);if(B&16){let i=j&2?T.getUint32(y+8,!0):0,u=2**-(i>>>24)/255;for(let s=0;s<3;s++)O[4+s]*=(i>>>8*s&255)*u}if(B&2&&j&2){let i=T.getUint32(y+12,!0);O[9]*=(i&255)/255,O[8]*=(i>>>8&255)/255}T.getUint32(re+48+12,!0)&1&&(O[3]=1);let z=new AbortController,M=[],A=0;for(let i of H){if(i===null){M.push(Promise.resolve(null));continue}A+=e.depResidentKib?.(i)??0,M.push(e.loadDep(i,z.signal,{low:!0,stream:!0}))}let Y=e.render.createMaterial(O,[null,null,null,null,null],V),te=!1,se=[];return E.pending++,ie(),Promise.allSettled(M).then(i=>{E.pending--;let u=[],s=null;for(let p of i)p.status==="fulfilled"?p.value&&u.push(p.value.resource):s??=p.reason;if(te||s!==null){for(let p of u)p.destroy();if(!te){E.failed++;let p=s?.assetError!==void 0?`asset error ${s.assetError}`:String(s);console.warn(`weft: material ${V}: a texture did not load (${p}); it stays in its average colour`)}ie();return}let v=i.map(p=>{let U=p.value;return U?U.inner??U.resource:null});try{Y=e.render.createMaterial(q,v,V,j>>>8&255),se=u,E.swapped++}catch(p){for(let U of u)U.destroy();E.failed++,console.warn(`weft: material ${V}: ${String(p)}`)}ie()}),{resource:{destroy:()=>{te=!0,z.abort(),Y.destroy();for(let i of se)i.destroy()}},residentKib:A}};return e.addLoader({kind:3,gpuKind:"material",async load(x,T,re){let y=new Uint8Array(await(await e.fetchBytes(x,T)).arrayBuffer()),P=new DataView(y.buffer,y.byteOffset,y.byteLength),B=8,V=B+96,q=V+0,H=V+32;if(y.byteLength<H||P.getUint16(0,!0)!==ut||P.getUint32(4,!0)!==y.byteLength)throw{assetError:4};let O=P.getUint32(q,!0),j=e.render.ext?.pbr?.use?.material(P.getUint32(B+48+12,!0),x.artifact);if((P.getUint32(V+4,!0)&1)!==0){let s=he(y,P,B,V,H,O,re);try{if(await j,T.aborted)throw T.reason??new Error("aborted")}catch(v){throw s.resource.destroy(),v}return s}let z=F(y,P,H,O).map(s=>s===null?null:e.loadDep(s,T,{stream:!0})),M=await Promise.allSettled(z.map(s=>s??Promise.resolve(null))),A=[],Y=null;for(let s of M)s.status==="fulfilled"?s.value&&A.push(s.value.resource):Y??=s.reason;try{await j}catch(s){Y??=s}if(Y!==null||T.aborted){for(let s of A)s.destroy();throw Y??T.reason??new Error("aborted")}let te=M.map(s=>{let v=s.value;return v?v.inner??v.resource:null}),se=new Float32Array(y.buffer.slice(y.byteOffset+B,y.byteOffset+V)),i;try{i=e.render.createMaterial(se,te,re,P.getUint32(V+4,!0)>>>8&255)}catch(s){for(let v of A)v.destroy();throw s}let u=M.reduce((s,v)=>s+(v.value?.residentKib??0),0);return{resource:{destroy:()=>{i.destroy();for(let s of A)s.destroy()}},residentKib:u}}}),t}export{rr as SKINNED_IDS,gr as installWorker,ir as pbrCrowdVariants,sr as pbrFoliageVariants,nr as pbrGrassVariant,lr as pbrImpostorVariant,ar as pbrSkinnedVariants,tr as pbrVariants};
