var k={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},Ce={size:32,align:16,pos:0,scale:12,rot:16},p={size:32,align:4,pipeline:0,material:4,mesh:8,uniformSlot:12,firstInstance:16,instanceCount:20,indirectSlot:24,flags:28},Fe={size:288,align:16,lightViewProj:0,params:256,texel:272},me={size:32,align:16,dequantScale:0,dequantOffset:16},w={size:128,align:4,drawAbi:0,flags:2,frameIndex:4,simTick:8,alpha:12,arenaBase:16,arenaUsed:20,clearRgba:24,resourceEpoch:28,uploadsOff:32,uploadCount:36,passesOff:40,passCount:44,segmentsOff:48,segmentCount:52,drawsOff:56,drawCount:60,updatesOff:64,updateCount:68,auxUpdatesOff:72,auxUpdateCount:76,ringOff:80,ringSlots:84,dynRangesOff:88,dynRangeCount:92,indirectOff:96,indirectCount:100,lightingSlot:104,shadowSlot:108,reserved:112},we={size:16,align:4,passId:0,firstSegment:4,segmentCount:8,flags:12},xe={size:48,align:4,firstDraw:0,drawCount:4,hashLo:8,hashHi:12,flags:16,stencilRef:20,view:21,reserved16:22,scissor:24,blendConstant:32,reserved:36},re={Main:1,Shadow:2,Text:3},U=256,Te=48,Ee=4294967295,u=1024,He=re.Main,_e=re.Shadow,Ve=re.Text,ye=3,Le=48,Oe=256,x=(r,s)=>r+s>>>2,$e=u*Ce.size,je=u*4,Ke=Oe*Le,Ge=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,Re=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,Me=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,R=2048,Ue=(1-4/R).toFixed(6),Ie=`${Re}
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
  let t = load_xf(casters[dh.instance_base + ii]);
  let m = meshes[dh.user0];
  let local = (m.dequant_offset.xyz + pos.xyz * m.dequant_scale.xyz) * t.scale;
  var p = frame.view_proj * vec4(qrot(t.rot, local) + t.pos, 1.0);
  p.z = max(p.z, 0.0); // a caster nearer the light than the cascade's near plane still casts
  return p;
}
`,Ae=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // DrawHeader: x = instance_base, z = mesh gpu_id
uniform sampler2D u_instances;
uniform highp usampler2D u_index;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos; // unorm16x4

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }

