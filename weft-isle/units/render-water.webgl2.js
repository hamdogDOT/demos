var se={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},ne={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},de=256,K=1024;var ve=48,fe=256,Ue=1<<20,C=(t,r)=>t+r>>>2,Ie=K*32,qe=K*4,Ae=fe*ve,Q=18,y="water-scene",O=256,me=16,we={format:"rgba16f",sampled:!0,dynamic:!0};function pe(t){let r=t.u32,l=r[C(t.desc,36)],m=t.base+r[C(t.desc,32)]>>>2;for(let a=0;a<l;a++){let e=m+a*4;if(r[e]!==Q)continue;let i=r[e+2]>>>2;return r[e+3]<=me?0:r[i]===0?1:r[i+1]===0?2:3}return 0}var xe=class{constructor(t,r,l,m,a,e){this.g=t,this.scene=r,this.full=l,this.plain=m,this.ready=a,this.report=e}#t=0;#e=!1;frame(t,r){let l=this.g,m=r||t===3,a=t>1&&this.ready(m)?m?1:2:0;if(this.#e&&a!==2&&(t!==1||r)&&(this.#e=!1,this.#t!==2&&l.dropTarget(y)),a===this.#t)return;let e=this.#t;if(this.#t=a,e>0&&l.removePass(this.full.name),e===2&&(l.removePass(y),this.#e||l.dropTarget(y)),a>0){let i=-1;for(let b of["main","decals-end","ssao-apply","ssr-apply"])i=Math.max(i,l.passIndex(b));let h=l.passes[i+1]?.name;a===2&&(this.#e||l.declareTarget(y,we),this.#e=!0,l.addPass(this.scene,h)),l.addPass(a===2?this.full:this.plain,h)}this.report(a>0,a===1)}},ee=`
struct WaterBlock {
  vec4 params; // offset 0
  vec4 bodies[512]; // offset 16
}; // size 8208

`,$=256,G=7,ue=8,W=64,he=4,ye="0.5",_e="1.41421",ge="2.7e-4",be=(t,r)=>`
    ${t("n")} = float(j);
    ${t("r")} = ${ue}.0 * exp2(2.0 * fract(n * 0.7548777));
    ${t("w")} = 1.13 * (fract(n * 0.5698403) + fract(n * 0.3247180) - 1.0);
    ${r} k = round(r * vec2(cos(w), sin(w)));
    ${t("e")} = length(k) / size;
    ${t("a")} = 6.2831853 * (dot(k, uv) + fract(n * n * 0.3819660));
    o += vec4(k * cos(a), k * sin(a)) / length(k) * exp(-5.5 * e * e);`,Te=`#version 300 es
precision highp float;
uniform float u_size;
out vec4 c;
void main() {
  float size = u_size;
  vec2 uv = gl_FragCoord.xy / size;
  vec4 o = vec4(0.0);
  for (int j = 1; j <= ${W}; j++) {${be(t=>`float ${t}`,"vec2")}
  }
  c = o * ${(Math.sqrt(2/W)/6.4).toFixed(7)} + 0.5;
}`,te="0.0397887",ze="0.02",Y="0.8",ke="1.5",ae=`layout(std140) uniform Water { WaterBlock wa; };
`,re=`vec3 swell_at(int s, vec2 r, float d) {
  vec3 o = vec3(0.0);
  for (int j = s + 4; j < s + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), g = 2.0 - d * k * ${te};
    if (g <= 0.0) break;
    float a = dot(w.xy, r) + w.w, h = w.z * min(g, 1.0);
    o += h * vec3(w.xy * (cos(a) / k), sin(a));
  }
  return o * vec3(vec2(wa.bodies[s + 3].x), 1.0);
}
`,$e=(t=!1,r=0)=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
${ee}
layout(std140) uniform Frame { FrameUniforms frame; };
${ae}uniform int u_body;
out vec3 v_world;
${t?`out vec2 v_r;
${re}void main() {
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
  vec2 q = (vec2(float(gl_VertexID >> 1), float(gl_InstanceID + (gl_VertexID & 1))) / ${r>0?"floor(at.w)":"at.w"} * 2.0 - 1.0) * ax.zw;
  vec2 p = vec2(q.x * ax.x - q.y * ax.y, q.x * ax.y + q.y * ax.x);
  float h = 0.0;
  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    h += w.z * sin(dot(w.xy, p) + w.w);
  }
  v_world = at.xyz + vec3(p.x, h, p.y);`}
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,H=`${ee}
${ae}uniform int u_body;
uniform vec2 u_rect;
uniform highp sampler2D t_wscene;
uniform highp sampler2D t_wsea;
in vec3 v_world;
`,je=`in vec2 v_r;
${re}`,Re=(t,r,l=!1,m=!1,a=!1)=>`float wa_env(float fv, float rough) {
  vec2 t = textureLod(t_lut, vec2(1.0 - fv, rough), 0.0).rg;
  float k = 0.02 + (max(1.0 - rough, 0.02) - 0.02) * fv * fv * fv * fv * fv;
  return (0.02 * t.x + t.y) / max(k * t.x + t.y, 1e-4);
}
${t?"":`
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
  vec2 sg = vec2(greaterThanEqual(d, vec2(0.0))) * 2.0 - 1.0, e = (sg - p0) / (sg * max(abs(d), vec2(1e-6)));
${a?`  float span = clamp(min(e.x, e.y), 0.0, 1.0), any = clamp(sl * 40.0 - 0.4, 0.0, 1.0);
  int steps = any < 1.0 ? 16 : 4;
`:""}  float stp = ${a?"span / float(steps)":"clamp(min(e.x, e.y), 0.0, 1.0) / 16.0"}, k0 = 1.0 / a.w, dk = 1.0 / c.w - k0;
  float y0 = o.y - frame.camera_pos.y, h0 = y0 * k0, dh = (o.y + r.y * reach - frame.camera_pos.y) / c.w - h0;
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
  float top = at.y - frame.camera_pos.y;
${a?`    int sw = int(wa.bodies[u_body + 4].w);
    vec2 u = q + at.xz - wa.bodies[sw].xz;
    float ud = length(vec3(q + at.xz - frame.camera_pos.xz, top));
    top += swell_at(sw, u - swell_at(sw, u, ud).xy, ud).z;
`:m?"":`  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    top += w.z * sin(dot(w.xy, q) + w.w);
  }
