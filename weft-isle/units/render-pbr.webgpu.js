var lt=e=>{let t=e.lutSize*e.lutSize*4;for(let r=0;r<e.mipCount;r++)t+=6*Math.max(1,e.cubeSize>>r)**2*8;return t},ot=`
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

`,me=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,be=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,qe=16,Re=58,Ae=19,ut=42,dt=44;function ct(){let e=new Float32Array(24);return e.set([1,1,1,1],0),e.set([0,0,0,1],4),e.set([1,1,1,1],8),e.set([0,0,0,0],12),e.set([0,0,1,1],16),e}var ft=[[255,255,255,255],[128,128,255,255]],gt=e=>!e.skinned&&!e.meshless;function pt(e,t,r){let s=[{ids:t.map((a,u)=>e+u),vs:[...t],k:0}];for(let a=1;a<=(r?.count??0);a++)s.push({ids:t.flatMap((u,z)=>u.meshless||u.terrain?[]:[e+z|a<<6]),vs:t.filter(u=>!u.meshless&&!u.terrain),k:a});return s}var Ie=e=>e.some(t=>t instanceof Promise)?Promise.all(e).then(()=>{}):void 0,We=e=>e.meshless?e.meshless.strip?7702921:6555017:e.crowd?74115:e.skinned?4483:e.foliage?263555:e.terrain?393611:387,mt=5,bt=300;function rt(e,t,r,s,a){if(clearTimeout(e.timer),!(!e.again||e.gone))if(t.on){let u=e.cube;e.cube=null,a(),u!==null&&s(u)}else e.cube===null&&!e.busy&&(e.busy=!0,e.again().then(u=>{!e.gone&&!t.on&&(e.cube=r(u),a()),e.waited=0}).catch(u=>{e.waited||console.warn("[weft/render-pbr] the environment did not load again; it is asked for once more",u),e.waited=Math.min(e.waited?e.waited*2:mt,bt),!e.gone&&!t.on&&(e.timer=setTimeout(()=>rt(e,t,r,s,a),e.waited*1e3))}).finally(()=>{e.busy=!1}))}var xe=1,ye=2,we=4,Me=e=>(e>>>8&15)<<6,Ke=e=>{let t=(e&ye?e&we?14:12:4+(e&xe?2:0)+(e&we?4:0))|Me(e);return[t,t+1]},ht=(e,t)=>{let r=(e&we)!==0,s=e&ye?r?50:48:e&xe?r?52:20:r?46:18;return(t?[s,...e&ye?[r?46:18]:[],e&xe&&!(e&ye)?38:36]:[s]).map(a=>a|Me(e))},je=e=>[(e&we?30:(e&3)===xe?28:26)|Me(e)],vt=class{constructor(e){this.h=e}defs=new Map;made=new Map;flags=new Set;hasFoliage=!1;other=!1;stats={made:0,of:0,late:0,failed:0,waited:0};changed;add(e){for(let t of e)t.ids.forEach((r,s)=>this.defs.set(r,{v:t.vs[s],k:t.k}));this.stats.of=this.defs.size}variant(){return this.other=!0,this.all([...this.made.keys()],[this.h.mode^1])}async all(e,t){let r=new Map;for(let s of e){let a=this.defs.get(s).k;r.set(a,[...r.get(a)??[],s])}await Promise.all(t.flatMap(s=>[...r].map(([a,u])=>this.h.build(s,u,u.map(z=>this.defs.get(z).v),{async:!0},a))))}need(e,t){let r=[...new Set(e)].filter(u=>this.defs.has(u)),s=r.filter(u=>!this.made.has(u));if(s.length>0){let u=performance.now(),z=this.all(s,this.other?[this.h.mode,this.h.mode^1]:[this.h.mode]).then(()=>this.h.firstDraws?.(s)).then(()=>{this.stats.made+=s.length,this.stats.waited=Math.max(this.stats.waited,Math.round(performance.now()-u)),this.changed?.()},x=>{for(let E of s)this.made.delete(E);throw this.stats.failed+=s.length,this.changed?.(),new Error(`render-pbr pipelines ${s.join(", ")}: ${x instanceof Error?x.message:String(x)}`)});z.catch(()=>{});for(let x of s)this.made.set(x,z)}let a=Promise.all(r.map(u=>this.made.get(u))).then(()=>{},u=>{throw console.error(`[weft/render-pbr] ${t} cannot be drawn: ${u.message}`),{assetError:4}});return a.catch(()=>{}),a}material(e,t){return this.flags.add(e),this.need(this.hasFoliage?[...Ke(e),...je(e)]:Ke(e),t)}skinned(e,t){return this.need(ht(e,this.h.crowd),t)}foliage(e){return this.hasFoliage=!0,this.need([...this.flags].flatMap(je),e)}late(e){let t=this.defs.get(e);if(!t)return 0;try{this.h.build(this.h.mode,[e],[t.v],void 0,t.k)}catch(r){return this.defs.delete(e),console.error(`[weft/render-pbr] pipeline ${e}: ${r instanceof Error?r.message:String(r)}`),0}return this.made.has(e)||(this.made.set(e,Promise.resolve()),this.other&&this.all([e],[this.h.mode^1]).catch(()=>{})),this.stats.made++,this.stats.late++,this.changed?.(),console.warn(`[weft/render-pbr] pipeline ${e} was made in the frame that draws it: no loader asked for it`),this.h.classOf(t.v)}},yt=`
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
`,xt=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,st=(e,t,r)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${t}v = p - frame.camera_time.xyz;
  ${e}L = length(v);
  ${e}s = frame.fog_params.w;
  ${e}len = L - s;
  if (len <= 0.0) { return 0.0; }
  ${e}k = frame.fog_params.y;
  ${e}y0 = frame.camera_time.y + v.y * (s / L);
  ${e}h = k * v.y * (len / L);
  ${e}ca = clamp(k * (y0 - frame.fog_params.z), -80.0, 80.0);
  ${e}cb = clamp(k * (y0 - frame.fog_params.z) + h, -80.0, 80.0);
  ${e}shape = ${r("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,wt=`
fn fog_share(p: vec3<f32>) -> f32 {${st("let ","let ",(e,t,r)=>`select(${t}, ${e}, ${r})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,qt=`
float fog_share(vec3 p) {${st("float ","vec3 ",(e,t,r)=>`${r} ? ${e} : ${t}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Ye="sh9_irradiance(N) / PI * occlusion";function _e(e,t,r,s){return`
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
${t?t.decl+t.fn:""}${s?s.decl+s.fn:""}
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

${yt}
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

${xt}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${s?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${s?.vsOut??""}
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
  o.uv = v.uv;${s?.vs??""}
  return o;
}

@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }

@vertex
fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }
${r??""}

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

${wt}
// M4-C7b: the lighting of fs_pbr (the sun, up to 4 punctual lights, the diffuse [ambient] the
// caller made, specular IBL), shared with other fragment stages. Same arithmetic and order as before.
fn pbr_light(world: vec3<f32>, N: vec3<f32>, Ng: vec3<f32>, V: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, rough: f32, occlusion: f32, ambient: vec3<f32>) -> vec3<f32> {
  let a = rough * rough;
  var color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${t?`${t.sun??""} * shadow_factor(world, Ng)`:""};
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
`}${t?`  let Ng = N;
`:""}  let tp = i.t.xyz - N * dot(N, i.t.xyz);
  let tl = length(tp);
  let T = select(vec3(1.0, 0.0, 0.0), tp / max(tl, 1e-6), tl > 1e-4);
  let B = cross(N, T) * i.t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  let V = normalize(frame.camera_time.xyz - i.world);
  let diffuse = base.rgb * (1.0 - metallic);
  let f0 = mix(vec3(0.04), base.rgb, metallic);
  var color = pbr_light(i.world, N, ${t?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${s?s.ambient(Ye):Ye});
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
`}var ke="if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth",_t=(e,t)=>t.split("discard").length>e.split("discard").length;function kt(e){return e.includes(ke)?K(e.replace(ke,"let cov = select((base.a - p.alpha_uv.x) / max(fwidth(base.a), 1e-4) + 0.5, 1.0, p.alpha_uv.x <= 0.0); // review I2: cutoff 0 = OPAQUE (pipeline 30)"),"var alpha = select(1.0, base.a, ALPHA_BLEND);","var alpha = cov;","coverage"):null}var zt="render-pbr: no alpha test";function St(e){let t=e.indexOf(ke),r=e.lastIndexOf("  let p = materials[dh.user1];",t);if(t<0)throw new Error(zt);return K(e,`struct VsOut {
  @builtin`,`struct VsOut {
  @invariant @builtin`,"first")+`
@fragment
fn fs_first(i: VsOut) {
`+e.slice(r,t)+ke+`
}
`}function K(e,t,r,s="ssao"){let a=e.indexOf(t);if(a<0||e.indexOf(t,a+1)>=0)throw new Error("render-pbr: "+s+" anchor "+t.slice(0,40));return e.slice(0,a)+r+e.slice(a+t.length)}var Xe=`fn cov_mask(c: f32, fc: vec2<f32>) -> u32 {
  let r = (u32(fc.x) & 1u) + 2u * (u32(fc.y) & 1u);
  let n = u32(clamp(floor(c * 4.0 + (f32((0x1320u >> (r * 4u)) & 15u) + 0.5) * 0.25), 0.0, 4.0));
  let m = (1u << n) - 1u;
  return ((m << r) | (m >> (4u - r))) & 15u;
}
`,Qe=`  let cov_m = cov_mask(cov, i.pos.xy);
`;function Pt(e){let t="mask";if(e.includes("struct FsSsao {")){let s=/struct FsSsao \{ @location\(0\) c: vec4<f32>, @location\(\d+\) s: vec4<f32>(?= \})/.exec(e)?.[0]??"struct FsSsao { c, s }",a=K(e,s,s+", @builtin(sample_mask) m: u32",t);return a=K(a,"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }",Qe+"  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn, cov_m); }",t),a=K(a,"  return FsSsao(vec4(out, alpha), sn);","  return FsSsao(vec4(out, alpha), sn, cov_m);",t),Xe+a}let r=K(e,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsCov {
  let p = materials[dh.user1];`,t);return r=K(r,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",Qe+"  if (HDR) { return FsCov(vec4(color * lighting.exposure_flags.x, alpha), cov_m); }",t),r=K(r,"  return vec4(out, alpha);","  return FsCov(vec4(out, alpha), cov_m);",t),`struct FsCov { @location(0) c: vec4<f32>, @builtin(sample_mask) m: u32 }
`+Xe+r}var at=`  color += ambient;
`,Lt=`  ssao_ind = color;
`+at,Et=` * occlusion);
  return color;`,Ft=` * occlusion);
  ssao_ind = color - ssao_ind;
  return color;`;function Bt(e,t){let r=K(K(e,at,Lt),Et,Ft);return r=K(r,`) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];`,`) -> FsSsao {
  let p = materials[dh.user1];`),r=K(r,"  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }",`  let sn = vec4(N * 0.5 + 0.5, select(clamp(dot(ssao_ind, SSAO_Y) * (1.0 - fog_f) / max(dot(color, SSAO_Y), 1e-6), 0.0, 1.0), 0.0, unlit));
  if (HDR) { return FsSsao(vec4(color * lighting.exposure_flags.x, alpha), sn); }`),r=K(r,"  return vec4(out, alpha);","  return FsSsao(vec4(out, alpha), sn);"),`struct FsSsao { @location(0) c: vec4<f32>, @location(${t}) s: vec4<f32> }
var<private> ssao_ind: vec3<f32>;
const SSAO_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
`+r}var Ve=`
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
`,Je=ot+me+be,W=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],Ze=["repeat","clamp-to-edge","mirror-repeat","repeat"];function Vt(e,t,r,s,a,u,z=0,x,E,O,V,Y,X,ce,fe,se){let D=E?.prevView?E.velocity:0,d=e.device,F=GPUShaderStage.FRAGMENT,b=GPUShaderStage.VERTEX,ee=d.createBuffer({size:e.caps.maxMaterials*96,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),ze=d.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),f=d.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:F,sampler:{type:"filtering"}},...[1,2,3,4,5].map(i=>({binding:i,visibility:i===1?b|F:F,texture:{sampleType:"float"}}))]}),m=ft.map(i=>{let n=d.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return d.queue.writeTexture({texture:n},new Uint8Array(i),{bytesPerRow:4},[1,1]),n.createView()}),H=new Map([[0,ze]]),g=i=>{let n=H.get(i);if(n===void 0){let l=(i&48)===0&&i>>>6!==1;n=d.createSampler({addressModeU:Ze[i&3],addressModeV:Ze[i>>>2&3],magFilter:i&16?"nearest":"linear",minFilter:i&32?"nearest":"linear",mipmapFilter:i>>>6===1?"nearest":"linear",lodMaxClamp:i>>>6===2?0:32,maxAnisotropy:l&&!(i>>>6)?4:1}),H.set(i,n)}return n},v=(i,n,l,y=0)=>{d.queue.writeBuffer(ee,l*96,i);let U=n.map((p,L)=>{let $=p?e.texture(p)??p.raw:void 0;return $?$.createView():m[L===2?1:0]});e.matBinds[l]=d.createBindGroup({layout:f,entries:[{binding:0,resource:g(y)},...U.map((p,L)=>({binding:L+1,resource:p}))]}),e.materialLive[l]=1,e.dropBundles()};v(ct(),[null,null,null,null,null],0);let S=d.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:b|F,buffer:{type:"uniform"}},{binding:1,visibility:b,buffer:{type:"read-only-storage"}},{binding:2,visibility:b,buffer:{type:"read-only-storage"}},{binding:3,visibility:b|F,buffer:{type:"uniform"}},{binding:4,visibility:b,buffer:{type:"read-only-storage"}},{binding:5,visibility:b|F,buffer:{type:"read-only-storage"}},{binding:6,visibility:F,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:F,texture:{sampleType:"float"}},{binding:8,visibility:F,sampler:{type:"filtering"}},...t?t.bglEntries():[],...r?[r.bglEntry()]:[],...s?[s.bglEntry()]:[],...a?[a.bglEntry()]:[],...a?.cull?[a.cull.listBglEntry()]:[],...u?u.bglEntries():[],...D>0?[{binding:18,visibility:b,texture:{sampleType:"unfilterable-float"}}]:[],...O?O.bglEntries():[],...V?V.bglEntries():[],...Y?Y.bglEntries():[],...se?se.bglEntries():[],...x?.fluid?x.fluid.bglEntries():[]]}),P=d.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),G=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,j=(i,n,l)=>d.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:e.store?.use()??e.instances}},{binding:2,resource:{buffer:e.index}},{binding:3,resource:{buffer:e.ring,offset:256,size:512}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ee}},{binding:6,resource:(X&&(X.on||i===null)?X.cube:i).createView({dimension:"cube"})},{binding:7,resource:n.createView()},{binding:8,resource:P},...t?t.bindEntries():[],...r?[r.bindEntry()]:[],...s?[{binding:13,resource:s.view(l)}]:[],...a?[a.bindEntry()]:[],...a?.cull?[a.cull.listBindEntry()]:[],...u?u.bindEntries():[],...D>0?[{binding:18,resource:E.prevView}]:[],...O?O.bindEntries():[],...V?V.bindEntries():[],...Y?Y.bindEntries():[],...se?se.bindEntries():[],...x?.fluid?x.fluid.bindEntries():[]]}),M=null,q=()=>M??={cube:d.createTexture({size:[1,1,6],format:"rgba16float",usage:G,label:"env-none"}),lut:d.createTexture({size:[1,1],format:"rg16float",usage:G,label:"env-lut-none"}),binds:new Map},w=new Map,_=0,k=0,N=(i,n)=>{let l=(i!==0?w.get(i):void 0)??q(),y=l.binds.get(n);return y||l.binds.set(n,y=j(l.cube,l.lut,n)),y},R=()=>{for(let i of w.values())i.binds.clear();M?.binds.clear(),ae!==null&&Se(N(_,k))};for(let i of[V,Y,x?.fluid])i&&(i.changed=R);e.store?.use(R),E&&(E.prevMoved=R);let ue=null;a&&(a.moved=i=>{R(),i&&ue?.()}),X&&(X.changed=()=>{R();for(let i of w.values())rt(i,X,i.make,n=>n.destroy(),R)});let h=[],C=null,c=i=>i===e.mode?e.main:C.main,A=i=>i===e.mode?e.setPipeline:C.setPipeline,T=r?[...W,r.vbLayout]:W,de=s?[...W,s.vbLayout]:W;if(s?.onChange(R),t&&a){let i=d.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:b,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:b,buffer:{type:"read-only-storage"}},{binding:5,visibility:b|F,buffer:{type:"read-only-storage"}},a.bglEntry()]}),n=()=>d.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ee}},a.bindEntry()]}),l=n();ue=()=>{let p=n();t.rebind(qe,p),t.rebind(Re,p)};let y=d.createPipelineLayout({bindGroupLayouts:[i,f,e.drawBgl]}),U=(p,L,$,Q,te,J)=>{let I=d.createShaderModule({code:e.structs+me+be+Q.wgsl,label:p});t.addCaster({p:L,cls:$,vb:te,material:!0,bind:l,desc:{label:p,layout:y,vertex:{module:I,entryPoint:Q.vsEntry,buffers:J},fragment:{module:I,entryPoint:Q.fsEntry,targets:[]}}})};U("foliage-caster",qe,806307,a.stages.caster,[0,1,2],W),U("impostor-caster",Re,7097769,a.stages.impostorCaster,[],[])}t&&se?.caster(t);let Ne=t?.casterList?.();if(t&&Ne){let i=d.createBindGroupLayout({label:"frame-mask-caster",entries:[{binding:0,visibility:b,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:b,buffer:{type:"read-only-storage"}},{binding:2,visibility:b,buffer:{type:"read-only-storage"}},{binding:4,visibility:b,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}}]}),n=d.createShaderModule({code:e.structs+me+be+Ve,label:"mask-caster"}),l=y=>d.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:y}},{binding:2,resource:{buffer:Ne}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ee}}]});t.addCaster({p:Ae,cls:672043,vb:[0,2],material:!0,bind:l(e.store?.use(y=>t.rebind(Ae,l(y)))??e.instances),desc:{label:"mask-caster",layout:d.createPipelineLayout({bindGroupLayouts:[i,f,e.drawBgl]}),vertex:{module:n,entryPoint:"vs_mask_caster",buffers:[W[0],W[2]]},fragment:{module:n,entryPoint:"fs_mask_caster",targets:[]}}})}if(t&&r){let i=d.createBindGroupLayout({label:"frame-skin-mask-caster",entries:[{binding:0,visibility:b,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:b,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}},r.bglEntry()]}),n=r.stages,l=d.createShaderModule({code:e.structs+me+be+Ve+n.maskCasterWgsl,label:"skin-mask-caster"});t.addCaster({p:ut,cls:20779,vb:[0,2,3],material:!0,bind:d.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ee}},r.bindEntry()]}),desc:{label:"skin-mask-caster",layout:d.createPipelineLayout({bindGroupLayouts:[i,f,e.drawBgl]}),vertex:{module:l,entryPoint:n.maskCasterEntry,buffers:[W[0],W[2],r.vbLayout]},fragment:{module:l,entryPoint:"fs_mask_caster",targets:[]}}})}if(t&&r&&u){let i=d.createBindGroupLayout({label:"frame-crowd-mask-caster",entries:[{binding:0,visibility:b,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:b,buffer:{type:"read-only-storage"}},{binding:5,visibility:F,buffer:{type:"read-only-storage"}},...u.bglEntries()]}),n=u.stages,l=e.structs+me+be+Ve.split(n.draw.wgslFrom).join(n.draw.wgslTo)+n.maskCasterWgsl,y=d.createShaderModule({code:l,label:"crowd-mask-caster"});t.addCaster({p:dt,cls:90411,vb:[0,2,3],material:!0,bind:d.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},{binding:5,resource:{buffer:ee}},...u.bindEntries()]}),desc:{label:"crowd-mask-caster",layout:d.createPipelineLayout({bindGroupLayouts:[i,f,e.drawBgl]}),vertex:{module:y,entryPoint:n.maskCasterEntry,buffers:[W[0],W[2],r.vbLayout]},fragment:{module:y,entryPoint:"fs_mask_caster",targets:[]}}})}let ae=null,Se=i=>{if(i!==ae){ae=i;for(let n=0;n<h.length;n++){let l=h[n];(l.t===e.mode?e.setPipeline:C.setPipeline)(l.p,l.pipe,i,l.vb,!0,l.c)}e.dropBundles()}};if(fe){let i=O?O.wgsl(_e({mask:!1,blend:!1},t?.wgsl)):_e({mask:!1,blend:!1},t?.wgsl);fe.lit({code:e.structs+Je+(Y?Y.wgsl(i):i),layout:S,group:()=>ae??=N(_,k)})}let Pe=(i,n,l,y,U)=>{let p=c(i),L=o=>d.createPipelineLayout({bindGroupLayouts:[S,o,e.drawBgl]}),$=L(f),Q=new Map;ae??=N(_,k);let te=(o,B,ie)=>{ie&&e.depthFirst.set(B,ie);let re=l[o].meshless?0:l[o].skinned||s&&!l[o].foliage&&!l[o].terrain?4:3,pe=We(l[o]);h.push({p:n[o],pipe:B,vb:re,t:i,c:pe}),A(i)(n[o],B,ae,re,!0,pe)},J=[],I=l.map((o,B)=>{let ie=O?O.wgsl(o.wgsl):o.wgsl,re=U>0?x.wgsl(ie,U):ie,pe=gt(o)&&V?V.wgsl(re):re,Le=!o.meshless&&Y?Y.wgsl(pe):pe,ve=p.samples>1&&!o.meshless?kt(Le):null,Te=z>0&&!o.blend&&!o.meshless,Ue=Te?Bt(ve??Le,z):ve??Le,$e=ve!==null&&/a(8|16)/.test(p.colors[0]),Ee=ve!==null&&!$e?Pt(Ue):Ue,Oe=D>0&&!o.blend,Ge=Oe?o.meshless?E.shaders.meshlessWgsl(Ee,D,o.meshless.fs):E.shaders.wgsl(Ee,D):Ee,Ce=ce!==void 0&&!o.blend,De=Ce?ce.wgsl(Ge,o.meshless?.fs):Ge,He=o.depthFirst===!0&&p.samples===1&&!_t(ie,re),Fe=He?St(De):De,Z=Q.get(Fe);Z||(Z=d.createShaderModule({code:e.structs+Je+Fe,label:"unit-pipeline"}),Q.set(Fe,Z));let Be={layout:o.terrain?L(se.material):$,vertex:o.meshless?{module:Z,entryPoint:o.meshless.vs,buffers:[]}:o.crowd?{module:Z,entryPoint:u.stages.pbrEntry,buffers:T}:o.skinned?{module:Z,entryPoint:r.stages.pbrEntry,buffers:T}:o.foliage?{module:Z,entryPoint:a.stages.pbrEntry,buffers:W}:o.terrain?{module:Z,entryPoint:"vs_terrain",buffers:W}:{module:Z,entryPoint:o.indexed?"vs_pbr_indexed":"vs_pbr",buffers:de},fragment:{module:Z,entryPoint:o.meshless?.fs??"fs_pbr",constants:{HDR:p.hdr?1:0},targets:p.targets(o.blend?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,(Te?1<<z:0)|(Oe?1<<D:0)|(Ce?3<<ce.slot:0)||void 0)},primitive:{topology:o.meshless?.strip?"triangle-strip":"triangle-list",cullMode:o.cull},depthStencil:{format:p.depthFormat,depthWriteEnabled:o.depthWrite,depthCompare:p.depthCompare},multisample:$e?{count:p.samples,alphaToCoverageEnabled:!0}:{count:p.samples}};return He?(J[B]={...Be,fragment:{module:Z,entryPoint:"fs_first",targets:p.colors.map(nt=>({format:nt,writeMask:0}))}},{...Be,depthStencil:{format:p.depthFormat,depthWriteEnabled:!1,depthCompare:"equal"}}):Be});if(!y?.async){I.forEach((o,B)=>te(B,d.createRenderPipeline(o),J[B]&&d.createRenderPipeline(J[B])));return}let ge=o=>Promise.all(o.map(B=>B&&d.createRenderPipelineAsync(B)));return Promise.all([ge(I),ge(J)]).then(([o,B])=>o.forEach((ie,re)=>te(re,ie,B[re])))},he;return{get use(){return he},addPipelines(i,n,l){let y=pt(i,n,x);if(l?.lazy){if(!he){let L=he=new vt({get mode(){return e.mode},build:Pe,classOf:We,crowd:u!==void 0});e.addVariant($=>(C=$,L.variant()))}he.add(y);return}let U=Ie(y.map(L=>Pe(e.mode,L.ids,L.vs,l,L.k))),p=e.addVariant(L=>(C=L,Ie(y.map($=>Pe(e.mode^1,$.ids,$.vs,l,$.k)))));return U instanceof Promise||p instanceof Promise?Promise.all([U,p]).then(()=>{}):void 0},createEnvironment(i,n,l,y){let U=Array.from({length:n.mipCount},(J,I)=>Math.max(1,n.cubeSize>>I)),p=U.reduce((J,I)=>J+6*I*I*8,0),L=J=>{let I=d.createTexture({size:[n.cubeSize,n.cubeSize,6],format:"rgba16float",mipLevelCount:n.mipCount,usage:G,label:"env-cube"}),ge=0;return U.forEach((o,B)=>{d.queue.writeTexture({texture:I,mipLevel:B},J,{offset:ge,bytesPerRow:o*8,rowsPerImage:o},[o,o,6]),ge+=6*o*o*8}),I},$=X?.on&&y?null:L(i),Q=d.createTexture({size:[n.lutSize,n.lutSize],format:"rg16float",usage:G,label:"env-lut"});d.queue.writeTexture({texture:Q},i,{offset:p,bytesPerRow:n.lutSize*4},[n.lutSize,n.lutSize]);let te={cube:$,lut:Q,binds:new Map,again:X?y:void 0,make:L};return te.binds.set(k,j($,Q,k)),w.set(l,te),{destroy:()=>{w.get(l)===te&&w.delete(l),ae!==null&&Se(N(_,k)),te.gone=!0,te.cube?.destroy(),Q.destroy()}}},beginFrame(i,n){_=i,k=s?n:0,ae!==null&&Se(N(_,k))},createMaterial(i,n,l,y=0){v(i,n,l,y);let U=e.matBinds[l];return{destroy:()=>{e.matBinds[l]===U&&(e.matBinds[l]=void 0,e.materialLive[l]=0,e.dropBundles())}}}}}var ne=(...e)=>_e===null?"":_e(...e),et=(...e)=>"",le=(...e)=>"",it=(...e)=>"",oe=(e,t,r)=>{if(e!==""&&!e.includes(t))throw new Error("render-pbr: the draw uniform line is missing ("+t+")");return e.replace(t,r)},tt=19799,Mt=5;function Nt(e,t){let r=[],s=e?.wgsl,a=e?.glsl,u=t?.wgsl,z=t?.glsl;for(let x=0;x<8;x++){let E=(x&1)===1,O=(x&2)===2,V=(x&4)===4;r.push({wgsl:ne({mask:O,blend:!1},s,void 0,u),glsl:{vs:et(E,z),fs:le({mask:O,blend:!1},a,z)},indexed:E,cull:V?"none":"back",blend:!1,depthWrite:!0})}for(let x of[!1,!0])for(let E of[!1,!0])r.push({wgsl:ne({mask:!1,blend:!0},s,void 0,u),glsl:{vs:et(E,z),fs:le({mask:!1,blend:!0},a,z)},indexed:E,cull:x?"none":"back",blend:!0,depthWrite:!1});return r}var Tt=[18,20,46,48,50,52];function Ut(e,t){return[[!1,!1,!1],[!0,!1,!1],[!1,!1,!0],[!1,!0,!1],[!1,!0,!0],[!0,!1,!0]].map(([r,s,a])=>({wgsl:ne({mask:r,blend:s},t?.wgsl,e.stages.pbrWgsl),glsl:{vs:e.stages.pbrGlslVs,fs:le({mask:r,blend:s},t?.glsl)},indexed:!1,cull:a?"none":"back",blend:s,depthWrite:!s,skinned:!0}))}function $t(e,t){let r=e.stages,s=r.draw;return[!1,!0].map(a=>({wgsl:oe(ne({mask:a,blend:!1},t?.wgsl,r.pbrWgsl),s.wgslFrom,s.wgslTo),glsl:{vs:r.pbrGlslVs,fs:oe(le({mask:a,blend:!1},t?.glsl),s.glslFrom,s.glslTo)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0,crowd:!0}))}function Ot(e,t){let r=e.stages,s=r.draw;return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([a,u])=>({wgsl:oe(ne({mask:a,blend:!1,leaf:u==="none"},t?.wgsl,r.pbrWgsl),s.wgslFrom,s.wgslTo),glsl:{vs:r.pbrGlslVs,fs:oe(le({mask:a,blend:!1,leaf:u==="none"},t?.glsl),s.glslFrom,s.glslTo)},indexed:!1,cull:u,blend:!1,depthWrite:!0,foliage:!0,...a?{depthFirst:!0}:{}}))}function Gt(e,t){let r=e.stages,s=r.draw,a=r.impostor;return{wgsl:oe(ne({mask:!0,blend:!1},t?.wgsl,r.pbrWgsl+a.wgsl),s.wgslFrom,s.wgslTo),glsl:{vs:a.glslVs,fs:it(oe(le({mask:!0,blend:!1},t?.glsl),s.glslFrom,s.glslTo),a.glslFsIns,a.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:a.vsEntry,fs:a.fsEntry}}}function Ct(e,t){let r=e.stages,s=r.draw,a=r.grass;return{wgsl:oe(ne({mask:!1,blend:!1},t?.wgsl,r.pbrWgsl+a.wgsl),s.wgslFrom,s.wgslTo),glsl:{vs:a.glslVs,fs:it(oe(le({mask:!1,blend:!1},t?.glsl),s.glslFrom,s.glslTo),a.glslFsIns,a.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:a.vsEntry,fs:a.fsEntry,strip:!0}}}var Dt=(e,t)=>{let r={mask:!1,blend:!1};return e.variant(ne(r,t?.wgsl,e.stages),le(r,t?.glsl))};function Rt(e){Ht(e.render);let t=performance.now(),r=Nt(e.render.ext?.shadow,e.render.ext?.lightmap),s=e.render.seam,a=e.options?.pipelines==="sync",u=!a&&(!s||!("parallelCompile"in s)||s.parallelCompile),z=e.render.ext?.anim,x=z?Ut(z,e.render.ext?.shadow):[],E=e.render.ext?.crowd,O=E&&z?$t(E,e.render.ext?.shadow):[],V=e.render.ext?.foliage,Y=e.options?.pipelines==="once",X=V?Ot(V,e.render.ext?.shadow).map(f=>Y?{...f,depthFirst:!1}:f):[],ce=V?[Gt(V,e.render.ext?.shadow),Ct(V,e.render.ext?.shadow)]:[],fe=e.render.ext?.terrain,se=u&&e.options?.pipelines!=="all",D={async:!a,lazy:se},d=Promise.all([...fe?[e.render.addPipelines(54,[Dt(fe,e.render.ext?.shadow)],D)]:[],e.render.addPipelines(4,r,D),...x.map((f,m)=>e.render.addPipelines(Tt[m],[f],D)),...O.map((f,m)=>e.render.addPipelines(36+2*m,[f],D)),...X.map((f,m)=>e.render.addPipelines(26+2*m,[f],D)),...ce.map((f,m)=>e.render.addPipelines(32+2*m,[f],D))]).then(()=>{let f=e.render.ext?.pbr?.use;if(f){f.changed=()=>e.report?.("render-pbr.pipelines",{...f.stats}),f.changed();return}e.report?.("render-pbr.pipelines",{count:(r.length+x.length+O.length+X.length)*(1+(e.render.ext?.hooks?.count??0))+ce.length+(fe?1:0),ms:+(performance.now()-t).toFixed(1),async:u})});e.addLoader({kind:13,async load(f,m,H){let g=new Uint8Array(await(await e.fetchBytes(f,m)).arrayBuffer()),v=new DataView(g.buffer,g.byteOffset,g.byteLength),S=g.byteLength>=8&&v.getUint16(0,!0)===tt,P=S?v.getUint16(2,!0):0,G=S?v.getUint32(4,!0):0;if(!S||P!==1||G<184||G>g.byteLength)throw{assetError:4};let j=g.subarray(0,G),M=e.render.ext?.pbr;if(!M)return{resource:{destroy(){}},residentKib:0,meta:j};let q=8,w={cubeSize:v.getUint32(q+148,!0),mipCount:v.getUint32(q+152,!0),lutSize:v.getUint32(q+156,!0)},_=v.getUint32(q+160,!0);if(w.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:j};let k=lt(w);if(w.cubeSize===0||w.cubeSize>2048||w.mipCount>12||w.cubeSize>>w.mipCount-1===0||w.lutSize===0||w.lutSize>1024||_<G||(_&1)!==0||_+k>g.byteLength)throw{assetError:4};let N=async()=>new Uint8Array(await(await e.fetchBytes(f,new AbortController().signal)).arrayBuffer()).subarray(_,_+k);return{resource:M.createEnvironment(g.subarray(_,_+k),w,H,N),residentKib:Math.ceil(k/1024),meta:j}}});let F=(f,m,H,g)=>{let v=[],S=0;for(let P=0;P<Mt;P++){if(!(g&1<<P)){v.push(null);continue}if(H+8*(S+1)>f.byteLength)throw{assetError:4};v.push(m.getBigUint64(H+8*S++,!0))}return v},b={pending:0,swapped:0,failed:0},ee=()=>e.report?.("render-pbr.textures",{...b}),ze=(f,m,H,g,v,S,P)=>{let G=new Float32Array(f.buffer.slice(f.byteOffset+H,f.byteOffset+g)),j=F(f,m,v,S),M=G.slice();for(let h=0;h<4;h++)M[h]*=m.getFloat32(g+16+4*h,!0);let q=m.getUint32(g+4,!0);if(S&16){let h=q&2?m.getUint32(g+8,!0):0,C=2**-(h>>>24)/255;for(let c=0;c<3;c++)M[4+c]*=(h>>>8*c&255)*C}if(S&2&&q&2){let h=m.getUint32(g+12,!0);M[9]*=(h&255)/255,M[8]*=(h>>>8&255)/255}m.getUint32(H+48+12,!0)&1&&(M[3]=1);let w=new AbortController,_=[],k=0;for(let h of j){if(h===null){_.push(Promise.resolve(null));continue}k+=e.depResidentKib?.(h)??0,_.push(e.loadDep(h,w.signal,{low:!0,stream:!0}))}let N=e.render.createMaterial(M,[null,null,null,null,null],P),R=!1,ue=[];return b.pending++,ee(),Promise.allSettled(_).then(h=>{b.pending--;let C=[],c=null;for(let T of h)T.status==="fulfilled"?T.value&&C.push(T.value.resource):c??=T.reason;if(R||c!==null){for(let T of C)T.destroy();if(!R){b.failed++;let T=c?.assetError!==void 0?`asset error ${c.assetError}`:String(c);console.warn(`weft: material ${P}: a texture did not load (${T}); it stays in its average colour`)}ee();return}let A=h.map(T=>{let de=T.value;return de?de.inner??de.resource:null});try{N=e.render.createMaterial(G,A,P,q>>>8&255),ue=C,b.swapped++}catch(T){for(let de of C)de.destroy();b.failed++,console.warn(`weft: material ${P}: ${String(T)}`)}ee()}),{resource:{destroy:()=>{R=!0,w.abort(),N.destroy();for(let h of ue)h.destroy()}},residentKib:k}};return e.addLoader({kind:3,gpuKind:"material",async load(f,m,H){let g=new Uint8Array(await(await e.fetchBytes(f,m)).arrayBuffer()),v=new DataView(g.buffer,g.byteOffset,g.byteLength),S=8,P=S+96,G=P+0,j=P+32;if(g.byteLength<j||v.getUint16(0,!0)!==tt||v.getUint32(4,!0)!==g.byteLength)throw{assetError:4};let M=v.getUint32(G,!0),q=e.render.ext?.pbr?.use?.material(v.getUint32(S+48+12,!0),f.artifact);if((v.getUint32(P+4,!0)&1)!==0){let c=ze(g,v,S,P,j,M,H);try{if(await q,m.aborted)throw m.reason??new Error("aborted")}catch(A){throw c.resource.destroy(),A}return c}let w=F(g,v,j,M).map(c=>c===null?null:e.loadDep(c,m,{stream:!0})),_=await Promise.allSettled(w.map(c=>c??Promise.resolve(null))),k=[],N=null;for(let c of _)c.status==="fulfilled"?c.value&&k.push(c.value.resource):N??=c.reason;try{await q}catch(c){N??=c}if(N!==null||m.aborted){for(let c of k)c.destroy();throw N??m.reason??new Error("aborted")}let R=_.map(c=>{let A=c.value;return A?A.inner??A.resource:null}),ue=new Float32Array(g.buffer.slice(g.byteOffset+S,g.byteOffset+P)),h;try{h=e.render.createMaterial(ue,R,H,v.getUint32(P+4,!0)>>>8&255)}catch(c){for(let A of k)A.destroy();throw c}let C=_.reduce((c,A)=>c+(A.value?.residentKib??0),0);return{resource:{destroy:()=>{h.destroy();for(let c of k)c.destroy()}},residentKib:C}}}),d}function Ht(e){let t=e.seam;if(!t||!e.ext||e.ext.pbr)return;let r=e.ext.ssao?.slot??0,s=e.ext.ssr?.slot?e.ext.ssr:void 0;e.ext.pbr=t.kind==="webgpu"?Vt(t,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,r,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,s,e.ext.water,e.ext.terrain):null(t,e.ext.shadow,e.ext.anim,e.ext.lightmap,e.ext.foliage,e.ext.crowd,r,e.ext.hooks,e.ext.taa,e.ext.lights,e.ext.decals,e.ext.probes,e.ext.sky,s,e.ext.water,e.ext.terrain)}var At=969017242;export{Tt as SKINNED_IDS,At as abi,Ht as attachPbrGpu,Rt as installWorker,$t as pbrCrowdVariants,Ot as pbrFoliageVariants,Ct as pbrGrassVariant,Gt as pbrImpostorVariant,Ut as pbrSkinnedVariants,Nt as pbrVariants};
