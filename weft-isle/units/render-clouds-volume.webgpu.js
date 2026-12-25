var ce=`
struct LightingBlock {
  @align(16) sun_dir_intensity: vec4<f32>,
  @align(16) sun_color_count: vec4<f32>,
  @align(16) light_pos_range: array<vec4<f32>, 4>,
  @align(16) light_color_intensity: array<vec4<f32>, 4>,
  @align(16) light_dir_inner: array<vec4<f32>, 4>,
  @align(16) light_outer_type: array<vec4<f32>, 4>,
  @align(16) sh: array<vec4<f32>, 9>,
  @align(16) exposure_flags: vec4<f32>,
  @align(16) ibl: vec4<f32>,
  @align(16) ibl_reserved: vec4<f32>,
  @align(16) bloom: vec4<f32>,
  @align(16) grade: vec4<f32>,
}

`,ue=`
struct CloudBlock {
  @align(16) at: vec4<f32>,
  @align(16) shape: vec4<f32>,
  @align(16) sun: vec4<f32>,
  @align(16) light: vec4<f32>,
  @align(16) sky: vec4<f32>,
  @align(16) air: vec4<f32>,
  @align(16) ground: vec4<f32>,
  @align(16) shade: vec4<f32>,
}

`,de={f1:"f32",f2:"vec2<f32>",f3:"vec3<f32>",f4:"vec4<f32>",u1:"u32",u3:"vec3<u32>",i1:"i32"},ve=t=>t.replace(/\b([fui]\d) (\w+)\(([^)]*)\) \{/g,(a,r,e,s)=>`fn ${e}(${s.replace(/([fui]\d) (\w+)/g,"$2: $1")}) -> ${r} {`).replace(/\b[fui]\d (\w+) =/g,"var $1 =").replace(/\b[fui]\d\b/g,a=>de[a]),pe=`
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
`,ge=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,te=1024;var me=48,we=256,Me=1<<20,he=(t,a)=>t+a>>>2,Fe=te*32,je=te*4,Ae=we*me,xe="ray.y * 1.0e-9",ae=["ray","ray_x","ray_y","was_x","was_y","was_w","size","off"],ye=`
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
`,ie=`
f3 ray_of(f2 px) {
  f2 n = (px / vw.size.zw * 2.0 - 1.0) * vec2(1.0, UP);
  return normalize(vw.ray.xyz + vw.ray_x.xyz * n.x + vw.ray_y.xyz * n.y);
}
`,be=`${ie}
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
`,_e=`${ie}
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
`,G="clouds-now",R="clouds-far",w="clouds-all",N=["clouds-march","clouds-resolve"],ke=16,ze=0,K=48,qe=23,M=0/4,Pe=[0,10,2,8,5,15,7,13,1,11,3,9,4,14,6,12],$e=1920*1200,Be=class{constructor(t,a,r,e,s){this.g=t,this.ext=a,this.side=r,this.depth=e,this.report=s}view=new Float32Array(ae.length*4);#e="none";#a=0;#r=!1;#f=0;#s=0;#i=0;#t=null;#o=new Float64Array(12);get active(){return this.#r}block(){let t=this.ext.wanted();if(t&&this.#e==="none"&&(this.#e="asked",this.side.start().then(()=>{this.#e="baking"},s=>{this.#e="failed",console.warn("[weft/render-clouds-volume] quality 2 instead:",s)})),t&&this.#e==="baking"){let s=this.#a+ke;this.side.bake(this.#a,s),this.#a=s,s>=this.depth&&(this.#e="ready");return}let a=t&&this.#e==="ready",r=this.g.width("canvas"),e=this.g.height("canvas");if(!(a===this.#r&&(!a||r===this.#f&&e===this.#s))){if(a){this.#f=r,this.#s=e;let s=Math.min(1,Math.sqrt($e/(r*e))),o={sampled:!0,scale:s/4};this.g.declareTarget(G,{format:"rgba16f",...o}),this.g.declareTarget(R,{format:"r32f",...o}),this.g.declareTarget(w,{format:"rgba16f",sampled:!0,filter:"linear",history:!0,scale:s})}if(a!==this.#r){if(this.#r=a,this.#i=0,a){let s=this.g.passes[0]?.name;for(let o of this.side.nodes)this.g.addPass(o,s)}else{for(let s of this.side.nodes)this.g.removePass(s.name);for(let s of[G,R,w])this.g.dropTarget(s)}this.report({active:a})}}}frame(t){let a=t.u32,r=this.view,e=this.#o,s=this.ext.head;(this.#t===null||this.#t.buffer!==a.buffer)&&(this.#t=new Float32Array(a.buffer));let o=this.#t,L=t.base+a[he(t.desc,80)]>>>2,F=(a[L+qe]&8)!==0,k=F?o[L+K]:0,S=F?o[L+K+1]:0,c=L+ze,p=o[c+3],u=o[c+7],g=o[c+11],z=o[c]-k*p,x=o[c+4]-k*u,y=o[c+8]-k*g,q=o[c+1]-S*p,b=o[c+5]-S*u,h=o[c+9]-S*g,U=x*h-y*b,_=y*q-z*h,j=z*b-x*q,d=U*p+_*u+j*g>0?1:-1;U*=d,_*=d,j*=d,r[0]=U,r[1]=_,r[2]=j,r[4]=-(u*h-g*b)*d,r[5]=-(g*q-p*h)*d,r[6]=-(p*b-u*q)*d,r[8]=-(x*g-y*u)*d,r[9]=-(y*p-z*g)*d,r[10]=-(z*u-x*p)*d;for(let $=0;$<3;$++)for(let B=0;B<3;B++)r[12+$*4+B]=e[$*3+B];let C=s[M+2];r[15]=this.#n(s[M]-e[9])/C,r[19]=e[11]-s[M+3],r[23]=this.#n(s[M+1]-e[10])/C,e[0]=z,e[1]=x,e[2]=y,e[3]=q,e[4]=b,e[5]=h,e[6]=p,e[7]=u,e[8]=g,e[9]=s[M],e[10]=s[M+1],e[11]=s[M+3];let P=this.g.historyValid(w)?this.#i:0,T=Pe[P&15],A=this.g.height(w);r[3]=P>0&&r[15]*r[15]+r[23]*r[23]<4e6?1:0,r[7]=.2,r[11]=P<16?1/(P+1):0,r[24]=this.g.width(G),r[25]=this.g.height(G),r[26]=this.g.width(w),r[27]=A,r[28]=(T&3)+.5,r[29]=(T>>2)+.5,r[30]=2/A*Math.hypot(r[8],r[9],r[10])/Math.hypot(U,_,j),r[31]=(P>>4)*.61803399%1,this.#i=P+1}#n(t){return t>12.5?t-25:t<-12.5?t+25:t}},I=t=>ve(t).replace(/\bUP\b/g,"-1.0"),X=`@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
`,fe=`struct View { ${ae.map(t=>`${t}: vec4<f32>`).join(", ")} }
`,ee=()=>`${X}${I(ye)}
@group(0) @binding(0) var<uniform> slice: vec4<f32>;
@group(0) @binding(1) var above: texture_3d<f32>;
@fragment fn fs(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> { return noise3(vec3(p.xy, slice.x) / 128.0); }
@fragment fn fs_mip(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> {
  let q = vec3<i32>(vec3(p.xy, slice.x)) * 2;
  var s = vec4(0.0);
  for (var i = 0; i < 8; i++) { s += textureLoad(above, q + vec3(i & 1, (i >> 1u) & 1, i >> 2u), 0); }
  return s * 0.125;
}
`,Ge=()=>`${X}${ue}${fe}
@group(0) @binding(0) var<uniform> vw: View;
@group(0) @binding(1) var<uniform> ck: CloudBlock;
@group(0) @binding(2) var t_noise: texture_2d<f32>;
@group(0) @binding(3) var t_noise3: texture_3d<f32>;
@group(0) @binding(4) var s_noise: sampler;
var<private> far: f32;
fn tx(uv: vec2<f32>, lod: f32) -> vec4<f32> { return textureSampleLevel(t_noise, s_noise, uv, lod); }
fn t3(p: vec3<f32>, lod: f32) -> vec4<f32> { return textureSampleLevel(t_noise3, s_noise, p, lod); }
${I(be)}struct Out { @location(0) now: vec4<f32>, @location(1) far: vec4<f32> }
@fragment fn fs(@builtin(position) p: vec4<f32>) -> Out {
  let c = march(p.xy);
  return Out(c, vec4(far));
}
`,Le=()=>`${X}${fe}
@group(0) @binding(0) var<uniform> vw: View;
@group(0) @binding(1) var t_now: texture_2d<f32>;
@group(0) @binding(2) var t_far: texture_2d<f32>;
@group(0) @binding(3) var t_was: texture_2d<f32>;
@group(0) @binding(4) var s_was: sampler;
fn now(q: vec2<f32>) -> vec4<f32> { return textureLoad(t_now, vec2<i32>(q), 0); }
fn dist(q: vec2<f32>) -> f32 { return textureLoad(t_far, vec2<i32>(q), 0).x; }
fn was(uv: vec2<f32>) -> vec4<f32> { return textureSampleLevel(t_was, s_was, uv, 0.0); }
${I(_e)}@fragment fn fs(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> { return resolve(p.xy); }
`,Se=(t,a)=>`${t}${ce}
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<uniform> lighting: LightingBlock;
@group(0) @binding(2) var t_all: texture_2d<f32>;
@group(0) @binding(3) var s_all: sampler;
${a?"":pe+ge}
struct Seen { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Seen {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  let m = transpose(frame.view_proj);
  let turn = select(-1.0, 1.0, dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0);
  let ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  let n = p - frame.taa.xy * f32((frame.flags >> 3u) & 1u); // the picture has no jitter
  return Seen(vec4(p, ${xe}, 1.0), n * vec2(0.5, -0.5) + 0.5);
}
@fragment fn fs(in: Seen) -> @location(0) vec4<f32> {
  let c = textureSampleLevel(t_all, s_all, in.uv, 0.0);
  ${a?"return vec4(min(c.rgb * lighting.exposure_flags.x, vec3(65000.0)), c.a);":"return vec4(srgb_oetf(clamp(pbr_neutral(c.rgb / max(c.a, 0.0001) * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))) * c.a, c.a);"}
}
`,re={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},Ue={color:re,alpha:re};function Te(t,a,r){let e=t.device,s=GPUShaderStage.FRAGMENT,o=GPUShaderStage.VERTEX,L={type:"uniform"},F=(i,f)=>e.createBuffer({label:i,size:f,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),k,S,c,p,u,g,z,x,y,q=null,b=[],h=[null,null],U=-1,_=(i,f,n,l)=>{let m=e.createShaderModule({label:i,code:f});return e.createRenderPipelineAsync({label:i,layout:"auto",vertex:{module:m,entryPoint:"vs"},fragment:{module:m,entryPoint:n,targets:l.map(v=>({format:v}))}})},j=async()=>{k=F("clouds-view",E.view.byteLength),S=F("clouds-block",a.head.byteLength);let i={magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"};p=e.createSampler({...i,addressModeU:"repeat",addressModeV:"repeat",addressModeW:"repeat"}),u=e.createSampler(i),c=e.createTexture({label:"clouds-noise3",size:[128,128,128],dimension:"3d",mipLevelCount:6,format:"rg8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),[g,z,x,y]=await Promise.all([_("clouds-noise3",ee(),"fs",["rg8unorm"]),_("clouds-noise3",ee(),"fs_mip",["rg8unorm"]),_("clouds-march",Ge(),"fs",["rgba16float","r32float"]),_("clouds-resolve",Le(),"fs",["rgba16float"])]),await Promise.all([B(t.main,t.mode)])},d=(i,f,n)=>{let l=e.createCommandEncoder(),m=i===0?g:z,v=new Float32Array((n-f)*64),W=F("clouds-slices",v.byteLength),le=c.createView({baseMipLevel:i,mipLevelCount:1}),Z=i===0?null:c.createView({baseMipLevel:i-1,mipLevelCount:1});for(let V=f;V<n;V++){v[(V-f)*64]=V+.5;let O=l.beginRenderPass({label:"clouds-noise3",colorAttachments:[{view:le,depthSlice:V,loadOp:"clear",storeOp:"store"}]}),H=[{binding:0,resource:{buffer:W,offset:(V-f)*256,size:16}}];Z&&H.push({binding:1,resource:Z}),O.setPipeline(m),O.setBindGroup(0,e.createBindGroup({layout:m.getBindGroupLayout(0),entries:H})),O.draw(3),O.end()}e.queue.writeBuffer(W,0,v),e.queue.submit([l.finish()]),e.queue.onSubmittedWorkDone().then(()=>W.destroy())},C=e.createBindGroupLayout({label:"clouds-shown",entries:[{binding:0,visibility:o,buffer:L},{binding:1,visibility:s,buffer:L},{binding:2,visibility:s,texture:{}},{binding:3,visibility:s,sampler:{}}]}),P=e.createPipelineLayout({bindGroupLayouts:[C]}),T=[],A=["",""],$=[0,0],B=(i,f)=>{let n=i.colors[0],l=i.samples;T[f]=null,A[f]=n,$[f]=l;let m=e.createShaderModule({label:"clouds-shown",code:Se(t.structs,i.hdr)});return e.createRenderPipelineAsync({label:"clouds-shown",layout:P,vertex:{module:m,entryPoint:"vs"},fragment:{module:m,entryPoint:"fs",targets:i.targets(Ue)},depthStencil:{format:i.depthFormat,depthWriteEnabled:!1,depthCompare:`${i.depthCompare}-equal`},multisample:{count:i.samples}}).then(v=>{A[f]===n&&$[f]===l&&(T[f]=v)},v=>console.error("[weft/render-clouds-volume] pipeline",v))};t.addVariant(i=>a.wanted()?B(i.main,t.mode^1):void 0);let D=()=>({view:void 0,loadOp:"clear",storeOp:"store"}),Y=D(),J=D(),Q=D(),se={label:N[0],colorAttachments:[Y,J]},ne={label:N[1],colorAttachments:[Q]},oe=[{name:N[0],reads:[],writes:[G,R],encode(i,f){E.frame(t.frame),e.queue.writeBuffer(k,0,E.view),e.queue.writeBuffer(S,0,a.head),q??=e.createBindGroup({layout:x.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:{buffer:S}},{binding:2,resource:a.noise.createView()},{binding:3,resource:c.createView()},{binding:4,resource:p}]}),Y.view=f.view(G),J.view=f.view(R);let n=i.beginRenderPass(se);n.setPipeline(x),n.setBindGroup(0,q),n.draw(3),n.end()}},{name:N[1],reads:[G,R],writes:[w],encode(i,f){f.epoch!==U&&(U=f.epoch,h[0]=h[1]=null,b=[]);let n=f.current(w);h[n]??=e.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:k}},{binding:1,resource:f.view(G)},{binding:2,resource:f.view(R)},{binding:3,resource:f.prev(w)},{binding:4,resource:u}]}),Q.view=f.view(w);let l=i.beginRenderPass(ne);l.setPipeline(y),l.setBindGroup(0,h[n]),l.draw(3),l.end()}}],E=new Be(t.graph,a,{nodes:oe,start:j,bake(i,f){if(d(0,i,f),f>=128)for(let n=1;n<=5;n++)d(n,0,128>>n)}},128,r);a.volume={block:()=>E.block(),draw(i){let f=t.main,n=t.mode,l=t.graph;if(!E.active||!i)return!1;(T[n]===void 0||A[n]!==f.colors[0]||$[n]!==f.samples)&&B(f,n);let m=T[n];if(!m)return!1;let v=l.current(w);return b[v]??=e.createBindGroup({layout:C,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:1,resource:{buffer:t.ring,offset:256,size:512}},{binding:2,resource:l.view(w)},{binding:3,resource:u}]}),i.setPipeline(m),i.setBindGroup(0,b[v]),i.draw(3),!0}}}function Ve(t){let a=t.render.seam,r=t.render.ext?.clouds;if(!a||!r||r.volume)return;let e=s=>t.report?.("render-clouds-volume",s);a.kind==="webgpu"?Te(a,r,e):null(a,r,e)}export{Ve as installWorker};
