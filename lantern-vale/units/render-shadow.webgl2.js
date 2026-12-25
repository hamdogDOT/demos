var b=256,oe=64,se=4294967295,d=1024;var le=2;var ce=3,de=48,me=256,Ue=1<<20,w=(r,n)=>r+n>>>2,Se=d*32,V=d*4,Be=me*de;function ue(r,n,o,s,c,e,a,h,f=4){let m=Math.max(1,Math.floor(262144/(o*f*4)));for(let u=0;u<s;u+=m)r.texSubImage2D(r.TEXTURE_2D,0,0,n+u,o,Math.min(m,s-u),c,e,a,h+u*o*f)}var fe=`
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
`,ve=(r,n)=>({decl:r.decl,fn:r.fn.replace(z,(1-4/n).toFixed(6))}),ge={decl:`${fe}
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
void main() {}`;function we(r,n){let[o,s]=(n??"4,2048").split(",").map(Number),c=r?o:1;return{cascades:c,tile:s,across:c>1?2*s:s,down:c>2?2*s:s}}var U=17,K=22,Q=40,Ee=(r,n)=>n*Math.ceil((r.caps.maxRenderSlots+r.caps.streamRows)/d)*d,Z=11,N=12,J=3,Y=4;function Re(r,n,o,s,c){let e=r.gl,a=r.st,h=c?.rows??0,f=Ee(r,c?2:1)/d,m=e.createTexture();a.bindTexture0(m),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,n.across,n.down+h),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let u=e.createTexture();a.bindTexture0(u),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,d,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let X=e.createFramebuffer();if(a.bindFramebuffer(X),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,m,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");a.bindFramebuffer(null);let g=[],C=[],S=[],E=[],B=[],P=r.compile(Te.replace("GLSL_STRUCTS",r.structs).replace("INSTANCE_ROW",r.rows[1].replace("dh.x","u_first")),M,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_instances"),0),e.uniform1i(e.getUniformLocation(t,"u_index"),N),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),S[U]=e.getUniformLocation(t,"u_first")});r.setPipeline(U,P,{cull:!1,blend:!1,depthWrite:!0},672551),g[U]=P,E[U]=-1;let D=null;if(o&&(D=r.compile(o.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",r.structs),M,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),o.glProgram(t)}),r.setPipeline(K,D,{cull:!1,blend:!1,depthWrite:!0},21287),g[K]=D,s)){let t=r.compile(s.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",r.structs),M,i=>{e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Frame"),0),e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Draw"),1),e.useProgram(i),e.uniform1i(e.getUniformLocation(i,"u_meshes"),2),s.glProgram(i)});r.setPipeline(Q,t,{cull:!1,blend:!1,depthWrite:!0},90919),g[Q]=t}r.meshTable(),a.invalidate();let ee={wgsl:ge,glsl:ve(xe,n.tile),indexBytes:f*d*4,atlas:n.across,rows:h,indexUnit:N,bglEntries:()=>[],bindEntries:()=>[],upload(t,i,l,x,F){a.bindTexture0(u),ue(e,t/(d*4),d,Math.ceil(l/(d*4)),e.RED_INTEGER,e.UNSIGNED_INT,F,i>>>2,1)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),J),e.uniform1i(e.getUniformLocation(t,"t_shadow"),Z)}},R=r.frame;return r.graph.addPass({name:"shadow",writes:[],reads:[],run(){let t=R.u32,i=R.desc,l=R.base,x=R.ring;if(t[w(i,108)]===0)return;let F=t[w(i,44)],te=l+t[w(i,40)],re=l+t[w(i,48)],ae=l+t[w(i,56)];for(let y=0;y<F;y++){let L=te+y*16>>>2;if(t[L]!==le)continue;a.bindFramebuffer(X),a.viewport(0,0,n.tile,n.tile),a.depth(!0),a.depthMask(!0),a.blend(!1),a.cull(!1),a.depthFunc(e.LESS),a.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),a.useProgram(P),a.bindTexture0(r.instanceTex),a.bindTextureUnit(N,u);let G=t[L+1],ne=G+t[L+2];for(let I=G;I<ne;I++){let T=re+I*48>>>2,q=t[T+6],O=t[T+7];a.viewport(q&65535,q>>>16,O&65535,O>>>16),a.bindRange(0,x,(t[T+5]>>>8&255)*b,256);let W=t[T],ie=W+t[T+1];for(let k=W;k<ie;k++){let _=ae+k*32>>>2,p=t[_];if(a.useProgram(g[p]),C[p]){let v=t[_+1];a.bindTextureUnit(Y,r.matTex[v][0],r.matSmp[v]??null)}let $=t[_+3];$!==se&&a.bindRange(1,x,$*b,oe);let H=S[p];if(H){let v=t[_+4];v!==E[p]&&(e.uniform1ui(H,v),E[p]=v)}let j=t[_+5];if(B[p]!==void 0){a.bindVertexArray(r.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,B[p],j);continue}let A=r.meshes[t[_+2]];a.bindVertexArray(A.vao),e.drawElementsInstanced(e.TRIANGLES,A.count,A.type,0,j)}}}a.bindTextureUnit(Z,m),a.bindRange(J,x,ce*b,2*b),c?.glBind(x)}},"main"),{...ee,addCaster(t){if(!("vs"in t))return;let i=r.compile(t.vs.replace("GLSL_STRUCTS",r.structs),t.fs,l=>{e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Frame"),0),e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Draw"),1),e.useProgram(l),e.uniform1i(e.getUniformLocation(l,"u_meshes"),2),t.material&&e.uniform1i(e.getUniformLocation(l,"t_base"),Y),t.setup(l),a.invalidate(),(t.cls&524288)!==0&&(S[t.p]=e.getUniformLocation(l,"u_first"))});r.setPipeline(t.p,i,{cull:!1,blend:!1,depthWrite:!0},t.cls),g[t.p]=i,C[t.p]=t.material,t.cls>>>20&&(B[t.p]=t.cls>>>20),(t.cls&524288)!==0&&(E[t.p]=-1)}}}function De(r){be(r.render,r.options?.shadow);let n=r.render.ext?.shadow;n&&r.report?.("render-shadow.atlas",{side:n.atlas,indexBytes:n.indexBytes})}function be(r,n){let o=r.seam;if(!o||!r.ext||r.ext.shadow)return;let s=we(o.kind==="webgpu",n),c=r.ext.shadow=o.kind==="webgpu"?null(o,s,r.ext.anim,r.ext.crowd,r.ext.lightShadows):Re(o,s,r.ext.anim,r.ext.crowd,r.ext.lightShadows);(r.ext.targets??=[])[6]={get cap(){return c.indexBytes},unit:4,dstUnit:V,block:V,upload:(e,a,h,f,m)=>c.upload(a,h,f,m.u8,m.u32)}}export{be as attachShadowGpu,De as installWorker};
