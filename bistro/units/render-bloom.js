var J=256,k=1024;var K=48,z=256,ne=1<<20,W=(r,e)=>r+e>>>2,ue=k*32,ce=k*4,pe=z*K,ee={rgba8:"rgba8unorm","rgba8-srgb":"rgba8unorm-srgb",rg11b10f:"rg11b10ufloat",rgba16f:"rgba16float",rgba32f:"rgba32float",r8:"r8unorm",rg16f:"rg16float",r32f:"r32float",depth24:"depth24plus",depth24s8:"depth24plus-stencil8",depth32f:"depth32float",canvas:"bgra8unorm"},b=5,O=8,_=null,q=r=>{let e=r.u32;return e[W(r.desc,104)]!==1?-1:((_===null||_.buffer!==e.buffer)&&(_=new Float32Array(e.buffer)),r.base+e[W(r.desc,80)]+J>>>2)};function te(r){let e=q(r);if(e<0)return 0;let i=_[e+110];return i>0?Math.min(i,1):0}function X(r,e,i,t,o,c,s){let h=1-r/e,v=(1-(h===1?1:Math.pow(h,1/(1-o))))*t,d=1-Math.min(Math.max((r/e-c)/c,0),1);return s||(v*=1-i),(i+v)*d}function R(r,e){let i=Math.max(1,Math.min(512,Math.floor(e/2)));return[Math.max(1,Math.round(r*i/e)),i]}var re=(r,e)=>({format:r,sampled:!0,filter:"linear",scale:1/(2<<e)});function B(r,e=b){let i=[];for(let t=0;t<e;t++)i.push({name:"bloom-down"+t,read:t===0?r:"bloom"+(t-1),write:"bloom"+t,up:!1,level:t});for(let t=e-2;t>=0;t--)i.push({name:"bloom-up"+t,read:"bloom"+(t+1),write:"bloom"+t,up:!0,level:t});return i}var Q=class{constructor(r,e,i,t){this.g=r,this.f=e;for(let o of i)this.#l.set(o.name,o);this.#i=[b,O].map(o=>B(t,o).map(c=>this.#l.get(c.name)))}active=!1;style=0;a=1;b=0;up=new Float32Array(O);#e=b;#t=0;#r=0;#a=-1;#o=new Float64Array(5).fill(NaN);#l=new Map;#i;on(r){if(!this.active){this.active=!0,this.#e=this.style===0?b:O,this.#s();for(let e of this.#i[this.style===0?0:1])this.g.addPass(e,r)}}off(){if(this.active){this.active=!1;for(let r of this.#i[this.#e===b?0:1])this.g.removePass(r.name);for(let r=0;r<this.#e;r++)this.g.dropTarget("bloom"+r);this.#o[0]=NaN}}#s(){let r=this.g;if(this.#e===b){for(let t=0;t<b;t++)r.declareTarget("bloom"+t,re(this.f,t));return}this.#t=r.width("canvas"),this.#r=r.height("canvas");let[e,i]=R(this.#t,this.#r);for(let t=0;t<O;t++)r.declareTarget("bloom"+t,{format:this.f,sampled:!0,filter:"linear",size:{w:Math.max(1,e>>t),h:Math.max(1,i>>t)}});this.#a=r.epoch}frame(r,e,i){if(!(e>0)){this.off();return}let t=q(r),o=120,c=t<0?0:_[t+o],s=c===1||c===2?c:0;if(this.active&&s!==this.style&&(s===0||this.style===0)&&this.off(),this.style=s,!this.active)this.on(i);else if(s!==0&&this.g.epoch!==this.#a){let n=this.g.width("canvas"),y=this.g.height("canvas"),f=R(this.#t,this.#r),w=R(n,y);f[0]!==w[0]||f[1]!==w[1]?this.#s():(this.#t=n,this.#r=y,this.#a=this.g.epoch)}let h=s===0?0:_[t+o+1],v=s===0?0:_[t+o+2],d=s===0?1:_[t+o+3],u=this.#o;if(u[0]===s&&u[1]===e&&u[2]===h&&u[3]===v&&u[4]===d)return;if(u[0]=s,u[1]=e,u[2]=h,u[3]=v,u[4]=d,s===0){this.a=1-e,this.b=e/b;return}let g=s===2,l=O-1;for(let n=0;n<l;n++)this.up[n]=X(n+1,l,e,h,v,d,g);let a=X(0,l,e,h,v,d,g);this.a=g?1:1-a,this.b=a}};function ae(){return`
@group(0) @binding(0) var src: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
struct BloomParams { uv_scale: vec4<f32> }
@group(0) @binding(2) var<uniform> bp: BloomParams;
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
  return textureSampleLevel(src, samp, min(uv * bp.uv_scale.xy + vec2(x, y) * px, bp.uv_scale.zw), 0.0).rgb;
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
`}function ie(r,e,i){let t=r.device,o=r.graph,c=ee[i],s=GPUShaderStage.FRAGMENT,h=t.createBindGroupLayout({label:"bloom",entries:[{binding:0,visibility:s,texture:{sampleType:"float"}},{binding:1,visibility:s,sampler:{type:"filtering"}},{binding:2,visibility:s,buffer:{type:"uniform"}}]}),v=t.createPipelineLayout({bindGroupLayouts:[h]}),d=t.createShaderModule({code:ae(),label:"bloom"}),u={srcFactor:"one",dstFactor:"one",operation:"add"},g=(p,N)=>t.createRenderPipeline({label:`bloom-${p}`,layout:v,vertex:{module:d,entryPoint:"vs_bloom"},fragment:{module:d,entryPoint:p,targets:[N?{format:c,blend:N}:{format:c}]},primitive:{topology:"triangle-list"}}),l={srcFactor:"zero",dstFactor:"one",operation:"add"},a=g("fs_down"),n=g("fs_up",{color:u,alpha:u}),y=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one-minus-constant",operation:"add"},alpha:l}),f=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one",operation:"add"},alpha:l}),w=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),P=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-params"});t.queue.writeBuffer(P,0,new Float32Array([1,1,1,1]));let U=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-src"}),x=new Float32Array(4),L=-1,E=null,Y=B(e,O).map(p=>{let N={view:void 0,loadOp:p.up?"load":"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},Z={colorAttachments:[N]},F={r:0,g:0,b:0,a:0},M=[null,null],V=-1,C={name:p.name,reads:[p.read],writes:[p.write],encode(j,m){m.epoch!==V&&(V=m.epoch,M[0]=M[1]=null);let S=p.read===e?m.slot(e):0;if(M[S]===null&&(M[S]=t.createBindGroup({layout:h,entries:[{binding:0,resource:m.view(p.read)},{binding:1,resource:w},{binding:2,resource:{buffer:p.read===e?U:P}}]})),p.read===e&&m.scaleEpoch!==L){L=m.scaleEpoch;let G=m.width(e),D=m.height(e),I=m.rectW(e),H=m.rectH(e);x[0]=I/G,x[1]=H/D,x[2]=(I-.5)/G,x[3]=(H-.5)/D,t.queue.writeBuffer(U,0,x)}N.view=m.view(p.write),N.storeOp=m.storeOp(C.index,0);let T=j.beginRenderPass(Z),A=E.style;T.setPipeline(p.up?A===0?n:A===2?f:y:a),p.up&&A!==0&&(F.r=F.g=F.b=F.a=E.up[p.level],T.setBlendConstant(F)),T.setBindGroup(0,M[S]),T.draw(3),T.end()}};return C});return E=new Q(o,i,Y,e)}var oe=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,$=26;function le(r){return`#version 300 es
precision highp float;
uniform sampler2D u_src;
uniform vec4 u_uv;
in vec2 v_uv;
out vec4 o;
vec3 t(vec2 px, float x, float y) { return textureLod(u_src, min(v_uv * u_uv.xy + vec2(x, y) * px, u_uv.zw), 0.0).rgb; }
void main() {
  vec2 px = 1.0 / vec2(textureSize(u_src, 0));
  ${r?`vec3 c = t(px, 0.0, 0.0) * 4.0
    + (t(px, -1.0, 0.0) + t(px, 1.0, 0.0) + t(px, 0.0, -1.0) + t(px, 0.0, 1.0)) * 2.0
    + t(px, -1.0, -1.0) + t(px, 1.0, -1.0) + t(px, -1.0, 1.0) + t(px, 1.0, 1.0);
  o = vec4(c * 0.0625, 1.0);`:`vec3 c = t(px, 0.0, 0.0) * 0.125
    + (t(px, -2.0, -2.0) + t(px, 2.0, -2.0) + t(px, -2.0, 2.0) + t(px, 2.0, 2.0)) * 0.03125
    + (t(px, 0.0, -2.0) + t(px, -2.0, 0.0) + t(px, 2.0, 0.0) + t(px, 0.0, 2.0)) * 0.0625
    + (t(px, -1.0, -1.0) + t(px, 1.0, -1.0) + t(px, -1.0, 1.0) + t(px, 1.0, 1.0)) * 0.125;
  o = vec4(clamp(c, vec3(0.0), vec3(64.0)), 1.0);`}
}`}function se(r,e,i){let t=r.gl,o=r.st,c=null,s=l=>r.compile(oe,le(l),a=>{let n=t.getUniformLocation(a,"u_uv");o.useProgram(a),t.uniform1i(t.getUniformLocation(a,"u_src"),$),t.uniform4f(n,1,1,1,1),l||(c=n)}),h=s(!1),v=s(!0),d=-1,u=null,g=B(e,O).map(l=>({name:l.name,reads:[l.read],writes:[l.write],run(a,n){if(o.useProgram(l.up?v:h),!l.up){let f=l.read===e?n.scaleEpoch:-2;if(f!==d)if(d=f,f===-2)a.uniform4f(c,1,1,1,1);else{let w=n.width(e),P=n.height(e),U=n.rectW(e),x=n.rectH(e);a.uniform4f(c,U/w,x/P,(U-.5)/w,(x-.5)/P)}}o.bindVertexArray(r.emptyVao),o.depth(!1),o.cull(!1),o.blend(l.up);let y=u.style;if(l.up)if(y===0)a.blendFunc(a.ONE,a.ONE);else{let f=u.up[l.level];a.blendColor(f,f,f,f),a.blendFuncSeparate(a.CONSTANT_COLOR,y===2?a.ONE:a.ONE_MINUS_CONSTANT_COLOR,a.ZERO,a.ONE)}a.activeTexture(a.TEXTURE0+$),a.bindTexture(a.TEXTURE_2D,n.texture(l.read)),a.activeTexture(a.TEXTURE0),a.drawArrays(a.TRIANGLES,0,3),l.up&&a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}}));return u=new Q(r.graph,i,g,e)}function fe(r){let e=r.render.seam??r.gpu.seam,i=r.render.ext??r.gpu.ext;!e||!i||(i.bloom={strength:te,chain:(t,o)=>e.kind==="webgpu"?ie(e,t,o):se(e,t,o)})}export{fe as installWorker};
