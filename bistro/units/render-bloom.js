var J=256,X=1024;var j=48,K=256,se=1<<20,H=(r,e)=>r+e>>>2,ue=X*32,ce=X*4,pe=K*j,ee={rgba8:"rgba8unorm","rgba8-srgb":"rgba8unorm-srgb",rg11b10f:"rg11b10ufloat",rgba16f:"rgba16float",rgba32f:"rgba32float",r8:"r8unorm",rg16f:"rg16float",r32f:"r32float",depth24:"depth24plus",depth24s8:"depth24plus-stencil8",depth32f:"depth32float",canvas:"bgra8unorm"},b=5,O=8,_=null,Y=r=>{let e=r.u32;return e[H(r.desc,104)]!==1?-1:((_===null||_.buffer!==e.buffer)&&(_=new Float32Array(e.buffer)),r.base+e[H(r.desc,80)]+J>>>2)};function te(r){let e=Y(r);if(e<0)return 0;let o=_[e+110];return o>0?Math.min(o,1):0}function $(r,e,o,t,i,p,n){let v=1-r/e,h=(1-(v===1?1:Math.pow(v,1/(1-i))))*t,d=1-Math.min(Math.max((r/e-p)/p,0),1);return n||(h*=1-o),(o+h)*d}function R(r,e){let o=Math.max(1,Math.min(512,Math.floor(e/2)));return[Math.max(1,Math.round(r*o/e)),o]}var re=(r,e)=>({format:r,sampled:!0,filter:"linear",scale:1/(2<<e)});function B(r,e=b){let o=[];for(let t=0;t<e;t++)o.push({name:"bloom-down"+t,read:t===0?r:"bloom"+(t-1),write:"bloom"+t,up:!1,level:t});for(let t=e-2;t>=0;t--)o.push({name:"bloom-up"+t,read:"bloom"+(t+1),write:"bloom"+t,up:!0,level:t});return o}var k=class{constructor(r,e,o,t){this.g=r,this.f=e;for(let i of o)this.#n.set(i.name,i);this.#o=[b,O].map(i=>B(t,i).map(p=>this.#n.get(p.name)))}active=!1;style=0;a=1;b=0;up=new Float32Array(O);#e=b;#t=0;#r=0;#a=-1;#i=new Float64Array(5).fill(NaN);#n=new Map;#o;on(r){if(!this.active){this.active=!0,this.#e=this.style===0?b:O,this.#l();for(let e of this.#o[this.style===0?0:1])this.g.addPass(e,r)}}off(){if(this.active){this.active=!1;for(let r of this.#o[this.#e===b?0:1])this.g.removePass(r.name);for(let r=0;r<this.#e;r++)this.g.dropTarget("bloom"+r);this.#i[0]=NaN}}#l(){let r=this.g;if(this.#e===b){for(let t=0;t<b;t++)r.declareTarget("bloom"+t,re(this.f,t));return}this.#t=r.width("canvas"),this.#r=r.height("canvas");let[e,o]=R(this.#t,this.#r);for(let t=0;t<O;t++)r.declareTarget("bloom"+t,{format:this.f,sampled:!0,filter:"linear",size:{w:Math.max(1,e>>t),h:Math.max(1,o>>t)}});this.#a=r.epoch}frame(r,e,o){if(!(e>0)){this.off();return}let t=Y(r),i=120,p=t<0?0:_[t+i],n=p===1||p===2?p:0;if(this.active&&n!==this.style&&(n===0||this.style===0)&&this.off(),this.style=n,!this.active)this.on(o);else if(n!==0&&this.g.epoch!==this.#a){let u=this.g.width("canvas"),w=this.g.height("canvas"),f=R(this.#t,this.#r),y=R(u,w);f[0]!==y[0]||f[1]!==y[1]?this.#l():(this.#t=u,this.#r=w,this.#a=this.g.epoch)}let v=n===0?0:_[t+i+1],h=n===0?0:_[t+i+2],d=n===0?1:_[t+i+3],s=this.#i;if(s[0]===n&&s[1]===e&&s[2]===v&&s[3]===h&&s[4]===d)return;if(s[0]=n,s[1]=e,s[2]=v,s[3]=h,s[4]=d,n===0){this.a=1-e,this.b=e/b;return}let g=n===2,l=O-1;for(let u=0;u<l;u++)this.up[u]=$(u+1,l,e,v,h,d,g);let a=$(0,l,e,v,h,d,g);this.a=g?1:1-a,this.b=a}};function ae(){return`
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
`}function oe(r,e,o){let t=r.device,i=r.graph,p=ee[o],n=GPUShaderStage.FRAGMENT,v=t.createBindGroupLayout({label:"bloom",entries:[{binding:0,visibility:n,texture:{sampleType:"float"}},{binding:1,visibility:n,sampler:{type:"filtering"}},{binding:2,visibility:n,buffer:{type:"uniform"}}]}),h=t.createPipelineLayout({bindGroupLayouts:[v]}),d=t.createShaderModule({code:ae(),label:"bloom"}),s={srcFactor:"one",dstFactor:"one",operation:"add"},g=(c,N)=>t.createRenderPipeline({label:`bloom-${c}`,layout:h,vertex:{module:d,entryPoint:"vs_bloom"},fragment:{module:d,entryPoint:c,targets:[N?{format:p,blend:N}:{format:p}]},primitive:{topology:"triangle-list"}}),l={srcFactor:"zero",dstFactor:"one",operation:"add"},a=g("fs_down"),u=g("fs_up",{color:s,alpha:s}),w=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one-minus-constant",operation:"add"},alpha:l}),f=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one",operation:"add"},alpha:l}),y=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),P=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-params"});t.queue.writeBuffer(P,0,new Float32Array([1,1,1,1]));let U=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-src"}),x=new Float32Array(4),L=-1,E=null,q=B(e,O).map(c=>{let N={view:void 0,loadOp:c.up?"load":"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},Q={colorAttachments:[N]},F={r:0,g:0,b:0,a:0},M=[null,null],G=-1,C={name:c.name,reads:[c.read],writes:[c.write],encode(Z,m){m.epoch!==G&&(G=m.epoch,M[0]=M[1]=null);let S=c.read===e?m.slot(e):0;if(M[S]===null&&(M[S]=t.createBindGroup({layout:v,entries:[{binding:0,resource:m.view(c.read)},{binding:1,resource:y},{binding:2,resource:{buffer:c.read===e?U:P}}]})),c.read===e&&m.scaleEpoch!==L){L=m.scaleEpoch;let V=m.width(e),z=m.height(e),D=m.rectW(e),I=m.rectH(e);x[0]=D/V,x[1]=I/z,x[2]=(D-.5)/V,x[3]=(I-.5)/z,t.queue.writeBuffer(U,0,x)}N.view=m.view(c.write),N.storeOp=m.storeOp(C.index,0);let T=Z.beginRenderPass(Q),A=E.style;T.setPipeline(c.up?A===0?u:A===2?f:w:a),c.up&&A!==0&&(F.r=F.g=F.b=F.a=E.up[c.level],T.setBlendConstant(F)),T.setBindGroup(0,M[S]),T.draw(3),T.end()}};return C});return E=new k(i,o,q,e)}var ie=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,W=26;function ne(r){return`#version 300 es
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
}`}function le(r,e,o){let t=r.gl,i=r.st,p=l=>{let a=r.compile(ie,ne(l));return i.useProgram(a),t.uniform1i(t.getUniformLocation(a,"u_src"),W),t.uniform4f(t.getUniformLocation(a,"u_uv"),1,1,1,1),a},n=p(!1),v=p(!0),h=t.getUniformLocation(n,"u_uv"),d=-1,s=null,g=B(e,O).map(l=>({name:l.name,reads:[l.read],writes:[l.write],run(a,u){if(i.useProgram(l.up?v:n),!l.up){let f=l.read===e?u.scaleEpoch:-2;if(f!==d)if(d=f,f===-2)a.uniform4f(h,1,1,1,1);else{let y=u.width(e),P=u.height(e),U=u.rectW(e),x=u.rectH(e);a.uniform4f(h,U/y,x/P,(U-.5)/y,(x-.5)/P)}}i.bindVertexArray(r.emptyVao),i.depth(!1),i.cull(!1),i.blend(l.up);let w=s.style;if(l.up)if(w===0)a.blendFunc(a.ONE,a.ONE);else{let f=s.up[l.level];a.blendColor(f,f,f,f),a.blendFuncSeparate(a.CONSTANT_COLOR,w===2?a.ONE:a.ONE_MINUS_CONSTANT_COLOR,a.ZERO,a.ONE)}a.activeTexture(a.TEXTURE0+W),a.bindTexture(a.TEXTURE_2D,u.texture(l.read)),a.activeTexture(a.TEXTURE0),a.drawArrays(a.TRIANGLES,0,3),l.up&&a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}}));return s=new k(r.graph,o,g,e)}function fe(r){let e=r.render.seam??r.gpu.seam,o=r.render.ext??r.gpu.ext;!e||!o||(o.bloom={strength:te,chain:(t,i)=>e.kind==="webgpu"?oe(e,t,i):le(e,t,i)})}export{fe as installWorker};
