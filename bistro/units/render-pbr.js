var j={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},ue={size:32,align:16,pos:0,scale:12,rot:16},fe={size:480,align:16,sunDirIntensity:0,sunColorCount:16,lightPosRange:32,lightColorIntensity:96,lightDirInner:160,lightOuterType:224,sh:288,exposureFlags:432,ibl:448,iblReserved:464},X={size:96,align:16,baseColor:0,emissive:16,mrno:32,alphaUv:48,uvOffsetScale:64,reserved:80},G={size:8,align:4,magic:0,version:2,bytes:4},I={size:16,align:4,textureMask:0,flags:4,emissiveAvg:8,ormAvg:12},H={size:176,align:4,sh:0,intensity:144,cubeSize:148,mipCount:152,lutSize:156,gpuOffset:160,reserved:164},J={Main:1,Shadow:2,Text:3},Q={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16,Strings:17,Effect:18,Scatter:19,Impostor:20},W={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},ge=t=>{let r=t.lutSize*t.lutSize*4;for(let l=0;l<t.mipCount;l++)r+=6*Math.max(1,t.cubeSize>>l)**2*8;return r},de=`
struct LightingBlock {
  @align(16) sun_dir_intensity: vec4<f32>,
  @align(16) sun_color_count: vec4<f32>,
  @align(16) light_pos_range: array<vec4<f32>, 4>,
  @align(16) light_color_intensity: array<vec4<f32>, 4>,
  @align(16) light_dir_inner: array<vec4<f32>, 4>,
  @align(16) light_outer_type: array<vec4<f32>, 4>,
  @align(16) sh: array<vec4<f32>, 9>,
  @align(16) exposure_flags: vec4<f32>,
  @align(16) ibl: vec4<f32>,
  @align(16) ibl_reserved: vec4<f32>,
}

`,ae=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,ne=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,ve=`
struct LightingBlock {
  vec4 sun_dir_intensity; // offset 0
  vec4 sun_color_count; // offset 16
  vec4 light_pos_range[4]; // offset 32
  vec4 light_color_intensity[4]; // offset 96
  vec4 light_dir_inner[4]; // offset 160
  vec4 light_outer_type[4]; // offset 224
  vec4 sh[9]; // offset 288
  vec4 exposure_flags; // offset 432
  vec4 ibl; // offset 448
  vec4 ibl_reserved; // offset 464
}; // size 480

`,me=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,pe=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,be=256,le=1024,Be=J.Main,De=J.Shadow,Ve=J.Text,_e=48,he=256,Fe=le*ue.size,Me=le*4,Ie=he*_e,xe=de+ae+ne,ee=ve+me+pe,C=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],se=16,O=4,Y=9,Z=10;function oe(){let t=new Float32Array(X.size/4);return t.set([1,1,1,1],0),t.set([0,0,0,1],4),t.set([1,1,1,1],8),t.set([0,0,0,0],12),t.set([0,0,1,1],16),t}var ce=[[255,255,255,255],[128,128,255,255]];function ye(t,r,l,s,c){let e=t.device,b=GPUShaderStage.FRAGMENT,T=GPUShaderStage.VERTEX,U=e.createBuffer({size:t.caps.maxMaterials*X.size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),V=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),D=e.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:b,sampler:{type:"filtering"}},...[1,2,3,4,5].map(u=>({binding:u,visibility:b,texture:{sampleType:"float"}}))]}),M=ce.map(u=>{let n=e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return e.queue.writeTexture({texture:n},new Uint8Array(u),{bytesPerRow:4},[1,1]),n.createView()}),A=(u,n,x)=>{e.queue.writeBuffer(U,x*X.size,u);let N=n.map((p,f)=>{let w=p?t.texture(p):void 0;return w?w.createView():M[f===2?1:0]});t.matBinds[x]=e.createBindGroup({layout:D,entries:[{binding:0,resource:V},...N.map((p,f)=>({binding:f+1,resource:p}))]}),t.materialLive[x]=1,t.dropBundles()};A(oe(),[null,null,null,null,null],0);let S=e.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:T|b,buffer:{type:"uniform"}},{binding:1,visibility:T,buffer:{type:"read-only-storage"}},{binding:2,visibility:T,buffer:{type:"read-only-storage"}},{binding:3,visibility:T|b,buffer:{type:"uniform"}},{binding:4,visibility:T,buffer:{type:"read-only-storage"}},{binding:5,visibility:T|b,buffer:{type:"read-only-storage"}},{binding:6,visibility:b,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:b,texture:{sampleType:"float"}},{binding:8,visibility:b,sampler:{type:"filtering"}},...r?r.bglEntries():[],...l?[l.bglEntry()]:[],...s?[s.bglEntry()]:[],...c?[c.bglEntry()]:[],...c?.cull?[c.cull.listBglEntry()]:[]]}),F=e.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),_=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,o=(u,n,x)=>e.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:j.size}},{binding:1,resource:{buffer:t.instances}},{binding:2,resource:{buffer:t.index}},{binding:3,resource:{buffer:t.ring,offset:be,size:fe.size}},{binding:4,resource:{buffer:t.meshTable()}},{binding:5,resource:{buffer:U}},{binding:6,resource:u.createView({dimension:"cube"})},{binding:7,resource:n.createView()},{binding:8,resource:F},...r?r.bindEntries():[],...l?[l.bindEntry()]:[],...s?[{binding:13,resource:s.view(x)}]:[],...c?[c.bindEntry()]:[],...c?.cull?[c.cull.listBindEntry()]:[]]}),i=null,E=()=>i??={cube:e.createTexture({size:[1,1,6],format:"rgba16float",usage:_,label:"env-none"}),lut:e.createTexture({size:[1,1],format:"rg16float",usage:_,label:"env-lut-none"}),binds:new Map},a=new Map,v=0,g=0,h=(u,n)=>{let x=(u!==0?a.get(u):void 0)??E(),N=x.binds.get(n);return N||x.binds.set(n,N=o(x.cube,x.lut,n)),N},d=()=>h(0,0),z=[],R=l?[...C,l.vbLayout]:C,k=s?[...C,s.vbLayout]:C;if(s?.onChange(()=>{for(let u of a.values())u.binds.clear();i?.binds.clear(),z.length!==0&&P(h(v,g))}),r&&c){let u=e.createBindGroupLayout({label:"frame-foliage-caster",entries:[{binding:0,visibility:T,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:j.size}},{binding:4,visibility:T,buffer:{type:"read-only-storage"}},{binding:5,visibility:b,buffer:{type:"read-only-storage"}},c.bglEntry()]}),n=c.stages.caster,x=e.createShaderModule({code:t.structs+ae+ne+n.wgsl,label:"foliage-caster"});r.addCaster({p:se,vb:[0,1,2],material:!0,bind:e.createBindGroup({layout:u,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:j.size}},{binding:4,resource:{buffer:t.meshTable()}},{binding:5,resource:{buffer:U}},c.bindEntry()]}),desc:{label:"foliage-caster",layout:e.createPipelineLayout({bindGroupLayouts:[u,D,t.drawBgl]}),vertex:{module:x,entryPoint:n.vsEntry,buffers:C},fragment:{module:x,entryPoint:n.fsEntry,targets:[]}}})}let L=null,P=u=>{if(u!==L){L=u;for(let n=0;n<z.length;n++)t.setPipeline(z[n].p,z[n].pipe,u,z[n].vb,!0);t.dropBundles()}};return{addPipelines(u,n,x){let N=e.createPipelineLayout({bindGroupLayouts:[S,D,t.drawBgl]}),p=new Map;L??=d();let f=(y,m)=>{let B=n[y].meshless?0:n[y].skinned||s&&!n[y].foliage?4:3;z.push({p:u+y,pipe:m,vb:B}),t.setPipeline(u+y,m,L,B,!0)},w=n.map(y=>{let m=p.get(y.wgsl);return m||(m=e.createShaderModule({code:t.structs+xe+y.wgsl,label:"unit-pipeline"}),p.set(y.wgsl,m)),{layout:N,vertex:y.meshless?{module:m,entryPoint:y.meshless.vs,buffers:[]}:y.skinned?{module:m,entryPoint:l.stages.pbrEntry,buffers:R}:y.foliage?{module:m,entryPoint:c.stages.pbrEntry,buffers:C}:{module:m,entryPoint:y.indexed?"vs_pbr_indexed":"vs_pbr",buffers:k},fragment:{module:m,entryPoint:y.meshless?.fs??"fs_pbr",constants:{HDR:t.mainFormat==="rgba16float"?1:0},targets:[{format:t.mainFormat,...y.blend?{blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}:{}}]},primitive:{topology:"triangle-list",cullMode:y.cull},depthStencil:{format:t.depthFormat,depthWriteEnabled:y.depthWrite,depthCompare:"less"}}});if(!x?.async){w.forEach((y,m)=>f(m,e.createRenderPipeline(y)));return}return Promise.all(w.map(y=>e.createRenderPipelineAsync(y))).then(y=>y.forEach((m,B)=>f(B,m)))},createEnvironment(u,n,x){let N=e.createTexture({size:[n.cubeSize,n.cubeSize,6],format:"rgba16float",mipLevelCount:n.mipCount,usage:_,label:"env-cube"}),p=0;for(let y=0;y<n.mipCount;y++){let m=Math.max(1,n.cubeSize>>y),B=6*m*m*8;e.queue.writeTexture({texture:N,mipLevel:y},u,{offset:p,bytesPerRow:m*8,rowsPerImage:m},[m,m,6]),p+=B}let f=e.createTexture({size:[n.lutSize,n.lutSize],format:"rg16float",usage:_,label:"env-lut"});e.queue.writeTexture({texture:f},u,{offset:p,bytesPerRow:n.lutSize*4},[n.lutSize,n.lutSize]);let w={cube:N,lut:f,binds:new Map};return w.binds.set(g,o(N,f,g)),a.set(x,w),{destroy:()=>{a.get(x)===w&&a.delete(x),z.length!==0&&P(h(v,g)),N.destroy(),f.destroy()}}},beginFrame(u,n){z.length!==0&&(v=u,g=s?n:0,P(h(v,g)))},createMaterial(u,n,x){A(u,n,x);let N=t.matBinds[x];return{destroy:()=>{t.matBinds[x]===N&&(t.matBinds[x]=void 0,t.materialLive[x]=0,t.dropBundles())}}}}}function Te(t,r,l,s,c){let e=t.gl,b=t.st,T=e.createTexture();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,T),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,256*6,Math.max(1,Math.ceil(t.caps.maxMaterials/256))),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),b.invalidate();let U=ce.map(_=>{let o=e.createTexture();return b.bindTexture0(o),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,1,1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,1,1,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(_)),o}),V=(_,o,i)=>{b.bindTexture0(T),e.texSubImage2D(e.TEXTURE_2D,0,i%256*6,Math.floor(i/256),6,1,e.RGBA,e.FLOAT,_),t.matTex[i]=o.map((E,a)=>(E?t.texture(E):void 0)??U[a===2?1:0]),t.materialLive[i]=1};V(oe(),[null,null,null,null,null],0);let D=(_,o,i,E)=>{let a=e.createTexture(),v=e.createTexture();e.activeTexture(e.TEXTURE0+Y),e.bindTexture(e.TEXTURE_CUBE_MAP,a),e.texStorage2D(e.TEXTURE_CUBE_MAP,o,e.RGBA16F,_,_);let g=0;for(let h=0;h<o;h++){let d=Math.max(1,_>>h);for(let z=0;z<6;z++,g+=d*d*4)e.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+z,h,0,0,d,d,e.RGBA,e.HALF_FLOAT,E?E.subarray(g,g+d*d*4):new Uint16Array(d*d*4))}return e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0+Z),e.bindTexture(e.TEXTURE_2D,v),e.texStorage2D(e.TEXTURE_2D,1,e.RG16F,i,i),e.texSubImage2D(e.TEXTURE_2D,0,0,0,i,i,e.RG,e.HALF_FLOAT,E?E.subarray(g,g+i*i*2):new Uint16Array(i*i*2)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0),b.invalidate(),A&&S(A),{cube:a,lut:v}},M=new Map,A=null,S=_=>{A=_,e.activeTexture(e.TEXTURE0+Y),e.bindTexture(e.TEXTURE_CUBE_MAP,_.cube),e.activeTexture(e.TEXTURE0+Z),e.bindTexture(e.TEXTURE_2D,_.lut),e.activeTexture(e.TEXTURE0)},F=D(1,1,1,null);if(r&&c){let _=c.stages.caster;r.addCaster({p:se,vs:_.glslVs,fs:_.glslFs,material:!0,setup(o){e.uniform1i(e.getUniformLocation(o,"u_materials"),3),c.glProgram(o)}})}return{addPipelines(_,o,i){t.meshTable();let E=v=>[v.glsl.vs.replace("GLSL_STRUCTS",t.structs+ee),v.glsl.fs.replace("GLSL_STRUCTS",t.structs+ee)],a=v=>{o.forEach((g,h)=>{let d=v[h];e.uniformBlockBinding(d,e.getUniformBlockIndex(d,"Frame"),0),e.uniformBlockBinding(d,e.getUniformBlockIndex(d,"Draw"),1),e.uniformBlockBinding(d,e.getUniformBlockIndex(d,"Lighting"),2),e.useProgram(d);let z=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",O],["t_mr",O+1],["t_normal",O+2],["t_occlusion",O+3],["t_emissive",O+4],["t_env",Y],["t_lut",Z]];for(let[R,k]of z)e.uniform1i(e.getUniformLocation(d,R),k);r?.glProgram(d),!g.skinned&&!g.foliage&&s?.glProgram(d),g.skinned&&l?.glProgram(d),g.foliage&&c?.glProgram(d),t.setPipeline(_+h,d,{cull:g.cull==="back",blend:g.blend,depthWrite:g.depthWrite})}),b.invalidate(),S(A??F)};if(!i?.async){a(o.map(v=>{let[g,h]=E(v);return t.compile(g,h)}));return}return t.compileAsync(o.map(E)).then(a)},createEnvironment(_,o,i){let E=new Uint16Array(_.buffer,_.byteOffset,_.byteLength>>>1),a=D(o.cubeSize,o.mipCount,o.lutSize,E);return M.set(i,a),{destroy:()=>{M.get(i)===a&&M.delete(i),A===a&&S(F),e.deleteTexture(a.cube),e.deleteTexture(a.lut)}}},beginFrame(_,o){let i=(_!==0?M.get(_):void 0)??F;i!==A&&S(i),s?.glBind(o)},createMaterial(_,o,i){V(_,o,i);let E=t.matTex[i];return{destroy:()=>{t.matTex[i]===E&&(t.matTex[i]=void 0,t.materialLive[i]=0)}}}}}function we(t){let r=t.seam;!r||!t.ext||t.ext.pbr||(t.ext.pbr=r.kind==="webgpu"?ye(r,t.ext.shadow,t.ext.anim,t.ext.lightmap,t.ext.foliage):Te(r,t.ext.shadow,t.ext.anim,t.ext.lightmap,t.ext.foliage))}var Ee=`
fn pbr_neutral(c_in: vec3<f32>) -> vec3<f32> {
  let start = 0.8 - 0.04;
  let desat = 0.15;
  let x = min(c_in.r, min(c_in.g, c_in.b));
  let off = select(0.04, x - 6.25 * x * x, x < 0.08);
  var c = c_in - vec3(off);
  let peak = max(c.r, max(c.g, c.b));
  if (peak < start) { return c; }
  let d = 1.0 - start;
  let np = 1.0 - d * d / (peak + d - start);
  c = c * (np / peak);
  let g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}
`,ze=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,K="sh9_irradiance(N) / PI * occlusion";function q(t,r,l,s){return`
const ALPHA_BLEND = ${t.blend};
// B2a: true when the main pass is the rgba16float HDR target (unit render-post): linear colour x
// exposure out, the post pass tonemaps. Set per pipeline (constants), one shader string.
override HDR: bool = false;
const PI = 3.14159265;

@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(1) var<storage, read> instances: array<Transform>;
@group(0) @binding(2) var<storage, read> indices: array<u32>;
@group(0) @binding(3) var<uniform> lighting: LightingBlock;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(0) @binding(6) var t_env: texture_cube<f32>;
@group(0) @binding(7) var t_lut: texture_2d<f32>;
@group(0) @binding(8) var env_samp: sampler;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
@group(1) @binding(2) var t_mr: texture_2d<f32>;
@group(1) @binding(3) var t_normal: texture_2d<f32>;
@group(1) @binding(4) var t_occlusion: texture_2d<f32>;
@group(1) @binding(5) var t_emissive: texture_2d<f32>;
@group(2) @binding(0) var<uniform> dh: DrawHeader;
${r?r.decl+r.fn:""}${s?s.decl+s.fn:""}
fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

fn oct_decode(e: vec2<f32>) -> vec3<f32> {
  var n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) { n = vec3((1.0 - abs(e.yx)) * select(vec2(-1.0), vec2(1.0), e >= vec2(0.0)), n.z); }
  return normalize(n);
}

fn d_ggx(NoH: f32, a: f32) -> f32 {
  let a2 = a * a;
  let f = (NoH * a2 - NoH) * NoH + 1.0;
  return a2 / (PI * f * f);
}

fn v_smith_ggx_correlated(NoV: f32, NoL: f32, a: f32) -> f32 {
  let a2 = a * a;
  let gv = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
  let gl = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
  return 0.5 / (gv + gl);
}

fn f_schlick(f0: vec3<f32>, VoH: f32) -> vec3<f32> {
  return f0 + (vec3(1.0) - f0) * pow(1.0 - VoH, 5.0);
}

${Ee}
fn sh9_irradiance(n: vec3<f32>) -> vec3<f32> {
  var e = lighting.sh[0].xyz * 0.282095;
  e += lighting.sh[1].xyz * (0.488603 * n.y);
  e += lighting.sh[2].xyz * (0.488603 * n.z);
  e += lighting.sh[3].xyz * (0.488603 * n.x);
  e += lighting.sh[4].xyz * (1.092548 * n.x * n.y);
  e += lighting.sh[5].xyz * (1.092548 * n.y * n.z);
  e += lighting.sh[6].xyz * (0.315392 * (3.0 * n.z * n.z - 1.0));
  e += lighting.sh[7].xyz * (1.092548 * n.x * n.z);
  e += lighting.sh[8].xyz * (0.546274 * (n.x * n.x - n.y * n.y));
  return max(e, vec3(0.0));
}

${ze}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${s?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${s?.vsOut??""}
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

fn shade(v: VbIn, t: Transform) -> VsOut {
  let m = meshes[dh.user0];
  let local = (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * t.scale;
  var o: VsOut;
  o.world = qrot(t.rot, local) + t.pos;
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.n = qrot(t.rot, oct_decode(v.nt.xy));
  // pos.w (unorm16): bit 15 = tangent sign, bits 0-14 = cook-time vertex occlusion (0 = open)
  let neg = step(0.5, v.pos.w);
  o.t = vec4(qrot(t.rot, oct_decode(v.nt.zw)), 1.0 - 2.0 * neg);
  o.ao = 1.0 - (v.pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  o.uv = v.uv;${s?.vs??""}
  return o;
}

@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }

@vertex
fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }
${l??""}

fn uv_transform(uv: vec2<f32>, p: MaterialParams) -> vec2<f32> {
  let s = uv * p.uv_offset_scale.zw;
  let c = cos(p.alpha_uv.y);
  let sn = sin(p.alpha_uv.y);
  return p.uv_offset_scale.xy + vec2(c * s.x + sn * s.y, -sn * s.x + c * s.y);
}

fn brdf(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, a: f32) -> vec3<f32> {
  let H = normalize(V + L);
  let NoV = max(dot(N, V), 1e-4);
  let NoL = clamp(dot(N, L), 0.0, 1.0);
  let NoH = clamp(dot(N, H), 0.0, 1.0);
  let LoH = clamp(dot(L, H), 0.0, 1.0);
  let spec = d_ggx(NoH, a) * v_smith_ggx_correlated(NoV, NoL, a) * f_schlick(f0, LoH);
  return (diffuse / PI + spec) * NoL;
}

// M4-C7b: the lighting of fs_pbr (the sun, up to 4 punctual lights, the diffuse [ambient] the
// caller made, specular IBL), shared with other fragment stages. Same arithmetic and order as before.
fn pbr_light(world: vec3<f32>, N: vec3<f32>, Ng: vec3<f32>, V: vec3<f32>, diffuse: vec3<f32>, f0: vec3<f32>, rough: f32, occlusion: f32, ambient: vec3<f32>) -> vec3<f32> {
  let a = rough * rough;
  var color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?" * shadow_factor(world, Ng)":""};
  let count = u32(lighting.sun_color_count.w);
  for (var k = 0u; k < min(count, 4u); k++) {
    let lv = lighting.light_pos_range[k].xyz - world;
    let d2 = max(dot(lv, lv), 1e-8);
    let L = lv * inverseSqrt(d2);
    let range = lighting.light_pos_range[k].w;
    var att = 1.0 / d2;
    if (range > 0.0) {
      let r = d2 / (range * range);
      let w = clamp(1.0 - r * r, 0.0, 1.0);
      att = w / d2; // KHR_lights_punctual recommended window (not squared)
    }
    if (lighting.light_outer_type[k].y > 0.5) {
      let cosOuter = lighting.light_outer_type[k].x;
      let scale = 1.0 / max(0.001, lighting.light_dir_inner[k].w - cosOuter);
      let s = clamp(dot(-L, normalize(lighting.light_dir_inner[k].xyz)) * scale - cosOuter * scale, 0.0, 1.0);
      att *= s * s;
    }
    color += brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;
  }
  color += ambient;
  // Specular IBL (B2a; split sum, Karis 2013): the cook's GGX-prefiltered cube at lod = roughness x
  // max lod and its BRDF LUT (scale, bias). ibl = (strength, max lod, bound 1/0, env gpu_id); with
  // no environment a black cube is bound and ibl is zero. Explicit lods: no derivatives needed.
  let NoV = clamp(dot(N, V), 0.0, 1.0);
  let lut = textureSampleLevel(t_lut, env_samp, vec2(NoV, rough), 0.0).rg;
  let prefiltered = textureSampleLevel(t_env, env_samp, reflect(-V, N), rough * lighting.ibl.y).rgb;
  // Roughness-dependent Fresnel and multiple scattering (Fdez-Aguera 2019; the reference renderer's form).
  let k_s = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - NoV, 5.0);
  let fss = k_s * lut.x + lut.y;
  let ems = 1.0 - (lut.x + lut.y);
  let f_avg = f0 + (vec3(1.0) - f0) / 21.0;
  let fms = ems * fss * f_avg / max(vec3(1.0) - f_avg * ems, vec3(1e-4)); // f0 = 1 with the black LUT: 0 / 0 without the floor
  color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);
  return color;
}

@fragment
fn fs_pbr(i: VsOut, @builtin(front_facing) front: bool) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];
  let uv = uv_transform(i.uv, p);
  let base = p.base_color * textureSample(t_base, samp, uv);
  ${t.mask?"if (base.a < p.alpha_uv.x) { discard; } // MASK variant only: discard costs early depth":""}
  let mr = textureSample(t_mr, samp, uv);
  let metallic = clamp(p.mrno.x * mr.b, 0.0, 1.0);
  let rough = clamp(p.mrno.y * mr.g, 0.045, 1.0);
  let tex_occ = 1.0 + p.mrno.w * (textureSample(t_occlusion, samp, uv).r - 1.0);
  let occlusion = tex_occ * i.ao;
  var tn = textureSample(t_normal, samp, uv).xyz * 2.0 - vec3(1.0);
  tn = vec3(tn.xy * p.mrno.z, tn.z);
  var N = normalize(i.n);
  if (!front) { N = -N; }
${r?`  let Ng = N;
`:""}  let tp = i.t.xyz - N * dot(N, i.t.xyz);
  let tl = length(tp);
  let T = select(vec3(1.0, 0.0, 0.0), tp / max(tl, 1e-6), tl > 1e-4);
  let B = cross(N, T) * i.t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  let V = normalize(frame.camera_pos - i.world);
  let diffuse = base.rgb * (1.0 - metallic);
  let f0 = mix(vec3(0.04), base.rgb, metallic);
  var color = pbr_light(i.world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${s?s.ambient(K):K});
  color += p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  let unlit = (bitcast<u32>(p.alpha_uv.w) & 8u) != 0u;
  if (unlit) { color = base.rgb; }
  var alpha = select(1.0, base.a, ALPHA_BLEND);
  // demo D2 thin glass (cook flag 16, KHR_materials_transmission): Schlick Fresnel raises the opacity at
  // grazing angles (the glass reflects there; straight-alpha blending would dim the reflection by alpha)
  if (ALPHA_BLEND && (bitcast<u32>(p.alpha_uv.w) & 16u) != 0u) {
    let fv = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
    alpha = alpha + (1.0 - alpha) * (0.04 + 0.96 * fv);
  }
  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }
  let out = srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0)));
  return vec4(out, alpha);
}
`}var Le="int ii = gl_InstanceID + int(dh.x);",Ne=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function te(t,r){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // instance_base, flags, mesh gpu_id, material gpu_id
uniform sampler2D u_instances;
uniform highp usampler2D u_index;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 1) in vec4 a_nt;
layout(location = 2) in vec2 a_uv;
${r?.vsIn??""}out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}

void main() {
  ${t?Ne:Le}
  ivec2 tc = ivec2((ii % 1024) * 2, ii / 1024);
  vec4 ps = texelFetch(u_instances, tc, 0);
  vec4 rot = texelFetch(u_instances, tc + ivec2(1, 0), 0);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  v_world = qrot(rot, (of.xyz + a_pos.xyz * sc.xyz) * ps.w) + ps.xyz;
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
  v_n = qrot(rot, oct_decode(a_nt.xy));
  float neg = step(0.5, a_pos.w); // bit 15 = tangent sign, bits 0-14 = vertex occlusion
  v_t = vec4(qrot(rot, oct_decode(a_nt.zw)), 1.0 - 2.0 * neg);
  v_ao = 1.0 - (a_pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  v_uv = a_uv;${r?.vs??""}
}`}var re=256;function $(t,r,l){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${t.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${l?l.decl+l.fn:""}
uniform sampler2D u_materials;
uniform sampler2D t_base;
uniform sampler2D t_mr;
uniform sampler2D t_normal;
uniform sampler2D t_occlusion;
uniform sampler2D t_emissive;
uniform samplerCube t_env;
uniform sampler2D t_lut;
${r?r.decl+r.fn:""}in vec3 v_world;
in vec3 v_n;
in vec4 v_t;
in vec2 v_uv;
in float v_ao;
${l?.fsIn??""}out vec4 o;
const float PI = 3.14159265;

float d_ggx(float NoH, float a) {
  float a2 = a * a;
  float f = (NoH * a2 - NoH) * NoH + 1.0;
  return a2 / (PI * f * f);
}

float v_smith_ggx_correlated(float NoV, float NoL, float a) {
  float a2 = a * a;
  float gv = NoL * sqrt(NoV * NoV * (1.0 - a2) + a2);
  float gl = NoV * sqrt(NoL * NoL * (1.0 - a2) + a2);
  return 0.5 / (gv + gl);
}

vec3 f_schlick(vec3 f0, float VoH) { return f0 + (vec3(1.0) - f0) * pow(1.0 - VoH, 5.0); }

vec3 pbr_neutral(vec3 c) {
  const float start = 0.8 - 0.04;
  const float desat = 0.15;
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off;
  float peak = max(c.r, max(c.g, c.b));
  if (peak < start) return c;
  const float d = 1.0 - start;
  float np = 1.0 - d * d / (peak + d - start);
  c *= np / peak;
  float g = 1.0 - 1.0 / (desat * (peak - np) + 1.0);
  return mix(c, vec3(np), g);
}

vec3 sh9_irradiance(vec3 n) {
  vec3 e = lighting.sh[0].xyz * 0.282095;
  e += lighting.sh[1].xyz * (0.488603 * n.y);
  e += lighting.sh[2].xyz * (0.488603 * n.z);
  e += lighting.sh[3].xyz * (0.488603 * n.x);
  e += lighting.sh[4].xyz * (1.092548 * n.x * n.y);
  e += lighting.sh[5].xyz * (1.092548 * n.y * n.z);
  e += lighting.sh[6].xyz * (0.315392 * (3.0 * n.z * n.z - 1.0));
  e += lighting.sh[7].xyz * (1.092548 * n.x * n.z);
  e += lighting.sh[8].xyz * (0.546274 * (n.x * n.x - n.y * n.y));
  return max(e, vec3(0.0));
}

vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}

vec3 srgb_oetf(vec3 c) { return mix(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }

vec3 brdf(vec3 N, vec3 V, vec3 L, vec3 diffuse, vec3 f0, float a) {
  vec3 H = normalize(V + L);
  float NoV = max(dot(N, V), 1e-4);
  float NoL = clamp(dot(N, L), 0.0, 1.0);
  float NoH = clamp(dot(N, H), 0.0, 1.0);
  float LoH = clamp(dot(L, H), 0.0, 1.0);
  vec3 spec = d_ggx(NoH, a) * v_smith_ggx_correlated(NoV, NoL, a) * f_schlick(f0, LoH);
  return (diffuse / PI + spec) * NoL;
}

// M4-C7b: the lighting of main (the sun, lights, the caller's diffuse [ambient], specular IBL), shared with other fragment stages.
vec3 pbr_light(vec3 world, vec3 N, vec3 Ng, vec3 V, vec3 diffuse, vec3 f0, float rough, float occlusion, vec3 ambient) {
  float a = rough * rough;
  vec3 color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${r?" * shadow_factor(world, Ng)":""};
  int count = min(int(lighting.sun_color_count.w), 4);
  for (int k = 0; k < 4; k++) {
    if (k >= count) break;
    vec3 lv = lighting.light_pos_range[k].xyz - world;
    float d2 = max(dot(lv, lv), 1e-8);
    vec3 L = lv * inversesqrt(d2);
    float range = lighting.light_pos_range[k].w;
    float att = 1.0 / d2;
    if (range > 0.0) {
      float r = d2 / (range * range);
      float w = clamp(1.0 - r * r, 0.0, 1.0);
      att = w / d2; // KHR_lights_punctual recommended window (not squared)
    }
    if (lighting.light_outer_type[k].y > 0.5) {
      float cosOuter = lighting.light_outer_type[k].x;
      float scale = 1.0 / max(0.001, lighting.light_dir_inner[k].w - cosOuter);
      float sp = clamp(dot(-L, normalize(lighting.light_dir_inner[k].xyz)) * scale - cosOuter * scale, 0.0, 1.0);
      att *= sp * sp;
    }
    color += brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;
  }
  color += ambient;
  // Specular IBL (B2a; same as the WGSL): prefiltered cube x (FssEss + FmsEms).
  float NoV = clamp(dot(N, V), 0.0, 1.0);
  vec2 lut = textureLod(t_lut, vec2(NoV, rough), 0.0).rg;
  vec3 prefiltered = textureLod(t_env, reflect(-V, N), rough * lighting.ibl.y).rgb;
  vec3 k_s = f0 + (max(vec3(1.0 - rough), f0) - f0) * pow(1.0 - NoV, 5.0);
  vec3 fss = k_s * lut.x + lut.y;
  float ems = 1.0 - (lut.x + lut.y);
  vec3 f_avg = f0 + (vec3(1.0) - f0) / 21.0;
  vec3 fms = ems * fss * f_avg / max(vec3(1.0) - f_avg * ems, vec3(1e-4)); // f0 = 1 with the black LUT: 0 / 0 without the floor
  color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);
  return color;
}

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${re}) * 6 + k, m / ${re}), 0); }

