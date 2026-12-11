var L=`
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
`,S=`
fn srgb_oetf(c: vec3<f32>) -> vec3<f32> {
  return select(1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, c * 12.92, c <= vec3(0.0031308));
}
`;function k(e=!1){return`
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct PostParams { a: vec4<f32>, b: vec4<f32> }
@group(0) @binding(2) var<uniform> params: PostParams;
${e?"@group(0) @binding(3) var bloom_tex: texture_2d<f32>;":""}
${L}
${S}
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }

@vertex
fn vs_post(@builtin(vertex_index) i: u32) -> VsOut {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VsOut;
  o.pos = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2(p.x, 1.0 - p.y);
  return o;
}

fn tap(uv: vec2<f32>) -> vec3<f32> {
  ${e?"let c = mix(textureSampleLevel(hdr, samp, uv, 0.0).rgb, textureSampleLevel(bloom_tex, samp, uv, 0.0).rgb * params.b.x, params.a.w);":"let c = textureSampleLevel(hdr, samp, uv, 0.0).rgb;"}
  return srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0)));
}

fn luma(c: vec3<f32>) -> f32 { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

@fragment
fn fs_post(i: VsOut) -> @location(0) vec4<f32> {
  let m = tap(i.uv);
  if (params.a.z == 0.0) { return vec4(m, 1.0); }
  let px = params.a.xy;
  let nw = luma(tap(i.uv + vec2(-1.0, -1.0) * px));
  let ne = luma(tap(i.uv + vec2(1.0, -1.0) * px));
  let sw = luma(tap(i.uv + vec2(-1.0, 1.0) * px));
  let se = luma(tap(i.uv + vec2(1.0, 1.0) * px));
  let lm = luma(m);
  let lmin = min(lm, min(min(nw, ne), min(sw, se)));
  let lmax = max(lm, max(max(nw, ne), max(sw, se)));
  if (lmax - lmin < max(0.0625, lmax * 0.125)) { return vec4(m, 1.0); }
  var dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
  let reduce = max((nw + ne + sw + se) * (0.25 * 0.125), 1.0 / 128.0);
  let rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + reduce);
  dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * px;
  let a = 0.5 * (tap(i.uv + dir * (1.0 / 3.0 - 0.5)) + tap(i.uv + dir * (2.0 / 3.0 - 0.5)));
  let b = a * 0.5 + 0.25 * (tap(i.uv - dir * 0.5) + tap(i.uv + dir * 0.5));
  let lb = luma(b);
  return vec4(select(b, a, lb < lmin || lb > lmax), 1.0);
}
`}var U="rgba16float";function V(e){let l=e.render.seam??e.gpu.seam;!l||l.kind!=="webgpu"||F(l,e.options?.fxaa!=="0",(e.render.ext??e.gpu.ext)?.bloom)}function F(e,l,u){let t=e.device,o=e.graph;e.setMainFormat(U),o.declareTarget("hdr",{format:U,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o.alias("main-color","hdr");let r=GPUShaderStage.FRAGMENT,p=t.createBindGroupLayout({label:"post",entries:[{binding:0,visibility:r,texture:{sampleType:"float"}},{binding:1,visibility:r,sampler:{type:"filtering"}},{binding:2,visibility:r,buffer:{type:"uniform"}}]}),c=(v,a,n)=>{let s=t.createShaderModule({code:k(n),label:v});return t.createRenderPipeline({label:v,layout:t.createPipelineLayout({bindGroupLayouts:[a]}),vertex:{module:s,entryPoint:"vs_post"},fragment:{module:s,entryPoint:"fs_post",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}})},O=c("post",p,!1),b=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),g=t.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"post-params"}),m=new Float32Array(8),i=u?u.create(t,b):null,x=i===null?null:t.createBindGroupLayout({label:"post-bloom",entries:[{binding:0,visibility:r,texture:{sampleType:"float"}},{binding:1,visibility:r,sampler:{type:"filtering"}},{binding:2,visibility:r,buffer:{type:"uniform"}},{binding:3,visibility:r,texture:{sampleType:"float"}}]}),B=x===null?null:c("post-bloom",x,!0),w=null,y=-1,T=0,h={view:void 0,loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},M={colorAttachments:[h]},G=null,d=-1,R={name:"post",reads:["hdr"],writes:["swapchain"],encode(v,a){let n=i===null?0:u.strength(e.frame),s=!1;if(a.epoch!==d){d=a.epoch;let[_,P]=a.size;m[0]=1/_,m[1]=1/P,m[2]=l?1:0,s=!0,G=t.createBindGroup({layout:p,entries:[{binding:0,resource:a.view("hdr")},{binding:1,resource:b},{binding:2,resource:{buffer:g}}]}),n===0&&i!==null&&i.levels>0&&(i.release(),w=null,y=-1)}if(n>0&&i!==null){if(y!==d){y=d;let[_,P]=a.size;i.resize(_,P,a.view("hdr")),w=t.createBindGroup({layout:x,entries:[{binding:0,resource:a.view("hdr")},{binding:1,resource:b},{binding:2,resource:{buffer:g}},{binding:3,resource:i.view}]}),m[4]=1/i.levels,s=!0}i.encode(v)}n!==T&&(T=n,s=!0),s&&(m[3]=n,t.queue.writeBuffer(g,0,m)),h.view=a.view("swapchain"),h.storeOp=a.storeOp("post","swapchain");let f=v.beginRenderPass(M);f.setPipeline(n>0?B:O),f.setBindGroup(0,n>0?w:G),f.draw(3),f.end()}};o.addPass(R),e.setClearTransform(E)}function E(e){let l=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),u=l(e.r),t=l(e.g),o=l(e.b),r=Math.min(u,t,o),p=r>=.04?.04:Math.sqrt(r/6.25)-r;e.r=u+p,e.g=t+p,e.b=o+p}export{U as HDR_FORMAT,V as installWorker,E as sceneLinearClear};
