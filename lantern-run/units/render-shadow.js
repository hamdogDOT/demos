var I={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},xe={size:32,align:16,pos:0,scale:12,rot:16},g={size:32,align:4,pipeline:0,material:4,mesh:8,uniformSlot:12,firstInstance:16,instanceCount:20,indirectSlot:24,flags:28},_e={size:288,align:16,lightViewProj:0,params:256,texel:272},ie={size:32,align:16,dequantScale:0,dequantOffset:16},h={size:128,align:4,drawAbi:0,flags:2,frameIndex:4,simTick:8,alpha:12,arenaBase:16,arenaUsed:20,clearRgba:24,resourceEpoch:28,uploadsOff:32,uploadCount:36,passesOff:40,passCount:44,segmentsOff:48,segmentCount:52,drawsOff:56,drawCount:60,updatesOff:64,updateCount:68,auxUpdatesOff:72,auxUpdateCount:76,ringOff:80,ringSlots:84,dynRangesOff:88,dynRangeCount:92,indirectOff:96,indirectCount:100,lightingSlot:104,shadowSlot:108,reserved:112},de={size:16,align:4,passId:0,firstSegment:4,segmentCount:8,flags:12},ce={size:48,align:4,firstDraw:0,drawCount:4,hashLo:8,hashHi:12,flags:16,stencilRef:20,view:21,reserved16:22,scissor:24,blendConstant:32,reserved:36},j={Main:1,Shadow:2,Text:3},y=256,fe=4294967295,c=1024,Le=j.Main,ue=j.Shadow,Ae=j.Text,me=3,ye=48,Re=256,v=(r,i)=>r+i>>>2,Ge=c*xe.size,Me=c*4,Ie=Re*ye,Ue=`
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

`,Se=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,x=2048,ge=(1-4/x).toFixed(6),ze=`${pe}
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
`,Be=`#version 300 es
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
  ivec2 tc = ivec2((ii % ${c}) * 2, ii / ${c});
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(world, 1.0);
  gl_Position.z = max(gl_Position.z, 0.0) * 2.0 - gl_Position.w;
}`,Pe=pe,De=1024,se=`#version 300 es
precision highp float;
void main() {}`,he={decl:`${Ue}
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
    if (e < ${ge} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.y;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z - shadow.params.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},ve={decl:`precision highp sampler2DShadow;
${Se}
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
    if (e < ${ge} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.y;
      float s = texture(t_shadow, vec3(uv, clip.z - shadow.params.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`},_=17,be=22,ne=11,oe=12,le=3,we=(r,i)=>i*Math.ceil((r.caps.maxRenderSlots+r.caps.streamRows)/c)*c;function Fe(r,i){let e=r.device,a=GPUShaderStage.VERTEX,R=GPUShaderStage.FRAGMENT,b=2*x,w="depth32float",P=e.createTexture({size:[b,b],format:w,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),o=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),l=we(r,4)*4,t=e.createBuffer({size:l,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),u=e.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:a,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:I.size}},{binding:1,visibility:a,buffer:{type:"read-only-storage"}},{binding:2,visibility:a,buffer:{type:"read-only-storage"}},{binding:4,visibility:a,buffer:{type:"read-only-storage"}}]}),m=e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:I.size}},{binding:1,resource:{buffer:r.instances}},{binding:2,resource:{buffer:t}},{binding:4,resource:{buffer:r.meshTable(),size:r.caps.maxMeshes*ie.size}}]}),U=e.createBindGroup({layout:r.emptyBgl,entries:[]}),D=e.createBindGroup({layout:r.drawBgl,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:16}}]}),q=e.createShaderModule({code:r.structs+ze,label:"shadow-caster"}),F=e.createRenderPipeline({label:"shadow-caster",layout:e.createPipelineLayout({bindGroupLayouts:[u,r.emptyBgl,r.drawBgl]}),vertex:{module:q,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:w,depthWriteEnabled:!0,depthCompare:"less"}});r.setPipeline(_,F,m,1,!1);let C=null,E=null;if(i){let f=e.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:a,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:I.size}},{binding:4,visibility:a,buffer:{type:"read-only-storage"}},i.bglEntry()]});E=e.createBindGroup({layout:f,entries:[{binding:0,resource:{buffer:r.ring,offset:0,size:I.size}},{binding:4,resource:{buffer:r.meshTable(),size:r.caps.maxMeshes*ie.size}},i.bindEntry()]});let n=e.createShaderModule({code:r.structs+Pe+i.stages.casterWgsl,label:"shadow-caster-skinned"});C=e.createRenderPipeline({label:"shadow-caster-skinned",layout:e.createPipelineLayout({bindGroupLayouts:[f,r.emptyBgl,r.drawBgl]}),vertex:{module:n,entryPoint:i.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},i.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:w,depthWriteEnabled:!0,depthCompare:"less"}}),r.setPipeline(be,C,E,2,!1)}let O={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:P,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},S=new Uint32Array(1),N=new Uint32Array(1);return r.graph.addPass({name:"shadow",writes:[],reads:[],encode(f){let n=r.frame,s=n.u32,p=n.base,k=s[v(n.desc,h.passCount)],V=p+s[v(n.desc,h.passesOff)],L=p+s[v(n.desc,h.segmentsOff)],z=p+s[v(n.desc,h.drawsOff)];for(let B=0;B<k;B++){let T=V+B*de.size>>>2;if(s[T]!==ue)continue;let d=f.beginRenderPass(O);d.setBindGroup(1,U);let $=s[T+1],Ee=$+s[T+2];for(let W=$;W<Ee;W++){let A=L+W*ce.size>>>2,K=s[A+6],Q=s[A+7],Y=K&65535,J=K>>>16,Z=Q&65535,ee=Q>>>16;d.setViewport(Y,J,Z,ee,0,1),d.setScissorRect(Y,J,Z,ee),S[0]=(s[A+5]>>>8&255)*y,d.setPipeline(F),d.setBindGroup(0,m,S,0,1);let re=_,ae=s[A],Te=ae+s[A+1];for(let H=ae;H<Te;H++){let X=z+H*g.size>>>2,G=s[X];G!==re&&(re=G,d.setPipeline(G===_?F:C),d.setBindGroup(0,G===_?m:E,S,0,1));let te=s[X+(g.uniformSlot>>>2)];N[0]=te===fe?0:te*y,d.setBindGroup(2,D,N,0,1);let M=r.meshes[s[X+(g.mesh>>>2)]];G!==_&&d.setVertexBuffer(1,M.vb[3]),d.setVertexBuffer(0,M.vb[0]),d.setIndexBuffer(M.ib,M.format),d.drawIndexed(M.count,s[X+(g.instanceCount>>>2)],0,0,0)}}d.end()}}},"main"),{wgsl:he,glsl:ve,indexBytes:l,atlas:b,bglEntries:()=>[{binding:9,visibility:R,texture:{sampleType:"depth"}},{binding:10,visibility:R,sampler:{type:"comparison"}},{binding:11,visibility:R,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:P},{binding:10,resource:o},{binding:11,resource:{buffer:r.ring,offset:me*y,size:_e.size}}],upload(f,n,s,p){e.queue.writeBuffer(t,f,p,n,s)},glProgram(){},glFrame(){}}}function Ce(r,i){let e=r.gl,a=r.st,R=we(r,1)/c,b=e.createTexture();a.bindTexture0(b),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,x,x),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let w=e.createTexture();a.bindTexture0(w),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,c,R),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let P=e.createFramebuffer();if(a.bindFramebuffer(P),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,b,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");a.bindFramebuffer(null);let o=r.compile(Be.replace("GLSL_STRUCTS",r.structs).replace("INSTANCE_ROW",r.rows[1]),se);e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Frame"),0),e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Draw"),1),e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"u_instances"),0),e.uniform1i(e.getUniformLocation(o,"u_index"),oe),e.uniform1i(e.getUniformLocation(o,"u_meshes"),2),r.setPipeline(_,o,{cull:!1,blend:!1,depthWrite:!0});let l=null;return i&&(l=r.compile(i.stages.casterGlslVs.replace(/MESH_ROW/g,String(De)).replace("GLSL_STRUCTS",r.structs),se),e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Frame"),0),e.uniformBlockBinding(l,e.getUniformBlockIndex(l,"Draw"),1),e.useProgram(l),e.uniform1i(e.getUniformLocation(l,"u_meshes"),2),i.glProgram(l),r.setPipeline(be,l,{cull:!1,blend:!1,depthWrite:!0})),r.meshTable(),a.invalidate(),{wgsl:he,glsl:ve,indexBytes:R*c*4,atlas:x,bglEntries:()=>[],bindEntries:()=>[],upload(t,u,m,U,D){a.bindTexture0(w),e.texSubImage2D(e.TEXTURE_2D,0,0,t/(c*4),c,Math.ceil(m/(c*4)),e.RED_INTEGER,e.UNSIGNED_INT,D,u>>>2)},glProgram(t){e.uniformBlockBinding(t,e.getUniformBlockIndex(t,"Shadow"),le),e.uniform1i(e.getUniformLocation(t,"t_shadow"),ne)},glFrame(t,u,m,U){let D=t[v(u,h.passCount)],q=m+t[v(u,h.passesOff)],F=m+t[v(u,h.segmentsOff)],C=m+t[v(u,h.drawsOff)];for(let E=0;E<D;E++){let O=q+E*de.size>>>2;if(t[O]!==ue)continue;a.bindFramebuffer(P),a.viewport(0,0,x,x),a.depth(!0),a.depthMask(!0),a.blend(!1),a.cull(!1),e.clear(e.DEPTH_BUFFER_BIT),a.useProgram(o),a.bindTexture0(r.instanceTex),a.bindTextureUnit(oe,w);let S=t[O+1],N=S+t[O+2];for(let f=S;f<N;f++){let n=F+f*ce.size>>>2,s=t[n+6],p=t[n+7];a.viewport(s&65535,s>>>16,p&65535,p>>>16),a.bindRange(0,U,(t[n+5]>>>8&255)*y,I.size);let k=t[n],V=k+t[n+1];for(let L=k;L<V;L++){let z=C+L*g.size>>>2;a.useProgram(t[z]===_?o:l);let B=t[z+(g.uniformSlot>>>2)];B!==fe&&a.bindRange(1,U,B*y,16);let T=r.meshes[t[z+(g.mesh>>>2)]];a.bindVertexArray(T.vao),e.drawElementsInstanced(e.TRIANGLES,T.count,T.type,0,t[z+(g.instanceCount>>>2)])}}}a.bindTextureUnit(ne,b),a.bindRange(le,U,me*y,2*y)}}}function Oe(r){let i=r.seam;!i||!r.ext||r.ext.shadow||(r.ext.shadow=i.kind==="webgpu"?Fe(i,r.ext.anim):Ce(i,r.ext.anim))}function Ne(r){Oe(r.render);let i=r.render.ext?.shadow;i&&r.report?.("render-shadow.atlas",{side:i.atlas,indexBytes:i.indexBytes})}export{Ne as installWorker};
