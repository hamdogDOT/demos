var we={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]};function Ge(e,r,a=!1){let{gl:l,st:t}=e,o=l.createFramebuffer(),n=[];t.bindFramebuffer(o);let x=(f,v)=>{let h=l.createRenderbuffer();n.push(h),l.bindRenderbuffer(l.RENDERBUFFER,h),a&&e.main.samples>1?l.renderbufferStorageMultisample(l.RENDERBUFFER,e.main.samples,v,4,4):l.renderbufferStorage(l.RENDERBUFFER,v,4,4),l.framebufferRenderbuffer(l.FRAMEBUFFER,f,l.RENDERBUFFER,h)};return r.forEach((f,v)=>x(l.COLOR_ATTACHMENT0+v,f)),l.drawBuffers(r.map((f,v)=>l.COLOR_ATTACHMENT0+v)),a&&x(l.DEPTH_ATTACHMENT,l.DEPTH_COMPONENT32F),l.bindRenderbuffer(l.RENDERBUFFER,null),t.bindFramebuffer(null),{fb:o,free(){l.deleteFramebuffer(o);for(let f of n)l.deleteRenderbuffer(f)}}}var We=(e,r)=>{let a=e.graph.desc(r)?.format;return a==="rg11b10f"?e.gl.R11F_G11F_B10F:a==="rgba16f"?e.gl.RGBA16F:a==="rgba32f"?e.gl.RGBA32F:e.gl.RGBA8},Xe=(e,r)=>Qe(e,e.graph.passes.find(a=>a.name===r)?.writes??[]),Qe=(e,r)=>["main-color",...r.filter(a=>a.startsWith("out:"))].map(a=>We(e,a)),Ye=class{constructor(e,r,a){this.u32=e,this.word=r,this.ids=a}bytes=0;#e=[];#r=0;#a=!1;add(e,r){(this.u32[this.word>>>2]&256)===0&&this.#s(r),this.#e.push({id:e,e:r}),this.#a=!0}remove(e){let r=this.#e.findIndex(a=>a.e===e);r>=0&&this.#e.splice(r,1),this.#t(e)}hold(e){if(!(e.held||e.failed))try{this.#s(e)}catch(r){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",r)}}#s(e){if(!e.held){try{e.fill()}catch(r){throw e.drop(),r}e.held=!0,this.bytes+=e.poolBytes}}#t(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#r&&!this.#a)return;this.#r=e,this.#a=!1;let r=e&255,a=this.ids>>>2,l=!1;for(let{id:t,e:o}of this.#e){let n=!1;for(let x=0;x<r;x++)this.u32[a+x]===t&&(n=!0);if(n)this.#t(o),o.failed=!1;else if(!o.held&&!o.failed){if(l||(e&256)!==0){this.#a=!0;continue}this.hold(o),l=!0}}}},Ke=`
struct FluidRow {
  @align(16) origin_alpha: vec4<f32>,
  @align(4) gpu_id: u32,
  @align(4) slot: u32,
  @align(4) epoch: u32,
  @align(4) flags: u32,
  @align(8) shift: vec2<f32>,
  @align(8) carry: vec2<f32>,
}

`,Ze=`
struct FluidParams {
  @align(16) cells: vec4<f32>,
  @align(16) cell: vec4<f32>,
  @align(16) force: vec4<f32>,
  @align(16) sheet: vec4<f32>,
}

`,le=`
struct FluidRow {
  vec4 origin_alpha; // offset 0
  uint gpu_id; // offset 16
  uint slot; // offset 20
  uint epoch; // offset 24
  uint flags; // offset 28
  vec2 shift; // offset 32
  vec2 carry; // offset 40
}; // size 48

`,oe=`
struct FluidParams {
  vec4 cells; // offset 0
  vec4 cell; // offset 16
  vec4 force; // offset 32
  vec4 sheet; // offset 48
}; // size 64

`,Ue=(e,r,a)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${r}v = p - frame.camera_time.xyz;
  ${e}L = length(v);
  ${e}s = frame.fog_params.w;
  ${e}len = L - s;
  if (len <= 0.0) { return 0.0; }
  ${e}k = frame.fog_params.y;
  ${e}y0 = frame.camera_time.y + v.y * (s / L);
  ${e}h = k * v.y * (len / L);
  ${e}ca = clamp(k * (y0 - frame.fog_params.z), -80.0, 80.0);
  ${e}cb = clamp(k * (y0 - frame.fog_params.z) + h, -80.0, 80.0);
  ${e}shape = ${a("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,St=`
fn fog_share(p: vec3<f32>) -> f32 {${Ue("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Je=`
float fog_share(vec3 p) {${Ue("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,et=`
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
`,tt=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,rt=`uniform highp sampler2D scene_depth;
float scene_depth_at(ivec2 q) { return texelFetch(scene_depth, min(q, textureSize(scene_depth, 0) - 1), 0).r; }
`,b=1,A=2,L=4,G=8,ye={body:{tex:"",kinds:0,row:!1,blend:2},mask:{tex:"M",kinds:0,row:!1,blend:2},vsplat:{tex:"",kinds:0,row:!1,blend:1},dsplat:{tex:"",kinds:0,row:!1,blend:1},curl:{tex:"V",kinds:b,row:!1,blend:0},vort:{tex:"VWD",kinds:0,row:!1,blend:0},div:{tex:"V",kinds:b|A,row:!1,blend:0},jacobi0:{tex:"QB",kinds:b|A,row:!0,blend:0},jacobi:{tex:"QB",kinds:b|A,row:!1,blend:0},grad:{tex:"VQ",kinds:b|A,row:!1,blend:0},hsplat:{tex:"",kinds:0,row:!1,blend:1},hbody:{tex:"",kinds:0,row:!1,blend:1},wave:{tex:"H",kinds:b|L,row:!0,blend:0},advv:{tex:"V",kinds:b,row:!0,blend:0},advd:{tex:"VD",kinds:b|L,row:!0,blend:0}},de=e=>ye[e],De=(e,r)=>ye[e].tex+((e==="div"||e==="grad")&&r&A?"O":(e==="advd"||e==="wave")&&r&L?"M":""),se=e=>be(e)||e==="vsplat"||e==="dsplat"||e==="hsplat",be=e=>e==="body"||e==="hbody",at=e=>e==="jacobi0"||e==="jacobi",qe=(e,r,a,l)=>{let t=a==="x"?"y":"z",o=a==="x"?"-1, 0":"0, -1";return e&A?`mix(mix(${l}, at(O, ${r}, ${o}).${t}, at(O, ${r}, ${o}).x), at(O, ${r}, 0, 0).${t}, at(O, ${r}, 0, 0).x)`:l},st=e=>{let r=(a,l)=>qe(e,a,l,`at(V, ${a}, 0, 0).${l}`);return(e&b?`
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
  return vec4(r - l + u - d, 0.0, 0.0, 0.0);`)},Ae=(e,r)=>{let a=(l,t)=>r?`at(Q, clamp(p + vec2(${l}.0, ${t}.0), vec2(0.5), w.zw - 0.5) + row.carry, 0, 0).x`:`at(Q, p, ${l}, ${t}).x`;return`
  float m = ${a(0,0)};
  vec4 n = vec4(${a(-1,0)}, ${a(1,0)}, ${a(0,-1)}, ${a(0,1)})${e&b?" * vec4(step(1.0, p.x), step(p.x, w.z - 1.0), step(1.0, p.y), step(p.y, w.w - 1.0))":""};${e&A?`
  vec4 b = step(vec4(0.5), fract(at(B, p, 0, 0).y * vec4(0.5, 0.25, 0.125, 0.0625)));
  float s = dot(mix(n, vec4(m), b), vec4(1.0));`:`
  float s = n.x + n.y + n.z + n.w;`}
  return vec4(m * w.y * (1.0 - w.x) + w.x * 0.25 * (s * w.y - at(B, p, 0, 0).x), 0.0, 0.0, 0.0);`},lt=e=>{let r=(a,l)=>qe(e,a,l,`at(V, ${a}, 0, 0).${l} - at(Q, ${a}, 0, 0).x + at(Q, ${a}, ${l==="x"?"-1, 0":"0, -1"}).x`);return e&b?`
  vec2 a = max(p, vec2(1.5));
  return vec4(${r("vec2(a.x, p.y)","x")}, ${r("vec2(p.x, a.y)","y")}, 0.0, 0.0);`:`
  return vec4(pick(p.x < 1.0, 0.0, ${r("p","x")}), pick(p.y < 1.0, 0.0, ${r("p","y")}), 0.0, 0.0);`},ot=e=>`
  vec2 h = p + row.shift;
  vec2 c = at(V, h, 0, 0).xy;
  vec2 j = ${e&b?"vec2(1.0)":"step(h, P.cells.xy - 1.0)"};
  float y = 0.25 * (c.y + at(V, h, -1, 0).y + j.y * (at(V, h, 0, 1).y + at(V, h, -1, 1).y));
  float x = 0.25 * (c.x + at(V, h, 0, -1).x + j.x * (at(V, h, 1, 0).x + at(V, h, 1, -1).x));
  float k = P.cell.y / P.cell.x;
  vec2 a = h - k * vec2(c.x, y);
  vec2 b = h - k * vec2(x, c.y);
  vec2 o = vec2(lod(V, a / P.cells.xy).x, lod(V, b / P.cells.xy).y) * inside(h / P.cells.xy)${e&b?"":" * clamp(P.cells.xy + 0.5 - vec2(a.x, b.y), vec2(0.0), vec2(1.0))"};
  return vec4(clamp(o * P.cell.z, vec2(-1000.0), vec2(1000.0)), 0.0, 0.0);`,it=e=>`
  vec2 q = p / P.cells.zw + row.shift / P.cells.xy;
  vec2 g = 0.5 / P.cells.xy;
  vec2 v = vec2(lod(V, q + vec2(g.x, 0.0)).x, lod(V, q + vec2(0.0, g.y)).y)${e&b?"":" * min((1.0 - q) * P.cells.xy, vec2(1.0))"};
  vec2 o = q - v * P.cell.y / P.force.zw;
  float f = P.cell.w * inside(q)${e&b?" * inside(o)":""}${e&L?" * (1.0 - at(M, p * P.cells.xy / P.cells.zw, 0, 0).x)":""};
  return clamp(lod(D, o) * f, vec4(0.0), vec4(1000.0));`,ct=e=>`
  vec2 q = p + row.shift;
  vec2 c = at(H, q, 0, 0).xy;
  vec4 n = vec4(at(H, q, -1, 0).x, at(H, q, 1, 0).x, at(H, q, 0, -1).x, at(H, q, 0, 1).x);${e&L?`
  vec4 b = vec4(at(M, p, -1, 0).x, at(M, p, 1, 0).x, at(M, p, 0, -1).x, at(M, p, 0, 1).x);
  float s = dot(mix(n, vec4(c.x), b), vec4(1.0));`:`
  float s = dot(n, vec4(1.0));`}${e&b?`
  vec2 e = min(p, P.cells.xy - p);
  float g = clamp(1.0 - min(e.x, e.y) * 0.125, 0.0, 1.0);
  float f = inside(q / P.cells.xy) * (1.0 - 0.25 * g * g);`:`
  float f = inside(q / P.cells.xy);`}
  float a = (c.y + (s - 4.0 * c.x) * P.force.x) * P.cell.z;
  vec2 o = vec2((c.x + a) * P.cell.w, a);
  return vec4(${e&L?"mix(o, vec2(dot(n, 1.0 - b) / max(4.0 - dot(b, vec4(1.0)), 1.0), 0.0), at(M, p, 0, 0).x)":"o"} * f, 0.0, 0.0);`,nt={body:`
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
  return vec4((c.y - at(V, p, -1, 0).y - c.x + at(V, p, 0, -1).x) / P.cell.x${e&b?" * step(1.0, p.x) * step(1.0, p.y)":""}, 0.0, 0.0, 0.0);`,vort:`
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
  return vec4(max(1.0 - dot(c, c) / (s.z * s.z), 0.0) * dot(v.xy, c) / s.z * P.cell.y, 0.0, 0.0, 0.0);`,wave:ct,div:st,jacobi0:e=>Ae(e,!0),jacobi:e=>Ae(e,!1),grad:lt,advv:ot,advd:it},dt=(e,r)=>{let a=nt[e];return typeof a=="string"?a:a(r)},Me=e=>e.replace(/^( *)(?:float|vec[234]) (\w+) = /gm,"$1let $2 = "),Ne=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${oe}layout(std140) uniform Fluid { FluidParams P; };
`,Oe=`#define pick(c, a, b) ((c) ? (a) : (b))
`,ft=`{ return step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0); }
`,pt=`float inside(vec2 q) ${ft}`,ut=`#define at(t, p, x, y) texelFetch(t, clamp(ivec2(p) + ivec2(x, y), ivec2(0), textureSize(t, 0) - 1), 0)
#define lod(t, q) textureLod(t, q, 0.0)
${Oe}${pt}`,vt=`#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }
`,xt=e=>`${Ne}layout(location = 0) in vec4 i0;
layout(location = 1) in vec4 i1;
layout(location = 2) in vec4 i2;
flat out vec4 s;
flat out vec4 v;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  s = i0;
  v = ${e==="dsplat"?"i2":"i1"};
  gl_Position = i0.w == P.sheet.x${be(e)?" + 0.5":""} ? vec4((i0.xy + c * (i0.z + P.cell.x)) / P.force.zw * 2.0 - 1.0, 0.0, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`,mt=(e,r)=>Ne+(se(e)?`flat in vec4 s;
flat in vec4 v;
`:"")+(ye[e].row?`${le}layout(std140) uniform Row { FluidRow row; };
`:"")+[...De(e,r)].map(a=>`uniform sampler2D ${a};
`).join("")+(at(e)?`uniform vec4 w;
`:"")+ut+`out vec4 o_c;
vec4 run(vec2 p) {${dt(e,r)}
}
`+(se(e)?`void main() { o_c = run(gl_FragCoord.xy); }
`:`void main() {
  uvec4 b = floatBitsToUint(clamp(run(gl_FragCoord.xy), vec4(-6e4), vec4(6e4)));
  o_c = uintBitsToFloat((b + 0xFFFu + ((b >> 13u) & 1u)) & 0xFFFFE000u);
}
`),ht=`{
  vec3 o = p - flow_r.origin_alpha.xyz;
  vec2 q = mix(o.xz, o.xy, flow_p.sheet.y) / flow_p.force.zw;
  vec2 g = 0.5 / flow_p.cells.xy;
  vec2 w = clamp((1.0 - q) * flow_p.cells.xy, vec2(0.0), vec2(1.0));
  vec2 u = vec2(flow_at(q + vec2(g.x, 0.0)).x, flow_at(q + vec2(0.0, g.y)).y) * mix(vec2(1.0), w, flow_p.sheet.z);
  vec2 s = step(vec2(0.0), q) * step(q, vec2(1.0));
  float n = lift * length(u);
  return vec4(u.x, mix(n, u.y, flow_p.sheet.y), mix(u.y, n, flow_p.sheet.y), s.x * s.y * flow_p.sheet.x);
}
`,wt=`${oe}${le}layout(std140) uniform FlowP { FluidParams flow_p; };
layout(std140) uniform FlowR { FluidRow flow_r; };
uniform highp sampler2D flow_v;
vec4 flow_at(vec2 q) { return textureLod(flow_v, q, 0.0); }
vec4 fluid_at(vec3 p, float lift) ${ht}`,yt=`
  vec4 a = vec4(frame.view_proj[0][2], frame.view_proj[1][2], frame.view_proj[2][2], frame.view_proj[3][2]);
  vec4 b = vec4(frame.view_proj[0][3], frame.view_proj[1][3], frame.view_proj[2][3], frame.view_proj[3][3]);
  float n = dot(b.xyz, b.xyz);
  float k = dot(a.xyz, b.xyz) / max(n, 1e-12);
  float g = a.w - k * b.w;
  float q = pick(n < 1e-12, (z - d) / max(length(a.xyz), 1e-12), g / (d - k) - g / (z - k));
  return pick(d <= 0.0, 1.0, clamp(q / P.sheet.w, 0.0, 1.0));`,bt=(e,r)=>`
  vec2 q = uv + row.shift / P.cells.xy;
  vec4 dye = mix(${e} * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0), ${r}, row.origin_alpha.w);`,gt=`
  float a = (1.0 - exp(-dye.a)) * P.sheet.z * near;
  vec3 c = mix(dye.rgb / max(dye.a, 1e-6), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,ze=e=>`{
  vec2 e = 1.0 / P.cells.xy;
  float x = ripple_h(q + vec2(e.x, 0.0)) - ripple_h(q - vec2(e.x, 0.0));
  float y = ripple_h(q + vec2(0.0, e.y)) - ripple_h(q - vec2(0.0, e.y));
  vec2 k = clamp(q, vec2(0.0), vec2(1.0));
  return vec2(x, y) * (0.5 / P.cell.x * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0) * (1.0 - at(${e}, k * P.cells.xy, 0, 0).x));
}
`,Ie="dot(lod(H, q).xy, vec2(1.0, row.origin_alpha.w - 1.0))",Ve=(e,r)=>`#define at(t, p, x, y) texelFetch(t, clamp(ivec2(p), ivec2(0), textureSize(t, 0) - 1), 0)
float ripple_h(vec2 q) { return ${Ie.replace("lod(H, q)",`textureLod(${e}, q, 0.0)`)}; }
vec2 ripple_slope(vec2 q) ${ze(r)}`,_t=(e,r,a)=>`fn at(t: texture_2d<f32>, p: vec2<f32>, x: i32, y: i32) -> vec4<f32> { return textureLoad(t, clamp(vec2<i32>(p), vec2<i32>(0), vec2<i32>(textureDimensions(t)) - 1), 0); }
fn ripple_h(q: vec2<f32>) -> f32 { return ${Ie.replace("lod(H, q)",`textureSampleLevel(${e}, ${a}, q, 0.0)`)}; }
fn ripple_slope(q: vec2<f32>) -> vec2<f32> ${Me(ze(r))}`,Le="dot(g, vec2(0.6, 0.8 - 1.6 * P.sheet.y)) * P.sheet.z",Ft=`
  float s = ${Le};
  float a = min(abs(s), 1.0) * near;
  vec3 c = mix(vec3(step(0.0, s)), frame.fog_color.rgb, fog_share(p));
  return vec4(out_rgb(c) * a, a);`,Rt=(e,r)=>{let a=r?"v.wet":"v_wet",l=f=>r?Me(f):f,t=e[1].split(`
`)[2].trim(),o=(f,v)=>`  {${e[1].replace(/ at = [^\n]*/,` at = ${v};`).replace(/(d[pF]d[xy])\(at\)/g,"$1(wa)")}  ${f} = t;
  }
`,n=`
  ${e[1].split(`
`)[1].trim().replace(" at = "," wa = ")}
  ${t}
`+l(`  vec2 g = ripple_slope((${a}.xy - row.origin_alpha.xy) / P.force.zw);
  vec2 w = wa + g * P.force.y * ${a}.zw;
  vec2 i = step(r.xy, w) * step(w, r.zw - 0.001);
`)+(r?`  var own: vec4<f32>;
  var moved: vec4<f32>;
`:`  vec4 own, moved;
`)+o("own","wa")+o("moved","mix(wa, w, i.x * i.y)")+l(`  float glint = ${Le};
  vec4 t = vec4(mix(mix(own.rgb, moved.rgb, step(own.a, moved.a + 0.004)), vec3(step(0.0, glint)), min(abs(glint), 1.0)), own.a);
`),x="uv.zy - uv.xw) * 65535.0 / ";return r?[`${e[0]}${Ze}${Ke}@group(2) @binding(0) var<uniform> P: FluidParams;
@group(2) @binding(1) var<uniform> row: FluidRow;
@group(2) @binding(2) var wet_s: sampler;
@group(2) @binding(3) var wet_h: texture_2d<f32>;
@group(2) @binding(4) var wet_m: texture_2d<f32>;
${_t("wet_h","wet_m","wet_s")}`,n,", @location(3) wet: vec4<f32>",`v.wet = vec4<f32>(o.xy + ax.xy * c.x + ax.zw * c.y, (${x}ax.xw);`]:[`${e[0]}${oe}${le}layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
uniform highp sampler2D wet_h;
uniform sampler2D wet_m;
in vec4 v_wet;
${Ve("wet_h","wet_m")}`,n,"out vec4 v_wet;",`v_wet = vec4(o.xy + a_ax.xy * c.x + a_ax.zw * c.y, (${x.replace(/uv/g,"a_uv")}a_ax.xw);`]},$t="  return srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)));",Et="  return c;",Pt=e=>`#version 300 es
precision highp float;
precision highp int;
${e}${oe}${le}
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
out vec2 v_uv;
out vec3 v_p;
void main() {
  v_uv = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 q = v_uv * P.force.zw;
  v_p = row.origin_alpha.xyz + (P.sheet.y > 0.5 ? vec3(q, 0.0) : vec3(q.x, 0.0, q.y));
  gl_Position = frame.view_proj * vec4(v_p, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}
`,kt=(e,r,a,l)=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${e}${oe}${le}
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Fluid { FluidParams P; };
layout(std140) uniform Row { FluidRow row; };
uniform highp sampler2D D0;
uniform sampler2D D1;
in vec2 v_uv;
in vec3 v_p;
layout(location = 0) out vec4 o_color;
${a?`${Oe}${rt}float near_share(float z, float d) {${yt}
}
`:""}${Je}${r?"":et+tt}
vec3 out_rgb(vec3 c) {
${r?Et:$t}
}
${l?`${Ve("D0","D1")}vec4 sheet(vec2 g, vec3 p, float near) {${Ft}`:`vec4 sheet(vec4 dye, vec3 p, float near) {${gt}`}
}
void main() {
  vec2 uv = v_uv;${l?"":bt("texture(D0, q)","texture(D1, uv)")}
  o_color = sheet(${l?"ripple_slope(uv)":"dye"}, v_p, ${a?"near_share(gl_FragCoord.z, scene_depth_at(ivec2(gl_FragCoord.xy)))":"1.0"});
}
`,At=1/60,Bt=.95,P=8,N=256;function Tt(e){let r=new DataView(e.buffer,e.byteOffset,e.byteLength),a=8;if(e.byteLength<a+68||r.getUint16(0,!0)!==19799||r.getUint16(2,!0)!==1||r.getUint32(4,!0)!==e.byteLength)return null;let l=M=>r.getUint32(a+M,!0),t=M=>r.getFloat32(a+M,!0),o=l(20),n=[l(4),l(8)],x=[l(12),l(16)],f=l(24),v=t(32),h=t(36),F=l(0),g=(F&8)!==0,m=l(64),$=n[0]*n[1],D=68+4*o;if(e.byteLength!==a+D+(F&4?$/8:0)||F>15||F&4&&$%32||m>32||(g?o!==0:o<1)||o>40||f<1||f>4||!(v>0)||!(h>0))return null;for(let M of[...n,...x])if(M<1||M>1024)return null;let B=new Float32Array(64/4);B.set([...n,...x,v/n[0],At,t(40),t(44),t(48),t(52),v,h,0,F&1,t(56),t(60)]);let q=Float32Array.from({length:o},(M,W)=>t(68+4*W));if(![...B,...q].every(Number.isFinite))return null;let O=F&4?Uint8Array.from({length:$},(M,W)=>(r.getUint32(a+D+(W>>5)*4,!0)>>>(W&31)&1)*255):null;return{kind:(F&2?b:0)|(!g&&(O||m)?A:0)|(O?L:0)|(g?G:0),bodies:m>0,mask:O,grid:n,dye:x,n:o,instances:f,soft:t(60)>0,params:B,weights:q}}var Ut=(e,r,a)=>{let l=new Float32Array(e.params);return l[12]=r*4+a,l},Be=e=>{let r=e?new Float32Array(e.params):new Float32Array(16).fill(1);return r[12]=e?1:0,r[14]=e&&e.kind&b?0:1,r},Te=e=>{let r=e.grid[0]*e.grid[1];return e.kind&G?e.instances*r*8+(e.mask?r:0):e.instances*(r*(16+(e.kind&A?2:0)+(e.bodies?8:0))+16*e.dye[0]*e.dye[1])+(e.mask?r:0)},Dt=e=>e.kind&G?["H0","H1"]:["V0","V1","Q0","Q1","D0","D1","W","B",...e.bodies?["O"]:[]],qt=e=>e.kind&G?["H0"]:["V0","Q0","D0"],Mt=(e,r)=>e.kind&G?[r?"H1":"H0","M"]:r?["D0","D1"]:["D1","D0"];function Nt(e,r,a=0,l=!1){let t=m=>m&1?"V1":"V0",o=m=>m&1?"Q1":"Q0",n=m=>m&1?"D1":"D0",x=e*r,f=(m,$,D=[],B=-1,q=0)=>({pass:m,to:$,from:D,it:B,when:q}),v=m=>m&1?"H1":"H0",h=a&L?["M"]:[];if(a&G)return[f("hsplat",v(e),[],-1,2),...l?[f("hbody",v(e))]:[],f("wave",v(e+1),[v(e),...h])];let F=a&A?[l?"O":"M"]:[],g=h;return[...l?[f("body","O",[],-1,1),...g.map(m=>f("mask","O",[m],-1,1))]:[],f("vsplat",t(e),[],-1,2),f("dsplat",n(e),[],-1,2),f("curl","W",[t(e)]),f("vort",t(e+1),[t(e),"W",n(e)]),f("div","B",[t(e+1),...F]),...Array.from({length:r},(m,$)=>f($?"jacobi":"jacobi0",o(x+$+1),[o(x+$),"B"],$)),f("grad",t(e),[t(e+1),o(x+r),...F]),f("advv",t(e+1),[t(e)]),f("advd",n(e+1),[t(e),n(e),...g])]}function Ot(e,r,a,l){let t=a.field;for(let o=0;o<3;o++)l[o]=e.rowF(r,0+4*o);l[3]=1,l[4]=t[10],l[5]=t[11],l[6]=t[13],l[7]=a.ripple?1:0,l[8]=t[0],l[9]=t[1],l[10]=t[14],l[11]=t[4]}var zt=class{constructor(e,r,a){this.off=r,this.stats=a,this.u8=new Uint8Array(e.buffer),this.#e=new Uint32Array(e.buffer),this.#r=new Float32Array(e.buffer),this.#a=this.#t(0)}u8;#e;#r;#a;#s=!1;#t(e){return this.#e[this.off+e>>>2]}rowF(e,r){return this.#r[this.off+N*(1+e)+r>>>2]}row(e,r){return this.#e[this.off+N*(1+e)+r>>>2]}awake(e){return this.row(e,16)!==0&&(this.row(e,28)&1)!==0}sheet(e){return this.awake(e)&&(this.row(e,28)&4)===0}carries(e){return this.row(e,16)!==0&&(this.row(e,28)&2)!==0}painted(){for(let e=0;e<P;e++)if(this.carries(e)&&(this.row(e,28)&8)!==0)return e;return P}begin(){let e=this.stats,r=this.#t(0);e.steps=e.passes=e.draws=e.splats=e.bodies=e.uploaded=e.skipped=e.awake=0,this.#s=!1;for(let a=0;a<P;a++)this.awake(a)&&e.awake++;return r===this.#a?0:(this.#a=r,e.splats=Math.min(this.#t(8),1024),e.bodies=Math.min(this.#t(16),1280-e.splats),e.uploaded=this.recordBytes,e.totalSteps+=e.steps=Math.min(this.#t(4),2),e.steps)}rests(){return new Ye(this.#e,this.off+24,this.off+32)}get splatsAt(){return this.off+2304}get recordBytes(){return(this.stats.splats+this.stats.bodies)*48}get rowsDue(){return this.#s?!1:(this.stats.uploaded+=P*N,this.#s=!0)}nearest(e,r,a,l){let t=1/0,o=P;for(let n=0;n<P;n++){let x=this.carries(n)?l(n):void 0;if(x===void 0||x.ripple)continue;let f=this.off+N*(1+n)+0>>>2,v=x.field,h=v[13]>0,F=e-this.#r[f],g=r-this.#r[f+1],m=a-this.#r[f+2],$=h?g:m,D=h?m:g,B=F-Math.min(Math.max(F,0),v[10]),q=$-Math.min(Math.max($,0),v[11]),O=B*B+q*q+D*D;O<t&&(t=O,o=n)}return o}at(e){return this.#t(20)>>>4*e&7}},k=25,H=28,I=5,V=6;function It(e,r,a,l){let t=e.gl,o=e.st,n=e.graph,x=new Float32Array(4),f={H:t.RG16F,V:t.RG16F,Q:t.R16F,D:t.RGBA16F,W:t.R16F,B:t.R16F,O:t.RGBA16F},v=t.createBuffer(),h=t.createBuffer(),F=t.createVertexArray();t.bindBuffer(t.UNIFORM_BUFFER,v),t.bufferData(t.UNIFORM_BUFFER,(P+1)*N,t.DYNAMIC_DRAW),o.bindVertexArray(F),t.bindBuffer(t.ARRAY_BUFFER,h),t.bufferData(t.ARRAY_BUFFER,1280*48,t.DYNAMIC_DRAW),[0,16,32].forEach((i,s)=>{t.enableVertexAttribArray(s),t.vertexAttribPointer(s,4,t.FLOAT,!1,48,i),t.vertexAttribDivisor(s,1)}),o.bindVertexArray(e.emptyVao);let g=(i,s)=>{t.activeTexture(t.TEXTURE0+i),t.bindTexture(t.TEXTURE_2D,s)},m=(i,s,c)=>{for(let[p,d]of s){let w=t.getUniformBlockIndex(i,p);w!==t.INVALID_INDEX&&t.uniformBlockBinding(i,w,d)}o.useProgram(i);for(let[p,d]of c)t.uniform1i(t.getUniformLocation(i,p),d);return i},$=async(i,s)=>{let[c]=await e.compileAsync([[Pt(e.structs),kt(e.structs,i,(s&1)===1,s>1)]]);return m(c,[["Frame",0],["Fluid",I],["Row",V]],[["D0",k],["D1",k+1],...s&1?[["scene_depth",H]]:[]])},D=[[],[],[],[]],B=[!1,!1,!1,!1],q=null,O=async i=>{let s=e.mode,c=D[i],p=[];c[s]===void 0&&p.push($(e.main.hdr,i).then(d=>{c[s]=d})),q!==null&&c[s^1]===void 0&&p.push($(q.main.hdr,i).then(d=>{c[s^1]=d})),await Promise.all(p)};e.addVariant(async i=>{q=i,await Promise.all([0,1,2,3].filter(s=>B[s]).map(O))});let M=new Map,W=(i,s)=>{let c=s&de(i).kinds,p=i+c,d=M.get(p);return d===void 0&&M.set(p,d=e.compileAsync([[se(i)?xt(i):vt,mt(i,c)]]).then(([w])=>(m(w,[["Fluid",I],["Row",V]],[...De(i,c)].map((u,E)=>[u,k+E])),{p:w,w:t.getUniformLocation(w,"w")}))),d},ge=new Set,Se=async(i,s,c,p)=>{let d=t.createBuffer(),w=[],u=[];t.bindBuffer(t.UNIFORM_BUFFER,d),t.bufferData(t.UNIFORM_BUFFER,4096,t.STATIC_DRAW);let E=(_,S,C,X,Q,z)=>{if(ge.has(_))return;ge.add(_);let re=Ge(e,[C],X);w.push(re),u.push(()=>{o.bindFramebuffer(re.fb),o.viewport(0,0,4,4),o.depth(X),o.depthMask(!1),o.cull(!1),o.coverage(!1),o.blend(Q>0),Q===1?t.blendFunc(t.ONE,t.ONE):Q===2?t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA):Q===3&&t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),o.useProgram(S);for(let j of[0,I,V])t.bindBufferBase(t.UNIFORM_BUFFER,j,d);fe();for(let j=k;j<=H;j++)g(j,ce);o.bindVertexArray(z?F:e.emptyVao),z?t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,1):t.drawArrays(X?t.TRIANGLE_STRIP:t.TRIANGLES,0,X?4:3)})};for(let _ of i){let S=de(_.pass),C=_.to==="B"&&c.kind&A?t.RG16F:f[_.to[0]];E(`${_.pass}${c.kind&S.kinds}:${C}`,s[_.pass].p,C,!1,S.blend,se(_.pass))}for(let _ of p)E(`sheet${_}:${e.mode}`,D[_][e.mode],Xe(e,"fluid-sheet")[0],!0,3,!1);await e.firstDraws(u,()=>{for(let _ of w)_.free();t.deleteBuffer(d)})},ie=()=>{r.rowsDue&&(t.bindBuffer(t.UNIFORM_BUFFER,v),t.bufferSubData(t.UNIFORM_BUFFER,0,r.u8,r.off+N,P*N))},Z=new Map,J=r.rests(),_e=i=>Z.get(r.row(i,16))?.sets[r.row(i,20)],Fe=()=>{t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)},fe=()=>{for(let i=k;i<=H;i++)t.bindSampler(i,null)},Ce=(i,s,c,p,d)=>{for(let w=0;w<i.length;w++){let u=i[w];if(!(u.when>c)){o.useProgram(u.prog.p),o.bindFramebuffer(u.fb),o.viewport(0,0,u.w,u.h),u.clear&&t.clearBufferfv(t.COLOR,0,x),o.blend(u.blend>0),u.blend===1?t.blendFunc(t.ONE,t.ONE):u.blend===2&&t.blendFunc(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA),o.bindVertexArray(u.records>0?F:e.emptyVao),u.row>0&&t.bindBufferRange(t.UNIFORM_BUFFER,V,v,((u.row===1?p:d)?s:P)*N,48);for(let E=0;E<u.tex.length;E++)g(k+E,u.tex[E]);u.om>0&&t.uniform4f(u.prog.w,u.om,u.carry,u.w,u.h),u.records>0?t.drawArraysInstanced(t.TRIANGLE_STRIP,0,4,a.splats+(u.records===2?a.bodies:0)):t.drawArrays(t.TRIANGLES,0,3),a.passes++}}};n.addPass({name:"fluid",reads:[],writes:[],run(){let i=r.begin();J.frame();for(let s=0;i>0&&s<P;s++){let c=r.awake(s)?Z.get(r.row(s,16)):void 0;c!==void 0&&J.hold(c)}if(a.bytes=J.bytes,i!==0){ie(),a.splats+a.bodies>0&&(t.bindBuffer(t.ARRAY_BUFFER,h),t.bufferSubData(t.ARRAY_BUFFER,0,r.u8,r.splatsAt,r.recordBytes)),o.depth(!1),o.cull(!1),o.coverage(!1),fe();for(let s=0;s<P;s++){if(!r.awake(s))continue;let c=_e(s);if(c===void 0){a.skipped++;continue}let p=r.row(s,24);if(c.epoch!==p){c.epoch=p,c.k=0;for(let d=0;d<c.clears.length;d++)o.bindFramebuffer(c.clears[d]),t.clearBufferfv(t.COLOR,0,x);a.passes+=c.clears.length}t.bindBufferBase(t.UNIFORM_BUFFER,I,c.params);for(let d=0;d<i;d++)Ce(c.plans[c.k],s,d>0?0:a.splats>0?2:1,d===0,d===i-1),c.k^=1}a.totalPasses+=a.passes,t.activeTexture(t.TEXTURE0),Fe(),o.blend(!1),o.bindVertexArray(e.emptyVao)}}},"main");let pe=!1,ee=!1,ue=0,je=n.desc("depth-copy")===void 0&&!n.hasPass("vfx"),Re=()=>{pe=!1,ue>0&&n.desc("depth-copy")===void 0&&n.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"})},te=i=>{let s=_e(i);return s!==void 0&&s.epoch===r.row(i,24)?s:void 0},$e=i=>r.sheet(i)?te(i):void 0,ve=i=>{let s=t.createBuffer();return t.bindBuffer(t.UNIFORM_BUFFER,s),t.bufferData(t.UNIFORM_BUFFER,i,t.STATIC_DRAW),s},He=ve(Be(null)),ce=t.createTexture();o.bindTexture0(ce),t.texStorage2D(t.TEXTURE_2D,1,t.RG16F,1,1),o.bindTexture0(null),l.fluid={glsl:wt,program(i){m(i,[["FlowP",I],["FlowR",V]],[["flow_v",k]])},bindGl(i,s,c){let p=r.nearest(i,s,c,te),d=p<P?te(p):void 0;d!==void 0&&ie(),t.bindBufferBase(t.UNIFORM_BUFFER,I,d===void 0?He:d.flow),t.bindBufferRange(t.UNIFORM_BUFFER,V,v,p*N,48),t.bindSampler(k,null),g(k,d===void 0?ce:d.velocity[d.k]),t.activeTexture(t.TEXTURE0)},ripple:{tiles:Rt,program(i){m(i,[["Fluid",I],["Row",V]],[["wet_h",k],["wet_m",H]])},bindGl(i){let s=i<P&&r.awake(i)?te(i):void 0;if(s===void 0||!s.ripple||s.field[13]===0)return!1;ie(),t.bindBufferBase(t.UNIFORM_BUFFER,I,s.params),t.bindBufferRange(t.UNIFORM_BUFFER,V,v,i*N,48),t.bindSampler(k,null),t.bindSampler(H,null);let c=s.sheet[s.k];return g(k,c[0]),g(H,c[1]),!0}}},n.addPass({name:"fluid-sheet",writes:["main-color","depth"],reads:["depth","depth-copy","main-color"],needCopies(){ee=!1;for(let i=0;i<P;i++)$e(i)?.soft===!0&&(ee=!0);return ee},run(){let i=!1,s=ee&&n.desc("depth-copy")!==void 0;ee&&!s&&!pe&&(pe=!0,queueMicrotask(Re));for(let c=0;c<P;c++){let p=r.at(c),d=$e(p);if(d===void 0)continue;let w=d.soft&&s,u=D[(w?1:0)+(d.ripple?2:0)][e.mode],E=d.sheet[d.k];if(u===void 0){a.skipped++;continue}i||(i=!0,ie(),o.depth(!0),o.depthFunc(t.GREATER),o.depthMask(!1),o.cull(!1),o.coverage(!1),o.blend(!0),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),o.bindRange(0,e.frame.ring,0,256),o.bindVertexArray(e.emptyVao),fe()),o.useProgram(u),t.bindBufferBase(t.UNIFORM_BUFFER,I,d.params),t.bindBufferRange(t.UNIFORM_BUFFER,V,v,p*N,48),g(k,E[0]),g(k+1,E[1]),w&&g(H,n.texture("depth-copy")),t.drawArrays(t.TRIANGLE_STRIP,0,4),a.draws++}i&&(t.activeTexture(t.TEXTURE0),Fe())}},n.hasPass("post")?"post":void 0);let Ee;return{painted:i=>{let s=r.painted(),c=s<P?te(s):void 0;if(i.fresh=c!==Ee||a.steps>0,Ee=c,c===void 0)return!1;Ot(r,s,c,i.data);let p=c.now[c.k];return i.a=p[0],i.b=p[1],!0},async create(i,s){let c=(s.kind&G)!==0,p=c?2:0;B[p]=!0,s.soft&&(B[p+1]=!0);let d=[0,1].map(R=>Nt(R,s.n,s.kind,s.bodies)),w={};await Promise.all([...[...new Set(d[0].map(R=>R.pass))].map(async R=>{w[R]=await W(R,s.kind)}),O(p),s.soft?O(p+1):void 0]),await Se(d[0],w,s,s.soft?[p,p+1]:[p]);let u=[],E=[],_=[],S=!1,C=!1,X=()=>{S||(S=!0,Z.get(i)===z&&Z.delete(i),C&&(a.domains-=s.instances,s.soft&&--ue===0&&je&&n.dropTarget("depth-copy")),J.remove(z))},Q=()=>{for(let R of u)t.deleteBuffer(R);for(let R of _)t.deleteFramebuffer(R);for(let R of E)t.deleteTexture(R);u.length=_.length=E.length=0,z.sets=[]},z={sets:[],held:!1,poolBytes:Te(s),fill(){z.sets=j()},drop:Q},re=(R,Y,ae)=>{let K=t.createTexture();return E.push(K),o.bindTexture0(K),t.texStorage2D(t.TEXTURE_2D,1,R,Y,ae),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),K},j=()=>{let R=[],Y=null;s.mask&&(Y=re(t.R8,...s.grid),t.texSubImage2D(t.TEXTURE_2D,0,0,0,...s.grid,t.RED,t.UNSIGNED_BYTE,s.mask));for(let ae=0;ae<s.instances;ae++){let K=ve(Ut(s,i,ae)),Pe=Be(s),ke=ve(Pe),T={},xe={};u.push(K,ke),Y&&(T.M=Y);for(let U of Dt(s)){let[y,me]=U[0]==="D"?s.dye:s.grid,ne=xe[U]=t.createFramebuffer(),he=T[U]=re(U==="B"&&s.kind&A?t.RG16F:f[U[0]],y,me);if(_.push(ne),o.bindFramebuffer(ne),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,he,0),t.checkFramebufferStatus(t.FRAMEBUFFER)!==t.FRAMEBUFFER_COMPLETE)throw o.bindFramebuffer(null),o.bindTexture0(null),new Error(`texture ${U} cannot be drawn to`)}o.bindFramebuffer(null),o.bindTexture0(null),R.push({now:c?[[T.H0,null],[T.H1,null]]:[[T.D0,T.V0],[T.D1,T.V1]],ripple:c,k:0,epoch:0,soft:s.soft,params:K,field:Pe,flow:ke,velocity:[T.V0,T.V1],sheet:[0,1].map(U=>Mt(s,U).map(y=>y==="M"?Y??ce:T[y])),clears:qt(s).map(U=>xe[U]),plans:d.map(U=>U.map(y=>{let[me,ne]=y.to[0]==="D"?s.dye:s.grid;return{prog:w[y.pass],fb:xe[y.to],w:me,h:ne,tex:y.from.map(he=>T[he]),records:se(y.pass)?be(y.pass)?2:1:0,row:de(y.pass).row?y.pass==="jacobi0"?1:2:0,when:y.when,blend:de(y.pass).blend,clear:y.pass==="body",om:y.it<0?0:s.weights[y.it],carry:y.it===0?Bt:1}}))})}return R};return J.add(i,z),Z.set(i,z),C=!0,s.soft&&(ue++,Re()),a.domains+=s.instances,{bytes:Te(s),destroy:X}}}}var Vt=47;function Lt(e){let r=new DataView(e.buffer),a=r.getUint32(we.addr+16,!0);for(let l=0;l<a;l++){let t=we.addr+we.bytes+l*16;if(r.getUint32(t+0,!0)===Vt)return r.getUint32(t+4,!0)}return 0}function Ct(e){let r=e.render.seam,a={supported:!1,drawn:!1,domains:0,awake:0,steps:0,passes:0,draws:0,splats:0,bodies:0,uploaded:0,skipped:0,totalSteps:0,totalPasses:0};e.report?.("fluid2d",a);let l=null,t=e.core?Lt(e.core):0;if(r&&e.core&&t!==0){a.supported=r.kind==="webgpu"||r.graph.supports("rgba16f");let o=new zt(e.core,t,a),n=e.render.ext??e.gpu.ext??{};a.supported?l=r.kind==="webgpu"?null(r,o,a,n):It(r,o,a,n):n.fluid={glsl:`vec4 fluid_at(vec3 p, float lift) { return vec4(0.0); }
`},a.drawn=l!==null;let x=l;n.hooks?.fluid?.addPass(f=>x!==null&&x.painted(f))}e.addLoader({kind:23,async load(o,n,x){let f=new Uint8Array(await(await e.fetchBytes(o,n)).arrayBuffer()),v=Tt(f);if(v===null)throw{assetError:4};if(l===null)return{resource:{destroy(){}},residentKib:0,meta:f};try{let h=await l.create(x,v);if(n.aborted)throw h.destroy(),n.reason??new Error("aborted");return{resource:h,residentKib:Math.ceil(h.bytes/1024),meta:f}}catch(h){throw n.aborted?h:(console.warn(`[weft/fluid2d] ${o.artifact}: ${h?.message??h}`),{assetError:4})}}})}var jt=1910618135;export{jt as abi,Ct as installWorker};
