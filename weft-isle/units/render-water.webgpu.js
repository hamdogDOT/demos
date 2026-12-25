var Te={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},Be={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},he=1024;var Ge=48,Ue=256,Ke=1<<20,we=(e,r)=>e+r>>>2,et=he*32,tt=he*4,at=Ue*Ge,ge=18,w="water-scene",Se=256,Fe=80,Re={format:"rgba16f",sampled:!0,dynamic:!0};function Le(e){let r=e.u32,i=r[we(e.desc,36)],c=e.base+r[we(e.desc,32)]>>>2;for(let t=0;t<i;t++){let l=c+t*4;if(r[l]!==ge)continue;let p=r[l+2]>>>2;return r[l+3]<=Fe?0:r[p]===0?1:r[p+1]===0?2:3}return 0}var Ae=class{constructor(e,r,i,c,t,l){this.g=e,this.scene=r,this.full=i,this.plain=c,this.ready=t,this.report=l}#t=0;#e=!1;frame(e,r){let i=this.g,c=r||e===3,t=e>1&&this.ready(c)?c?1:2:0;if(this.#e&&t!==2&&(e!==1||r)&&(this.#e=!1,this.#t!==2&&i.dropTarget(w)),t===this.#t)return;let l=this.#t;if(this.#t=t,l>0&&i.removePass(this.full.name),l===2&&(i.removePass(w),this.#e||i.dropTarget(w)),t>0){let p=-1;for(let $ of["main","decals-end","ssao-apply","ssr-apply"])p=Math.max(p,i.passIndex($));let h=i.passes[p+1]?.name;t===2&&(this.#e||i.declareTarget(w,Re),this.#e=!0,i.addPass(this.scene,h)),i.addPass(t===2?this.full:this.plain,h)}this.report(t>0,t===1)}},We=`
struct WaterBlock {
  @align(16) params: vec4<f32>,
  @align(16) shores: array<vec4<f32>, 4>,
  @align(16) bodies: array<vec4<f32>, 512>,
}

`,I=256,ve=7,Ne=8,me=64,Ve=4,Ee="0.5",Me="1.41421",Ce="2.7e-4",Ie=(e,r)=>`
    ${e("n")} = float(j);
    ${e("r")} = ${Ne}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${e("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${r} k = round(r * vec2(cos(w), sin(w)));
    ${e("e")} = length(k) / size;
    ${e("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,De=`struct SeaOut { @builtin(position) at: vec4<f32>, @location(0) @interpolate(flat) mip: u32 }
@vertex
fn vs_sea(@builtin(vertex_index) i: u32, @builtin(instance_index) m: u32) -> SeaOut { return SeaOut(vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0), m); }
@fragment
fn fs_sea(i: SeaOut) -> @location(0) vec4<f32> {
  let size = f32(${I}u >> i.mip);
  let uv = i.at.xy / size;
  var o = vec4(0.0);
  for (var j = 1; j <= ${me}; j++) {${Ie(e=>`let ${e}`,"let").replaceAll("float(j)","f32(j)")}
  }
  return o * ${(Math.sqrt(2/me)/6.4).toFixed(7)} + 0.5;
}
`,fe="0.0397887",He="0.02",xe="0.8",Xe="1.5",C="0.35",ye=`  let vp = frame.view_proj;
  let w0 = dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(i.world, 1.0));
  let behind = textureLoad(wa_scene, vec2<i32>(i.pos.xy), 0);
`,Ye=(e,r,i,c)=>`  ${e} wide_m = wa.shores[${i} >> 6${c}][(${i} >> 4${c}) & 3${c}];
  ${e} deep = max(behind.a - w0, 0.0) * abs(frame.camera_pos.y - ${r}.y) / w0;
  ${e} rim = clamp(max(1.0 - deep / wide_m, 0.4 * (3.56 * (${r}.y - at.y) - deep) / wide_m), 0.0, 1.0) * step(behind.a, 65000.0) * clamp(1024.0 * wide_m / max(abs(frame.camera_pos.y - ${r}.y), 1.0) - 1.0, 0.0, 1.0);
`,Je=(e,r,i=!1,c=!1,t=!1,l=!1)=>`
${We}
@group(1) @binding(0) var<uniform> wa: WaterBlock;
@group(1) @binding(1) var<uniform> wa_rect: vec4<f32>;
@group(1) @binding(2) var wa_scene: texture_2d<f32>;
@group(1) @binding(5) var wa_sea: texture_2d<f32>;
@group(1) @binding(6) var wa_samp: sampler;
struct WaOut { @builtin(position) pos: vec4<f32>, @location(0) world: vec3<f32>, @location(1) @interpolate(flat) b: u32${t?", @location(2) r: vec2<f32>":""} }
${t?`fn swell_at(s: u32, r: vec2<f32>, d: f32) -> vec3<f32> {
  var o = vec3(0.0);
  for (var j = s + 4u; j < s + 16u; j++) {
    let w = wa.bodies[j];
    let k = length(w.xy);
    let g = 2.0 - d * k * ${fe};
    if (g <= 0.0) { break; }
    let a = dot(w.xy, r) + w.w;
    let h = w.z * min(g, 1.0);
    o += h * vec3(w.xy * (cos(a) / k), sin(a));
  }
  return o * vec3(vec2(wa.bodies[s + 3u].x), 1.0);
}
@vertex
fn vs_water(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> WaOut {
  let b = (ii >> 10u) * 16u;
  let s = u32(wa.bodies[b + 4u].w);
  let at = wa.bodies[s];
  let box = wa.bodies[s + 1u];
  let e = wa.bodies[s + 2u];
  let c = wa.bodies[b + 1u].xy;
  let k = vec2(f32(vi >> 1u), f32((ii & 1023u) + (vi & 1u))) - at.w * 0.5;
  let l = max(floor(abs(k) / 24.0) - 1.0, vec2(0.0));
  let q = clamp(sign(k) * select(e.w * vec2<f32>(vec2(1u) << vec2<u32>(l)) * (abs(k) - 24.0 * l), vec2(1e9), abs(k) * 2.0 >= vec2(at.w)), box.xy, box.zw);
  var o: WaOut;
  o.r = vec2(q.x * c.x - q.y * c.y, q.x * c.y + q.y * c.x);
  let m = swell_at(s, o.r, length(vec3(q - e.xy, e.z)));
  let p = q + vec2(m.x * c.x + m.y * c.y, m.y * c.x - m.x * c.y) * clamp(min(q - box.xy, box.zw - q) * wa.bodies[s + 3u].y, vec2(0.0), vec2(1.0));
  o.world = at.xyz + vec3(p.x * c.x - p.y * c.y, m.z, p.x * c.y + p.y * c.x);
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.b = b;
  return o;
}`:`@vertex
fn vs_water(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> WaOut {
  let b = (ii >> 8u) * 16u;
  let at = wa.bodies[b];
  let ax = wa.bodies[b + 1u];
  let q = (vec2(f32(vi >> 1u), f32((ii & 255u) + (vi & 1u))) / ${r>0?"floor(at.w)":"at.w"} * 2.0 - 1.0) * ax.zw;
  let p = vec2(q.x * ax.x - q.y * ax.y, q.x * ax.y + q.y * ax.x);
  var h = 0.0;
  for (var j = 4u; j < 8u; j++) {
    let w = wa.bodies[b + j];
    h += w.z * sin(dot(w.xy, p) + w.w);
  }
  var o: WaOut;
  o.world = at.xyz + vec3(p.x, h, p.y);
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.b = b;
  return o;
}`}
fn wa_env(fv: f32, rough: f32) -> f32 {
  let t = textureSampleLevel(t_lut, env_samp, vec2(1.0 - fv, rough), 0.0).rg;
  let k = 0.02 + (max(1.0 - rough, 0.02) - 0.02) * fv * fv * fv * fv * fv;
  return (0.02 * t.x + t.y) / max(k * t.x + t.y, 1e-4);
}
${e?"":`
fn wa_under(q: vec2<f32>, base: vec4<f32>, w0: f32) -> vec4<f32> {
  let f = q - 0.5;
  let c = vec2<i32>(f);
  let t = f - vec2<f32>(c);
  var sum = base * 1e-4;
  var k = 1e-4;
  for (var j = 0; j < 4; j++) {
    let o = vec2(j & 1, j >> 1u);
    let s = textureLoad(wa_scene, min(c + o, vec2<i32>(wa_rect.xy) - 1), 0);
    let g = mix(1.0 - t, t, vec2<f32>(o));
    let g1 = g.x * g.y * step(w0, s.a);
    sum += s * g1;
    k += g1;
  }
  return sum / k;
}
fn wa_texel(p: vec2<f32>) -> vec4<f32> { return textureLoad(wa_scene, vec2<i32>(clamp((p * vec2(0.5, -0.5) + 0.5) * wa_rect.xy, vec2(0.0), wa_rect.xy - 1.0)), 0); }
fn wa_mirror(b: u32, o: vec3<f32>, r: vec3<f32>, w0: f32, sl: f32, vy: f32, jit: f32) -> vec4<f32> {
  let vp = frame.view_proj;
  let dw = dot(vec3(vp[0].w, vp[1].w, vp[2].w), r);
  let a = vp * vec4(o, 1.0);
  let reach = min(w0 * 4.0 + 20.0, 0.8 * w0 / max(-dw, 1e-4));
  let c = vp * vec4(o + r * reach, 1.0);
  let p0 = a.xy / a.w;
  let d = c.xy / c.w - p0;
  let sg = select(vec2(-1.0), vec2(1.0), d >= vec2(0.0));
  let e = (sg * vec2(1.25, 1.0) - p0) / (sg * max(abs(d), vec2(1e-6)));
${t?`  let span = clamp(min(e.x, e.y), 0.0, 1.0);
  let any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
  var steps = select(16, 4, any >= 1.0);
  let stp = span / f32(steps);
`:`  let stp = clamp(min(e.x, e.y), 0.0, 1.0) / 16.0;
`}  let k0 = 1.0 / a.w;
  let dk = 1.0 / c.w - k0;
  let y0 = o.y - frame.camera_pos.y;
  let h0 = y0 * k0;
  let dh = (o.y + r.y * reach - frame.camera_pos.y) / c.w - h0;
  var lo = 0.0;
  var hi = 0.0;
  var found = 0.0;
  var last = a.w;
${t?`  if (steps > 4) {
    var over = 0.0;
    for (var j = 1; j <= 6; j++) {
      let s = span * f32(j) / 6.0;
      let z = wa_texel(p0 + d * s).a;
      over += step(y0 - 0.02, (h0 + dh * s) * z) * step(z, 6e4);
    }
    if (over == 0.0) { steps = 0; }
  }
`:""}  for (var j = 1; j <= ${t?"steps":"16"}; j++) {
    let s = stp * f32(j);
    let wr = 1.0 / (k0 + dk * s);
    let z = wa_texel(p0 + d * s).a;
    let gap = wr - z;
    let new_hit = step(0.0, gap) * step(y0 - 0.02, (h0 + dh * s) * z) * step(gap, 0.5 + 2.0 * abs(wr - last)) * (1.0 - found);
    lo = mix(lo, s - stp, new_hit);
    hi = mix(hi, s, new_hit);
    found += new_hit;
    last = wr;
  }
${t?`  var sure = 0.0;
  var far = reach;
  if (found > 0.0) {
`:""}  for (var j = 0; j < 5; j++) {
    let s = (lo + hi) * 0.5;
    let in_front = step(1.0 / (k0 + dk * s), wa_texel(p0 + d * s).a);
    lo = mix(lo, s, in_front);
    hi = mix(s, hi, in_front);
  }
  let p = p0 + d * hi;
  let s = wa_texel(p);
  let wr = 1.0 / (k0 + dk * hi);
  let near = clamp(2.0 - (wr - s.a) / (0.1 + 0.02 * wr), 0.0, 1.0);
  let edge = clamp((1.0 - max(abs(p.x) * 0.8, abs(p.y))) * 10.0, 0.0, 1.0);
  let q = o.xz + r.xz * (reach * hi * wr / c.w) - wa.bodies[b].xz;
  var top = wa.bodies[b].y - frame.camera_pos.y;
${t?`    let sw = u32(wa.bodies[b + 4u].w);
    let u = q + wa.bodies[b].xz - wa.bodies[sw].xz;
    let ud = length(vec3(q + wa.bodies[b].xz - frame.camera_pos.xz, top));
    top += swell_at(sw, u - swell_at(sw, u, ud).xy, ud).z;
`:c?"":`  for (var j = 4u; j < 8u; j++) {
    let w = wa.bodies[b + j];
    top += w.z * sin(dot(w.xy, q) + w.w);
  }
`}  let dry = clamp(((h0 + dh * hi) * s.a - top) * 50.0 + 1.0, 0.0, 1.0);
  ${t?"":"let "}sure = found * near * edge * dry * clamp(4.0 - 4.0 * wr / c.w, 0.0, 1.0);
  ${t?"":"let "}far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure));
${t?`  }
`:""}  let mid = a + vp * vec4(r * far, 0.0);
  let up = vp[1] * (2.0 * sl * far);
${t?"":`  let any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
`}  var sum = vec4(0.0);
  var all = 0.0;
  for (var j = 0; j < 4; j++) {
    let u = (f32(j) + jit) / 4.0;
    let t = 0.5513 * log(u / (1.0 - u));
    let v = mid + up * max(t, -0.5 * r.y / max(sl, 1e-5));
    let m2 = v.xy / max(v.w, 1e-6);
    let m = wa_texel(m2);
    let g = max(vy + sl * t, 0.0) + 1e-4;
    let k = g * step(w0, m.a) * step(m.a, 6e4) * step(1e-6, v.w) * clamp((1.0 - max(abs(m2.x) * 0.8, abs(m2.y))) * 10.0, 0.0, 1.0) * max(any, sure);
    sum += vec4(m.rgb * k, k);
    all += g;
  }
  return vec4(sum.rgb / max(sum.a, 1e-6), sum.a / all);
}`}
struct WaFrag { @location(0) c: vec4<f32>${r>0?`, @location(${r}) v: vec4<f32>`:""} }
@fragment
fn fs_water(i: WaOut) -> WaFrag {${r>0?`
  let dx = dpdx(i.${t?"r":"world.xz"});
  let dy = dpdy(i.${t?"r":"world.xz"});`:""}
  return WaFrag(wa_color(i)${r>0?", vec4(0.0, 0.0, -min(fract(wa.bodies[i.b].w) * length(vec4(dx, dy)) / max(abs(dx.x * dy.y - dx.y * dy.x), 1e-9), 100.0), 1.0)":""});
}
fn wa_color(i: WaOut) -> vec4<f32> {
  let at = wa.bodies[i.b];
  let k2 = wa.bodies[i.b + 2u];
  let k3 = wa.bodies[i.b + 3u];
${t?`  let sw = u32(wa.bodies[i.b + 4u].w);
  let how = wa.bodies[sw + 3u];
  let p = i.r + wa.bodies[sw].xz - at.xz;`:"  let p = i.world.xz - at.xz;"}
  let dx = dpdx(i.${t?"r":"world.xz"});
  let dy = dpdy(i.${t?"r":"world.xz"});
  var tilt = vec2(0.0);
  var lost = 0.0;
${t?`  var m = vec3(0.0);
  var kept = 0.0;
  let away = length(frame.camera_pos - i.world);
  for (var j = sw + 4u; j < sw + 16u; j++) {
    let w = wa.bodies[j];
    let k = length(w.xy);
    let near = 2.0 - away * k * ${fe};
    if (near <= 0.0) { break; }
    let g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy));
    let a = dot(w.xy, i.r) + w.w;
    let h = w.z * min(near, 1.0);
    let f = h * exp(g * g * -0.125);
    tilt += w.xy * (f * cos(a));
    m += vec3(w.xy * w.xy, w.x * w.y) * (f * sin(a) / k);
    kept += k * k * h * h;
    lost += k * k * (h * h - f * f);
  }
  m *= how.x;
  tilt = vec2((1.0 - m.y) * tilt.x + m.z * tilt.y, (1.0 - m.x) * tilt.y + m.z * tilt.x) / max((1.0 - m.x) * (1.0 - m.y) - m.z * m.z, 0.05);
  var fold = m.x + m.y;
`:c?"":`  for (var j = 4u; j < 8u; j++) {
    let w = wa.bodies[i.b + j];
    let g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy));
    let f = exp(g * g * -0.125);
    tilt += w.xy * (w.z * f * cos(dot(w.xy, p) + w.w));
    lost += dot(w.xy, w.xy) * w.z * w.z * (1.0 - f * f);
  }
`}  let wide = 0.25 * (dot(dx, dx) + dot(dy, dy));
  for (var j = 8u; j < ${i&&t?14:16}u; j += ${i&&!t?4:2}u) {
    let m = wa.bodies[i.b + j];
    let a = wa.bodies[i.b + j + 1u];
${t?`    let amt = select(${i?"select(1.0, 2.0, j == 12u)":"1.0"}, clamp(1.0 - kept / max(a.w, 1e-12), 0.0, 1.0), j == 8u);
`:""}    let turn = mat2x2(m.x, -m.y, m.y, m.x);
    let s = (textureSampleGrad(wa_sea, wa_samp, turn * p - m.zw, turn * dx, turn * dy) - ${Ee}) * ${t?"a.z * sqrt(amt)":i?`(a.z * ${Me})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    let u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    let q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${t?"amt * ":i?"2.0 * ":""}a.w * q / (q + ${Ce});${t?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${t?`  let ${l?"crest":"white"} = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${He} * how.w * how.w + 1e-12)));
`:""}${l?`${ye}  let lace = textureSampleGrad(wa_sea, wa_samp, p * ${C}, dx * ${C}, dy * ${C});
${Ye("let","i.world","i.b","u")}  let white = ${t?"max(crest, ":""}smoothstep(0.3, 0.7, rim + (lace.x + lace.z - 1.0) * 1.4) * min(rim * 5.0, 1.0)${t?")":""};
`:""}  let n = normalize(vec3(-tilt.x, 1.0, -tilt.y));
  let eye = frame.camera_pos - i.world;
  let len = length(eye);
  let V = eye / len;
  var R = reflect(-V, n);
  R.y = abs(R.y) + 1e-3;
  let N = normalize(V + R);
  let r2 = k3.w * k3.w;
  let rough = ${t||l?"mix(min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0), 1.0, white)":"min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0)"};
  let fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  let F = ${t||l?"(0.02 + 0.98 * fv * fv * fv * fv * fv) * (1.0 - white)":"0.02 + 0.98 * fv * fv * fv * fv * fv"};
  let expo = lighting.exposure_flags.x;
${e?`  let T = ${t?"(1.0 - white) * ":""}exp(-k2.rgb * ${Xe});
  let body = ${t||l?"mix(":""}k3.rgb * (vec3(1.0) - T)${t||l?`, vec3(${xe}), white)`:""};
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough), body * sh9_irradiance(N) / PI);
  let alpha = 1.0 - (1.0 - F) * dot(T, vec3(1.0 / 3.0));
  let c = mix(lit * expo / alpha, frame.fog_color.rgb, fog_share(i.world));
  return vec4(select(srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0))), c, HDR), alpha);
}`:`${l?`  let per = len / w0;
`:ye.replace("  let behind",`  let per = len / w0;
  let behind`)}  let d0 = max(behind.a - w0, 0.0) * per;
  let bend = vec3(n.x, 0.0, n.z) * (-0.25 * k2.w * min(d0, 4.0) / w0);
  let off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  let seen = wa_under(clamp(i.pos.xy + off * wa_rect.xy * vec2(0.5, -0.5), vec2(0.5), wa_rect.xy - 0.5), behind, w0);
  let T = ${t||l?"(1.0 - white) * ":""}exp(-k2.rgb * (max(seen.a - w0, 0.0) * per));
  let body = ${t||l?"mix(":""}k3.rgb * (vec3(1.0) - T)${t||l?`, vec3(${xe}), white)`:""};
  let ign = fract(52.9829189 * fract(dot(i.pos.xy + f32(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715))));
  let hit = wa_mirror(i.b, i.world, R, w0, sqrt(0.5 * r2 * r2 + 0.25 * lost), max(V.y, 0.0), mix(0.5, 0.25 + 0.5 * ign, f32((frame.flags >> 3u) & 1u)));
  let sure = hit.a;
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough) * (1.0 - sure), body * sh9_irradiance(N) / PI);
  let past = T * (1.0 - F);
  let mirrored = F * sure;
  let own = mix(lit * expo, frame.fog_color.rgb * (1.0 - past - mirrored), fog_share(i.world));
  let c = own + seen.rgb * past + hit.rgb * mirrored;
  let shore = clamp(d0 * max(V.y, dot(V, n)) * 20.0, 0.0, 1.0);
  return vec4(mix(behind.rgb, c, shore), 1.0);
}`}
`,Qe=e=>`
@group(1) @binding(3) var wa_color: texture_2d<f32>;
@group(1) @binding(4) var wa_depth: texture_depth_${e?"multisampled_":""}2d;
@vertex
fn vs_wscene(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment
fn fs_wscene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy);
  let vp = frame.view_proj;
  let r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  let r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  let al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  return vec4(textureLoad(wa_color, p, 0).rgb, min((r2.w - al * r3.w) / max(textureLoad(wa_depth, p, 0) - al, 1e-9), 65000.0));
}
`,be=1023;function Ze(e,r,i,c,t){let l=e.device,p=GPUShaderStage.FRAGMENT,h=GPUShaderStage.VERTEX,$=l.createBuffer({label:"water",size:8272,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),m=l.createBuffer({label:"water-rect",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=new Uint16Array(6*be);for(let a=0;a<2*be;a++){let o=a&1;v[3*a]=a+o,v[3*a+1]=a+1-o,v[3*a+2]=a+2}let q=l.createBuffer({label:"water-row",size:v.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});l.queue.writeBuffer(q,0,v);let z=new Float32Array(4),O=new Uint32Array(16),T=new Uint32Array(16),L=0,A=!0,B=!1,G=0,D=e.main.samples===4,H={sampleType:"unfilterable-float"},X=[{binding:0,visibility:h|p,buffer:{type:"uniform"}},{binding:5,visibility:p,texture:{}},{binding:6,visibility:p,sampler:{}}],Y=l.createBindGroupLayout({label:"water-plain",entries:X}),J=l.createBindGroupLayout({label:"water",entries:[...X,{binding:1,visibility:p,buffer:{type:"uniform"}},{binding:2,visibility:p,texture:H}]}),Q=l.createBindGroupLayout({label:w,entries:[{binding:3,visibility:p,texture:H},{binding:4,visibility:p,texture:{sampleType:"depth",multisampled:D}}]}),Z=l.createTexture({label:"water-sea",size:[I,I],mipLevelCount:ve,format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),_e=l.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:t?1:Ve}),K=[{binding:0,resource:{buffer:$}},{binding:5,resource:Z.createView()},{binding:6,resource:_e}],$e=l.createBindGroup({layout:Y,entries:K}),ze=()=>{let a=l.createShaderModule({label:"water-sea",code:De});return l.createRenderPipelineAsync({label:"water-sea",layout:"auto",vertex:{module:a,entryPoint:"vs_sea"},fragment:{module:a,entryPoint:"fs_sea",targets:[{format:"rgba8unorm"}]}}).then(o=>{let s=l.createCommandEncoder({label:"water-sea"});for(let n=0;n<ve;n++){let d=s.beginRenderPass({label:"water-sea",colorAttachments:[{view:Z.createView({baseMipLevel:n,mipLevelCount:1}),loadOp:"clear",storeOp:"store"}]});d.setPipeline(o),d.draw(3,1,0,n),d.end()}l.queue.submit([s.finish()]),te=!0}).catch(N)},x=[],W=null,ee=!1,te=!1,N=a=>console.error("[weft/render-water] pipeline",a),j=(a,o,s,n=!1,d=!1,u=!1)=>{let y=a+(s?2:0)+(n?4:d?8:0)+(u?16:0);x[y]=null;let f=l.createShaderModule({label:"water",code:r.code+Je(s,i,t,n,d,u)}),_=s?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,R=o.targets(_,i>0?1<<i:0),M=i>0?R.slice(0,i+1).map((g,P)=>P===0||P===i?g:null):R.slice(0,1),k=l.createRenderPipelineAsync({label:"water",layout:l.createPipelineLayout({bindGroupLayouts:[r.layout,s?Y:J]}),vertex:{module:f,entryPoint:"vs_water"},fragment:{module:f,entryPoint:"fs_water",targets:M,constants:{HDR:o.hdr?1:0}},primitive:{topology:"triangle-list"},depthStencil:{format:o.depthFormat,depthWriteEnabled:!0,depthCompare:o.depthCompare},multisample:{count:o.samples}}).then(g=>{x[y]=g},N);if(s||n||d||u||ee)return k;ee=!0;let b=l.createShaderModule({label:w,code:r.code+Qe(D)});return Promise.all([k,l.createRenderPipelineAsync({label:w,layout:l.createPipelineLayout({bindGroupLayouts:[r.layout,Q]}),vertex:{module:b,entryPoint:"vs_wscene"},fragment:{module:b,entryPoint:"fs_wscene",targets:[{format:"rgba16float"}]}}).then(g=>{W=g},N)]).then(()=>{})},ae=!0,re=a=>{let o=j(e.mode,e.main,a);return ae&&(ae=!1,o=Promise.all([o,ze()]).then(()=>{}),e.addVariant(s=>j(e.mode^1,s.main,!s.main.hdr))),o},je=a=>{let o=x[a?e.mode+2:e.mode];if(o===void 0&&re(a),o&&!A&&x[(a?6:4)+e.mode]===void 0&&j(e.mode,e.main,a,!0),o&&B&&x[(a?10:8)+e.mode]===void 0&&j(e.mode,e.main,a,!1,!0),o&&G&&!a)for(let s of[16,24])x[s+e.mode]===void 0&&(s===16||B)&&j(e.mode,e.main,!1,!1,s===24,!0);return!!o&&te&&(a||W!==null)},le=-1,ie=-1,oe=null,se=null,ke=a=>{if(a.epoch!==le)oe=l.createBindGroup({layout:Q,entries:[{binding:3,resource:a.view("main-out")},{binding:4,resource:a.view("depth")}]}),se=l.createBindGroup({layout:J,entries:[...K,{binding:1,resource:{buffer:m}},{binding:2,resource:a.view(w)}]});else if(a.scaleEpoch===ie)return;le=a.epoch,ie=a.scaleEpoch,z[0]=a.rectW(w),z[1]=a.rectH(w),l.queue.writeBuffer(m,0,z)},ne={view:void 0,loadOp:"clear",storeOp:"store"},Pe={label:w,colorAttachments:[ne]},de={name:w,reads:["main-out","depth"],writes:[w],encode(a,o){ke(o),ne.view=o.view(w);let s=a.beginRenderPass(Pe);o.viewport(s,de.index),s.setPipeline(W),s.setBindGroup(0,r.group()),s.setBindGroup(1,oe),s.draw(3),s.end()}},U={view:void 0,loadOp:"load",storeOp:"store"},S={view:void 0,loadOp:"load",storeOp:"store"},V={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},F=[U];if(i>0){for(;F.length<i;)F.push(null);F.push(S)}let qe={label:"water",colorAttachments:F,depthStencilAttachment:V},E=i>0?["main-color","depth","out:velocity"]:["main-color","depth"],ce=a=>{let o={name:"water",reads:a?E:[...E,w],writes:E,encode(s,n){let d=o.index;U.view=n.view("main-color"),U.storeOp=n.storeOp(d,0),U.resolveTarget=n.resolveTarget(d,0),V.view=n.view("depth"),V.depthStoreOp=n.storeOp(d,1),i>0&&(S.view=n.view("out:velocity"),S.storeOp=n.storeOp(d,2),S.resolveTarget=n.resolveTarget(d,2));let u=s.beginRenderPass(qe);n.viewport(u,d);let y=a?e.mode+2:e.mode,f=(A?null:x[y+4])??x[y],_=x[y+8],R=a?null:x[y+16],M=a?null:x[y+24],k=null;u.setBindGroup(0,r.group()),u.setBindGroup(1,a?$e:se),u.setIndexBuffer(q,"uint16");for(let b=0;b<L;b++){let g=_&&T[b]>0,P=g?T[b]:O[b],pe=(G>>b&1)!==0,ue=g?pe&&M||_:pe&&R||f;ue!==k&&u.setPipeline(k=ue),u.drawIndexed(6*P,P,0,0,b<<(g?10:8))}u.end()}};return o},Oe=new Ae(e.graph,de,ce(!1),ce(!0),je,c);return{start:re,frame:(a,o)=>Oe.frame(a,o),upload(a,o,s,n,d){l.queue.writeBuffer($,o,d.u8,s,n),L=Math.min(d.f32[s>>>2],16),A=d.f32[(s>>>2)+2]!==0;let u=d.f32,y=s+80>>>2;B=!1,G=0;for(let f=0;f<L;f++){let _=y+f*(Se>>>2);u[(s+16>>>2)+f]>0&&(G|=1<<f),O[f]=u[_+3],T[f]=u[_+19]>=16?u[y+u[_+19]*4+3]:0,T[f]>0&&(B=!0)}}}}function rt(e){let r=e.render.seam,i=e.render.ext;if(!r||!i||i.water)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let c=e.options?.water==="start",t=(m,v)=>e.report?.("render-water",{active:m,plain:v}),l=e.core?new Uint32Array(e.core.buffer,Be.addr+Te.runtimeCaps,8)[4]&255:0,p=l===1||l===2,h=null,$=()=>{};if(i.water={lit(m){let v=i.taa?.velocity??0;h=r.kind==="webgpu"?Ze(r,m,v,t,p):null(r,m,v,t,p),c&&h.start(!r.main.hdr).then($)},frame(m,v){h?.frame(Le(m),v||!r.main.hdr)}},i.post??={want(){},flags(){i.water.frame(r.frame,!0)}},(i.targets??=[])[ge]={cap:8272,unit:16,dstUnit:16,block:1,upload:(m,v,q,z,O)=>h?.upload(m,v,q,z,O)},t(!1,!1),c)return new Promise(m=>{$=m})}export{rt as installWorker};