void main() {
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), emissive = mat(m, 1), mrno = mat(m, 2), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  vec4 base = baseColor * texture(t_base, uv);
  ${t.mask?"if (base.a < alphaUv.x) discard;":""}
  vec4 mr = texture(t_mr, uv);
  float metallic = clamp(mrno.x * mr.b, 0.0, 1.0);
  float rough = clamp(mrno.y * mr.g, 0.045, 1.0);
  float tex_occ = 1.0 + mrno.w * (texture(t_occlusion, uv).r - 1.0);
  float occlusion = tex_occ * v_ao;
  vec3 tn = texture(t_normal, uv).xyz * 2.0 - 1.0;
  tn.xy *= mrno.z;
  vec3 N = normalize(v_n);
  if (!gl_FrontFacing) N = -N;
${r?`  vec3 Ng = N;
`:""}  vec3 tp = v_t.xyz - N * dot(N, v_t.xyz);
  float tl = length(tp);
  vec3 T = tl > 1e-4 ? tp / tl : vec3(1.0, 0.0, 0.0);
  vec3 B = cross(N, T) * v_t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 diffuse = base.rgb * (1.0 - metallic);
  vec3 f0 = mix(vec3(0.04), base.rgb, metallic);
  vec3 color = pbr_light(v_world, N, ${r?"Ng":"N"}, V, diffuse, f0, rough, occlusion, diffuse * ${l?l.ambient(K):K});
  color += emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  bool unlit = (floatBitsToUint(alphaUv.w) & 8u) != 0u;
  if (unlit) color = base.rgb;
  vec3 outc = srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0)));
