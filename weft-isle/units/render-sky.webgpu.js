var X=`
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
  @align(16) bloom: vec4<f32>,
  @align(16) grade: vec4<f32>,
}

`,L=`
struct SkyBlock {
  @align(16) sun: vec4<f32>,
  @align(16) disc: vec4<f32>,
  @align(16) map: vec4<f32>,
  @align(16) night: vec4<f32>,
}

`,Y=[[1,0,0,0,0,-1,0,-1,0],[-1,0,0,0,0,1,0,-1,0],[0,1,0,1,0,0,0,0,1],[0,-1,0,1,0,0,0,0,-1],[0,0,1,1,0,0,0,-1,0],[0,0,-1,-1,0,0,0,-1,0]],j=(t,a)=>{let e=Y[a],r=t/5;return[e[0],e[1],e[2],(1<<t)/64,e[3],e[4],e[5],r*r,e[6],e[7],e[8],0]},H=`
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
`,J=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,$=64,R=`
fn sky(d: vec3<f32>, dip: f32, low: f32) -> vec3<f32> {
  let el = asin(clamp(d.y, -1.0, 1.0)) + dip;
  let round = acos(clamp(dot(d.xz, sk.map.xy) / max(length(d.xz), 1e-5), -1.0, 1.0)) * 0.318309886;
  let v = sqrt(abs(el) / (1.570796327 + sign(el) * dip)) * sign(el) * 0.5 + 0.5;
  let at = vec2(clamp(round * 32.0, 0.5, 31.5) * 0.015625, mix(clamp(v, 0.015625, 0.484375), clamp(v, 0.515625, 0.984375), step(-0.003, el)) * 0.5 + low);
  let q = 1.64 - 1.6 * dot(d, sk.sun.xyz);
  let haze = textureSampleLevel(t_sky, s_sky, at + vec2(0.5, 0.0), 0.0).rgb * (0.028647890 / (q * sqrt(q)));
  return textureSampleLevel(t_sky, s_sky, at, 0.0).rgb + haze + sk.night.rgb;
}
`,K=(t="0.0")=>`struct SkyOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex fn vs_sky(@builtin(vertex_index) i: u32) -> SkyOut {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  let m = transpose(frame.view_proj);
  let turn = select(-1.0, 1.0, dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0); // orthographic (row 3 is 0): one way for all
  let ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  return SkyOut(vec4(p, ${t}, 1.0), ray);
}
`,Q=(t,a,e,r)=>`${t}${a}${e}
@group(0) @binding(0) var<uniform> sk: SkyBlock;
@group(0) @binding(1) var t_sky: texture_2d<f32>;
@group(0) @binding(2) var s_sky: sampler;
@group(0) @binding(3) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<uniform> lighting: LightingBlock;
${R}${r?"":H+J}
${K()}@fragment fn fs_sky(in: SkyOut) -> @location(0) vec4<f32> {
  let d = normalize(in.ray);
  let disc = (1.0 - smoothstep(0.0042075, 0.0051425, length(d - sk.sun.xyz))) * smoothstep(-0.001, 0.001, d.y + sk.sun.w);
  let c = (sky(d, sk.sun.w, sk.disc.w * 0.5 - 0.5) + sk.disc.rgb * disc) * lighting.exposure_flags.x;
  return vec4(${r?"min(c, vec3(65000.0))":"srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)))"}, 1.0);
}
`,W=t=>`${t}
struct Face { mid: vec4<f32>, col: vec4<f32>, row: vec4<f32> }
@group(0) @binding(0) var<uniform> sk: SkyBlock;
@group(0) @binding(1) var t_sky: texture_2d<f32>;
@group(0) @binding(2) var s_sky: sampler;
@group(0) @binding(3) var<uniform> face: Face;
${R}
@vertex fn vs_cube(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
@fragment fn fs_cube(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let p = fc.xy * face.mid.w * 2.0 - 1.0;
  let n = normalize(face.mid.xyz + face.col.xyz * p.x + face.row.xyz * p.y);
  let t = normalize(cross(n, n.yzx + vec3(0.31, 0.17, 0.0)));
  let b = cross(n, t);
  let a2 = face.col.w * face.col.w;
  var sum = vec4(0.0);
  for (var i = 0u; i < ${$}u; i++) {
    let u = (f32(i) + 0.5) / ${$}.0;
    let phi = 6.283185307 * f32(reverseBits(i) >> 1u) / 2147483648.0;
    let c2 = (1.0 - u) / (1.0 + (a2 - 1.0) * u);
    let c = sqrt(c2);
    let h = (t * cos(phi) + b * sin(phi)) * sqrt(max(1.0 - c2, 0.0)) + n * c;
    let l = 2.0 * c * h - n;
    let w = max(dot(n, l), 0.0);
    sum += vec4(sky(normalize(l), 0.0, 0.0) * w, w);
  }
  return vec4(sum.rgb / sum.w, 1.0);
}
`,p=64,v=32,q=2,E=p*4,Z=16/4+3,d=32/4,O=48/4+3,ee=class{constructor(t){this.turned=t}head=new Float32Array(64/4);version=0;mip=6;pictures=0;fresh=[0,0];serial=0;newer=!1;all=!1;full=!1;came=!1;on(){return this.head[Z]!==0}redraw(){return this.came||(this.full=!1),this.came=!1,this.newer&&(this.all||this.mip===6)&&(this.mip=0,this.newer=!1),this.mip<6&&this.on()}until(){return this.all?6:this.mip+1}done(t){this.mip===0&&this.pictures++,this.fresh[0]=this.mip,this.fresh[1]=t,this.mip=t,this.all=!1}again(){this.newer=!0}read(t,a){let e=this.on(),r=this.head;for(let u=0,o=a>>>2;u<r.length;u++)r[u]=t[o+u];this.version++,this.on()&&r[O]!==this.serial&&(this.serial=r[O],this.newer=!0);let l=r[d+2]===0&&r[d+3]>=v;l&&!this.full&&(this.all=!0),this.full=l,this.came=!0,this.on()!==e&&this.turned(!e)}},f=256;function te(t,a){let e=t.device,r=t.graph,l=GPUShaderStage.FRAGMENT,u=GPUShaderStage.VERTEX,o=e.createBuffer({label:"sky",size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),m=e.createTexture({label:"sky-table",size:[p,v*q],format:"rgb9e5ufloat",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),y=e.createTexture({label:"sky-cube",size:[64,64,6],mipLevelCount:6,format:"rgba16float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}),F=e.createSampler({magFilter:"linear",minFilter:"linear"}),C=m.createView(),b=e.createBuffer({label:"sky-faces",size:36*f,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),h=new Float32Array(36*f/4),x=[];for(let i=0;i<6;i++)for(let s=0;s<6;s++)h.set(j(i,s),(i*6+s)*f/4),x.push({label:"sky-cube",colorAttachments:[{view:y.createView({dimension:"2d",baseMipLevel:i,mipLevelCount:1,baseArrayLayer:s,arrayLayerCount:1}),loadOp:"clear",storeOp:"store"}]});e.queue.writeBuffer(b,0,h);let k=i=>e.createBindGroupLayout({label:"sky",entries:[{binding:0,visibility:l,buffer:{type:"uniform"}},{binding:1,visibility:l,texture:{}},{binding:2,visibility:l,sampler:{}},...i]}),_=[{binding:0,resource:{buffer:o}},{binding:1,resource:C},{binding:2,resource:F}],w=k([{binding:3,visibility:l,buffer:{type:"uniform",hasDynamicOffset:!0}}]),N=e.createBindGroup({layout:w,entries:[..._,{binding:3,resource:{buffer:b,size:48}}]}),z=e.createShaderModule({label:"sky-cube",code:W(L)}),A=e.createRenderPipeline({label:"sky-cube",layout:e.createPipelineLayout({bindGroupLayouts:[w]}),vertex:{module:z,entryPoint:"vs_cube"},fragment:{module:z,entryPoint:"fs_cube",targets:[{format:"rgba16float"}]}}),P=k([{binding:3,visibility:u,buffer:{type:"uniform"}},{binding:4,visibility:l,buffer:{type:"uniform"}}]),D=e.createBindGroup({layout:P,entries:[..._,{binding:3,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.ring,offset:256,size:512}}]}),M=e.createPipelineLayout({bindGroupLayouts:[P]}),I=i=>{let s=e.createShaderModule({label:"sky",code:Q(t.structs,X,L,i.hdr)});return e.createRenderPipeline({label:"sky",layout:M,vertex:{module:s,entryPoint:"vs_sky"},fragment:{module:s,entryPoint:"fs_sky",targets:i.targets()},depthStencil:{format:i.depthFormat,depthWriteEnabled:!1,depthCompare:`${i.depthCompare}-equal`},multisample:{count:i.samples}})},g=[null,null],U=["",""],B=[0,0],G=[0],V=i=>{if(!a.on()||!i)return;let s=t.main,n=t.mode,c=s.colors[0];(g[n]===null||U[n]!==c||B[n]!==s.samples)&&(g[n]=I(s),U[n]=c,B[n]=s.samples),i.setPipeline(g[n]),i.setBindGroup(0,D),i.draw(3)};return r.addPass({name:"sky-cube",reads:[],writes:[],encode(i){if(!a.redraw())return;let s=a.until();for(let n=a.mip*6;n<s*6;n++){let c=i.beginRenderPass(x[n]);G[0]=n*f,c.setPipeline(A),c.setBindGroup(0,N,G),c.draw(3),c.end()}a.done(s)}},"main"),{cube:y,draw:V,upload(i,s,n,c,S){a.read(S.f32,n),e.queue.writeBuffer(o,0,a.head);let T=a.head[d+3];T>0&&e.queue.writeTexture({texture:m,origin:[0,a.head[d+2]]},S.u8,{offset:n+64,bytesPerRow:E},[p,T])}}}var re=17;function ie(t){let a=t.render.seam,e=t.render.ext;if(!a||!e||e.sky)return;let r=new ee(o=>{u.on=o&&l.cube!==null,u.changed?.()}),l=a.kind==="webgpu"?te(a,r):null(a,r),u=e.sky={on:!1,cube:l.cube,get pictures(){return r.pictures},changed:null,draw:l.draw,fresh:r.fresh,again:()=>r.again(),shown:()=>r.on()};(e.targets??=[])[re]={cap:64+q*v*E,unit:16,dstUnit:16,block:1,upload:l.upload}}var ae=735015191;export{ae as abi,ie as installWorker};
