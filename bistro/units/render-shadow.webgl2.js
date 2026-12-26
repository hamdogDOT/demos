function re(i,a,o,l,s,e,r,p,u=4){let d=Math.max(1,Math.floor(262144/(o*u*4)));for(let m=0;m<l;m+=d)i.texSubImage2D(i.TEXTURE_2D,0,0,a+m,o,Math.min(d,l-m),s,e,r,p+m*o*u)}var ae=4294967295,w=(i,a)=>i+a>>>2,ne=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,oe=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,le=2048,N=(1-4/le).toFixed(6),ce=(i,a)=>({decl:i.decl,fn:i.fn.replace(N,(1-4/a).toFixed(6))}),se={decl:`${ne}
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
${oe}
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
void main() {}`;function ue(i,a){let[o,l]=(a??"4,2048").split(",").map(Number),s=i?o:1;return{cascades:s,tile:l,across:s>1?2*l:l,down:s>2?2*l:l}}var R=17,q=22,V=40,fe=(i,a)=>a*Math.ceil((i.caps.maxRenderSlots+i.caps.streamRows)/1024)*1024,j=11,A=12,Q=3,Z=4;function pe(i,a,o,l,s){let e=i.gl,r=i.st,p=s?.rows??0,u=fe(i,s?2:1)/1024,d=e.createTexture();r.bindTexture0(d),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,a.across,a.down+p),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let m=e.createTexture();r.bindTexture0(m),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,1024,u),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let M=e.createFramebuffer();if(r.bindFramebuffer(M),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,d,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");r.bindFramebuffer(null);let E=[],X=[],U=[],g=[],b=[],S=i.compile(me.replace("GLSL_STRUCTS",i.structs).replace("INSTANCE_ROW",i.rows[1].replace("dh.x","u_first")),y,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_instances"),0),e.uniform1i(e.getUniformLocation(t,"u_index"),A),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),U[R]=e.getUniformLocation(t,"u_first")});i.setPipeline(R,S,{cull:!1,blend:!1,depthWrite:!0},672551),E[R]=S,g[R]=-1;let B=null;if(o&&(B=i.compile(o.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",i.structs),y,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),o.glProgram(t)}),i.setPipeline(q,B,{cull:!1,blend:!1,depthWrite:!0},21287),E[q]=B,l)){let t=i.compile(l.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",i.structs),y,n=>{e.uniformBlockBinding(n,e.getUniformBlockIndex(n,"Frame"),0),e.uniformBlockBinding(n,e.getUniformBlockIndex(n,"Draw"),1),e.useProgram(n),e.uniform1i(e.getUniformLocation(n,"u_meshes"),2),l.glProgram(n)});i.setPipeline(V,t,{cull:!1,blend:!1,depthWrite:!0},90919),E[V]=t}i.meshTable(),r.invalidate();let J={wgsl:se,glsl:ce(de,a.tile),indexBytes:u*1024*4,atlas:a.across,rows:p,indexUnit:A,bglEntries:()=>[],bindEntries:()=>[],upload(t,n,c,T,P){r.bindTexture0(m),re(e,t/(1024*4),1024,Math.ceil(c/(1024*4)),e.RED_INTEGER,e.UNSIGNED_INT,P,n>>>2,1)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),Q),e.uniform1i(e.getUniformLocation(t,"t_shadow"),j)}},v=i.frame;return i.graph.addPass({name:"shadow",writes:[],reads:[],run(){let t=v.u32,n=v.desc,c=v.base,T=v.ring;if(t[w(n,60)]===0)return;let P=t[w(n,24)],K=c+t[w(n,20)],Y=c+t[w(n,28)],ee=c+t[w(n,36)];for(let D=0;D<P;D++){let F=K+D*12>>>2;if(t[F+0]!==2)continue;r.bindFramebuffer(M),r.viewport(0,0,a.tile,a.tile),r.depth(!0),r.depthMask(!0),r.blend(!1),r.cull(!1),r.depthFunc(e.LESS),r.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),r.useProgram(S),r.bindTexture0(i.instanceTex),r.bindTextureUnit(A,m);let C=t[F+1],te=C+t[F+2];for(let L=C;L<te;L++){let x=Y+L*32>>>2,G=t[x+6],z=t[x+7];r.viewport(G&65535,G>>>16,z&65535,z>>>16),r.bindRange(0,T,t[x+5]*256,256);let O=t[x+0],ie=O+t[x+1];for(let k=O;k<ie;k++){let _=ee+k*32>>>2,f=t[_+0];if(r.useProgram(E[f]),X[f]){let h=t[_+1];r.bindTextureUnit(Z,i.matTex[h][0],i.matSmp[h]??null)}let W=t[_+3];W!==ae&&r.bindRange(1,T,W*256,64);let H=U[f];if(H){let h=t[_+4];h!==g[f]&&(e.uniform1ui(H,h),g[f]=h)}let $=t[_+5];if(b[f]!==void 0){r.bindVertexArray(i.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,b[f],$);continue}let I=i.meshes[t[_+2]];r.bindVertexArray(I.vao),e.drawElementsInstanced(e.TRIANGLES,I.count,I.type,0,$)}}}r.bindTextureUnit(j,d),r.bindRange(Q,T,3*256,2*256),s?.glBind(T)}},"main"),{...J,addCaster(t){if(!("vs"in t))return;let n=i.compile(t.vs.replace("GLSL_STRUCTS",i.structs),t.fs,c=>{e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.useProgram(c),e.uniform1i(e.getUniformLocation(c,"u_meshes"),2),t.material&&e.uniform1i(e.getUniformLocation(c,"t_base"),Z),t.setup(c),r.invalidate(),(t.cls&524288)!==0&&(U[t.p]=e.getUniformLocation(c,"u_first"))});i.setPipeline(t.p,n,{cull:!1,blend:!1,depthWrite:!0},t.cls),E[t.p]=n,X[t.p]=t.material,t.cls>>>20&&(b[t.p]=t.cls>>>20),(t.cls&524288)!==0&&(g[t.p]=-1)}}}function he(i){_e(i.render,i.options?.shadow);let a=i.render.ext?.shadow;a&&i.report?.("render-shadow.atlas",{side:a.atlas,indexBytes:a.indexBytes})}function _e(i,a){let o=i.seam;if(!o||!i.ext||i.ext.shadow)return;let l=ue(o.kind==="webgpu",a),s=i.ext.shadow=o.kind==="webgpu"?null(o,l,i.ext.anim,i.ext.crowd,i.ext.lightShadows):pe(o,l,i.ext.anim,i.ext.crowd,i.ext.lightShadows);(i.ext.targets??=[])[6]={get cap(){return s.indexBytes},unit:4,dstUnit:1024*4,block:1024*4,upload:(e,r,p,u,d)=>s.upload(r,p,u,d.u8,d.u32)}}var Ee=1261114410;export{Ee as abi,_e as attachShadowGpu,he as installWorker};
