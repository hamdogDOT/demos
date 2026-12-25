var O=`
struct LightingBlock {
  vec4 sun_dir_intensity; // offset 0
  vec4 sun_color_count; // offset 16
  vec4 light_pos_range[4]; // offset 32
  vec4 light_color_intensity[4]; // offset 96
  vec4 light_dir_inner[4]; // offset 160
  vec4 light_outer_type[4]; // offset 224
  vec4 sh[9]; // offset 288
  vec4 exposure_flags; // offset 432
  vec4 ibl; // offset 448
  vec4 ibl_reserved; // offset 464
  vec4 bloom; // offset 480
  vec4 grade; // offset 496
}; // size 512

`,G={f1:"float",f2:"vec2",f3:"vec3",f4:"vec4",u1:"uint",u3:"uvec3",i1:"int"},X=t=>t.replace(/\b[fui]\d\b/g,s=>G[s]),H=`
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
`,W=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,C=1024;var K=48,Q=256,pe=1<<20,Y=(t,s)=>t+s>>>2,de=C*32,he=C*4,xe=Q*K,Z="ray.y * 1.0e-9",U=["ray","ray_x","ray_y","was_x","was_y","was_w","size","off"],J=`
u1 hash(u1 x) {
  u1 a = x * 747796405u + 2891336453u;
  u1 b = ((a >> ((a >> 28u) + 4u)) ^ a) * 277803737u;
  return (b >> 22u) ^ b;
}
f3 spot(f3 c, f1 n, u1 s) {
  f3 w = c - floor((c + 0.5) / n) * n;
  u1 a = hash(u1(w.x) + u1(w.y) * 128u + u1(w.z) * 16384u + s * 2097152u);
  u1 b = hash(a);
  return vec3(f1(a & 65535u), f1(a >> 16u), f1(b & 65535u)) / 65535.0;
}
f1 corner(f3 c, f3 o, f3 f, f1 n, u1 s) {
  return dot(spot(c + o, n, s) * 2.0 - 1.0, f - o);
}
f1 waves(f3 p, f1 n, u1 s) {
  f3 q = p * n;
  f3 c = floor(q);
  f3 f = q - c;
  f3 e = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  f1 a = mix(corner(c, vec3(0.0, 0.0, 0.0), f, n, s), corner(c, vec3(1.0, 0.0, 0.0), f, n, s), e.x);
  f1 b = mix(corner(c, vec3(0.0, 1.0, 0.0), f, n, s), corner(c, vec3(1.0, 1.0, 0.0), f, n, s), e.x);
  f1 d = mix(corner(c, vec3(0.0, 0.0, 1.0), f, n, s), corner(c, vec3(1.0, 0.0, 1.0), f, n, s), e.x);
  f1 g = mix(corner(c, vec3(0.0, 1.0, 1.0), f, n, s), corner(c, vec3(1.0, 1.0, 1.0), f, n, s), e.x);
  return mix(mix(a, b, e.y), mix(d, g, e.y), e.z);
}
f1 cells(f3 p, f1 n, u1 s) {
  f3 q = p * n;
  f3 c = floor(q);
  f1 m = 1.0;
  for (i1 z = -1; z < 2; z++) {
    for (i1 y = -1; y < 2; y++) {
      for (i1 x = -1; x < 2; x++) {
        f3 o = c + vec3(f1(x), f1(y), f1(z));
        f3 v = o + spot(o, n, s) - q;
        m = min(m, dot(v, v));
      }
    }
  }
  return 1.0 - sqrt(m);
}
f4 noise3(f3 p) {
  f1 a = waves(p, 4.0, 1u) + waves(p, 8.0, 2u) * 0.5 + waves(p, 16.0, 3u) * 0.25;
  f1 b = cells(p, 5.0, 4u) * 0.6 + cells(p, 10.0, 5u) * 0.28 + cells(p, 20.0, 6u) * 0.12;
  f1 c = cells(p, 6.0, 7u) * 0.45 + cells(p, 13.0, 8u) * 0.32 + cells(p, 27.0, 9u) * 0.23;
  return vec4(smoothstep(0.02, 0.98, a * 0.6 + b * 0.95), smoothstep(0.3, 0.85, c), 0.0, 1.0);
}
`,V=`
f3 ray_of(f2 px) {
  f2 n = (px / vw.size.zw * 2.0 - 1.0) * vec2(1.0, UP);
  return normalize(vw.ray.xyz + vw.ray_x.xyz * n.x + vw.ray_y.xyz * n.y);
}
`,ee=`${V}
f1 way_to(f1 y, f1 h) {
  f1 e = y * 6360000.0;
  f1 k = (12720000.0 + h) * h;
  return k / (sqrt(e * e + k) + e);
}
f1 lobe(f1 g, f1 c) {
  f1 q = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (q * sqrt(q));
}
f1 region(f2 uv, f1 lod) {
  return tx(vec2(uv.x * 0.16 - uv.y * 0.12, uv.x * 0.12 + uv.y * 0.16) + vec2(0.37, 0.11), max(lod - 2.25, 0.0)).z * 0.44 - 0.11 - ck.shape.x;
}
f1 field(f2 uv, f1 lod, f1 more) {
  return (tx(uv, lod).x * 0.78 + more) * ck.shape.y - 0.25;
}
f3 place(f2 uv, f1 up) {
  return vec3(uv.x * 4.0 + uv.y * 3.0, up, uv.y * 4.0 - uv.x * 3.0);
}
f1 over(f1 v, f1 h) {
  return v - 1.2 * h * h - 0.1 * h;
}
f1 lumps(f1 e, f1 h, f3 q, f1 lod) {
  f1 s = t3(q, lod).x - 0.45;
  return e + s * (0.7 + 0.8 * h) * clamp(0.7 + e, 0.3, 1.0) - 1.2 * clamp(1.0 - h * 5.0 - s * 2.2, 0.0, 1.0);
}
f1 billows(f1 e, f1 h, f3 q, f1 lod) {
  f1 g = t3(q * 3.4, lod).y;
  return clamp((e - (1.0 - mix(1.0 - g, g, clamp(h * 6.0, 0.0, 1.0))) * 0.62) * 2.4, 0.0, 1.0);
}
f1 grain_of(f2 p) {
  f2 a = floor(p) * vec2(0.1031, 0.103);
  a = fract(a) * 37.13;
  return fract(fract(a.x * a.y + dot(a, vec2(17.17, 31.31))) * 91.7 + vw.off.w);
}
f4 march(f2 texel) {
  f2 px = floor(texel) * 4.0 + vw.off.xy;
  f3 d = ray_of(px);
  f1 y = max(d.y, 0.0);
  f1 t0 = way_to(y, ck.at.w);
  f1 t1 = min(way_to(y, ck.at.w + ck.shape.w), t0 + ck.shape.w * 20.0);
  far = t0 * 0.001;
  if (d.y < -0.002) { return vec4(0.0); }
  f1 k = ck.at.z;
  f1 ds = max(ck.shape.w / 32.0, (t1 - t0) / 56.0);
  f1 grain = max(t0 * vw.off.z, ds * 0.4);
  f1 lod = max(log2(512.0 * k * grain), 2.0);
  f1 lod3 = log2(max(640.0 * k * grain, 1.0));
  f1 lodb = min(log2(max(2176.0 * k * grain, 1.0)), 4.0);
  f1 more = region(ck.at.xy + d.xz * ((t0 + (t1 - t0) * 0.2) * k), lod);
  f1 c = dot(d, ck.sun.xyz);
  f1 once = min(lobe(0.75, c), 8.0) * 0.14 + lobe(-0.2, c) * 0.1;
  f1 twice = (lobe(0.4, c) + 0.4) * 0.34;
  f1 sigma = ck.shape.z / ck.shape.w * 4.5;
  f1 bend = (1.0 - y * y) * 7.86e-8;
  f1 jit = grain_of(px);
  f1 jit2 = grain_of(px + 113.0);
  f1 t = t0 + ds * jit;
  f3 sum = vec3(0.0);
  f3 col = vec3(0.0);
  f1 last = 0.0;
  f1 left = 1.0;
  f1 way = 0.0;
  for (i1 i = 0; i < 64; i++) {
    if (t > t1 || left < 0.01) { break; }
    f1 up = t * (y + t * bend) - ck.at.w;
    f1 h = clamp(up / ck.shape.w, 0.0, 1.0);
    f2 uv = ck.at.xy + d.xz * (t * k);
    f1 e = over(field(uv, lod, more), h);
    if (e < -0.6) { t += ds * 1.7; last = 0.0; continue; }
    f3 q = place(uv, up * k * 5.0);
    e = lumps(e, h, q, lod3);
    f1 dens = 0.0;
    if (e > 0.0) { dens = billows(e, h, q, lodb); }
    if (dens > 0.0) {
      f1 tau = 0.0;
      f1 s = 0.0;
      f1 l = ck.shape.w * 0.05;
      for (i1 j = 0; j < 4; j++) {
        f1 m = s + l * jit2;
        f1 hs = clamp(h + ck.sun.y * m / ck.shape.w, 0.0, 1.2);
        f2 us = uv + ck.sun.xz * (m * k);
        f3 qs = place(us, (up + ck.sun.y * m) * k * 5.0);
        f1 es = lumps(over(field(us, lod, more), hs), hs, qs, lod3 + 0.5);
        if (j < 2) { es = billows(es, hs, qs, lodb + 0.5); } else { es = clamp((es - 0.2) * 2.0, 0.0, 1.0); }
        tau += es * l * step(hs, 1.0);
        s += l;
        l = l * 2.1;
      }
      tau = tau * sigma;
      f1 lit = once * exp(-tau) + twice * exp(-tau * 0.35) + (0.12 + 0.36 * clamp(e * 1.6, 0.0, 1.0)) / (1.0 + tau * 0.12);
      col = ck.light.rgb * (lit * 0.3183) + ck.sky.rgb * (1.2 + 0.8 * h);
    }
    f1 keep = exp(-0.5 * (dens + last) * sigma * ds);
    f1 part = left * (1.0 - keep);
    sum += col * part;
    way += t * part;
    left = left * keep;
    last = dens;
    t += ds;
  }
  f1 alpha = 1.0 - left;
  f1 mean = mix(t0 + (t1 - t0) * 0.2, way / max(alpha, 0.0001), step(0.001, alpha));
  far = mean * 0.001;
  f3 clear = exp(-ck.air.rgb * mean);
  return vec4(sum * clear, alpha * clear.g) * (smoothstep(0.0, 0.01, d.y) * ck.air.w);
}
`,te=`${V}
f4 sharp(f2 uv) {
  f2 p = uv * vw.size.zw;
  f2 c = floor(p - 0.5) + 0.5;
  f2 f = p - c;
  f2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  f2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  f2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  f2 w3 = f * f * (-0.5 + 0.5 * f);
  f2 w = w1 + w2;
  f2 m = (c + w2 / w) / vw.size.zw;
  f2 a = (c - 1.0) / vw.size.zw;
  f2 b = (c + 2.0) / vw.size.zw;
  f4 s = was(m) * (w.x * w.y) + was(vec2(a.x, m.y)) * (w0.x * w.y) + was(vec2(b.x, m.y)) * (w3.x * w.y) + was(vec2(m.x, a.y)) * (w.x * w0.y) + was(vec2(m.x, b.y)) * (w.x * w3.y);
  return s / (w.x * w.y + (w0.x + w3.x) * w.y + w.x * (w0.y + w3.y));
}
f4 resolve(f2 px) {
  f3 d = ray_of(px);
  if (d.y < -0.003) { return vec4(0.0); }
  f2 mid = floor(px / 4.0);
  f4 cur = vec4(0.0);
  f4 here = vec4(0.0);
  f4 m1 = vec4(0.0);
  f4 m2 = vec4(0.0);
  f1 wide = 0.0001;
  f1 near = 0.00001;
  f1 t = 1000.0;
  for (i1 y = -1; y < 2; y++) {
    for (i1 x = -1; x < 2; x++) {
      f2 q = clamp(mid + vec2(f1(x), f1(y)), vec2(0.0), vw.size.xy - 1.0);
      f2 o = q * 4.0 + vw.off.xy - px;
      f1 r = dot(o, o);
      f1 w = exp(-0.12 * r);
      f4 c = now(q);
      cur += c * w;
      wide += w;
      f1 v = exp(-0.9 * r);
      here += c * v;
      near += v;
      m1 += c;
      m2 += c * c;
      t = min(t, dist(q));
    }
  }
  cur = cur / wide;
  m1 = m1 / 9.0;
  f4 dev = sqrt(max(m2 / 9.0 - m1 * m1, vec4(0.0))) * 1.6 + m1 * 0.02;
  f3 p = d * (t * 1000.0) + vec3(vw.was_x.w, vw.was_y.w, vw.was_w.w);
  f1 w = dot(vw.was_w.xyz, p);
  f2 n = vec2(dot(vw.was_x.xyz, p), dot(vw.was_y.xyz, p) * UP) / max(w, 0.0001);
  f2 uv = n * 0.5 + 0.5;
  f1 seen = step(0.0, w) * step(max(abs(n.x), abs(n.y)), 1.0) * vw.ray.w;
  f4 old = clamp(sharp(clamp(uv, vec2(0.0), vec2(1.0))), m1 - dev, m1 + dev);
  f1 v = min(near, 1.0) * vw.ray_x.w;
  f4 past = mix(old, here / near, v);
  f2 ago = abs((uv + (uv - px / vw.size.zw) * 24.0) * 2.0 - 1.0);
  f1 soft = max(vw.ray_y.w, clamp((max(ago.x, ago.y) - 1.0) * 5.0, 0.0, 1.0) * 0.15);
  return max(mix(cur, past, seen * (1.0 - soft)), vec4(0.0));
}
`,q="clouds-now",R="clouds-far",b="clouds-all",S=["clouds-march","clouds-resolve"],re=16,fe=0,B=48,ae=23,E=0/4,se=[0,10,2,8,5,15,7,13,1,11,3,9,4,14,6,12],oe=1920*1200,ie=class{constructor(t,s,f,e,r){this.g=t,this.ext=s,this.side=f,this.depth=e,this.report=r}view=new Float32Array(U.length*4);#e="none";#f=0;#t=!1;#s=0;#o=0;#a=0;#r=null;#c=new Float64Array(12);get active(){return this.#t}block(){let t=this.ext.wanted();if(t&&this.#e==="none"&&(this.#e="asked",this.side.start().then(()=>{this.#e="baking"},r=>{this.#e="failed",console.warn("[weft/render-clouds-volume] quality 2 instead:",r)})),t&&this.#e==="baking"){let r=this.#f+re;this.side.bake(this.#f,r),this.#f=r,r>=this.depth&&(this.#e="ready");return}let s=t&&this.#e==="ready",f=this.g.width("canvas"),e=this.g.height("canvas");if(!(s===this.#t&&(!s||f===this.#s&&e===this.#o))){if(s){this.#s=f,this.#o=e;let r=Math.min(1,Math.sqrt(oe/(f*e))),i={sampled:!0,scale:r/4};this.g.declareTarget(q,{format:"rgba16f",...i}),this.g.declareTarget(R,{format:"r32f",...i}),this.g.declareTarget(b,{format:"rgba16f",sampled:!0,filter:"linear",history:!0,scale:r})}if(s!==this.#t){if(this.#t=s,this.#a=0,s){let r=this.g.passes[0]?.name;for(let i of this.side.nodes)this.g.addPass(i,r)}else{for(let r of this.side.nodes)this.g.removePass(r.name);for(let r of[q,R,b])this.g.dropTarget(r)}this.report({active:s})}}}frame(t){let s=t.u32,f=this.view,e=this.#c,r=this.ext.head;(this.#r===null||this.#r.buffer!==s.buffer)&&(this.#r=new Float32Array(s.buffer));let i=this.#r,p=t.base+s[Y(t.desc,80)]>>>2,k=(s[p+ae]&8)!==0,m=k?i[p+B]:0,h=k?i[p+B+1]:0,n=p+fe,u=i[n+3],d=i[n+7],v=i[n+11],x=i[n]-m*u,w=i[n+4]-m*d,z=i[n+8]-m*v,y=i[n+1]-h*u,T=i[n+5]-h*d,_=i[n+9]-h*v,A=w*_-z*T,g=z*y-x*_,o=x*T-w*y,a=A*u+g*d+o*v>0?1:-1;A*=a,g*=a,o*=a,f[0]=A,f[1]=g,f[2]=o,f[4]=-(d*_-v*T)*a,f[5]=-(v*y-u*_)*a,f[6]=-(u*T-d*y)*a,f[8]=-(w*v-z*d)*a,f[9]=-(z*u-x*v)*a,f[10]=-(x*d-w*u)*a;for(let F=0;F<3;F++)for(let L=0;L<3;L++)f[12+F*4+L]=e[F*3+L];let l=r[E+2];f[15]=this.#i(r[E]-e[9])/l,f[19]=e[11]-r[E+3],f[23]=this.#i(r[E+1]-e[10])/l,e[0]=x,e[1]=w,e[2]=z,e[3]=y,e[4]=T,e[5]=_,e[6]=u,e[7]=d,e[8]=v,e[9]=r[E],e[10]=r[E+1],e[11]=r[E+3];let c=this.g.historyValid(b)?this.#a:0,N=se[c&15],M=this.g.height(b);f[3]=c>0&&f[15]*f[15]+f[23]*f[23]<4e6?1:0,f[7]=.2,f[11]=c<16?1/(c+1):0,f[24]=this.g.width(q),f[25]=this.g.height(q),f[26]=this.g.width(b),f[27]=M,f[28]=(N&3)+.5,f[29]=(N>>2)+.5,f[30]=2/M*Math.hypot(f[8],f[9],f[10])/Math.hypot(A,g,o),f[31]=(c>>4)*.61803399%1,this.#a=c+1}#i(t){return t>12.5?t-25:t<-12.5?t+25:t}},j=["at","shape","sun","light","sky","air","ground","shade"],D=t=>X(t).replace(/\bUP\b/g,"1.0").replace(/\bck\.(\w+)/g,(s,f)=>`ck[${j.indexOf(f)}]`).replace(/\bvw\.(\w+)/g,(s,f)=>`vw[${U.indexOf(f)}]`),$=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp sampler3D;
`,I=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }
`,ce=()=>`${$}uniform float slice;
out vec4 frag;
${D(J)}void main() { frag = noise3(vec3(gl_FragCoord.xy, slice) / 128.0); }
`,le=()=>`${$}uniform vec4 vw[${U.length}];
uniform vec4 ck[${j.length}];
uniform sampler2D t_a;
uniform sampler3D t_b;
layout(location = 0) out vec4 frag;
layout(location = 1) out vec4 frag1;
float far;
vec4 tx(vec2 uv, float lod) { return textureLod(t_a, uv, lod); }
vec4 t3(vec3 p, float lod) { return textureLod(t_b, p, lod); }
${D(ee)}void main() {
  frag = march(gl_FragCoord.xy);
  frag1 = vec4(far);
}
`,ne=()=>`${$}uniform vec4 vw[${U.length}];
uniform sampler2D t_a;
uniform sampler2D t_b;
uniform sampler2D t_c;
out vec4 frag;
vec4 now(vec2 q) { return texelFetch(t_a, ivec2(q), 0); }
float dist(vec2 q) { return texelFetch(t_b, ivec2(q), 0).x; }
vec4 was(vec2 uv) { return textureLod(t_c, uv, 0.0); }
${D(te)}void main() { frag = resolve(gl_FragCoord.xy); }
`,ue=t=>`#version 300 es
${t}
layout(std140) uniform Frame { FrameUniforms frame; };
out vec2 uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  mat4 m = transpose(frame.view_proj);
  float turn = dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0 ? 1.0 : -1.0;
  vec3 ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  uv = (p - frame.taa.xy * float((frame.flags >> 3) & 1u)) * 0.5 + 0.5;
  gl_Position = vec4(p, WEFT_CLIP_Z(${Z}, 1.0), 1.0);
}
`,ve=t=>`${$}${O}
layout(std140) uniform Lighting { LightingBlock lighting; };
uniform sampler2D t_a;
${t?"":H+W}
in vec2 uv;
out vec4 frag;
void main() {
  vec4 c = textureLod(t_a, uv, 0.0);
  frag = ${t?"vec4(min(c.rgb * lighting.exposure_flags.x, vec3(65000.0)), c.a)":"vec4(srgb_oetf(clamp(pbr_neutral(c.rgb / max(c.a, 0.0001) * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))) * c.a, c.a)"};
}
`,P=28;function me(t,s,f){let e=t.gl,r=t.st,i=e.TEXTURE_2D,p=e.TEXTURE_3D,k=o=>{let a=l=>e.getUniformLocation(o,l);return r.useProgram(o),e.uniform1i(a("t_a"),P),a("t_b")&&e.uniform1i(a("t_b"),P+1),a("t_c")&&e.uniform1i(a("t_c"),P+2),{p:o,vw:a("vw"),ck:a("ck"),slice:a("slice")}},m=(o,a,l)=>{e.activeTexture(e.TEXTURE0+P+o),e.bindTexture(a,l)},h,n,u,d,v=[],x=[!1,!1],w=(o,a)=>(v[a]=null,x[a]=o,t.compileAsync([[ue(t.structs),ve(o)]]).then(([l])=>{if(x[a]!==o)return;let c=k(l);e.uniformBlockBinding(c.p,e.getUniformBlockIndex(c.p,"Frame"),0),e.uniformBlockBinding(c.p,e.getUniformBlockIndex(c.p,"Lighting"),2),v[a]=c}));t.addVariant(o=>s.wanted()?w(o.main.hdr,t.mode^1):void 0);let z=async()=>{if(!t.graph.supports("rgba16f")||!t.graph.supports("r32f"))throw new Error("no float targets here");let[o,a,l]=await t.compileAsync([[I,ce()],[I,le()],[I,ne()]]);n=k(o),u=k(a),d=k(l),await w(t.main.hdr,t.mode),h=e.createTexture(),m(1,p,h),e.texStorage3D(p,6,e.RG8,128,128,128),e.texParameteri(p,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0)},y=()=>{r.bindVertexArray(t.emptyVao),r.depth(!1),r.blend(!1),r.cull(!1)},T=(o,a)=>{let l=e.createFramebuffer();r.bindFramebuffer(l),r.viewport(0,0,128,128),r.useProgram(n.p),y();for(let c=o;c<a;c++)e.framebufferTextureLayer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,h,0,c),e.uniform1f(n.slice,c+.5),e.drawArrays(e.TRIANGLES,0,3);r.bindFramebuffer(null),e.deleteFramebuffer(l),!(a<128)&&(m(1,p,h),e.generateMipmap(p),e.activeTexture(e.TEXTURE0))},_=o=>{r.useProgram(o.p),e.uniform4fv(o.vw,g.view),y(),e.activeTexture(e.TEXTURE0),e.drawArrays(e.TRIANGLES,0,3)},A=[{name:S[0],reads:[],writes:[q,R],run(){g.frame(t.frame),m(0,i,s.noise),m(1,p,h),r.useProgram(u.p),e.uniform4fv(u.ck,s.head),_(u)}},{name:S[1],reads:[q,R],writes:[b],run(o,a){m(0,i,a.texture(q)),m(1,i,a.texture(R)),m(2,i,a.prevTexture(b)),_(d)}}],g=new ie(t.graph,s,{nodes:A,start:z,bake:T},128,f);s.volume={block:()=>g.block(),draw(){let o=t.mode,a=t.main.hdr;if(!g.active)return!1;(v[o]===void 0||x[o]!==a)&&w(a,o).catch(c=>console.error("[weft/render-clouds-volume] program",c));let l=v[o];return l?(r.useProgram(l.p),r.bindVertexArray(t.emptyVao),r.cull(!1),r.blend(!0),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),m(0,i,t.graph.texture(b)),e.activeTexture(e.TEXTURE0),r.bindRange(0,t.frame.ring,0,256),r.bindRange(2,t.frame.ring,256,512),r.depth(!0),r.depthMask(!1),r.depthFunc(e.GEQUAL),e.drawArrays(e.TRIANGLES,0,3),r.depthFunc(e.GREATER),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),r.blend(!1),!0):!1}}}function we(t){let s=t.render.seam,f=t.render.ext?.clouds;if(!s||!f||f.volume)return;let e=r=>t.report?.("render-clouds-volume",r);s.kind==="webgpu"?null(s,f,e):me(s,f,e)}export{we as installWorker};