`}  near *= clamp(((h0 + dh * hi) * s.a - top) * 50.0 + 1.0, 0.0, 1.0);
  ${a?"":"float "}sure = found * near * clamp((1.0 - max(abs(p.x), abs(p.y))) * 10.0, 0.0, 1.0) * clamp(4.0 - 4.0 * wr / c.w, 0.0, 1.0);
${a?`  far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure));
  }
  float`:"  float far = reach * mix(1.0, hi * wr / c.w, step(1e-3, sure)), any = clamp(sl * 40.0 - 0.4, 0.0, 1.0),"} all = 0.0;
  vec4 mid = a + vp * vec4(r * far, 0.0), up = vp[1] * (2.0 * sl * far), sum = vec4(0.0);
  for (int j = 0; j < 4; j++) {
    float u = (float(j) + jit) / 4.0, t = 0.5513 * log(u / (1.0 - u));
    vec4 v = mid + up * max(t, -0.5 * r.y / max(sl, 1e-5));
    vec2 m2 = v.xy / max(v.w, 1e-6);
    vec4 m = wa_texel(m2);
    float g = max(vy + sl * t, 0.0) + 1e-4, k = g * step(w0, m.a) * step(m.a, 6e4) * step(1e-6, v.w) * clamp((1.0 - max(abs(m2.x), abs(m2.y))) * 10.0, 0.0, 1.0) * max(any, sure);
    sum += vec4(m.rgb * k, k);
    all += g;
  }
  return vec4(sum.rgb / max(sum.a, 1e-6), sum.a / all);
}`}
void main() {
  vec4 at = wa.bodies[u_body], k2 = wa.bodies[u_body + 2], k3 = wa.bodies[u_body + 3];
${a?`  int sw = int(wa.bodies[u_body + 4].w);
  vec4 how = wa.bodies[sw + 3];
`:""}  vec2 p = ${a?"v_r + wa.bodies[sw].xz":"v_world.xz"} - at.xz, dx = dFdx(${a?"v_r":"v_world.xz"}), dy = dFdy(${a?"v_r":"v_world.xz"}), tilt = vec2(0.0);${r>0?`
  o_vel = vec4(0.0, 0.0, -min(fract(at.w) * length(vec4(dx, dy)) / max(abs(dx.x * dy.y - dx.y * dy.x), 1e-9), 100.0), 1.0);`:""}
  float lost = 0.0;
${a?`  vec3 m = vec3(0.0);
  float kept = 0.0, away = length(frame.camera_pos - v_world);
  for (int j = sw + 4; j < sw + 16; j++) {
    vec4 w = wa.bodies[j];
    float k = length(w.xy), near = 2.0 - away * k * ${te};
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
`:m?"":`  for (int j = 4; j < 8; j++) {
    vec4 w = wa.bodies[u_body + j];
    float g = abs(dot(w.xy, dx)) + abs(dot(w.xy, dy)), f = exp(g * g * -0.125);
    tilt += w.xy * (w.z * f * cos(dot(w.xy, p) + w.w));
    lost += dot(w.xy, w.xy) * w.z * w.z * (1.0 - f * f);
  }
`}  float wide = 0.25 * (dot(dx, dx) + dot(dy, dy));
  for (int j = 8; j < ${l&&a?14:16}; j += ${l&&!a?4:2}) {
    vec4 m = wa.bodies[u_body + j], a = wa.bodies[u_body + j + 1];
${a?`    float amt = j == 8 ? clamp(1.0 - kept / max(a.w, 1e-12), 0.0, 1.0) : ${l?"j == 12 ? 2.0 : ":""}1.0;
`:""}    mat2 turn = mat2(m.x, -m.y, m.y, m.x);
    vec4 s = (textureGrad(t_wsea, turn * p - m.zw, turn * dx, turn * dy) - ${ye}) * ${a?"a.z * sqrt(amt)":l?`(a.z * ${_e})`:"a.z"};
    tilt += (s.xy * a.x + s.zw * a.y) * turn;
    vec2 u = vec2(dot(m.xy, dx), dot(m.xy, dy));
    float q = 0.5 * dot(u, u) + wide * dot(m.xy, m.xy);
    lost += ${a?"amt * ":l?"2.0 * ":""}a.w * q / (q + ${ge});${a?`
    fold += how.x * length(m.xy) * (s.z * a.x - s.x * a.y);`:""}
  }
${a?`  float white = 1.0 / (1.0 + exp((how.z - fold) * 1.7 / sqrt(how.x * how.x * 0.5 * lost + ${ze} * how.w * how.w + 1e-12)));
`:""}  vec3 n = normalize(vec3(-tilt.x, 1.0, -tilt.y)), eye = frame.camera_pos - v_world;
  float len = length(eye);
  vec3 V = eye / len, R = reflect(-V, n);
  R.y = abs(R.y) + 1e-3;
  vec3 N = normalize(V + R);
  float r2 = k3.w * k3.w, rough = ${a?"mix(min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0), 1.0, white)":"min(sqrt(sqrt(r2 * r2 + 0.5 * lost)), 1.0)"}, fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  float F = ${a?"(0.02 + 0.98 * fv * fv * fv * fv * fv) * (1.0 - white)":"0.02 + 0.98 * fv * fv * fv * fv * fv"}, expo = lighting.exposure_flags.x;
${t?`  vec3 T = ${a?"(1.0 - white) * ":""}exp(-k2.rgb * ${ke}), body = ${a?"mix(":""}k3.rgb * (1.0 - T)${a?`, vec3(${Y}), white)`:""};
  vec3 lit = pbr_light(v_world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough), body * sh9_irradiance(N) / PI);
  float alpha = 1.0 - (1.0 - F) * dot(T, vec3(1.0 / 3.0));
  o = vec4(out_rgb(mix(lit * expo / alpha, frame.fog_color.rgb, fog_share(v_world))), alpha);
}`:`  mat4 vp = frame.view_proj;
  float w0 = dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(v_world, 1.0)), per = len / w0;
  vec4 behind = texelFetch(t_wscene, ivec2(gl_FragCoord.xy), 0);
  float d0 = max(behind.a - w0, 0.0) * per;
  vec3 bend = vec3(n.x, 0.0, n.z) * (-0.25 * k2.w * min(d0, 4.0) / w0);
  vec2 off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  vec4 seen = wa_under(clamp(gl_FragCoord.xy + off * u_rect * 0.5, vec2(0.5), u_rect - 0.5), behind, w0);
  vec3 T = ${a?"(1.0 - white) * ":""}exp(-k2.rgb * (max(seen.a - w0, 0.0) * per)), body = ${a?"mix(":""}k3.rgb * (1.0 - T)${a?`, vec3(${Y}), white)`:""};
  float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy + float(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715))));
  vec4 hit = wa_mirror(v_world, R, w0, sqrt(0.5 * r2 * r2 + 0.25 * lost), max(V.y, 0.0), mix(0.5, 0.05 + 0.9 * ign, float((frame.flags >> 3) & 1u)));
  float sure = hit.a;
  vec3 lit = pbr_light(v_world, N, vec3(0.0, 1.0, 0.0), V, body, vec3(0.02), rough, wa_env(fv, rough) * (1.0 - sure), body * sh9_irradiance(N) / PI);
  vec3 past = T * (1.0 - F);
  float mirrored = F * sure;
  vec3 c = mix(lit * expo, frame.fog_color.rgb * (1.0 - past - mirrored), fog_share(v_world)) + seen.rgb * past + hit.rgb * mirrored;
  o = vec4(mix(behind.rgb, c, clamp(d0 * max(V.y, dot(V, n)) * 20.0, 0.0, 1.0)), 1.0);
}`}
`,Z=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,Fe=`#version 300 es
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
}`,J=11,T=27,E=4;function Ee(t,r,l,m,a){let e=t.gl,i=t.st,h=e.createBuffer();e.bindBuffer(e.UNIFORM_BUFFER,h),e.bufferData(e.UNIFORM_BUFFER,8208,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,J,h);let b=new Uint32Array(16),v=new Uint32Array(16),x=0,z=!0,k=!1,j=(o,c,s)=>{let w=e.getUniformBlockIndex(o,c);w!==e.INVALID_INDEX&&e.uniformBlockBinding(o,w,s)},_=[],U=null,D=!1,L=!0,N=!1,I=o=>console.error("[weft/render-water] program",o),R=(o,c,s,w=!1,d=!1)=>{let u=o+(s?2:0)+(w?4:d?8:0);_[u]=null;let f=r.source(d?H+je:H,Re(s,l,a,w,d),c),p=t.compileAsync([[$e(d,l).replace("GLSL_STRUCTS",t.structs),l>0?f.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):f]]).then(([n])=>{r.program(n);for(let[g,F]of[["Frame",0],["Draw",1],["Lighting",2],["Water",J]])j(n,g,F);i.useProgram(n),e.uniform1i(e.getUniformLocation(n,"t_wscene"),T),e.uniform1i(e.getUniformLocation(n,"t_wsea"),E),_[u]={p:n,body:e.getUniformLocation(n,"u_body"),rect:e.getUniformLocation(n,"u_rect"),w:0,h:0}}).catch(I);return s||w||d||D?p:(D=!0,Promise.all([p,t.compileAsync([[Z,Fe.replace("GLSL_STRUCTS",t.structs)]]).then(([n])=>{j(n,"Frame",0),i.useProgram(n),e.uniform1i(e.getUniformLocation(n,"t_color"),T),e.uniform1i(e.getUniformLocation(n,"t_depth"),T+1),U=n}).catch(I)]).then(()=>{}))},q=e.createTexture(),oe=()=>t.compileAsync([[Z,Te]]).then(([o])=>{i.bindTextureUnit(E,q),e.activeTexture(e.TEXTURE0+E),e.texStorage2D(e.TEXTURE_2D,G,e.RGBA8,$,$),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR);let c=a?null:e.getExtension("EXT_texture_filter_anisotropic");c&&e.texParameterf(e.TEXTURE_2D,c.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(he,e.getParameter(c.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),e.activeTexture(e.TEXTURE0);let s=e.createFramebuffer(),w=e.getUniformLocation(o,"u_size");i.useProgram(o),i.bindVertexArray(t.emptyVao),i.cull(!1),i.depth(!1),i.blend(!1),i.bindFramebuffer(s);for(let d=0;d<G;d++)e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,q,d),i.viewport(0,0,$>>d,$>>d),e.uniform1f(w,$>>d),e.drawArrays(e.TRIANGLES,0,3);i.bindFramebuffer(null),e.deleteFramebuffer(s),e.deleteProgram(o),N=!0}).catch(I),V=o=>{let c=R(t.mode,t.main.hdr,o);return L&&(L=!1,c=Promise.all([c,oe()]).then(()=>{}),t.addVariant(s=>R(t.mode^1,s.main.hdr,!s.main.hdr))),c},ie=o=>{let c=_[o?t.mode+2:t.mode];return c===void 0&&V(o),c&&!z&&_[(o?6:4)+t.mode]===void 0&&R(t.mode,t.main.hdr,o,!0),c&&k&&_[(o?10:8)+t.mode]===void 0&&R(t.mode,t.main.hdr,o,!1,!0),!!c&&N&&(o||U!==null)},A=(o,c)=>{e.activeTexture(e.TEXTURE0+o),e.bindTexture(e.TEXTURE_2D,c),e.activeTexture(e.TEXTURE0)},S=o=>{i.useProgram(o),i.bindVertexArray(t.emptyVao),i.cull(!1),i.bindRange(0,t.frame.ring,0,256)},le={name:y,reads:["main-out","depth-copy"],writes:[y],run(o,c){S(U),i.depth(!1),i.blend(!1),A(T,c.texture("main-out")),A(T+1,c.texture("depth-copy")),o.drawArrays(o.TRIANGLES,0,3)}},P=l>0?["main-color","depth","out:velocity"]:["main-color","depth"],M=o=>({name:"water",reads:o?P:[...P,y],writes:P,run(c,s){let w=o?t.mode+2:t.mode,d=(z?null:_[w+4])??_[w],u=_[w+8],f=u&&v[0]>0?u:d;s.passes[s.passIndex("probes")]?.run(c,s),S(f.p),i.bindRange(1,t.frame.ring,0,32),i.bindRange(2,t.frame.ring,de,512),i.depth(!0),i.depthMask(!0),i.blend(o),i.bindTextureUnit(E,q);let p=o?0:s.rectW(y),n=o?0:s.rectH(y);o||A(T,s.texture(y));for(let g=0;g<x;g++){let F=u&&v[g]>0,X=F?v[g]:b[g],B=F?u:d;B!==f&&i.useProgram((f=B).p),(p!==f.w||n!==f.h)&&(f.w=p,f.h=n,c.uniform2f(f.rect,p,n)),c.uniform1i(f.body,g*(O>>>4)),c.drawArraysInstanced(c.TRIANGLE_STRIP,0,2*X+2,X)}}}),ce=new xe(t.graph,le,M(!1),M(!0),ie,m);return{start:V,frame:(o,c)=>ce.frame(o,c),upload(o,c,s,w,d){e.bindBuffer(e.UNIFORM_BUFFER,h),e.bufferSubData(e.UNIFORM_BUFFER,c,d.u8,s,w),x=Math.min(d.f32[s>>>2],16),z=d.f32[(s>>>2)+2]!==0;let u=d.f32,f=s+16>>>2;k=!1;for(let p=0;p<x;p++){let n=f+p*(O>>>2);b[p]=u[n+3],v[p]=u[n+19]>=16?u[f+u[n+19]*4+3]:0,v[p]>0&&(k=!0)}}}}function Pe(t){let r=t.render.seam,l=t.render.ext;if(!r||!l||l.water)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let m=t.options?.water==="start",a=(v,x)=>t.report?.("render-water",{active:v,plain:x}),e=t.core?new Uint32Array(t.core.buffer,ne.addr+se.runtimeCaps,8)[4]&255:0,i=e===1||e===2,h=null,b=()=>{};if(l.water={lit(v){let x=l.taa?.velocity??0;h=r.kind==="webgpu"?null(r,v,x,a,i):Ee(r,v,x,a,i),m&&h.start(!r.main.hdr).then(b)},frame(v,x){h?.frame(pe(v),x||!r.main.hdr)}},l.post??={want(){},flags(){l.water.frame(r.frame,!0)}},(l.targets??=[])[Q]={cap:8208,unit:16,dstUnit:16,block:1,upload:(v,x,z,k,j)=>h?.upload(v,x,z,k,j)},a(!1,!1),m)return new Promise(v=>{b=v})}export{Pe as installWorker};