#if ALPHA_BLEND
  float a = base.a;
  // demo D2 thin glass (cook flag 16): Fresnel opacity, as the WGSL
  if ((floatBitsToUint(alphaUv.w) & 16u) != 0u) { float fv = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0); a += (1.0 - a) * (0.04 + 0.96 * fv); }
  o = vec4(outc, a);
#else
  o = vec4(outc, 1.0);
#endif
}`}function Ue(t,r,l){let s=t.indexOf("in vec3 v_world;"),c=t.indexOf("out vec4 o;"),e=t.indexOf(`
void main() {`);if(s<0||c<s||e<c)throw new Error("render-pbr: the fragment shader has no inputs / main to replace");return t.slice(0,s)+r+t.slice(c,e)+`
`+l}var ie=19799,Pe=5;function Re(t,r){let l=[],s=t?.wgsl,c=t?.glsl,e=r?.wgsl,b=r?.glsl;for(let T=0;T<8;T++){let U=(T&1)===1,V=(T&2)===2,D=(T&4)===4;l.push({wgsl:q({mask:V,blend:!1},s,void 0,e),glsl:{vs:te(U,b),fs:$({mask:V,blend:!1},c,b)},indexed:U,cull:D?"none":"back",blend:!1,depthWrite:!0})}for(let T of[!1,!0])for(let U of[!1,!0])l.push({wgsl:q({mask:!1,blend:!0},s,void 0,e),glsl:{vs:te(U,b),fs:$({mask:!1,blend:!0},c,b)},indexed:U,cull:T?"none":"back",blend:!0,depthWrite:!1});return l}function Se(t,r){return[!1,!0].map(l=>({wgsl:q({mask:l,blend:!1},r?.wgsl,t.stages.pbrWgsl),glsl:{vs:t.stages.pbrGlslVs,fs:$({mask:l,blend:!1},r?.glsl)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0}))}function ke(t,r){let l=t.stages,s=l.draw,c=(e,b,T)=>{if(!e.includes(b))throw new Error("render-pbr: the foliage draw uniform line is missing ("+b+")");return e.replace(b,T)};return[[!1,"back"],[!0,"back"],[!0,"none"]].map(([e,b])=>({wgsl:c(q({mask:e,blend:!1},r?.wgsl,l.pbrWgsl),s.wgslFrom,s.wgslTo),glsl:{vs:l.pbrGlslVs,fs:c($({mask:e,blend:!1},r?.glsl),s.glslFrom,s.glslTo)},indexed:!1,cull:b,blend:!1,depthWrite:!0,foliage:!0}))}function Ae(t,r){let l=t.stages,s=l.draw,c=l.impostor,e=(b,T,U)=>{if(!b.includes(T))throw new Error("render-pbr: the foliage draw uniform line is missing ("+T+")");return b.replace(T,U)};return{wgsl:e(q({mask:!0,blend:!1},r?.wgsl,l.pbrWgsl+c.wgsl),s.wgslFrom,s.wgslTo),glsl:{vs:c.glslVs,fs:Ue(e($({mask:!0,blend:!1},r?.glsl),s.glslFrom,s.glslTo),c.glslFsIns,c.glslFsMain)},indexed:!1,cull:"none",blend:!1,depthWrite:!0,foliage:!0,meshless:{vs:c.vsEntry,fs:c.fsEntry}}}function Ce(t){we(t.render);let r=performance.now(),l=Re(t.render.ext?.shadow,t.render.ext?.lightmap),s=t.render.seam,c=t.options?.pipelines==="sync",e=!c&&(!s||!("parallelCompile"in s)||s.parallelCompile),b=t.render.ext?.anim,T=b?Se(b,t.render.ext?.shadow):[],U=t.render.ext?.foliage,V=U?ke(U,t.render.ext?.shadow):[],D=U?[Ae(U,t.render.ext?.shadow)]:[],M=Promise.all([t.render.addPipelines(4,l,{async:!c}),...T.map((o,i)=>t.render.addPipelines(18+2*i,[o],{async:!c})),...V.map((o,i)=>t.render.addPipelines(26+2*i,[o],{async:!c})),...D.map(o=>t.render.addPipelines(32,[o],{async:!c}))]).then(()=>{t.report?.("render-pbr.pipelines",{count:l.length+T.length+V.length+D.length,ms:+(performance.now()-r).toFixed(1),async:e})});t.addLoader({kind:Q.Environment,async load(o,i,E){let a=new Uint8Array(await(await t.fetchBytes(o,i)).arrayBuffer()),v=new DataView(a.buffer,a.byteOffset,a.byteLength),g=a.byteLength>=G.size&&v.getUint16(0,!0)===ie,h=g?v.getUint16(2,!0):0,d=g?v.getUint32(4,!0):0;if(!g||d<G.size||(h===1?d!==a.byteLength:d>a.byteLength))throw{assetError:W.Decode};let z=a.subarray(0,d),R=t.render.ext?.pbr;if(h!==2||d<G.size+H.size||!R)return{resource:{destroy(){}},residentKib:0,meta:z};let k=G.size,L={cubeSize:v.getUint32(k+H.cubeSize,!0),mipCount:v.getUint32(k+H.mipCount,!0),lutSize:v.getUint32(k+H.lutSize,!0)},P=v.getUint32(k+H.gpuOffset,!0);if(L.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:z};let u=ge(L);if(L.cubeSize===0||L.cubeSize>2048||L.mipCount>12||L.cubeSize>>L.mipCount-1===0||L.lutSize===0||L.lutSize>1024||P<d||(P&1)!==0||P+u>a.byteLength)throw{assetError:W.Decode};return{resource:R.createEnvironment(a.subarray(P,P+u),L,E),residentKib:Math.ceil(u/1024),meta:z}}});let A=(o,i,E,a)=>{let v=[],g=0;for(let h=0;h<Pe;h++){if(!(a&1<<h)){v.push(null);continue}if(E+8*(g+1)>o.byteLength)throw{assetError:W.Decode};v.push(i.getBigUint64(E+8*g++,!0))}return v},S={pending:0,swapped:0,failed:0},F=()=>t.report?.("render-pbr.textures",{...S}),_=(o,i,E,a,v,g,h)=>{let d=new Float32Array(o.buffer.slice(o.byteOffset+E,o.byteOffset+a)),z=A(o,i,v,g),R=d.slice();for(let p=0;p<4;p++)R[p]*=d[20+p];let k=i.getUint32(a+I.flags,!0);if(g&16){let p=k&2?i.getUint32(a+I.emissiveAvg,!0):0,f=2**-(p>>>24)/255;for(let w=0;w<3;w++)R[4+w]*=(p>>>8*w&255)*f}if(g&2&&k&2){let p=i.getUint32(a+I.ormAvg,!0);R[9]*=(p&255)/255,R[8]*=(p>>>8&255)/255}i.getUint32(E+X.alphaUv+12,!0)&1&&(R[3]=1);let L=new AbortController,P=[],u=0;for(let p of z){if(p===null){P.push(Promise.resolve(null));continue}u+=t.depResidentKib?.(p)??0,P.push(t.loadDep(p,L.signal,{low:!0}))}let n=t.render.createMaterial(R,[null,null,null,null,null],h),x=!1,N=[];return S.pending++,F(),Promise.allSettled(P).then(p=>{S.pending--;let f=[],w=null;for(let m of p)m.status==="fulfilled"?m.value&&f.push(m.value.resource):w??=m.reason;if(x||w!==null){for(let m of f)m.destroy();if(!x){S.failed++;let m=w?.assetError!==void 0?`asset error ${w.assetError}`:String(w);console.warn(`weft: material ${h}: a texture did not load (${m}); it stays in its average colour`)}F();return}let y=p.map(m=>{let B=m.value;return B?B.inner??B.resource:null});try{n=t.render.createMaterial(d,y,h),N=f,S.swapped++}catch(m){for(let B of f)B.destroy();S.failed++,console.warn(`weft: material ${h}: ${String(m)}`)}F()}),{resource:{destroy:()=>{x=!0,L.abort(),n.destroy();for(let p of N)p.destroy()}},residentKib:u}};return t.addLoader({kind:Q.Material,gpuKind:"material",async load(o,i,E){let a=new Uint8Array(await(await t.fetchBytes(o,i)).arrayBuffer()),v=new DataView(a.buffer,a.byteOffset,a.byteLength),g=G.size,h=g+X.size,d=h+I.textureMask,z=h+I.size;if(a.byteLength<z||v.getUint16(0,!0)!==ie||v.getUint32(4,!0)!==a.byteLength)throw{assetError:W.Decode};let R=v.getUint32(d,!0);if((v.getUint32(h+I.flags,!0)&1)!==0)return _(a,v,g,h,z,R,E);let k=A(a,v,z,R).map(f=>f===null?null:t.loadDep(f,i)),L=await Promise.allSettled(k.map(f=>f??Promise.resolve(null))),P=[],u=null;for(let f of L)f.status==="fulfilled"?f.value&&P.push(f.value.resource):u??=f.reason;if(u!==null||i.aborted){for(let f of P)f.destroy();throw u??i.reason??new Error("aborted")}let n=L.map(f=>{let w=f.value;return w?w.inner??w.resource:null}),x=new Float32Array(a.buffer.slice(a.byteOffset+g,a.byteOffset+h)),N;try{N=t.render.createMaterial(x,n,E)}catch(f){for(let w of P)w.destroy();throw f}let p=L.reduce((f,w)=>f+(w.value?.residentKib??0),0);return{resource:{destroy:()=>{N.destroy();for(let f of P)f.destroy()}},residentKib:p}}}),M}export{Ce as installWorker,ke as pbrFoliageVariants,Ae as pbrImpostorVariant,Se as pbrSkinnedVariants,Re as pbrVariants};
