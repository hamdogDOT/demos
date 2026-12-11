var ne={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},le={size:32,align:16,pos:0,scale:12,rot:16},oe={size:480,align:16,sunDirIntensity:0,sunColorCount:16,lightPosRange:32,lightColorIntensity:96,lightDirInner:160,lightOuterType:224,sh:288,exposureFlags:432,ibl:448,iblReserved:464},H={size:96,align:16,baseColor:0,emissive:16,mrno:32,alphaUv:48,uvOffsetScale:64,reserved:80},I={size:8,align:4,magic:0,version:2,bytes:4},V={size:16,align:4,textureMask:0,flags:4,emissiveAvg:8,ormAvg:12},C={size:176,align:4,sh:0,intensity:144,cubeSize:148,mipCount:152,lutSize:156,gpuOffset:160,reserved:164},Y={Main:1,Shadow:2,Text:3},Z={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16},G={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},se=t=>{let o=t.lutSize*t.lutSize*4;for(let d=0;d<t.mipCount;d++)o+=6*Math.max(1,t.cubeSize>>d)**2*8;return o},ce=`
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

`,ue=`
struct MaterialParams {
  @align(16) base_color: vec4<f32>,
  @align(16) emissive: vec4<f32>,
  @align(16) mrno: vec4<f32>,
  @align(16) alpha_uv: vec4<f32>,
  @align(16) uv_offset_scale: vec4<f32>,
  @align(16) reserved: vec4<f32>,
}

`,fe=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,ge=`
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

`,de=`
struct MaterialParams {
  vec4 base_color; // offset 0
  vec4 emissive; // offset 16
  vec4 mrno; // offset 32
  vec4 alpha_uv; // offset 48
  vec4 uv_offset_scale; // offset 64
  vec4 reserved; // offset 80
}; // size 96

`,ve=`
struct MeshTableRow {
  vec4 dequant_scale; // offset 0
  vec4 dequant_offset; // offset 16
}; // size 32

`,me=256,re=1024,Re=Y.Main,Pe=Y.Shadow,Se=Y.Text,pe=48,_e=256,ke=re*le.size,Ae=re*4,De=_e*pe,he=ce+ue+fe,J=ge+de+ve,O=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:2,format:"float16x2",offset:0}]}],X=4,$=9,W=10;function ie(){let t=new Float32Array(H.size/4);return t.set([1,1,1,1],0),t.set([0,0,0,1],4),t.set([1,1,1,1],8),t.set([0,0,0,0],12),t.set([0,0,1,1],16),t}var ae=[[255,255,255,255],[128,128,255,255]];function be(t,o,d,h){let e=t.device,E=GPUShaderStage.FRAGMENT,U=GPUShaderStage.VERTEX,N=e.createBuffer({size:t.caps.maxMaterials*H.size,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"material-table"}),A=e.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",maxAnisotropy:4}),D=e.createBindGroupLayout({label:"material",entries:[{binding:0,visibility:E,sampler:{type:"filtering"}},...[1,2,3,4,5].map(m=>({binding:m,visibility:E,texture:{sampleType:"float"}}))]}),R=ae.map(m=>{let l=e.createTexture({size:[1,1],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,label:"material-default"});return e.queue.writeTexture({texture:l},new Uint8Array(m),{bytesPerRow:4},[1,1]),l.createView()}),S=(m,l,a)=>{e.queue.writeBuffer(N,a*H.size,m);let n=l.map((p,k)=>{let y=p?t.texture(p):void 0;return y?y.createView():R[k===2?1:0]});t.matBinds[a]=e.createBindGroup({layout:D,entries:[{binding:0,resource:A},...n.map((p,k)=>({binding:k+1,resource:p}))]}),t.materialLive[a]=1,t.dropBundles()};S(ie(),[null,null,null,null,null],0);let B=e.createBindGroupLayout({label:"frame-pbr",entries:[{binding:0,visibility:U|E,buffer:{type:"uniform"}},{binding:1,visibility:U,buffer:{type:"read-only-storage"}},{binding:2,visibility:U,buffer:{type:"read-only-storage"}},{binding:3,visibility:U|E,buffer:{type:"uniform"}},{binding:4,visibility:U,buffer:{type:"read-only-storage"}},{binding:5,visibility:E,buffer:{type:"read-only-storage"}},{binding:6,visibility:E,texture:{sampleType:"float",viewDimension:"cube"}},{binding:7,visibility:E,texture:{sampleType:"float"}},{binding:8,visibility:E,sampler:{type:"filtering"}},...o?o.bglEntries():[],...d?[d.bglEntry()]:[],...h?[h.bglEntry()]:[]]}),z=e.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",addressModeW:"clamp-to-edge",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),i=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,f=(m,l,a)=>e.createBindGroup({layout:B,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:ne.size}},{binding:1,resource:{buffer:t.instances}},{binding:2,resource:{buffer:t.index}},{binding:3,resource:{buffer:t.ring,offset:me,size:oe.size}},{binding:4,resource:{buffer:t.meshTable()}},{binding:5,resource:{buffer:N}},{binding:6,resource:m.createView({dimension:"cube"})},{binding:7,resource:l.createView()},{binding:8,resource:z},...o?o.bindEntries():[],...d?[d.bindEntry()]:[],...h?[{binding:13,resource:h.view(a)}]:[]]}),r=null,s=()=>r??={cube:e.createTexture({size:[1,1,6],format:"rgba16float",usage:i,label:"env-none"}),lut:e.createTexture({size:[1,1],format:"rg16float",usage:i,label:"env-lut-none"}),binds:new Map},u=new Map,v=0,g=0,b=(m,l)=>{let a=(m!==0?u.get(m):void 0)??s(),n=a.binds.get(l);return n||a.binds.set(l,n=f(a.cube,a.lut,l)),n},c=()=>b(0,0),x=[],T=d?[...O,d.vbLayout]:O,L=h?[...O,h.vbLayout]:O;h?.onChange(()=>{for(let m of u.values())m.binds.clear();r?.binds.clear(),x.length!==0&&M(b(v,g))});let P=null,M=m=>{if(m!==P){P=m;for(let l=0;l<x.length;l++)t.setPipeline(x[l].p,x[l].pipe,m,x[l].vb,!0);t.dropBundles()}};return{addPipelines(m,l,a){let n=e.createPipelineLayout({bindGroupLayouts:[B,D,t.drawBgl]}),p=new Map;P??=c();let k=(_,w)=>{let F=l[_].skinned||h?4:3;x.push({p:m+_,pipe:w,vb:F}),t.setPipeline(m+_,w,P,F,!0)},y=l.map(_=>{let w=p.get(_.wgsl);return w||(w=e.createShaderModule({code:t.structs+he+_.wgsl,label:"unit-pipeline"}),p.set(_.wgsl,w)),{layout:n,vertex:_.skinned?{module:w,entryPoint:d.stages.pbrEntry,buffers:T}:{module:w,entryPoint:_.indexed?"vs_pbr_indexed":"vs_pbr",buffers:L},fragment:{module:w,entryPoint:"fs_pbr",constants:{HDR:t.mainFormat==="rgba16float"?1:0},targets:[{format:t.mainFormat,..._.blend?{blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}:{}}]},primitive:{topology:"triangle-list",cullMode:_.cull},depthStencil:{format:t.depthFormat,depthWriteEnabled:_.depthWrite,depthCompare:"less"}}});if(!a?.async){y.forEach((_,w)=>k(w,e.createRenderPipeline(_)));return}return Promise.all(y.map(_=>e.createRenderPipelineAsync(_))).then(_=>_.forEach((w,F)=>k(F,w)))},createEnvironment(m,l,a){let n=e.createTexture({size:[l.cubeSize,l.cubeSize,6],format:"rgba16float",mipLevelCount:l.mipCount,usage:i,label:"env-cube"}),p=0;for(let _=0;_<l.mipCount;_++){let w=Math.max(1,l.cubeSize>>_),F=6*w*w*8;e.queue.writeTexture({texture:n,mipLevel:_},m,{offset:p,bytesPerRow:w*8,rowsPerImage:w},[w,w,6]),p+=F}let k=e.createTexture({size:[l.lutSize,l.lutSize],format:"rg16float",usage:i,label:"env-lut"});e.queue.writeTexture({texture:k},m,{offset:p,bytesPerRow:l.lutSize*4},[l.lutSize,l.lutSize]);let y={cube:n,lut:k,binds:new Map};return y.binds.set(g,f(n,k,g)),u.set(a,y),{destroy:()=>{u.get(a)===y&&u.delete(a),x.length!==0&&M(b(v,g)),n.destroy(),k.destroy()}}},beginFrame(m,l){x.length!==0&&(v=m,g=h?l:0,M(b(v,g)))},createMaterial(m,l,a){S(m,l,a);let n=t.matBinds[a];return{destroy:()=>{t.matBinds[a]===n&&(t.matBinds[a]=void 0,t.materialLive[a]=0,t.dropBundles())}}}}}function xe(t,o,d,h){let e=t.gl,E=t.st,U=e.createTexture();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,U),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,256*6,Math.max(1,Math.ceil(t.caps.maxMaterials/256))),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA),E.invalidate();let N=ae.map(i=>{let f=e.createTexture();return E.bindTexture0(f),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA8,1,1),e.texSubImage2D(e.TEXTURE_2D,0,0,0,1,1,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array(i)),f}),A=(i,f,r)=>{E.bindTexture0(U),e.texSubImage2D(e.TEXTURE_2D,0,r%256*6,Math.floor(r/256),6,1,e.RGBA,e.FLOAT,i),t.matTex[r]=f.map((s,u)=>(s?t.texture(s):void 0)??N[u===2?1:0]),t.materialLive[r]=1};A(ie(),[null,null,null,null,null],0);let D=(i,f,r,s)=>{let u=e.createTexture(),v=e.createTexture();e.activeTexture(e.TEXTURE0+$),e.bindTexture(e.TEXTURE_CUBE_MAP,u),e.texStorage2D(e.TEXTURE_CUBE_MAP,f,e.RGBA16F,i,i);let g=0;for(let b=0;b<f;b++){let c=Math.max(1,i>>b);for(let x=0;x<6;x++,g+=c*c*4)e.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+x,b,0,0,c,c,e.RGBA,e.HALF_FLOAT,s?s.subarray(g,g+c*c*4):new Uint16Array(c*c*4))}return e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0+W),e.bindTexture(e.TEXTURE_2D,v),e.texStorage2D(e.TEXTURE_2D,1,e.RG16F,r,r),e.texSubImage2D(e.TEXTURE_2D,0,0,0,r,r,e.RG,e.HALF_FLOAT,s?s.subarray(g,g+r*r*2):new Uint16Array(r*r*2)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0),E.invalidate(),S&&B(S),{cube:u,lut:v}},R=new Map,S=null,B=i=>{S=i,e.activeTexture(e.TEXTURE0+$),e.bindTexture(e.TEXTURE_CUBE_MAP,i.cube),e.activeTexture(e.TEXTURE0+W),e.bindTexture(e.TEXTURE_2D,i.lut),e.activeTexture(e.TEXTURE0)},z=D(1,1,1,null);return{addPipelines(i,f,r){t.meshTable();let s=v=>[v.glsl.vs.replace("GLSL_STRUCTS",t.structs+J),v.glsl.fs.replace("GLSL_STRUCTS",t.structs+J)],u=v=>{f.forEach((g,b)=>{let c=v[b];e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Frame"),0),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Draw"),1),e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Lighting"),2),e.useProgram(c);let x=[["u_instances",0],["u_index",1],["u_meshes",2],["u_materials",3],["t_base",X],["t_mr",X+1],["t_normal",X+2],["t_occlusion",X+3],["t_emissive",X+4],["t_env",$],["t_lut",W]];for(let[T,L]of x)e.uniform1i(e.getUniformLocation(c,T),L);o?.glProgram(c),g.skinned||h?.glProgram(c),g.skinned&&d?.glProgram(c),t.setPipeline(i+b,c,{cull:g.cull==="back",blend:g.blend,depthWrite:g.depthWrite})}),E.invalidate(),B(S??z)};if(!r?.async){u(f.map(v=>{let[g,b]=s(v);return t.compile(g,b)}));return}return t.compileAsync(f.map(s)).then(u)},createEnvironment(i,f,r){let s=new Uint16Array(i.buffer,i.byteOffset,i.byteLength>>>1),u=D(f.cubeSize,f.mipCount,f.lutSize,s);return R.set(r,u),{destroy:()=>{R.get(r)===u&&R.delete(r),S===u&&B(z),e.deleteTexture(u.cube),e.deleteTexture(u.lut)}}},beginFrame(i,f){let r=(i!==0?R.get(i):void 0)??z;r!==S&&B(r),h?.glBind(f)},createMaterial(i,f,r){A(i,f,r);let s=t.matTex[r];return{destroy:()=>{t.matTex[r]===s&&(t.matTex[r]=void 0,t.materialLive[r]=0)}}}}}function ye(t){let o=t.seam;!o||!t.ext||t.ext.pbr||(t.ext.pbr=o.kind==="webgpu"?be(o,t.ext.shadow,t.ext.anim,t.ext.lightmap):xe(o,t.ext.shadow,t.ext.anim,t.ext.lightmap))}var Te=`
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
`,we=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,q="sh9_irradiance(N) / PI * occlusion";function K(t,o,d,h){return`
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
${o?o.decl+o.fn:""}${h?h.decl+h.fn:""}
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

${Te}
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

${we}
struct VbIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>${h?.vsIn??""} }
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: vec4<f32>,
  @location(3) uv: vec2<f32>,
  @location(4) ao: f32,${h?.vsOut??""}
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
  o.uv = v.uv;${h?.vs??""}
  return o;
}

@vertex
fn vs_pbr(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(dh.instance_base + ii)); }

