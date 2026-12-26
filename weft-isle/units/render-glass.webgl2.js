var oe=256,te=1024;var ne=48,ce=256,Re=1<<20,Y=(e,a)=>e+a>>>2,Fe=te*32,Ae=te*4,Ue=ce*ne,he=`
struct GlassBlock {
  vec4 params; // offset 0
  vec4 pieces[640]; // offset 16
}; // size 10256

`,G=e=>e===2||e===4,k=e=>e>2,D=5,F=6,re=()=>`${he}
layout(std140) uniform Glass { GlassBlock gs; };
`,me=e=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
${re()}uniform int u_row;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 1) in vec4 a_nt;
out vec3 v_world;
out vec3 v_n;
flat out int v_r;
vec3 turn(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
void main() {
  v_r = (u_row + gl_InstanceID) * 5;
  vec4 at = gs.pieces[v_r], q = gs.pieces[v_r + 1];
  int m = int(gs.pieces[v_r + 4].x);
  ivec2 c = ivec2(m % ${e} * 2, m / ${e});
  v_world = turn(q, (texelFetch(u_meshes, c + ivec2(1, 0), 0).xyz + a_pos.xyz * texelFetch(u_meshes, c, 0).xyz) * at.w) + at.xyz;
  vec3 n = vec3(a_nt.xy, 1.0 - abs(a_nt.x) - abs(a_nt.y));
  vec2 folded = (1.0 - abs(n.yx)) * (vec2(greaterThanEqual(n.xy, vec2(0.0))) * 2.0 - 1.0);
  n.xy = mix(folded, n.xy, step(0.0, n.z));
  v_n = turn(q, n);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,ue=()=>`${re()}uniform vec4 u_rect;
uniform highp sampler2D t_gscene;
uniform highp sampler2D t_glevels;
in vec3 v_world;
in vec3 v_n;
flat in int v_r;
`,de=(e,a)=>`${e===0?"":`
struct GsRay { vec3 way; float len; vec3 end; };
GsRay gs_ray(vec3 p, vec3 d, vec3 n, float ior, float thick, float bend) {
  vec3 t = refract(d, n, 1.0 / ior);
  float c = max(-dot(t, n), 0.05), len = thick * mix(1.0 / c, c, bend);
  return GsRay(normalize(mix(d, 2.0 * dot(d, t) * t - d, bend)), len, p + t * len);
}
float gs_w(vec3 p, float one) {
  mat4 vp = frame.view_proj;
  return dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(p, one));
}
vec2 gs_pixel(vec2 p) { return clamp((p * 0.5 + 0.5) * u_rect.xy, vec2(0.5), u_rect.xy - 0.5); }
vec3 gs_under(vec2 q, vec4 base, float w0) {
  vec2 f = q - 0.5;
  ivec2 c = ivec2(f);
  vec2 t = f - vec2(c);
  vec3 sum = base.rgb * 1e-4;
  float k = 1e-4;
  for (int j = 0; j < 4; j++) {
    ivec2 a = ivec2(j & 1, j >> 1);
    vec4 s = texelFetch(t_gscene, min(c + a, ivec2(u_rect.xy) - 1), 0);
    vec2 g = mix(1.0 - t, t, vec2(a));
    float g1 = g.x * g.y * step(w0, s.a);
    sum += s.rgb * g1;
    k += g1;
  }
  return sum / k;
}
${k(e)?`vec3 gs_soft(vec2 q, float lod) {
  float m = clamp(lod - 1.0, 0.0, ${F-1}.0), h = exp2(m);
  vec2 e = vec2(exp2(ceil(m))), hi = max(u_rect.xy - e, e), a = clamp(q - h, e, hi) * u_rect.zw, b = clamp(q + h, e, hi) * u_rect.zw;
  return 0.25 * (textureLod(t_glevels, a, m).rgb + textureLod(t_glevels, b, m).rgb + textureLod(t_glevels, vec2(a.x, b.y), m).rgb + textureLod(t_glevels, vec2(b.x, a.y), m).rgb);
}
`:""}`}void main() {${a>0?`
  o_vel = vec4(0.0);`:""}
  vec4 k2 = gs.pieces[v_r + 2], k3 = gs.pieces[v_r + 3];
  vec3 N = normalize(v_n), V = normalize(frame.camera_pos - v_world);
  float fv = 1.0 - clamp(dot(N, V), 0.0, 1.0), f1 = (k3.x - 1.0) / (k3.x + 1.0), f0 = f1 * f1;
  float F = f0 + (1.0 - f0) * fv * fv * fv * fv * fv, rough = max(k3.z, 0.045), expo = lighting.exposure_flags.x;
  vec3 lit = pbr_light(v_world, N, N, V, vec3(0.0), vec3(f0), rough, 1.0, vec3(0.0)) * expo;
${k(e)?"":`  float milk = clamp((k3.z - 0.02) * 1.5, 0.0, 1.0);
`}${e===0?`  vec3 T = exp(k2.rgb * (-k2.w / max(-dot(refract(-V, N, 1.0 / k3.x), N), 0.05)));
  vec3 amb = sh9_irradiance(-V) * (expo / PI), past = T * ((1.0 - F) * (1.0 - milk));
  float mean = dot(past, vec3(1.0 / 3.0)), alpha = max(1.0 - mean, 1e-3);
  vec3 sum = max(lit + amb * (past - mean) + sh9_irradiance(N) * T * (milk * (1.0 - F) * expo / PI), vec3(0.0));
  o = vec4(out_rgb(mix(sum / alpha, frame.fog_color.rgb, fog_share(v_world))), alpha);
}`:`  mat4 vp = frame.view_proj;
  float w0 = gs_w(v_world, 1.0);
  vec4 behind = texelFetch(t_gscene, ivec2(gl_FragCoord.xy), 0);
  GsRay mid = gs_ray(v_world, -V, N, k3.x, k2.w, k3.w);
  float w1 = gs_w(mid.end, 1.0), dw = max(gs_w(mid.way, 0.0), 0.02), z = max(behind.a, w0), rest = max(z - w1, 0.0) / dw;
  for (int j = 0; j < 2; j++) {
    vec4 h = vp * vec4(mid.end + mid.way * rest, 1.0);
    float a = texelFetch(t_gscene, ivec2(gs_pixel(h.xy / max(h.w, 1e-3))), 0).a;
    z = mix(z, a, step(w0, a));
    rest = max(z - w1, 0.0) / dw;
  }
  vec3 seen = vec3(0.0);
  for (int j = 0; j < ${G(e)?3:1}; j++) {
    GsRay ray = ${G(e)?"gs_ray(v_world, -V, N, k3.x + k3.y * float(j - 1), k2.w, k3.w)":"mid"};
${G(e)?`    rest = max(z - gs_w(ray.end, 1.0), 0.0) / max(gs_w(ray.way, 0.0), 0.02);
`:""}    vec4 h = vp * vec4(ray.end + ray.way * rest, 1.0);
    vec2 p = h.xy / max(h.w, 1e-3), q = gs_pixel(p);
    float there = max(clamp((1.0 - max(abs(p.x), abs(p.y))) * 10.0, 0.0, 1.0) * step(1e-3, h.w), 1.0 - lighting.ibl.z);
    vec3 far = textureLod(t_env, ray.way, rough * lighting.ibl.y).rgb * (lighting.ibl.x * lighting.ibl.z * expo);
${k(e)?`    float up = length(vec3(vp[0].y, vp[1].y, vp[2].y));
    float lod = log2(max(k3.z * k3.z * (k3.x - 1.0) * (rest + ray.len / k3.x) * 0.5 / max(h.w, 1e-3) * up * u_rect.y, 1e-3));
    vec3 near = mix(gs_under(q, behind, w0), gs_soft(q, lod), clamp(lod, 0.0, 1.0));
`:`    vec3 near = gs_under(q, behind, w0);
`}    vec3 s = mix(far, near, there);
    ${G(e)?"seen += s * vec3(j == 0, j == 1, j == 2);":"seen = s;"}
  }
