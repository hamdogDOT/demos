var ke=4294967295,T=(e,i)=>e+i>>>2,qe=`
struct ShadowBlock {
  @align(16) light_view_proj: array<mat4x4<f32>, 4>,
  @align(16) params: vec4<f32>,
  @align(16) texel: vec4<f32>,
}

`,_e=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,Ce=`
struct ShadowBlock {
  mat4 light_view_proj[4]; // offset 0
  vec4 params; // offset 256
  vec4 texel; // offset 272
}; // size 288

`,De=2048,$=(1-4/De).toFixed(6),We=`${_e}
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
`,xe=_e,Ae=(e,i)=>({decl:e.decl,fn:e.fn.replace($,(1-4/i).toFixed(6))}),Fe={decl:`${qe}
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
    if (e < ${$} && clip.z < 1.0) {
      let uv = (clip.xy * vec2(0.5, -0.5) + vec2(0.5) + vec2(f32(c & 1), f32(c >> 1))) * shadow.params.yz;
      let s = textureSampleCompareLevel(t_shadow, shadow_samp, uv, clip.z);
      if (c == count - 1) { return mix(s, 1.0, smoothstep(0.9, 1.0, e)); }
      return s;
    }
  }
  return 1.0;
}
`},Oe={decl:`precision highp sampler2DShadow;
${Ce}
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
    if (e < ${$} && clip.z < 1.0) {
      vec2 uv = (clip.xy * 0.5 + vec2(0.5) + vec2(float(c & 1), float(c >> 1))) * shadow.params.yz;
      float s = texture(t_shadow, vec3(uv, clip.z));
      if (c == count - 1) return mix(s, 1.0, smoothstep(0.9, 1.0, e));
      return s;
    }
  }
  return 1.0;
}
`};function je(e,i){let[n,o]=(i??"4,2048").split(",").map(Number),p=e?n:1;return{cascades:p,tile:o,across:p>1?2*o:o,down:p>2?2*o:o}}var V=17,Be=22,Se=40,Ne=(e,i)=>i*Math.ceil((e.caps.maxRenderSlots+e.caps.streamRows)/1024)*1024;function Ve(e,i,n,o,p){let a=e.device,c=GPUShaderStage.VERTEX,y=GPUShaderStage.FRAGMENT,B=p?.rows??0,f="depth32float",I=a.createTexture({size:[i.across,i.down+B],format:f,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING,label:"shadow-atlas"}).createView(),ze=a.createSampler({compare:"less-equal",magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),X=Ne(e,i.cascades+(p?1:0))*4,L=a.createBuffer({size:X,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"shadow-index"}),H=a.createBindGroupLayout({label:"frame-shadow",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:1,visibility:c,buffer:{type:"read-only-storage"}},{binding:2,visibility:c,buffer:{type:"read-only-storage"}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}}]}),Y=t=>a.createBindGroup({layout:H,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:L}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}}]}),J=Y(e.store?.use(t=>{S[V]=Y(t),k()})??e.instances),K=a.createBindGroup({layout:e.emptyBgl,entries:[]}),Ge=a.createBindGroup({layout:e.drawBgl,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:64}}]}),Pe=a.createShaderModule({code:e.structs+We,label:"shadow-caster"}),Q=a.createRenderPipeline({label:"shadow-caster",layout:a.createPipelineLayout({bindGroupLayouts:[H,e.emptyBgl,e.drawBgl]}),vertex:{module:Pe,entryPoint:"vs_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline(V,Q,J,1,!1,672551);let Z=[],S=[],ee=[],te=[],re=[],U=[],_=(t,s,r,u,v,b)=>{Z[t]=s,S[t]=r,ee[t]=u,te[t]=v,re[t]=(b&524288)!==0,U[t]=b>>>20};_(V,Q,J,[0],!1,672551);let M=null,R=null;if(n){let t=a.createBindGroupLayout({label:"frame-shadow-skinned",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}},n.bglEntry()]});R=a.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}},n.bindEntry()]});let s=a.createShaderModule({code:e.structs+xe+n.stages.casterWgsl,label:"shadow-caster-skinned"});if(M=a.createRenderPipeline({label:"shadow-caster-skinned",layout:a.createPipelineLayout({bindGroupLayouts:[t,e.emptyBgl,e.drawBgl]}),vertex:{module:s,entryPoint:n.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},n.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}}),e.setPipeline(Be,M,R,2,!1,21287),_(Be,M,R,[0,3],!1,21287),o){let r=a.createBindGroupLayout({label:"frame-shadow-crowd",entries:[{binding:0,visibility:c,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:c,buffer:{type:"read-only-storage"}},...o.bglEntries()]}),u=a.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable(),size:e.caps.maxMeshes*32}},...o.bindEntries()]}),v=a.createShaderModule({code:e.structs+xe+o.stages.casterWgsl,label:"shadow-caster-crowd"}),b=a.createRenderPipeline({label:"shadow-caster-crowd",layout:a.createPipelineLayout({bindGroupLayouts:[r,e.emptyBgl,e.drawBgl]}),vertex:{module:v,entryPoint:o.stages.casterEntry,buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},n.vbLayout]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline(Se,b,u,2,!1,90919),_(Se,b,u,[0,3],!1,90919)}}let Ee={label:"shadow",colorAttachments:[],depthStencilAttachment:{view:I,depthClearValue:1,depthLoadOp:"clear",depthStoreOp:"store"}},ae=new Uint32Array(1),ie=new Uint32Array(1),se=[],Te={label:"shadow",colorFormats:[],depthStencilFormat:f},ne=0,k=()=>{for(let t of se)t.n=-1};return e.graph.addPass({name:"shadow",writes:[],reads:[],encode(t){let s=e.frame,r=s.u32,u=s.base,v=r[T(s.desc,24)],b=u+r[T(s.desc,20)],Le=u+r[T(s.desc,28)],Ue=u+r[T(s.desc,36)];for(let q=0;q<v;q++){let C=b+q*12>>>2;if(r[C+0]!==2)continue;ne!==e.drops&&(ne=e.drops,k());let x=t.beginRenderPass(Ee),D=r[C+1],Me=D+r[C+2];for(let z=D;z<Me;z++){let m=Le+z*32>>>2,oe=r[m+6],le=r[m+7],de=oe&65535,ce=oe>>>16,ue=le&65535,pe=le>>>16;x.setViewport(de,ce,ue,pe,0,1),x.setScissorRect(de,ce,ue,pe);let W=r[m+1],fe=r[m+2],he=r[m+3],A=r[m+5],l=se[z-D]??={lo:0,hi:0,n:-1,view:0,list:[]};if(l.n===W&&l.lo===fe&&l.hi===he&&l.view===A){x.executeBundles(l.list);continue}let d=a.createRenderBundleEncoder(Te);d.setBindGroup(1,K),ae[0]=A*256;let be=-1,F=-1,G=-1,O=-1,me=r[m+0],Re=me+W;for(let j=me;j<Re;j++){let g=Ue+j*32>>>2,h=r[g+0];if(h!==be&&(be=h,F=O=-1,d.setPipeline(Z[h])),te[h]){let w=r[g+1];w!==G&&(d.setBindGroup(1,e.matBinds[w]),G=w)}else G!==-1&&(d.setBindGroup(1,K),G=-1);let ge=r[g+3],we=ge===ke?0:ge*256;we!==O&&(d.setBindGroup(0,S[h],ae,0,1),ie[0]=O=we,d.setBindGroup(2,Ge,ie,0,1));let ye=r[g+5],ve=re[h]?r[g+4]:0;if(U[h]!==0){d.draw(U[h],ye,0,ve);continue}let N=r[g+2],P=e.meshes[N];if(N!==F){let w=ee[h];for(let E=0;E<w.length;E++)d.setVertexBuffer(E,P.vb[w[E]]);d.setIndexBuffer(P.ib,P.format),F=N}d.drawIndexed(P.count,ye,0,0,ve)}l.list[0]=d.finish(),l.n=W,l.lo=fe,l.hi=he,l.view=A,x.executeBundles(l.list)}x.end()}}},"main"),{wgsl:Ae(Fe,i.tile),glsl:Oe,indexBytes:X,atlas:i.across,rows:B,bglEntries:()=>[{binding:9,visibility:y,texture:{sampleType:"depth"}},{binding:10,visibility:y,sampler:{type:"comparison"}},{binding:11,visibility:y,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:9,resource:I},{binding:10,resource:ze},{binding:11,resource:{buffer:e.ring,offset:3*256,size:288}}],upload(t,s,r,u){a.queue.writeBuffer(L,t,u,s,r)},casterList:()=>L,glProgram(){},addCaster(t){if(!("desc"in t))return;let s=a.createRenderPipeline({...t.desc,primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:f,depthWriteEnabled:!0,depthCompare:"less"}});e.setPipeline(t.p,s,t.bind,t.vb.length,t.material,t.cls),_(t.p,s,t.bind,t.vb,t.material,t.cls)},rebind(t,s){S[t]=s,k()}}}function Ie(e){$e(e.render,e.options?.shadow);let i=e.render.ext?.shadow;i&&e.report?.("render-shadow.atlas",{side:i.atlas,indexBytes:i.indexBytes})}function $e(e,i){let n=e.seam;if(!n||!e.ext||e.ext.shadow)return;let o=je(n.kind==="webgpu",i),p=e.ext.shadow=n.kind==="webgpu"?Ve(n,o,e.ext.anim,e.ext.crowd,e.ext.lightShadows):null(n,o,e.ext.anim,e.ext.crowd,e.ext.lightShadows);(e.ext.targets??=[])[6]={get cap(){return p.indexBytes},unit:4,dstUnit:1024*4,block:1024*4,upload:(a,c,y,B,f)=>p.upload(c,y,B,f.u8,f.u32)}}var Xe=1261114410;export{Xe as abi,$e as attachShadowGpu,Ie as installWorker};
