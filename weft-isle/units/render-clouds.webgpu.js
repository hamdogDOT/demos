var H=`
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

`,N=`
struct CloudBlock {
  @align(16) at: vec4<f32>,
  @align(16) shape: vec4<f32>,
  @align(16) sun: vec4<f32>,
  @align(16) light: vec4<f32>,
  @align(16) sky: vec4<f32>,
  @align(16) air: vec4<f32>,
  @align(16) ground: vec4<f32>,
  @align(16) shade: vec4<f32>,
}

`,J=`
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
`,K=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`,Q=[[1,0,0,0,0,-1,0,-1,0],[-1,0,0,0,0,1,0,-1,0],[0,1,0,1,0,0,0,0,1],[0,-1,0,1,0,0,0,0,-1],[0,0,1,1,0,0,0,-1,0],[0,0,-1,-1,0,0,0,-1,0]],Z=(t,o)=>{let a=Q[o],e=t/5;return[a[0],a[1],a[2],(1<<t)/64,a[3],a[4],a[5],e*e,a[6],a[7],a[8],0]},ee=(t="0.0")=>`struct SkyOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex fn vs_sky(@builtin(vertex_index) i: u32) -> SkyOut {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0;
  let m = transpose(frame.view_proj);
  let turn = select(-1.0, 1.0, dot(m[3].xyz, cross(m[0].xyz, m[1].xyz)) > 0.0); // orthographic (row 3 is 0): one way for all
  let ray = cross(m[0].xyz - p.x * m[3].xyz, m[1].xyz - p.y * m[3].xyz) * turn;
  return SkyOut(vec4(p, ${t}, 1.0), ray);
}
`,re="ray.y * 1.0e-9",ae=`
u1 hash(u1 x) {
  u1 a = x * 747796405u + 2891336453u;
  u1 b = ((a >> ((a >> 28u) + 4u)) ^ a) * 277803737u;
  return (b >> 22u) ^ b;
}
f2 spot(f2 c, f1 n, u1 s) {
  f2 w = c - floor((c + 0.5) / n) * n;
  u1 h = hash(u1(w.x) + u1(w.y) * 512u + s * 262144u);
  return vec2(f1(h & 65535u), f1(h >> 16u)) / 65535.0;
}
f1 waves(f2 uv, f1 n, u1 s) {
  f2 q = uv * n;
  f2 c = floor(q);
  f2 f = q - c;
  f2 e = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  f1 a = dot(spot(c, n, s) * 2.0 - 1.0, f);
  f1 b = dot(spot(c + vec2(1.0, 0.0), n, s) * 2.0 - 1.0, f - vec2(1.0, 0.0));
  f1 d = dot(spot(c + vec2(0.0, 1.0), n, s) * 2.0 - 1.0, f - vec2(0.0, 1.0));
  f1 g = dot(spot(c + 1.0, n, s) * 2.0 - 1.0, f - 1.0);
  return mix(mix(a, b, e.x), mix(d, g, e.x), e.y);
}
f1 cells(f2 uv, f1 n, u1 s) {
  f2 q = uv * n;
  f2 c = floor(q);
  f1 m = 1.0;
  for (i1 y = -1; y < 2; y++) {
    for (i1 x = -1; x < 2; x++) {
      f2 o = c + vec2(f1(x), f1(y));
      f2 v = o + spot(o, n, s) - q;
      m = min(m, dot(v, v));
    }
  }
  return 1.0 - sqrt(m);
}
f4 noise(f2 at) {
  f2 uv = at + vec2(waves(at, 4.0, 14u) + waves(at, 9.0, 16u) * 0.4, waves(at, 4.0, 15u) + waves(at, 9.0, 17u) * 0.4) * 0.09;
  f1 a = waves(uv, 7.0, 1u) + waves(uv, 14.0, 2u) * 0.5 + waves(uv, 28.0, 3u) * 0.25 + waves(uv, 56.0, 4u) * 0.125 + waves(uv, 112.0, 5u) * 0.0625;
  f1 b = cells(uv, 12.0, 6u) * 0.6 + cells(uv, 24.0, 7u) * 0.28 + cells(uv, 48.0, 8u) * 0.12;
  f1 c = cells(uv, 16.0, 9u) * 0.5 + cells(uv, 32.0, 10u) * 0.3 + cells(uv, 64.0, 11u) * 0.2;
  f1 d = waves(uv, 3.0, 12u) + waves(uv, 6.0, 13u) * 0.4;
  return vec4(smoothstep(0.08, 0.96, a + b * 0.9), smoothstep(0.3, 0.82, c), clamp(d * 1.1 + 0.5, 0.0, 1.0), 1.0);
}
`,C=`
f1 region(f2 uv, f1 lod) {
  return tx(vec2(uv.x * 0.16 - uv.y * 0.12, uv.x * 0.12 + uv.y * 0.16) + vec2(0.37, 0.11), max(lod - 2.25, 0.0)).z * 0.44 - 0.11 - ck.shape.x;
}
f1 field(f2 uv, f1 lod, f1 more) {
  return (tx(uv, lod).x * 0.78 + more) * ck.shape.y;
}
f2 hit(f1 y, f1 h) {
  f1 e = y * 6360000.0;
  f1 k = (12720000.0 + h) * h;
  f1 q = sqrt(e * e + k);
  return vec2(k / (q + e), q / 6360000.0);
}
f1 lobe(f1 g, f1 c) {
  f1 q = 1.0 + g * g - 2.0 * g * c;
  return (1.0 - g * g) / (q * sqrt(q));
}
`,te=`
f1 cloud_shade(f3 p) {
  f1 v = max((tx(ck.ground.xy + p.xz * ck.at.z - p.y * ck.ground.zw, 1.5).x * 0.78 + ck.shade.x) * ck.shape.y, 0.0);
  return 0.1 + 0.9 * exp(-0.5 * ck.shape.z * v * v / (0.8 + v));
}
f1 cloud_sun() { return ck.shade.y; }
`,ie=(t,o,a,e)=>({decl:t.decl+o,fn:`${t.fn.replace(/\bshadow_factor\(/g,"shadow_map(")}${a}${e}`,sun:" * cloud_sun()"}),F=`f1 c = dot(d, ck.sun.xyz);
  f1 near = min(lobe(0.76, c), 9.0) * 0.32 + lobe(-0.25, c) * 0.3;`,le=[`${C}
f4 clouds(f3 d, f1 px, f1 jit) {
  f2 far = hit(max(d.y, 0.0), ck.at.w);
  f2 uv = ck.at.xy + d.xz * (far.x * ck.at.z);
  f1 lod = clamp(log2(512.0 * ck.at.z * far.x * px) - 0.5 * log2(far.y), 0.0, 9.0);
  f1 more = region(uv, lod);
  f1 v = field(uv, lod, more);
  f1 puff = tx(vec2(uv.x * 4.0 + uv.y * 3.0, uv.y * 4.0 - uv.x * 3.0), min(lod + 2.32, 9.0)).y;
  f1 full = max(v + (puff - 0.55) * 0.26 * ck.shape.y, 0.0);
  f1 over = max(field(uv + ck.sun.xz * ck.sun.w, lod + 1.0, more), 0.0);
  f1 deep = full * full / (0.8 + full) * 0.5 * ck.shape.z;
  f1 s = deep * 0.3 + over * over / (0.8 + over) * 0.3 * ck.shape.z;
  ${F}
  f1 lit = near * exp(-s) + 0.62 * exp(-s * 0.22);
  f3 col = ck.light.rgb * (lit * 0.3183) + ck.sky.rgb * (0.6 + 0.4 / (1.0 + full));
  f3 clear = exp(-ck.air.rgb * far.x);
  f1 alpha = (1.0 - exp(-deep)) * (smoothstep(0.0, 0.01, d.y) * ck.air.w);
  return vec4(col * clear, clear.g) * alpha;
}
`,`${C}
f4 clouds(f3 d, f1 px, f1 jit) {
  f2 a = hit(max(d.y, 0.0), ck.at.w);
  f2 b = hit(max(d.y, 0.0), ck.at.w + ck.shape.w);
  f1 step1 = 1.0 / STEPS.0;
  f1 way1 = min(b.x - a.x, 5.0 * ck.shape.w);
  f1 thick = min(ck.shape.z * step1 * way1 / ck.shape.w, 1.4);
  f1 lod = clamp(log2(512.0 * ck.at.z * max(a.x * px / sqrt(a.y), way1 * step1 * 0.3)), 0.0, 9.0);
  ${F}
  f1 more = region(ck.at.xy + d.xz * ((a.x + way1 * 0.3) * ck.at.z), lod);
  f3 sum = vec3(0.0);
  f1 left = 1.0;
  f1 way = 0.0;
  for (i1 i = 0; i < STEPS; i++) {
    f1 h = (f1(i) + jit) * step1;
    f1 t = a.x + way1 * h;
    f2 uv = ck.at.xy + d.xz * (t * ck.at.z);
    f1 k = h * 6.0;
    f2 fine = vec2(uv.x * 4.0 + uv.y * 3.0, uv.y * 4.0 - uv.x * 3.0) + floor(k) * vec2(0.37, 0.61);
    f1 puff = mix(tx(fine, min(lod + 2.32, 9.0)).y, tx(fine + vec2(0.37, 0.61), min(lod + 2.32, 9.0)).y, smoothstep(0.0, 1.0, fract(k)));
    f1 v = field(uv, max(lod, 3.5), more);
    f1 full = clamp((v - h * h * 1.1 - (1.0 - puff) * (0.6 + 0.6 * h)) * 1.5, 0.0, 1.0) * smoothstep(0.0, 0.12, h);
    f1 w = field(uv + ck.sun.xz * (ck.sun.w * (1.1 - h)), lod + 1.0, more);
    f1 s = (clamp(sqrt(max(w, 0.0)) - h, 0.0, 1.0) * 0.5 + full * 0.1) * ck.shape.z;
    f1 keep = exp(-full * thick);
    f3 col = ck.light.rgb * ((near * exp(-s) + 0.62 * exp(-s * 0.22)) * 0.3183) + ck.sky.rgb * (0.5 + 0.45 * h);
    f1 part = left * (1.0 - keep);
    sum = sum + col * part;
    way = way + t * part;
    left = left * keep;
  }
  f1 alpha = 1.0 - left;
  f3 clear = exp(-ck.air.rgb * (way / max(alpha, 0.0001)));
  return vec4(sum * clear, alpha * clear.g) * (smoothstep(0.0, 0.01, d.y) * ck.air.w);
}
`.replaceAll("STEPS","10")],oe={f1:"f32",f2:"vec2<f32>",f3:"vec3<f32>",f4:"vec4<f32>",u1:"u32",u3:"vec3<u32>",i1:"i32"},P=t=>t.replace(/\b([fui]\d) (\w+)\(([^)]*)\) \{/g,(o,a,e,f)=>`fn ${e}(${f.replace(/([fui]\d) (\w+)/g,"$2: $1")}) -> ${a} {`).replace(/\b[fui]\d (\w+) =/g,"var $1 =").replace(/\b[fui]\d\b/g,o=>oe[o]),j=`@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
`,se=`${j}${P(ae)}
@group(0) @binding(0) var above: texture_2d<f32>;
@fragment fn fs(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> { return noise(p.xy / 512.0); }
@fragment fn fs_mip(@builtin(position) p: vec4<f32>) -> @location(0) vec4<f32> {
  let q = vec2<i32>(p.xy) * 2;
  return (textureLoad(above, q, 0) + textureLoad(above, q + vec2(1, 0), 0) + textureLoad(above, q + vec2(0, 1), 0) + textureLoad(above, q + 1, 0)) * 0.25;
}
`,V=t=>`${N}
@group(0) @binding(0) var<uniform> ck: CloudBlock;
@group(0) @binding(1) var t_noise: texture_2d<f32>;
@group(0) @binding(2) var s_noise: sampler;
fn tx(uv: vec2<f32>, lod: f32) -> vec4<f32> { return textureSampleLevel(t_noise, s_noise, uv, lod); }
${P(le[t])}`,ne=(t,o,a)=>`${t}${H}${V(o)}
@group(0) @binding(3) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<uniform> lighting: LightingBlock;
${a?"":J+K}
${ee(re)}@fragment fn fs(in: SkyOut) -> @location(0) vec4<f32> {
  let d = normalize(in.ray);
  let taa = f32((frame.flags >> 3u) & 1u);
  let jit = mix(0.5, fract(52.9829189 * fract(dot(in.pos.xy + f32(frame.frame_index & 63u) * 5.588238, vec2(0.06711056, 0.00583715)))), taa);
  let c = clouds(d, length(fwidth(d)) * 0.7, jit);
  ${a?"return vec4(min(c.rgb * lighting.exposure_flags.x, vec3(65000.0)), c.a);":"return vec4(srgb_oetf(clamp(pbr_neutral(c.rgb / max(c.a, 0.0001) * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))) * c.a, c.a);"}
}
`,ue=`${V(0)}${j}
struct Face { mid: vec4<f32>, col: vec4<f32>, row: vec4<f32> }
@group(0) @binding(3) var<uniform> face: Face;
@fragment fn fs(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> {
  let p = fc.xy * face.mid.w * 2.0 - 1.0;
  return clouds(normalize(face.mid.xyz + face.col.xyz * p.x + face.row.xyz * p.y), 2.0 * face.mid.w + face.col.w * 1.5, 0.5);
}
`,_=30,fe=t=>ie(t,`${N}
@group(0) @binding(${_}) var<uniform> ck: CloudBlock;
@group(0) @binding(${_+1}) var t_clouds: texture_2d<f32>;
@group(0) @binding(${_+2}) var s_clouds: sampler;
`,P(te).replace("tx(","textureSampleLevel(t_clouds, s_clouds, "),`fn shadow_factor(world: vec3<f32>, n: vec3<f32>) -> f32 { return shadow_map(world, n) * cloud_shade(world); }
`),k=256,T={srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"},M={color:T,alpha:T};function ce(t,o,a){let e=t.device,f=GPUShaderStage.FRAGMENT,z=GPUShaderStage.VERTEX,d=e.createBuffer({label:"clouds",size:128,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});e.queue.writeBuffer(d,0,a.head);let v=e.createTexture({label:"clouds-noise",size:[512,512],mipLevelCount:10,format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT});{let r=e.createShaderModule({label:"clouds-noise",code:se}),i=e.createCommandEncoder(),s=l=>e.createRenderPipeline({label:"clouds-noise",layout:"auto",vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:l,targets:[{format:"rgba8unorm"}]}}),n=s("fs"),u=s("fs_mip");for(let l=0;l<=9;l++){let c=i.beginRenderPass({colorAttachments:[{view:v.createView({baseMipLevel:l,mipLevelCount:1}),loadOp:"clear",storeOp:"store"}]});c.setPipeline(l===0?n:u),l>0&&c.setBindGroup(0,e.createBindGroup({layout:u.getBindGroupLayout(0),entries:[{binding:0,resource:v.createView({baseMipLevel:l-1,mipLevelCount:1})}]})),c.draw(3),c.end()}e.queue.submit([i.finish()])}let p=e.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear",addressModeU:"repeat",addressModeV:"repeat"}),x=[{binding:0,visibility:f,buffer:{type:"uniform"}},{binding:1,visibility:f,texture:{}},{binding:2,visibility:f,sampler:{}}],h=r=>e.createBindGroupLayout({label:"clouds",entries:[...x,...r]}),g=[{binding:0,resource:{buffer:d}},{binding:1,resource:v.createView()},{binding:2,resource:p}],b=h([{binding:3,visibility:z|f,buffer:{type:"uniform"}},{binding:4,visibility:f,buffer:{type:"uniform"}}]),D=e.createBindGroup({layout:b,entries:[...g,{binding:3,resource:{buffer:t.ring,offset:0,size:256}},{binding:4,resource:{buffer:t.ring,offset:256,size:512}}]}),I=e.createPipelineLayout({bindGroupLayouts:[b]}),m=[],y=["",""],w=[0,0],q=(r,i,s)=>{let n=i>>1,u=r.colors[0],l=r.samples;m[i]=null;let c=e.createShaderModule({label:"clouds",code:ne(t.structs,s,r.hdr)});return e.createRenderPipelineAsync({label:"clouds",layout:I,vertex:{module:c,entryPoint:"vs_sky"},fragment:{module:c,entryPoint:"fs",targets:r.targets(M)},depthStencil:{format:r.depthFormat,depthWriteEnabled:!1,depthCompare:`${r.depthCompare}-equal`},multisample:{count:r.samples}}).then($=>{y[n]===u&&w[n]===l&&(m[i]=$)},$=>console.error("[weft/render-clouds] pipeline",$))};t.addVariant(r=>{let i=t.mode^1,s=a.mode();return y[i]=r.main.colors[0],w[i]=r.main.samples,s===0?void 0:q(r.main,i*2+s-1,s-1)});let W=r=>{let i=a.mode();if(i===0||!r)return;let s=t.main,n=t.mode,u=s.colors[0],l=n*2+i-1;(y[n]!==u||w[n]!==s.samples)&&(y[n]=u,w[n]=s.samples,m[n*2]=m[n*2+1]=void 0),m[l]===void 0&&q(s,l,i-1);let c=m[l]??m[l^1];c&&(r.setPipeline(c),r.setBindGroup(0,D),r.draw(3))},B=e.createBuffer({label:"clouds-faces",size:36*k,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),L=new Float32Array(36*k/4),S=[];for(let r=0;r<6;r++)for(let i=0;i<6;i++)L.set(Z(r,i),(r*6+i)*k/4),S.push({label:"clouds-cube",colorAttachments:[{view:o.cube.createView({dimension:"2d",baseMipLevel:r,mipLevelCount:1,baseArrayLayer:i,arrayLayerCount:1}),loadOp:"load",storeOp:"store"}]});e.queue.writeBuffer(B,0,L);let G=h([{binding:3,visibility:f,buffer:{type:"uniform",hasDynamicOffset:!0}}]),X=e.createBindGroup({layout:G,entries:[...g,{binding:3,resource:{buffer:B,size:48}}]}),U=e.createShaderModule({label:"clouds-cube",code:ue}),Y=e.createRenderPipeline({label:"clouds-cube",layout:e.createPipelineLayout({bindGroupLayouts:[G]}),vertex:{module:U,entryPoint:"vs"},fragment:{module:U,entryPoint:"fs",targets:[{format:"rgba16float",blend:M}]}}),E=[0];return t.graph.addPass({name:"clouds-cube",reads:[],writes:[],encode(r){let i=o.fresh[0]*6,s=o.fresh[1]*6;if(i!==s&&(o.fresh[0]=o.fresh[1],a.mode()!==0))for(let n=i;n<s;n++){let u=r.beginRenderPass(S[n]);E[0]=n*k,u.setPipeline(Y),u.setBindGroup(0,X,E),u.draw(3),u.end()}}},"main"),{noise:v,draw:W,onGround:r=>{let i=r,s=r.bglEntries,n=r.bindEntries,u=l=>l.binding+_;i.wgsl=fe(r.wgsl),i.bglEntries=()=>[...s.call(r),...x.map(l=>({...l,binding:u(l)}))],i.bindEntries=()=>[...n.call(r),...g.map(l=>({...l,binding:u(l)}))]},upload(r,i,s,n,u){a.read(u.f32,s),e.queue.writeBuffer(d,0,a.head)}}}var O=48/4+3,R=64/4+3,de=class{constructor(t){this.sky=t,this.head[112/4+1]=1}head=new Float32Array(128/4);version=0;serial=0;mode(){return this.sky.shown()?Math.min(this.head[O],2):0}wanted(){return this.sky.shown()&&this.head[O]===3}read(t,o){let a=this.head;for(let e=0,f=o>>>2;e<a.length;e++)a[e]=t[f+e];this.version++,a[R]!==this.serial&&(this.serial=a[R],this.sky.again())}},A=23;function ve(t){let o=t.render.seam,a=t.render.ext,e=a?.sky;if(!o||!a||!e||a.targets[A])return;let f=new de(e),z=e.draw,d=o.kind==="webgpu"?ce(o,e,f):null(o,e,f);t.options?.clouds==="shadows"&&a.shadow&&d.onGround(a.shadow);let v=a.clouds={noise:d.noise,head:f.head,wanted:()=>f.wanted(),volume:null};e.draw=p=>{z(p),v.volume?.draw(p)||d.draw(p)},a.targets[A]={cap:128,unit:16,dstUnit:16,block:1,upload(p,x,h,g,b){d.upload(p,x,h,g,b),v.volume?.block()}}}var pe=153285860;export{pe as abi,ve as installWorker};
