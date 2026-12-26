var P=`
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

`,X=[[1,0,0,0,0,-1,0,-1,0],[-1,0,0,0,0,1,0,-1,0],[0,1,0,1,0,0,0,0,1],[0,-1,0,1,0,0,0,0,-1],[0,0,1,1,0,0,0,-1,0],[0,0,-1,-1,0,0,0,-1,0]],D=(r,a)=>{let e=X[a],t=r/5;return[e[0],e[1],e[2],(1<<r)/64,e[3],e[4],e[5],t*t,e[6],e[7],e[8],0]},M=`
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
`,B=`
vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }
`,A=64,L=`uniform vec4 sk[4]; // sun, disc, map, night
uniform sampler2D t_sky;
vec3 sky(vec3 d, float dip, float low) {
  float el = asin(clamp(d.y, -1.0, 1.0)) + dip;
  float round_ = acos(clamp(dot(d.xz, sk[2].xy) / max(length(d.xz), 1e-5), -1.0, 1.0)) * 0.318309886;
  float v = sqrt(abs(el) / (1.570796327 + sign(el) * dip)) * sign(el) * 0.5 + 0.5;
  vec2 at = vec2(clamp(round_ * 32.0, 0.5, 31.5) * 0.015625, mix(clamp(v, 0.015625, 0.484375), clamp(v, 0.515625, 0.984375), step(-0.003, el)) * 0.5 + low);
  float q = 1.64 - 1.6 * dot(d, sk[0].xyz);
  vec3 haze = textureLod(t_sky, at + vec2(0.5, 0.0), 0.0).rgb * (0.028647890 / (q * sqrt(q)));
  return textureLod(t_sky, at, 0.0).rgb + haze + sk[3].rgb;
}
`,G=(r,a="0.0")=>`#version 300 es
${r}
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 ray;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  mat4 m = transpose(frame.view_proj);
  float turn = dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0 ? 1.0 : -1.0;
  ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  gl_Position = vec4(p, WEFT_CLIP_Z(${a}, 1.0), 1.0);
}
`,N=(r,a)=>`#version 300 es
precision highp float;
${r}
layout(std140) uniform Lighting { LightingBlock lighting; };
${L}${a?"":M+B}
in vec3 ray;
out vec4 frag;
void main() {
  vec3 d = normalize(ray);
  float disc = (1.0 - smoothstep(0.0042075, 0.0051425, length(d - sk[0].xyz))) * smoothstep(-0.001, 0.001, d.y + sk[0].w);
  vec3 c = (sky(d, sk[0].w, sk[1].w * 0.5 - 0.5) + sk[1].rgb * disc) * lighting.exposure_flags.x;
  frag = vec4(${a?"min(c, vec3(65000.0))":"srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)))"}, 1.0);
}
`,C=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }
`,S=()=>`#version 300 es
precision highp float;
precision highp int;
${L}uniform vec4 face[3];
out vec4 frag;
uint turned(uint v) {
  v = ((v >> 1) & 0x55555555u) | ((v & 0x55555555u) << 1);
  v = ((v >> 2) & 0x33333333u) | ((v & 0x33333333u) << 2);
  v = ((v >> 4) & 0x0F0F0F0Fu) | ((v & 0x0F0F0F0Fu) << 4);
  v = ((v >> 8) & 0x00FF00FFu) | ((v & 0x00FF00FFu) << 8);
  return (v >> 16) | (v << 16);
}
void main() {
  vec2 p = gl_FragCoord.xy * face[0].w * 2.0 - 1.0;
  vec3 n = normalize(face[0].xyz + face[1].xyz * p.x + face[2].xyz * p.y);
  vec3 t = normalize(cross(n, n.yzx + vec3(0.31, 0.17, 0.0)));
  vec3 b = cross(n, t);
  float a2 = face[1].w * face[1].w;
  vec4 sum = vec4(0.0);
  for (uint i = 0u; i < ${A}u; i++) {
    float u = (float(i) + 0.5) / ${A}.0;
    float phi = 6.283185307 * float(turned(i) >> 1) / 2147483648.0;
    float c2 = (1.0 - u) / (1.0 + (a2 - 1.0) * u);
    float c = sqrt(c2);
    vec3 h = (t * cos(phi) + b * sin(phi)) * sqrt(max(1.0 - c2, 0.0)) + n * c;
    vec3 l = 2.0 * c * h - n;
    float w = max(dot(n, l), 0.0);
    sum += vec4(sky(normalize(l), 0.0, 0.0) * w, w);
  }
  frag = vec4(sum.rgb / sum.w, 1.0);
}
`,d=64,_=32,T=2,$=d*4,q=16/4+3,p=32/4,U=48/4+3,V=class{constructor(r){this.turned=r}head=new Float32Array(64/4);version=0;mip=6;pictures=0;fresh=[0,0];serial=0;newer=!1;all=!1;full=!1;came=!1;on(){return this.head[q]!==0}redraw(){return this.came||(this.full=!1),this.came=!1,this.newer&&(this.all||this.mip===6)&&(this.mip=0,this.newer=!1),this.mip<6&&this.on()}until(){return this.all?6:this.mip+1}done(r){this.mip===0&&this.pictures++,this.fresh[0]=this.mip,this.fresh[1]=r,this.mip=r,this.all=!1}again(){this.newer=!0}read(r,a){let e=this.on(),t=this.head;for(let o=0,l=a>>>2;o<t.length;o++)t[o]=r[l+o];this.version++,this.on()&&t[U]!==this.serial&&(this.serial=t[U],this.newer=!0);let f=t[p+2]===0&&t[p+3]>=_;f&&!this.full&&(this.all=!0),this.full=f,this.came=!0,this.on()!==e&&this.turned(!e)}},h=28;function O(r,a){let e=r.gl,t=r.st,f=r.graph,o=e.TEXTURE_2D,l=e.TEXTURE_CUBE_MAP,b=e.getExtension("EXT_color_buffer_float")!==null||e.getExtension("EXT_color_buffer_half_float")!==null,x=e.createTexture(),g=e.createTexture(),y=new Uint32Array(d*_*T);e.activeTexture(e.TEXTURE0+h),e.bindTexture(o,x),e.texStorage2D(o,1,e.RGB9_E5,d,_*T);for(let[n,c]of[[e.TEXTURE_MIN_FILTER,e.LINEAR],[e.TEXTURE_MAG_FILTER,e.LINEAR],[e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE],[e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE]])e.texParameteri(o,n,c);e.bindTexture(l,g),e.texStorage2D(l,6,e.RGBA16F,64,64),e.texParameteri(l,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(l,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(l,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(l,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindTexture(l,null),e.activeTexture(e.TEXTURE0);let R=(n,c,m=!1)=>{let s={p:null,sk:null,face:null,sent:-1};return s.p=r.compile(n,c,i=>{t.useProgram(i),e.uniform1i(e.getUniformLocation(i,"t_sky"),h),s.sk=e.getUniformLocation(i,"sk"),s.face=e.getUniformLocation(i,"face"),m&&(e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Frame"),0),e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Lighting"),2))}),s},k=n=>{t.useProgram(n.p),n.sent!==a.version&&(n.sent=a.version,e.uniform4fv(n.sk,a.head)),t.bindVertexArray(r.emptyVao),t.cull(!1),t.blend(!1),e.activeTexture(e.TEXTURE0+h),e.bindTexture(o,x),e.activeTexture(e.TEXTURE0)};if(b){let n=R(C,S()),c=[],m=[];for(let s=0;s<6;s++)for(let i=0;i<6;i++){let u=e.createFramebuffer();t.bindFramebuffer(u),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+i,g,s),c.push(u),m.push(new Float32Array(D(s,i)))}t.bindFramebuffer(null),f.addPass({name:"sky-cube",reads:[],writes:[],run(){if(!a.redraw())return;k(n),t.depth(!1);let s=a.until();for(let i=a.mip*6;i<s*6;i++){let u=64>>Math.floor(i/6);t.bindFramebuffer(c[i]),t.viewport(0,0,u,u),e.uniform4fv(n.face,m[i]),e.drawArrays(e.TRIANGLES,0,3)}t.bindFramebuffer(null),a.done(s)}},"main")}let E=[null,null],F=[!1,!1],w=()=>{let n=r.mode,c=r.main.hdr;return E[n]!==null&&F[n]===c?E[n]:(F[n]=c,E[n]=R(G(r.structs),N(P,c),!0))};return r.later(w),{cube:b?g:null,draw:()=>{if(!a.on())return;let n=r.frame.ring;k(w()),t.bindRange(0,n,0,256),t.bindRange(2,n,256,2*256),t.depth(!0),t.depthMask(!1),t.depthFunc(e.GEQUAL),e.drawArrays(e.TRIANGLES,0,3),t.depthFunc(e.GREATER)},upload(n,c,m,s,i){a.read(i.f32,m);let u=a.head[p+3];if(u===0)return;let I=m+64>>>2,z=u*d;for(let v=0;v<z;v++)y[v]=i.u32[I+v];e.activeTexture(e.TEXTURE0+h),e.bindTexture(o,x),e.texSubImage2D(o,0,0,a.head[p+2],d,u,e.RGB,e.UNSIGNED_INT_5_9_9_9_REV,y),e.activeTexture(e.TEXTURE0)}}}var W=17;function j(r){let a=r.render.seam,e=r.render.ext;if(!a||!e||e.sky)return;let t=new V(l=>{o.on=l&&f.cube!==null,o.changed?.()}),f=a.kind==="webgpu"?null(a,t):O(a,t),o=e.sky={on:!1,cube:f.cube,get pictures(){return t.pictures},changed:null,draw:f.draw,fresh:t.fresh,again:()=>t.again(),shown:()=>t.on()};(e.targets??=[])[W]={cap:64+T*_*$,unit:16,dstUnit:16,block:1,upload:f.upload}}var H=735015191;export{H as abi,j as installWorker};
