var Ge={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},Be={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},ge=1024;var Ue=48,Se=256,tt=1<<20,me=(e,r)=>e+r>>>2,at=ge*32,rt=ge*4,lt=Se*Ue,_e=18,u="water-scene",Fe=256,Re=80,Ae={format:"rgba16f",sampled:!0,dynamic:!0};function Le(e){let r=e.u32,i=r[me(e.desc,36)],c=e.base+r[me(e.desc,32)]>>>2;for(let t=0;t<i;t++){let l=c+t*4;if(r[l]!==_e)continue;let p=r[l+2]>>>2;return r[l+3]<=Re?0:r[p]===0?1:r[p+1]===0?2:3}return 0}var We=class{constructor(e,r,i,c,t,l){this.g=e,this.scene=r,this.full=i,this.plain=c,this.ready=t,this.report=l}#t=0;#e=!1;frame(e,r){let i=this.g,c=r||e===3,t=e>1&&this.ready(c)?c?1:2:0;if(this.#e&&t!==2&&(e!==1||r)&&(this.#e=!1,this.#t!==2&&i.dropTarget(u)),t===this.#t)return;let l=this.#t;if(this.#t=t,l>0&&i.removePass(this.full.name),l===2&&(i.removePass(u),this.#e||i.dropTarget(u)),t>0){let p=-1;for(let $ of["main","decals-end","ssao-apply","ssr-apply"])p=Math.max(p,i.passIndex($));let h=i.passes[p+1]?.name;t===2&&(this.#e||i.declareTarget(u,Ae),this.#e=!0,i.addPass(this.scene,h)),i.addPass(t===2?this.full:this.plain,h)}this.report(t>0,t===1)}},Ne=`
struct WaterBlock {
  @align(16) params: vec4<f32>,
  @align(16) shores: array<vec4<f32>, 4>,
  @align(16) bodies: array<vec4<f32>, 512>,
}

`,D=256,ve=7,Ve=8,fe=64,Me=4,Ee="0.5",Ce="1.41421",Ie="2.7e-4",De=(e,r)=>`
    ${e("n")} = float(j);
    ${e("r")} = ${Ve}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${e("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${r} k = round(r * vec2(cos(w), sin(w)));
    ${e("e")} = length(k) / size;
    ${e("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,He=`struct SeaOut { @builtin(position) at: vec4<f32>, @location(0) @interpolate(flat) mip: u32 }
@vertex
fn vs_sea(@builtin(vertex_index) i: u32, @builtin(instance_index) m: u32) -> SeaOut { return SeaOut(vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0), m); }
@fragment
fn fs_sea(i: SeaOut) -> @location(0) vec4<f32> {
  let size = f32(${D}u >> i.mip);
  let uv = i.at.xy / size;
  var o = vec4(0.0);
  for (var j = 1; j <= ${fe}; j++) {${De(e=>`let ${e}`,"let").replaceAll("float(j)","f32(j)")}
  }
  return o * ${(Math.sqrt(2/fe)/6.4).toFixed(7)} + 0.5;
}
`,xe="0.0397887",Xe="0.02",be="0.8",Ye="1.5",C="0.35",I="0.06",Je="smoothstep(0.35, 0.9, 0.5 * min(rim * 2.0, 1.0) + 0.12 * pow(rim, 6.0) + (lace.x + lace.z - 1.0) * 1.9)",ye=`  let vp = frame.view_proj;
  let w0 = dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(i.world, 1.0));
  let behind = textureLoad(wa_scene, vec2<i32>(i.pos.xy), 0);
`,Ke=(e,r,i,c)=>`  ${e} wide_m = wa.shores[${i} >> 6${c}][(${i} >> 4${c}) & 3${c}] * clamp(0.65 + (slow.x + slow.z - 1.0) * 1.6, 0.25, 1.2);
  ${e} deep = max(behind.a - w0, 0.0) * abs(frame.camera_pos.y - ${r}.y) / w0;
  ${e} rim = clamp(max(1.0 - deep / wide_m, 0.4 * (3.56 * (${r}.y - at.y) - deep) / wide_m), 0.0, 1.0) * step(behind.a, 65000.0) * clamp(1024.0 * wide_m / max(abs(frame.camera_pos.y - ${r}.y), 1.0) - 1.0, 0.0, 1.0);
`,Qe=(e,r,i=!1,c=!1,t=!1,l=!1)=>`
${Ne}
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
    let g = 2.0 - d * k * ${xe};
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
    let near = 2.0 - away * k * ${xe};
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
    let s = (textureSampleGrad(wa_sea, wa_samp, turn * p - m.zw, turn * dx, turn * dy) - ${Ee}) * ${t?"a.z * sqrt(amt)":i?`(a.z * ${Ce})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    let u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    let q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${t?"amt * ":i?"2.0 * ":""}a.w * q / (q + ${Ie});${t?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${t?`  let ${l?"crest":"white"} = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${Xe} * how.w * how.w + 1e-12)));
`:""}${l?`${ye}  let lace = textureSampleGrad(wa_sea, wa_samp, p * ${C}, dx * ${C}, dy * ${C});
  let slow = textureSampleGrad(wa_sea, wa_samp, p * ${I} - wa.bodies[i.b + 8u].zw, dx * ${I}, dy * ${I});
${Ke("let","i.world","i.b","u")}  let white = ${t?"max(crest, ":""}${Je} * min(rim * 5.0, 1.0)${t?")":""};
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
${e?`  let T = ${t?"(1.0 - white) * ":""}exp(-k2.rgb * ${Ye});
  let body = ${t||l?"mix(":""}k3.rgb * (vec3(1.0) - T)${t||l?`, vec3(${be}), white)`:""};
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, 1.0, body * sh9_irradiance(N) / PI);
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
  let body = ${t||l?"mix(":""}k3.rgb * (vec3(1.0) - T)${t||l?`, vec3(${be}), white)`:""};
  let ign = fract(52.9829189 * fract(dot(i.pos.xy + f32(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715))));
  let hit = wa_mirror(i.b, i.world, R, w0, sqrt(0.5 * r2 * r2 + 0.25 * lost), max(V.y, 0.0), mix(0.5, 0.25 + 0.5 * ign, f32((frame.flags >> 3u) & 1u)));
  let sure = hit.a;
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, 1.0 - sure, body * sh9_irradiance(N) / PI);
  let past = T * (1.0 - F);
  let mirrored = F * sure;
  let own = mix(lit * expo, frame.fog_color.rgb * (1.0 - past - mirrored), fog_share(i.world));
  let c = own + seen.rgb * past + hit.rgb * mirrored;
  let shore = clamp(d0 * max(V.y, dot(V, n)) * 20.0, 0.0, 1.0);
  return vec4(mix(behind.rgb, c, shore), 1.0);
}`}
`,Ze=e=>`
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
`,he=1023;function et(e,r,i,c,t){let l=e.device,p=GPUShaderStage.FRAGMENT,h=GPUShaderStage.VERTEX,$=l.createBuffer({label:"water",size:8272,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=l.createBuffer({label:"water-rect",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),m=new Uint16Array(6*he);for(let a=0;a<2*he;a++){let o=a&1;m[3*a]=a+o,m[3*a+1]=a+1-o,m[3*a+2]=a+2}let q=l.createBuffer({label:"water-row",size:m.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});l.queue.writeBuffer(q,0,m);let z=new Float32Array(4),O=new Uint32Array(16),T=new Uint32Array(16),A=0,L=!0,G=!1,B=0,H=e.main.samples===4,X={sampleType:"unfilterable-float"},Y=[{binding:0,visibility:h|p,buffer:{type:"uniform"}},{binding:5,visibility:p,texture:{}},{binding:6,visibility:p,sampler:{}}],J=l.createBindGroupLayout({label:"water-plain",entries:Y}),K=l.createBindGroupLayout({label:"water",entries:[...Y,{binding:1,visibility:p,buffer:{type:"uniform"}},{binding:2,visibility:p,texture:X}]}),Q=l.createBindGroupLayout({label:u,entries:[{binding:3,visibility:p,texture:X},{binding:4,visibility:p,texture:{sampleType:"depth",multisampled:H}}]}),Z=l.createTexture({label:"water-sea",size:[D,D],mipLevelCount:ve,format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),$e=l.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:t?1:Me}),ee=[{binding:0,resource:{buffer:$}},{binding:5,resource:Z.createView()},{binding:6,resource:$e}],ze=l.createBindGroup({layout:J,entries:ee}),je=()=>{let a=l.createShaderModule({label:"water-sea",code:He});return l.createRenderPipelineAsync({label:"water-sea",layout:"auto",vertex:{module:a,entryPoint:"vs_sea"},fragment:{module:a,entryPoint:"fs_sea",targets:[{format:"rgba8unorm"}]}}).then(o=>{let s=l.createCommandEncoder({label:"water-sea"});for(let n=0;n<ve;n++){let d=s.beginRenderPass({label:"water-sea",colorAttachments:[{view:Z.createView({baseMipLevel:n,mipLevelCount:1}),loadOp:"clear",storeOp:"store"}]});d.setPipeline(o),d.draw(3,1,0,n),d.end()}l.queue.submit([s.finish()]),ae=!0}).catch(N)},x=[],W=null,te=!1,ae=!1,N=a=>console.error("[weft/render-water] pipeline",a),j=(a,o,s,n=!1,d=!1,w=!1)=>{let b=a+(s?2:0)+(n?4:d?8:0)+(w?16:0);x[b]=null;let f=l.createShaderModule({label:"water",code:r.code+Qe(s,i,t,n,d,w)}),_=s?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,R=o.targets(_,i>0?1<<i:0),E=i>0?R.slice(0,i+1).map((g,P)=>P===0||P===i?g:null):R.slice(0,1),k=l.createRenderPipelineAsync({label:"water",layout:l.createPipelineLayout({bindGroupLayouts:[r.layout,s?J:K]}),vertex:{module:f,entryPoint:"vs_water"},fragment:{module:f,entryPoint:"fs_water",targets:E,constants:{HDR:o.hdr?1:0}},primitive:{topology:"triangle-list"},depthStencil:{format:o.depthFormat,depthWriteEnabled:!0,depthCompare:o.depthCompare},multisample:{count:o.samples}}).then(g=>{x[b]=g},N);if(s||n||d||w||te)return k;te=!0;let y=l.createShaderModule({label:u,code:r.code+Ze(H)});return Promise.all([k,l.createRenderPipelineAsync({label:u,layout:l.createPipelineLayout({bindGroupLayouts:[r.layout,Q]}),vertex:{module:y,entryPoint:"vs_wscene"},fragment:{module:y,entryPoint:"fs_wscene",targets:[{format:"rgba16float"}]}}).then(g=>{W=g},N)]).then(()=>{})},re=!0,le=a=>{let o=j(e.mode,e.main,a);return re&&(re=!1,o=Promise.all([o,je()]).then(()=>{}),e.addVariant(s=>j(e.mode^1,s.main,!s.main.hdr))),o},ke=a=>{let o=x[a?e.mode+2:e.mode];if(o===void 0&&le(a),o&&!L&&x[(a?6:4)+e.mode]===void 0&&j(e.mode,e.main,a,!0),o&&G&&x[(a?10:8)+e.mode]===void 0&&j(e.mode,e.main,a,!1,!0),o&&B&&!a)for(let s of[16,24])x[s+e.mode]===void 0&&(s===16||G)&&j(e.mode,e.main,!1,!1,s===24,!0);return!!o&&ae&&(a||W!==null)},ie=-1,oe=-1,se=null,ne=null,Pe=a=>{if(a.epoch!==ie)se=l.createBindGroup({layout:Q,entries:[{binding:3,resource:a.view("main-out")},{binding:4,resource:a.view("depth")}]}),ne=l.createBindGroup({layout:K,entries:[...ee,{binding:1,resource:{buffer:v}},{binding:2,resource:a.view(u)}]});else if(a.scaleEpoch===oe)return;ie=a.epoch,oe=a.scaleEpoch,z[0]=a.rectW(u),z[1]=a.rectH(u),l.queue.writeBuffer(v,0,z)},de={view:void 0,loadOp:"clear",storeOp:"store"},qe={label:u,colorAttachments:[de]},ce={name:u,reads:["main-out","depth"],writes:[u],encode(a,o){Pe(o),de.view=o.view(u);let s=a.beginRenderPass(qe);o.viewport(s,ce.index),s.setPipeline(W),s.setBindGroup(0,r.group()),s.setBindGroup(1,se),s.draw(3),s.end()}},U={view:void 0,loadOp:"load",storeOp:"store"},S={view:void 0,loadOp:"load",storeOp:"store"},V={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},F=[U];if(i>0){for(;F.length<i;)F.push(null);F.push(S)}let Oe={label:"water",colorAttachments:F,depthStencilAttachment:V},M=i>0?["main-color","depth","out:velocity"]:["main-color","depth"],pe=a=>{let o={name:"water",reads:a?M:[...M,u],writes:M,encode(s,n){let d=o.index;U.view=n.view("main-color"),U.storeOp=n.storeOp(d,0),U.resolveTarget=n.resolveTarget(d,0),V.view=n.view("depth"),V.depthStoreOp=n.storeOp(d,1),i>0&&(S.view=n.view("out:velocity"),S.storeOp=n.storeOp(d,2),S.resolveTarget=n.resolveTarget(d,2));let w=s.beginRenderPass(Oe);n.viewport(w,d);let b=a?e.mode+2:e.mode,f=(L?null:x[b+4])??x[b],_=x[b+8],R=a?null:x[b+16],E=a?null:x[b+24],k=null;w.setBindGroup(0,r.group()),w.setBindGroup(1,a?ze:ne),w.setIndexBuffer(q,"uint16");for(let y=0;y<A;y++){let g=_&&T[y]>0,P=g?T[y]:O[y],we=(B>>y&1)!==0,ue=g?we&&E||_:we&&R||f;ue!==k&&w.setPipeline(k=ue),w.drawIndexed(6*P,P,0,0,y<<(g?10:8))}w.end()}};return o},Te=new We(e.graph,ce,pe(!1),pe(!0),ke,c);return{start:le,frame:(a,o)=>Te.frame(a,o),upload(a,o,s,n,d){l.queue.writeBuffer($,o,d.u8,s,n),A=Math.min(d.f32[s>>>2],16),L=d.f32[(s>>>2)+2]!==0;let w=d.f32,b=s+80>>>2;G=!1,B=0;for(let f=0;f<A;f++){let _=b+f*(Fe>>>2);w[(s+16>>>2)+f]>0&&(B|=1<<f),O[f]=w[_+3],T[f]=w[_+19]>=16?w[b+w[_+19]*4+3]:0,T[f]>0&&(G=!0)}}}}function it(e){let r=e.render.seam,i=e.render.ext;if(!r||!i||i.water)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let c=e.options?.water==="start",t=(v,m)=>e.report?.("render-water",{active:v,plain:m}),l=e.core?new Uint32Array(e.core.buffer,Be.addr+Ge.runtimeCaps,8)[4]&255:0,p=l===1||l===2,h=null,$=()=>{};if(i.water={lit(v){let m=i.taa?.velocity??0;h=r.kind==="webgpu"?et(r,v,m,t,p):null(r,v,m,t,p),c&&h.start(!r.main.hdr).then($)},frame(v,m){h?.frame(Le(v),m||!r.main.hdr)}},i.post??={want(){},flags(){i.water.frame(r.frame,!0)}},(i.targets??=[])[_e]={cap:8272,unit:16,dstUnit:16,block:1,upload:(v,m,q,z,O)=>h?.upload(v,m,q,z,O)},t(!1,!1),c)return new Promise(v=>{$=v})}export{it as installWorker};
