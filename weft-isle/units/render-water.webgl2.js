var ue={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},he={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},J=(t,o)=>t+o>>>2,le=18,_="water-scene",K=256,ye=80,_e={format:"rgba16f",sampled:!0,dynamic:!0};function be(t){let o=t.u32,i=o[J(t.desc,16)],n=t.base+o[J(t.desc,12)]>>>2;for(let a=0;a<i;a++){let e=n+a*4;if(o[e+0]!==le)continue;let s=o[e+2]>>>2;return o[e+3]<=ye?0:o[s]===0?1:o[s+1]===0?2:3}return 0}var ge=class{constructor(t,o,i,n,a,e){this.g=t,this.scene=o,this.full=i,this.plain=n,this.ready=a,this.report=e}#t=0;#e=!1;frame(t,o){let i=this.g,n=o||t===3,a=t>1&&this.ready(n)?n?1:2:0;if(this.#e&&a!==2&&(t!==1||o)&&(this.#e=!1,this.#t!==2&&i.dropTarget(_)),a===this.#t)return;let e=this.#t;if(this.#t=a,e>0&&i.removePass(this.full.name),e===2&&(i.removePass(_),this.#e||i.dropTarget(_)),a>0){let s=-1;for(let g of["main","decals-end","ssao-apply","ssr-apply"])s=Math.max(s,i.passIndex(g));let u=i.passes[s+1]?.name;a===2&&(this.#e||i.declareTarget(_,_e),this.#e=!0,i.addPass(this.scene,u)),i.addPass(a===2?this.full:this.plain,u)}this.report(a>0,a===1)}},ce=`
struct WaterBlock {
  vec4 params; // offset 0
  vec4 shores[4]; // offset 16
  vec4 bodies[512]; // offset 80
}; // size 8272

`,U=256,Q=7,$e=8,ee=64,ze=4,Te="0.5",ke="1.41421",je="2.7e-4",Re=(t,o)=>`
    ${t("n")} = float(j);
    ${t("r")} = ${$e}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${t("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${o} k = round(r * vec2(cos(w), sin(w)));
    ${t("e")} = length(k) / size;
    ${t("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,te=`#version 300 es
precision highp float;
uniform float u_size;
out vec4 c;
void main() {
  float size = u_size;
  vec2 uv = gl_FragCoord.xy / size;
  vec4 o = vec4(0.0);
  for (int j = 1; j <= ${ee}; j++) {${Re(t=>`float ${t}`,"vec2")}
  }
  c = o * ${(Math.sqrt(2/ee)/6.4).toFixed(7)} + 0.5;
}`,de="0.0397887",Ee="0.02",ae="0.8",Fe="1.5",N="0.35",V="0.06",Ue="smoothstep(0.35, 0.9, 0.5 * min(rim * 2.0, 1.0) + 0.12 * pow(rim, 6.0) + (lace.x + lace.z - 1.0) * 1.9)",re="dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(v_world, 1.0))",oe=`  vec4 behind = texelFetch(t_wscene, ivec2(gl_FragCoord.xy), 0);
`,Ie=(t,o,i,n)=>`  ${t} wide_m = wa.shores[${i} >> 6${n}][(${i} >> 4${n}) & 3${n}] * clamp(0.65 + (slow.x + slow.z - 1.0) * 1.6, 0.25, 1.2);
  ${t} deep = max(behind.a - w0, 0.0) * abs(frame.camera_time.y - ${o}.y) / w0;
  ${t} rim = clamp(max(1.0 - deep / wide_m, 0.4 * (3.56 * (${o}.y - at.y) - deep) / wide_m), 0.0, 1.0) * step(behind.a, 65000.0) * clamp(1024.0 * wide_m / max(abs(frame.camera_time.y - ${o}.y), 1.0) - 1.0, 0.0, 1.0);
`,me=`layout(std140) uniform Water { WaterBlock wa; };
`,ne=`vec3 swell_at(int s, vec2 r, float d) {
  vec3 o = vec3(0.0);
  for (int j = s + 4; j < s + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), g = 2.0 - d * k * ${de};
    if (g <= 0.0) break;
    float a = dot(w.xy, r) + w.w, h = w.z * min(g, 1.0);
    o += h * vec3(w.xy * (cos(a) / k), sin(a));
  }
  return o * vec3(vec2(wa.bodies[s + 3].x), 1.0);
}
`,qe=(t=!1,o=0)=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
${ce}
layout(std140) uniform Frame { FrameUniforms frame; };
${me}uniform int u_body;
out vec3 v_world;
${t?`out vec2 v_r;
${ne}void main() {
  int s = int(wa.bodies[u_body + 4].w);
  vec4 at = wa.bodies[s], box = wa.bodies[s + 1], e = wa.bodies[s + 2];
  vec2 c = wa.bodies[u_body + 1].xy, k = vec2(float(gl_VertexID >> 1), float(gl_InstanceID + (gl_VertexID & 1))) - at.w * 0.5;
  vec2 l = max(floor(abs(k) / 24.0) - 1.0, 0.0);
  vec2 q = clamp(sign(k) * mix(e.w * vec2(ivec2(1) << ivec2(l)) * (abs(k) - 24.0 * l), vec2(1e9), greaterThanEqual(abs(k) * 2.0, vec2(at.w))), box.xy, box.zw);
  v_r = vec2(q.x * c.x - q.y * c.y, q.x * c.y + q.y * c.x);
  vec3 m = swell_at(s, v_r, length(vec3(q - e.xy, e.z)));
  vec2 p = q + vec2(m.x * c.x + m.y * c.y, m.y * c.x - m.x * c.y) * clamp(min(q - box.xy, box.zw - q) * wa.bodies[s + 3].y, 0.0, 1.0);
  v_world = at.xyz + vec3(p.x * c.x - p.y * c.y, m.z, p.x * c.y + p.y * c.x);`:`void main() {
  vec4 at = wa.bodies[u_body], ax = wa.bodies[u_body + 1];
  vec2 q = (vec2(float(gl_VertexID >> 1), float(gl_InstanceID + (gl_VertexID & 1))) / ${o>0?"floor(at.w)":"at.w"} * 2.0 - 1.0) * ax.zw;
  vec2 p = vec2(q.x * ax.x - q.y * ax.y, q.x * ax.y + q.y * ax.x);
  float h = 0.0;
  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    h += w.z * sin(dot(w.xy, p) + w.w);
  }
  v_world = at.xyz + vec3(p.x, h, p.y);`}
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,ie=`${ce}
${me}uniform int u_body;
uniform vec2 u_rect;
uniform highp sampler2D t_wscene;
uniform highp sampler2D t_wsea;
in vec3 v_world;
`,Pe=`in vec2 v_r;
${ne}`,Ae=(t,o,i=!1,n=!1,a=!1,e=!1)=>`${t?"":`
vec4 wa_under(vec2 q, vec4 base, float w0) {
  vec2 f = q - 0.5;
  ivec2 c = ivec2(f);
  vec2 t = f - vec2(c);
  vec4 sum = base * 1e-4;
  float k = 1e-4;
  for (int j = 0; j < 4; j++) {
    ivec2 o = ivec2(j & 1, j >> 1);
    vec4 s = texelFetch(t_wscene, min(c + o, ivec2(u_rect) - 1), 0);
    vec2 g = mix(1.0 - t, t, vec2(o));
    float g1 = g.x * g.y * step(w0, s.a);
    sum += s * g1;
    k += g1;
  }
  return sum / k;
}
vec4 wa_texel(vec2 p) { return texelFetch(t_wscene, ivec2(clamp((p * 0.5 + 0.5) * u_rect, vec2(0.0), u_rect - 1.0)), 0); }
vec4 wa_mirror(vec3 o, vec3 r, float w0, float sl, float vy, float jit) {
  mat4 vp = frame.view_proj;
  float dw = dot(vec3(vp[0].w, vp[1].w, vp[2].w), r), reach = min(w0 * 4.0 + 20.0, 0.8 * w0 / max(-dw, 1e-4));
  vec4 a = vp * vec4(o, 1.0), c = vp * vec4(o + r * reach, 1.0);
  vec2 p0 = a.xy / a.w, d = c.xy / c.w - p0;
  vec2 sg = vec2(greaterThanEqual(d, vec2(0.0))) * 2.0 - 1.0, e = (sg * vec2(1.25, 1.0) - p0) / (sg * max(abs(d), vec2(1e-6)));
${a?`  float span = clamp(min(e.x, e.y), 0.0, 1.0), any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
  int steps = any < 1.0 ? 16 : 4;
`:""}  float stp = ${a?"span / float(steps)":"clamp(min(e.x, e.y), 0.0, 1.0) / 16.0"}, k0 = 1.0 / a.w, dk = 1.0 / c.w - k0;
  float y0 = o.y - frame.camera_time.y, h0 = y0 * k0, dh = (o.y + r.y * reach - frame.camera_time.y) / c.w - h0;
  float lo = 0.0, hi = 0.0, found = 0.0, last = a.w;
${a?`  if (steps > 4) {
    float over = 0.0;
    for (int j = 1; j <= 6; j++) {
      float s = span * float(j) / 6.0, z = wa_texel(p0 + d * s).a;
      over += step(y0 - 0.02, (h0 + dh * s) * z) * step(z, 6e4);
    }
    if (over == 0.0) steps = 0;
  }
`:""}  for (int j = 1; j <= ${a?"steps":"16"}; j++) {
    float s = stp * float(j), wr = 1.0 / (k0 + dk * s), z = wa_texel(p0 + d * s).a, gap = wr - z;
    float new_hit = step(0.0, gap) * step(y0 - 0.02, (h0 + dh * s) * z) * step(gap, 0.5 + 2.0 * abs(wr - last)) * (1.0 - found);
    lo = mix(lo, s - stp, new_hit);
    hi = mix(hi, s, new_hit);
    found += new_hit;
    last = wr;
  }
${a?`  float sure = 0.0, far = reach;
  if (found > 0.0) {
`:""}  for (int j = 0; j < 5; j++) {
    float s = (lo + hi) * 0.5, in_front = step(1.0 / (k0 + dk * s), wa_texel(p0 + d * s).a);
    lo = mix(lo, s, in_front);
    hi = mix(s, hi, in_front);
  }
  vec2 p = p0 + d * hi;
  vec4 s = wa_texel(p);
  float wr = 1.0 / (k0 + dk * hi), near = clamp(2.0 - (wr - s.a) / (0.1 + 0.02 * wr), 0.0, 1.0);
  vec4 at = wa.bodies[u_body];
  vec2 q = o.xz + r.xz * (reach * hi * wr / c.w) - at.xz;
  float top = at.y - frame.camera_time.y;
${a?`    int sw = int(wa.bodies[u_body + 4].w);
    vec2 u = q + at.xz - wa.bodies[sw].xz;
    float ud = length(vec3(q + at.xz - frame.camera_time.xz, top));
    top += swell_at(sw, u - swell_at(sw, u, ud).xy, ud).z;
`:n?"":`  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    top += w.z * sin(dot(w.xy, q) + w.w);
  }
`}  near *= clamp(((h0 + dh * hi) * s.a - top) * 50.0 + 1.0, 0.0, 1.0);
  ${a?"":"float "}sure = found * near * clamp((1.0 - max(abs(p.x) * 0.8, abs(p.y))) * 10.0, 0.0, 1.0) * clamp(4.0 - 4.0 * wr / c.w, 0.0, 1.0);
${a?`  far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure));
  }
  float`:"  float far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure)), any = clamp(sl * 40.0 - 0.4, 0.0, 1.0),"} all = 0.0;
  vec4 mid = a + vp * vec4(r * far, 0.0), up = vp[1] * (2.0 * sl * far), sum = vec4(0.0);
  for (int j = 0; j < 4; j++) {
    float u = (float(j) + jit) / 4.0, t = 0.5513 * log(u / (1.0 - u));
    vec4 v = mid + up * max(t, -0.5 * r.y / max(sl, 1e-5));
    vec2 m2 = v.xy / max(v.w, 1e-6);
    vec4 m = wa_texel(m2);
    float g = max(vy + sl * t, 0.0) + 1e-4, k = g * step(w0, m.a) * step(m.a, 6e4) * step(1e-6, v.w) * clamp((1.0 - max(abs(m2.x) * 0.8, abs(m2.y))) * 10.0, 0.0, 1.0) * max(any, sure);
    sum += vec4(m.rgb * k, k);
    all += g;
  }
  return vec4(sum.rgb / max(sum.a, 1e-6), sum.a / all);
}`}
void main() {
  vec4 at = wa.bodies[u_body], k2 = wa.bodies[u_body + 2], k3 = wa.bodies[u_body + 3];
${a?`  int sw = int(wa.bodies[u_body + 4].w);
  vec4 how = wa.bodies[sw + 3];
`:""}  vec2 p = ${a?"v_r + wa.bodies[sw].xz":"v_world.xz"} - at.xz, dx = dFdx(${a?"v_r":"v_world.xz"}), dy = dFdy(${a?"v_r":"v_world.xz"}), tilt = vec2(0.0);${o>0?`
  o_vel = vec4(0.0, 0.0, -min(fract(at.w) * length(vec4(dx, dy)) / max(abs(dx.x * dy.y - dx.y * dy.x), 1e-9), 100.0), 1.0);`:""}
  float lost = 0.0;
${a?`  vec3 m = vec3(0.0);
  float kept = 0.0, away = length(frame.camera_time.xyz - v_world);
  for (int j = sw + 4; j < sw + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), near = 2.0 - away * k * ${de};
    if (near <= 0.0) break;
    float g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy)), a = dot(w.xy, v_r) + w.w, h = w.z * min(near, 1.0), f = h * exp(g * g * -0.125);
    tilt += w.xy * (f * cos(a));
    m += vec3(w.xy * w.xy, w.x * w.y) * (f * sin(a) / k);
    kept += k * k * h * h;
    lost += k * k * (h * h - f * f);
  }
  m *= how.x;
  tilt = vec2((1.0 - m.y) * tilt.x + m.z * tilt.y, (1.0 - m.x) * tilt.y + m.z * tilt.x) / max((1.0 - m.x) * (1.0 - m.y) - m.z * m.z, 0.05);
  float fold = m.x + m.y;
`:n?"":`  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    float g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy)), f = exp(g * g * -0.125);
    tilt += w.xy * (w.z * f * cos(dot(w.xy, p) + w.w));
    lost += dot(w.xy, w.xy) * w.z * w.z * (1.0 - f * f);
  }
`}  float wide = 0.25 * (dot(dx, dx) + dot(dy, dy));
  for (int j = 8; j < ${i&&a?14:16}; j += ${i&&!a?4:2}) {
    vec4 m = wa.bodies[u_body + j], a = wa.bodies[u_body + j + 1];
${a?`    float amt = j == 8 ? clamp(1.0 - kept / max(a.w, 1e-12), 0.0, 1.0) : ${i?"j == 12 ? 2.0 : ":""}1.0;
`:""}    mat2 turn = mat2(m.x, -m.y, m.y, m.x);
    vec4 s = (textureGrad(t_wsea, turn * p - m.zw, turn * dx, turn * dy) - ${Te}) * ${a?"a.z * sqrt(amt)":i?`(a.z * ${ke})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    vec2 u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    float q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${a?"amt * ":i?"2.0 * ":""}a.w * q / (q + ${je});${a?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${a?`  float ${e?"crest":"white"} = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${Ee} * how.w * how.w + 1e-12)));
`:""}${e?`  mat4 vp = frame.view_proj;
  float w0 = ${re};
${oe}  vec4 lace = textureGrad(t_wsea, p * ${N}, dx * ${N}, dy * ${N}), slow = textureGrad(t_wsea, p * ${V} - wa.bodies[u_body + 8].zw, dx * ${V}, dy * ${V});
${Ie("float","v_world","u_body","")}  float white = ${a?"max(crest, ":""}${Ue} * min(rim * 5.0, 1.0)${a?")":""};
`:""}  vec3 n = normalize(vec3(-tilt.x, 1.0, -tilt.y)), eye = frame.camera_time.xyz - v_world;
  float len = length(eye);
  vec3 V = eye / len, R = reflect(-V, n);
  R.y = abs(R.y) + 1e-3;
  vec3 N = normalize(V + R);
  float r2 = k3.w * k3.w, rough = ${a||e?"mix(min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0), 1.0, white)":"min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0)"}, fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float F = ${a||e?"(0.02 + 0.98 * fv * fv * fv * fv * fv) * (1.0 - white)":"0.02 + 0.98 * fv * fv * fv * fv * fv"}, expo = lighting.exposure_flags.x;
${t?`  vec3 T = ${a?"(1.0 - white) * ":""}exp(-k2.rgb * ${Fe}), body = ${a||e?"mix(":""}k3.rgb * (1.0 - T)${a||e?`, vec3(${ae}), white)`:""};
  vec3 lit = pbr_light(v_world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, 1.0, body * sh9_irradiance(N) / PI);
  float alpha = 1.0 - (1.0 - F) * dot(T, vec3(1.0 / 3.0));
  o = vec4(out_rgb(mix(lit * expo / alpha, frame.fog_color.rgb, fog_share(v_world))), alpha);
}`:`${e?`  float per = len / w0;
`:`  mat4 vp = frame.view_proj;
  float w0 = ${re}, per = len / w0;
${oe}`}  float d0 = max(behind.a - w0, 0.0) * per;
  vec3 bend = vec3(n.x, 0.0, n.z) * (-0.25 * k2.w * min(d0, 4.0) / w0);
  vec2 off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  vec4 seen = wa_under(clamp(gl_FragCoord.xy + off * u_rect * 0.5, vec2(0.5), u_rect - 0.5), behind, w0);
  vec3 T = ${a||e?"(1.0 - white) * ":""}exp(-k2.rgb * (max(seen.a - w0, 0.0) * per)), body = ${a||e?"mix(":""}k3.rgb * (1.0 - T)${a||e?`, vec3(${ae}), white)`:""};
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy + float(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715))));
  vec4 hit = wa_mirror(v_world, R, w0, sqrt(0.5 * r2 * r2 + 0.25 * lost), max(V.y, 0.0), mix(0.5, 0.25 + 0.5 * ign, float((frame.flags >> 3) & 1u)));
  float sure = hit.a;
  vec3 lit = pbr_light(v_world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, 1.0 - sure, body * sh9_irradiance(N) / PI);
  vec3 past = T * (1.0 - F);
  float mirrored = F * sure;
  vec3 c = mix(lit * expo, frame.fog_color.rgb * (1.0 - past - mirrored), fog_share(v_world)) + seen.rgb * past + hit.rgb * mirrored;
  o = vec4(mix(behind.rgb, c, clamp(d0 * max(V.y, dot(V, n)) * 20.0, 0.0, 1.0)), 1.0);
}`}
`,S=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,De=`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
uniform highp sampler2D t_color;
uniform highp sampler2D t_depth;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  mat4 vp = frame.view_proj;
  vec4 r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z), r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  float al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  o = vec4(texelFetch(t_color, p, 0).rgb, min((r2.w - al * r3.w) / max(texelFetch(t_depth, p, 0).r - al, 1e-9), 65000.0));
}`,se=11,k=27,I=4;function Le(t,o,i,n,a){let e=t.gl,s=t.st,u=e.createBuffer();e.bindBuffer(e.UNIFORM_BUFFER,u),e.bufferData(e.UNIFORM_BUFFER,8272,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,se,u);let g=new Uint32Array(16),v=new Uint32Array(16),x=0,j=!0,T=!1,$=0,B=(r,l,c)=>{let w=e.getUniformBlockIndex(r,l);w!==e.INVALID_INDEX&&e.uniformBlockBinding(r,w,c)},h=[],q=null,M=!1,X=!0,C=!1,P=r=>console.error("[weft/render-water] program",r),R=(r,l,c,w=!1,m=!1,p=!1)=>{let z=r+(c?2:0)+(w?4:m?8:0)+(p?16:0);h[z]=null;let f=o.source(m?ie+Pe:ie,Ae(c,i,a,w,m,p),l),b=t.compileAsync([[qe(m,i).replace("GLSL_STRUCTS",t.structs),i>0?f.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):f]]).then(([d])=>{o.program(d);for(let[E,F]of[["Frame",0],["Draw",1],["Lighting",2],["Water",se]])B(d,E,F);s.useProgram(d),e.uniform1i(e.getUniformLocation(d,"t_wscene"),k),e.uniform1i(e.getUniformLocation(d,"t_wsea"),I),h[z]={p:d,body:e.getUniformLocation(d,"u_body"),rect:e.getUniformLocation(d,"u_rect"),w:0,h:0}}).catch(P);return c||w||m||p||M?b:(M=!0,Promise.all([b,t.compileAsync([[S,De.replace("GLSL_STRUCTS",t.structs)]]).then(([d])=>{B(d,"Frame",0),s.useProgram(d),e.uniform1i(e.getUniformLocation(d,"t_color"),k),e.uniform1i(e.getUniformLocation(d,"t_depth"),k+1),q=d}).catch(P)]).then(()=>{}))},A=e.createTexture(),ve=()=>t.opening?(t.compile(S,te,O),Promise.resolve()):t.compileAsync([[S,te]]).then(([r])=>O(r)).catch(P),O=r=>{s.bindTextureUnit(I,A),e.activeTexture(e.TEXTURE0+I),e.texStorage2D(e.TEXTURE_2D,Q,e.RGBA8,U,U),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR);let l=a?null:e.getExtension("EXT_texture_filter_anisotropic");l&&e.texParameterf(e.TEXTURE_2D,l.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(ze,e.getParameter(l.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),e.activeTexture(e.TEXTURE0);let c=e.createFramebuffer(),w=e.getUniformLocation(r,"u_size");s.useProgram(r),s.bindVertexArray(t.emptyVao),s.cull(!1),s.depth(!1),s.blend(!1),s.bindFramebuffer(c);for(let m=0;m<Q;m++)e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,A,m),s.viewport(0,0,U>>m,U>>m),e.uniform1f(w,U>>m),e.drawArrays(e.TRIANGLES,0,3);s.bindFramebuffer(null),e.deleteFramebuffer(c),e.deleteProgram(r),C=!0},G=r=>{let l=R(t.mode,t.main.hdr,r);return X&&(X=!1,l=Promise.all([l,ve()]).then(()=>{}),t.addVariant(c=>R(t.mode^1,c.main.hdr,!c.main.hdr))),l},we=r=>{let l=h[r?t.mode+2:t.mode];if(l===void 0&&G(r),l&&!j&&h[(r?6:4)+t.mode]===void 0&&R(t.mode,t.main.hdr,r,!0),l&&T&&h[(r?10:8)+t.mode]===void 0&&R(t.mode,t.main.hdr,r,!1,!0),l&&$&&!r)for(let c of[16,24])h[c+t.mode]===void 0&&(c===16||T)&&R(t.mode,t.main.hdr,!1,!1,c===24,!0);return!!l&&C&&(r||q!==null)},D=(r,l)=>{e.activeTexture(e.TEXTURE0+r),e.bindTexture(e.TEXTURE_2D,l),e.activeTexture(e.TEXTURE0)},W=r=>{s.useProgram(r),s.bindVertexArray(t.emptyVao),s.cull(!1),s.bindRange(0,t.frame.ring,0,256)},pe={name:_,reads:["main-out","depth-copy"],writes:[_],run(r,l){W(q),s.depth(!1),s.blend(!1),D(k,l.texture("main-out")),D(k+1,l.texture("depth-copy")),r.drawArrays(r.TRIANGLES,0,3)}},L=i>0?["main-color","depth","out:velocity"]:["main-color","depth"],Y=r=>({name:"water",reads:r?L:[...L,_],writes:L,run(l,c){let w=r?t.mode+2:t.mode,m=(j?null:h[w+4])??h[w],p=h[w+8],z=r?null:h[w+16],f=r?null:h[w+24],b=y=>p&&v[y]>0?($>>y&1)!==0&&f||p:($>>y&1)!==0&&z||m,d=b(0);c.passes[c.passIndex("probes")]?.run(l,c),W(d.p),s.bindRange(1,t.frame.ring,0,32),s.bindRange(2,t.frame.ring,256,512),s.depth(!0),s.depthMask(!0),s.blend(r),s.bindTextureUnit(I,A);let E=r?0:c.rectW(_),F=r?0:c.rectH(_);r||D(k,c.texture(_));for(let y=0;y<x;y++){let xe=p&&v[y]>0,H=xe?v[y]:g[y],Z=b(y);Z!==d&&s.useProgram((d=Z).p),(E!==d.w||F!==d.h)&&(d.w=E,d.h=F,l.uniform2f(d.rect,E,F)),l.uniform1i(d.body,y*(K>>>4)),l.drawArraysInstanced(l.TRIANGLE_STRIP,0,2*H+2,H)}}}),fe=new ge(t.graph,pe,Y(!1),Y(!0),we,n);return{start:G,frame:(r,l)=>fe.frame(r,l),upload(r,l,c,w,m){e.bindBuffer(e.UNIFORM_BUFFER,u),e.bufferSubData(e.UNIFORM_BUFFER,l,m.u8,c,w),x=Math.min(m.f32[c>>>2],16),j=m.f32[(c>>>2)+2]!==0;let p=m.f32,z=c+80>>>2;T=!1,$=0;for(let f=0;f<x;f++){let b=z+f*(K>>>2);p[(c+16>>>2)+f]>0&&($|=1<<f),g[f]=p[b+3],v[f]=p[b+19]>=16?p[z+p[b+19]*4+3]:0,v[f]>0&&(T=!0)}}}}function Ne(t){let o=t.render.seam,i=t.render.ext;if(!o||!i||i.water)return;o.kind==="webgpu"?o.graph.declareTarget("depth",{format:o.depthTarget,sampled:!0,samples:o.main.samples}):o.graph.declareTarget("depth-copy",{format:o.depthTarget,sampled:!0,copyOf:"depth"});let n=t.options?.water==="start",a=(v,x)=>t.report?.("render-water",{active:v,plain:x}),e=t.core?new Uint32Array(t.core.buffer,he.addr+ue.runtimeCaps,8)[4]&255:0,s=e===1||e===2,u=null,g=()=>{};if(i.water={lit(v){let x=i.taa?.velocity??0;u=o.kind==="webgpu"?null(o,v,x,a,s):Le(o,v,x,a,s),n&&u.start(!o.main.hdr).then(g)},frame(v,x){u?.frame(be(v),x||!o.main.hdr)}},i.post??={want(){},flags(){i.water.frame(o.frame,!0)}},(i.targets??=[])[le]={cap:8272,unit:16,dstUnit:16,block:1,upload:(v,x,j,T,$)=>u?.upload(v,x,j,T,$)},a(!1,!1),n)return new Promise(v=>{g=v})}var Ve=585390918;export{Ve as abi,Ne as installWorker};
