function ie(r,a,n,l,s,e,i,p,u=4){let d=Math.max(1,Math.floor(262144/(n*u*4)));for(let m=0;m<l;m+=d)r.texSubImage2D(r.TEXTURE_2D,0,0,a+m,n,Math.min(d,l-m),s,e,i,p+m*n*u)}var ae=4294967295,w=(r,a)=>r+a>>>2,oe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,ne=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,le=2048,N=(1-4/le).toFixed(6),ce=(r,a)=>({decl:r.decl,fn:r.fn.replace(N,(1-4/a).toFixed(6))}),se={decl:`${oe}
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
    if (e < ${N} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},de={decl:`precision highp sampler2DShadow;
${ne}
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
    if (e < ${N} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`},me=`#version 300 es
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
  ivec2 tc = ivec2((ii % 1024) * 2, ii / 1024);
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,y=`#version 300 es
precision highp float;
void main() {}`;function ue(r,a){let[n,l]=(a??"4,2048").split(",").map(Number),s=r?n:1;return{cascades:s,tile:l,across:s>1?2*l:l,down:s>2?2*l:l}}var R=17,q=22,V=40,fe=(r,a)=>a*Math.ceil((r.caps.maxRenderSlots+r.caps.streamRows)/1024)*1024,j=11,A=12,Q=3,Z=4;function pe(r,a,n,l,s){let e=r.gl,i=r.st,p=s?.rows??0,u=fe(r,s?2:1)/1024,d=e.createTexture();i.bindTexture0(d),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,a.across,a.down+p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let m=e.createTexture();i.bindTexture0(m),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,1024,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let M=e.createFramebuffer();if(i.bindFramebuffer(M),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,d,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");i.bindFramebuffer(null);let E=[],X=[],U=[],g=[],b=[],S=r.compile(me.replace("GLSL_STRUCTS",r.structs).replace("INSTANCE_ROW",r.rows[1].replace("dh.x","u_first")),y,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_instances"),0),e.uniform1i(e.getUniformLocation(t,"u_index"),A),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),U[R]=e.getUniformLocation(t,"u_first")});r.setPipeline(R,S,{cull:!1,blend:!1,depthWrite:!0},672551),E[R]=S,g[R]=-1;let B=null;if(n&&(B=r.compile(n.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",r.structs),y,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),n.glProgram(t)}),r.setPipeline(q,B,{cull:!1,blend:!1,depthWrite:!0},21287),E[q]=B,l)){let t=r.compile(l.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",r.structs),y,o=>{e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Frame"),0),e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Draw"),1),e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"u_meshes"),2),l.glProgram(o)});r.setPipeline(V,t,{cull:!1,blend:!1,depthWrite:!0},90919),E[V]=t}r.meshTable(),i.invalidate();let J={wgsl:se,glsl:ce(de,a.tile),indexBytes:u*1024*4,atlas:a.across,rows:p,indexUnit:A,bglEntries:()=>[],bindEntries:()=>[],upload(t,o,c,T,P){i.bindTexture0(m),ie(e,t/(1024*4),1024,Math.ceil(c/(1024*4)),e.RED_INTEGER,e.UNSIGNED_INT,P,o>>>2,1)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),Q),e.uniform1i(e.getUniformLocation(t,"t_shadow"),j)}},v=r.frame;return r.graph.addPass({name:"shadow",writes:[],reads:[],run(){let t=v.u32,o=v.desc,c=v.base,T=v.ring;if(t[w(o,60)]===0)return;let P=t[w(o,24)],K=c+t[w(o,20)],Y=c+t[w(o,28)],ee=c+t[w(o,36)];for(let D=0;D<P;D++){let F=K+D*12>>>2;if(t[F+0]!==2)continue;i.bindFramebuffer(M),i.viewport(0,0,a.tile,a.tile),i.depth(!0),i.depthMask(!0),i.blend(!1),i.cull(!1),i.depthFunc(e.LESS),i.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),i.useProgram(S),i.bindTexture0(r.instanceTex),i.bindTextureUnit(A,m);let C=t[F+1],te=C+t[F+2];for(let L=C;L<te;L++){let x=Y+L*32>>>2,G=t[x+6],z=t[x+7];i.viewport(G&65535,G>>>16,z&65535,z>>>16),i.bindRange(0,T,t[x+5]*256,256);let O=t[x+0],re=O+t[x+1];for(let I=O;I<re;I++){let _=ee+I*32>>>2,f=t[_+0];if(i.useProgram(E[f]),X[f]){let h=t[_+1];i.bindTextureUnit(Z,r.matTex[h][0],r.matSmp[h]??null)}let W=t[_+3];W!==ae&&i.bindRange(1,T,W*256,64);let H=U[f];if(H){let h=t[_+4];h!==g[f]&&(e.uniform1ui(H,h),g[f]=h)}let $=t[_+5];if(b[f]!==void 0){i.bindVertexArray(r.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,b[f],$);continue}let k=r.meshes[t[_+2]];i.bindVertexArray(k.vao),e.drawElementsInstanced(e.TRIANGLES,k.count,k.type,0,$)}}}i.bindTextureUnit(j,d),i.bindRange(Q,T,3*256,2*256),s?.glBind(T)}},"main"),{...J,addCaster(t){if(!("vs"in t))return;let o=r.compile(t.vs.replace("GLSL_STRUCTS",r.structs),t.fs,c=>{e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.useProgram(c),e.uniform1i(e.getUniformLocation(c,"u_meshes"),2),t.material&&e.uniform1i(e.getUniformLocation(c,"t_base"),Z),t.setup(c),i.invalidate(),(t.cls&524288)!==0&&(U[t.p]=e.getUniformLocation(c,"u_first"))});r.setPipeline(t.p,o,{cull:!1,blend:!1,depthWrite:!0},t.cls),E[t.p]=o,X[t.p]=t.material,t.cls>>>20&&(b[t.p]=t.cls>>>20),(t.cls&524288)!==0&&(g[t.p]=-1)}}}function he(r){_e(r.render,r.options?.shadow);let a=r.render.ext?.shadow;a&&r.report?.("render-shadow.atlas",{side:a.atlas,indexBytes:a.indexBytes})}function _e(r,a){let n=r.seam;if(!n||!r.ext||r.ext.shadow)return;let l=ue(n.kind==="webgpu",a),s=r.ext.shadow=n.kind==="webgpu"?null(n,l,r.ext.anim,r.ext.crowd,r.ext.lightShadows):pe(n,l,r.ext.anim,r.ext.crowd,r.ext.lightShadows);(r.ext.targets??=[])[6]={get cap(){return s.indexBytes},unit:4,dstUnit:1024*4,block:1024*4,upload:(e,i,p,u,d)=>s.upload(i,p,u,d.u8,d.u32)}}var Ee=1261114410;export{Ee as abi,_e as attachShadowGpu,he as installWorker};
