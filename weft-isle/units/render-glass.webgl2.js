var oe=256,ee=1024;var le=48,ce=256,we=1<<20,Z=(e,a)=>e+a>>>2,ye=ee*32,Te=ee*4,Ee=ce*le,ne=`
struct GlassBlock {
  vec4 params; // offset 0
  vec4 pieces[640]; // offset 16
}; // size 10256

`,N=e=>e===2||e===4,A=e=>e>2,z=5,b=6,te=()=>`${ne}
layout(std140) uniform Glass { GlassBlock gs; };
`,he=e=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
${te()}uniform int u_row;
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
}`,me=()=>`${te()}uniform vec4 u_rect;
uniform highp sampler2D t_gscene;
uniform highp sampler2D t_glevels;
in vec3 v_world;
in vec3 v_n;
flat in int v_r;
`,ve=(e,a)=>`float gs_env(float f0, float fv, float rough) {
  vec2 t = textureLod(t_lut, vec2(1.0 - fv, rough), 0.0).rg;
  float k = f0 + (max(1.0 - rough, f0) - f0) * fv * fv * fv * fv * fv;
  return (f0 * t.x + t.y) / max(k * t.x + t.y, 1e-4);
}
${e===0?"":`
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
${A(e)?`vec3 gs_soft(vec2 q, float lod) {
  float m = clamp(lod - 1.0, 0.0, ${b-1}.0), h = exp2(m);
  vec2 e = vec2(exp2(ceil(m))), hi = max(u_rect.xy - e, e), a = clamp(q - h, e, hi) * u_rect.zw, b = clamp(q + h, e, hi) * u_rect.zw;
  return 0.25 * (textureLod(t_glevels, a, m).rgb + textureLod(t_glevels, b, m).rgb + textureLod(t_glevels, vec2(a.x, b.y), m).rgb + textureLod(t_glevels, vec2(b.x, a.y), m).rgb);
}
`:""}`}void main() {${a>0?`
  o_vel = vec4(0.0);`:""}
  vec4 k2 = gs.pieces[v_r + 2], k3 = gs.pieces[v_r + 3];
  vec3 N = normalize(v_n), V = normalize(frame.camera_pos - v_world);
  float fv = 1.0 - clamp(dot(N, V), 0.0, 1.0), f1 = (k3.x - 1.0) / (k3.x + 1.0), f0 = f1 * f1;
  float F = f0 + (1.0 - f0) * fv * fv * fv * fv * fv, rough = max(k3.z, 0.045), expo = lighting.exposure_flags.x;
  vec3 lit = pbr_light(v_world, N, N, V, vec3(0.0), vec3(f0), rough, gs_env(f0, fv, rough), vec3(0.0)) * expo;
${A(e)?"":`  float milk = clamp((k3.z - 0.02) * 1.5, 0.0, 1.0);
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
  for (int j = 0; j < ${N(e)?3:1}; j++) {
    GsRay ray = ${N(e)?"gs_ray(v_world, -V, N, k3.x + k3.y * float(j - 1), k2.w, k3.w)":"mid"};
${N(e)?`    rest = max(z - gs_w(ray.end, 1.0), 0.0) / max(gs_w(ray.way, 0.0), 0.02);
`:""}    vec4 h = vp * vec4(ray.end + ray.way * rest, 1.0);
    vec2 p = h.xy / max(h.w, 1e-3), q = gs_pixel(p);
    float there = max(clamp((1.0 - max(abs(p.x), abs(p.y))) * 10.0, 0.0, 1.0) * step(1e-3, h.w), 1.0 - lighting.ibl.z);
    vec3 far = textureLod(t_env, ray.way, rough * lighting.ibl.y).rgb * (lighting.ibl.x * lighting.ibl.z * expo);
${A(e)?`    float up = length(vec3(vp[0].y, vp[1].y, vp[2].y));
    float lod = log2(max(k3.z * k3.z * (k3.x - 1.0) * (rest + ray.len / k3.x) * 0.5 / max(h.w, 1e-3) * up * u_rect.y, 1e-3));
    vec3 near = mix(gs_under(q, behind, w0), gs_soft(q, lod), clamp(lod, 0.0, 1.0));
`:`    vec3 near = gs_under(q, behind, w0);
`}    vec3 s = mix(far, near, there);
    ${N(e)?"seen += s * vec3(j == 0, j == 1, j == 2);":"seen = s;"}
  }
${A(e)?"":`  seen = mix(seen, sh9_irradiance(N) * (expo / PI), milk);
`}  vec3 past = exp(-k2.rgb * mid.len) * (1.0 - F);
  o = vec4(mix(lit, frame.fog_color.rgb * (1.0 - past), fog_share(v_world)) + seen * past, 1.0);
}`}
`,K=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,ue=`#version 300 es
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
}`,C=20,_="glass-scene",V=16,Y=80,M=128,P="glass-copy",$="water-scene",de=["main","decals-end","ssao-apply","ssr-apply","water","liquid","shafts-apply"],fe={format:"rgba16f",sampled:!0,dynamic:!0},J=e=>Math.ceil(e/64)*32,ge=class{constructor(e,a,c,d,t,s,o,l){this.g=e,this.scene=a,this.blur=c,this.full=d,this.plain=t,this.ready=s,this.free=o,this.report=l}#e=0;#r=!1;#t="";#a=null;count=0;mesh=new Uint32Array(M);way=new Uint8Array(M);row=new Uint8Array(M);rect=new Float32Array(4);w=new Int32Array(b+1);h=new Int32Array(b+1);lw=0;lh=0;#s=-1;#i=-1;frame(e,a){let c=e.u32,d=c[Z(e.desc,36)],t=e.base+c[Z(e.desc,32)]>>>2,s=0;for(let v=0;v<d;v++){let w=t+v*4;c[w]===C&&c[w+3]>V&&(s=c[w+2]>>>2)}let o=0,l=0;if(s!==0){(this.#a===null||this.#a.buffer!==c.buffer)&&(this.#a=new Float32Array(c.buffer));let v=this.#a;l=v[s+3];let w=a?0:v[s+1],L=a&&v[s]>0?1:v[s+2];if(v[s]>0){let I=this.ready(0),R=!1;for(let x=1;x<5;x++)(L&1<<x)!==0&&this.ready(x)&&(R=!0);w>0&&this.ready(1)&&(R=!0),R?o=(L&24)!==0?3:2:I&&(o=1)}}s===0||a||(l&30)===0?this.#l():(l&24)===0&&this.lw>0&&(this.lw=0,this.free());let n=this.g,h=o>1?n.desc($)!==void 0?$:P:this.#t;if(!(o===this.#e&&h===this.#t&&(o===0||n.version===this.#i||(this.#i=n.version,this.#o()<n.passIndex(o>1?this.scene.name:this.full.name))))){if(this.#e>0&&n.removePass(this.full.name),this.#e>1&&n.removePass(this.scene.name),this.#e>2&&n.removePass(this.blur.name),this.#e=o,o>1&&h!==this.#t&&(h===P?(n.declareTarget(P,fe),this.#r=!0):this.#r&&(n.dropTarget(P),this.#r=!1),n.alias(_,h),this.#t=h),o>0){let v=n.passes[this.#o()+1]?.name;o>1&&n.addPass(this.scene,v),o>2&&n.addPass(this.blur,v),n.addPass(o>1?this.full:this.plain,v)}this.#i=n.version,this.#s=-1,this.report({active:o>0,copy:o>1,blur:o>2,shared:o>1&&h===$})}}#o(){let e=-1;for(let a of de)e=Math.max(e,this.g.passIndex(a));return e}#l(){this.#t!==""&&(this.#e>1&&(this.g.removePass(this.full.name),this.g.removePass(this.scene.name),this.g.removePass(this.blur.name),this.#e=0,this.report({active:!1,copy:!1,blur:!1,shared:!1})),this.#r&&this.g.dropTarget(P),this.#r=!1,this.#t="",this.lw=0,this.free())}sizes(){let e=this.g;if(e.scaleEpoch===this.#s)return!1;this.#s=e.scaleEpoch,this.w[0]=e.rectW(_),this.h[0]=e.rectH(_),this.#e>2&&(this.lw=J(e.width(_)),this.lh=J(e.height(_)));for(let a=1;a<=b;a++)this.w[a]=this.w[a-1]+1>>1,this.h[a]=this.h[a-1]+1>>1;return this.rect[0]=this.w[0],this.rect[1]=this.h[0],this.rect[2]=.5/Math.max(this.lw,1),this.rect[3]=.5/Math.max(this.lh,1),!0}read(e,a){let c=this.count=Math.min(e[a],M),d=e[a+1],t=this.#e<2;for(let l=0;l<c;l++){let n=a+(V+l*Y>>>2)+16;this.mesh[l]=e[n],this.way[l]=t?0:e[n+1],this.row[l]=l}if(!t||d===0)return;let s=a+(V>>>2)+18,o=Y>>>2;for(let l=0,n=d-1,h=d;l<c;l++)this.row[l]=h>=c||n>=0&&e[s+n*o]>=e[s+h*o]?n--:h++}run(e){let a=this.row[e],c=this.mesh[a],d=this.way[a],t=1;for(;e+t<this.count&&this.row[e+t]===a+t&&this.mesh[a+t]===c&&this.way[a+t]===d;)t++;return t}},Q=13,E=27,G=29,_e=1024;function xe(e,a,c,d){let t=e.gl,s=e.st,o=e.graph,l=t.createBuffer();t.bindBuffer(t.UNIFORM_BUFFER,l),t.bufferData(t.UNIFORM_BUFFER,10256,t.DYNAMIC_DRAW),t.bindBufferBase(t.UNIFORM_BUFFER,Q,l);let n=(r,i,u)=>{let p=t.getUniformBlockIndex(r,i);p!==t.INVALID_INDEX&&t.uniformBlockBinding(r,p,u)},h=[],v=null,w=null,L=!1,I=!0,R=r=>console.error("[weft/render-glass] program",r),x=(r,i,u)=>{let p=t.getUniformLocation(r,i);p&&t.uniform1i(p,u)},j=(r,i,u)=>{let p=r*z+u;if(h[p]!==void 0)return Promise.resolve();h[p]=null;let T=a.source(me(),ve(u,c),i);return e.compileAsync([[he(_e).replace("GLSL_STRUCTS",e.structs),c>0?T.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):T]]).then(([f])=>{a.program(f);for(let[F,g]of[["Frame",0],["Draw",1],["Lighting",2],["Glass",Q]])n(f,F,g);s.useProgram(f),x(f,"t_gscene",E),x(f,"t_glevels",G),h[p]={p:f,row:t.getUniformLocation(f,"u_row"),rect:t.getUniformLocation(f,"u_rect"),sent:-1}}).catch(R)},re=r=>(h[e.mode*z+r]===void 0&&j(e.mode,e.main.hdr,r),I&&(I=!1,e.addVariant(i=>Promise.all([j(e.mode^1,i.main.hdr,0),i.main.hdr?j(e.mode^1,!0,1):void 0]).then(()=>{}))),r>0&&!L&&(L=!0,e.compileAsync([[K,ue.replace("GLSL_STRUCTS",e.structs)],[K,pe]]).then(([i,u])=>{n(i,"Frame",0),s.useProgram(i),x(i,"t_color",E),x(i,"t_depth",G),s.useProgram(u),x(u,"t_src",E),v=i,w={p:u,last:t.getUniformLocation(u,"u_last")}}).catch(R)),!!h[e.mode*z+r]&&(r===0||v!==null)),y=null,D=[],X=0,B=0,S=0,O=()=>{if(y!==null){t.deleteTexture(y);for(let r of D)t.deleteFramebuffer(r);y=null,D=[],X=0}},U=(r,i)=>{t.activeTexture(t.TEXTURE0+r),t.bindTexture(t.TEXTURE_2D,i),t.activeTexture(t.TEXTURE0)},ae=()=>{O(),X=m.lw,B=m.lh,y=t.createTexture(),s.bindTexture0(y),t.texStorage2D(t.TEXTURE_2D,b,t.RGBA16F,X,B),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);for(let r=0;r<b;r++){let i=t.createFramebuffer();s.bindFramebuffer(i),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,y,r),D.push(i)}s.bindTexture0(null)},W=r=>{s.useProgram(r),s.bindVertexArray(e.emptyVao),s.cull(!1),s.depth(!1),s.blend(!1)},se={name:_,reads:["main-out","depth-copy"],writes:[_],run(r){m.sizes()&&S++,W(v),s.bindRange(0,e.frame.ring,0,256),U(E,o.texture("main-out")),U(G,o.texture("depth-copy")),r.drawArrays(r.TRIANGLES,0,3)}},ie={name:"glass-blur",reads:[_],writes:[],run(r){(m.lw!==X||m.lh!==B)&&ae(),W(w.p),U(E,o.texture(_));for(let i=0;i<b;i++)i===1&&U(E,y),i>0&&(r.activeTexture(r.TEXTURE0+E),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_BASE_LEVEL,i-1),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAX_LEVEL,i-1),r.activeTexture(r.TEXTURE0)),s.bindFramebuffer(D[i]),s.viewport(0,0,m.w[i+1],m.h[i+1]),r.uniform2i(w.last,m.w[i]-1,m.h[i]-1),r.drawArrays(r.TRIANGLES,0,3);r.activeTexture(r.TEXTURE0+E),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_BASE_LEVEL,0),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAX_LEVEL,b-1),r.activeTexture(r.TEXTURE0)}},q=c>0?["main-color","depth","out:velocity"]:["main-color","depth"],H=r=>({name:"glass",reads:r?[...q,_]:q,writes:q,run(i,u){u.passes[u.passIndex("probes")]?.run(i,u),s.bindRange(0,e.frame.ring,0,256),s.bindRange(1,e.frame.ring,0,32),s.bindRange(2,e.frame.ring,oe,512),s.cull(!0),s.depth(!0),s.depthFunc(i.GREATER),r&&(U(E,o.texture(_)),U(G,y));for(let p=0,T=1;p<m.count;p+=T){T=m.run(p);let f=m.row[p],F=e.meshes[m.mesh[f]],g=m.way[f];g>0&&(!h[e.mode*z+g]||A(g)&&y===null)&&(g=1),(!r||!h[e.mode*z+g])&&(g=0);let k=h[e.mode*z+g];!F||!k||(s.useProgram(k.p),s.bindVertexArray(F.vao),s.blend(g===0),s.depthMask(g>0),g>0&&k.sent!==S&&(k.sent=S,i.uniform4f(k.rect,m.rect[0],m.rect[1],m.rect[2],m.rect[3])),i.uniform1i(k.row,f),i.drawElementsInstanced(i.TRIANGLES,F.count,F.type,0,T))}s.depthMask(!0),s.cull(!1),s.blend(!1)}}),m=new ge(o,se,ie,H(!0),H(!1),re,O,d);return{frame:(r,i)=>m.frame(r,i),upload(r,i,u,p,T){t.bindBuffer(t.UNIFORM_BUFFER,l),t.bufferSubData(t.UNIFORM_BUFFER,i,T.u8,u,p),m.read(T.f32,u>>>2)}}}function be(e){let a=e.render.seam,c=e.render.ext;if(!a||!c||c.targets?.[C])return;a.kind==="webgpu"?a.graph.declareTarget("depth",{format:a.depthTarget,sampled:!0,samples:a.main.samples}):a.graph.declareTarget("depth-copy",{format:a.depthTarget,sampled:!0,copyOf:"depth"});let d=o=>e.report?.("render-glass",o),t=null,s=c.water;c.water={lit(o){s?.lit(o);let l=c.taa?.velocity??0;t=a.kind==="webgpu"?null(a,o,l,d):xe(a,o,l,d)},frame(o,l){s?.frame(o,l),t?.frame(o,l||!a.main.hdr)}},c.post??={want(){},flags(){c.water.frame(a.frame,!0)}},(c.targets??=[])[C]={cap:10256,unit:16,dstUnit:16,block:1,upload:(o,l,n,h,v)=>t?.upload(o,l,n,h,v)},d({active:!1,copy:!1,blur:!1,shared:!1})}export{be as installWorker};
