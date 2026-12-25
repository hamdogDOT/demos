function Ne(t,a,l,c,f,e,r,x,_=4){let m=Math.max(1,Math.floor(262144/(l*_*4)));for(let h=0;h<c;h+=m)t.texSubImage2D(t.TEXTURE_2D,0,0,a+h,l,Math.min(m,c-h),f,e,r,x+h*l*_)}var z=256,Pe=64,Le=4294967295,w=1024;var De=2;var Ge=3,Ce=48,Oe=256,Ze=1<<20,B=(t,a)=>t+a>>>2,Je=w*32,Te=w*4,Ke=Oe*Ce,Xe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,Fe=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,We=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,qe=2048,ue=(1-4/qe).toFixed(6),Ve=`${Fe}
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
`,He=`#version 300 es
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
}`,ye=Fe,Be=1024,de=`#version 300 es
precision highp float;
void main() {}`,Me=(t,a)=>({decl:t.decl,fn:t.fn.replace(ue,(1-4/a).toFixed(6))}),ze={decl:`${Xe}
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
    if (e < ${ue} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},Ae={decl:`precision highp sampler2DShadow;
${We}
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
    if (e < ${ue} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`};function $e(t,a){let[l,c]=(a??"4,2048").split(",").map(Number),f=t?l:1;return{cascades:f,tile:c,across:f>1?2*c:c,down:f>2?2*c:c}}var A=17,ie=22,re=40,Re=11,ce=12,Ue=3,Se=4,Ie=(t,a)=>a*Math.ceil((t.caps.maxRenderSlots+t.caps.streamRows)/w)*w;function je(t,a,l,c,f){let e=t.device,r=GPUShaderStage.VERTEX,x=GPUShaderStage.FRAGMENT,_=f?.rows??0,m="depth32float",h=e.createTexture({size:[a.across,a.down+_],format:m,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),J=e.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),p=Ie(t,a.cascades+(f?1:0))*4,E=e.createBuffer({size:p,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),V=e.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:r,buffer:{type:"read-only-storage"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}}]}),I=n=>e.createBindGroup({layout:V,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:1,resource:{buffer:n}},{binding:2,resource:{buffer:E}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}}]}),D=I(t.store?.use(n=>{o[A]=I(n)})??t.instances),k=e.createBindGroup({layout:t.emptyBgl,entries:[]}),b=e.createBindGroup({layout:t.drawBgl,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:Pe}}]}),ne=e.createShaderModule({code:t.structs+Ve,label:"shadow-caster"}),G=e.createRenderPipeline({label:"shadow-caster",layout:e.createPipelineLayout({bindGroupLayouts:[V,t.emptyBgl,t.drawBgl]}),vertex:{module:ne,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:m,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(A,G,D,1,!1,672551);let i=[],o=[],R=[],U=[],N=[],H=[],C=(n,d,s,g,S,T)=>{i[n]=d,o[n]=s,R[n]=g,U[n]=S,N[n]=(T&524288)!==0,H[n]=T>>>20};C(A,G,D,[0],!1,672551);let $=null,F=null;if(l){let n=e.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},l.bglEntry()]});F=e.createBindGroup({layout:n,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}},l.bindEntry()]});let d=e.createShaderModule({code:t.structs+ye+l.stages.casterWgsl,label:"shadow-caster-skinned"});if($=e.createRenderPipeline({label:"shadow-caster-skinned",layout:e.createPipelineLayout({bindGroupLayouts:[n,t.emptyBgl,t.drawBgl]}),vertex:{module:d,entryPoint:l.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},l.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:m,depthWriteEnabled:!0,depthCompare:"less"}}),t.setPipeline(ie,$,F,2,!1,21287),C(ie,$,F,[0,3],!1,21287),c){let s=e.createBindGroupLayout({label:"frame-shadow-crowd",entries:[{binding:0,visibility:r,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},...c.bglEntries()]}),g=e.createBindGroup({layout:s,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.meshTable(),size:t.caps.maxMeshes*32}},...c.bindEntries()]}),S=e.createShaderModule({code:t.structs+ye+c.stages.casterWgsl,label:"shadow-caster-crowd"}),T=e.createRenderPipeline({label:"shadow-caster-crowd",layout:e.createPipelineLayout({bindGroupLayouts:[s,t.emptyBgl,t.drawBgl]}),vertex:{module:S,entryPoint:c.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},l.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:m,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(re,T,g,2,!1,90919),C(re,T,g,[0,3],!1,90919)}}let j={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:h,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},Q=new Uint32Array(1),K=new Uint32Array(1);return t.graph.addPass({name:"shadow",writes:[],reads:[],encode(n){let d=t.frame,s=d.u32,g=d.base,S=s[B(d.desc,44)],T=g+s[B(d.desc,40)],Y=g+s[B(d.desc,48)],P=g+s[B(d.desc,56)];for(let v=0;v<S;v++){let O=T+v*16>>>2;if(s[O]!==De)continue;let u=n.beginRenderPass(j);u.setBindGroup(1,k);let M=-1,X=s[O+1],L=X+s[O+2];for(let ae=X;ae<L;ae++){let Z=Y+ae*48>>>2,fe=s[Z+6],me=s[Z+7],pe=fe&65535,ge=fe>>>16,he=me&65535,be=me>>>16;u.setViewport(pe,ge,he,be,0,1),u.setScissorRect(pe,ge,he,be),Q[0]=(s[Z+5]>>>8&255)*z;let we=-1,se=-1,ve=s[Z],ke=ve+s[Z+1];for(let oe=ve;oe<ke;oe++){let W=P+oe*32>>>2,y=s[W];if(y!==we&&(we=y,se=-1,u.setPipeline(i[y]),u.setBindGroup(0,o[y],Q,0,1)),U[y]){let q=s[W+1];q!==M&&(u.setBindGroup(1,t.matBinds[q]),M=q)}else M!==-1&&(u.setBindGroup(1,k),M=-1);let xe=s[W+3];K[0]=xe===Le?0:xe*z,u.setBindGroup(2,b,K,0,1);let _e=s[W+5],Ee=N[y]?s[W+4]:0;if(H[y]!==0){u.draw(H[y],_e,0,Ee);continue}let le=s[W+2],ee=t.meshes[le];if(le!==se){let q=R[y];for(let te=0;te<q.length;te++)u.setVertexBuffer(te,ee.vb[q[te]]);u.setIndexBuffer(ee.ib,ee.format),se=le}u.drawIndexed(ee.count,_e,0,0,Ee)}}u.end()}}},"main"),{wgsl:Me(ze,a.tile),glsl:Ae,indexBytes:p,atlas:a.across,rows:_,bglEntries:()=>[{binding:9,visibility:x,texture:{sampleType:"depth"}},{binding:10,visibility:x,sampler:{type:"comparison"}},{binding:11,visibility:x,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:h},{binding:10,resource:J},{binding:11,resource:{buffer:t.ring,offset:Ge*z,size:288}}],upload(n,d,s,g){e.queue.writeBuffer(E,n,g,d,s)},casterList:()=>E,glProgram(){},addCaster(n){if(!("desc"in n))return;let d=e.createRenderPipeline({...n.desc,primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:m,depthWriteEnabled:!0,depthCompare:"less"}});t.setPipeline(n.p,d,n.bind,n.vb.length,n.material,n.cls),C(n.p,d,n.bind,n.vb,n.material,n.cls)},rebind(n,d){o[n]=d}}}function Qe(t,a,l,c,f){let e=t.gl,r=t.st,x=f?.rows??0,_=Ie(t,f?2:1)/w,m=e.createTexture();r.bindTexture0(m),e.texStorage2D(e.TEXTURE_2D,1,e.DEPTH_COMPONENT24,a.across,a.down+x),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_COMPARE_FUNC,e.LEQUAL);let h=e.createTexture();r.bindTexture0(h),e.texStorage2D(e.TEXTURE_2D,1,e.R32UI,w,_),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST);let J=e.createFramebuffer();if(r.bindFramebuffer(J),e.framebufferTexture2D(e.FRAMEBUFFER,e.DEPTH_ATTACHMENT,e.TEXTURE_2D,m,0),e.drawBuffers([e.NONE]),e.readBuffer(e.NONE),e.checkFramebufferStatus(e.FRAMEBUFFER)!==e.FRAMEBUFFER_COMPLETE)throw new Error("[weft/render-shadow] depth framebuffer incomplete");r.bindFramebuffer(null);let p=t.compile(He.replace("GLSL_STRUCTS",t.structs).replace("INSTANCE_ROW",t.rows[1].replace("dh.x","u_first")),de);e.uniformBlockBinding(p,e.getUniformBlockIndex(p,"Frame"),0),e.uniformBlockBinding(p,e.getUniformBlockIndex(p,"Draw"),1),e.useProgram(p),e.uniform1i(e.getUniformLocation(p,"u_instances"),0),e.uniform1i(e.getUniformLocation(p,"u_index"),ce),e.uniform1i(e.getUniformLocation(p,"u_meshes"),2),t.setPipeline(A,p,{cull:!1,blend:!1,depthWrite:!0},672551);let E=[],V=[],I=[],D=[],k=[];E[A]=p,I[A]=e.getUniformLocation(p,"u_first"),D[A]=-1;let b=null;if(l&&(b=t.compile(l.stages.casterGlslVs.replace(/MESH_ROW/g,String(Be)).replace("GLSL_STRUCTS",t.structs),de),e.uniformBlockBinding(b,e.getUniformBlockIndex(b,"Frame"),0),e.uniformBlockBinding(b,e.getUniformBlockIndex(b,"Draw"),1),e.useProgram(b),e.uniform1i(e.getUniformLocation(b,"u_meshes"),2),l.glProgram(b),t.setPipeline(ie,b,{cull:!1,blend:!1,depthWrite:!0},21287),E[ie]=b,c)){let i=t.compile(c.stages.casterGlslVs.replace(/MESH_ROW/g,String(Be)).replace("GLSL_STRUCTS",t.structs),de);e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Frame"),0),e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Draw"),1),e.useProgram(i),e.uniform1i(e.getUniformLocation(i,"u_meshes"),2),c.glProgram(i),t.setPipeline(re,i,{cull:!1,blend:!1,depthWrite:!0},90919),E[re]=i}t.meshTable(),r.invalidate();let ne={wgsl:ze,glsl:Me(Ae,a.tile),indexBytes:_*w*4,atlas:a.across,rows:x,indexUnit:ce,bglEntries:()=>[],bindEntries:()=>[],upload(i,o,R,U,N){r.bindTexture0(h),Ne(e,i/(w*4),w,Math.ceil(R/(w*4)),e.RED_INTEGER,e.UNSIGNED_INT,N,o>>>2,1)},glProgram(i){e.uniformBlockBinding(i,e.getUniformBlockIndex(i,"Shadow"),Ue),e.uniform1i(e.getUniformLocation(i,"t_shadow"),Re)}},G=t.frame;return t.graph.addPass({name:"shadow",writes:[],reads:[],run(){let i=G.u32,o=G.desc,R=G.base,U=G.ring;if(i[B(o,108)]===0)return;let N=i[B(o,44)],H=R+i[B(o,40)],C=R+i[B(o,48)],$=R+i[B(o,56)];for(let F=0;F<N;F++){let j=H+F*16>>>2;if(i[j]!==De)continue;r.bindFramebuffer(J),r.viewport(0,0,a.tile,a.tile),r.depth(!0),r.depthMask(!0),r.blend(!1),r.cull(!1),r.depthFunc(e.LESS),r.clearDepth(1),e.clear(e.DEPTH_BUFFER_BIT),r.useProgram(p),r.bindTexture0(t.instanceTex),r.bindTextureUnit(ce,h);let Q=i[j+1],K=Q+i[j+2];for(let n=Q;n<K;n++){let d=C+n*48>>>2,s=i[d+6],g=i[d+7];r.viewport(s&65535,s>>>16,g&65535,g>>>16),r.bindRange(0,U,(i[d+5]>>>8&255)*z,256);let S=i[d],T=S+i[d+1];for(let Y=S;Y<T;Y++){let P=$+Y*32>>>2,v=i[P];if(r.useProgram(E[v]),V[v]){let L=i[P+1];r.bindTextureUnit(Se,t.matTex[L][0],t.matSmp[L]??null)}let O=i[P+3];O!==Le&&r.bindRange(1,U,O*z,Pe);let u=I[v];if(u){let L=i[P+4];L!==D[v]&&(e.uniform1ui(u,L),D[v]=L)}let M=i[P+5];if(k[v]!==void 0){r.bindVertexArray(t.emptyVao),e.drawArraysInstanced(e.TRIANGLES,0,k[v],M);continue}let X=t.meshes[i[P+2]];r.bindVertexArray(X.vao),e.drawElementsInstanced(e.TRIANGLES,X.count,X.type,0,M)}}}r.bindTextureUnit(Re,m),r.bindRange(Ue,U,Ge*z,2*z),f?.glBind(U)}},"main"),{...ne,addCaster(i){if(!("vs"in i))return;let o=t.compile(i.vs.replace("GLSL_STRUCTS",t.structs),i.fs);e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Frame"),0),e.uniformBlockBinding(o,e.getUniformBlockIndex(o,"Draw"),1),e.useProgram(o),e.uniform1i(e.getUniformLocation(o,"u_meshes"),2),i.material&&e.uniform1i(e.getUniformLocation(o,"t_base"),Se),i.setup(o),r.invalidate(),t.setPipeline(i.p,o,{cull:!1,blend:!1,depthWrite:!0},i.cls),E[i.p]=o,V[i.p]=i.material,i.cls>>>20&&(k[i.p]=i.cls>>>20),(i.cls&524288)!==0&&(I[i.p]=e.getUniformLocation(o,"u_first"),D[i.p]=-1)}}}function Ye(t,a){let l=t.seam;if(!l||!t.ext||t.ext.shadow)return;let c=$e(l.kind==="webgpu",a),f=t.ext.shadow=l.kind==="webgpu"?je(l,c,t.ext.anim,t.ext.crowd,t.ext.lightShadows):Qe(l,c,t.ext.anim,t.ext.crowd,t.ext.lightShadows);(t.ext.targets??=[])[6]={get cap(){return f.indexBytes},unit:4,dstUnit:Te,block:Te,upload:(e,r,x,_,m)=>f.upload(r,x,_,m.u8,m.u32)}}function et(t){Ye(t.render,t.options?.shadow);let a=t.render.ext?.shadow;a&&t.report?.("render-shadow.atlas",{side:a.atlas,indexBytes:a.indexBytes})}export{et as installWorker};