${k(e)?"":`  seen = mix(seen, sh9_irradiance(N) * (expo / PI), milk);
`}  vec3 past = exp(-k2.rgb * mid.len) * (1.0 - F);
  o = vec4(mix(lit, frame.fog_color.rgb * (1.0 - past), fog_share(v_world)) + seen * past, 1.0);
}`}
`,K=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,ve=`#version 300 es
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
}`,pe=`#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D t_src;
uniform ivec2 u_last;
out vec4 o;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy) * 2 - 1;
  vec4 w = vec4(0.125, 0.375, 0.375, 0.125), sum = vec4(0.0);
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) sum += texelFetch(t_src, clamp(c + ivec2(x, y), ivec2(0), u_last), 0) * (w[x] * w[y]);
  o = sum;
}`,O=20,x="glass-scene",j=16,Z=80,M=128,B="glass-copy",q="water-scene",fe=["main","decals-end","ssao-apply","ssr-apply","water","liquid","gas3d-apply","shafts-apply"],_e={format:"rgba16f",sampled:!0,dynamic:!0},J=e=>Math.ceil(e/64)*32,ge=class{constructor(e,a,n,r,t,s,o,h){this.g=e,this.scene=a,this.blur=n,this.full=r,this.plain=t,this.ready=s,this.free=o,this.report=h}#e=0;#r=!1;#t="";#a=null;count=0;mesh=new Uint32Array(M);way=new Uint8Array(M);row=new Uint8Array(M);rect=new Float32Array(4);w=new Int32Array(F+1);h=new Int32Array(F+1);lw=0;lh=0;#s=-1;#i=-1;frame(e,a){let n=e.u32,r=n[Y(e.desc,36)],t=e.base+n[Y(e.desc,32)]>>>2,s=0;for(let m=0;m<r;m++){let E=t+m*4;n[E]===O&&n[E+3]>j&&(s=n[E+2]>>>2)}let o=0,h=0;if(s!==0){(this.#a===null||this.#a.buffer!==n.buffer)&&(this.#a=new Float32Array(n.buffer));let m=this.#a;h=m[s+3];let E=a?0:m[s+1],U=a&&m[s]>0?1:m[s+2];if(h>0&&m[s]===0)for(let w=0;w<(a?1:5);w++)(w===0||(h&1<<w)!==0)&&this.ready(w);if(m[s]>0){let w=this.ready(0),P=!1;for(let A=1;A<5;A++)(U&1<<A)!==0&&this.ready(A)&&(P=!0);E>0&&this.ready(1)&&(P=!0),P?o=(U&24)!==0?3:2:w&&(o=1)}}s===0||a||(h&30)===0?this.#o():(h&24)===0&&this.lw>0&&(this.lw=0,this.free());let l=this.g,u=o>1?l.desc(q)!==void 0?q:B:this.#t;if(!(o===this.#e&&u===this.#t&&(o===0||l.version===this.#i||(this.#i=l.version,this.#l()<l.passIndex(o>1?this.scene.name:this.full.name))))){if(this.#e>0&&l.removePass(this.full.name),this.#e>1&&l.removePass(this.scene.name),this.#e>2&&l.removePass(this.blur.name),this.#e=o,o>1&&u!==this.#t&&(u===B?(l.declareTarget(B,_e),this.#r=!0):this.#r&&(l.dropTarget(B),this.#r=!1),l.alias(x,u),this.#t=u),o>0){let m=l.passes[this.#l()+1]?.name;o>1&&l.addPass(this.scene,m),o>2&&l.addPass(this.blur,m),l.addPass(o>1?this.full:this.plain,m)}this.#i=l.version,this.#s=-1,this.report({active:o>0,copy:o>1,blur:o>2,shared:o>1&&u===q})}}#l(){let e=-1;for(let a of fe)e=Math.max(e,this.g.passIndex(a));return e}#o(){this.#t!==""&&(this.#e>1&&(this.g.removePass(this.full.name),this.g.removePass(this.scene.name),this.g.removePass(this.blur.name),this.#e=0,this.report({active:!1,copy:!1,blur:!1,shared:!1})),this.#r&&this.g.dropTarget(B),this.#r=!1,this.#t="",this.lw=0,this.free())}sizes(){let e=this.g;if(e.scaleEpoch===this.#s)return!1;this.#s=e.scaleEpoch,this.w[0]=e.rectW(x),this.h[0]=e.rectH(x),this.#e>2&&(this.lw=J(e.width(x)),this.lh=J(e.height(x)));for(let a=1;a<=F;a++)this.w[a]=this.w[a-1]+1>>1,this.h[a]=this.h[a-1]+1>>1;return this.rect[0]=this.w[0],this.rect[1]=this.h[0],this.rect[2]=.5/Math.max(this.lw,1),this.rect[3]=.5/Math.max(this.lh,1),!0}read(e,a){let n=this.count=Math.min(e[a],M),r=e[a+1],t=this.#e<2;for(let h=0;h<n;h++){let l=a+(j+h*Z>>>2)+16;this.mesh[h]=e[l],this.way[h]=t?0:e[l+1],this.row[h]=h}if(!t||r===0)return;let s=a+(j>>>2)+18,o=Z>>>2;for(let h=0,l=r-1,u=r;h<n;h++)this.row[h]=u>=n||l>=0&&e[s+l*o]>=e[s+u*o]?l--:u++}run(e){let a=this.row[e],n=this.mesh[a],r=this.way[a],t=1;for(;e+t<this.count&&this.row[e+t]===a+t&&this.mesh[a+t]===n&&this.way[a+t]===r;)t++;return t}};function xe(e,a,n=!1){let{gl:r,st:t}=e,s=r.createFramebuffer(),o=[];t.bindFramebuffer(s);let h=(l,u)=>{let m=r.createRenderbuffer();o.push(m),r.bindRenderbuffer(r.RENDERBUFFER,m),n&&e.main.samples>1?r.renderbufferStorageMultisample(r.RENDERBUFFER,e.main.samples,u,4,4):r.renderbufferStorage(r.RENDERBUFFER,u,4,4),r.framebufferRenderbuffer(r.FRAMEBUFFER,l,r.RENDERBUFFER,m)};return a.forEach((l,u)=>h(r.COLOR_ATTACHMENT0+u,l)),r.drawBuffers(a.map((l,u)=>r.COLOR_ATTACHMENT0+u)),n&&h(r.DEPTH_ATTACHMENT,r.DEPTH_COMPONENT32F),r.bindRenderbuffer(r.RENDERBUFFER,null),t.bindFramebuffer(null),{fb:s,free(){r.deleteFramebuffer(s);for(let l of o)r.deleteRenderbuffer(l)}}}var we=(e,a)=>{let n=e.graph.desc(a)?.format;return n==="rg11b10f"?e.gl.R11F_G11F_B10F:n==="rgba16f"?e.gl.RGBA16F:n==="rgba32f"?e.gl.RGBA32F:e.gl.RGBA8},Ee=(e,a)=>["main-color",...a.filter(n=>n.startsWith("out:"))].map(n=>we(e,n));function be(e,a,n){let{gl:r,st:t}=e,s=r.createVertexArray();return t.bindVertexArray(s),r.bindBuffer(r.ARRAY_BUFFER,a),[[4,r.UNSIGNED_SHORT,!0,8],[4,r.BYTE,!0,4],[2,r.HALF_FLOAT,!1,4]].forEach(([o,h,l,u],m)=>{r.enableVertexAttribArray(m),r.vertexAttribPointer(m,o,h,l,u,0)}),n&&(r.enableVertexAttribArray(3),r.vertexAttribIPointer(3,4,r.UNSIGNED_BYTE,8,0),r.enableVertexAttribArray(4),r.vertexAttribPointer(4,4,r.UNSIGNED_BYTE,!0,8,4)),s}function Q(e,a,n){let{gl:r,st:t}=e,s=r.createBuffer();r.bindBuffer(r.ARRAY_BUFFER,s),r.bufferData(r.ARRAY_BUFFER,4096,r.STATIC_DRAW);let o=a.map(l=>xe(e,l.colours,l.depth)),h=a.some(l=>l.mesh)?be(e,s,!1):null;t.bindVertexArray(e.emptyVao),e.firstDraws(a.map((l,u)=>()=>{t.bindFramebuffer(o[u].fb),t.viewport(0,0,4,4),t.cull(l.mesh===!0),t.depth(l.depth===!0),t.depthFunc(r.GREATER),t.blend(!1),l.state();for(let m of[0,1,2])r.bindBufferBase(r.UNIFORM_BUFFER,m,s);t.useProgram(l.p),t.bindVertexArray(l.mesh?h:e.emptyVao),r.drawArraysInstanced(r.TRIANGLES,0,3,1)}),()=>{for(let l of o)l.free();h&&r.deleteVertexArray(h),r.deleteBuffer(s),n()})}var ee=13,y=27,V=29,ye=1024;function Te(e,a,n,r){let t=e.gl,s=e.st,o=e.graph,h=t.createBuffer();t.bindBuffer(t.UNIFORM_BUFFER,h),t.bufferData(t.UNIFORM_BUFFER,10256,t.DYNAMIC_DRAW),t.bindBufferBase(t.UNIFORM_BUFFER,ee,h);let l=(i,c,d)=>{let p=t.getUniformBlockIndex(i,c);p!==t.INVALID_INDEX&&t.uniformBlockBinding(i,p,d)},u=n>0?["main-color","depth","out:velocity"]:["main-color","depth"],m=[],E=null,U=null,w=!1,P=!0,A=i=>console.error("[weft/render-glass] program",i),L=(i,c,d)=>{let p=t.getUniformLocation(i,c);p&&t.uniform1i(p,d)},X=(i,c,d)=>{let p=i*D+d;if(m[p]!==void 0)return Promise.resolve();m[p]=null;let _=a.source(ue(),de(d,n),c);return e.compileAsync([[me(ye).replace("GLSL_STRUCTS",e.structs),n>0?_.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):_]]).then(([f])=>{a.program(f);for(let[g,R]of[["Frame",0],["Draw",1],["Lighting",2],["Glass",ee]])l(f,g,R);s.useProgram(f),L(f,"t_gscene",y),L(f,"t_glevels",V);let T={p:f,row:t.getUniformLocation(f,"u_row"),rect:t.getUniformLocation(f,"u_rect"),sent:-1};i!==e.mode?m[p]=T:Q(e,[{p:T.p,colours:Ee(e,u),depth:!0,mesh:!0,state(){s.blend(d===0),s.depthMask(d>0)}}],()=>{m[p]=T})}).catch(A)},ae=i=>(m[e.mode*D+i]===void 0&&X(e.mode,e.main.hdr,i),P&&(P=!1,e.addVariant(c=>Promise.all([X(e.mode^1,c.main.hdr,0),c.main.hdr?X(e.mode^1,!0,1):void 0]).then(()=>{}))),i>0&&!w&&(w=!0,e.compileAsync([[K,ve.replace("GLSL_STRUCTS",e.structs)],[K,pe]]).then(([c,d])=>{l(c,"Frame",0),s.useProgram(c),L(c,"t_color",y),L(c,"t_depth",V),s.useProgram(d),L(d,"t_src",y);let p={p:d,last:t.getUniformLocation(d,"u_last")},_=[t.RGBA16F],f=()=>{};Q(e,[{p:c,colours:_,state:f},{p:d,colours:_,state:f}],()=>{E=c,U=p})}).catch(A)),!!m[e.mode*D+i]&&(i===0||E!==null)),b=null,I=[],z=0,S=0,C=0,$=()=>{if(b!==null){t.deleteTexture(b);for(let i of I)t.deleteFramebuffer(i);b=null,I=[],z=0}},N=(i,c)=>{t.activeTexture(t.TEXTURE0+i),t.bindTexture(t.TEXTURE_2D,c),t.activeTexture(t.TEXTURE0)},se=()=>{$(),z=v.lw,S=v.lh,b=t.createTexture(),s.bindTexture0(b),t.texStorage2D(t.TEXTURE_2D,F,t.RGBA16F,z,S),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);for(let i=0;i<F;i++){let c=t.createFramebuffer();s.bindFramebuffer(c),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,b,i),I.push(c)}s.bindTexture0(null)},H=i=>{s.useProgram(i),s.bindVertexArray(e.emptyVao),s.cull(!1),s.depth(!1),s.blend(!1)},ie={name:x,reads:["main-out","depth-copy"],writes:[x],run(i){v.sizes()&&C++,H(E),s.bindRange(0,e.frame.ring,0,256),N(y,o.texture("main-out")),N(V,o.texture("depth-copy")),i.drawArrays(i.TRIANGLES,0,3)}},le={name:"glass-blur",reads:[x],writes:[],run(i){(v.lw!==z||v.lh!==S)&&se(),H(U.p),N(y,o.texture(x));for(let c=0;c<F;c++)c===1&&N(y,b),c>0&&(i.activeTexture(i.TEXTURE0+y),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_BASE_LEVEL,c-1),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAX_LEVEL,c-1),i.activeTexture(i.TEXTURE0)),s.bindFramebuffer(I[c]),s.viewport(0,0,v.w[c+1],v.h[c+1]),i.uniform2i(U.last,v.w[c]-1,v.h[c]-1),i.drawArrays(i.TRIANGLES,0,3);i.activeTexture(i.TEXTURE0+y),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_BASE_LEVEL,0),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAX_LEVEL,F-1),i.activeTexture(i.TEXTURE0)}},W=i=>({name:"glass",reads:i?[...u,x]:u,writes:u,run(c,d){d.passes[d.passIndex("probes")]?.run(c,d),s.bindRange(0,e.frame.ring,0,256),s.bindRange(1,e.frame.ring,0,32),s.bindRange(2,e.frame.ring,oe,512),s.cull(!0),s.depth(!0),s.depthFunc(c.GREATER),i&&(N(y,o.texture(x)),N(V,b));for(let p=0,_=1;p<v.count;p+=_){_=v.run(p);let f=v.row[p],T=e.meshes[v.mesh[f]],g=v.way[f];g>0&&(!m[e.mode*D+g]||k(g)&&b===null)&&(g=1),(!i||!m[e.mode*D+g])&&(g=0);let R=m[e.mode*D+g];!T||!R||(s.useProgram(R.p),s.bindVertexArray(T.vao),s.blend(g===0),s.depthMask(g>0),g>0&&R.sent!==C&&(R.sent=C,c.uniform4f(R.rect,v.rect[0],v.rect[1],v.rect[2],v.rect[3])),c.uniform1i(R.row,f),c.drawElementsInstanced(c.TRIANGLES,T.count,T.type,0,_))}s.depthMask(!0),s.cull(!1),s.blend(!1)}}),v=new ge(o,ie,le,W(!0),W(!1),ae,$,r);return{frame:(i,c)=>v.frame(i,c),upload(i,c,d,p,_){t.bindBuffer(t.UNIFORM_BUFFER,h),t.bufferSubData(t.UNIFORM_BUFFER,c,_.u8,d,p),v.read(_.f32,d>>>2)}}}function Pe(e){let a=e.render.seam,n=e.render.ext;if(!a||!n||n.targets?.[O])return;a.kind==="webgpu"?a.graph.declareTarget("depth",{format:a.depthTarget,sampled:!0,samples:a.main.samples}):a.graph.declareTarget("depth-copy",{format:a.depthTarget,sampled:!0,copyOf:"depth"});let r=o=>e.report?.("render-glass",o),t=null,s=n.water;n.water={lit(o){s?.lit(o);let h=n.taa?.velocity??0;t=a.kind==="webgpu"?null(a,o,h,r):Te(a,o,h,r)},frame(o,h){s?.frame(o,h),t?.frame(o,h||!a.main.hdr)}},n.post??={want(){},flags(){n.water.frame(a.frame,!0)}},(n.targets??=[])[O]={cap:10256,unit:16,dstUnit:16,block:1,upload:(o,h,l,u,m)=>t?.upload(o,h,l,u,m)},r({active:!1,copy:!1,blur:!1,shared:!1})}export{Pe as installWorker};
