function ze(t,a,o,d,u,e,r,v,x=4){let f=Math.max(1,Math.floor(262144/(o*x*4)));for(let h=0;h<d;h+=f)t.texSubImage2D(t.TEXTURE_2D,0,0,a+h,o,Math.min(f,d-h),u,e,r,v+h*o*x)}var M=256,Be=64,Re=4294967295,w=1024;var Ue=2;var Se=3,ke=48,Ae=256,je=1<<20,B=(t,a)=>t+a>>>2,He=w*32,ve=w*4,Je=Ae*ke,Ie=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,Pe=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,Ne=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,Ce=2048,de=(1-4/Ce).toFixed(6),Xe=`${Pe}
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
`,Oe=`#version 300 es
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
  ivec2 tc = ivec2((ii % ${w}) * 2, ii / ${w});
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,xe=Pe,Ee=1024,oe=`#version 300 es
precision highp float;
void main() {}`,Le=(t,a)=>({decl:t.decl,fn:t.fn.replace(de,(1-4/a).toFixed(6))}),De={decl:`${Ie}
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
    if (e < ${de} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},Ge={decl:`precision highp sampler2DShadow;
${Ne}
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
    if (e < ${de} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`};function We(t,a){let[o,d]=(a??"4,2048").split(",").map(Number),u=t?o:1;return{cascades:u,tile:d,across:u>1?2*d:d,down:u>2?2*d:d}}var O=17,K=22,ee=40,_e=11,le=12,Te=3,ye=4,Fe=(t,a)=>a*Math.ceil((t.caps.maxRenderSlots+t.caps.streamRows)/w)*w;function qe(t,a,o,d,u){let e=t.device,r=GPUShaderStage.VERTEX,v=GPUShaderStage.FRAGMENT,x=u?.rows??0,f="depth32float",h=e.createTexture({size:[a.across,a.down+x],format:f,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),Q=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),m=Fe(t,a.cascades+(u?1:0))*4,_=e.createBuffer({size:m,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),W=e.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:r,buffer:{type:"read-only-storage"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}}]}),z=e.createBindGroup({layout:W,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:1,resource:{buffer:t.instances}},{binding:2,resource:{buffer:_}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}}]}),L=e.createBindGroup({layout:t.emptyBgl,entries:[]}),b=e.createBindGroup({layout:t.drawBgl,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:Be}}]}),te=e.createShaderModule({code:t.structs+Xe,label:"shadow-caster"}),D=e.createRenderPipeline({label:"shadow-caster",layout:e.createPipelineLayout({bindGroupLayouts:[W,t.emptyBgl,t.drawBgl]}),vertex:{module:te,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(O,D,z,1,!1,672551);let i=[],l=[],R=[],U=[],k=[],A=(s,c,n,g,S,T)=>{i[s]=c,l[s]=n,R[s]=g,U[s]=S,k[s]=(T&524288)!==0};A(O,D,z,[0],!1,672551);let q=null,V=null;if(o){let s=e.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},o.bglEntry()]});V=e.createBindGroup({layout:s,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}},o.bindEntry()]});let c=e.createShaderModule({code:t.structs+xe+o.stages.casterWgsl,label:"shadow-caster-skinned"});if(q=e.createRenderPipeline({label:"shadow-caster-skinned",layout:e.createPipelineLayout({bindGroupLayouts:[s,t.emptyBgl,t.drawBgl]}),vertex:{module:c,entryPoint:o.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},o.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}}),t.setPipeline(K,q,V,2,!1,21287),A(K,q,V,[0,3],!1,21287),d){let n=e.createBindGroupLayout({label:"frame-shadow-crowd",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},...d.bglEntries()]}),g=e.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}},...d.bindEntries()]}),S=e.createShaderModule({code:t.structs+xe+d.stages.casterWgsl,label:"shadow-caster-crowd"}),T=e.createRenderPipeline({label:"shadow-caster-crowd",layout:e.createPipelineLayout({bindGroupLayouts:[n,t.emptyBgl,t.drawBgl]}),vertex:{module:S,entryPoint:d.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},o.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(ee,T,g,2,!1,90919),A(ee,T,g,[0,3],!1,90919)}}let $={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:h,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},I=new Uint32Array(1),j=new Uint32Array(1);return t.graph.addPass({name:"shadow",writes:[],reads:[],encode(s){let c=t.frame,n=c.u32,g=c.base,S=n[B(c.desc,44)],T=g+n[B(c.desc,40)],ie=g+n[B(c.desc,48)],H=g+n[B(c.desc,56)];for(let E=0;E<S;E++){let y=T+E*16>>>2;if(n[y]!==Ue)continue;let p=s.beginRenderPass($);p.setBindGroup(1,L);let G=-1,N=n[y+1],P=N+n[y+2];for(let re=N;re<P;re++){let J=ie+re*48>>>2,ce=n[J+6],ue=n[J+7],fe=ce&65535,me=ce>>>16,pe=ue&65535,ge=ue>>>16;p.setViewport(fe,me,pe,ge,0,1),p.setScissorRect(fe,me,pe,ge),I[0]=(n[J+5]>>>8&255)*M;let he=-1,ne=-1,be=n[J],Me=be+n[J+1];for(let ae=be;ae<Me;ae++){let C=H+ae*32>>>2,F=n[C];if(F!==he&&(he=F,ne=-1,p.setPipeline(i[F]),p.setBindGroup(0,l[F],I,0,1)),U[F]){let X=n[C+1];X!==G&&(p.setBindGroup(1,t.matBinds[X]),G=X)}else G!==-1&&(p.setBindGroup(1,L),G=-1);let we=n[C+3];j[0]=we===Re?0:we*M,p.setBindGroup(2,b,j,0,1);let se=n[C+2],Y=t.meshes[se];if(se!==ne){let X=R[F];for(let Z=0;Z<X.length;Z++)p.setVertexBuffer(Z,Y.vb[X[Z]]);p.setIndexBuffer(Y.ib,Y.format),ne=se}p.drawIndexed(Y.count,n[C+5],0,0,k[F]?n[C+4]:0)}}p.end()}}},"main"),{wgsl:Le(De,a.tile),glsl:Ge,indexBytes:m,atlas:a.across,rows:x,bglEntries:()=>[{binding:9,visibility:v,texture:{sampleType:"depth"}},{binding:10,visibility:v,sampler:{type:"comparison"}},{binding:11,visibility:v,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:h},{binding:10,resource:Q},{binding:11,resource:{buffer:t.ring,offset:Se*M,size:288}}],upload(s,c,n,g){e.queue.writeBuffer(_,s,g,c,n)},casterList:()=>_,glProgram(){},addCaster(s){if(!("desc"in s))return;let c=e.createRenderPipeline({...s.desc,primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(s.p,c,s.bind,s.vb.length,s.material,s.cls),A(s.p,c,s.bind,s.vb,s.material,s.cls)}}}function Ve(t,a,o,d,u){let e=t.gl,r=t.st,v=u?.rows??0,x=Fe(t,u?2:1)/w,f=e.createTexture();r.bindTexture0(f),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,a.across,a.down+v),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let h=e.createTexture();r.bindTexture0(h),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,w,x),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let Q=e.createFramebuffer();if(r.bindFramebuffer(Q),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,f,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");r.bindFramebuffer(null);let m=t.compile(Oe.replace("GLSL_STRUCTS",t.structs).replace("INSTANCE_ROW",t.rows[1].replace("dh.x","u_first")),oe);e.uniformBlockBinding(m,e.getUniformBlockIndex(m,"Frame"),0),e.uniformBlockBinding(m,e.getUniformBlockIndex(m,"Draw"),1),e.useProgram(m),e.uniform1i(e.getUniformLocation(m,"u_instances"),0),e.uniform1i(e.getUniformLocation(m,"u_index"),le),e.uniform1i(e.getUniformLocation(m,"u_meshes"),2),t.setPipeline(O,m,{cull:!1,blend:!1,depthWrite:!0},672551);let _=[],W=[],z=[],L=[];_[O]=m,z[O]=e.getUniformLocation(m,"u_first"),L[O]=-1;let b=null;if(o&&(b=t.compile(o.stages.casterGlslVs.replace(/MESH_ROW/g,String(Ee)).replace("GLSL_STRUCTS",t.structs),oe),e.uniformBlockBinding(b,e.getUniformBlockIndex(b,"Frame"),0),e.uniformBlockBinding(b,e.getUniformBlockIndex(b,"Draw"),1),e.useProgram(b),e.uniform1i(e.getUniformLocation(b,"u_meshes"),2),o.glProgram(b),t.setPipeline(K,b,{cull:!1,blend:!1,depthWrite:!0},21287),_[K]=b,d)){let i=t.compile(d.stages.casterGlslVs.replace(/MESH_ROW/g,String(Ee)).replace("GLSL_STRUCTS",t.structs),oe);e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Frame"),0),e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Draw"),1),e.useProgram(i),e.uniform1i(e.getUniformLocation(i,"u_meshes"),2),d.glProgram(i),t.setPipeline(ee,i,{cull:!1,blend:!1,depthWrite:!0},90919),_[ee]=i}t.meshTable(),r.invalidate();let te={wgsl:De,glsl:Le(Ge,a.tile),indexBytes:x*w*4,atlas:a.across,rows:v,indexUnit:le,bglEntries:()=>[],bindEntries:()=>[],upload(i,l,R,U,k){r.bindTexture0(h),ze(e,i/(w*4),w,Math.ceil(R/(w*4)),e.RED_INTEGER,e.UNSIGNED_INT,k,l>>>2,1)},glProgram(i){e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Shadow"),Te),e.uniform1i(e.getUniformLocation(i,"t_shadow"),_e)}},D=t.frame;return t.graph.addPass({name:"shadow",writes:[],reads:[],run(){let i=D.u32,l=D.desc,R=D.base,U=D.ring;if(i[B(l,108)]===0)return;let k=i[B(l,44)],A=R+i[B(l,40)],q=R+i[B(l,48)],V=R+i[B(l,56)];for(let $=0;$<k;$++){let I=A+$*16>>>2;if(i[I]!==Ue)continue;r.bindFramebuffer(Q),r.viewport(0,0,a.tile,a.tile),r.depth(!0),r.depthMask(!0),r.blend(!1),r.cull(!1),r.depthFunc(e.LESS),r.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),r.useProgram(m),r.bindTexture0(t.instanceTex),r.bindTextureUnit(le,h);let j=i[I+1],s=j+i[I+2];for(let c=j;c<s;c++){let n=q+c*48>>>2,g=i[n+6],S=i[n+7];r.viewport(g&65535,g>>>16,S&65535,S>>>16),r.bindRange(0,U,(i[n+5]>>>8&255)*M,256);let T=i[n],ie=T+i[n+1];for(let H=T;H<ie;H++){let E=V+H*32>>>2,y=i[E];if(r.useProgram(_[y]),W[y]){let P=i[E+1];r.bindTextureUnit(ye,t.matTex[P][0],t.matSmp[P]??null)}let p=i[E+3];p!==Re&&r.bindRange(1,U,p*M,Be);let G=z[y];if(G){let P=i[E+4];P!==L[y]&&(e.uniform1ui(G,P),L[y]=P)}let N=t.meshes[i[E+2]];r.bindVertexArray(N.vao),e.drawElementsInstanced(e.TRIANGLES,N.count,N.type,0,i[E+5])}}}r.bindTextureUnit(_e,f),r.bindRange(Te,U,Se*M,2*M),u?.glBind(U)}},"main"),{...te,addCaster(i){if(!("vs"in i))return;let l=t.compile(i.vs.replace("GLSL_STRUCTS",t.structs),i.fs);e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Frame"),0),e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Draw"),1),e.useProgram(l),e.uniform1i(e.getUniformLocation(l,"u_meshes"),2),i.material&&e.uniform1i(e.getUniformLocation(l,"t_base"),ye),i.setup(l),r.invalidate(),t.setPipeline(i.p,l,{cull:!1,blend:!1,depthWrite:!0},i.cls),_[i.p]=l,W[i.p]=i.material,(i.cls&524288)!==0&&(z[i.p]=e.getUniformLocation(l,"u_first"),L[i.p]=-1)}}}function $e(t,a){let o=t.seam;if(!o||!t.ext||t.ext.shadow)return;let d=We(o.kind==="webgpu",a),u=t.ext.shadow=o.kind==="webgpu"?qe(o,d,t.ext.anim,t.ext.crowd,t.ext.lightShadows):Ve(o,d,t.ext.anim,t.ext.crowd,t.ext.lightShadows);(t.ext.targets??=[])[6]={get cap(){return u.indexBytes},unit:4,dstUnit:ve,block:ve,upload:(e,r,v,x,f)=>u.upload(r,v,x,f.u8,f.u32)}}function Qe(t){$e(t.render,t.options?.shadow);let a=t.render.ext?.shadow;a&&t.report?.("render-shadow.atlas",{side:a.atlas,indexBytes:a.indexBytes})}export{Qe as installWorker};
