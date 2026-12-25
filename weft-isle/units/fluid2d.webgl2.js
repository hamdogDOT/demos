var pe={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},He=class{constructor(e,r,a){this.u32=e,this.word=r,this.ids=a}bytes=0;#e=[];#r=0;#a=!1;add(e,r){(this.u32[this.word>>>2]&256)===0&&this.#s(r),this.#e.push({id:e,e:r}),this.#a=!0}remove(e){let r=this.#e.findIndex(a=>a.e===e);r>=0&&this.#e.splice(r,1),this.#t(e)}hold(e){if(!(e.held||e.failed))try{this.#s(e)}catch(r){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",r)}}#s(e){if(!e.held){try{e.fill()}catch(r){throw e.drop(),r}e.held=!0,this.bytes+=e.poolBytes}}#t(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#r&&!this.#a)return;this.#r=e,this.#a=!1;let r=e&255,a=this.ids>>>2,i=!1;for(let{id:t,e:o}of this.#e){let n=!1;for(let u=0;u<r;u++)this.u32[a+u]===t&&(n=!0);if(n)this.#t(o),o.failed=!1;else if(!o.held&&!o.failed){if(i||(e&256)!==0){this.#a=!0;continue}this.hold(o),i=!0}}}},Ce=`
struct FluidRow {
  @align(16) origin: vec3<f32>,
  @align(4) alpha: f32,
  @align(4) gpu_id: u32,
  @align(4) slot: u32,
  @align(4) epoch: u32,
  @align(4) flags: u32,
  @align(8) shift: vec2<f32>,
  @align(8) carry: vec2<f32>,
}

`,Xe=`
struct FluidParams {
  @align(16) cells: vec4<f32>,
  @align(16) cell: vec4<f32>,
  @align(16) force: vec4<f32>,
  @align(16) sheet: vec4<f32>,
}

`,K=`
struct FluidRow {
  vec3 origin; // offset 0
  float alpha; // offset 12
  uint gpu_id; // offset 16
  uint slot; // offset 20
  uint epoch; // offset 24
  uint flags; // offset 28
  vec2 shift; // offset 32
  vec2 carry; // offset 40
}; // size 48

`,Z=`
struct FluidParams {
  vec4 cells; // offset 0
  vec4 cell; // offset 16
  vec4 force; // offset 32
  vec4 sheet; // offset 48
}; // size 64

`,Ee=(e,r,a)=>`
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
`,Vt=`
fn fog_share(p: vec3<f32>) -> f32 {${Ee("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,We=`
float fog_share(vec3 p) {${Ee("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Ge=`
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
`,Qe=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,Ye=`uniform highp sampler2D scene_depth;
float scene_depth_at(ivec2 q) { return texelFetch(scene_depth, min(q, textureSize(scene_depth, 0) - 1), 0).r; }
`,y=1,A=2,I=4,N=8,fe={body:{tex:"",kinds:0,row:!1,blend:2},mask:{tex:"M",kinds:0,row:!1,blend:2},vsplat:{tex:"",kinds:0,row:!1,blend:1},dsplat:{tex:"",kinds:0,row:!1,blend:1},curl:{tex:"V",kinds:y,row:!1,blend:0},vort:{tex:"VWD",kinds:0,row:!1,blend:0},div:{tex:"V",kinds:y|A,row:!1,blend:0},jacobi0:{tex:"QB",kinds:y|A,row:!0,blend:0},jacobi:{tex:"QB",kinds:y|A,row:!1,blend:0},grad:{tex:"VQ",kinds:y|A,row:!1,blend:0},hsplat:{tex:"",kinds:0,row:!1,blend:1},hbody:{tex:"",kinds:0,row:!1,blend:1},wave:{tex:"H",kinds:y|I,row:!0,blend:0},advv:{tex:"V",kinds:y,row:!0,blend:0},advd:{tex:"VD",kinds:y|I,row:!0,blend:0}},de=e=>fe[e],Ue=(e,r)=>fe[e].tex+((e==="div"||e==="grad")&&r&A?"O":(e==="advd"||e==="wave")&&r&I?"M":""),te=e=>ve(e)||e==="vsplat"||e==="dsplat"||e==="hsplat",ve=e=>e==="body"||e==="hbody",Ke=e=>e==="jacobi0"||e==="jacobi",qe=(e,r,a,i)=>{let t=a==="x"?"y":"z",o=a==="x"?"-1, 0":"0, -1";return e&A?`mix(mix(${i}, at(O, ${r}, ${o}).${t}, at(O, ${r}, ${o}).x), at(O, ${r}, 0, 0).${t}, at(O, ${r}, 0, 0).x)`:i},Ze=e=>{let r=(a,i)=>qe(e,a,i,`at(V, ${a}, 0, 0).${i}`);return(e&y?`
  vec2 a = max(p, vec2(1.5));
  vec2 b = min(p + 1.0, P.cells.xy - 0.5);
  float l = ${r("vec2(a.x, p.y)","x")};
  float r = ${r("vec2(b.x, p.y)","x")};
  float d = ${r("vec2(p.x, a.y)","y")};
  float u = ${r("vec2(p.x, b.y)","y")};`:`
  vec2 b = min(p + 1.0, P.cells.xy - 0.5);
  float l = pick(p.x < 1.0, 0.0, ${r("p","x")});
  float r = pick(p.x > P.cells.x - 1.0, 0.0, ${r("vec2(b.x, p.y)","x")});
  float d = pick(p.y < 1.0, 0.0, ${r("p","y")});
  float u = pick(p.y > P.cells.y - 1.0, 0.0, ${r("vec2(p.x, b.y)","y")});`)+(e&A?`
  float f = 1.0 - at(O, p, 0, 0).x;
  float s = at(O, p, -1, 0).x + 2.0 * at(O, p, 1, 0).x + 4.0 * at(O, p, 0, -1).x + 8.0 * at(O, p, 0, 1).x;
  return vec4((r - l + u - d) * f, s * f, 0.0, 0.0);`:`
  return vec4(r - l + u - d, 0.0, 0.0, 0.0);`)},Re=(e,r)=>{let a=(i,t)=>r?`at(Q, clamp(p + vec2(${i}.0, ${t}.0), vec2(0.5), w.zw - 0.5) + row.carry, 0, 0).x`:`at(Q, p, ${i}, ${t}).x`;return`
  float m = ${a(0,0)};
  vec4 n = vec4(${a(-1,0)}, ${a(1,0)}, ${a(0,-1)}, ${a(0,1)})${e&y?" * vec4(step(1.0, p.x), step(p.x, w.z - 1.0), step(1.0, p.y), step(p.y, w.w - 1.0))":""};${e&A?`
  vec4 b = step(vec4(0.5), fract(at(B, p, 0, 0).y * vec4(0.5, 0.25, 0.125, 0.0625)));
  float s = dot(mix(n, vec4(m), b), vec4(1.0));`:`
  float s = n.x + n.y + n.z + n.w;`}
  return vec4(m * w.y * (1.0 - w.x) + w.x * 0.25 * (s * w.y - at(B, p, 0, 0).x), 0.0, 0.0, 0.0);`},Je=e=>{let r=(a,i)=>qe(e,a,i,`at(V, ${a}, 0, 0).${i} - at(Q, ${a}, 0, 0).x + at(Q, ${a}, ${i==="x"?"-1, 0":"0, -1"}).x`);return e&y?`
  vec2 a = max(p, vec2(1.5));
  return vec4(${r("vec2(a.x, p.y)","x")}, ${r("vec2(p.x, a.y)","y")}, 0.0, 0.0);`:`
  return vec4(pick(p.x < 1.0, 0.0, ${r("p","x")}), pick(p.y < 1.0, 0.0, ${r("p","y")}), 0.0, 0.0);`},et=e=>`
  vec2 h = p + row.shift;
  vec2 c = at(V, h, 0, 0).xy;
  vec2 j = ${e&y?"vec2(1.0)":"step(h, P.cells.xy - 1.0)"};
  float y = 0.25 * (c.y + at(V, h, -1, 0).y + j.y * (at(V, h, 0, 1).y + at(V, h, -1, 1).y));
  float x = 0.25 * (c.x + at(V, h, 0, -1).x + j.x * (at(V, h, 1, 0).x + at(V, h, 1, -1).x));
  float k = P.cell.y / P.cell.x;
  vec2 a = h - k * vec2(c.x, y);
  vec2 b = h - k * vec2(x, c.y);
  vec2 o = vec2(lod(V, a / P.cells.xy).x, lod(V, b / P.cells.xy).y) * inside(h / P.cells.xy)${e&y?"":" * clamp(P.cells.xy + 0.5 - vec2(a.x, b.y), vec2(0.0), vec2(1.0))"};
  return vec4(clamp(o * P.cell.z, vec2(-1000.0), vec2(1000.0)), 0.0, 0.0);`,tt=e=>`
  vec2 q = p / P.cells.zw + row.shift / P.cells.xy;
  vec2 g = 0.5 / P.cells.xy;
  vec2 v = vec2(lod(V, q + vec2(g.x, 0.0)).x, lod(V, q + vec2(0.0, g.y)).y)${e&y?"":" * min((1.0 - q) * P.cells.xy, vec2(1.0))"};
  vec2 o = q - v * P.cell.y / P.force.zw;
  float f = P.cell.w * inside(q)${e&y?" * inside(o)":""}${e&I?" * (1.0 - at(M, p * P.cells.xy / P.cells.zw, 0, 0).x)":""};
  return clamp(lod(D, o) * f, vec4(0.0), vec4(1000.0));`,rt=e=>`
  vec2 q = p + row.shift;
  vec2 c = at(H, q, 0, 0).xy;
  vec4 n = vec4(at(H, q, -1, 0).x, at(H, q, 1, 0).x, at(H, q, 0, -1).x, at(H, q, 0, 1).x);${e&I?`
  vec4 b = vec4(at(M, p, -1, 0).x, at(M, p, 1, 0).x, at(M, p, 0, -1).x, at(M, p, 0, 1).x);
  float s = dot(mix(n, vec4(c.x), b), vec4(1.0));`:`
  float s = dot(n, vec4(1.0));`}${e&y?`
  vec2 e = min(p, P.cells.xy - p);
  float g = clamp(1.0 - min(e.x, e.y) * 0.125, 0.0, 1.0);
  float f = inside(q / P.cells.xy) * (1.0 - 0.25 * g * g);`:`
  float f = inside(q / P.cells.xy);`}
  float a = (c.y + (s - 4.0 * c.x) * P.force.x) * P.cell.z;
  vec2 o = vec2((c.x + a) * P.cell.w, a);
  return vec4(${e&I?"mix(o, vec2(dot(n, 1.0 - b) / max(4.0 - dot(b, vec4(1.0)), 1.0), 0.0), at(M, p, 0, 0).x)":"o"} * f, 0.0, 0.0);`,at={body:`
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
  return vec4((c.y - at(V, p, -1, 0).y - c.x + at(V, p, 0, -1).x) / P.cell.x${e&y?" * step(1.0, p.x) * step(1.0, p.y)":""}, 0.0, 0.0, 0.0);`,vort:`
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
  return vec4(max(1.0 - dot(c, c) / (s.z * s.z), 0.0) * dot(v.xy, c) / s.z * P.cell.y, 0.0, 0.0, 0.0);`,wave:rt,div:Ze,jacobi0:e=>Re(e,!0),jacobi:e=>Re(e,!1),grad:Je,advv:et,advd:tt},st=(e,r)=>{let a=at[e];return typeof a=="string"?a:a(r)},Ae=e=>e.replace(/^( *)(?:float|vec[234]) (\w+) = /gm,"$1let $2 = "),De=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${Z}layout(std140) uniform Fluid { FluidParams P; };
`,Te=`#define pick(c, a, b) ((c) ? (a) : (b))
`,lt=`{ return step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0); }
`,ot=`float inside(vec2 q) ${lt}`,it=`#define at(t, p, x, y) texelFetch(t, clamp(ivec2(p) + ivec2(x, y), ivec2(0), textureSize(t, 0) - 1), 0)
#define lod(t, q) textureLod(t, q, 0.0)
${Te}${ot}`,ct=`#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }
`,nt=e=>`${De}layout(location = 0) in vec4 i0;
layout(location = 1) in vec4 i1;
layout(location = 2) in vec4 i2;
flat out vec4 s;
flat out vec4 v;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  s = i0;
  v = ${e==="dsplat"?"i2":"i1"};
  gl_Position = i0.w == P.sheet.x${ve(e)?" + 0.5":""} ? vec4((i0.xy + c * (i0.z + P.cell.x)) / P.force.zw * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`,pt=(e,r)=>De+(te(e)?`flat in vec4 s;
flat in vec4 v;
`:"")+(fe[e].row?`${K}layout(std140) uniform Row { FluidRow row; };
`:"")+[...Ue(e,r)].map(a=>`uniform sampler2D ${a};
`).join("")+(Ke(e)?`uniform vec4 w;
`:"")+it+`out vec4 o_c;
vec4 run(vec2 p) {${st(e,r)}
}
`+(te(e)?`void main() { o_c = run(gl_FragCoord.xy); }
`:`void main() {
  uvec4 b = floatBitsToUint(clamp(run(gl_FragCoord.xy), vec4(-6e4), vec4(6e4)));
  o_c = uintBitsToFloat((b + 0xFFFu + ((b >> 13u) & 1u)) & 0xFFFFE000u);
}
`),dt=`{
  vec3 o = p - flow_r.origin;
  vec2 q = mix(o.xz, o.xy, flow_p.sheet.y) / flow_p.force.zw;
  vec2 g = 0.5 / flow_p.cells.xy;
  vec2 w = clamp((1.0 - q) * flow_p.cells.xy, vec2(0.0), vec2(1.0));
  vec2 u = vec2(flow_at(q + vec2(g.x, 0.0)).x, flow_at(q + vec2(0.0, g.y)).y) * mix(vec2(1.0), w, flow_p.sheet.z);
  vec2 s = step(vec2(0.0), q) * step(q, vec2(1.0));
  float n = lift * length(u);
  return vec4(u.x, mix(n, u.y, flow_p.sheet.y), mix(u.y, n, flow_p.sheet.y), s.x * s.y * flow_p.sheet.x);
}
`,ft=`${Z}${K}layout(std140) uniform FlowP { FluidParams flow_p; };
layout(std140) uniform FlowR { FluidRow flow_r; };
uniform highp sampler2D flow_v;
vec4 flow_at(vec2 q) { return textureLod(flow_v, q, 0.0); }
vec4 fluid_at(vec3 p, float lift) ${dt}`,vt=`
  vec4 a = vec4(frame.view_proj[0][2], frame.view_proj[1][2], frame.view_proj[2][2], frame.view_proj[3][2]);
  vec4 b = vec4(frame.view_proj[0][3], frame.view_proj[1][3], frame.view_proj[2][3], frame.view_proj[3][3]);
  float n = dot(b.xyz, b.xyz);
  float k = dot(a.xyz, b.xyz) / max(n, 1e-12);
  float g = a.w - k * b.w;
  float q = pick(n < 1e-12, (z - d) / max(length(a.xyz), 1e-12), g / (d - k) - g / (z - k));
  return pick(d <= 0.0, 1.0, clamp(q / P.sheet.w, 0.0, 1.0));`,ut=(e,r)=>`
  vec2 q = uv + row.shift / P.cells.xy;
  vec4 dye = mix(${e} * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0), ${r}, row.alpha);`,xt=`
  float a = (1.0 - exp(-dye.a)) * P.sheet.z * near;
  vec3 c = mix(dye.rgb / max(dye.a, 1e-6), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,Be=e=>`{
  vec2 e = 1.0 / P.cells.xy;
  float x = ripple_h(q + vec2(e.x, 0.0)) - ripple_h(q - vec2(e.x, 0.0));
  float y = ripple_h(q + vec2(0.0, e.y)) - ripple_h(q - vec2(0.0, e.y));
  vec2 k = clamp(q, vec2(0.0), vec2(1.0));
  return vec2(x, y) * (0.5 / P.cell.x * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0) * (1.0 - at(${e}, k * P.cells.xy, 0, 0).x));
}
`,ze="dot(lod(H, q).xy, vec2(1.0, row.alpha - 1.0))",Ve=(e,r)=>`#define at(t, p, x, y) texelFetch(t, clamp(ivec2(p), ivec2(0), textureSize(t, 0) - 1), 0)
float ripple_h(vec2 q) { return ${ze.replace("lod(H, q)",`textureLod(${e}, q, 0.0)`)}; }
vec2 ripple_slope(vec2 q) ${Be(r)}`,ht=(e,r,a)=>`fn at(t: texture_2d<f32>, p: vec2<f32>, x: i32, y: i32) -> vec4<f32> { return textureLoad(t, clamp(vec2<i32>(p), vec2<i32>(0), vec2<i32>(textureDimensions(t)) - 1), 0); }
fn ripple_h(q: vec2<f32>) -> f32 { return ${ze.replace("lod(H, q)",`textureSampleLevel(${e}, ${a}, q, 0.0)`)}; }
fn ripple_slope(q: vec2<f32>) -> vec2<f32> ${Ae(Be(r))}`,Me="dot(g, vec2(0.6, 0.8 - 1.6 * P.sheet.y)) * P.sheet.z",mt=`
  float s = ${Me};
  float a = min(abs(s), 1.0) * near;
  vec3 c = mix(vec3(step(0.0, s)), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,wt=(e,r)=>{let a=r?"v.wet":"v_wet",i=d=>r?Ae(d):d,t=e[1].split(`
`)[2].trim(),o=(d,x)=>`  {${e[1].replace(/ at = [^\n]*/,` at = ${x};`).replace(/(d[pF]d[xy])\(at\)/g,"$1(wa)")}  ${d} = t;
  }
`,n=`
  ${e[1].split(`
`)[1].trim().replace(" at = "," wa = ")}
  ${t}
`+i(`  vec2 g = ripple_slope((${a}.xy - row.origin.xy) / P.force.zw);
  vec2 w = wa + g * P.force.y * ${a}.zw;
  vec2 i = step(r.xy, w) * step(w, r.zw - 0.001);
`)+(r?`  var own: vec4<f32>;
  var moved: vec4<f32>;
`:`  vec4 own, moved;
`)+o("own","wa")+o("moved","mix(wa, w, i.x * i.y)")+i(`  float glint = ${Me};
  vec4 t = vec4(mix(mix(own.rgb, moved.rgb, step(own.a, moved.a + 0.004)), vec3(step(0.0, glint)), min(abs(glint), 1.0)), own.a);
`),u="uv.zy - uv.xw) * 65535.0 / ";return r?[`${e[0]}${Xe}${Ce}@group(2) @binding(0) var<uniform> P: FluidParams;
@group(2) @binding(1) var<uniform> row: FluidRow;
@group(2) @binding(2) var wet_s: sampler;
@group(2) @binding(3) var wet_h: texture_2d<f32>;
@group(2) @binding(4) var wet_m: texture_2d<f32>;
${ht("wet_h","wet_m","wet_s")}`,n,", @location(3) wet: vec4<f32>",`v.wet = vec4<f32>(o.xy + ax.xy * c.x + ax.zw * c.y, (${u}ax.xw);`]:[`${e[0]}${Z}${K}layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
uniform highp sampler2D wet_h;
uniform sampler2D wet_m;
in vec4 v_wet;
${Ve("wet_h","wet_m")}`,n,"out vec4 v_wet;",`v_wet = vec4(o.xy + a_ax.xy * c.x + a_ax.zw * c.y, (${u.replace(/uv/g,"a_uv")}a_ax.xw);`]},yt="  return srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)));",gt="  return c;",bt=e=>`#version 300 es
precision highp float;
precision highp int;
${e}${Z}${K}
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
out vec2 v_uv;
out vec3 v_p;
void main() {
  v_uv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 q = v_uv * P.force.zw;
  v_p = row.origin + (P.sheet.y > 0.5 ? vec3(q, 0.0) : vec3(q.x, 0.0, q.y));
  gl_Position = frame.view_proj * vec4(v_p, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}
`,_t=(e,r,a,i)=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${e}${Z}${K}
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
uniform highp sampler2D D0;
uniform sampler2D D1;
in vec2 v_uv;
in vec3 v_p;
layout(location = 0) out vec4 o_color;
${a?`${Te}${Ye}float near_share(float z, float d) {${vt}
}
`:""}${We}${r?"":Ge+Qe}
vec3 out_rgb(vec3 c) {
${r?gt:yt}
}
${i?`${Ve("D0","D1")}vec4 sheet(vec2 g, vec3 p, float near) {${mt}`:`vec4 sheet(vec4 dye, vec3 p, float near) {${xt}`}
}
void main() {
  vec2 uv = v_uv;${i?"":ut("texture(D0, q)","texture(D1, uv)")}
  o_color = sheet(${i?"ripple_slope(uv)":"dye"}, v_p, ${a?"near_share(gl_FragCoord.z, scene_depth_at(ivec2(gl_FragCoord.xy)))":"1.0"});
}
`,Ft=1/60,$t=.95,R=8,B=256;function Rt(e){let r=new DataView(e.buffer,e.byteOffset,e.byteLength),a=8;if(e.byteLength<a+68||r.getUint16(0,!0)!==19799||r.getUint16(2,!0)!==1||r.getUint32(4,!0)!==e.byteLength)return null;let i=T=>r.getUint32(a+T,!0),t=T=>r.getFloat32(a+T,!0),o=i(20),n=[i(4),i(8)],u=[i(12),i(16)],d=i(24),x=t(32),m=t(36),_=i(0),g=(_&8)!==0,h=i(64),F=n[0]*n[1],z=68+4*o;if(e.byteLength!==a+z+(_&4?F/8:0)||_>15||_&4&&F%32||h>32||(g?o!==0:o<1)||o>40||d<1||d>4||!(x>0)||!(m>0))return null;for(let T of[...n,...u])if(T<1||T>1024)return null;let E=new Float32Array(64/4);E.set([...n,...u,x/n[0],Ft,t(40),t(44),t(48),t(52),x,m,0,_&1,t(56),t(60)]);let D=Float32Array.from({length:o},(T,L)=>t(68+4*L));if(![...E,...D].every(Number.isFinite))return null;let V=_&4?Uint8Array.from({length:F},(T,L)=>(r.getUint32(a+z+(L>>5)*4,!0)>>>(L&31)&1)*255):null;return{kind:(_&2?y:0)|(!g&&(V||h)?A:0)|(V?I:0)|(g?N:0),bodies:h>0,mask:V,grid:n,dye:u,n:o,instances:d,soft:t(60)>0,params:E,weights:D}}var Pt=(e,r,a)=>{let i=new Float32Array(e.params);return i[12]=r*4+a,i},Pe=e=>{let r=e?new Float32Array(e.params):new Float32Array(16).fill(1);return r[12]=e?1:0,r[14]=e&&e.kind&y?0:1,r},ke=e=>{let r=e.grid[0]*e.grid[1];return e.kind&N?e.instances*r*8+(e.mask?r:0):e.instances*(r*(16+(e.kind&A?2:0)+(e.bodies?8:0))+16*e.dye[0]*e.dye[1])+(e.mask?r:0)},kt=e=>e.kind&N?["H0","H1"]:["V0","V1","Q0","Q1","D0","D1","W","B",...e.bodies?["O"]:[]],Et=e=>e.kind&N?["H0"]:["V0","Q0","D0"],Ut=(e,r)=>e.kind&N?[r?"H1":"H0","M"]:r?["D0","D1"]:["D1","D0"];function qt(e,r,a=0,i=!1){let t=h=>h&1?"V1":"V0",o=h=>h&1?"Q1":"Q0",n=h=>h&1?"D1":"D0",u=e*r,d=(h,F,z=[],E=-1,D=0)=>({pass:h,to:F,from:z,it:E,when:D}),x=h=>h&1?"H1":"H0",m=a&I?["M"]:[];if(a&N)return[d("hsplat",x(e),[],-1,2),...i?[d("hbody",x(e))]:[],d("wave",x(e+1),[x(e),...m])];let _=a&A?[i?"O":"M"]:[],g=m;return[...i?[d("body","O",[],-1,1),...g.map(h=>d("mask","O",[h],-1,1))]:[],d("vsplat",t(e),[],-1,2),d("dsplat",n(e),[],-1,2),d("curl","W",[t(e)]),d("vort",t(e+1),[t(e),"W",n(e)]),d("div","B",[t(e+1),..._]),...Array.from({length:r},(h,F)=>d(F?"jacobi":"jacobi0",o(u+F+1),[o(u+F),"B"],F)),d("grad",t(e),[t(e+1),o(u+r),..._]),d("advv",t(e+1),[t(e)]),d("advd",n(e+1),[t(e),n(e),...g])]}function At(e,r,a,i){let t=a.field;for(let o=0;o<3;o++)i[o]=e.rowF(r,0+4*o);i[3]=1,i[4]=t[10],i[5]=t[11],i[6]=t[13],i[7]=a.ripple?1:0,i[8]=t[0],i[9]=t[1],i[10]=t[14],i[11]=t[4]}var Dt=class{constructor(e,r,a){this.off=r,this.stats=a,this.u8=new Uint8Array(e.buffer),this.#e=new Uint32Array(e.buffer),this.#r=new Float32Array(e.buffer),this.#a=this.#t(0)}u8;#e;#r;#a;#s=!1;#t(e){return this.#e[this.off+e>>>2]}rowF(e,r){return this.#r[this.off+B*(1+e)+r>>>2]}row(e,r){return this.#e[this.off+B*(1+e)+r>>>2]}awake(e){return this.row(e,16)!==0&&(this.row(e,28)&1)!==0}sheet(e){return this.awake(e)&&(this.row(e,28)&4)===0}carries(e){return this.row(e,16)!==0&&(this.row(e,28)&2)!==0}painted(){for(let e=0;e<R;e++)if(this.carries(e)&&(this.row(e,28)&8)!==0)return e;return R}begin(){let e=this.stats,r=this.#t(0);e.steps=e.passes=e.draws=e.splats=e.bodies=e.uploaded=e.skipped=e.awake=0,this.#s=!1;for(let a=0;a<R;a++)this.awake(a)&&e.awake++;return r===this.#a?0:(this.#a=r,e.splats=Math.min(this.#t(8),1024),e.bodies=Math.min(this.#t(16),1280-e.splats),e.uploaded=this.recordBytes,e.totalSteps+=e.steps=Math.min(this.#t(4),2),e.steps)}rests(){return new He(this.#e,this.off+24,this.off+32)}get splatsAt(){return this.off+2304}get recordBytes(){return(this.stats.splats+this.stats.bodies)*48}get rowsDue(){return this.#s?!1:(this.stats.uploaded+=R*B,this.#s=!0)}nearest(e,r,a,i){let t=1/0,o=R;for(let n=0;n<R;n++){let u=this.carries(n)?i(n):void 0;if(u===void 0||u.ripple)continue;let d=this.off+B*(1+n)+0>>>2,x=u.field,m=x[13]>0,_=e-this.#r[d],g=r-this.#r[d+1],h=a-this.#r[d+2],F=m?g:h,z=m?h:g,E=_-Math.min(Math.max(_,0),x[10]),D=F-Math.min(Math.max(F,0),x[11]),V=E*E+D*D+z*z;V<t&&(t=V,o=n)}return o}at(e){return this.#t(20)>>>4*e&7}},k=25,C=28,M=5,O=6;function Tt(e,r,a,i){let t=e.gl,o=e.st,n=e.graph,u=new Float32Array(4),d={H:t.RG16F,V:t.RG16F,Q:t.R16F,D:t.RGBA16F,W:t.R16F,B:t.R16F,O:t.RGBA16F},x=t.createBuffer(),m=t.createBuffer(),_=t.createVertexArray();t.bindBuffer(t.UNIFORM_BUFFER,x),t.bufferData(t.UNIFORM_BUFFER,(R+1)*B,t.DYNAMIC_DRAW),o.bindVertexArray(_),t.bindBuffer(t.ARRAY_BUFFER,m),t.bufferData(t.ARRAY_BUFFER,1280*48,t.DYNAMIC_DRAW),[0,16,32].forEach((l,s)=>{t.enableVertexAttribArray(s),t.vertexAttribPointer(s,4,t.FLOAT,!1,48,l),t.vertexAttribDivisor(s,1)}),o.bindVertexArray(e.emptyVao);let g=(l,s)=>{t.activeTexture(t.TEXTURE0+l),t.bindTexture(t.TEXTURE_2D,s)},h=(l,s,c)=>{for(let[v,p]of s){let $=t.getUniformBlockIndex(l,v);$!==t.INVALID_INDEX&&t.uniformBlockBinding(l,$,p)}o.useProgram(l);for(let[v,p]of c)t.uniform1i(t.getUniformLocation(l,v),p);return l},F=async(l,s)=>{let[c]=await e.compileAsync([[bt(e.structs),_t(e.structs,l,(s&1)===1,s>1)]]);return h(c,[["Frame",0],["Fluid",M],["Row",O]],[["D0",k],["D1",k+1],...s&1?[["scene_depth",C]]:[]])},z=[[],[],[],[]],E=[!1,!1,!1,!1],D=null,V=async l=>{let s=e.mode,c=z[l],v=[];c[s]===void 0&&v.push(F(e.main.hdr,l).then(p=>{c[s]=p})),D!==null&&c[s^1]===void 0&&v.push(F(D.main.hdr,l).then(p=>{c[s^1]=p})),await Promise.all(v)};e.addVariant(async l=>{D=l,await Promise.all([0,1,2,3].filter(s=>E[s]).map(V))});let T=new Map,L=(l,s)=>{let c=s&de(l).kinds,v=l+c,p=T.get(v);return p===void 0&&T.set(v,p=e.compileAsync([[te(l)?nt(l):ct,pt(l,c)]]).then(([$])=>(h($,[["Fluid",M],["Row",O]],[...Ue(l,c)].map((f,P)=>[f,k+P])),{p:$,w:t.getUniformLocation($,"w")}))),p},J=()=>{r.rowsDue&&(t.bindBuffer(t.UNIFORM_BUFFER,x),t.bufferSubData(t.UNIFORM_BUFFER,0,r.u8,r.off+B,R*B))},X=new Map,W=r.rests(),ue=l=>X.get(r.row(l,16))?.sets[r.row(l,20)],xe=()=>{t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)},he=()=>{for(let l=k;l<=C;l++)t.bindSampler(l,null)},Oe=(l,s,c,v,p)=>{for(let $=0;$<l.length;$++){let f=l[$];if(!(f.when>c)){o.useProgram(f.prog.p),o.bindFramebuffer(f.fb),o.viewport(0,0,f.w,f.h),f.clear&&t.clearBufferfv(t.COLOR,0,u),o.blend(f.blend>0),f.blend===1?t.blendFunc(t.ONE,t.ONE):f.blend===2&&t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),o.bindVertexArray(f.records>0?_:e.emptyVao),f.row>0&&t.bindBufferRange(t.UNIFORM_BUFFER,O,x,((f.row===1?v:p)?s:R)*B,48);for(let P=0;P<f.tex.length;P++)g(k+P,f.tex[P]);f.om>0&&t.uniform4f(f.prog.w,f.om,f.carry,f.w,f.h),f.records>0?t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,a.splats+(f.records===2?a.bodies:0)):t.drawArrays(t.TRIANGLES,0,3),a.passes++}}};n.addPass({name:"fluid",reads:[],writes:[],run(){let l=r.begin();W.frame();for(let s=0;l>0&&s<R;s++){let c=r.awake(s)?X.get(r.row(s,16)):void 0;c!==void 0&&W.hold(c)}if(a.bytes=W.bytes,l!==0){J(),a.splats+a.bodies>0&&(t.bindBuffer(t.ARRAY_BUFFER,m),t.bufferSubData(t.ARRAY_BUFFER,0,r.u8,r.splatsAt,r.recordBytes)),o.depth(!1),o.cull(!1),o.coverage(!1),he();for(let s=0;s<R;s++){if(!r.awake(s))continue;let c=ue(s);if(c===void 0){a.skipped++;continue}let v=r.row(s,24);if(c.epoch!==v){c.epoch=v,c.k=0;for(let p=0;p<c.clears.length;p++)o.bindFramebuffer(c.clears[p]),t.clearBufferfv(t.COLOR,0,u);a.passes+=c.clears.length}t.bindBufferBase(t.UNIFORM_BUFFER,M,c.params);for(let p=0;p<l;p++)Oe(c.plans[c.k],s,p>0?0:a.splats>0?2:1,p===0,p===l-1),c.k^=1}a.totalPasses+=a.passes,t.activeTexture(t.TEXTURE0),xe(),o.blend(!1),o.bindVertexArray(e.emptyVao)}}},"main");let re=!1,G=!1,ae=0,Ie=n.desc("depth-copy")===void 0&&!n.hasPass("vfx"),me=()=>{re=!1,ae>0&&n.desc("depth-copy")===void 0&&n.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"})},Q=l=>{let s=ue(l);return s!==void 0&&s.epoch===r.row(l,24)?s:void 0},we=l=>r.sheet(l)?Q(l):void 0,se=l=>{let s=t.createBuffer();return t.bindBuffer(t.UNIFORM_BUFFER,s),t.bufferData(t.UNIFORM_BUFFER,l,t.STATIC_DRAW),s},Ne=se(Pe(null)),le=t.createTexture();o.bindTexture0(le),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,1,1),o.bindTexture0(null),i.fluid={glsl:ft,program(l){h(l,[["FlowP",M],["FlowR",O]],[["flow_v",k]])},bindGl(l,s,c){let v=r.nearest(l,s,c,Q),p=v<R?Q(v):void 0;p!==void 0&&J(),t.bindBufferBase(t.UNIFORM_BUFFER,M,p===void 0?Ne:p.flow),t.bindBufferRange(t.UNIFORM_BUFFER,O,x,v*B,48),t.bindSampler(k,null),g(k,p===void 0?le:p.velocity[p.k]),t.activeTexture(t.TEXTURE0)},ripple:{tiles:wt,program(l){h(l,[["Fluid",M],["Row",O]],[["wet_h",k],["wet_m",C]])},bindGl(l){let s=l<R&&r.awake(l)?Q(l):void 0;if(s===void 0||!s.ripple||s.field[13]===0)return!1;J(),t.bindBufferBase(t.UNIFORM_BUFFER,M,s.params),t.bindBufferRange(t.UNIFORM_BUFFER,O,x,l*B,48),t.bindSampler(k,null),t.bindSampler(C,null);let c=s.sheet[s.k];return g(k,c[0]),g(C,c[1]),!0}}},n.addPass({name:"fluid-sheet",writes:["main-color","depth"],reads:["depth","depth-copy","main-color"],needCopies(){G=!1;for(let l=0;l<R;l++)we(l)?.soft===!0&&(G=!0);return G},run(){let l=!1,s=G&&n.desc("depth-copy")!==void 0;G&&!s&&!re&&(re=!0,queueMicrotask(me));for(let c=0;c<R;c++){let v=r.at(c),p=we(v);if(p===void 0)continue;let $=p.soft&&s,f=z[($?1:0)+(p.ripple?2:0)][e.mode],P=p.sheet[p.k];if(f===void 0){a.skipped++;continue}l||(l=!0,J(),o.depth(!0),o.depthFunc(t.GREATER),o.depthMask(!1),o.cull(!1),o.coverage(!1),o.blend(!0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),o.bindRange(0,e.frame.ring,0,256),o.bindVertexArray(e.emptyVao),he()),o.useProgram(f),t.bindBufferBase(t.UNIFORM_BUFFER,M,p.params),t.bindBufferRange(t.UNIFORM_BUFFER,O,x,v*B,48),g(k,P[0]),g(k+1,P[1]),$&&g(C,n.texture("depth-copy")),t.drawArrays(t.TRIANGLE_STRIP,0,4),a.draws++}l&&(t.activeTexture(t.TEXTURE0),xe())}},n.hasPass("post")?"post":void 0);let ye;return{painted:l=>{let s=r.painted(),c=s<R?Q(s):void 0;if(l.fresh=c!==ye||a.steps>0,ye=c,c===void 0)return!1;At(r,s,c,l.data);let v=c.now[c.k];return l.a=v[0],l.b=v[1],!0},async create(l,s){let c=(s.kind&N)!==0,v=c?2:0;E[v]=!0,s.soft&&(E[v+1]=!0);let p=[0,1].map(b=>qt(b,s.n,s.kind,s.bodies)),$={};await Promise.all([...[...new Set(p[0].map(b=>b.pass))].map(async b=>{$[b]=await L(b,s.kind)}),V(v),s.soft?V(v+1):void 0]);let f=[],P=[],oe=[],ge=!1,be=!1,Le=()=>{ge||(ge=!0,X.get(l)===S&&X.delete(l),be&&(a.domains-=s.instances,s.soft&&--ae===0&&Ie&&n.dropTarget("depth-copy")),W.remove(S))},Se=()=>{for(let b of f)t.deleteBuffer(b);for(let b of oe)t.deleteFramebuffer(b);for(let b of P)t.deleteTexture(b);f.length=oe.length=P.length=0,S.sets=[]},S={sets:[],held:!1,poolBytes:ke(s),fill(){S.sets=je()},drop:Se},_e=(b,j,Y)=>{let H=t.createTexture();return P.push(H),o.bindTexture0(H),t.texStorage2D(t.TEXTURE_2D,1,b,j,Y),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),H},je=()=>{let b=[],j=null;s.mask&&(j=_e(t.R8,...s.grid),t.texSubImage2D(t.TEXTURE_2D,0,0,0,...s.grid,t.RED,t.UNSIGNED_BYTE,s.mask));for(let Y=0;Y<s.instances;Y++){let H=se(Pt(s,l,Y)),Fe=Pe(s),$e=se(Fe),U={},ie={};f.push(H,$e),j&&(U.M=j);for(let q of kt(s)){let[w,ce]=q[0]==="D"?s.dye:s.grid,ee=ie[q]=t.createFramebuffer(),ne=U[q]=_e(q==="B"&&s.kind&A?t.RG16F:d[q[0]],w,ce);if(oe.push(ee),o.bindFramebuffer(ee),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,ne,0),t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE)throw o.bindFramebuffer(null),o.bindTexture0(null),new Error(`texture ${q} cannot be drawn to`)}o.bindFramebuffer(null),o.bindTexture0(null),b.push({now:c?[[U.H0,null],[U.H1,null]]:[[U.D0,U.V0],[U.D1,U.V1]],ripple:c,k:0,epoch:0,soft:s.soft,params:H,field:Fe,flow:$e,velocity:[U.V0,U.V1],sheet:[0,1].map(q=>Ut(s,q).map(w=>w==="M"?j??le:U[w])),clears:Et(s).map(q=>ie[q]),plans:p.map(q=>q.map(w=>{let[ce,ee]=w.to[0]==="D"?s.dye:s.grid;return{prog:$[w.pass],fb:ie[w.to],w:ce,h:ee,tex:w.from.map(ne=>U[ne]),records:te(w.pass)?ve(w.pass)?2:1:0,row:de(w.pass).row?w.pass==="jacobi0"?1:2:0,when:w.when,blend:de(w.pass).blend,clear:w.pass==="body",om:w.it<0?0:s.weights[w.it],carry:w.it===0?$t:1}}))})}return b};return W.add(l,S),X.set(l,S),be=!0,s.soft&&(ae++,me()),a.domains+=s.instances,{bytes:ke(s),destroy:Le}}}}var Bt=47;function zt(e){let r=new DataView(e.buffer),a=r.getUint32(pe.addr+16,!0);for(let i=0;i<a;i++){let t=pe.addr+pe.bytes+i*16;if(r.getUint32(t+0,!0)===Bt)return r.getUint32(t+4,!0)}return 0}function Mt(e){let r=e.render.seam,a={supported:!1,drawn:!1,domains:0,awake:0,steps:0,passes:0,draws:0,splats:0,bodies:0,uploaded:0,skipped:0,totalSteps:0,totalPasses:0};e.report?.("fluid2d",a);let i=null,t=e.core?zt(e.core):0;if(r&&e.core&&t!==0){a.supported=r.kind==="webgpu"||r.graph.supports("rgba16f");let o=new Dt(e.core,t,a),n=e.render.ext??e.gpu.ext??{};a.supported?i=r.kind==="webgpu"?null(r,o,a,n):Tt(r,o,a,n):n.fluid={glsl:`vec4 fluid_at(vec3 p, float lift) { return vec4(0.0); }
`},a.drawn=i!==null;let u=i;n.hooks?.fluid?.addPass(d=>u!==null&&u.painted(d))}e.addLoader({kind:23,async load(o,n,u){let d=new Uint8Array(await(await e.fetchBytes(o,n)).arrayBuffer()),x=Rt(d);if(x===null)throw{assetError:4};if(i===null)return{resource:{destroy(){}},residentKib:0,meta:d};try{let m=await i.create(u,x);if(n.aborted)throw m.destroy(),n.reason??new Error("aborted");return{resource:m,residentKib:Math.ceil(m.bytes/1024),meta:d}}catch(m){throw n.aborted?m:(console.warn(`[weft/fluid2d] ${o.artifact}: ${m?.message??m}`),{assetError:4})}}})}export{Mt as installWorker};
