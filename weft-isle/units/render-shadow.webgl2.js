var S=256,oe=64,se=4294967295,d=1024;var le=2;var ce=3,de=48,me=256,Ue=1<<20,R=(t,n)=>t+n>>>2,Se=d*32,V=d*4,Be=me*de;function ue(t,n,o,s,l,e,r,_,p=4){let u=Math.max(1,Math.floor(262144/(o*p*4)));for(let f=0;f<s;f+=u)t.texSubImage2D(t.TEXTURE_2D,0,0,n+f,o,Math.min(u,s-f),l,e,r,_+f*o*p)}var fe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,pe=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,he=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,_e=2048,z=(1-4/_e).toFixed(6),Pe=`${pe}
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<storage, read> instances: array<Transform>;
@group(0) @binding(2) var<storage, read> casters: array<u32>;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(2) @binding(0) var<uniform> dh: DrawHeader;

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Field by field, never the whole struct at once: Adreno 8xx WebGPU (Chrome 158) reads a whole
// Transform from storage wrong and every static mesh vanished (tools/test/shell/transform_load.test.mjs).
fn load_xf(i: u32) -> Transform {
  var t: Transform;
  t.pos = instances[i].pos;
  t.scale = instances[i].scale;
  t.rot = instances[i].rot;
  return t;
}

@vertex
fn vs_caster(@location(0) pos: vec4<f32>, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  let t = load_xf(casters[ii]);
  let m = meshes[dh.user0];
  let local = (m.dequant_offset.xyz + pos.xyz * m.dequant_scale.xyz) * t.scale;
  var p = frame.view_proj * vec4(qrot(t.rot, local) + t.pos, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0)); // a caster nearer the sun than the cascade's near plane still casts; a lamp's view (w is not 1) is not clamped: behind the lamp it would push the whole triangle past the far plane
  return p;
}
`,ge=(t,n)=>({decl:t.decl,fn:t.fn.replace(z,(1-4/n).toFixed(6))}),ve={decl:`${fe}
@group(0) @binding(9) var t_shadow: texture_depth_2d;
@group(0) @binding(10) var shadow_samp: sampler_comparison;
@group(0) @binding(11) var<uniform> shadow: ShadowBlock;
`,fn:`
fn shadow_factor(world: vec3<f32>, n: vec3<f32>) -> f32 {
  let count = i32(shadow.params.x);
  for (var c = 0; c < count; c++) {
    let p = world + n * (shadow.texel[c] * shadow.params.w);
    let clip = shadow.light_view_proj[c] * vec4(p, 1.0);
    let e = max(abs(clip.x), abs(clip.y));
    if (e < ${z} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},xe={decl:`precision highp sampler2DShadow;
${he}
layout(std140) uniform Shadow { ShadowBlock shadow; };
uniform sampler2DShadow t_shadow;
`,fn:`
float shadow_factor(vec3 world, vec3 n) {
  int count = int(shadow.params.x);
  for (int c = 0; c < 4; c++) {
    if (c >= count) break;
    vec3 p = world + n * (shadow.texel[c] * shadow.params.w);
    vec4 clip = shadow.light_view_proj[c] * vec4(p, 1.0);
    float e = max(abs(clip.x), abs(clip.y));
    if (e < ${z} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`},Te=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // DrawHeader: z = mesh gpu_id
uniform uint u_first; // DrawRecord.first_instance: the list start (WebGL2 has no base instance)
uniform sampler2D u_instances;
uniform highp usampler2D u_index;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos; // unorm16x4

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }

void main() {
  INSTANCE_ROW
  ivec2 tc = ivec2((ii % ${d}) * 2, ii / ${d});
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,M=`#version 300 es
precision highp float;
void main() {}`;function we(t,n){let[o,s]=(n??"4,2048").split(",").map(Number),l=t?o:1;return{cascades:l,tile:s,across:l>1?2*s:s,down:l>2?2*s:s}}var B=17,K=22,Q=40,Ee=(t,n)=>n*Math.ceil((t.caps.maxRenderSlots+t.caps.streamRows)/d)*d,Z=11,N=12,J=3,Y=4;function Re(t,n,o,s,l){let e=t.gl,r=t.st,_=l?.rows??0,p=Ee(t,l?2:1)/d,u=e.createTexture();r.bindTexture0(u),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,n.across,n.down+_),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let f=e.createTexture();r.bindTexture0(f),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,d,p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let X=e.createFramebuffer();if(r.bindFramebuffer(X),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,u,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");r.bindFramebuffer(null);let c=t.compile(Te.replace("GLSL_STRUCTS",t.structs).replace("INSTANCE_ROW",t.rows[1].replace("dh.x","u_first")),M);e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.useProgram(c),e.uniform1i(e.getUniformLocation(c,"u_instances"),0),e.uniform1i(e.getUniformLocation(c,"u_index"),N),e.uniform1i(e.getUniformLocation(c,"u_meshes"),2),t.setPipeline(B,c,{cull:!1,blend:!1,depthWrite:!0},672551);let x=[],C=[],P=[],b=[],D=[];x[B]=c,P[B]=e.getUniformLocation(c,"u_first"),b[B]=-1;let m=null;if(o&&(m=t.compile(o.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",t.structs),M),e.uniformBlockBinding(m,e.getUniformBlockIndex(m,"Frame"),0),e.uniformBlockBinding(m,e.getUniformBlockIndex(m,"Draw"),1),e.useProgram(m),e.uniform1i(e.getUniformLocation(m,"u_meshes"),2),o.glProgram(m),t.setPipeline(K,m,{cull:!1,blend:!1,depthWrite:!0},21287),x[K]=m,s)){let a=t.compile(s.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",t.structs),M);e.uniformBlockBinding(a,e.getUniformBlockIndex(a,"Frame"),0),e.uniformBlockBinding(a,e.getUniformBlockIndex(a,"Draw"),1),e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"u_meshes"),2),s.glProgram(a),t.setPipeline(Q,a,{cull:!1,blend:!1,depthWrite:!0},90919),x[Q]=a}t.meshTable(),r.invalidate();let ee={wgsl:ve,glsl:ge(xe,n.tile),indexBytes:p*d*4,atlas:n.across,rows:_,indexUnit:N,bglEntries:()=>[],bindEntries:()=>[],upload(a,i,T,w,y){r.bindTexture0(f),ue(e,a/(d*4),d,Math.ceil(T/(d*4)),e.RED_INTEGER,e.UNSIGNED_INT,y,i>>>2,1)},glProgram(a){e.uniformBlockBinding(a,e.getUniformBlockIndex(a,"Shadow"),J),e.uniform1i(e.getUniformLocation(a,"t_shadow"),Z)}},U=t.frame;return t.graph.addPass({name:"shadow",writes:[],reads:[],run(){let a=U.u32,i=U.desc,T=U.base,w=U.ring;if(a[R(i,108)]===0)return;let y=a[R(i,44)],te=T+a[R(i,40)],ae=T+a[R(i,48)],re=T+a[R(i,56)];for(let F=0;F<y;F++){let L=te+F*16>>>2;if(a[L]!==le)continue;r.bindFramebuffer(X),r.viewport(0,0,n.tile,n.tile),r.depth(!0),r.depthMask(!0),r.blend(!1),r.cull(!1),r.depthFunc(e.LESS),r.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),r.useProgram(c),r.bindTexture0(t.instanceTex),r.bindTextureUnit(N,f);let G=a[L+1],ne=G+a[L+2];for(let I=G;I<ne;I++){let E=ae+I*48>>>2,q=a[E+6],O=a[E+7];r.viewport(q&65535,q>>>16,O&65535,O>>>16),r.bindRange(0,w,(a[E+5]>>>8&255)*S,256);let W=a[E],ie=W+a[E+1];for(let k=W;k<ie;k++){let g=re+k*32>>>2,h=a[g];if(r.useProgram(x[h]),C[h]){let v=a[g+1];r.bindTextureUnit(Y,t.matTex[v][0],t.matSmp[v]??null)}let $=a[g+3];$!==se&&r.bindRange(1,w,$*S,oe);let H=P[h];if(H){let v=a[g+4];v!==b[h]&&(e.uniform1ui(H,v),b[h]=v)}let j=a[g+5];if(D[h]!==void 0){r.bindVertexArray(t.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,D[h],j);continue}let A=t.meshes[a[g+2]];r.bindVertexArray(A.vao),e.drawElementsInstanced(e.TRIANGLES,A.count,A.type,0,j)}}}r.bindTextureUnit(Z,u),r.bindRange(J,w,ce*S,2*S),l?.glBind(w)}},"main"),{...ee,addCaster(a){if(!("vs"in a))return;let i=t.compile(a.vs.replace("GLSL_STRUCTS",t.structs),a.fs);e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Frame"),0),e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Draw"),1),e.useProgram(i),e.uniform1i(e.getUniformLocation(i,"u_meshes"),2),a.material&&e.uniform1i(e.getUniformLocation(i,"t_base"),Y),a.setup(i),r.invalidate(),t.setPipeline(a.p,i,{cull:!1,blend:!1,depthWrite:!0},a.cls),x[a.p]=i,C[a.p]=a.material,a.cls>>>20&&(D[a.p]=a.cls>>>20),(a.cls&524288)!==0&&(P[a.p]=e.getUniformLocation(i,"u_first"),b[a.p]=-1)}}}function De(t){be(t.render,t.options?.shadow);let n=t.render.ext?.shadow;n&&t.report?.("render-shadow.atlas",{side:n.atlas,indexBytes:n.indexBytes})}function be(t,n){let o=t.seam;if(!o||!t.ext||t.ext.shadow)return;let s=we(o.kind==="webgpu",n),l=t.ext.shadow=o.kind==="webgpu"?null(o,s,t.ext.anim,t.ext.crowd,t.ext.lightShadows):Re(o,s,t.ext.anim,t.ext.crowd,t.ext.lightShadows);(t.ext.targets??=[])[6]={get cap(){return l.indexBytes},unit:4,dstUnit:V,block:V,upload:(e,r,_,p,u)=>l.upload(r,_,p,u.u8,u.u32)}}export{be as attachShadowGpu,De as installWorker};
