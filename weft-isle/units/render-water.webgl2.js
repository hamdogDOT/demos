var he={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},ye={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},_e=256,le=1024;var ge=48,be=256,Be=1<<20,J=(a,o)=>a+o>>>2,Me=le*32,Ce=le*4,Oe=be*ge,ce=18,_="water-scene",K=256,$e=80,Te={format:"rgba16f",sampled:!0,dynamic:!0};function ze(a){let o=a.u32,i=o[J(a.desc,36)],n=a.base+o[J(a.desc,32)]>>>2;for(let t=0;t<i;t++){let e=n+t*4;if(o[e]!==ce)continue;let s=o[e+2]>>>2;return o[e+3]<=$e?0:o[s]===0?1:o[s+1]===0?2:3}return 0}var je=class{constructor(a,o,i,n,t,e){this.g=a,this.scene=o,this.full=i,this.plain=n,this.ready=t,this.report=e}#a=0;#e=!1;frame(a,o){let i=this.g,n=o||a===3,t=a>1&&this.ready(n)?n?1:2:0;if(this.#e&&t!==2&&(a!==1||o)&&(this.#e=!1,this.#a!==2&&i.dropTarget(_)),t===this.#a)return;let e=this.#a;if(this.#a=t,e>0&&i.removePass(this.full.name),e===2&&(i.removePass(_),this.#e||i.dropTarget(_)),t>0){let s=-1;for(let b of["main","decals-end","ssao-apply","ssr-apply"])s=Math.max(s,i.passIndex(b));let u=i.passes[s+1]?.name;t===2&&(this.#e||i.declareTarget(_,Te),this.#e=!0,i.addPass(this.scene,u)),i.addPass(t===2?this.full:this.plain,u)}this.report(t>0,t===1)}},de=`
struct WaterBlock {
  vec4 params; // offset 0
  vec4 shores[4]; // offset 16
  vec4 bodies[512]; // offset 80
}; // size 8272

`,U=256,Q=7,ke=8,ee=64,Re=4,Ee="0.5",Fe="1.41421",Ue="2.7e-4",Ie=(a,o)=>`
    ${a("n")} = float(j);
    ${a("r")} = ${ke}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${a("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${o} k = round(r * vec2(cos(w), sin(w)));
    ${a("e")} = length(k) / size;
    ${a("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,ae=`#version 300 es
precision highp float;
uniform float u_size;
out vec4 c;
void main() {
  float size = u_size;
  vec2 uv = gl_FragCoord.xy / size;
  vec4 o = vec4(0.0);
  for (int j = 1; j <= ${ee}; j++) {${Ie(a=>`float ${a}`,"vec2")}
  }
  c = o * ${(Math.sqrt(2/ee)/6.4).toFixed(7)} + 0.5;
}`,me="0.0397887",qe="0.02",te="0.8",Pe="1.5",N="0.35",V="0.06",Ae="smoothstep(0.35, 0.9, 0.5 * min(rim * 2.0, 1.0) + 0.12 * pow(rim, 6.0) + (lace.x + lace.z - 1.0) * 1.9)",re="dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(v_world, 1.0))",oe=`  vec4 behind = texelFetch(t_wscene, ivec2(gl_FragCoord.xy), 0);
`,De=(a,o,i,n)=>`  ${a} wide_m = wa.shores[${i} >> 6${n}][(${i} >> 4${n}) & 3${n}] * clamp(0.65 + (slow.x + slow.z - 1.0) * 1.6, 0.25, 1.2);
  ${a} deep = max(behind.a - w0, 0.0) * abs(frame.camera_pos.y - ${o}.y) / w0;
  ${a} rim = clamp(max(1.0 - deep / wide_m, 0.4 * (3.56 * (${o}.y - at.y) - deep) / wide_m), 0.0, 1.0) * step(behind.a, 65000.0) * clamp(1024.0 * wide_m / max(abs(frame.camera_pos.y - ${o}.y), 1.0) - 1.0, 0.0, 1.0);
`,ne=`layout(std140) uniform Water { WaterBlock wa; };
`,we=`vec3 swell_at(int s, vec2 r, float d) {
  vec3 o = vec3(0.0);
  for (int j = s + 4; j < s + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), g = 2.0 - d * k * ${me};
    if (g <= 0.0) break;
    float a = dot(w.xy, r) + w.w, h = w.z * min(g, 1.0);
    o += h * vec3(w.xy * (cos(a) / k), sin(a));
  }
  return o * vec3(vec2(wa.bodies[s + 3].x), 1.0);
}
`,Le=(a=!1,o=0)=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
${de}
layout(std140) uniform Frame { FrameUniforms frame; };
${ne}uniform int u_body;
out vec3 v_world;
${a?`out vec2 v_r;
${we}void main() {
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
}`,ie=`${de}
${ne}uniform int u_body;
uniform vec2 u_rect;
uniform highp sampler2D t_wscene;
uniform highp sampler2D t_wsea;
in vec3 v_world;
`,Ne=`in vec2 v_r;
${we}`,Ve=(a,o,i=!1,n=!1,t=!1,e=!1)=>`${a?"":`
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
${t?`  float span = clamp(min(e.x, e.y), 0.0, 1.0), any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
  int steps = any < 1.0 ? 16 : 4;
`:""}  float stp = ${t?"span / float(steps)":"clamp(min(e.x, e.y), 0.0, 1.0) / 16.0"}, k0 = 1.0 / a.w, dk = 1.0 / c.w - k0;
  float y0 = o.y - frame.camera_pos.y, h0 = y0 * k0, dh = (o.y + r.y * reach - frame.camera_pos.y) / c.w - h0;
  float lo = 0.0, hi = 0.0, found = 0.0, last = a.w;
${t?`  if (steps > 4) {
    float over = 0.0;
    for (int j = 1; j <= 6; j++) {
      float s = span * float(j) / 6.0, z = wa_texel(p0 + d * s).a;
      over += step(y0 - 0.02, (h0 + dh * s) * z) * step(z, 6e4);
    }
    if (over == 0.0) steps = 0;
  }
`:""}  for (int j = 1; j <= ${t?"steps":"16"}; j++) {
    float s = stp * float(j), wr = 1.0 / (k0 + dk * s), z = wa_texel(p0 + d * s).a, gap = wr - z;
    float new_hit = step(0.0, gap) * step(y0 - 0.02, (h0 + dh * s) * z) * step(gap, 0.5 + 2.0 * abs(wr - last)) * (1.0 - found);
    lo = mix(lo, s - stp, new_hit);
    hi = mix(hi, s, new_hit);
    found += new_hit;
    last = wr;
  }
${t?`  float sure = 0.0, far = reach;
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
  float top = at.y - frame.camera_pos.y;
${t?`    int sw = int(wa.bodies[u_body + 4].w);
    vec2 u = q + at.xz - wa.bodies[sw].xz;
    float ud = length(vec3(q + at.xz - frame.camera_pos.xz, top));
    top += swell_at(sw, u - swell_at(sw, u, ud).xy, ud).z;
`:n?"":`  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    top += w.z * sin(dot(w.xy, q) + w.w);
  }
`}  near *= clamp(((h0 + dh * hi) * s.a - top) * 50.0 + 1.0, 0.0, 1.0);
  ${t?"":"float "}sure = found * near * clamp((1.0 - max(abs(p.x) * 0.8, abs(p.y))) * 10.0, 0.0, 1.0) * clamp(4.0 - 4.0 * wr / c.w, 0.0, 1.0);
${t?`  far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure));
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
${t?`  int sw = int(wa.bodies[u_body + 4].w);
  vec4 how = wa.bodies[sw + 3];
`:""}  vec2 p = ${t?"v_r + wa.bodies[sw].xz":"v_world.xz"} - at.xz, dx = dFdx(${t?"v_r":"v_world.xz"}), dy = dFdy(${t?"v_r":"v_world.xz"}), tilt = vec2(0.0);${o>0?`
  o_vel = vec4(0.0, 0.0, -min(fract(at.w) * length(vec4(dx, dy)) / max(abs(dx.x * dy.y - dx.y * dy.x), 1e-9), 100.0), 1.0);`:""}
  float lost = 0.0;
${t?`  vec3 m = vec3(0.0);
  float kept = 0.0, away = length(frame.camera_pos - v_world);
  for (int j = sw + 4; j < sw + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), near = 2.0 - away * k * ${me};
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
  for (int j = 8; j < ${i&&t?14:16}; j += ${i&&!t?4:2}) {
    vec4 m = wa.bodies[u_body + j], a = wa.bodies[u_body + j + 1];
${t?`    float amt = j == 8 ? clamp(1.0 - kept / max(a.w, 1e-12), 0.0, 1.0) : ${i?"j == 12 ? 2.0 : ":""}1.0;
`:""}    mat2 turn = mat2(m.x, -m.y, m.y, m.x);
    vec4 s = (textureGrad(t_wsea, turn * p - m.zw, turn * dx, turn * dy) - ${Ee}) * ${t?"a.z * sqrt(amt)":i?`(a.z * ${Fe})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    vec2 u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    float q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${t?"amt * ":i?"2.0 * ":""}a.w * q / (q + ${Ue});${t?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${t?`  float ${e?"crest":"white"} = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${qe} * how.w * how.w + 1e-12)));
`:""}${e?`  mat4 vp = frame.view_proj;
  float w0 = ${re};
${oe}  vec4 lace = textureGrad(t_wsea, p * ${N}, dx * ${N}, dy * ${N}), slow = textureGrad(t_wsea, p * ${V} - wa.bodies[u_body + 8].zw, dx * ${V}, dy * ${V});
${De("float","v_world","u_body","")}  float white = ${t?"max(crest, ":""}${Ae} * min(rim * 5.0, 1.0)${t?")":""};
`:""}  vec3 n = normalize(vec3(-tilt.x, 1.0, -tilt.y)), eye = frame.camera_pos - v_world;
  float len = length(eye);
  vec3 V = eye / len, R = reflect(-V, n);
  R.y = abs(R.y) + 1e-3;
  vec3 N = normalize(V + R);
  float r2 = k3.w * k3.w, rough = ${t||e?"mix(min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0), 1.0, white)":"min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0)"}, fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float F = ${t||e?"(0.02 + 0.98 * fv * fv * fv * fv * fv) * (1.0 - white)":"0.02 + 0.98 * fv * fv * fv * fv * fv"}, expo = lighting.exposure_flags.x;
${a?`  vec3 T = ${t?"(1.0 - white) * ":""}exp(-k2.rgb * ${Pe}), body = ${t||e?"mix(":""}k3.rgb * (1.0 - T)${t||e?`, vec3(${te}), white)`:""};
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
  vec3 T = ${t||e?"(1.0 - white) * ":""}exp(-k2.rgb * (max(seen.a - w0, 0.0) * per)), body = ${t||e?"mix(":""}k3.rgb * (1.0 - T)${t||e?`, vec3(${te}), white)`:""};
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
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,Se=`#version 300 es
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
}`,se=11,j=27,I=4;function Xe(a,o,i,n,t){let e=a.gl,s=a.st,u=e.createBuffer();e.bindBuffer(e.UNIFORM_BUFFER,u),e.bufferData(e.UNIFORM_BUFFER,8272,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,se,u);let b=new Uint32Array(16),w=new Uint32Array(16),x=0,k=!0,z=!1,$=0,X=(r,l,c)=>{let v=e.getUniformBlockIndex(r,l);v!==e.INVALID_INDEX&&e.uniformBlockBinding(r,v,c)},h=[],q=null,B=!1,M=!0,C=!1,P=r=>console.error("[weft/render-water] program",r),R=(r,l,c,v=!1,m=!1,p=!1)=>{let T=r+(c?2:0)+(v?4:m?8:0)+(p?16:0);h[T]=null;let f=o.source(m?ie+Ne:ie,Ve(c,i,t,v,m,p),l),g=a.compileAsync([[Le(m,i).replace("GLSL_STRUCTS",a.structs),i>0?f.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):f]]).then(([d])=>{o.program(d);for(let[E,F]of[["Frame",0],["Draw",1],["Lighting",2],["Water",se]])X(d,E,F);s.useProgram(d),e.uniform1i(e.getUniformLocation(d,"t_wscene"),j),e.uniform1i(e.getUniformLocation(d,"t_wsea"),I),h[T]={p:d,body:e.getUniformLocation(d,"u_body"),rect:e.getUniformLocation(d,"u_rect"),w:0,h:0}}).catch(P);return c||v||m||p||B?g:(B=!0,Promise.all([g,a.compileAsync([[S,Se.replace("GLSL_STRUCTS",a.structs)]]).then(([d])=>{X(d,"Frame",0),s.useProgram(d),e.uniform1i(e.getUniformLocation(d,"t_color"),j),e.uniform1i(e.getUniformLocation(d,"t_depth"),j+1),q=d}).catch(P)]).then(()=>{}))},A=e.createTexture(),ve=()=>a.opening?(a.compile(S,ae,O),Promise.resolve()):a.compileAsync([[S,ae]]).then(([r])=>O(r)).catch(P),O=r=>{s.bindTextureUnit(I,A),e.activeTexture(e.TEXTURE0+I),e.texStorage2D(e.TEXTURE_2D,Q,e.RGBA8,U,U),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR);let l=t?null:e.getExtension("EXT_texture_filter_anisotropic");l&&e.texParameterf(e.TEXTURE_2D,l.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(Re,e.getParameter(l.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),e.activeTexture(e.TEXTURE0);let c=e.createFramebuffer(),v=e.getUniformLocation(r,"u_size");s.useProgram(r),s.bindVertexArray(a.emptyVao),s.cull(!1),s.depth(!1),s.blend(!1),s.bindFramebuffer(c);for(let m=0;m<Q;m++)e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,A,m),s.viewport(0,0,U>>m,U>>m),e.uniform1f(v,U>>m),e.drawArrays(e.TRIANGLES,0,3);s.bindFramebuffer(null),e.deleteFramebuffer(c),e.deleteProgram(r),C=!0},G=r=>{let l=R(a.mode,a.main.hdr,r);return M&&(M=!1,l=Promise.all([l,ve()]).then(()=>{}),a.addVariant(c=>R(a.mode^1,c.main.hdr,!c.main.hdr))),l},pe=r=>{let l=h[r?a.mode+2:a.mode];if(l===void 0&&G(r),l&&!k&&h[(r?6:4)+a.mode]===void 0&&R(a.mode,a.main.hdr,r,!0),l&&z&&h[(r?10:8)+a.mode]===void 0&&R(a.mode,a.main.hdr,r,!1,!0),l&&$&&!r)for(let c of[16,24])h[c+a.mode]===void 0&&(c===16||z)&&R(a.mode,a.main.hdr,!1,!1,c===24,!0);return!!l&&C&&(r||q!==null)},D=(r,l)=>{e.activeTexture(e.TEXTURE0+r),e.bindTexture(e.TEXTURE_2D,l),e.activeTexture(e.TEXTURE0)},W=r=>{s.useProgram(r),s.bindVertexArray(a.emptyVao),s.cull(!1),s.bindRange(0,a.frame.ring,0,256)},fe={name:_,reads:["main-out","depth-copy"],writes:[_],run(r,l){W(q),s.depth(!1),s.blend(!1),D(j,l.texture("main-out")),D(j+1,l.texture("depth-copy")),r.drawArrays(r.TRIANGLES,0,3)}},L=i>0?["main-color","depth","out:velocity"]:["main-color","depth"],Y=r=>({name:"water",reads:r?L:[...L,_],writes:L,run(l,c){let v=r?a.mode+2:a.mode,m=(k?null:h[v+4])??h[v],p=h[v+8],T=r?null:h[v+16],f=r?null:h[v+24],g=y=>p&&w[y]>0?($>>y&1)!==0&&f||p:($>>y&1)!==0&&T||m,d=g(0);c.passes[c.passIndex("probes")]?.run(l,c),W(d.p),s.bindRange(1,a.frame.ring,0,32),s.bindRange(2,a.frame.ring,_e,512),s.depth(!0),s.depthMask(!0),s.blend(r),s.bindTextureUnit(I,A);let E=r?0:c.rectW(_),F=r?0:c.rectH(_);r||D(j,c.texture(_));for(let y=0;y<x;y++){let ue=p&&w[y]>0,H=ue?w[y]:b[y],Z=g(y);Z!==d&&s.useProgram((d=Z).p),(E!==d.w||F!==d.h)&&(d.w=E,d.h=F,l.uniform2f(d.rect,E,F)),l.uniform1i(d.body,y*(K>>>4)),l.drawArraysInstanced(l.TRIANGLE_STRIP,0,2*H+2,H)}}}),xe=new je(a.graph,fe,Y(!1),Y(!0),pe,n);return{start:G,frame:(r,l)=>xe.frame(r,l),upload(r,l,c,v,m){e.bindBuffer(e.UNIFORM_BUFFER,u),e.bufferSubData(e.UNIFORM_BUFFER,l,m.u8,c,v),x=Math.min(m.f32[c>>>2],16),k=m.f32[(c>>>2)+2]!==0;let p=m.f32,T=c+80>>>2;z=!1,$=0;for(let f=0;f<x;f++){let g=T+f*(K>>>2);p[(c+16>>>2)+f]>0&&($|=1<<f),b[f]=p[g+3],w[f]=p[g+19]>=16?p[T+p[g+19]*4+3]:0,w[f]>0&&(z=!0)}}}}function Ge(a){let o=a.render.seam,i=a.render.ext;if(!o||!i||i.water)return;o.kind==="webgpu"?o.graph.declareTarget("depth",{format:o.depthTarget,sampled:!0,samples:o.main.samples}):o.graph.declareTarget("depth-copy",{format:o.depthTarget,sampled:!0,copyOf:"depth"});let n=a.options?.water==="start",t=(w,x)=>a.report?.("render-water",{active:w,plain:x}),e=a.core?new Uint32Array(a.core.buffer,ye.addr+he.runtimeCaps,8)[4]&255:0,s=e===1||e===2,u=null,b=()=>{};if(i.water={lit(w){let x=i.taa?.velocity??0;u=o.kind==="webgpu"?null(o,w,x,t,s):Xe(o,w,x,t,s),n&&u.start(!o.main.hdr).then(b)},frame(w,x){u?.frame(ze(w),x||!o.main.hdr)}},i.post??={want(){},flags(){i.water.frame(o.frame,!0)}},(i.targets??=[])[ce]={cap:8272,unit:16,dstUnit:16,block:1,upload:(w,x,k,z,$)=>u?.upload(w,x,k,z,$)},t(!1,!1),n)return new Promise(w=>{b=w})}export{Ge as installWorker};
