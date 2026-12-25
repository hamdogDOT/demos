var m="ssr-hit",N="ssr-blur",Q="main-out",D={format:"rgba16f",sampled:!0,filter:"linear",scale:.5},ge=class{constructor(e,r,s,t){this.g=e,this.st=r,this.n=s,this.report=t}#t=!1;frame(e,r){let s=this.st.frame(e)&&!r;if(s===this.#t)return;this.#t=s;let t=this.g;if(s){for(let[c,f]of this.n.targets)t.declareTarget(c,f);let i=Math.max(t.passIndex("main"),t.passIndex("decals-end"),t.passIndex("ssao-apply")),l=t.passes[i+1]?.name;for(let c of this.n.nodes)t.addPass(c,l)}else{for(let i of this.n.nodes)t.removePass(i.name);for(let[i]of this.n.targets)t.dropTarget(i)}this.report(s)}},ue=`fn ssr_turn(v: vec3<f32>, m: mat4x4<f32>) -> vec3<f32> {
  let h = normalize(cross(vec3(m[0].x, m[1].x, m[2].x), vec3(m[0].y, m[1].y, m[2].y))) - vec3(0.0, 1.0, 0.0);
  let l = dot(h, h);
  return v - h * select(0.0, 2.0 * dot(v, h) / max(l, 1e-6), l > 1e-6);
}
`,fe=`vec3 ssr_turn(vec3 v, mat4 m) {
  vec3 h = normalize(cross(vec3(m[0].x, m[1].x, m[2].x), vec3(m[0].y, m[1].y, m[2].y))) - vec3(0.0, 1.0, 0.0);
  float l = dot(h, h);
  return v - h * (l > 1e-6 ? 2.0 * dot(v, h) / l : 0.0);
}
`,ze=ue+`fn ssr_pack(n: vec3<f32>, m: mat4x4<f32>) -> vec2<f32> {
  let t = ssr_turn(n, m);
  return t.xz / max(1.0 + t.y, 1e-3);
}
`,ye=fe+`vec2 ssr_pack(vec3 n, mat4 m) {
  vec3 t = ssr_turn(n, m);
  return t.xz / max(1.0 + t.y, 1e-3);
}
`,qe=`fn ssr_facing(e: vec2<f32>) -> vec3<f32> {
  let k = 2.0 / (1.0 + dot(e, e));
  return vec3(e.x * k, k - 1.0, e.y * k);
}
`,ke=`vec3 ssr_facing(vec2 e) {
  float k = 2.0 / (1.0 + dot(e, e));
  return vec3(e.x * k, k - 1.0, e.y * k);
}
`,$e=ue+qe+`fn ssr_normal(e: vec2<f32>, m: mat4x4<f32>) -> vec3<f32> { return ssr_turn(ssr_facing(e), m); }
`,Se=fe+ke+`vec3 ssr_normal(vec2 e, mat4 m) { return ssr_turn(ssr_facing(e), m); }
`,ve=44,X=32,pe=5,_e="0.8824969, 0.6065307, 0.3246525, 0.1353353",J=`struct Ssr { inv_vp: mat4x4<f32>, vp: mat4x4<f32>, k: vec4<f32>, p: vec4<f32>, size: vec4<f32> }
@group(0) @binding(0) var<uniform> u: Ssr;
@vertex
fn vs_ssr(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  return vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
fn full(q: vec2<i32>) -> vec2<i32> { return (q * 2 + 1) * vec2<i32>(u.size.xy) / (2 * vec2<i32>(u.size.zw)); }
`;function Fe(e){return J+`@group(0) @binding(1) var depth_tex: ${e?"texture_depth_multisampled_2d":"texture_depth_2d"};
@fragment
fn fs_depth(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  return vec4(textureLoad(depth_tex, full(vec2<i32>(fc.xy)), 0), 0.0, 0.0, 1.0);
}
`}var de=`@group(0) @binding(1) var hd: texture_2d<f32>;
@group(0) @binding(2) var t_n: texture_2d<f32>;
fn load_d(q: vec2<i32>) -> f32 { return textureLoad(hd, clamp(q, vec2<i32>(0), vec2<i32>(u.size.zw) - 1), 0).r; }
fn view_w(z: f32) -> f32 { return u.k.y / (z - u.k.x); }
fn scene_w(q: vec2<i32>) -> f32 { let d = load_d(q); return select(1e9, view_w(max(d, 1e-9)), d > 0.0); }
`;function Oe(){return J+de+`@group(0) @binding(3) var t_w: texture_2d<f32>;
@group(0) @binding(4) var t_scene: texture_2d<f32>;
${$e}fn world_at(uv: vec2<f32>, z: f32) -> vec3<f32> {
  let h = u.inv_vp * vec4(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, z, 1.0);
  return h.xyz / h.w;
}
fn on_screen(c: vec4<f32>) -> vec3<f32> { return vec3(c.x / c.w * 0.5 + 0.5, 0.5 - c.y / c.w * 0.5, c.z / c.w); }
fn fuzz(s: vec3<f32>) -> f32 { return length(world_at(s.xy + 1.0 / u.size.zw, s.z) - world_at(s.xy, s.z)) + 0.002 * view_w(s.z); }
fn before(s: vec3<f32>, q: vec2<i32>) -> bool {
  let hp = full(clamp(q, vec2<i32>(0), vec2<i32>(u.size.zw) - 1));
  let hs = textureLoad(t_n, hp, 0);
  return hs.z > 0.0 && dot(world_at(s.xy, s.z) - world_at((vec2<f32>(hp) + 0.5) / u.size.xy, load_d(q)), ssr_normal(hs.xy, u.vp)) > -fuzz(s);
}
@fragment
fn fs_trace(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let q = vec2<i32>(fc.xy);
  let d = load_d(q);
  let fp = full(q);
  let s = textureLoad(t_n, fp, 0);
  let w = textureLoad(t_w, fp, 0).rgb;
  let gloss = 1.0 - smoothstep(u.p.y * 0.6, u.p.y, s.z);
  if (d <= 0.0 || max(w.x, max(w.y, w.z)) * gloss < 0.004) { return vec4(0.0); }
  let uv = (vec2<f32>(fp) + 0.5) / u.size.xy;
  let n = ssr_normal(s.xy, u.vp);
  let p = world_at(uv, d);
  let r = reflect(normalize(p - world_at(uv, 1.0)), n);
  let c0 = u.vp * vec4(p + n * (0.002 * view_w(d)), 1.0);
  let c1 = u.vp * vec4(p + r * u.k.w, 1.0);
  let wm = min(0.05, c0.w * 0.5);
  let k1 = select(1.0, (c0.w - wm) / max(c0.w - c1.w, 1e-6), c1.w < wm);
  let ce = mix(c0, c1, k1);
  let a = on_screen(c0);
  var v = on_screen(ce) - a;
  let e = select(a.xy, 1.0 - a.xy, v.xy > vec2(0.0)) / max(abs(v.xy), vec2(1e-6));
  let k2 = min(1.0, min(e.x, e.y));
  v *= k2;
  let px = 1.0 / max(max(abs(v.x) * u.size.z, abs(v.y) * u.size.w), 1e-3);
  let j = fract(52.9829189 * fract(dot(fc.xy, vec2(0.06711056, 0.00583715))));
  var lo = 0.0;
  var hi = 0.0;
  var wp = view_w(a.z);
  var hit = false;
  for (var i = 0; i < ${X}; i++) {
    let x = (f32(i) + 0.5 + 0.5 * j) / ${X}.0;
    hi = max(x * x, f32(i + 1) * px);
    if (hi > 1.0) { break; }
    let b = a + v * hi;
    let wc = view_w(b.z);
    let ws = scene_w(vec2<i32>(b.xy * u.size.zw));
    if (wc > ws * 1.002 && (min(wp, wc) < ws * 1.01 + u.p.x || before(a + v * lo, vec2<i32>(b.xy * u.size.zw)))) {
      let end = hi;
      for (var k = 0; k < ${pe}; k++) {
        let m = (lo + hi) * 0.5;
        let c = a + v * m;
        let behind = view_w(c.z) > scene_w(vec2<i32>(c.xy * u.size.zw));
        lo = select(m, lo, behind);
        hi = select(hi, m, behind);
      }
      let c = a + v * hi;
      hit = view_w(c.z) <= scene_w(vec2<i32>(c.xy * u.size.zw)) * 1.01 + u.p.x;
      if (hit) { break; }
      hi = end;
    }
    lo = hi;
    wp = wc;
  }
  if (!hit) { return vec4(0.0); }
  let b = a + v * hi;
  let hq = clamp(vec2<i32>(b.xy * u.size.zw), vec2<i32>(0), vec2<i32>(u.size.zw) - 1);
  let hp = full(hq);
  let hs = textureLoad(t_n, hp, 0);
  let hn = ssr_normal(hs.xy, u.vp);
  let front = select(1.0, step(dot(hn, r), 0.0), hs.z > 0.0);
  let m = hi * k2;
  let far = k1 * m * c0.w / ((1.0 - m) * ce.w + m * c0.w);
  let edge = min(min(b.x, 1.0 - b.x), min(b.y, 1.0 - b.y));
  let sure = gloss * front * smoothstep(0.0, 0.08, edge) * (1.0 - smoothstep(0.8, 1.0, far));
  return vec4(min(textureLoad(t_scene, hp, 0).rgb, vec3(64.0)) * sure, sure);
}
`}function se(){return J+de+`@group(0) @binding(3) var t_in: texture_2d<f32>;
const GW = array<f32, 4>(${_e});
fn blur(fc: vec4<f32>, dir: vec2<f32>) -> vec4<f32> {
  let q = vec2<i32>(fc.xy);
  var sum = textureLoad(t_in, q, 0);
  let rough = textureLoad(t_n, full(q), 0).z;
  if (rough >= u.p.y) { return vec4(0.0); }
  let wide = rough * rough * 0.03 * u.size.w;
  if (wide < 0.125) { return sum; }
  let wc = scene_w(q);
  let tol = 1.0 / (0.1 * wc + 0.01);
  var ws = 1.0;
  for (var i = 1; i <= 4; i++) {
    let o = vec2<i32>(round(dir * (f32(i) * wide)));
    for (var s = -1; s <= 1; s += 2) {
      let qq = clamp(q + o * s, vec2<i32>(0), vec2<i32>(u.size.zw) - 1);
      let near = clamp(1.0 - abs(scene_w(qq) - wc) * tol, 0.0, 1.0);
      let wt = GW[i - 1] * near * clamp(1.0 - 4.0 * abs(textureLoad(t_n, full(qq), 0).z - rough), 0.0, 1.0);
      sum += textureLoad(t_in, qq, 0) * wt;
      ws += wt;
    }
  }
  return sum / ws;
}
@fragment
fn fs_blur_h(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return blur(fc, vec2(1.0, 0.0)); }
@fragment
fn fs_blur_v(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return blur(fc, vec2(0.0, 1.0)); }
`}function Ee(){return J+`@group(0) @binding(1) var t_hit: texture_2d<f32>;
@group(0) @binding(2) var t_n: texture_2d<f32>;
@group(0) @binding(3) var t_w: texture_2d<f32>;
@group(0) @binding(4) var samp: sampler;
@fragment
fn fs_apply(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let q = vec2<i32>(fc.xy);
  let h = textureSampleLevel(t_hit, samp, fc.xy / u.size.xy, 0.0) * u.k.z;
  return vec4(h.rgb * textureLoad(t_w, q, 0).rgb, textureLoad(t_n, q, 0).w * h.a);
}
`}var Le=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,H=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform mat4 u_ivp;
uniform mat4 u_vp;
uniform vec4 u_k;
uniform vec4 u_p;
uniform vec4 u_size;
uniform sampler2D t_n;
out vec4 o;
ivec2 full(ivec2 q) { return (q * 2 + 1) * ivec2(u_size.xy) / (2 * ivec2(u_size.zw)); }
`,he=`uniform sampler2D u_depth;
float load_d(ivec2 q) { return texelFetch(u_depth, full(clamp(q, ivec2(0), ivec2(u_size.zw) - 1)), 0).r; }
float view_w(float z) { return u_k.y / (z - u_k.x); }
float scene_w(ivec2 q) { float d = load_d(q); return d > 0.0 ? view_w(d) : 1e9; }
`;function Re(){return H+he+`uniform sampler2D t_w;
uniform sampler2D t_scene;
${Se}vec3 world_at(vec2 uv, float z) { vec4 h = u_ivp * vec4(uv * 2.0 - 1.0, z, 1.0); return h.xyz / h.w; }
float fuzz(vec3 s) { return length(world_at(s.xy + 1.0 / u_size.zw, s.z) - world_at(s.xy, s.z)) + 0.002 * view_w(s.z); }
bool before(vec3 s, ivec2 q) {
  ivec2 hp = full(clamp(q, ivec2(0), ivec2(u_size.zw) - 1));
  vec4 hs = texelFetch(t_n, hp, 0);
  return hs.z > 0.0 && dot(world_at(s.xy, s.z) - world_at((vec2(hp) + 0.5) / u_size.xy, load_d(q)), ssr_normal(hs.xy, u_vp)) > -fuzz(s);
}
vec3 on_screen(vec4 c) { return vec3(c.xy / c.w * 0.5 + 0.5, c.z / c.w); }
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy), fp = full(q);
  float d = load_d(q);
  vec4 s = texelFetch(t_n, fp, 0);
  vec3 w = texelFetch(t_w, fp, 0).rgb;
  float gloss = 1.0 - smoothstep(u_p.y * 0.6, u_p.y, s.z);
  o = vec4(0.0);
  if (d <= 0.0 || max(w.x, max(w.y, w.z)) * gloss < 0.004) return;
  vec2 uv = (vec2(fp) + 0.5) / u_size.xy;
  vec3 n = ssr_normal(s.xy, u_vp), p = world_at(uv, d), r = reflect(normalize(p - world_at(uv, 1.0)), n);
  vec4 c0 = u_vp * vec4(p + n * (0.002 * view_w(d)), 1.0), c1 = u_vp * vec4(p + r * u_k.w, 1.0);
  float wm = min(0.05, c0.w * 0.5), k1 = c1.w < wm ? (c0.w - wm) / max(c0.w - c1.w, 1e-6) : 1.0;
  vec4 ce = mix(c0, c1, k1);
  vec3 a = on_screen(c0), v = on_screen(ce) - a;
  vec2 e = mix(a.xy, 1.0 - a.xy, vec2(greaterThan(v.xy, vec2(0.0)))) / max(abs(v.xy), vec2(1e-6));
  float k2 = min(1.0, min(e.x, e.y));
  v *= k2;
  float px = 1.0 / max(max(abs(v.x) * u_size.z, abs(v.y) * u_size.w), 1e-3);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float lo = 0.0, hi = 0.0, wp = view_w(a.z);
  bool hit = false;
  for (int i = 0; i < ${X}; i++) {
    float x = (float(i) + 0.5 + 0.5 * j) / ${X}.0;
    hi = max(x * x, float(i + 1) * px);
    if (hi > 1.0) break;
    vec3 b = a + v * hi;
    float wc = view_w(b.z), ws = scene_w(ivec2(b.xy * u_size.zw));
    if (wc > ws * 1.002 && (min(wp, wc) < ws * 1.01 + u_p.x || before(a + v * lo, ivec2(b.xy * u_size.zw)))) {
      float end = hi;
      for (int k = 0; k < ${pe}; k++) {
        float m = (lo + hi) * 0.5;
        vec3 c = a + v * m;
        bool behind = view_w(c.z) > scene_w(ivec2(c.xy * u_size.zw));
        lo = behind ? lo : m;
        hi = behind ? m : hi;
      }
      vec3 c = a + v * hi;
      hit = view_w(c.z) <= scene_w(ivec2(c.xy * u_size.zw)) * 1.01 + u_p.x;
      if (hit) break;
      hi = end;
    }
    lo = hi;
    wp = wc;
  }
  if (!hit) return;
  vec3 b = a + v * hi;
  ivec2 hq = clamp(ivec2(b.xy * u_size.zw), ivec2(0), ivec2(u_size.zw) - 1), hp = full(hq);
  vec4 hs = texelFetch(t_n, hp, 0);
  vec3 hn = ssr_normal(hs.xy, u_vp);
  float front = hs.z > 0.0 ? step(dot(hn, r), 0.0) : 1.0;
  float m = hi * k2, far = k1 * m * c0.w / ((1.0 - m) * ce.w + m * c0.w);
  float edge = min(min(b.x, 1.0 - b.x), min(b.y, 1.0 - b.y));
  float sure = gloss * front * smoothstep(0.0, 0.08, edge) * (1.0 - smoothstep(0.8, 1.0, far));
  o = vec4(min(texelFetch(t_scene, hp, 0).rgb, vec3(64.0)) * sure, sure);
}`}function ie(e){return H+he+`uniform sampler2D t_in;
const float GW[4] = float[4](${_e});
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  o = texelFetch(t_in, q, 0);
  float rough = texelFetch(t_n, full(q), 0).z, wide = rough * rough * 0.03 * u_size.w;
  if (rough >= u_p.y) o = vec4(0.0);
  if (wide < 0.125 || rough >= u_p.y) return;
  float wc = scene_w(q), tol = 1.0 / (0.1 * wc + 0.01), ws = 1.0;
  for (int i = 1; i <= 4; i++) {
    ivec2 off = ivec2(floor(${e?"vec2(1.0, 0.0)":"vec2(0.0, 1.0)"} * (float(i) * wide) + 0.5));
    for (int s = -1; s <= 1; s += 2) {
      ivec2 qq = clamp(q + off * s, ivec2(0), ivec2(u_size.zw) - 1);
      float near = clamp(1.0 - abs(scene_w(qq) - wc) * tol, 0.0, 1.0);
      float wt = GW[i - 1] * near * clamp(1.0 - 4.0 * abs(texelFetch(t_n, full(qq), 0).z - rough), 0.0, 1.0);
      o += texelFetch(t_in, qq, 0) * wt;
      ws += wt;
    }
  }
  o /= ws;
}`}function Pe(){return H+`uniform sampler2D t_in;
uniform sampler2D t_w;
void main() {
  ivec2 q = ivec2(gl_FragCoord.xy);
  vec4 h = textureLod(t_in, gl_FragCoord.xy / u_size.xy, 0.0) * u_k.z;
  o = vec4(h.rgb * texelFetch(t_w, q, 0).rgb, texelFetch(t_n, q, 0).w * h.a);
}`}var ne=27;function Te(e,r){let s=e.gl,t=r.data,i=t.subarray(0,16),l=t.subarray(16,32),c=-1,f=-1,v=(x,E,y,g)=>{let w=e.compile(Le,E),b=a=>s.getUniformLocation(w,a);e.st.useProgram(w),y.forEach(([a],p)=>s.uniform1i(b(a),ne+p));let q=b("u_ivp"),L=b("u_vp"),T=["u_k","u_p","u_size"].map(b),k=y.map(a=>a[1]),$=g==="main-color",S=-1;return{name:x,reads:$?[...k,g]:k,writes:[g],run(a,p){if((p.epoch!==c||p.scaleEpoch!==f)&&(c=p.epoch,f=p.scaleEpoch,r.sizes(p.rectW("depth"),p.rectH("depth"),p.width(m),p.height(m))),e.st.useProgram(w),r.ver!==S){S=r.ver,q&&a.uniformMatrix4fv(q,!1,i),L&&a.uniformMatrix4fv(L,!1,l);for(let h=0;h<3;h++){let F=T[h],z=32+h*4;F&&a.uniform4f(F,t[z],t[z+1],t[z+2],t[z+3])}}e.st.bindVertexArray(e.emptyVao),e.st.depth(!1),e.st.cull(!1),e.st.blend($),$&&a.blendFuncSeparate(a.ONE,a.ONE_MINUS_SRC_ALPHA,a.ZERO,a.ONE);for(let h=0;h<k.length;h++)a.activeTexture(a.TEXTURE0+ne+h),a.bindTexture(a.TEXTURE_2D,p.texture(k[h]));a.activeTexture(a.TEXTURE0),a.drawArrays(a.TRIANGLES,0,3),$&&a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}}},o=["t_n","ssr"],u=["t_w","ssr-w"],_=["u_depth","depth-copy"];return{targets:[[m,D],[N,D]],nodes:[v("ssr-trace",Re(),[_,o,u,["t_scene",Q]],m),v("ssr-blur-h",ie(!0),[_,o,["t_in",m]],N),v("ssr-blur-v",ie(!1),[_,o,["t_in",N]],m),v("ssr-apply",Pe(),[["t_in",m],o,u],"main-color")]}}function Ge(e,r,s=!1){let t=s?"ssao-depth":"ssr-depth",i=s?"ssr-trace":t,l=e.device,c=GPUShaderStage.FRAGMENT,f=l.createBuffer({label:"ssr",size:ve*4,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),v=l.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),o={binding:0,resource:{buffer:f}},u=(n,O,R=!1,M=!1)=>l.createBindGroupLayout({label:n,entries:[{binding:0,visibility:c,buffer:{type:"uniform"}},...O.map((G,P)=>({binding:P+1,visibility:c,texture:{sampleType:G,multisampled:M}})),...R?[{binding:O.length+1,visibility:c,sampler:{type:"filtering"}}]:[]]}),_=(n,O,R,M=!1)=>l.createBindGroup({layout:O,entries:[o,...R.map((G,P)=>({binding:P+1,resource:n.view(G)})),...M?[{binding:R.length+1,resource:v}]:[]]}),x=(n,O,R,M,G,P=1)=>{let W=l.createShaderModule({label:n,code:O});return l.createRenderPipeline({label:n,layout:l.createPipelineLayout({bindGroupLayouts:[M]}),vertex:{module:W,entryPoint:"vs_ssr"},fragment:{module:W,entryPoint:R,targets:[G]},primitive:{topology:"triangle-list"},multisample:{count:P}})},E=e.main.samples===4,y=u("ssr-depth",["depth"],!1,E),g=u("ssr-trace",["unfilterable-float","unfilterable-float","unfilterable-float","unfilterable-float"]),w=u("ssr-blur",["unfilterable-float","unfilterable-float","unfilterable-float"]),b=u("ssr-apply",["float","unfilterable-float","unfilterable-float"],!0),q={format:"rgba16float"},L=s?null:x("ssr-depth",Fe(E),"fs_depth",y,{format:"r32float"}),T=x("ssr-trace",Oe(),"fs_trace",g,q),k=x("ssr-blur-h",se(),"fs_blur_h",w,q),$=x("ssr-blur-v",se(),"fs_blur_v",w,q),S=null,a="",p=0,h=()=>{let n=e.main,O=n.colors[0];return(S===null||a!==O||p!==n.samples)&&(a=O,p=n.samples,S=x("ssr-apply",Ee(),"fs_apply",b,{format:O,blend:{color:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}},p)),S},F=-1,z=-1,A=-1,j=null,d=null,ee=null,te=null,re=null,xe=n=>{(n.epoch!==F||n.scaleEpoch!==z)&&(n.epoch!==F&&(s||(j=_(n,y,["depth"])),d=_(n,g,[t,"ssr","ssr-w",Q]),ee=_(n,w,[t,"ssr",m]),te=_(n,w,[t,"ssr",N]),re=_(n,b,[m,"ssr","ssr-w"],!0)),F=n.epoch,z=n.scaleEpoch,r.sizes(n.rectW("depth"),n.rectH("depth"),n.width(m),n.height(m))),r.ver!==A&&(A=r.ver,l.queue.writeBuffer(f,0,r.data))},B=(n,O,R,M)=>{let G=R==="main-color",P={view:void 0,loadOp:G?"load":"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:0}},W={label:n,colorAttachments:[P]},Y={name:n,reads:O,writes:[R],encode(be,I){n===i&&xe(I),P.view=I.view(R),P.storeOp=I.storeOp(Y.index,0),G&&(P.resolveTarget=I.resolveTarget(Y.index,0));let V=be.beginRenderPass(W);G&&I.viewport(V,Y.index),M(V),V.draw(3),V.end()}};return Y};return{targets:[...s?[]:[[t,{format:"r32f",sampled:!0,scale:.5}]],[m,D],[N,D]],nodes:[...s?[]:[B(t,["depth"],t,n=>{n.setPipeline(L),n.setBindGroup(0,j)})],B("ssr-trace",[t,"ssr","ssr-w",Q],m,n=>{n.setPipeline(T),n.setBindGroup(0,d)}),B("ssr-blur-h",[t,"ssr",m],N,n=>{n.setPipeline(k),n.setBindGroup(0,ee)}),B("ssr-blur-v",[t,"ssr",N],m,n=>{n.setPipeline($),n.setBindGroup(0,te)}),B("ssr-apply",[m,"ssr","ssr-w","main-color"],"main-color",n=>{n.setPipeline(h()),n.setBindGroup(0,re)})]}}function U(e,r,s){let t=e.indexOf(r);if(t<0||e.indexOf(r,t+1)>=0)throw new Error("render-ssr: anchor "+r.trim().slice(0,50)+" is not once in render-pbr's shader");return e.slice(0,t)+s+e.slice(t+r.length)}var oe=`// f0 = 1 with the black LUT: 0 / 0 without the floor
`,Z=`1e-8), fog_f);
`,Ae=`
  return color;
}`,ae=`  color += ambient;
`;function me(e,r){let s=(l,c)=>r?`let ${c}`:`vec${l} ${c}`,t=U(e,oe,oe+`  ${s(4,"ssr_r")} = vec4(1.0, 0.0425, 1.04, -0.04) - rough * vec4(1.0, 0.0275, 0.572, -0.022);
  ${s(2,"ssr_ab")} = vec2(-1.04, 1.04) * (min(ssr_r.x * ssr_r.x, exp2(-9.28 * NoV)) * ssr_r.x + ssr_r.y) + ssr_r.zw;
  ssr_w = mix(f0 * ssr_ab.x + ssr_ab.y, fss + fms, lighting.ibl.z) * occlusion;
  ssr_e = color;
`),i=t.indexOf(Ae,t.indexOf(`  ssr_e = color;
`));if(i<0)throw new Error("render-ssr: anchor return color is not in render-pbr's shader");return U(t.slice(0,i)+`
  ssr_e = color - ssr_e;
  ssr_i = color - ssr_i;`+t.slice(i),ae,`  ssr_i = color;
`+ae)}function Me(e,r){let s=me(e,!0);s=U(s,Z,Z+`  let ssr_f = select(1.0 - fog_f, 0.0, unlit);
  ssr_w *= ssr_f;
  let ssr_s = clamp(vec2(dot(ssr_e, SSR_Y), dot(ssr_i, SSR_Y)) * ssr_f / max(dot(color, SSR_Y), 1e-6), vec2(0.0), vec2(1.0));
  ssr_n = vec4(ssr_pack(N, frame.view_proj), rough, ssr_s.x);
  ssr_a = ssr_s.y;
`);let t=`@fragment
fn fs_pbr(i: VsOut, @builtin(front_facing) front: bool) -> `,i=s.indexOf(t),l=s.indexOf(` {
`,i+t.length);if(i<0||l<0||s.indexOf(t,i+1)>=0)throw new Error("render-ssr: anchor fs_pbr is not once in render-pbr's shader");let c=s.slice(i+t.length,l),f=c.startsWith("@location(0)"),v=f?["@location(0) c: vec4<f32>"]:new RegExp(`struct ${c} \\{ (.*?) \\}`).exec(s)[1].split(", "),o=f?["r"]:v.map(u=>"r."+/(\w+):/.exec(u)[1]);return s=s.slice(0,i)+`fn fs_pbr_ssr(i: VsOut, front: bool) -> ${f?"vec4<f32>":c}`+s.slice(l),`struct FsSsr { ${v.join(", ")}, @location(${r}) ssr: vec4<f32>, @location(${r+1}) ssw: vec4<f32> }
var<private> ssr_n: vec4<f32>;
var<private> ssr_w: vec3<f32>;
var<private> ssr_e: vec3<f32>;
var<private> ssr_i: vec3<f32>;
var<private> ssr_a: f32;
const SSR_Y = vec3<f32>(0.2126, 0.7152, 0.0722);
${ze}${s}
${t}FsSsr {
  let r = fs_pbr_ssr(i, front);
  return FsSsr(${o.join(", ")}, ssr_n, vec4(min(ssr_w, vec3(1.0)), ssr_a));
}
`}function Ne(e,r,s){let t=new RegExp(`@fragment\\nfn ${s}\\(i: (\\w+)\\) -> (@location\\(0\\) vec4<f32>|\\w+) \\{`).exec(e);if(!t)throw new Error("render-ssr: no fragment entry "+s);let i=t[2].startsWith("@"),l=i?["@location(0) c: vec4<f32>"]:new RegExp(`struct ${t[2]} \\{ (.*?) \\}`).exec(e)[1].split(", "),c=i?["r"]:l.map(f=>"r."+/(\w+):/.exec(f)[1]);return e.replace(t[0],()=>`fn ${s}_ssr(i: ${t[1]}) -> ${i?"vec4<f32>":t[2]} {`)+`
struct FsSsrM { ${l.join(", ")}, @location(${r}) ssr: vec4<f32>, @location(${r+1}) ssw: vec4<f32> }
@fragment
fn ${s}(i: ${t[1]}) -> FsSsrM {
  let r = ${s}_ssr(i);
  return FsSsrM(${c.join(", ")}, vec4(0.0), vec4(0.0));
}
`}function Ue(e,r){let s="layout(location = 0) out vec4 o;",t=U(e,e.includes(s)?s:"out vec4 o;",`${s}
layout(location = ${r}) out vec4 o_ssr;
layout(location = ${r+1}) out vec4 o_ssw;`);return U(t,`void main() {
`,`void main() {
  o_ssr = o_ssw = vec4(0.0);
`)}function je(e,r){let s=me(e,!1);s=U(s,Z,Z+`  float ssr_f = unlit ? 0.0 : 1.0 - fog_f;
  const vec3 SSR_Y = vec3(0.2126, 0.7152, 0.0722);
  vec2 ssr_s = clamp(vec2(dot(ssr_e, SSR_Y), dot(ssr_i, SSR_Y)) * ssr_f / max(dot(color, SSR_Y), 1e-6), 0.0, 1.0);
  o_ssr = vec4(ssr_pack(N, frame.view_proj), rough, ssr_s.x);
  o_ssw = vec4(min(ssr_w * ssr_f, vec3(1.0)), ssr_s.y);
`);let t="layout(location = 0) out vec4 o;";return U(s,s.includes(t)?t:"out vec4 o;",`${t}
layout(location = ${r}) out vec4 o_ssr;
layout(location = ${r+1}) out vec4 o_ssw;
vec3 ssr_w = vec3(0.0), ssr_e = vec3(0.0), ssr_i = vec3(0.0);
${ye}`)}var Be=256,we=1024;var Ie=48,We=256,Je=1<<20,le=(e,r)=>e+r>>>2,Qe=we*32,He=we*4,Ke=We*Ie;function Ye(e,r){let s=e[0],t=e[1],i=e[2],l=e[3],c=e[4],f=e[5],v=e[6],o=e[7],u=e[8],_=e[9],x=e[10],E=e[11],y=e[12],g=e[13],w=e[14],b=e[15],q=s*f-t*c,L=s*v-i*c,T=s*o-l*c,k=t*v-i*f,$=t*o-l*f,S=i*o-l*v,a=u*g-_*y,p=u*w-x*y,h=u*b-E*y,F=_*w-x*g,z=_*b-E*g,A=x*b-E*w,j=q*A-L*z+T*F+k*h-$*p+S*a;if(!(Math.abs(j)>1e-30)||!Number.isFinite(j))return!1;let d=1/j;return r[0]=(f*A-v*z+o*F)*d,r[1]=(i*z-t*A-l*F)*d,r[2]=(g*S-w*$+b*k)*d,r[3]=(x*$-_*S-E*k)*d,r[4]=(v*h-c*A-o*p)*d,r[5]=(s*A-i*h+l*p)*d,r[6]=(w*T-y*S-b*L)*d,r[7]=(u*S-x*T+E*L)*d,r[8]=(c*z-f*h+o*a)*d,r[9]=(t*h-s*z-l*a)*d,r[10]=(y*$-g*T+b*q)*d,r[11]=(_*T-u*$-E*q)*d,r[12]=(f*p-c*F-v*a)*d,r[13]=(s*F-t*p+i*a)*d,r[14]=(g*L-y*k-w*q)*d,r[15]=(u*k-_*L+x*q)*d,!0}function Ve(e,r,s){let t=e[3]*e[3]+e[7]*e[7]+e[11]*e[11];if(!(t>1e-12)){r[s]=0,r[s+1]=0;return}let i=(e[2]*e[3]+e[6]*e[7]+e[10]*e[11])/t;r[s]=i,r[s+1]=e[14]-i*e[15]}var K=Be>>>2,ce=K+126,Ce=K+111,De=K+75,Xe=0,C=(e,r)=>e>0?Math.min(e,r):0,Ze=class{data=new Float32Array(ve);ver=0;#t=null;#i=new Float64Array(16);#r=new Float32Array(16);#s=!1;frame(e){let r=e.u32;if((this.#t===null||this.#t.buffer!==r.buffer)&&(this.#t=new Float32Array(r.buffer)),r[le(e.desc,104)]!==1)return!1;let s=this.#t,t=this.data,i=e.base+r[le(e.desc,80)]>>>2,l=C(s[i+ce],1),c=C(s[i+ce+1],1e4),f=C(s[i+Ce],1);if(l===0||c===0||f===0)return!1;let v=!1;for(let o=0;o<16;o++){let u=s[i+Xe+o];u!==t[16+o]&&(u===u||t[16+o]===t[16+o])&&(t[16+o]=u,this.#r[o]=u,v=!0)}if(v){if(Ve(this.#r,t,32),this.#s=Ye(this.#r,this.#i)&&t[33]!==0,this.#s)for(let o=0;o<16;o++)t[o]=this.#i[o];this.ver++}return this.#e(34,l),this.#e(35,c),this.#e(36,C(s[i+De],1e3)),this.#e(37,f),this.#s}#e(e,r){let s=Math.fround(r);this.data[e]!==s&&(this.data[e]=s,this.ver++)}sizes(e,r,s,t){this.#e(40,e),this.#e(41,r),this.#e(42,s),this.#e(43,t)}};function et(e){let r=e.render.seam??e.gpu.seam,s=e.render.ext??e.gpu.ext;if(!r||!s)return;let t=0,i=e.options?.ssr==="0"?"?ssr=0":r.mainOutput("ssr","rgba16f");i===""&&(t=r.kind==="webgpu"?r.main.targets().length-1:r.main.outputs,i=r.mainOutput("ssr-w","rgba8"),i!==""&&(s.spareSlot=t));let l=o=>e.report?.("render-ssr",{slot:t,reason:i,...o});if(i!==""){i!=="?ssr=0"&&console.warn("[weft/render-ssr] no slot: "+i),t=0,l({active:!1});return}r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let c=new Ze,f=null,v=(o,u)=>new ge(o,c,u,_=>{s.ssao?.half&&(s.ssao.half.want=_),l({active:_})});s.ssr={slot:t,wgsl:(o,u)=>u!==void 0?Ne(o,t,u):Me(o,t),glsl:(o,u)=>u===!0?Ue(o,t):je(o,t),frame:(o,u)=>{f??=r.kind==="webgpu"?v(r.graph,Ge(r,c,s.ssao?.half!==void 0)):v(r.graph,Te(r,c)),f.frame(o,u||!r.main.hdr)}},l({active:!1})}export{et as installWorker};
