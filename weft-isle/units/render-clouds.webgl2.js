var q=`
struct FrameUniforms {
  mat4 view_proj; // offset 0
  vec3 camera_pos; // offset 64
  float time; // offset 76
  vec2 viewport; // offset 80
  uint frame_index; // offset 88
  uint flags; // offset 92
  vec4 fog_color; // offset 96
  vec4 fog_params; // offset 112
  vec4 exposure; // offset 128
  vec4 exposure_speed; // offset 144
  vec4 outline_color; // offset 160
  vec4 outline_params; // offset 176
  vec4 taa; // offset 192
  vec4 prev_x; // offset 208
  vec4 prev_y; // offset 224
  vec4 prev_w; // offset 240
}; // size 256

`,C=`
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

`,D=`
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
`,O=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,X=[[1,0,0,0,0,-1,0,-1,0],[-1,0,0,0,0,1,0,-1,0],[0,1,0,1,0,0,0,0,1],[0,-1,0,1,0,0,0,0,-1],[0,0,1,1,0,0,0,-1,0],[0,0,-1,-1,0,0,0,-1,0]],G=(a,t)=>{let r=X[t],e=a/5;return[r[0],r[1],r[2],(1<<a)/64,r[3],r[4],r[5],e*e,r[6],r[7],r[8],0]},j=(a,t="0.0")=>`#version 300 es
${a}
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 ray;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  mat4 m = transpose(frame.view_proj);
  float turn = dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0 ? 1.0 : -1.0;
  ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  gl_Position = vec4(p, WEFT_CLIP_Z(${t}, 1.0), 1.0);
}
`,k=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }
`,V="ray.y * 1.0e-9",H=`
u1 hash(u1 x) {
  u1 a = x * 747796405u + 2891336453u;
  u1 b = ((a >> ((a >> 28u) + 4u)) ^ a) * 277803737u;
  return (b >> 22u) ^ b;
}
f2 spot(f2 c, f1 n, u1 s) {
  f2 w = c - floor((c + 0.5) / n) * n;
  u1 h = hash(u1(w.x) + u1(w.y) * 512u + s * 262144u);
  return vec2(f1(h & 65535u), f1(h >> 16u)) / 65535.0;
}
f1 waves(f2 uv, f1 n, u1 s) {
  f2 q = uv * n;
  f2 c = floor(q);
  f2 f = q - c;
  f2 e = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  f1 a = dot(spot(c, n, s) * 2.0 - 1.0, f);
  f1 b = dot(spot(c + vec2(1.0, 0.0), n, s) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  f1 d = dot(spot(c + vec2(0.0, 1.0), n, s) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  f1 g = dot(spot(c + 1.0, n, s) * 2.0 - 1.0, f - 1.0);
  return mix(mix(a, b, e.x), mix(d, g, e.x), e.y);
}
f1 cells(f2 uv, f1 n, u1 s) {
  f2 q = uv * n;
  f2 c = floor(q);
  f1 m = 1.0;
  for (i1 y = -1; y < 2; y++) {
    for (i1 x = -1; x < 2; x++) {
      f2 o = c + vec2(f1(x), f1(y));
      f2 v = o + spot(o, n, s) - q;
      m = min(m, dot(v, v));
    }
  }
  return 1.0 - sqrt(m);
}
f4 noise(f2 at) {
  f2 uv = at + vec2(waves(at, 4.0, 14u) + waves(at, 9.0, 16u) * 0.4, waves(at, 4.0, 15u) + waves(at, 9.0, 17u) * 0.4) * 0.09;
  f1 a = waves(uv, 7.0, 1u) + waves(uv, 14.0, 2u) * 0.5 + waves(uv, 28.0, 3u) * 0.25 + waves(uv, 56.0, 4u) * 0.125 + waves(uv, 112.0, 5u) * 0.0625;
  f1 b = cells(uv, 12.0, 6u) * 0.6 + cells(uv, 24.0, 7u) * 0.28 + cells(uv, 48.0, 8u) * 0.12;
  f1 c = cells(uv, 16.0, 9u) * 0.5 + cells(uv, 32.0, 10u) * 0.3 + cells(uv, 64.0, 11u) * 0.2;
  f1 d = waves(uv, 3.0, 12u) + waves(uv, 6.0, 13u) * 0.4;
  return vec4(smoothstep(0.08, 0.96, a + b * 0.9), smoothstep(0.3, 0.82, c), clamp(d * 1.1 + 0.5, 0.0, 1.0), 1.0);
}
`,R=`
f1 region(f2 uv, f1 lod) {
  return tx(vec2(uv.x * 0.16 - uv.y * 0.12, uv.x * 0.12 + uv.y * 0.16) + vec2(0.37, 0.11), max(lod - 2.25, 0.0)).z * 0.44 - 0.11 - ck.shape.x;
}
f1 field(f2 uv, f1 lod, f1 more) {
  return (tx(uv, lod).x * 0.78 + more) * ck.shape.y;
}
f2 hit(f1 y, f1 h) {
  f1 e = y * 6360000.0;
  f1 k = (12720000.0 + h) * h;
  f1 q = sqrt(e * e + k);
  return vec2(k / (q + e), q / 6360000.0);
}
f1 lobe(f1 g, f1 c) {
  f1 q = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (q * sqrt(q));
}
`,W=`
f1 cloud_shade(f3 p) {
  f1 v = max((tx(ck.ground.xy + p.xz * ck.at.z - p.y * ck.ground.zw, 1.5).x * 0.78 + ck.shade.x) * ck.shape.y, 0.0);
  return 0.1 + 0.9 * exp(-0.5 * ck.shape.z * v * v / (0.8 + v));
}
f1 cloud_sun() { return ck.shade.y; }
`,Q=(a,t,r,e)=>({decl:a.decl+t,fn:`${a.fn.replace(/\bshadow_factor\(/g,"shadow_map(")}${r}${e}`,sun:" * cloud_sun()"}),z=`f1 c = dot(d, ck.sun.xyz);
  f1 near = min(lobe(0.76, c), 9.0) * 0.32 + lobe(-0.25, c) * 0.3;`,Y=[`${R}
f4 clouds(f3 d, f1 px, f1 jit) {
  f2 far = hit(max(d.y, 0.0), ck.at.w);
  f2 uv = ck.at.xy + d.xz * (far.x * ck.at.z);
  f1 lod = clamp(log2(512.0 * ck.at.z * far.x * px) - 0.5 * log2(far.y), 0.0, 9.0);
  f1 more = region(uv, lod);
  f1 v = field(uv, lod, more);
  f1 puff = tx(vec2(uv.x * 4.0 + uv.y * 3.0, uv.y * 4.0 - uv.x * 3.0), min(lod + 2.32, 9.0)).y;
  f1 full = max(v + (puff - 0.55) * 0.26 * ck.shape.y, 0.0);
  f1 over = max(field(uv + ck.sun.xz * ck.sun.w, lod + 1.0, more), 0.0);
  f1 deep = full * full / (0.8 + full) * 0.5 * ck.shape.z;
  f1 s = deep * 0.3 + over * over / (0.8 + over) * 0.3 * ck.shape.z;
  ${z}
  f1 lit = near * exp(-s) + 0.62 * exp(-s * 0.22);
  f3 col = ck.light.rgb * (lit * 0.3183) + ck.sky.rgb * (0.6 + 0.4 / (1.0 + full));
  f3 clear = exp(-ck.air.rgb * far.x);
  f1 alpha = (1.0 - exp(-deep)) * (smoothstep(0.0, 0.01, d.y) * ck.air.w);
  return vec4(col * clear, clear.g) * alpha;
}
`,`${R}
f4 clouds(f3 d, f1 px, f1 jit) {
  f2 a = hit(max(d.y, 0.0), ck.at.w);
  f2 b = hit(max(d.y, 0.0), ck.at.w + ck.shape.w);
  f1 step1 = 1.0 / STEPS.0;
  f1 way1 = min(b.x - a.x, 5.0 * ck.shape.w);
  f1 thick = min(ck.shape.z * step1 * way1 / ck.shape.w, 1.4);
  f1 lod = clamp(log2(512.0 * ck.at.z * max(a.x * px / sqrt(a.y), way1 * step1 * 0.3)), 0.0, 9.0);
  ${z}
  f1 more = region(ck.at.xy + d.xz * ((a.x + way1 * 0.3) * ck.at.z), lod);
  f3 sum = vec3(0.0);
  f1 left = 1.0;
  f1 way = 0.0;
  for (i1 i = 0; i < STEPS; i++) {
    f1 h = (f1(i) + jit) * step1;
    f1 t = a.x + way1 * h;
    f2 uv = ck.at.xy + d.xz * (t * ck.at.z);
    f1 k = h * 6.0;
    f2 fine = vec2(uv.x * 4.0 + uv.y * 3.0, uv.y * 4.0 - uv.x * 3.0) + floor(k) * vec2(0.37, 0.61);
    f1 puff = mix(tx(fine, min(lod + 2.32, 9.0)).y, tx(fine + vec2(0.37, 0.61), min(lod + 2.32, 9.0)).y, smoothstep(0.0, 1.0, fract(k)));
    f1 v = field(uv, max(lod, 3.5), more);
    f1 full = clamp((v - h * h * 1.1 - (1.0 - puff) * (0.6 + 0.6 * h)) * 1.5, 0.0, 1.0) * smoothstep(0.0, 0.12, h);
    f1 w = field(uv + ck.sun.xz * (ck.sun.w * (1.1 - h)), lod + 1.0, more);
    f1 s = (clamp(sqrt(max(w, 0.0)) - h, 0.0, 1.0) * 0.5 + full * 0.1) * ck.shape.z;
    f1 keep = exp(-full * thick);
    f3 col = ck.light.rgb * ((near * exp(-s) + 0.62 * exp(-s * 0.22)) * 0.3183) + ck.sky.rgb * (0.5 + 0.45 * h);
    f1 part = left * (1.0 - keep);
    sum = sum + col * part;
    way = way + t * part;
    left = left * keep;
  }
  f1 alpha = 1.0 - left;
  f3 clear = exp(-ck.air.rgb * (way / max(alpha, 0.0001)));
  return vec4(sum * clear, alpha * clear.g) * (smoothstep(0.0, 0.01, d.y) * ck.air.w);
}
`.replaceAll("STEPS","10")],Z={f1:"float",f2:"vec2",f3:"vec3",f4:"vec4",u1:"uint",u3:"uvec3",i1:"int"},J=a=>a.replace(/\b[fui]\d\b/g,t=>Z[t]),U=256,A=48/4+3,I=64/4+3,K=class{constructor(a){this.sky=a,this.head[112/4+1]=1}head=new Float32Array(128/4);version=0;serial=0;mode(){return this.sky.shown()?Math.min(this.head[A],2):0}wanted(){return this.sky.shown()&&this.head[A]===3}read(a,t){let r=this.head;for(let e=0,f=t>>>2;e<r.length;e++)r[e]=a[f+e];this.version++,r[I]!==this.serial&&(this.serial=r[I],this.sky.again())}},ee=["at","shape","sun","light","sky","air","ground","shade"],w=a=>J(a).replace(/\bck\.(\w+)/g,(t,r)=>`ck[${ee.indexOf(r)}]`),b=`#version 300 es
precision highp float;
precision highp int;
out vec4 frag;
`,ae=`${b}${w(H)}void main() { frag = noise(gl_FragCoord.xy / 512.0); }
`,M=a=>`uniform vec4 ck[8];
uniform sampler2D t_noise;
vec4 tx(vec2 uv, float lod) { return textureLod(t_noise, uv, lod); }
${w(Y[a])}`,re=(a,t)=>`${b}${q}${C}
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${M(a)}${t?"":D+O}
in vec3 ray;
void main() {
  vec3 d = normalize(ray);
  float taa = float((frame.flags >> 3) & 1u);
  float jit = mix(0.5, fract(52.9829189 * fract(dot(gl_FragCoord.xy + float(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715)))), taa);
  vec4 c = clouds(d, length(fwidth(d)) * 0.7, jit);
  frag = ${t?"vec4(min(c.rgb * lighting.exposure_flags.x, vec3(65000.0)), c.a)":"vec4(srgb_oetf(clamp(pbr_neutral(c.rgb / max(c.a, 0.0001) * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))) * c.a, c.a)"};
}
`,L=()=>`${b}${M(0)}uniform vec4 face[3];
void main() {
  vec2 p = gl_FragCoord.xy * face[0].w * 2.0 - 1.0;
  frag = clouds(normalize(face[0].xyz + face[1].xyz * p.x + face[2].xyz * p.y), 2.0 * face[0].w + face[1].w * 1.5, 0.5);
}
`,fe=a=>Q(a,`layout(std140) uniform Clouds { vec4 ck[8]; };
uniform sampler2D t_clouds;
`,w(W).replace("tx(","textureLod(t_clouds, "),`float shadow_factor(vec3 world, vec3 n) { return shadow_map(world, n) * cloud_shade(world); }
`),B=28,P=24,$=15;function te(a,t,r){let e=a.gl,f=a.st,d=e.TEXTURE_2D,n=e.createTexture(),m=e.createFramebuffer(),i=()=>{e.activeTexture(e.TEXTURE0+B),e.bindTexture(d,n)},x=()=>{f.bindVertexArray(a.emptyVao),f.cull(!1)};i(),e.texStorage2D(d,10,e.RGBA8,512,512),e.texParameteri(d,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.activeTexture(e.TEXTURE0),a.compile(k,ae,o=>{i(),f.bindFramebuffer(m),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,d,n,0),f.viewport(0,0,512,512),f.useProgram(o),x(),f.blend(!1),f.depth(!1),e.drawArrays(e.TRIANGLES,0,3),f.bindFramebuffer(null),e.generateMipmap(d),e.activeTexture(e.TEXTURE0),e.deleteFramebuffer(m)});let p=(o,s,u=!1)=>{let c={p:null,ck:null,face:null,sent:-1};return c.p=a.compile(o,s,l=>{f.useProgram(l),e.uniform1i(e.getUniformLocation(l,"t_noise"),B),c.ck=e.getUniformLocation(l,"ck"),c.face=e.getUniformLocation(l,"face"),u&&(e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Frame"),0),e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Lighting"),2))}),c},h=o=>{f.useProgram(o.p),o.sent!==r.version&&(o.sent=r.version,e.uniform4fv(o.ck,r.head)),x(),f.blend(!0),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),i(),e.activeTexture(e.TEXTURE0)},g=()=>{e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),f.blend(!1)};if(t.cube){let o=[],s=[],u=null;a.later(()=>{u=p(k,L())});for(let c=0;c<6;c++)for(let l=0;l<6;l++){let v=e.createFramebuffer();f.bindFramebuffer(v),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+l,t.cube,c),o.push(v),s.push(new Float32Array(G(c,l)))}f.bindFramebuffer(null),a.graph.addPass({name:"clouds-cube",reads:[],writes:[],run(){let c=t.fresh[0]*6,l=t.fresh[1]*6;if(c!==l&&(t.fresh[0]=t.fresh[1],r.mode()!==0)){h(u??=p(k,L())),f.depth(!1);for(let v=c;v<l;v++){let F=64>>Math.floor(v/6);f.bindFramebuffer(o[v]),f.viewport(0,0,F,F),e.uniform4fv(u.face,s[v]),e.drawArrays(e.TRIANGLES,0,3)}f.bindFramebuffer(null),g()}}},"main")}let _=[],E=[!1,!1],T=o=>{let s=a.mode,u=a.main.hdr,c=s*2+o-1;return E[s]!==u&&(E[s]=u,_[s*2]=_[s*2+1]=void 0),_[c]??=p(j(a.structs,V),re(o-1,u),!0)};a.later(()=>{T(1)});let S=()=>{let o=r.mode();o!==0&&(h(T(o)),f.bindRange(0,a.frame.ring,0,256),f.bindRange(2,a.frame.ring,U,2*U),f.depth(!0),f.depthMask(!1),f.depthFunc(e.GEQUAL),e.drawArrays(e.TRIANGLES,0,3),f.depthFunc(e.GREATER),g())},y=null;return{noise:n,draw:S,onGround:o=>{let s=o,u=o.glProgram;y=e.createBuffer(),e.bindBufferBase(e.UNIFORM_BUFFER,$,y),e.bufferData(e.UNIFORM_BUFFER,r.head,e.DYNAMIC_DRAW),s.glsl=fe(o.glsl),s.glProgram=c=>{u.call(o,c),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Clouds"),$),e.uniform1i(e.getUniformLocation(c,"t_clouds"),P)},a.graph.addPass({name:"clouds-lit",reads:[],writes:[],run(){e.activeTexture(e.TEXTURE0+P),e.bindTexture(d,n),e.activeTexture(e.TEXTURE0)}},"main")},upload(o,s,u,c,l){r.read(l.f32,u),y&&(e.bindBuffer(e.UNIFORM_BUFFER,y),e.bufferSubData(e.UNIFORM_BUFFER,0,r.head))}}}var N=23;function oe(a){let t=a.render.seam,r=a.render.ext,e=r?.sky;if(!t||!r||!e||r.targets[N])return;let f=new K(e),d=e.draw,n=t.kind==="webgpu"?null(t,e,f):te(t,e,f);a.options?.clouds==="shadows"&&r.shadow&&n.onGround(r.shadow);let m=r.clouds={noise:n.noise,head:f.head,wanted:()=>f.wanted(),volume:null};e.draw=i=>{d(i),m.volume?.draw(i)||n.draw(i)},r.targets[N]={cap:128,unit:16,dstUnit:16,block:1,upload(i,x,p,h,g){n.upload(i,x,p,h,g),m.volume?.block()}}}export{oe as installWorker};