@vertex
fn vs_pbr_indexed(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut { return shade(v, load_xf(indices[dh.instance_base + ii])); }
${d??""}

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
${o?`  let Ng = N;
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
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${o?" * shadow_factor(i.world, Ng)":""};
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
  color += diffuse * ${h?h.ambient(q):q};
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
`}var Ee="int ii = gl_InstanceID + int(dh.x);",ze=`int k = gl_InstanceID + int(dh.x);
  int ii = int(texelFetch(u_index, ivec2(k % 1024, k / 1024), 0).r);`;function Q(t,o){return`#version 300 es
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
${o?.vsIn??""}out vec3 v_world;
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
  ${t?ze:Ee}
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
  v_uv = a_uv;${o?.vs??""}
}`}var ee=256;function j(t,o,d){return`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
precision highp samplerCube;
#define ALPHA_BLEND ${t.blend?1:0}
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; };
layout(std140) uniform Lighting { LightingBlock lighting; };
${d?d.decl+d.fn:""}
uniform sampler2D u_materials;
uniform sampler2D t_base;
uniform sampler2D t_mr;
uniform sampler2D t_normal;
uniform sampler2D t_occlusion;
uniform sampler2D t_emissive;
uniform samplerCube t_env;
uniform sampler2D t_lut;
${o?o.decl+o.fn:""}in vec3 v_world;
in vec3 v_n;
in vec4 v_t;
in vec2 v_uv;
in float v_ao;
${d?.fsIn??""}out vec4 o;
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

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${ee}) * 6 + k, m / ${ee}), 0); }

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
${o?`  vec3 Ng = N;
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
    * lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${o?" * shadow_factor(v_world, Ng)":""};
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
  color += diffuse * ${d?d.ambient(q):q};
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
}`}var te=19799,Le=5;function Ue(t,o){let d=[],h=t?.wgsl,e=t?.glsl,E=o?.wgsl,U=o?.glsl;for(let N=0;N<8;N++){let A=(N&1)===1,D=(N&2)===2,R=(N&4)===4;d.push({wgsl:K({mask:D,blend:!1},h,void 0,E),glsl:{vs:Q(A,U),fs:j({mask:D,blend:!1},e,U)},indexed:A,cull:R?"none":"back",blend:!1,depthWrite:!0})}for(let N of[!1,!0])for(let A of[!1,!0])d.push({wgsl:K({mask:!1,blend:!0},h,void 0,E),glsl:{vs:Q(A,U),fs:j({mask:!1,blend:!0},e,U)},indexed:A,cull:N?"none":"back",blend:!0,depthWrite:!1});return d}function Ne(t,o){return[!1,!0].map(d=>({wgsl:K({mask:d,blend:!1},o?.wgsl,t.stages.pbrWgsl),glsl:{vs:t.stages.pbrGlslVs,fs:j({mask:d,blend:!1},o?.glsl)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,skinned:!0}))}function Be(t){ye(t.render);let o=performance.now(),d=Ue(t.render.ext?.shadow,t.render.ext?.lightmap),h=t.render.seam,e=t.options?.pipelines==="sync",E=!e&&(!h||!("parallelCompile"in h)||h.parallelCompile),U=t.render.ext?.anim,N=U?Ne(U,t.render.ext?.shadow):[],A=Promise.all([t.render.addPipelines(4,d,{async:!e}),...N.map((z,i)=>t.render.addPipelines(18+2*i,[z],{async:!e}))]).then(()=>{t.report?.("render-pbr.pipelines",{count:d.length+N.length,ms:+(performance.now()-o).toFixed(1),async:E})});t.addLoader({kind:Z.Environment,async load(z,i,f){let r=new Uint8Array(await(await t.fetchBytes(z,i)).arrayBuffer()),s=new DataView(r.buffer,r.byteOffset,r.byteLength),u=r.byteLength>=I.size&&s.getUint16(0,!0)===te,v=u?s.getUint16(2,!0):0,g=u?s.getUint32(4,!0):0;if(!u||g<I.size||(v===1?g!==r.byteLength:g>r.byteLength))throw{assetError:G.Decode};let b=r.subarray(0,g),c=t.render.ext?.pbr;if(v!==2||g<I.size+C.size||!c)return{resource:{destroy(){}},residentKib:0,meta:b};let x=I.size,T={cubeSize:s.getUint32(x+C.cubeSize,!0),mipCount:s.getUint32(x+C.mipCount,!0),lutSize:s.getUint32(x+C.lutSize,!0)},L=s.getUint32(x+C.gpuOffset,!0);if(T.mipCount===0)return{resource:{destroy(){}},residentKib:0,meta:b};let P=se(T);if(T.cubeSize===0||T.cubeSize>2048||T.mipCount>12||T.cubeSize>>T.mipCount-1===0||T.lutSize===0||T.lutSize>1024||L<g||(L&1)!==0||L+P>r.byteLength)throw{assetError:G.Decode};return{resource:c.createEnvironment(r.subarray(L,L+P),T,f),residentKib:Math.ceil(P/1024),meta:b}}});let D=(z,i,f,r)=>{let s=[],u=0;for(let v=0;v<Le;v++){if(!(r&1<<v)){s.push(null);continue}if(f+8*(u+1)>z.byteLength)throw{assetError:G.Decode};s.push(i.getBigUint64(f+8*u++,!0))}return s},R={pending:0,swapped:0,failed:0},S=()=>t.report?.("render-pbr.textures",{...R}),B=(z,i,f,r,s,u,v)=>{let g=new Float32Array(z.buffer.slice(z.byteOffset+f,z.byteOffset+r)),b=D(z,i,s,u),c=g.slice();for(let a=0;a<4;a++)c[a]*=g[20+a];let x=i.getUint32(r+V.flags,!0);if(u&16){let a=x&2?i.getUint32(r+V.emissiveAvg,!0):0,n=2**-(a>>>24)/255;for(let p=0;p<3;p++)c[4+p]*=(a>>>8*p&255)*n}if(u&2&&x&2){let a=i.getUint32(r+V.ormAvg,!0);c[9]*=(a&255)/255,c[8]*=(a>>>8&255)/255}i.getUint32(f+H.alphaUv+12,!0)&1&&(c[3]=1);let T=new AbortController,L=[],P=0;for(let a of b){if(a===null){L.push(Promise.resolve(null));continue}P+=t.depResidentKib?.(a)??0,L.push(t.loadDep(a,T.signal,{low:!0}))}let M=t.render.createMaterial(c,[null,null,null,null,null],v),m=!1,l=[];return R.pending++,S(),Promise.allSettled(L).then(a=>{R.pending--;let n=[],p=null;for(let y of a)y.status==="fulfilled"?y.value&&n.push(y.value.resource):p??=y.reason;if(m||p!==null){for(let y of n)y.destroy();if(!m){R.failed++;let y=p?.assetError!==void 0?`asset error ${p.assetError}`:String(p);console.warn(`weft: material ${v}: a texture did not load (${y}); it stays in its average colour`)}S();return}let k=a.map(y=>{let _=y.value;return _?_.inner??_.resource:null});try{M=t.render.createMaterial(g,k,v),l=n,R.swapped++}catch(y){for(let _ of n)_.destroy();R.failed++,console.warn(`weft: material ${v}: ${String(y)}`)}S()}),{resource:{destroy:()=>{m=!0,T.abort(),M.destroy();for(let a of l)a.destroy()}},residentKib:P}};return t.addLoader({kind:Z.Material,gpuKind:"material",async load(z,i,f){let r=new Uint8Array(await(await t.fetchBytes(z,i)).arrayBuffer()),s=new DataView(r.buffer,r.byteOffset,r.byteLength),u=I.size,v=u+H.size,g=v+V.textureMask,b=v+V.size;if(r.byteLength<b||s.getUint16(0,!0)!==te||s.getUint32(4,!0)!==r.byteLength)throw{assetError:G.Decode};let c=s.getUint32(g,!0);if((s.getUint32(v+V.flags,!0)&1)!==0)return B(r,s,u,v,b,c,f);let x=D(r,s,b,c).map(n=>n===null?null:t.loadDep(n,i)),T=await Promise.allSettled(x.map(n=>n??Promise.resolve(null))),L=[],P=null;for(let n of T)n.status==="fulfilled"?n.value&&L.push(n.value.resource):P??=n.reason;if(P!==null||i.aborted){for(let n of L)n.destroy();throw P??i.reason??new Error("aborted")}let M=T.map(n=>{let p=n.value;return p?p.inner??p.resource:null}),m=new Float32Array(r.buffer.slice(r.byteOffset+u,r.byteOffset+v)),l;try{l=t.render.createMaterial(m,M,f)}catch(n){for(let p of L)p.destroy();throw n}let a=T.reduce((n,p)=>n+(p.value?.residentKib??0),0);return{resource:{destroy:()=>{l.destroy();for(let n of L)n.destroy()}},residentKib:a}}}),A}export{Be as installWorker,Ne as pbrSkinnedVariants,Ue as pbrVariants};
