var V=256,qe=64,Ce=4294967295,L=1024;var De=2;var Ae=3,Fe=48,We=256,Qe=1<<20,T=(e,i)=>e+i>>>2,Ze=L*32,xe=L*4,et=We*Fe,Oe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,ze=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,je=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,Ne=2048,I=(1-4/Ne).toFixed(6),Ve=`${ze}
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
`,Be=ze,$e=(e,i)=>({decl:e.decl,fn:e.fn.replace(I,(1-4/i).toFixed(6))}),Ie={decl:`${Oe}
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
    if (e < ${I} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},He={decl:`precision highp sampler2DShadow;
${je}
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
    if (e < ${I} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`};function Xe(e,i){let[n,o]=(i??"4,2048").split(",").map(Number),f=e?n:1;return{cascades:f,tile:o,across:f>1?2*o:o,down:f>2?2*o:o}}var $=17,Se=22,_e=40,Ye=(e,i)=>i*Math.ceil((e.caps.maxRenderSlots+e.caps.streamRows)/L)*L;function Je(e,i,n,o,f){let a=e.device,c=GPUShaderStage.VERTEX,v=GPUShaderStage.FRAGMENT,B=f?.rows??0,p="depth32float",H=a.createTexture({size:[i.across,i.down+B],format:p,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),Ge=a.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),X=Ye(e,i.cascades+(f?1:0))*4,M=a.createBuffer({size:X,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),Y=a.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:c,buffer:{type:"read-only-storage"}},{binding:2,visibility:c,buffer:{type:"read-only-storage"}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}}]}),J=t=>a.createBindGroup({layout:Y,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:M}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}}]}),K=J(e.store?.use(t=>{S[$]=J(t),q()})??e.instances),Q=a.createBindGroup({layout:e.emptyBgl,entries:[]}),Pe=a.createBindGroup({layout:e.drawBgl,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:qe}}]}),Ee=a.createShaderModule({code:e.structs+Ve,label:"shadow-caster"}),Z=a.createRenderPipeline({label:"shadow-caster",layout:a.createPipelineLayout({bindGroupLayouts:[Y,e.emptyBgl,e.drawBgl]}),vertex:{module:Ee,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:p,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline($,Z,K,1,!1,672551);let ee=[],S=[],te=[],re=[],ae=[],U=[],_=(t,s,r,u,y,m)=>{ee[t]=s,S[t]=r,te[t]=u,re[t]=y,ae[t]=(m&524288)!==0,U[t]=m>>>20};_($,Z,K,[0],!1,672551);let R=null,k=null;if(n){let t=a.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}},n.bglEntry()]});k=a.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}},n.bindEntry()]});let s=a.createShaderModule({code:e.structs+Be+n.stages.casterWgsl,label:"shadow-caster-skinned"});if(R=a.createRenderPipeline({label:"shadow-caster-skinned",layout:a.createPipelineLayout({bindGroupLayouts:[t,e.emptyBgl,e.drawBgl]}),vertex:{module:s,entryPoint:n.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},n.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:p,depthWriteEnabled:!0,depthCompare:"less"}}),e.setPipeline(Se,R,k,2,!1,21287),_(Se,R,k,[0,3],!1,21287),o){let r=a.createBindGroupLayout({label:"frame-shadow-crowd",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}},...o.bglEntries()]}),u=a.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}},...o.bindEntries()]}),y=a.createShaderModule({code:e.structs+Be+o.stages.casterWgsl,label:"shadow-caster-crowd"}),m=a.createRenderPipeline({label:"shadow-caster-crowd",layout:a.createPipelineLayout({bindGroupLayouts:[r,e.emptyBgl,e.drawBgl]}),vertex:{module:y,entryPoint:o.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},n.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:p,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline(_e,m,u,2,!1,90919),_(_e,m,u,[0,3],!1,90919)}}let Te={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:H,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},ie=new Uint32Array(1),se=new Uint32Array(1),ne=[],Le={label:"shadow",colorFormats:[],depthStencilFormat:p},oe=0,q=()=>{for(let t of ne)t.n=-1};return e.graph.addPass({name:"shadow",writes:[],reads:[],encode(t){let s=e.frame,r=s.u32,u=s.base,y=r[T(s.desc,44)],m=u+r[T(s.desc,40)],Me=u+r[T(s.desc,48)],Ue=u+r[T(s.desc,56)];for(let C=0;C<y;C++){let D=m+C*16>>>2;if(r[D]!==De)continue;oe!==e.drops&&(oe=e.drops,q());let x=t.beginRenderPass(Te),A=r[D+1],Re=A+r[D+2];for(let z=A;z<Re;z++){let b=Me+z*48>>>2,le=r[b+6],de=r[b+7],ce=le&65535,ue=le>>>16,fe=de&65535,pe=de>>>16;x.setViewport(ce,ue,fe,pe,0,1),x.setScissorRect(ce,ue,fe,pe);let F=r[b+1],he=r[b+2],me=r[b+3],W=r[b+5]>>>8&255,l=ne[z-A]??={lo:0,hi:0,n:-1,view:0,list:[]};if(l.n===F&&l.lo===he&&l.hi===me&&l.view===W){x.executeBundles(l.list);continue}let d=a.createRenderBundleEncoder(Le);d.setBindGroup(1,Q),ie[0]=W*V;let be=-1,O=-1,G=-1,ge=r[b],ke=ge+F;for(let j=ge;j<ke;j++){let g=Ue+j*32>>>2,h=r[g];if(h!==be&&(be=h,O=-1,d.setPipeline(ee[h]),d.setBindGroup(0,S[h],ie,0,1)),re[h]){let w=r[g+1];w!==G&&(d.setBindGroup(1,e.matBinds[w]),G=w)}else G!==-1&&(d.setBindGroup(1,Q),G=-1);let we=r[g+3];se[0]=we===Ce?0:we*V,d.setBindGroup(2,Pe,se,0,1);let ve=r[g+5],ye=ae[h]?r[g+4]:0;if(U[h]!==0){d.draw(U[h],ve,0,ye);continue}let N=r[g+2],P=e.meshes[N];if(N!==O){let w=te[h];for(let E=0;E<w.length;E++)d.setVertexBuffer(E,P.vb[w[E]]);d.setIndexBuffer(P.ib,P.format),O=N}d.drawIndexed(P.count,ve,0,0,ye)}l.list[0]=d.finish(),l.n=F,l.lo=he,l.hi=me,l.view=W,x.executeBundles(l.list)}x.end()}}},"main"),{wgsl:$e(Ie,i.tile),glsl:He,indexBytes:X,atlas:i.across,rows:B,bglEntries:()=>[{binding:9,visibility:v,texture:{sampleType:"depth"}},{binding:10,visibility:v,sampler:{type:"comparison"}},{binding:11,visibility:v,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:H},{binding:10,resource:Ge},{binding:11,resource:{buffer:e.ring,offset:Ae*V,size:288}}],upload(t,s,r,u){a.queue.writeBuffer(M,t,u,s,r)},casterList:()=>M,glProgram(){},addCaster(t){if(!("desc"in t))return;let s=a.createRenderPipeline({...t.desc,primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:p,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline(t.p,s,t.bind,t.vb.length,t.material,t.cls),_(t.p,s,t.bind,t.vb,t.material,t.cls)},rebind(t,s){S[t]=s,q()}}}function tt(e){Ke(e.render,e.options?.shadow);let i=e.render.ext?.shadow;i&&e.report?.("render-shadow.atlas",{side:i.atlas,indexBytes:i.indexBytes})}function Ke(e,i){let n=e.seam;if(!n||!e.ext||e.ext.shadow)return;let o=Xe(n.kind==="webgpu",i),f=e.ext.shadow=n.kind==="webgpu"?Je(n,o,e.ext.anim,e.ext.crowd,e.ext.lightShadows):null(n,o,e.ext.anim,e.ext.crowd,e.ext.lightShadows);(e.ext.targets??=[])[6]={get cap(){return f.indexBytes},unit:4,dstUnit:xe,block:xe,upload:(a,c,v,B,p)=>f.upload(c,v,B,p.u8,p.u32)}}export{Ke as attachShadowGpu,tt as installWorker};
