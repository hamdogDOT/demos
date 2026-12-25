var U=256,oe=64,le=4294967295,d=1024;var ce=2;var se=3,de=48,me=256,Ue=1<<20,w=(i,r)=>i+r>>>2,be=d*32,V=d*4,Se=me*de;function ue(i,r,o,l,s,e,n,_,f=4){let m=Math.max(1,Math.floor(262144/(o*f*4)));for(let u=0;u<l;u+=m)i.texSubImage2D(i.TEXTURE_2D,0,0,r+u,o,Math.min(m,l-u),s,e,n,_+u*o*f)}var fe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,pe=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,_e=2048,X=(1-4/_e).toFixed(6),he=(i,r)=>({decl:i.decl,fn:i.fn.replace(X,(1-4/r).toFixed(6))}),Ee={decl:`${fe}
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
    if (e < ${X} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},Te={decl:`precision highp sampler2DShadow;
${pe}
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
    if (e < ${X} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`},xe=`#version 300 es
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
}`,N=`#version 300 es
precision highp float;
void main() {}`;function ge(i,r){let[o,l]=(r??"4,2048").split(",").map(Number),s=i?o:1;return{cascades:s,tile:l,across:s>1?2*l:l,down:s>2?2*l:l}}var b=17,K=22,Q=40,we=(i,r)=>r*Math.ceil((i.caps.maxRenderSlots+i.caps.streamRows)/d)*d,Z=11,M=12,J=3,Y=4;function ve(i,r,o,l,s){let e=i.gl,n=i.st,_=s?.rows??0,f=we(i,s?2:1)/d,m=e.createTexture();n.bindTexture0(m),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,r.across,r.down+_),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let u=e.createTexture();n.bindTexture0(u),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,d,f),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let C=e.createFramebuffer();if(n.bindFramebuffer(C),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,m,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");n.bindFramebuffer(null);let T=[],z=[],S=[],v=[],B=[],P=i.compile(xe.replace("GLSL_STRUCTS",i.structs).replace("INSTANCE_ROW",i.rows[1].replace("dh.x","u_first")),N,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_instances"),0),e.uniform1i(e.getUniformLocation(t,"u_index"),M),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),S[b]=e.getUniformLocation(t,"u_first")});i.setPipeline(b,P,{cull:!1,blend:!1,depthWrite:!0},672551),T[b]=P,v[b]=-1;let D=null;if(o&&(D=i.compile(o.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",i.structs),N,t=>{e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Frame"),0),e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Draw"),1),e.useProgram(t),e.uniform1i(e.getUniformLocation(t,"u_meshes"),2),o.glProgram(t)}),i.setPipeline(K,D,{cull:!1,blend:!1,depthWrite:!0},21287),T[K]=D,l)){let t=i.compile(l.stages.casterGlslVs.replace(/MESH_ROW/g,String(1024)).replace("GLSL_STRUCTS",i.structs),N,a=>{e.uniformBlockBinding(a,e.getUniformBlockIndex(a,"Frame"),0),e.uniformBlockBinding(a,e.getUniformBlockIndex(a,"Draw"),1),e.useProgram(a),e.uniform1i(e.getUniformLocation(a,"u_meshes"),2),l.glProgram(a)});i.setPipeline(Q,t,{cull:!1,blend:!1,depthWrite:!0},90919),T[Q]=t}i.meshTable(),n.invalidate();let ee={wgsl:Ee,glsl:he(Te,r.tile),indexBytes:f*d*4,atlas:r.across,rows:_,indexUnit:M,bglEntries:()=>[],bindEntries:()=>[],upload(t,a,c,x,L){n.bindTexture0(u),ue(e,t/(d*4),d,Math.ceil(c/(d*4)),e.RED_INTEGER,e.UNSIGNED_INT,L,a>>>2,1)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),J),e.uniform1i(e.getUniformLocation(t,"t_shadow"),Z)}},R=i.frame;return i.graph.addPass({name:"shadow",writes:[],reads:[],run(){let t=R.u32,a=R.desc,c=R.base,x=R.ring;if(t[w(a,108)]===0)return;let L=t[w(a,44)],te=c+t[w(a,40)],ie=c+t[w(a,48)],ne=c+t[w(a,56)];for(let F=0;F<L;F++){let I=te+F*16>>>2;if(t[I]!==ce)continue;n.bindFramebuffer(C),n.viewport(0,0,r.tile,r.tile),n.depth(!0),n.depthMask(!0),n.blend(!1),n.cull(!1),n.depthFunc(e.LESS),n.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),n.useProgram(P),n.bindTexture0(i.instanceTex),n.bindTextureUnit(M,u);let G=t[I+1],re=G+t[I+2];for(let k=G;k<re;k++){let g=ie+k*48>>>2,O=t[g+6],W=t[g+7];n.viewport(O&65535,O>>>16,W&65535,W>>>16),n.bindRange(0,x,(t[g+5]>>>8&255)*U,256);let $=t[g],ae=$+t[g+1];for(let y=$;y<ae;y++){let h=ne+y*32>>>2,p=t[h];if(n.useProgram(T[p]),z[p]){let E=t[h+1];n.bindTextureUnit(Y,i.matTex[E][0],i.matSmp[E]??null)}let q=t[h+3];q!==le&&n.bindRange(1,x,q*U,oe);let H=S[p];if(H){let E=t[h+4];E!==v[p]&&(e.uniform1ui(H,E),v[p]=E)}let j=t[h+5];if(B[p]!==void 0){n.bindVertexArray(i.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,B[p],j);continue}let A=i.meshes[t[h+2]];n.bindVertexArray(A.vao),e.drawElementsInstanced(e.TRIANGLES,A.count,A.type,0,j)}}}n.bindTextureUnit(Z,m),n.bindRange(J,x,se*U,2*U),s?.glBind(x)}},"main"),{...ee,addCaster(t){if(!("vs"in t))return;let a=i.compile(t.vs.replace("GLSL_STRUCTS",i.structs),t.fs,c=>{e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.useProgram(c),e.uniform1i(e.getUniformLocation(c,"u_meshes"),2),t.material&&e.uniform1i(e.getUniformLocation(c,"t_base"),Y),t.setup(c),n.invalidate(),(t.cls&524288)!==0&&(S[t.p]=e.getUniformLocation(c,"u_first"))});i.setPipeline(t.p,a,{cull:!1,blend:!1,depthWrite:!0},t.cls),T[t.p]=a,z[t.p]=t.material,t.cls>>>20&&(B[t.p]=t.cls>>>20),(t.cls&524288)!==0&&(v[t.p]=-1)}}}function Be(i){Re(i.render,i.options?.shadow);let r=i.render.ext?.shadow;r&&i.report?.("render-shadow.atlas",{side:r.atlas,indexBytes:r.indexBytes})}function Re(i,r){let o=i.seam;if(!o||!i.ext||i.ext.shadow)return;let l=ge(o.kind==="webgpu",r),s=i.ext.shadow=o.kind==="webgpu"?null(o,l,i.ext.anim,i.ext.crowd,i.ext.lightShadows):ve(o,l,i.ext.anim,i.ext.crowd,i.ext.lightShadows);(i.ext.targets??=[])[6]={get cap(){return s.indexBytes},unit:4,dstUnit:V,block:V,upload:(e,n,_,f,m)=>s.upload(n,_,f,m.u8,m.u32)}}export{Re as attachShadowGpu,Be as installWorker};