void main() {
  INSTANCE_ROW
  ivec2 tc = ivec2((ii % ${u}) * 2, ii / ${u});
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = max(gl_Position.z, 0.0) * 2.0 - gl_Position.w;
}`,Ne=Re,ke=1024,pe=`#version 300 es
precision highp float;
void main() {}`,Se={decl:`${Ge}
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
    if (e < ${Ue} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.y;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z - shadow.params.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},Be={decl:`precision highp sampler2DShadow;
${Me}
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
    if (e < ${Ue} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.y;
      float s = texture(t_shadow, vec3(uv, clip.z - shadow.params.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`},K=17,Q=22,ge=11,he=12,ve=3,be=4,Pe=(r,s)=>s*Math.ceil((r.caps.maxRenderSlots+r.caps.streamRows)/u)*u;function Xe(r,s){let e=r.device,i=GPUShaderStage.VERTEX,S=GPUShaderStage.FRAGMENT,T=2*R,h="depth32float",F=e.createTexture({size:[T,T],format:h,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),d=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),E=Pe(r,4)*4,L=e.createBuffer({size:E,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),c=e.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:i,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:k.size}},{binding:1,visibility:i,buffer:{type:"read-only-storage"}},{binding:2,visibility:i,buffer:{type:"read-only-storage"}},{binding:4,visibility:i,buffer:{type:"read-only-storage"}}]}),t=e.createBindGroup({layout:c,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:k.size}},{binding:1,resource:{buffer:r.instances}},{binding:2,resource:{buffer:L}},{binding:4,resource:{buffer:r.meshTable(),size:r.caps.maxMeshes*me.size}}]}),o=e.createBindGroup({layout:r.emptyBgl,entries:[]}),_=e.createBindGroup({layout:r.drawBgl,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:Te}}]}),B=e.createShaderModule({code:r.structs+Ie,label:"shadow-caster"}),P=e.createRenderPipeline({label:"shadow-caster",layout:e.createPipelineLayout({bindGroupLayouts:[c,r.emptyBgl,r.drawBgl]}),vertex:{module:B,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:h,depthWriteEnabled:!0,depthCompare:"less"}});r.setPipeline(K,P,t,1,!1);let X=[],q=[],W=[],z=[],y=(a,l,n,m,g)=>{X[a]=l,q[a]=n,W[a]=m,z[a]=g};y(K,P,t,[0],!1);let D=null,O=null;if(s){let a=e.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:i,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:k.size}},{binding:4,visibility:i,buffer:{type:"read-only-storage"}},s.bglEntry()]});O=e.createBindGroup({layout:a,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:k.size}},{binding:4,resource:{buffer:r.meshTable(),size:r.caps.maxMeshes*me.size}},s.bindEntry()]});let l=e.createShaderModule({code:r.structs+Ne+s.stages.casterWgsl,label:"shadow-caster-skinned"});D=e.createRenderPipeline({label:"shadow-caster-skinned",layout:e.createPipelineLayout({bindGroupLayouts:[a,r.emptyBgl,r.drawBgl]}),vertex:{module:l,entryPoint:s.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},s.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:h,depthWriteEnabled:!0,depthCompare:"less"}}),r.setPipeline(Q,D,O,2,!1),y(Q,D,O,[0,3],!1)}let G={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:F,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},v=new Uint32Array(1),M=new Uint32Array(1);return r.graph.addPass({name:"shadow",writes:[],reads:[],encode(a){let l=r.frame,n=l.u32,m=l.base,g=n[x(l.desc,w.passCount)],H=m+n[x(l.desc,w.passesOff)],V=m+n[x(l.desc,w.segmentsOff)],I=m+n[x(l.desc,w.drawsOff)];for(let Y=0;Y<g;Y++){let J=H+Y*we.size>>>2;if(n[J]!==_e)continue;let f=a.beginRenderPass(G);f.setBindGroup(1,o);let $=-1,te=n[J+1],ze=te+n[J+2];for(let Z=te;Z<ze;Z++){let A=V+Z*xe.size>>>2,ie=n[A+6],ae=n[A+7],se=ie&65535,ne=ie>>>16,oe=ae&65535,le=ae>>>16;f.setViewport(se,ne,oe,le,0,1),f.setScissorRect(se,ne,oe,le),v[0]=(n[A+5]>>>8&255)*U;let de=-1,ce=n[A],De=ce+n[A+1];for(let ee=ce;ee<De;ee++){let N=I+ee*p.size>>>2,C=n[N];if(C!==de&&(de=C,f.setPipeline(X[C]),f.setBindGroup(0,q[C],v,0,1)),z[C]){let b=n[N+(p.material>>>2)];b!==$&&(f.setBindGroup(1,r.matBinds[b]),$=b)}else $!==-1&&(f.setBindGroup(1,o),$=-1);let fe=n[N+(p.uniformSlot>>>2)];M[0]=fe===Ee?0:fe*U,f.setBindGroup(2,_,M,0,1);let j=r.meshes[n[N+(p.mesh>>>2)]],ue=W[C];for(let b=0;b<ue.length;b++)f.setVertexBuffer(b,j.vb[ue[b]]);f.setIndexBuffer(j.ib,j.format),f.drawIndexed(j.count,n[N+(p.instanceCount>>>2)],0,0,0)}}f.end()}}},"main"),{wgsl:Se,glsl:Be,indexBytes:E,atlas:T,bglEntries:()=>[{binding:9,visibility:S,texture:{sampleType:"depth"}},{binding:10,visibility:S,sampler:{type:"comparison"}},{binding:11,visibility:S,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:F},{binding:10,resource:d},{binding:11,resource:{buffer:r.ring,offset:ye*U,size:Fe.size}}],upload(a,l,n,m){e.queue.writeBuffer(L,a,m,l,n)},glProgram(){},glFrame(){},addCaster(a){if(!("desc"in a))return;let l=e.createRenderPipeline({...a.desc,primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:h,depthWriteEnabled:!0,depthCompare:"less"}});r.setPipeline(a.p,l,a.bind,a.vb.length,a.material),y(a.p,l,a.bind,a.vb,a.material)}}}function qe(r,s){let e=r.gl,i=r.st,S=Pe(r,1)/u,T=e.createTexture();i.bindTexture0(T),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,R,R),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let h=e.createTexture();i.bindTexture0(h),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,u,S),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let F=e.createFramebuffer();if(i.bindFramebuffer(F),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,T,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");i.bindFramebuffer(null);let d=r.compile(Ae.replace("GLSL_STRUCTS",r.structs).replace("INSTANCE_ROW",r.rows[1]),pe);e.uniformBlockBinding(d,e.getUniformBlockIndex(d,"Frame"),0),e.uniformBlockBinding(d,e.getUniformBlockIndex(d,"Draw"),1),e.useProgram(d),e.uniform1i(e.getUniformLocation(d,"u_instances"),0),e.uniform1i(e.getUniformLocation(d,"u_index"),he),e.uniform1i(e.getUniformLocation(d,"u_meshes"),2),r.setPipeline(K,d,{cull:!1,blend:!1,depthWrite:!0});let E=[],L=[];E[K]=d;let c=null;return s&&(c=r.compile(s.stages.casterGlslVs.replace(/MESH_ROW/g,String(ke)).replace("GLSL_STRUCTS",r.structs),pe),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.useProgram(c),e.uniform1i(e.getUniformLocation(c,"u_meshes"),2),s.glProgram(c),r.setPipeline(Q,c,{cull:!1,blend:!1,depthWrite:!0}),E[Q]=c),r.meshTable(),i.invalidate(),{wgsl:Se,glsl:Be,indexBytes:S*u*4,atlas:R,bglEntries:()=>[],bindEntries:()=>[],upload(t,o,_,B,P){i.bindTexture0(h),e.texSubImage2D(e.TEXTURE_2D,0,0,t/(u*4),u,Math.ceil(_/(u*4)),e.RED_INTEGER,e.UNSIGNED_INT,P,o>>>2)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),ve),e.uniform1i(e.getUniformLocation(t,"t_shadow"),ge)},glFrame(t,o,_,B){let P=t[x(o,w.passCount)],X=_+t[x(o,w.passesOff)],q=_+t[x(o,w.segmentsOff)],W=_+t[x(o,w.drawsOff)];for(let z=0;z<P;z++){let y=X+z*we.size>>>2;if(t[y]!==_e)continue;i.bindFramebuffer(F),i.viewport(0,0,R,R),i.depth(!0),i.depthMask(!0),i.blend(!1),i.cull(!1),e.clear(e.DEPTH_BUFFER_BIT),i.useProgram(d),i.bindTexture0(r.instanceTex),i.bindTextureUnit(he,h);let D=t[y+1],O=D+t[y+2];for(let G=D;G<O;G++){let v=q+G*xe.size>>>2,M=t[v+6],a=t[v+7];i.viewport(M&65535,M>>>16,a&65535,a>>>16),i.bindRange(0,B,(t[v+5]>>>8&255)*U,k.size);let l=t[v],n=l+t[v+1];for(let m=l;m<n;m++){let g=W+m*p.size>>>2,H=t[g];i.useProgram(E[H]),L[H]&&i.bindTextureUnit(be,r.matTex[t[g+(p.material>>>2)]][0]);let V=t[g+(p.uniformSlot>>>2)];V!==Ee&&i.bindRange(1,B,V*U,Te);let I=r.meshes[t[g+(p.mesh>>>2)]];i.bindVertexArray(I.vao),e.drawElementsInstanced(e.TRIANGLES,I.count,I.type,0,t[g+(p.instanceCount>>>2)])}}}i.bindTextureUnit(ge,T),i.bindRange(ve,B,ye*U,2*U)},addCaster(t){if(!("vs"in t))return;let o=r.compile(t.vs.replace("GLSL_STRUCTS",r.structs),t.fs);e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Frame"),0),e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Draw"),1),e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"u_meshes"),2),t.material&&e.uniform1i(e.getUniformLocation(o,"t_base"),be),t.setup(o),i.invalidate(),r.setPipeline(t.p,o,{cull:!1,blend:!1,depthWrite:!0}),E[t.p]=o,L[t.p]=t.material}}}function We(r){let s=r.seam;!s||!r.ext||r.ext.shadow||(r.ext.shadow=s.kind==="webgpu"?Xe(s,r.ext.anim):qe(s,r.ext.anim))}function Qe(r){We(r.render);let s=r.render.ext?.shadow;s&&r.report?.("render-shadow.atlas",{side:s.atlas,indexBytes:s.indexBytes})}export{Qe as installWorker};
