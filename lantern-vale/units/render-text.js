var X={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},C="canvas",ee=1024;var te=3,le=48,ce=256,he=1<<20,z=64,b=(t,l)=>t+l>>>2,we=ee*32,ke=ee*4,Te=ce*le,ne=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var atlas: texture_2d<f32>;
@group(1) @binding(1) var samp: sampler;
@group(1) @binding(2) var sdfPage: texture_2d<f32>;
@group(1) @binding(3) var emojiPage: texture_2d<f32>;

struct GlyphIn {
  @location(0) rect: vec4<f32>,
  @location(1) uv: vec4<f32>,
  @location(2) color: vec4<f32>,
  @location(3) px: f32,
  @location(4) color1: vec4<f32>,
  @location(5) radii: vec4<u32>,
  @location(6) bb: vec2<f32>,
  @location(7) kind: vec4<u32>,
  @location(8) clip: vec4<i32>,
  @location(9) xf: vec4<f32>,
}
struct TextOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @location(2) @interpolate(flat) px: f32,
  @location(3) local: vec2<f32>,
  @location(4) canvas: vec2<f32>,
  @location(5) @interpolate(flat) color1: vec4<f32>,
  @location(6) @interpolate(flat) radii: vec4<f32>,
  @location(7) @interpolate(flat) hb: vec4<f32>,
  @location(8) @interpolate(flat) kind: vec4<u32>,
  @location(9) @interpolate(flat) clip: vec4<f32>,
  @location(10) @interpolate(flat) grad: vec4<f32>,
}

@vertex fn vs_text(@builtin(vertex_index) v: u32, g: GlyphIn) -> TextOut {
  let c = vec2<f32>(f32(v & 1u), f32(v >> 1u));
  let centre = (g.rect.xy + g.rect.zw) * 0.5;
  let hs = (g.rect.zw - g.rect.xy) * 0.5;
  let l = mix(g.rect.xy, g.rect.zw, c) - centre;
  let m = g.xf * 8.0;
  let p = centre + vec2<f32>(m.x * l.x + m.z * l.y, m.y * l.x + m.w * l.y);
  var o: TextOut;
  o.pos = vec4<f32>(p.x / frame.viewport.x * 2.0 - 1.0, 1.0 - p.y / frame.viewport.y * 2.0, 0.0, 1.0);
  o.uv = mix(g.uv.xy, g.uv.zw, c);
  o.color = g.color;
  o.px = g.px;
  o.local = l;
  o.canvas = p;
  o.color1 = g.color1;
  o.radii = vec4<f32>(g.radii);
  o.hb = vec4<f32>(hs, g.bb * 4096.0);
  o.kind = g.kind;
  o.clip = vec4<f32>(g.clip);
  o.grad = vec4<f32>((g.uv.xy * 3.0 - 1.0) * hs * 2.0 - hs, (g.uv.zw * 3.0 - 1.0) * hs * 2.0 - hs);
  if (g.kind.x == 3u) {
    let ts = vec2<f32>(textureDimensions(atlas, 0));
    let sc = vec2<f32>(length(m.xy), length(m.zw));
    let t = abs(g.uv.zw - g.uv.xy) * ts / max(hs * 2.0 * sc, vec2<f32>(0.0001));
    o.px = max(0.0, log2(max(max(t.x, t.y), 0.0001)));
  }
  return o;
}

fn toSrgb(l: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(l, vec3<f32>(1.0 / 2.4)) - 0.055, l * 12.92, l <= vec3<f32>(0.0031308));
}

fn sdBox(p: vec2<f32>, b: vec2<f32>, r: f32) -> f32 {
  let q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2<f32>(0.0))) - r;
}

fn corner(p: vec2<f32>, r: vec4<f32>, b: vec2<f32>) -> f32 {
  let k = select(select(r.x, r.y, p.x > 0.0), select(r.w, r.z, p.x > 0.0), p.y > 0.0);
  return min(k, min(b.x, b.y));
}

fn erf2(x: vec2<f32>) -> vec2<f32> {
  let s = sign(x);
  let a = abs(x);
  var r = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
  r = r * r;
  return s - s / (r * r);
}

fn shadowX(x: f32, y: f32, sigma: f32, r: f32, hs: vec2<f32>) -> f32 {
  let delta = min(hs.y - r - abs(y), 0.0);
  let curved = hs.x - r + sqrt(max(0.0, r * r - delta * delta));
  let i = 0.5 + 0.5 * erf2((x + vec2<f32>(-curved, curved)) * (0.70710678 / sigma));
  return i.y - i.x;
}

