var ge={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},_e={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},pe=1024;var ze=48,$e=256,Me=1<<20,oe=(t,a)=>t+a>>>2,Ce=pe*32,De=pe*4,Ie=$e*ze,ue=18,p="water-scene",je=256,ke=16,Pe={format:"rgba16f",sampled:!0,dynamic:!0};function qe(t){let a=t.u32,r=a[oe(t.desc,36)],u=t.base+a[oe(t.desc,32)]>>>2;for(let e=0;e<r;e++){let i=u+e*4;if(a[i]!==ue)continue;let c=a[i+2]>>>2;return a[i+3]<=ke?0:a[c]===0?1:a[c+1]===0?2:3}return 0}var Oe=class{constructor(t,a,r,u,e,i){this.g=t,this.scene=a,this.full=r,this.plain=u,this.ready=e,this.report=i}#t=0;#e=!1;frame(t,a){let r=this.g,u=a||t===3,e=t>1&&this.ready(u)?u?1:2:0;if(this.#e&&e!==2&&(t!==1||a)&&(this.#e=!1,this.#t!==2&&r.dropTarget(p)),e===this.#t)return;let i=this.#t;if(this.#t=e,i>0&&r.removePass(this.full.name),i===2&&(r.removePass(p),this.#e||r.dropTarget(p)),e>0){let c=-1;for(let z of["main","decals-end","ssao-apply","ssr-apply"])c=Math.max(c,r.passIndex(z));let x=r.passes[c+1]?.name;e===2&&(this.#e||r.declareTarget(p,Pe),this.#e=!0,r.addPass(this.scene,x)),r.addPass(e===2?this.full:this.plain,x)}this.report(e>0,e===1)}},Te=`
struct WaterBlock {
  @align(16) params: vec4<f32>,
  @align(16) bodies: array<vec4<f32>, 512>,
}

`,N=256,se=7,Ge=8,ne=64,Ue=4,Be="0.5",Se="1.41421",Fe="2.7e-4",Re=(t,a)=>`
    ${t("n")} = float(j);
    ${t("r")} = ${Ge}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${t("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${a} k = round(r * vec2(cos(w), sin(w)));
    ${t("e")} = length(k) / size;
    ${t("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,Le=`struct SeaOut { @builtin(position) at: vec4<f32>, @location(0) @interpolate(flat) mip: u32 }
@vertex
fn vs_sea(@builtin(vertex_index) i: u32, @builtin(instance_index) m: u32) -> SeaOut { return SeaOut(vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0), m); }
@fragment
fn fs_sea(i: SeaOut) -> @location(0) vec4<f32> {
  let size = f32(${N}u >> i.mip);
  let uv = i.at.xy / size;
  var o = vec4(0.0);
  for (var j = 1; j <= ${ne}; j++) {${Re(t=>`let ${t}`,"let").replaceAll("float(j)","f32(j)")}
  }
  return o * ${(Math.sqrt(2/ne)/6.4).toFixed(7)} + 0.5;
}
`,de="0.0397887",We="0.02",ce="0.8",Ae="1.5",Ne=(t,a,r=!1,u=!1,e=!1)=>`
${Te}
@group(1) @binding(0) var<uniform> wa: WaterBlock;
@group(1) @binding(1) var<uniform> wa_rect: vec4<f32>;
@group(1) @binding(2) var wa_scene: texture_2d<f32>;
@group(1) @binding(5) var wa_sea: texture_2d<f32>;
@group(1) @binding(6) var wa_samp: sampler;
struct WaOut { @builtin(position) pos: vec4<f32>, @location(0) world: vec3<f32>, @location(1) @interpolate(flat) b: u32${e?", @location(2) r: vec2<f32>":""} }
${e?`fn swell_at(s: u32, r: vec2<f32>, d: f32) -> vec3<f32> {
  var o = vec3(0.0);
  for (var j = s + 4u; j < s + 16u; j++) {
    let w = wa.bodies[j];
    let k = length(w.xy);
    let g = 2.0 - d * k * ${de};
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
  let q = (vec2(f32(vi >> 1u), f32((ii & 255u) + (vi & 1u))) / ${a>0?"floor(at.w)":"at.w"} * 2.0 - 1.0) * ax.zw;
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
${t?"":`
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
  let e = (sg - p0) / (sg * max(abs(d), vec2(1e-6)));
${e?`  let span = clamp(min(e.x, e.y), 0.0, 1.0);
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
${e?`  if (steps > 4) {
    var over = 0.0;
    for (var j = 1; j <= 6; j++) {
      let s = span * f32(j) / 6.0;
      let z = wa_texel(p0 + d * s).a;
      over += step(y0 - 0.02, (h0 + dh * s) * z) * step(z, 6e4);
    }
    if (over == 0.0) { steps = 0; }
  }
`:""}  for (var j = 1; j <= ${e?"steps":"16"}; j++) {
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
${e?`  var sure = 0.0;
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
  let edge = clamp((1.0 - max(abs(p.x), abs(p.y))) * 10.0, 0.0, 1.0);
  let q = o.xz + r.xz * (reach * hi * wr / c.w) - wa.bodies[b].xz;
  var top = wa.bodies[b].y - frame.camera_pos.y;
${e?`    let sw = u32(wa.bodies[b + 4u].w);
    let u = q + wa.bodies[b].xz - wa.bodies[sw].xz;
    let ud = length(vec3(q + wa.bodies[b].xz - frame.camera_pos.xz, top));
    top += swell_at(sw, u - swell_at(sw, u, ud).xy, ud).z;
`:u?"":`  for (var j = 4u; j < 8u; j++) {
    let w = wa.bodies[b + j];
    top += w.z * sin(dot(w.xy, q) + w.w);
  }
`}  let dry = clamp(((h0 + dh * hi) * s.a - top) * 50.0 + 1.0, 0.0, 1.0);
  ${e?"":"let "}sure = found * near * edge * dry * clamp(4.0 - 4.0 * wr / c.w, 0.0, 1.0);
  ${e?"":"let "}far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure));
${e?`  }
`:""}  let mid = a + vp * vec4(r * far, 0.0);
  let up = vp[1] * (2.0 * sl * far);
${e?"":`  let any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
`}  var sum = vec4(0.0);
  var all = 0.0;
  for (var j = 0; j < 4; j++) {
    let u = (f32(j) + jit) / 4.0;
    let t = 0.5513 * log(u / (1.0 - u));
    let v = mid + up * max(t, -0.5 * r.y / max(sl, 1e-5));
    let m2 = v.xy / max(v.w, 1e-6);
    let m = wa_texel(m2);
    let g = max(vy + sl * t, 0.0) + 1e-4;
    let k = g * step(w0, m.a) * step(m.a, 6e4) * step(1e-6, v.w) * clamp((1.0 - max(abs(m2.x), abs(m2.y))) * 10.0, 0.0, 1.0) * max(any, sure);
    sum += vec4(m.rgb * k, k);
    all += g;
  }
  return vec4(sum.rgb / max(sum.a, 1e-6), sum.a / all);
}`}
struct WaFrag { @location(0) c: vec4<f32>${a>0?`, @location(${a}) v: vec4<f32>`:""} }
@fragment
fn fs_water(i: WaOut) -> WaFrag {${a>0?`
  let dx = dpdx(i.${e?"r":"world.xz"});
  let dy = dpdy(i.${e?"r":"world.xz"});`:""}
  return WaFrag(wa_color(i)${a>0?", vec4(0.0, 0.0, -min(fract(wa.bodies[i.b].w) * length(vec4(dx, dy)) / max(abs(dx.x * dy.y - dx.y * dy.x), 1e-9), 100.0), 1.0)":""});
}
fn wa_color(i: WaOut) -> vec4<f32> {
  let at = wa.bodies[i.b];
  let k2 = wa.bodies[i.b + 2u];
  let k3 = wa.bodies[i.b + 3u];
${e?`  let sw = u32(wa.bodies[i.b + 4u].w);
  let how = wa.bodies[sw + 3u];
  let p = i.r + wa.bodies[sw].xz - at.xz;`:"  let p = i.world.xz - at.xz;"}
  let dx = dpdx(i.${e?"r":"world.xz"});
  let dy = dpdy(i.${e?"r":"world.xz"});
  var tilt = vec2(0.0);
  var lost = 0.0;
${e?`  var m = vec3(0.0);
  var kept = 0.0;
  let away = length(frame.camera_pos - i.world);
  for (var j = sw + 4u; j < sw + 16u; j++) {
    let w = wa.bodies[j];
    let k = length(w.xy);
    let near = 2.0 - away * k * ${de};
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
`:u?"":`  for (var j = 4u; j < 8u; j++) {
    let w = wa.bodies[i.b + j];
    let g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy));
    let f = exp(g * g * -0.125);
    tilt += w.xy * (w.z * f * cos(dot(w.xy, p) + w.w));
    lost += dot(w.xy, w.xy) * w.z * w.z * (1.0 - f * f);
  }
`}  let wide = 0.25 * (dot(dx, dx) + dot(dy, dy));
  for (var j = 8u; j < ${r&&e?14:16}u; j += ${r&&!e?4:2}u) {
    let m = wa.bodies[i.b + j];
    let a = wa.bodies[i.b + j + 1u];
${e?`    let amt = select(${r?"select(1.0, 2.0, j == 12u)":"1.0"}, clamp(1.0 - kept / max(a.w, 1e-12), 0.0, 1.0), j == 8u);
`:""}    let turn = mat2x2(m.x, -m.y, m.y, m.x);
    let s = (textureSampleGrad(wa_sea, wa_samp, turn * p - m.zw, turn * dx, turn * dy) - ${Be}) * ${e?"a.z * sqrt(amt)":r?`(a.z * ${Se})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    let u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    let q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${e?"amt * ":r?"2.0 * ":""}a.w * q / (q + ${Fe});${e?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${e?`  let white = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${We} * how.w * how.w + 1e-12)));
`:""}  let n = normalize(vec3(-tilt.x, 1.0, -tilt.y));
  let eye = frame.camera_pos - i.world;
  let len = length(eye);
  let V = eye / len;
  var R = reflect(-V, n);
  R.y = abs(R.y) + 1e-3;
  let N = normalize(V + R);
  let r2 = k3.w * k3.w;
  let rough = ${e?"mix(min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0), 1.0, white)":"min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0)"};
  let fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  let F = ${e?"(0.02 + 0.98 * fv * fv * fv * fv * fv) * (1.0 - white)":"0.02 + 0.98 * fv * fv * fv * fv * fv"};
  let expo = lighting.exposure_flags.x;
${t?`  let T = ${e?"(1.0 - white) * ":""}exp(-k2.rgb * ${Ae});
  let body = ${e?"mix(":""}k3.rgb * (vec3(1.0) - T)${e?`, vec3(${ce}), white)`:""};
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough), body * sh9_irradiance(N) / PI);
  let alpha = 1.0 - (1.0 - F) * dot(T, vec3(1.0 / 3.0));
  let c = mix(lit * expo / alpha, frame.fog_color.rgb, fog_share(i.world));
  return vec4(select(srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0))), c, HDR), alpha);
}`:`  let vp = frame.view_proj;
  let w0 = dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(i.world, 1.0));
  let per = len / w0;
  let behind = textureLoad(wa_scene, vec2<i32>(i.pos.xy), 0);
  let d0 = max(behind.a - w0, 0.0) * per;
  let bend = vec3(n.x, 0.0, n.z) * (-0.25 * k2.w * min(d0, 4.0) / w0);
  let off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  let seen = wa_under(clamp(i.pos.xy + off * wa_rect.xy * vec2(0.5, -0.5), vec2(0.5), wa_rect.xy - 0.5), behind, w0);
  let T = ${e?"(1.0 - white) * ":""}exp(-k2.rgb * (max(seen.a - w0, 0.0) * per));
  let body = ${e?"mix(":""}k3.rgb * (vec3(1.0) - T)${e?`, vec3(${ce}), white)`:""};
  let ign = fract(52.9829189 * fract(dot(i.pos.xy + f32(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715))));
  let hit = wa_mirror(i.b, i.world, R, w0, sqrt(0.5 * r2 * r2 + 0.25 * lost), max(V.y, 0.0), mix(0.5, 0.05 + 0.9 * ign, f32((frame.flags >> 3u) & 1u)));
  let sure = hit.a;
  let lit = pbr_light(i.world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough) * (1.0 - sure), body * sh9_irradiance(N) / PI);
  let past = T * (1.0 - F);
  let mirrored = F * sure;
  let own = mix(lit * expo, frame.fog_color.rgb * (1.0 - past - mirrored), fog_share(i.world));
  let c = own + seen.rgb * past + hit.rgb * mirrored;
  let shore = clamp(d0 * max(V.y, dot(V, n)) * 20.0, 0.0, 1.0);
  return vec4(mix(behind.rgb, c, shore), 1.0);
}`}
`,Ve=t=>`
@group(1) @binding(3) var wa_color: texture_2d<f32>;
@group(1) @binding(4) var wa_depth: texture_depth_${t?"multisampled_":""}2d;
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
`;function Ee(t,a,r,u,e){let i=t.device,c=GPUShaderStage.FRAGMENT,x=GPUShaderStage.VERTEX,z=i.createBuffer({label:"water",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=i.createBuffer({label:"water-rect",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),m=new Float32Array(4),q=new Uint32Array(16),$=new Uint32Array(16),k=0,S=!0,F=!1,V=t.main.samples===4,E={sampleType:"unfilterable-float"},M=[{binding:0,visibility:x|c,buffer:{type:"uniform"}},{binding:5,visibility:c,texture:{}},{binding:6,visibility:c,sampler:{}}],C=i.createBindGroupLayout({label:"water-plain",entries:M}),D=i.createBindGroupLayout({label:"water",entries:[...M,{binding:1,visibility:c,buffer:{type:"uniform"}},{binding:2,visibility:c,texture:E}]}),I=i.createBindGroupLayout({label:p,entries:[{binding:3,visibility:c,texture:E},{binding:4,visibility:c,texture:{sampleType:"depth",multisampled:V}}]}),H=i.createTexture({label:"water-sea",size:[N,N],mipLevelCount:se,format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),we=i.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:e?1:Ue}),X=[{binding:0,resource:{buffer:z}},{binding:5,resource:H.createView()},{binding:6,resource:we}],ve=i.createBindGroup({layout:C,entries:X}),me=()=>{let l=i.createShaderModule({label:"water-sea",code:Le});return i.createRenderPipelineAsync({label:"water-sea",layout:"auto",vertex:{module:l,entryPoint:"vs_sea"},fragment:{module:l,entryPoint:"fs_sea",targets:[{format:"rgba8unorm"}]}}).then(o=>{let s=i.createCommandEncoder({label:"water-sea"});for(let n=0;n<se;n++){let d=s.beginRenderPass({label:"water-sea",colorAttachments:[{view:H.createView({baseMipLevel:n,mipLevelCount:1}),loadOp:"clear",storeOp:"store"}]});d.setPipeline(o),d.draw(3,1,0,n),d.end()}i.queue.submit([s.finish()]),K=!0}).catch(L)},g=[],R=null,Y=!1,K=!1,L=l=>console.error("[weft/render-water] pipeline",l),O=(l,o,s,n=!1,d=!1)=>{let w=l+(s?2:0)+(n?4:d?8:0);g[w]=null;let y=i.createShaderModule({label:"water",code:a.code+Ne(s,r,e,n,d)}),f=s?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,b=o.targets(f,r>0?1<<r:0),B=r>0?b.slice(0,r+1).map((_,P)=>P===0||P===r?_:null):b.slice(0,1),h=i.createRenderPipelineAsync({label:"water",layout:i.createPipelineLayout({bindGroupLayouts:[a.layout,s?C:D]}),vertex:{module:y,entryPoint:"vs_water"},fragment:{module:y,entryPoint:"fs_water",targets:B,constants:{HDR:o.hdr?1:0}},primitive:{topology:"triangle-strip"},depthStencil:{format:o.depthFormat,depthWriteEnabled:!0,depthCompare:o.depthCompare},multisample:{count:o.samples}}).then(_=>{g[w]=_},L);if(s||n||d||Y)return h;Y=!0;let j=i.createShaderModule({label:p,code:a.code+Ve(V)});return Promise.all([h,i.createRenderPipelineAsync({label:p,layout:i.createPipelineLayout({bindGroupLayouts:[a.layout,I]}),vertex:{module:j,entryPoint:"vs_wscene"},fragment:{module:j,entryPoint:"fs_wscene",targets:[{format:"rgba16float"}]}}).then(_=>{R=_},L)]).then(()=>{})},Q=!0,Z=l=>{let o=O(t.mode,t.main,l);return Q&&(Q=!1,o=Promise.all([o,me()]).then(()=>{}),t.addVariant(s=>O(t.mode^1,s.main,!s.main.hdr))),o},fe=l=>{let o=g[l?t.mode+2:t.mode];return o===void 0&&Z(l),o&&!S&&g[(l?6:4)+t.mode]===void 0&&O(t.mode,t.main,l,!0),o&&F&&g[(l?10:8)+t.mode]===void 0&&O(t.mode,t.main,l,!1,!0),!!o&&K&&(l||R!==null)},J=-1,ee=-1,te=null,ae=null,xe=l=>{if(l.epoch!==J)te=i.createBindGroup({layout:I,entries:[{binding:3,resource:l.view("main-out")},{binding:4,resource:l.view("depth")}]}),ae=i.createBindGroup({layout:D,entries:[...X,{binding:1,resource:{buffer:v}},{binding:2,resource:l.view(p)}]});else if(l.scaleEpoch===ee)return;J=l.epoch,ee=l.scaleEpoch,m[0]=l.rectW(p),m[1]=l.rectH(p),i.queue.writeBuffer(v,0,m)},re={view:void 0,loadOp:"clear",storeOp:"store"},ye={label:p,colorAttachments:[re]},le={name:p,reads:["main-out","depth"],writes:[p],encode(l,o){xe(o),re.view=o.view(p);let s=l.beginRenderPass(ye);o.viewport(s,le.index),s.setPipeline(R),s.setBindGroup(0,a.group()),s.setBindGroup(1,te),s.draw(3),s.end()}},T={view:void 0,loadOp:"load",storeOp:"store"},G={view:void 0,loadOp:"load",storeOp:"store"},W={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},U=[T];if(r>0){for(;U.length<r;)U.push(null);U.push(G)}let be={label:"water",colorAttachments:U,depthStencilAttachment:W},A=r>0?["main-color","depth","out:velocity"]:["main-color","depth"],ie=l=>{let o={name:"water",reads:l?A:[...A,p],writes:A,encode(s,n){let d=o.index;T.view=n.view("main-color"),T.storeOp=n.storeOp(d,0),T.resolveTarget=n.resolveTarget(d,0),W.view=n.view("depth"),W.depthStoreOp=n.storeOp(d,1),r>0&&(G.view=n.view("out:velocity"),G.storeOp=n.storeOp(d,2),G.resolveTarget=n.resolveTarget(d,2));let w=s.beginRenderPass(be);n.viewport(w,d);let y=l?t.mode+2:t.mode,f=(S?null:g[y+4])??g[y],b=g[y+8],B=null;w.setBindGroup(0,a.group()),w.setBindGroup(1,l?ve:ae);for(let h=0;h<k;h++){let j=b&&$[h]>0,_=j?$[h]:q[h],P=j?b:f;P!==B&&w.setPipeline(B=P),w.draw(2*_+2,_,0,h<<(j?10:8))}w.end()}};return o},he=new Oe(t.graph,le,ie(!1),ie(!0),fe,u);return{start:Z,frame:(l,o)=>he.frame(l,o),upload(l,o,s,n,d){i.queue.writeBuffer(z,o,d.u8,s,n),k=Math.min(d.f32[s>>>2],16),S=d.f32[(s>>>2)+2]!==0;let w=d.f32,y=s+16>>>2;F=!1;for(let f=0;f<k;f++){let b=y+f*(je>>>2);q[f]=w[b+3],$[f]=w[b+19]>=16?w[y+w[b+19]*4+3]:0,$[f]>0&&(F=!0)}}}}function He(t){let a=t.render.seam,r=t.render.ext;if(!a||!r||r.water)return;a.kind==="webgpu"?a.graph.declareTarget("depth",{format:a.depthTarget,sampled:!0,samples:a.main.samples}):a.graph.declareTarget("depth-copy",{format:a.depthTarget,sampled:!0,copyOf:"depth"});let u=t.options?.water==="start",e=(v,m)=>t.report?.("render-water",{active:v,plain:m}),i=t.core?new Uint32Array(t.core.buffer,_e.addr+ge.runtimeCaps,8)[4]&255:0,c=i===1||i===2,x=null,z=()=>{};if(r.water={lit(v){let m=r.taa?.velocity??0;x=a.kind==="webgpu"?Ee(a,v,m,e,c):null(a,v,m,e,c),u&&x.start(!a.main.hdr).then(z)},frame(v,m){x?.frame(qe(v),m||!a.main.hdr)}},r.post??={want(){},flags(){r.water.frame(a.frame,!0)}},(r.targets??=[])[ue]={cap:8208,unit:16,dstUnit:16,block:1,upload:(v,m,q,$,k)=>x?.upload(v,m,q,$,k)},e(!1,!1),u)return new Promise(v=>{z=v})}export{He as installWorker};
