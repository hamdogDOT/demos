var ae={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},ne={size:32,align:16,pos:0,scale:12,rot:16},le={size:480,align:16,sunDirIntensity:0,sunColorCount:16,lightPosRange:32,lightColorIntensity:96,lightDirInner:160,lightOuterType:224,sh:288,exposureFlags:432,ibl:448,iblReserved:464},G={size:96,align:16,baseColor:0,emissive:16,mrno:32,alphaUv:48,uvOffsetScale:64,reserved:80},F={size:8,align:4,magic:0,version:2,bytes:4},I={size:176,align:4,sh:0,intensity:144,cubeSize:148,mipCount:152,lutSize:156,gpuOffset:160,reserved:164},j={Main:1,Shadow:2,Text:3},Y={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16},X={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},oe=t=>{let i=t.lutSize*t.lutSize*4;for(let s=0;s<t.mipCount;s++)i+=6*Math.max(1,t.cubeSize>>s)**2*8;return i},se=`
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

`,ce=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,ue=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,fe=`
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

`,ge=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,de=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,ve=256,te=1024,Ue=j.Main,Re=j.Shadow,Pe=j.Text,me=48,pe=256,Se=te*ne.size,ke=te*4,Ae=pe*me,_e=se+ce+ue,Z=fe+ge+de,H=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],C=4,q=9,$=10;function re(){let t=new Float32Array(G.size/4);return t.set([1,1,1,1],0),t.set([0,0,0,1],4),t.set([1,1,1,1],8),t.set([0,0,0,0],12),t.set([0,0,1,1],16),t}var ie=[[255,255,255,255],[128,128,255,255]];function be(t,i,s,f){let e=t.device,y=GPUShaderStage.FRAGMENT,w=GPUShaderStage.VERTEX,L=e.createBuffer({size:t.caps.maxMaterials*G.size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),P=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),N=e.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:y,sampler:{type:"filtering"}},...[1,2,3,4,5].map(l=>({binding:l,visibility:y,texture:{sampleType:"float"}}))]}),E=ie.map(l=>{let o=e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return e.queue.writeTexture({texture:o},new Uint8Array(l),{bytesPerRow:4},[1,1]),o.createView()}),R=(l,o,h)=>{e.queue.writeBuffer(L,h*G.size,l);let U=o.map((S,k)=>{let A=S?t.texture(S):void 0;return A?A.createView():E[k===2?1:0]});t.matBinds[h]=e.createBindGroup({layout:N,entries:[{binding:0,resource:P},...U.map((S,k)=>({binding:k+1,resource:S}))]}),t.materialLive[h]=1,t.dropBundles()};R(re(),[null,null,null,null,null],0);let g=e.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:w|y,buffer:{type:"uniform"}},{binding:1,visibility:w,buffer:{type:"read-only-storage"}},{binding:2,visibility:w,buffer:{type:"read-only-storage"}},{binding:3,visibility:w|y,buffer:{type:"uniform"}},{binding:4,visibility:w,buffer:{type:"read-only-storage"}},{binding:5,visibility:y,buffer:{type:"read-only-storage"}},{binding:6,visibility:y,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:y,texture:{sampleType:"float"}},{binding:8,visibility:y,sampler:{type:"filtering"}},...i?i.bglEntries():[],...s?[s.bglEntry()]:[],...f?[f.bglEntry()]:[]]}),T=e.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),n=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,u=(l,o,h)=>e.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:ae.size}},{binding:1,resource:{buffer:t.instances}},{binding:2,resource:{buffer:t.index}},{binding:3,resource:{buffer:t.ring,offset:ve,size:le.size}},{binding:4,resource:{buffer:t.meshTable()}},{binding:5,resource:{buffer:L}},{binding:6,resource:l.createView({dimension:"cube"})},{binding:7,resource:o.createView()},{binding:8,resource:T},...i?i.bindEntries():[],...s?[s.bindEntry()]:[],...f?[{binding:13,resource:f.view(h)}]:[]]}),r=null,_=()=>r??={cube:e.createTexture({size:[1,1,6],format:"rgba16float",usage:n,label:"env-none"}),lut:e.createTexture({size:[1,1],format:"rg16float",usage:n,label:"env-lut-none"}),binds:new Map},d=new Map,b=0,a=0,v=(l,o)=>{let h=(l!==0?d.get(l):void 0)??_(),U=h.binds.get(o);return U||h.binds.set(o,U=u(h.cube,h.lut,o)),U},c=()=>v(0,0),z=[],V=s?[...H,s.vbLayout]:H,D=f?[...H,f.vbLayout]:H;f?.onChange(()=>{for(let l of d.values())l.binds.clear();r?.binds.clear(),z.length!==0&&m(v(b,a))});let B=null,m=l=>{if(l!==B){B=l;for(let o=0;o<z.length;o++)t.setPipeline(z[o].p,z[o].pipe,l,z[o].vb,!0);t.dropBundles()}};return{addPipelines(l,o,h){let U=e.createPipelineLayout({bindGroupLayouts:[g,N,t.drawBgl]}),S=new Map;B??=c();let k=(p,x)=>{let M=o[p].skinned||f?4:3;z.push({p:l+p,pipe:x,vb:M}),t.setPipeline(l+p,x,B,M,!0)},A=o.map(p=>{let x=S.get(p.wgsl);return x||(x=e.createShaderModule({code:t.structs+_e+p.wgsl,label:"unit-pipeline"}),S.set(p.wgsl,x)),{layout:U,vertex:p.skinned?{module:x,entryPoint:s.stages.pbrEntry,buffers:V}:{module:x,entryPoint:p.indexed?"vs_pbr_indexed":"vs_pbr",buffers:D},fragment:{module:x,entryPoint:"fs_pbr",constants:{HDR:t.mainFormat==="rgba16float"?1:0},targets:[{format:t.mainFormat,...p.blend?{blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}:{}}]},primitive:{topology:"triangle-list",cullMode:p.cull},depthStencil:{format:t.depthFormat,depthWriteEnabled:p.depthWrite,depthCompare:"less"}}});if(!h?.async){A.forEach((p,x)=>k(x,e.createRenderPipeline(p)));return}return Promise.all(A.map(p=>e.createRenderPipelineAsync(p))).then(p=>p.forEach((x,M)=>k(M,x)))},createEnvironment(l,o,h){let U=e.createTexture({size:[o.cubeSize,o.cubeSize,6],format:"rgba16float",mipLevelCount:o.mipCount,usage:n,label:"env-cube"}),S=0;for(let p=0;p<o.mipCount;p++){let x=Math.max(1,o.cubeSize>>p),M=6*x*x*8;e.queue.writeTexture({texture:U,mipLevel:p},l,{offset:S,bytesPerRow:x*8,rowsPerImage:x},[x,x,6]),S+=M}let k=e.createTexture({size:[o.lutSize,o.lutSize],format:"rg16float",usage:n,label:"env-lut"});e.queue.writeTexture({texture:k},l,{offset:S,bytesPerRow:o.lutSize*4},[o.lutSize,o.lutSize]);let A={cube:U,lut:k,binds:new Map};return A.binds.set(a,u(U,k,a)),d.set(h,A),{destroy:()=>{d.get(h)===A&&d.delete(h),z.length!==0&&m(v(b,a)),U.destroy(),k.destroy()}}},beginFrame(l,o){z.length!==0&&(b=l,a=f?o:0,m(v(b,a)))},createMaterial(l,o,h){R(l,o,h);let U=t.matBinds[h];return{destroy:()=>{t.matBinds[h]===U&&(t.matBinds[h]=void 0,t.materialLive[h]=0,t.dropBundles())}}}}}function he(t,i,s,f){let e=t.gl,y=t.st,w=e.createTexture();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,w),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,256*6,Math.max(1,Math.ceil(t.caps.maxMaterials/256))),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),y.invalidate();let L=ie.map(n=>{let u=e.createTexture();return y.bindTexture0(u),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,1,1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,1,1,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(n)),u}),P=(n,u,r)=>{y.bindTexture0(w),e.texSubImage2D(e.TEXTURE_2D,0,r%256*6,Math.floor(r/256),6,1,e.RGBA,e.FLOAT,n),t.matTex[r]=u.map((_,d)=>(_?t.texture(_):void 0)??L[d===2?1:0]),t.materialLive[r]=1};P(re(),[null,null,null,null,null],0);let N=(n,u,r,_)=>{let d=e.createTexture(),b=e.createTexture();e.activeTexture(e.TEXTURE0+q),e.bindTexture(e.TEXTURE_CUBE_MAP,d),e.texStorage2D(e.TEXTURE_CUBE_MAP,u,e.RGBA16F,n,n);let a=0;for(let v=0;v<u;v++){let c=Math.max(1,n>>v);for(let z=0;z<6;z++,a+=c*c*4)e.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+z,v,0,0,c,c,e.RGBA,e.HALF_FLOAT,_?_.subarray(a,a+c*c*4):new Uint16Array(c*c*4))}return e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0+$),e.bindTexture(e.TEXTURE_2D,b),e.texStorage2D(e.TEXTURE_2D,1,e.RG16F,r,r),e.texSubImage2D(e.TEXTURE_2D,0,0,0,r,r,e.RG,e.HALF_FLOAT,_?_.subarray(a,a+r*r*2):new Uint16Array(r*r*2)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0),y.invalidate(),R&&g(R),{cube:d,lut:b}},E=new Map,R=null,g=n=>{R=n,e.activeTexture(e.TEXTURE0+q),e.bindTexture(e.TEXTURE_CUBE_MAP,n.cube),e.activeTexture(e.TEXTURE0+$),e.bindTexture(e.TEXTURE_2D,n.lut),e.activeTexture(e.TEXTURE0)},T=N(1,1,1,null);return{addPipelines(n,u,r){t.meshTable();let _=b=>[b.glsl.vs.replace("GLSL_STRUCTS",t.structs+Z),b.glsl.fs.replace("GLSL_STRUCTS",t.structs+Z)],d=b=>{u.forEach((a,v)=>{let c=b[v];e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Lighting"),2),e.useProgram(c);let z=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",C],["t_mr",C+1],["t_normal",C+2],["t_occlusion",C+3],["t_emissive",C+4],["t_env",q],["t_lut",$]];for(let[V,D]of z)e.uniform1i(e.getUniformLocation(c,V),D);i?.glProgram(c),a.skinned||f?.glProgram(c),a.skinned&&s?.glProgram(c),t.setPipeline(n+v,c,{cull:a.cull==="back",blend:a.blend,depthWrite:a.depthWrite})}),y.invalidate(),g(R??T)};if(!r?.async){d(u.map(b=>{let[a,v]=_(b);return t.compile(a,v)}));return}return t.compileAsync(u.map(_)).then(d)},createEnvironment(n,u,r){let _=new Uint16Array(n.buffer,n.byteOffset,n.byteLength>>>1),d=N(u.cubeSize,u.mipCount,u.lutSize,_);return E.set(r,d),{destroy:()=>{E.get(r)===d&&E.delete(r),R===d&&g(T),e.deleteTexture(d.cube),e.deleteTexture(d.lut)}}},beginFrame(n,u){let r=(n!==0?E.get(n):void 0)??T;r!==R&&g(r),f?.glBind(u)},createMaterial(n,u,r){P(n,u,r);let _=t.matTex[r];return{destroy:()=>{t.matTex[r]===_&&(t.matTex[r]=void 0,t.materialLive[r]=0)}}}}}function xe(t){let i=t.seam;!i||!t.ext||t.ext.pbr||(t.ext.pbr=i.kind==="webgpu"?be(i,t.ext.shadow,t.ext.anim,t.ext.lightmap):he(i,t.ext.shadow,t.ext.anim,t.ext.lightmap))}var ye=`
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
`,Te=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,O="sh9_irradiance(N) / PI * occlusion";function W(t,i,s,f){return`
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
${i?i.decl+i.fn:""}${f?f.decl+f.fn:""}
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

${ye}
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

${Te}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${f?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${f?.vsOut??""}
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
  o.uv = v.uv;${f?.vs??""}
  return o;
}

@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }

@vertex
fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }
${s??""}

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
${i?`  let Ng = N;
`:""}  let tp = i.t.xyz - N * dot(N, i.t.xyz);
  let tl = length(tp);
  let T = select(vec3(1.0, 0.0, 0.0), tp / max(tl, 1e-6), tl > 1e-4);
  let B = cross(N, T) * i.t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  let V = normalize(frame.camera_pos - i.world);
  let diffuse = base.rgb * (1.0 - metallic);
  let f0 = mix(vec3(0.04), base.rgb, metallic);
  let a = rough * rough;
  var color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${i?" * shadow_factor(i.world, Ng)":""};
  let count = u32(lighting.sun_color_count.w);
  for (var k = 0u; k < min(count, 4u); k++) {
    let lv = lighting.light_pos_range[k].xyz - i.world;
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
  color += diffuse * ${f?f.ambient(O):O};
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
  color += p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  let unlit = (bitcast<u32>(p.alpha_uv.w) & 8u) != 0u;
  if (unlit) { color = base.rgb; }
  let alpha = select(1.0, base.a, ALPHA_BLEND);
  if (HDR) { return vec4(color * lighting.exposure_flags.x, alpha); }
  let out = srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0)));
  return vec4(out, alpha);
}
`}var Ee="int ii = gl_InstanceID + int(dh.x);",we=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function J(t,i){return`#version 300 es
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
${i?.vsIn??""}out vec3 v_world;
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
  ${t?we:Ee}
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
  v_uv = a_uv;${i?.vs??""}
}`}var Q=256;function K(t,i,s){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${t.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${s?s.decl+s.fn:""}
uniform sampler2D u_materials;
uniform sampler2D t_base;
uniform sampler2D t_mr;
uniform sampler2D t_normal;
uniform sampler2D t_occlusion;
uniform sampler2D t_emissive;
uniform samplerCube t_env;
uniform sampler2D t_lut;
${i?i.decl+i.fn:""}in vec3 v_world;
in vec3 v_n;
in vec4 v_t;
in vec2 v_uv;
in float v_ao;
${s?.fsIn??""}out vec4 o;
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${Q}) * 6 + k, m / ${Q}), 0); }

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
${i?`  vec3 Ng = N;
`:""}  vec3 tp = v_t.xyz - N * dot(N, v_t.xyz);
  float tl = length(tp);
  vec3 T = tl > 1e-4 ? tp / tl : vec3(1.0, 0.0, 0.0);
  vec3 B = cross(N, T) * v_t.w;
  N = normalize(T * tn.x + B * tn.y + N * tn.z);
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 diffuse = base.rgb * (1.0 - metallic);
  vec3 f0 = mix(vec3(0.04), base.rgb, metallic);
  float a = rough * rough;
  vec3 color = brdf(N, V, normalize(lighting.sun_dir_intensity.xyz), diffuse, f0, a)
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${i?" * shadow_factor(v_world, Ng)":""};
  int count = min(int(lighting.sun_color_count.w), 4);
  for (int k = 0; k < 4; k++) {
    if (k >= count) break;
    vec3 lv = lighting.light_pos_range[k].xyz - v_world;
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
  color += diffuse * ${s?s.ambient(O):O};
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
  color += emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
  // KHR_materials_unlit (cook flag 8 in alpha_uv.w): the base colour, no lighting (uniform per draw).
  bool unlit = (floatBitsToUint(alphaUv.w) & 8u) != 0u;
  if (unlit) color = base.rgb;
  vec3 outc = srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0)));