fn shadow(p: vec2<f32>, hs: vec2<f32>, sigma: f32, r: f32) -> f32 {
  let s0 = clamp(-3.0 * sigma, p.y - hs.y, p.y + hs.y);
  let s1 = clamp(3.0 * sigma, p.y - hs.y, p.y + hs.y);
  let st = (s1 - s0) * 0.25;
  var y = s0 + st * 0.5;
  var v = 0.0;
  for (var k = 0; k < 4; k++) {
    v += shadowX(p.x, p.y - y, sigma, r, hs) * exp(-(y * y) / (2.0 * sigma * sigma)) / (2.5066283 * sigma) * st;
    y += st;
  }
  return v;
}

@fragment fn fs_text(i: TextOut) -> @location(0) vec4<f32> {
  let fw = fwidth(i.local);
  let aa = max(length(fw) * 0.70710678, 0.0001);
  let cc = (i.clip.xy + i.clip.zw) * 0.5;
  let ch = (i.clip.zw - i.clip.xy) * 0.5;
  let clipA = clamp(0.5 - sdBox(i.canvas - cc, ch, min(f32(i.kind.y), min(ch.x, ch.y))), 0.0, 1.0);
  if (clipA <= 0.0) { discard; }
  if (i.kind.x == 1u) {
    let hs = i.hb.xy;
    let d = sdBox(i.local, hs, corner(i.local, i.radii, hs));
    var fill = i.color;
    if (i.kind.z != 0u) {
      let p0 = i.grad.xy;
      let p1 = i.grad.zw;
      let dir = p1 - p0;
      var t = length(i.local - p0) / max(length(dir), 0.0001);
      if (i.kind.z == 1u) { t = dot(i.local - p0, dir) / max(dot(dir, dir), 0.0001); }
      fill = mix(i.color, i.color1, clamp(t, 0.0, 1.0));
    }
    let outer = clamp(0.5 - d / aa, 0.0, 1.0);
    let inner = clamp(0.5 - (d + i.hb.z) / aa, 0.0, 1.0);
    let band = select(0.0, outer - inner, i.kind.z == 0u);
    let f = select(inner, outer, i.kind.z != 0u);
    let a = i.color1.a * band + fill.a * f;
    let rgb = (i.color1.rgb * i.color1.a * band + fill.rgb * fill.a * f) / max(a, 0.0001);
    return vec4<f32>(rgb, a * clipA);
  }
  if (i.kind.x == 3u) {
    let hs = i.hb.xy;
    let cov = select(clamp(0.5 - sdBox(i.local, hs, corner(i.local, i.radii, hs)) / aa, 0.0, 1.0), 1.0, (i.kind.w & 1u) != 0u);
    let t = textureSampleLevel(atlas, samp, i.uv, i.px);
    return vec4<f32>(toSrgb(t.rgb) * i.color.rgb, t.a * i.color.a * cov * clipA);
  }
  if (i.kind.x == 2u) {
    let sigma = max(i.hb.w, 0.5);
    let hs = max(i.hb.xy - 3.0 * i.hb.w, vec2<f32>(0.0));
    return vec4<f32>(i.color.rgb, i.color.a * shadow(i.local, hs, sigma, corner(i.local, i.radii, hs)) * clipA);
  }
  if (i.px <= -65536.0) {
    let e = textureSampleLevel(emojiPage, samp, i.uv, 0.0);
    return vec4<f32>(e.rgb, e.a * i.color.a * clipA);
  }
  var a = 1.0;
  if (i.px < 0.0) {
    a = clamp(-i.px * (textureSampleLevel(sdfPage, samp, i.uv, 0.0).r - 0.75) + 0.5, 0.0, 1.0);
  } else if (i.px > 0.0) {
    let m = textureSampleLevel(atlas, samp, i.uv, 0.0).rgb;
    let sd = max(min(m.r, m.g), min(max(m.r, m.g), m.b));
    a = clamp(i.px * (sd - 0.5) + 0.5, 0.0, 1.0);
  }
  return vec4<f32>(i.color.rgb, a * i.color.a * clipA);
}
`,ve=`#version 300 es
precision highp float;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(location = 0) in vec4 a_rect;
layout(location = 1) in vec4 a_uv;
layout(location = 2) in vec4 a_color;
layout(location = 3) in float a_px;
layout(location = 4) in vec4 a_color1;
layout(location = 5) in uvec4 a_radii;
layout(location = 6) in vec2 a_bb;
layout(location = 7) in uvec4 a_kind;
layout(location = 8) in ivec4 a_clip;
layout(location = 9) in vec4 a_xf;
uniform sampler2D t_atlas;
out vec2 v_uv;
out vec4 v_color;
flat out float v_px;
out vec2 v_local;
out vec2 v_canvas;
flat out vec4 v_color1;
flat out vec4 v_radii;
flat out vec4 v_hb;
flat out uvec4 v_kind;
flat out vec4 v_clip;
flat out vec4 v_grad;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 centre = (a_rect.xy + a_rect.zw) * 0.5, hs = (a_rect.zw - a_rect.xy) * 0.5;
  vec2 l = mix(a_rect.xy, a_rect.zw, c) - centre;
  vec4 m = a_xf * 8.0;
  vec2 p = centre + vec2(m.x * l.x + m.z * l.y, m.y * l.x + m.w * l.y);
  gl_Position = vec4(p.x / frame.viewport.x * 2.0 - 1.0, 1.0 - p.y / frame.viewport.y * 2.0, 0.0, 1.0);
  v_uv = mix(a_uv.xy, a_uv.zw, c);
  v_color = a_color;
  v_px = a_px;
  v_local = l;
  v_canvas = p;
  v_color1 = a_color1;
  v_radii = vec4(a_radii);
  v_hb = vec4(hs, a_bb * 4096.0);
  v_kind = a_kind;
  v_clip = vec4(a_clip);
  v_grad = vec4((a_uv.xy * 3.0 - 1.0) * hs * 2.0 - hs, (a_uv.zw * 3.0 - 1.0) * hs * 2.0 - hs);
  if (a_kind.x == 3u) {
    vec2 ts = vec2(textureSize(t_atlas, 0));
    vec2 sc = vec2(length(m.xy), length(m.zw));
    vec2 t = abs(a_uv.zw - a_uv.xy) * ts / max(hs * 2.0 * sc, vec2(0.0001));
    v_px = max(0.0, log2(max(max(t.x, t.y), 0.0001)));
  }
}
`,se=`#version 300 es
precision highp float;
uniform sampler2D t_atlas;
uniform sampler2D t_sdf;
uniform sampler2D t_emoji;
in vec2 v_uv;
in vec4 v_color;
flat in float v_px;
in vec2 v_local;
in vec2 v_canvas;
flat in vec4 v_color1;
flat in vec4 v_radii;
flat in vec4 v_hb;
flat in uvec4 v_kind;
flat in vec4 v_clip;
flat in vec4 v_grad;
out vec4 o_color;
float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return min(max(q.x, q.y), 0.0) + length(max(q, vec2(0.0))) - r;
}
float corner(vec2 p, vec4 r, vec2 b) {
  float k = p.y > 0.0 ? (p.x > 0.0 ? r.z : r.w) : (p.x > 0.0 ? r.y : r.x);
  return min(k, min(b.x, b.y));
}
vec2 erf2(vec2 x) {
  vec2 s = sign(x), a = abs(x);
  vec2 r = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
  r = r * r;
  return s - s / (r * r);
}
float shadowX(float x, float y, float sigma, float r, vec2 hs) {
  float delta = min(hs.y - r - abs(y), 0.0);
  float curved = hs.x - r + sqrt(max(0.0, r * r - delta * delta));
  vec2 i = 0.5 + 0.5 * erf2((x + vec2(-curved, curved)) * (0.70710678 / sigma));
  return i.y - i.x;
}
float shadow(vec2 p, vec2 hs, float sigma, float r) {
  float s0 = clamp(-3.0 * sigma, p.y - hs.y, p.y + hs.y);
  float s1 = clamp(3.0 * sigma, p.y - hs.y, p.y + hs.y);
  float st = (s1 - s0) * 0.25, y = s0 + st * 0.5, v = 0.0;
  for (int k = 0; k < 4; k++) {
    v += shadowX(p.x, p.y - y, sigma, r, hs) * exp(-(y * y) / (2.0 * sigma * sigma)) / (2.5066283 * sigma) * st;
    y += st;
  }
  return v;
}
void main() {
  vec2 fw = fwidth(v_local);
  float aa = max(length(fw) * 0.70710678, 0.0001);
  vec2 cc = (v_clip.xy + v_clip.zw) * 0.5, ch = (v_clip.zw - v_clip.xy) * 0.5;
  float clipA = clamp(0.5 - sdBox(v_canvas - cc, ch, min(float(v_kind.y), min(ch.x, ch.y))), 0.0, 1.0);
  if (clipA <= 0.0) discard;
  if (v_kind.x == 1u) {
    vec2 hs = v_hb.xy;
    float d = sdBox(v_local, hs, corner(v_local, v_radii, hs));
    vec4 fill = v_color;
    if (v_kind.z != 0u) {
      vec2 p0 = v_grad.xy, dir = v_grad.zw - p0;
      float t = v_kind.z == 1u ? dot(v_local - p0, dir) / max(dot(dir, dir), 0.0001) : length(v_local - p0) / max(length(dir), 0.0001);
      fill = mix(v_color, v_color1, clamp(t, 0.0, 1.0));
    }
    float outer = clamp(0.5 - d / aa, 0.0, 1.0), inner = clamp(0.5 - (d + v_hb.z) / aa, 0.0, 1.0);
    float band = v_kind.z == 0u ? outer - inner : 0.0;
    float f = v_kind.z != 0u ? outer : inner;
    float a = v_color1.a * band + fill.a * f;
    o_color = vec4((v_color1.rgb * v_color1.a * band + fill.rgb * fill.a * f) / max(a, 0.0001), a * clipA);
    return;
  }
  if (v_kind.x == 3u) {
    float cov = (v_kind.w & 1u) != 0u ? 1.0 : clamp(0.5 - sdBox(v_local, v_hb.xy, corner(v_local, v_radii, v_hb.xy)) / aa, 0.0, 1.0);
    vec4 t = textureLod(t_atlas, v_uv, v_px);
    vec3 e = mix(1.055 * pow(t.rgb, vec3(1.0 / 2.4)) - 0.055, t.rgb * 12.92, vec3(lessThanEqual(t.rgb, vec3(0.0031308))));
    o_color = vec4(e * v_color.rgb, t.a * v_color.a * cov * clipA);
    return;
  }
  if (v_kind.x == 2u) {
    float sigma = max(v_hb.w, 0.5);
    vec2 hs = max(v_hb.xy - 3.0 * v_hb.w, vec2(0.0));
    o_color = vec4(v_color.rgb, v_color.a * shadow(v_local, hs, sigma, corner(v_local, v_radii, hs)) * clipA);
    return;
  }
  if (v_px <= -65536.0) {
    vec4 e = textureLod(t_emoji, v_uv, 0.0);
    o_color = vec4(e.rgb, e.a * v_color.a * clipA);
    return;
  }
  float a = 1.0;
  if (v_px < 0.0) {
    a = clamp(-v_px * (textureLod(t_sdf, v_uv, 0.0).r - 0.75) + 0.5, 0.0, 1.0);
  } else if (v_px > 0.0) {
    vec3 m = textureLod(t_atlas, v_uv, 0.0).rgb;
    float sd = max(min(m.r, m.g), min(max(m.r, m.g), m.b));
    a = clamp(v_px * (sd - 0.5) + 0.5, 0.0, 1.0);
  }
  o_color = vec4(v_color.rgb, a * v_color.a * clipA);
}
`,ae=24,fe=40,$=15,J=16,Z=17;function ue(t){if(!t)return[0,0];let l=new DataView(t.buffer),d=l.getUint32(X.addr+16,!0);for(let e=0;e<d;e++){let r=X.addr+X.bytes+e*16;if(l.getUint32(r+0,!0)===fe)return[l.getUint32(r+4,!0),l.getUint32(r+8,!0)]}return[0,0]}function de(t,l,d){let e=!1;return{glyphBytes:t.glyphBytes,fontLive:t.fontLive,upload:t.upload,setFont:t.setFont,setPages:t.setPages,lost(){e=!0},resync(r){e&&(e=!1,t.upload(0,l,d,r))}}}var F=[[0,"float32x4",0,4,"FLOAT",!1,!1],[1,"unorm16x4",16,4,"UNSIGNED_SHORT",!0,!1],[2,"unorm8x4",24,4,"UNSIGNED_BYTE",!0,!1],[3,"float32",28,1,"FLOAT",!1,!1],[4,"unorm8x4",32,4,"UNSIGNED_BYTE",!0,!1],[5,"uint8x4",36,4,"UNSIGNED_BYTE",!1,!0],[6,"unorm16x2",40,2,"UNSIGNED_SHORT",!0,!1],[7,"uint8x4",44,4,"UNSIGNED_BYTE",!1,!0],[8,"sint16x4",48,4,"SHORT",!1,!0],[9,"snorm16x4",56,4,"SHORT",!0,!1]],pe=F.map(([t,l,d])=>({shaderLocation:t,format:l,offset:d}));function xe(t,l,d){let e=t.device,r=GPUShaderStage.VERTEX,c=GPUShaderStage.FRAGMENT,s=e.createBuffer({size:l,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,label:"text-glyphs"}),p=e.createBindGroupLayout({label:"text-frame",entries:[{binding:0,visibility:r,buffer:{type:"uniform",minBindingSize:256}}]}),m=e.createBindGroupLayout({label:"text-font",entries:[{binding:0,visibility:r|c,texture:{sampleType:"float"}},{binding:1,visibility:c,sampler:{type:"filtering"}},{binding:2,visibility:c,texture:{sampleType:"float"}},{binding:3,visibility:c,texture:{sampleType:"float"}}]}),g=i=>e.createTexture({size:[1,1],format:i,usage:GPUTextureUsage.TEXTURE_BINDING,label:"text-page-none"}).createView(),h=g("r8unorm"),_=g("rgba8unorm"),w=new Map,D=e.createBindGroup({layout:p,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}}]}),U=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),a=e.createShaderModule({code:t.structs+ne,label:"text"}),f={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}},u=e.createRenderPipeline({label:"text",layout:e.createPipelineLayout({bindGroupLayouts:[p,m]}),vertex:{module:a,entryPoint:"vs_text",buffers:[{arrayStride:z,stepMode:"instance",attributes:pe}]},fragment:{module:a,entryPoint:"fs_text",targets:[{format:t.format,blend:f}]},primitive:{topology:"triangle-strip"}});t.setPipeline(ae,u,D,0,!1,213329);let x=new Map,k=i=>e.createBindGroup({layout:m,entries:[{binding:0,resource:i},{binding:1,resource:U},{binding:2,resource:h},{binding:3,resource:_}]}),y=(i,n)=>{x.set(i,k(n))},T=new WeakMap,R=i=>{let n=d?.(i);if(n===void 0)return;let v=T.get(n);if(v===void 0){let o=t.texture(n);if(o===void 0)return;T.set(n,v=k(o.createView()))}return v},S={has(i){if(x.has(i))return!0;let n=d?.(i);return n!==void 0&&t.texture(n)!==void 0}},B=g("rgba8unorm");w.set(0,B),y(0,B);let L={view:void 0,loadOp:"load",storeOp:"store"},I={label:"text",colorAttachments:[L]};return t.graph.addPass({name:"text",reads:[],writes:[C],last:!0,encode(i,n){let v=t.frame,o=v.u32,A=v.base,P=o[b(v.desc,44)],G=A+o[b(v.desc,40)],N=A+o[b(v.desc,48)],re=A+o[b(v.desc,56)];for(let V=0;V<P;V++){let O=G+V*16>>>2;if(o[O]!==te)continue;L.view=n.view(C);let E=i.beginRenderPass(I);E.setPipeline(u),E.setBindGroup(0,D),E.setVertexBuffer(0,s);let H=o[O+1],ie=H+o[O+2];for(let M=H;M<ie;M++){let W=N+M*48>>>2,j=o[W],oe=j+o[W+1];for(let Y=j;Y<oe;Y++){let q=re+Y*32>>>2,K=o[q+1],Q=x.get(K)??R(K);Q!==void 0&&(E.setBindGroup(1,Q),E.draw(4,o[q+5],0,o[q+4]))}}E.end()}}}),{glyphBytes:l,fontLive:S,upload(i,n,v,o){e.queue.writeBuffer(s,i,o,n,v)},setFont(i,n){let v=t.texture(n);if(!v)throw new Error("[weft/text] the font atlas is not a texture of this backend");let o=v.createView();return w.set(i,o),y(i,o),()=>{x.delete(i),w.delete(i)}},setPages(i,n){h=i.createView(),_=n.createView();for(let[v,o]of w)y(v,o);T=new WeakMap}}}function me(t,l,d){let e=t.gl,r=t.st,c=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,c),e.bufferData(e.ARRAY_BUFFER,l,e.DYNAMIC_DRAW);let s=t.compile(ve.replace("GLSL_STRUCTS",t.structs),se);e.uniformBlockBinding(s,e.getUniformBlockIndex(s,"Frame"),0),e.useProgram(s),e.uniform1i(e.getUniformLocation(s,"t_atlas"),$),e.uniform1i(e.getUniformLocation(s,"t_sdf"),J),e.uniform1i(e.getUniformLocation(s,"t_emoji"),Z),t.setPipeline(ae,s,{cull:!1,blend:!0,depthWrite:!1},213329),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);let p=e.createVertexArray();r.bindVertexArray(p),e.bindBuffer(e.ARRAY_BUFFER,c);for(let[a]of F)e.enableVertexAttribArray(a),e.vertexAttribDivisor(a,1);let m=F.map(a=>e[a[4]]),g=a=>{let f=a*z;for(let u=0;u<F.length;u++){let[x,,k,y,,T,R]=F[u];R?e.vertexAttribIPointer(x,y,m[u],z,f+k):e.vertexAttribPointer(x,y,m[u],T,z,f+k)}};g(0);let h=e.createTexture();r.bindTexture0(h),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,1,1),r.bindVertexArray(t.emptyVao),r.invalidate();let _=new Map([[0,h]]),w=a=>{let f=d?.(a);return f===void 0?void 0:t.texture(f)},D={glyphBytes:l,fontLive:{has:a=>_.has(a)||w(a)!==void 0},upload(a,f,u,x){e.bindBuffer(e.ARRAY_BUFFER,c),e.bufferSubData(e.ARRAY_BUFFER,a,x,f,u)},setFont(a,f){let u=t.texture(f);if(!u)throw new Error("[weft/text] the font atlas is not a texture of this backend");return _.set(a,u),()=>{_.delete(a)}},setPages(a,f){e.activeTexture(e.TEXTURE0+J),e.bindTexture(e.TEXTURE_2D,a),e.activeTexture(e.TEXTURE0+Z),e.bindTexture(e.TEXTURE_2D,f),e.activeTexture(e.TEXTURE0)}},U=t.frame;return t.graph.addPass({name:"text",writes:[C],reads:[],last:!0,run(){let a=U.u32,f=U.desc,u=U.base,x=U.ring,k=a[b(f,44)],y=u+a[b(f,40)],T=u+a[b(f,48)],R=u+a[b(f,56)];for(let S=0;S<k;S++){let B=y+S*16>>>2;if(a[B]!==te)continue;r.depth(!1),r.depthMask(!1),r.cull(!1),r.blend(!0),r.useProgram(s),r.bindRange(0,x,0,256),r.bindVertexArray(p),e.bindBuffer(e.ARRAY_BUFFER,c);let L=a[B+1],I=L+a[B+2];for(let i=L;i<I;i++){let n=T+i*48>>>2,v=a[n],o=v+a[n+1];for(let A=v;A<o;A++){let P=R+A*32>>>2,G=a[P+1],N=_.get(G)??w(G);N!==void 0&&(r.bindTextureUnit($,N),g(a[P+4]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,a[P+5]))}}r.depth(!0)}}}),D}function ge(t,l,d){let e=t.seam,[r,c]=ue(l);if(!e||!t.ext||t.ext.text||c===0)return;let s=t.ext.text=de(e.kind==="webgpu"?xe(e,c,d):me(e,c,d),r,c);(t.ext.targets??=[])[8]={cap:s.glyphBytes,unit:z,dstUnit:z,block:1,upload:(p,m,g,h,_)=>s.upload(m,g,h,_.u8)}}var _e=19799,ye=56,be=64*1024;function Ae(t){ge(t.render,t.core,t.resource);let l=t.render.ext?.text;l&&t.report?.("render-text.glyphs",{bytes:l.glyphBytes}),t.addLoader({kind:11,async load(d,e,r){let c=new Uint8Array(await(await t.fetchBytes(d,e)).arrayBuffer()),s=new DataView(c.buffer,c.byteOffset,c.byteLength);if(c.byteLength<ye||c.byteLength>be||s.getUint16(0,!0)!==_e||s.getUint32(4,!0)!==c.byteLength)throw{assetError:4};let p=await t.loadDep(s.getBigUint64(8,!0),e,{kind:2});if(!p)throw{assetError:2};let m=()=>{};try{if(e.aborted)throw e.reason??new Error("aborted");l&&(m=l.setFont(r,p.inner??p.resource))}catch(g){throw p.resource.destroy(),g}return{resource:{destroy:()=>{m(),p.resource.destroy()}},residentKib:p.residentKib+Math.ceil(c.byteLength/1024),meta:c}}})}export{Ae as installWorker};
