var he={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},lt=class{constructor(e,t,r){this.u32=e,this.word=t,this.ids=r}bytes=0;#e=[];#r=0;#a=!1;add(e,t){(this.u32[this.word>>>2]&256)===0&&this.#i(t),this.#e.push({id:e,e:t}),this.#a=!0}remove(e){let t=this.#e.findIndex(r=>r.e===e);t>=0&&this.#e.splice(t,1),this.#t(e)}hold(e){if(!(e.held||e.failed))try{this.#i(e)}catch(t){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",t)}}#i(e){if(!e.held){try{e.fill()}catch(t){throw e.drop(),t}e.held=!0,this.bytes+=e.poolBytes}}#t(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#r&&!this.#a)return;this.#r=e,this.#a=!1;let t=e&255,r=this.ids>>>2,s=!1;for(let{id:a,e:o}of this.#e){let n=!1;for(let p=0;p<t;p++)this.u32[r+p]===a&&(n=!0);if(n)this.#t(o),o.failed=!1;else if(!o.held&&!o.failed){if(s||(e&256)!==0){this.#a=!0;continue}this.hold(o),s=!0}}}},ie=`
struct FluidRow {
  @align(16) origin_alpha: vec4<f32>,
  @align(4) gpu_id: u32,
  @align(4) slot: u32,
  @align(4) epoch: u32,
  @align(4) flags: u32,
  @align(8) shift: vec2<f32>,
  @align(8) carry: vec2<f32>,
}

`,le=`
struct FluidParams {
  @align(16) cells: vec4<f32>,
  @align(16) cell: vec4<f32>,
  @align(16) force: vec4<f32>,
  @align(16) sheet: vec4<f32>,
}

`,st=`
struct FluidRow {
  vec4 origin_alpha; // offset 0
  uint gpu_id; // offset 16
  uint slot; // offset 20
  uint epoch; // offset 24
  uint flags; // offset 28
  vec2 shift; // offset 32
  vec2 carry; // offset 40
}; // size 48

`,ot=`
struct FluidParams {
  vec4 cells; // offset 0
  vec4 cell; // offset 16
  vec4 force; // offset 32
  vec4 sheet; // offset 48
}; // size 64

`,Ae=(e,t,r)=>`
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
`,nt=`
fn fog_share(p: vec3<f32>) -> f32 {${Ae("let ","let ",(e,t,r)=>`select(${t}, ${e}, ${r})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Jt=`
float fog_share(vec3 p) {${Ae("float ","vec3 ",(e,t,r)=>`${r} ? ${e} : ${t}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,ft=`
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
`,ct=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,Te=`@group(2) @binding(0) var scene_depth: texture_depth_2d;
fn scene_depth_at(q: vec2<i32>) -> f32 { return textureLoad(scene_depth, q, 0); }
`,dt=e=>e.replace("texture_depth_2d","texture_depth_multisampled_2d"),w=1,B=2,E=4,N=8,be={body:{tex:"",kinds:0,row:!1,blend:2},mask:{tex:"M",kinds:0,row:!1,blend:2},vsplat:{tex:"",kinds:0,row:!1,blend:1},dsplat:{tex:"",kinds:0,row:!1,blend:1},curl:{tex:"V",kinds:w,row:!1,blend:0},vort:{tex:"VWD",kinds:0,row:!1,blend:0},div:{tex:"V",kinds:w|B,row:!1,blend:0},jacobi0:{tex:"QB",kinds:w|B,row:!0,blend:0},jacobi:{tex:"QB",kinds:w|B,row:!1,blend:0},grad:{tex:"VQ",kinds:w|B,row:!1,blend:0},hsplat:{tex:"",kinds:0,row:!1,blend:1},hbody:{tex:"",kinds:0,row:!1,blend:1},wave:{tex:"H",kinds:w|E,row:!0,blend:0},advv:{tex:"V",kinds:w,row:!0,blend:0},advd:{tex:"VD",kinds:w|E,row:!0,blend:0}},J=e=>be[e],Ee=(e,t)=>be[e].tex+((e==="div"||e==="grad")&&t&B?"O":(e==="advd"||e==="wave")&&t&E?"M":""),ae=e=>we(e)||e==="vsplat"||e==="dsplat"||e==="hsplat",we=e=>e==="body"||e==="hbody",pt=e=>e==="jacobi0"||e==="jacobi",He=(e,t,r,s)=>{let a=r==="x"?"y":"z",o=r==="x"?"-1, 0":"0, -1";return e&B?`mix(mix(${s}, at(O, ${t}, ${o}).${a}, at(O, ${t}, ${o}).x), at(O, ${t}, 0, 0).${a}, at(O, ${t}, 0, 0).x)`:s},ut=e=>{let t=(r,s)=>He(e,r,s,`at(V, ${r}, 0, 0).${s}`);return(e&w?`
  vec2 a = max(p, vec2(1.5));
  vec2 b = min(p + 1.0, P.cells.xy - 0.5);
  float l = ${t("vec2(a.x, p.y)","x")};
  float r = ${t("vec2(b.x, p.y)","x")};
  float d = ${t("vec2(p.x, a.y)","y")};
  float u = ${t("vec2(p.x, b.y)","y")};`:`
  vec2 b = min(p + 1.0, P.cells.xy - 0.5);
  float l = pick(p.x < 1.0, 0.0, ${t("p","x")});
  float r = pick(p.x > P.cells.x - 1.0, 0.0, ${t("vec2(b.x, p.y)","x")});
  float d = pick(p.y < 1.0, 0.0, ${t("p","y")});
  float u = pick(p.y > P.cells.y - 1.0, 0.0, ${t("vec2(p.x, b.y)","y")});`)+(e&B?`
  float f = 1.0 - at(O, p, 0, 0).x;
  float s = at(O, p, -1, 0).x + 2.0 * at(O, p, 1, 0).x + 4.0 * at(O, p, 0, -1).x + 8.0 * at(O, p, 0, 1).x;
  return vec4((r - l + u - d) * f, s * f, 0.0, 0.0);`:`
  return vec4(r - l + u - d, 0.0, 0.0, 0.0);`)},Se=(e,t)=>{let r=(s,a)=>t?`at(Q, clamp(p + vec2(${s}.0, ${a}.0), vec2(0.5), w.zw - 0.5) + row.carry, 0, 0).x`:`at(Q, p, ${s}, ${a}).x`;return`
  float m = ${r(0,0)};
  vec4 n = vec4(${r(-1,0)}, ${r(1,0)}, ${r(0,-1)}, ${r(0,1)})${e&w?" * vec4(step(1.0, p.x), step(p.x, w.z - 1.0), step(1.0, p.y), step(p.y, w.w - 1.0))":""};${e&B?`
  vec4 b = step(vec4(0.5), fract(at(B, p, 0, 0).y * vec4(0.5, 0.25, 0.125, 0.0625)));
  float s = dot(mix(n, vec4(m), b), vec4(1.0));`:`
  float s = n.x + n.y + n.z + n.w;`}
  return vec4(m * w.y * (1.0 - w.x) + w.x * 0.25 * (s * w.y - at(B, p, 0, 0).x), 0.0, 0.0, 0.0);`},vt=e=>{let t=(r,s)=>He(e,r,s,`at(V, ${r}, 0, 0).${s} - at(Q, ${r}, 0, 0).x + at(Q, ${r}, ${s==="x"?"-1, 0":"0, -1"}).x`);return e&w?`
  vec2 a = max(p, vec2(1.5));
  return vec4(${t("vec2(a.x, p.y)","x")}, ${t("vec2(p.x, a.y)","y")}, 0.0, 0.0);`:`
  return vec4(pick(p.x < 1.0, 0.0, ${t("p","x")}), pick(p.y < 1.0, 0.0, ${t("p","y")}), 0.0, 0.0);`},gt=e=>`
  vec2 h = p + row.shift;
  vec2 c = at(V, h, 0, 0).xy;
  vec2 j = ${e&w?"vec2(1.0)":"step(h, P.cells.xy - 1.0)"};
  float y = 0.25 * (c.y + at(V, h, -1, 0).y + j.y * (at(V, h, 0, 1).y + at(V, h, -1, 1).y));
  float x = 0.25 * (c.x + at(V, h, 0, -1).x + j.x * (at(V, h, 1, 0).x + at(V, h, 1, -1).x));
  float k = P.cell.y / P.cell.x;
  vec2 a = h - k * vec2(c.x, y);
  vec2 b = h - k * vec2(x, c.y);
  vec2 o = vec2(lod(V, a / P.cells.xy).x, lod(V, b / P.cells.xy).y) * inside(h / P.cells.xy)${e&w?"":" * clamp(P.cells.xy + 0.5 - vec2(a.x, b.y), vec2(0.0), vec2(1.0))"};
  return vec4(clamp(o * P.cell.z, vec2(-1000.0), vec2(1000.0)), 0.0, 0.0);`,xt=e=>`
  vec2 q = p / P.cells.zw + row.shift / P.cells.xy;
  vec2 g = 0.5 / P.cells.xy;
  vec2 v = vec2(lod(V, q + vec2(g.x, 0.0)).x, lod(V, q + vec2(0.0, g.y)).y)${e&w?"":" * min((1.0 - q) * P.cells.xy, vec2(1.0))"};
  vec2 o = q - v * P.cell.y / P.force.zw;
  float f = P.cell.w * inside(q)${e&w?" * inside(o)":""}${e&E?" * (1.0 - at(M, p * P.cells.xy / P.cells.zw, 0, 0).x)":""};
  return clamp(lod(D, o) * f, vec4(0.0), vec4(1000.0));`,mt=e=>`
  vec2 q = p + row.shift;
  vec2 c = at(H, q, 0, 0).xy;
  vec4 n = vec4(at(H, q, -1, 0).x, at(H, q, 1, 0).x, at(H, q, 0, -1).x, at(H, q, 0, 1).x);${e&E?`
  vec4 b = vec4(at(M, p, -1, 0).x, at(M, p, 1, 0).x, at(M, p, 0, -1).x, at(M, p, 0, 1).x);
  float s = dot(mix(n, vec4(c.x), b), vec4(1.0));`:`
  float s = dot(n, vec4(1.0));`}${e&w?`
  vec2 e = min(p, P.cells.xy - p);
  float g = clamp(1.0 - min(e.x, e.y) * 0.125, 0.0, 1.0);
  float f = inside(q / P.cells.xy) * (1.0 - 0.25 * g * g);`:`
  float f = inside(q / P.cells.xy);`}
  float a = (c.y + (s - 4.0 * c.x) * P.force.x) * P.cell.z;
  vec2 o = vec2((c.x + a) * P.cell.w, a);
  return vec4(${e&E?"mix(o, vec2(dot(n, 1.0 - b) / max(4.0 - dot(b, vec4(1.0)), 1.0), 0.0), at(M, p, 0, 0).x)":"o"} * f, 0.0, 0.0);`,yt={body:`
  vec2 c = p * P.cell.x - s.xy;
  return vec4(1.0, v.xy, 1.0 - step(s.z * s.z, dot(c, c)));`,mask:`
  return vec4(1.0, 0.0, 0.0, at(M, p, 0, 0).x);`,vsplat:`
  vec2 c = p * P.cell.x - s.xy;
  vec2 l = c - 0.5 * P.cell.x;
  vec2 q = max(1.0 - vec2(l.x * l.x + c.y * c.y, c.x * c.x + l.y * l.y) / (s.z * s.z), vec2(0.0));
  return vec4(q * q * v.xy, 0.0, 0.0);`,dsplat:`
  vec2 c = p * P.force.zw / P.cells.zw - s.xy;
  float q = max(1.0 - dot(c, c) / (s.z * s.z), 0.0);
  return q * q * v;`,curl:e=>`
  vec4 c = at(V, p, 0, 0);
  return vec4((c.y - at(V, p, -1, 0).y - c.x + at(V, p, 0, -1).x) / P.cell.x${e&w?" * step(1.0, p.x) * step(1.0, p.y)":""}, 0.0, 0.0, 0.0);`,vort:`
  float c = at(W, p, 0, 0).x;
  vec2 j = step(p, P.cells.xy - 1.0);
  float r = at(W, p, 1, 0).x * j.x;
  float t = at(W, p, 0, 1).x * j.y;
  float m = abs(c);
  float d = abs(r);
  float u = abs(t);
  float n = abs(at(W, p, 1, 1).x) * j.x * j.y;
  vec2 g = vec2(0.25 * (d + n - abs(at(W, p, -1, 0).x) - abs(at(W, p, -1, 1).x) * j.y), u - m);
  vec2 k = vec2(d - m, 0.25 * (u + n - abs(at(W, p, 0, -1).x) - abs(at(W, p, 1, -1).x) * j.x));
  float e = P.cell.y * P.force.x * P.cell.x;
  float a = lod(D, vec2(p.x, p.y - 0.5) / P.cells.xy).a;
  vec2 f = e * vec2(g.y * 0.5 * (c + t) / (length(g) + 0.01), -k.x * 0.5 * (c + r) / (length(k) + 0.01));
  return vec4(clamp(at(V, p, 0, 0).xy + f + vec2(0.0, P.cell.y * P.force.y * a), vec2(-1000.0), vec2(1000.0)), 0.0, 0.0);`,hsplat:`
  vec2 c = p * P.cell.x - s.xy;
  float q = max(1.0 - dot(c, c) / (s.z * s.z), 0.0);
  return vec4(0.0, q * q * v.z * P.cell.y, 0.0, 0.0);`,hbody:`
  vec2 c = p * P.cell.x - s.xy;
  return vec4(max(1.0 - dot(c, c) / (s.z * s.z), 0.0) * dot(v.xy, c) / s.z * P.cell.y, 0.0, 0.0, 0.0);`,wave:mt,div:ut,jacobi0:e=>Se(e,!0),jacobi:e=>Se(e,!1),grad:vt,advv:gt,advd:xt},ht=(e,t)=>{let r=yt[e];return typeof r=="string"?r:r(t)},A=e=>e.replace(/^( *)(?:float|vec[234]) (\w+) = /gm,"$1let $2 = "),Ne=`fn pick(c: bool, a: f32, b: f32) -> f32 { return select(b, a, c); }
`,bt=`{ return step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0); }
`,wt=`fn inside(q: vec2<f32>) -> f32 ${bt}`,$t=`@group(0) @binding(1) var smp: sampler;
fn at(t: texture_2d<f32>, p: vec2<f32>, x: i32, y: i32) -> vec4<f32> { return textureLoad(t, clamp(vec2<i32>(p) + vec2<i32>(x, y), vec2<i32>(0), vec2<i32>(textureDimensions(t)) - 1), 0); }
fn lod(t: texture_2d<f32>, q: vec2<f32>) -> vec4<f32> { return textureSampleLevel(t, smp, q, 0.0); }
${Ne}${wt}`,_t=e=>`struct Vo { @builtin(position) f: vec4<f32>, @location(0) @interpolate(flat) s: vec4<f32>, @location(1) @interpolate(flat) v: vec4<f32> }
@vertex fn vs(@builtin(vertex_index) i: u32, @location(0) i0: vec4<f32>, @location(1) i1: vec4<f32>, @location(2) i2: vec4<f32>) -> Vo {
  let c = vec2<f32>(f32(i & 1u), f32(i >> 1u)) * 2.0 - 1.0;
  let q = (i0.xy + c * (i0.z + P.cell.x)) / P.force.zw * 2.0 - 1.0;
  return Vo(select(vec4<f32>(2.0, 2.0, 2.0, 1.0), vec4<f32>(q.x, -q.y, 0.0, 1.0), i0.w == P.sheet.x${we(e)?" + 0.5":""}), i0, ${e==="dsplat"?"i2":"i1"});
}
@fragment fn fs(i: Vo) -> @location(0) vec4<f32> { return run(i.f.xy, i.s, i.v); }
`,Pt=`@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4<f32>(select(-1.0, 3.0, i == 1u), select(-1.0, 3.0, i == 2u), 0.0, 1.0); }
@fragment fn fs(@builtin(position) f: vec4<f32>) -> @location(0) vec4<f32> {
  let b = bitcast<vec4<u32>>(clamp(run(f.xy), vec4<f32>(-6e4), vec4<f32>(6e4)));
  return bitcast<vec4<f32>>((b + 0xFFFu + ((b >> vec4<u32>(13u)) & vec4<u32>(1u))) & vec4<u32>(0xFFFFE000u));
}
`,kt=(e,t)=>(pt(e)?`@group(0) @binding(0) var<uniform> w: vec4<f32>;
`:`${le}@group(0) @binding(0) var<uniform> P: FluidParams;
`)+(be[e].row?`${ie}@group(0) @binding(6) var<uniform> row: FluidRow;
`:"")+$t+[...Ee(e,t)].map((r,s)=>`@group(0) @binding(${s+2}) var ${r}: texture_2d<f32>;
`).join("")+`fn run(p: vec2<f32>${ae(e)?", s: vec4<f32>, v: vec4<f32>":""}) -> vec4<f32> {${A(ht(e,t))}
}
`+(ae(e)?_t(e):Pt),qt=`{
  vec3 o = p - flow_r.origin_alpha.xyz;
  vec2 q = mix(o.xz, o.xy, flow_p.sheet.y) / flow_p.force.zw;
  vec2 g = 0.5 / flow_p.cells.xy;
  vec2 w = clamp((1.0 - q) * flow_p.cells.xy, vec2(0.0), vec2(1.0));
  vec2 u = vec2(flow_at(q + vec2(g.x, 0.0)).x, flow_at(q + vec2(0.0, g.y)).y) * mix(vec2(1.0), w, flow_p.sheet.z);
  vec2 s = step(vec2(0.0), q) * step(q, vec2(1.0));
  float n = lift * length(u);
  return vec4(u.x, mix(n, u.y, flow_p.sheet.y), mix(u.y, n, flow_p.sheet.y), s.x * s.y * flow_p.sheet.x);
}
`,zt=e=>`${le}${ie}@group(${e}) @binding(0) var<uniform> flow_p: FluidParams;
@group(${e}) @binding(1) var<uniform> flow_r: FluidRow;
@group(${e}) @binding(2) var flow_s: sampler;
@group(${e}) @binding(3) var flow_v: texture_2d<f32>;
fn flow_at(q: vec2<f32>) -> vec4<f32> { return textureSampleLevel(flow_v, flow_s, q, 0.0); }
fn fluid_at(p: vec3<f32>, lift: f32) -> vec4<f32> ${A(qt)}`,Bt=`
  vec4 a = vec4(frame.view_proj[0][2], frame.view_proj[1][2], frame.view_proj[2][2], frame.view_proj[3][2]);
  vec4 b = vec4(frame.view_proj[0][3], frame.view_proj[1][3], frame.view_proj[2][3], frame.view_proj[3][3]);
  float n = dot(b.xyz, b.xyz);
  float k = dot(a.xyz, b.xyz) / max(n, 1e-12);
  float g = a.w - k * b.w;
  float q = pick(n < 1e-12, (z - d) / max(length(a.xyz), 1e-12), g / (d - k) - g / (z - k));
  return pick(d <= 0.0, 1.0, clamp(q / P.sheet.w, 0.0, 1.0));`,Vt=(e,t)=>`
  vec2 q = uv + row.shift / P.cells.xy;
  vec4 dye = mix(${e} * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0), ${t}, row.origin_alpha.w);`,Ut=`
  float a = (1.0 - exp(-dye.a)) * P.sheet.z * near;
  vec3 c = mix(dye.rgb / max(dye.a, 1e-6), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,Qe=e=>`{
  vec2 e = 1.0 / P.cells.xy;
  float x = ripple_h(q + vec2(e.x, 0.0)) - ripple_h(q - vec2(e.x, 0.0));
  float y = ripple_h(q + vec2(0.0, e.y)) - ripple_h(q - vec2(0.0, e.y));
  vec2 k = clamp(q, vec2(0.0), vec2(1.0));
  return vec2(x, y) * (0.5 / P.cell.x * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0) * (1.0 - at(${e}, k * P.cells.xy, 0, 0).x));
}
`,We="dot(lod(H, q).xy, vec2(1.0, row.origin_alpha.w - 1.0))",Ft=(e,t)=>`#define at(t, p, x, y) texelFetch(t, clamp(ivec2(p), ivec2(0), textureSize(t, 0) - 1), 0)
float ripple_h(vec2 q) { return ${We.replace("lod(H, q)",`textureLod(${e}, q, 0.0)`)}; }
vec2 ripple_slope(vec2 q) ${Qe(t)}`,Ce=(e,t,r)=>`fn at(t: texture_2d<f32>, p: vec2<f32>, x: i32, y: i32) -> vec4<f32> { return textureLoad(t, clamp(vec2<i32>(p), vec2<i32>(0), vec2<i32>(textureDimensions(t)) - 1), 0); }
fn ripple_h(q: vec2<f32>) -> f32 { return ${We.replace("lod(H, q)",`textureSampleLevel(${e}, ${r}, q, 0.0)`)}; }
fn ripple_slope(q: vec2<f32>) -> vec2<f32> ${A(Qe(t))}`,Ie="dot(g, vec2(0.6, 0.8 - 1.6 * P.sheet.y)) * P.sheet.z",Dt=`
  float s = ${Ie};
  float a = min(abs(s), 1.0) * near;
  vec3 c = mix(vec3(step(0.0, s)), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,Gt=(e,t)=>{let r=t?"v.wet":"v_wet",s=c=>t?A(c):c,a=e[1].split(`
`)[2].trim(),o=(c,y)=>`  {${e[1].replace(/ at = [^\n]*/,` at = ${y};`).replace(/(d[pF]d[xy])\(at\)/g,"$1(wa)")}  ${c} = t;
  }
`,n=`
  ${e[1].split(`
`)[1].trim().replace(" at = "," wa = ")}
  ${a}
`+s(`  vec2 g = ripple_slope((${r}.xy - row.origin_alpha.xy) / P.force.zw);
  vec2 w = wa + g * P.force.y * ${r}.zw;
  vec2 i = step(r.xy, w) * step(w, r.zw - 0.001);
`)+(t?`  var own: vec4<f32>;
  var moved: vec4<f32>;
`:`  vec4 own, moved;
`)+o("own","wa")+o("moved","mix(wa, w, i.x * i.y)")+s(`  float glint = ${Ie};
  vec4 t = vec4(mix(mix(own.rgb, moved.rgb, step(own.a, moved.a + 0.004)), vec3(step(0.0, glint)), min(abs(glint), 1.0)), own.a);
`),p="uv.zy - uv.xw) * 65535.0 / ";return t?[`${e[0]}${le}${ie}@group(2) @binding(0) var<uniform> P: FluidParams;
@group(2) @binding(1) var<uniform> row: FluidRow;
@group(2) @binding(2) var wet_s: sampler;
@group(2) @binding(3) var wet_h: texture_2d<f32>;
@group(2) @binding(4) var wet_m: texture_2d<f32>;
${Ce("wet_h","wet_m","wet_s")}`,n,", @location(3) wet: vec4<f32>",`v.wet = vec4<f32>(o.xy + ax.xy * c.x + ax.zw * c.y, (${p}ax.xw);`]:[`${e[0]}${ot}${st}layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
uniform highp sampler2D wet_h;
uniform sampler2D wet_m;
in vec4 v_wet;
${Ft("wet_h","wet_m")}`,n,"out vec4 v_wet;",`v_wet = vec4(o.xy + a_ax.xy * c.x + a_ax.zw * c.y, (${p.replace(/uv/g,"a_uv")}a_ax.xw);`]},Ot="  return srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)));",Mt="  return c;",Tt=(e,t,r,s,a)=>`${e}${le}${ie}
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var<uniform> P: FluidParams;
@group(1) @binding(1) var<uniform> row: FluidRow;
@group(1) @binding(2) var smp: sampler;
@group(1) @binding(3) var D0: texture_2d<f32>;
@group(1) @binding(4) var D1: texture_2d<f32>;
${r?`${Ne}${s>1?dt(Te):Te}fn near_share(z: f32, d: f32) -> f32 {${A(Bt)}
}
`:""}${nt}${t?"":ft+ct}
fn out_rgb(c: vec3<f32>) -> vec3<f32> {
${t?Mt:Ot}
}
${a?`${Ce("D0","D1","smp")}fn sheet(g: vec2<f32>, p: vec3<f32>, near: f32) -> vec4<f32> {${A(Dt)}`:`fn sheet(dye: vec4<f32>, p: vec3<f32>, near: f32) -> vec4<f32> {${A(Ut)}`}
}
struct Vo { @builtin(position) f: vec4<f32>, @location(0) uv: vec2<f32>, @location(1) p: vec3<f32> }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Vo {
  let uv = vec2<f32>(f32(i & 1u), f32(i >> 1u));
  let q = uv * P.force.zw;
  let p = row.origin_alpha.xyz + select(vec3<f32>(q.x, 0.0, q.y), vec3<f32>(q, 0.0), P.sheet.y > 0.5);
  return Vo(frame.view_proj * vec4<f32>(p, 1.0), uv, p);
}
@fragment fn fs(v: Vo) -> @location(0) vec4<f32> {
  let uv = v.uv;${a?"":A(Vt("textureSampleLevel(D0, smp, q, 0.0)","textureSampleLevel(D1, smp, uv, 0.0)"))}
  return sheet(${a?"ripple_slope(uv)":"dye"}, v.p, ${r?"near_share(v.f.z, scene_depth_at(vec2<i32>(v.f.xy)))":"1.0"});
}
`,St=1/60,Lt=.95,k=8,F=256;function jt(e){let t=new DataView(e.buffer,e.byteOffset,e.byteLength),r=8;if(e.byteLength<r+68||t.getUint16(0,!0)!==19799||t.getUint16(2,!0)!==1||t.getUint32(4,!0)!==e.byteLength)return null;let s=O=>t.getUint32(r+O,!0),a=O=>t.getFloat32(r+O,!0),o=s(20),n=[s(4),s(8)],p=[s(12),s(16)],c=s(24),y=a(32),h=a(36),q=s(0),V=(q&8)!==0,x=s(64),$=n[0]*n[1],j=68+4*o;if(e.byteLength!==r+j+(q&4?$/8:0)||q>15||q&4&&$%32||x>32||(V?o!==0:o<1)||o>40||c<1||c>4||!(y>0)||!(h>0))return null;for(let O of[...n,...p])if(O<1||O>1024)return null;let U=new Float32Array(64/4);U.set([...n,...p,y/n[0],St,a(40),a(44),a(48),a(52),y,h,0,q&1,a(56),a(60)]);let S=Float32Array.from({length:o},(O,Q)=>a(68+4*Q));if(![...U,...S].every(Number.isFinite))return null;let R=q&4?Uint8Array.from({length:$},(O,Q)=>(t.getUint32(r+j+(Q>>5)*4,!0)>>>(Q&31)&1)*255):null;return{kind:(q&2?w:0)|(!V&&(R||x)?B:0)|(R?E:0)|(V?N:0),bodies:x>0,mask:R,grid:n,dye:p,n:o,instances:c,soft:a(60)>0,params:U,weights:S}}var Rt=(e,t,r)=>{let s=new Float32Array(e.params);return s[12]=t*4+r,s},Le=e=>{let t=e?new Float32Array(e.params):new Float32Array(16).fill(1);return t[12]=e?1:0,t[14]=e&&e.kind&w?0:1,t},je=e=>{let t=e.grid[0]*e.grid[1];return e.kind&N?e.instances*t*8+(e.mask?t:0):e.instances*(t*(16+(e.kind&B?2:0)+(e.bodies?8:0))+16*e.dye[0]*e.dye[1])+(e.mask?t:0)},At=e=>e.kind&N?["H0","H1"]:["V0","V1","Q0","Q1","D0","D1","W","B",...e.bodies?["O"]:[]],Et=e=>e.kind&N?["H0"]:["V0","Q0","D0"],Ht=(e,t)=>e.kind&N?[t?"H1":"H0","M"]:t?["D0","D1"]:["D1","D0"];function Nt(e,t,r=0,s=!1){let a=x=>x&1?"V1":"V0",o=x=>x&1?"Q1":"Q0",n=x=>x&1?"D1":"D0",p=e*t,c=(x,$,j=[],U=-1,S=0)=>({pass:x,to:$,from:j,it:U,when:S}),y=x=>x&1?"H1":"H0",h=r&E?["M"]:[];if(r&N)return[c("hsplat",y(e),[],-1,2),...s?[c("hbody",y(e))]:[],c("wave",y(e+1),[y(e),...h])];let q=r&B?[s?"O":"M"]:[],V=h;return[...s?[c("body","O",[],-1,1),...V.map(x=>c("mask","O",[x],-1,1))]:[],c("vsplat",a(e),[],-1,2),c("dsplat",n(e),[],-1,2),c("curl","W",[a(e)]),c("vort",a(e+1),[a(e),"W",n(e)]),c("div","B",[a(e+1),...q]),...Array.from({length:t},(x,$)=>c($?"jacobi":"jacobi0",o(p+$+1),[o(p+$),"B"],$)),c("grad",a(e),[a(e+1),o(p+t),...q]),c("advv",a(e+1),[a(e)]),c("advd",n(e+1),[a(e),n(e),...V])]}function Qt(e,t,r,s){let a=r.field;for(let o=0;o<3;o++)s[o]=e.rowF(t,0+4*o);s[3]=1,s[4]=a[10],s[5]=a[11],s[6]=a[13],s[7]=r.ripple?1:0,s[8]=a[0],s[9]=a[1],s[10]=a[14],s[11]=a[4]}var Wt=class{constructor(e,t,r){this.off=t,this.stats=r,this.u8=new Uint8Array(e.buffer),this.#e=new Uint32Array(e.buffer),this.#r=new Float32Array(e.buffer),this.#a=this.#t(0)}u8;#e;#r;#a;#i=!1;#t(e){return this.#e[this.off+e>>>2]}rowF(e,t){return this.#r[this.off+F*(1+e)+t>>>2]}row(e,t){return this.#e[this.off+F*(1+e)+t>>>2]}awake(e){return this.row(e,16)!==0&&(this.row(e,28)&1)!==0}sheet(e){return this.awake(e)&&(this.row(e,28)&4)===0}carries(e){return this.row(e,16)!==0&&(this.row(e,28)&2)!==0}painted(){for(let e=0;e<k;e++)if(this.carries(e)&&(this.row(e,28)&8)!==0)return e;return k}begin(){let e=this.stats,t=this.#t(0);e.steps=e.passes=e.draws=e.splats=e.bodies=e.uploaded=e.skipped=e.awake=0,this.#i=!1;for(let r=0;r<k;r++)this.awake(r)&&e.awake++;return t===this.#a?0:(this.#a=t,e.splats=Math.min(this.#t(8),1024),e.bodies=Math.min(this.#t(16),1280-e.splats),e.uploaded=this.recordBytes,e.totalSteps+=e.steps=Math.min(this.#t(4),2),e.steps)}rests(){return new lt(this.#e,this.off+24,this.off+32)}get splatsAt(){return this.off+2304}get recordBytes(){return(this.stats.splats+this.stats.bodies)*48}get rowsDue(){return this.#i?!1:(this.stats.uploaded+=k*F,this.#i=!0)}nearest(e,t,r,s){let a=1/0,o=k;for(let n=0;n<k;n++){let p=this.carries(n)?s(n):void 0;if(p===void 0||p.ripple)continue;let c=this.off+F*(1+n)+0>>>2,y=p.field,h=y[13]>0,q=e-this.#r[c],V=t-this.#r[c+1],x=r-this.#r[c+2],$=h?V:x,j=h?x:V,U=q-Math.min(Math.max(q,0),y[10]),S=$-Math.min(Math.max($,0),y[11]),R=U*U+S*S+j*j;R<a&&(a=R,o=n)}return o}at(e){return this.#t(20)>>>4*e&7}},Ct={H:"rg16float",V:"rg16float",Q:"r16float",D:"rgba16float",W:"r16float",B:"r16float",O:"rgba16float"},Re={hsplat:"rg16float",hbody:"rg16float",wave:"rg16float",body:"rgba16float",mask:"rgba16float",vsplat:"rg16float",dsplat:"rgba16float",curl:"r16float",vort:"rg16float",div:"r16float",jacobi0:"r16float",jacobi:"r16float",grad:"rg16float",advv:"rg16float",advd:"rgba16float"};function It(e,t,r,s){let a=e.device,o=e.graph,n=GPUShaderStage.VERTEX,p=GPUShaderStage.FRAGMENT,c=s.hooks?.fluid?GPUTextureUsage.COPY_SRC:0,y=a.createSampler({label:"fluid",magFilter:"linear",minFilter:"linear"}),h=a.createBuffer({label:"fluid-rows",size:(k+1)*F,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),q=a.createBuffer({label:"fluid-splats",size:1280*48,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),V=l=>({binding:l,visibility:p,texture:{sampleType:"float"}}),x=[!1,!0].map(l=>[0,1,2,3].map(i=>a.createBindGroupLayout({label:"fluid-pass",entries:[{binding:0,visibility:n|p,buffer:{type:"uniform"}},{binding:1,visibility:p,sampler:{type:"filtering"}},...Array.from({length:i},(f,m)=>V(m+2)),...l?[{binding:6,visibility:p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:48}}]:[]]}))),$=a.createBindGroupLayout({label:"fluid-frame",entries:[{binding:0,visibility:n|p,buffer:{type:"uniform",minBindingSize:256}}]}),j=a.createBindGroup({label:"fluid-frame",layout:$,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}}]}),U=a.createBindGroupLayout({label:"fluid-sheet",entries:[{binding:0,visibility:n|p,buffer:{type:"uniform",minBindingSize:64}},{binding:1,visibility:n|p,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:48}},{binding:2,visibility:p,sampler:{type:"filtering"}},V(3),V(4)]}),S=e.main.samples,R=a.createBindGroupLayout({label:"fluid-depth",entries:[{binding:0,visibility:p,texture:{sampleType:"depth",multisampled:S>1}}]}),O={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},Q=[[$,U],[$,U,R]].map(l=>a.createPipelineLayout({bindGroupLayouts:l})),$e=async(l,i)=>{let f=a.createShaderModule({label:"fluid-sheet",code:Tt(e.structs,l.hdr,(i&1)===1,l.samples,i>1)});return a.createRenderPipelineAsync({label:"fluid-sheet",layout:Q[i&1],vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:l.targets({color:O,alpha:O}).slice(0,1)},primitive:{topology:"triangle-strip"},depthStencil:{format:l.depthFormat,depthCompare:l.depthCompare,depthWriteEnabled:!1},multisample:{count:l.samples}})},_e=[[],[],[],[]],se=[!1,!1,!1,!1],oe=null,ne=async l=>{let i=e.mode,f=_e[l],m=[];f[i]===void 0&&m.push($e(e.main,l).then(u=>{f[i]=u})),oe!==null&&f[i^1]===void 0&&m.push($e(oe.main,l).then(u=>{f[i^1]=u})),await Promise.all(m)};e.addVariant(async l=>{oe=l,await Promise.all([0,1,2,3].filter(i=>se[i]).map(ne))});let Xe=[null,{srcFactor:"one",dstFactor:"one",operation:"add"},{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"}],Pe=new Map,Ye=(l,i)=>{let{kinds:f,row:m,blend:u}=J(l),d=i&f,_=l+d,g=Pe.get(_);if(g===void 0){let M=a.createShaderModule({label:`fluid-${l}`,code:kt(l,d)}),T=ae(l),b=Xe[u];Pe.set(_,g=a.createRenderPipelineAsync({label:`fluid-${l}`,layout:a.createPipelineLayout({bindGroupLayouts:[x[m?1:0][Ee(l,d).length]]}),vertex:{module:M,entryPoint:"vs",buffers:T?[{arrayStride:48,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]:[]},fragment:{module:M,entryPoint:"fs",targets:[b?{format:l==="div"&&d&B?"rg16float":Re[l],blend:{color:b,alpha:b}}:{format:l==="div"&&d&B?"rg16float":Re[l]}]},primitive:{topology:T?"triangle-strip":"triangle-list"}}))}return g},K=Uint32Array.from({length:k+1},(l,i)=>i*F),Z=()=>{t.rowsDue&&a.queue.writeBuffer(h,0,t.u8,t.off+F,k*F)},W=new Map,C=t.rests(),ke=l=>W.get(t.row(l,16))?.sets[t.row(l,20)],Je={name:"fluid",reads:[],writes:[],encode(l){let i=t.begin();C.frame();for(let u=0;i>0&&u<k;u++){let d=t.awake(u)?W.get(t.row(u,16)):void 0;d!==void 0&&C.hold(d)}if(r.bytes=C.bytes,i===0)return;let f=r.splats+r.bodies,m=r.splats>0?2:1;f>0&&a.queue.writeBuffer(q,0,t.u8,t.splatsAt,t.recordBytes),Z();for(let u=0;u<k;u++){if(!t.awake(u))continue;let d=ke(u);if(d===void 0){r.skipped++;continue}let _=t.row(u,24);if(d.epoch!==_){d.epoch=_,d.k=0;for(let g=0;g<d.clears.length;g++)l.beginRenderPass(d.clears[g]).end();r.passes+=d.clears.length}for(let g=0;g<i;g++){let M=d.plans[d.k];for(let T=0;T<M.length;T++){let b=M[T];if(b.when>(g===0?m:0))continue;let L=l.beginRenderPass(b.desc);L.setPipeline(b.pipe),b.row===0?L.setBindGroup(0,b.bind):L.setBindGroup(0,b.bind,K,(b.row===1?g===0:g===i-1)?u:k,1),b.records>0?(L.setVertexBuffer(0,q),L.draw(4,b.records===1?r.splats:f)):L.draw(3),L.end(),r.passes++}d.k^=1}}r.totalPasses+=r.passes}};o.addPass(Je,"main");let I={view:void 0,loadOp:"load",storeOp:"store"},fe={view:void 0,depthReadOnly:!0},Ke={label:"fluid-sheet",colorAttachments:[I],depthStencilAttachment:fe},Ze={label:"fluid-resolve",colorAttachments:[I]},ce=null,de=null,pe=!1,ue=0,ve=o.desc("depth"),qe=ve!==void 0&&ve.sampled!==!0&&!o.hasPass("vfx")?ve:null,ze=()=>{pe=!1,ue>0&&o.desc("depth")?.sampled!==!0&&o.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:S})},et=l=>o.desc("depth")?.sampled!==!0?(pe||(pe=!0,queueMicrotask(ze)),null):(l!==ce&&(ce=l,de=a.createBindGroup({label:"fluid-depth",layout:R,entries:[{binding:0,resource:l}]})),de),X=l=>{let i=ke(l);return i!==void 0&&i.epoch===t.row(l,24)?i:void 0},Be=l=>t.sheet(l)?X(l):void 0,ee=GPUShaderStage.COMPUTE,Ve=a.createBindGroupLayout({label:"fluid-field",entries:[{binding:0,visibility:ee,buffer:{type:"uniform",minBindingSize:64}},{binding:1,visibility:ee,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:48}},{binding:2,visibility:ee,sampler:{type:"filtering"}},{binding:3,visibility:ee,texture:{sampleType:"float"}}]}),ge=(l,i)=>a.createBindGroup({label:"fluid-field",layout:Ve,entries:[{binding:0,resource:{buffer:l}},{binding:1,resource:{buffer:h,offset:0,size:48}},{binding:2,resource:y},{binding:3,resource:i}]}),Ue=a.createBuffer({label:"fluid-no-field",size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(Ue,0,Le(null));let Fe=a.createTexture({label:"fluid-no-field",size:[1,1],format:"rg16float",usage:GPUTextureUsage.TEXTURE_BINDING}).createView(),tt=ge(Ue,Fe);s.fluid={wgsl:zt,layout:Ve,bindGpu(l,i,f,m,u){let d=t.nearest(f,m,u,X),_=d<k?X(d):void 0;_!==void 0&&Z(),l.setBindGroup(i,_===void 0?tt:_.flow[_.k],K,d,1)},ripple:{tiles:Gt,layout:U,bindGpu(l,i){let f=i<k&&t.awake(i)?X(i):void 0;return f===void 0||!f.ripple||f.field[13]===0?!1:(Z(),l.setBindGroup(2,f.sheet[f.k],K,i,1),!0)}}};let te={name:"fluid-sheet",reads:["depth","main-color"],writes:["main-color"],encode(l,i){let f=i.resolveTarget(te.index,0);I.view=i.view("main-color"),I.storeOp=i.storeOp(te.index,0),I.resolveTarget=f;let m=!1;for(let d=0;d<k;d++)Be(d)!==void 0&&(m=!0);if(!m){f!==void 0&&l.beginRenderPass(Ze).end();return}Z(),fe.view=i.view("depth");let u=l.beginRenderPass(Ke);i.viewport(u,te.index),u.setBindGroup(0,j);for(let d=0;d<k;d++){let _=t.at(d),g=Be(_);if(g===void 0)continue;let M=g.soft?et(fe.view):null,T=_e[(M===null?0:1)+(g.ripple?2:0)][e.mode];if(T===void 0){r.skipped++;continue}u.setPipeline(T),u.setBindGroup(1,g.sheet[g.k],K,_,1),M!==null&&u.setBindGroup(2,M),u.draw(4),r.draws++}u.end()}};o.addPass(te,o.hasPass("post")?"post":void 0);let De;return{painted:l=>{let i=t.painted(),f=i<k?X(i):void 0;if(l.fresh=f!==De||r.steps>0,De=f,f===void 0)return!1;Qt(t,i,f,l.data);let m=f.now[f.k];return l.a=m[0],l.b=m[1],!0},async create(l,i){let f=(i.kind&N)!==0,m=f?2:0;se[m]=!0,i.soft&&(se[m+1]=!0);let u=[0,1].map(D=>Nt(D,i.n,i.kind,i.bodies)),d={};await Promise.all([...[...new Set(u[0].map(D=>D.pass))].map(async D=>{d[D]=await Ye(D,i.kind)}),ne(m),i.soft?ne(m+1):void 0]);let _=[],g=[],M=()=>{let D=(P,Y)=>{let G=a.createBuffer({label:P,size:Y.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});return a.queue.writeBuffer(G,0,Y),_.push(G),G},re=new Float32Array(Math.max(i.n,1)*F/4);for(let P=0;P<i.n;P++)re[P*F/4]=i.weights[P],re[P*F/4+1]=P===0?Lt:1,re.set(i.grid,P*F/4+2);let rt=D("fluid-weights",re),Ge=[],xe=null;if(i.mask){let P=a.createTexture({label:"fluid-M",size:i.grid,format:"r8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});g.push(P),a.queue.writeTexture({texture:P},i.mask,{bytesPerRow:i.grid[0]},i.grid),xe=P.createView()}for(let P=0;P<i.instances;P++){let Y=D("fluid-params",Rt(i,l,P)),G={},H={};xe&&(G.M=xe);for(let z of At(i)){let v=a.createTexture({label:`fluid-${z}`,size:z[0]==="D"?i.dye:i.grid,format:z==="B"&&i.kind&B?"rg16float":Ct[z[0]],usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT|c});g.push(v),G[z]=v.createView(),H[z]=v}let Oe=(z,v)=>({label:`fluid-${z}`,colorAttachments:[{view:G[z],loadOp:v,storeOp:"store",clearValue:{r:0,g:0,b:0,a:0}}]}),Me=Le(i),me=f?null:D("fluid-field",Me),at=G.M??Fe;Ge.push({now:f?[[H.H0,null],[H.H1,null]]:[[H.D0,H.V0],[H.D1,H.V1]],ripple:f,k:0,epoch:0,soft:i.soft,field:Me,flow:me?[ge(me,G.V0),ge(me,G.V1)]:[],clears:Et(i).map(z=>Oe(z,"clear")),plans:u.map(z=>z.map(v=>({pipe:d[v.pass],records:ae(v.pass)?we(v.pass)?2:1:0,row:J(v.pass).row?v.pass==="jacobi0"?1:2:0,when:v.when,desc:Oe(v.to,J(v.pass).blend>0&&v.pass!=="body"?"load":"clear"),bind:a.createBindGroup({label:`fluid-${v.pass}`,layout:x[J(v.pass).row?1:0][v.from.length],entries:[{binding:0,resource:v.it<0?{buffer:Y}:{buffer:rt,offset:v.it*F,size:16}},{binding:1,resource:y},...v.from.map((ye,it)=>({binding:it+2,resource:G[ye]})),...J(v.pass).row?[{binding:6,resource:{buffer:h,offset:0,size:48}}]:[]]})}))),sheet:[0,1].map(z=>a.createBindGroup({label:"fluid-sheet",layout:U,entries:[{binding:0,resource:{buffer:Y}},{binding:1,resource:{buffer:h,offset:0,size:48}},{binding:2,resource:y},...Ht(i,z).map((v,ye)=>({binding:3+ye,resource:v==="M"?at:G[v]}))]}))})}return Ge},T=()=>{for(let D of[..._,...g])D.destroy();_.length=g.length=0,b.sets=[]},b={sets:[],held:!1,poolBytes:je(i),fill(){b.sets=M()},drop:T};C.add(l,b),W.set(l,b),i.soft&&(ue++,ze()),r.domains+=i.instances;let L=!1;return{bytes:je(i),destroy(){L||(L=!0,W.get(l)===b&&W.delete(l),r.domains-=i.instances,i.soft&&--ue===0&&qe!==null&&(o.declareTarget("depth",qe),ce=de=null),C.remove(b))}}}}}var Xt=47;function Yt(e){let t=new DataView(e.buffer),r=t.getUint32(he.addr+16,!0);for(let s=0;s<r;s++){let a=he.addr+he.bytes+s*16;if(t.getUint32(a+0,!0)===Xt)return t.getUint32(a+4,!0)}return 0}function Kt(e){let t=e.render.seam,r={supported:!1,drawn:!1,domains:0,awake:0,steps:0,passes:0,draws:0,splats:0,bodies:0,uploaded:0,skipped:0,totalSteps:0,totalPasses:0};e.report?.("fluid2d",r);let s=null,a=e.core?Yt(e.core):0;if(t&&e.core&&a!==0){r.supported=t.kind==="webgpu"||t.graph.supports("rgba16f");let o=new Wt(e.core,a,r),n=e.render.ext??e.gpu.ext??{};r.supported?s=t.kind==="webgpu"?It(t,o,r,n):null(t,o,r,n):n.fluid={glsl:`vec4 fluid_at(vec3 p, float lift) { return vec4(0.0); }
`},r.drawn=s!==null;let p=s;n.hooks?.fluid?.addPass(c=>p!==null&&p.painted(c))}e.addLoader({kind:23,async load(o,n,p){let c=new Uint8Array(await(await e.fetchBytes(o,n)).arrayBuffer()),y=jt(c);if(y===null)throw{assetError:4};if(s===null)return{resource:{destroy(){}},residentKib:0,meta:c};try{let h=await s.create(p,y);if(n.aborted)throw h.destroy(),n.reason??new Error("aborted");return{resource:h,residentKib:Math.ceil(h.bytes/1024),meta:c}}catch(h){throw n.aborted?h:(console.warn(`[weft/fluid2d] ${o.artifact}: ${h?.message??h}`),{assetError:4})}}})}var Zt=1910618135;export{Zt as abi,Kt as installWorker};