#if ALPHA_BLEND
  o = vec4(outc, base.a);
#else
  o = vec4(outc, 1.0);
#endif
}`}var ee=19799,ze=5;function Le(t,i){let s=[],f=t?.wgsl,e=t?.glsl,y=i?.wgsl,w=i?.glsl;for(let L=0;L<8;L++){let P=(L&1)===1,N=(L&2)===2,E=(L&4)===4;s.push({wgsl:W({mask:N,blend:!1},f,void 0,y),glsl:{vs:J(P,w),fs:K({mask:N,blend:!1},e,w)},indexed:P,cull:E?"none":"back",blend:!1,depthWrite:!0})}for(let L of[!1,!0])for(let P of[!1,!0])s.push({wgsl:W({mask:!1,blend:!0},f,void 0,y),glsl:{vs:J(P,w),fs:K({mask:!1,blend:!0},e,w)},indexed:P,cull:L?"none":"back",blend:!0,depthWrite:!1});return s}function Ne(t,i){return[!1,!0].map(s=>({wgsl:W({mask:s,blend:!1},i?.wgsl,t.stages.pbrWgsl),glsl:{vs:t.stages.pbrGlslVs,fs:K({mask:s,blend:!1},i?.glsl)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0}))}function De(t){xe(t.render);let i=performance.now(),s=Le(t.render.ext?.shadow,t.render.ext?.lightmap),f=t.render.seam,e=t.options?.pipelines==="sync",y=!e&&(!f||!("parallelCompile"in f)||f.parallelCompile),w=t.render.ext?.anim,L=w?Ne(w,t.render.ext?.shadow):[],P=Promise.all([t.render.addPipelines(4,s,{async:!e}),...L.map((N,E)=>t.render.addPipelines(18+2*E,[N],{async:!e}))]).then(()=>{t.report?.("render-pbr.pipelines",{count:s.length+L.length,ms:+(performance.now()-i).toFixed(1),async:y})});return t.addLoader({kind:Y.Environment,async load(N,E,R){let g=new Uint8Array(await(await t.fetchBytes(N,E)).arrayBuffer()),T=new DataView(g.buffer,g.byteOffset,g.byteLength),n=g.byteLength>=F.size&&T.getUint16(0,!0)===ee,u=n?T.getUint16(2,!0):0,r=n?T.getUint32(4,!0):0;if(!n||r<F.size||(u===1?r!==g.byteLength:r>g.byteLength))throw{assetError:X.Decode};let _=g.subarray(0,r),d=t.render.ext?.pbr;if(u!==2||r<F.size+I.size||!d)return{resource:{destroy(){}},residentKib:0,meta:_};let b=F.size,a={cubeSize:T.getUint32(b+I.cubeSize,!0),mipCount:T.getUint32(b+I.mipCount,!0),lutSize:T.getUint32(b+I.lutSize,!0)},v=T.getUint32(b+I.gpuOffset,!0);if(a.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:_};let c=oe(a);if(a.cubeSize===0||a.cubeSize>2048||a.mipCount>12||a.cubeSize>>a.mipCount-1===0||a.lutSize===0||a.lutSize>1024||v<r||(v&1)!==0||v+c>g.byteLength)throw{assetError:X.Decode};return{resource:d.createEnvironment(g.subarray(v,v+c),a,R),residentKib:Math.ceil(c/1024),meta:_}}}),t.addLoader({kind:Y.Material,gpuKind:"material",async load(N,E,R){let g=new Uint8Array(await(await t.fetchBytes(N,E)).arrayBuffer()),T=new DataView(g.buffer,g.byteOffset,g.byteLength),n=F.size,u=n+G.size,r=u+16;if(g.byteLength<r||T.getUint16(0,!0)!==ee||T.getUint32(4,!0)!==g.byteLength)throw{assetError:X.Decode};let _=T.getUint32(u,!0),d=[],b=0;for(let m=0;m<ze;m++){if(!(_&1<<m)){d.push(null);continue}if(r+8*(b+1)>g.byteLength)throw{assetError:X.Decode};d.push(t.loadDep(T.getBigUint64(r+8*b++,!0),E))}let a=await Promise.allSettled(d.map(m=>m??Promise.resolve(null))),v=[],c=null;for(let m of a)m.status==="fulfilled"?m.value&&v.push(m.value.resource):c??=m.reason;if(c!==null||E.aborted){for(let m of v)m.destroy();throw c??E.reason??new Error("aborted")}let z=a.map(m=>{let l=m.value;return l?l.inner??l.resource:null}),V=new Float32Array(g.buffer.slice(g.byteOffset+n,g.byteOffset+u)),D;try{D=t.render.createMaterial(V,z,R)}catch(m){for(let l of v)l.destroy();throw m}let B=a.reduce((m,l)=>m+(l.value?.residentKib??0),0);return{resource:{destroy:()=>{D.destroy();for(let m of v)m.destroy()}},residentKib:B}}}),P}export{De as installWorker,Ne as pbrSkinnedVariants,Le as pbrVariants};
