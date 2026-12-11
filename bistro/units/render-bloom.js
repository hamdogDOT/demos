var _={size:32,align:16,pos:0,scale:12,rot:16},z={size:480,align:16,sunDirIntensity:0,sunColorCount:16,lightPosRange:32,lightColorIntensity:96,lightDirInner:160,lightOuterType:224,sh:288,exposureFlags:432,ibl:448,iblReserved:464},M={size:128,align:4,drawAbi:0,flags:2,frameIndex:4,simTick:8,alpha:12,arenaBase:16,arenaUsed:20,clearRgba:24,resourceEpoch:28,uploadsOff:32,uploadCount:36,passesOff:40,passCount:44,segmentsOff:48,segmentCount:52,drawsOff:56,drawCount:60,updatesOff:64,updateCount:68,auxUpdatesOff:72,auxUpdateCount:76,ringOff:80,ringSlots:84,dynRangesOff:88,dynRangeCount:92,indirectOff:96,indirectCount:100,lightingSlot:104,shadowSlot:108,reserved:112},x={Main:1,Shadow:2,Text:3},E=256,R=1024,V=x.Main,N=x.Shadow,k=x.Text,L=48,A=256,P=(e,n)=>e+n>>>2,X=R*_.size,$=R*4,H=A*L,B=5,d=null;function D(e){let n=e.u32;if(n[P(e.desc,M.lightingSlot)]!==1)return 0;(d===null||d.buffer!==n.buffer)&&(d=new Float32Array(n.buffer));let i=d[e.base+n[P(e.desc,M.ringOff)]+E+z.exposureFlags+8>>>2];return i>0?Math.min(i,1):0}var v="rgba16float";function F(){return`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> }

@vertex
fn vs_bloom(@builtin(vertex_index) i: u32) -> VsOut {
  let p = vec2(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VsOut;
  o.pos = vec4(p * 2.0 - 1.0, 0.0, 1.0);
  o.uv = vec2(p.x, 1.0 - p.y);
  return o;
}

fn t(uv: vec2<f32>, px: vec2<f32>, x: f32, y: f32) -> vec3<f32> {
  return textureSampleLevel(src, samp, uv + vec2(x, y) * px, 0.0).rgb;
}

@fragment
fn fs_down(i: VsOut) -> @location(0) vec4<f32> {
  let px = 1.0 / vec2<f32>(textureDimensions(src, 0));
  let u = i.uv;
  let centre = t(u, px, 0.0, 0.0) * 0.125;
  let corners = (t(u, px, -2.0, -2.0) + t(u, px, 2.0, -2.0) + t(u, px, -2.0, 2.0) + t(u, px, 2.0, 2.0)) * 0.03125;
  let edges = (t(u, px, 0.0, -2.0) + t(u, px, -2.0, 0.0) + t(u, px, 2.0, 0.0) + t(u, px, 0.0, 2.0)) * 0.0625;
  let inner = (t(u, px, -1.0, -1.0) + t(u, px, 1.0, -1.0) + t(u, px, -1.0, 1.0) + t(u, px, 1.0, 1.0)) * 0.125;
  return vec4(clamp(centre + corners + edges + inner, vec3(0.0), vec3(64.0)), 1.0);
}

@fragment
fn fs_up(i: VsOut) -> @location(0) vec4<f32> {
  let px = 1.0 / vec2<f32>(textureDimensions(src, 0));
  let u = i.uv;
  let c = t(u, px, 0.0, 0.0) * 4.0
    + (t(u, px, -1.0, 0.0) + t(u, px, 1.0, 0.0) + t(u, px, 0.0, -1.0) + t(u, px, 0.0, 1.0)) * 2.0
    + t(u, px, -1.0, -1.0) + t(u, px, 1.0, -1.0) + t(u, px, -1.0, 1.0) + t(u, px, 1.0, 1.0);
  return vec4(c * 0.0625, 1.0);
}
`}function I(e,n){let i=GPUShaderStage.FRAGMENT,b=e.createBindGroupLayout({label:"bloom",entries:[{binding:0,visibility:i,texture:{sampleType:"float"}},{binding:1,visibility:i,sampler:{type:"filtering"}}]}),S=e.createPipelineLayout({bindGroupLayouts:[b]}),m=e.createShaderModule({code:F(),label:"bloom"}),h={srcFactor:"one",dstFactor:"one",operation:"add"},y=(a,t)=>e.createRenderPipeline({label:`bloom-${a}`,layout:S,vertex:{module:m,entryPoint:"vs_bloom"},fragment:{module:m,entryPoint:a,targets:[t?{format:v,blend:t}:{format:v}]},primitive:{topology:"triangle-list"}}),G=y("fs_down"),U=y("fs_up",{color:h,alpha:h}),s=null,u=0,o=[],p=[],f=[],c=[],g=[],O=a=>e.createBindGroup({layout:b,entries:[{binding:0,resource:a},{binding:1,resource:n}]}),w=(a,t)=>({colorAttachments:[{view:a,loadOp:t,storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}}]});return{get levels(){return u},get view(){return o[0]},resize(a,t,l){s?.destroy();let C=Math.max(1,a>>1),T=Math.max(1,t>>1);u=Math.min(B,32-Math.clz32(Math.min(C,T))),s=e.createTexture({label:"bloom",size:[C,T],format:v,mipLevelCount:u,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o.length=0,p.length=0,f.length=0,c.length=0,g.length=0;for(let r=0;r<u;r++)o.push(s.createView({label:"bloom",baseMipLevel:r,mipLevelCount:1}));for(let r=0;r<u;r++)p.push(O(r===0?l:o[r-1])),c.push(w(o[r],"clear"));for(let r=0;r+1<u;r++)f.push(O(o[r+1])),g.push(w(o[r],"load"))},release(){s?.destroy(),s=null,u=0,o.length=0,p.length=0,f.length=0,c.length=0,g.length=0},encode(a){for(let t=0;t<u;t++){let l=a.beginRenderPass(c[t]);l.setPipeline(G),l.setBindGroup(0,p[t]),l.draw(3),l.end()}for(let t=u-2;t>=0;t--){let l=a.beginRenderPass(g[t]);l.setPipeline(U),l.setBindGroup(0,f[t]),l.draw(3),l.end()}}}}function J(e){let n=e.render.seam??e.gpu.seam,i=e.render.ext??e.gpu.ext;!n||n.kind!=="webgpu"||!i||(i.bloom={create:I,strength:D})}export{J as installWorker};
