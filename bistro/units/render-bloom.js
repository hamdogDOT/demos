var H=(r,e)=>r+e>>>2,J={rgba8:"rgba8unorm","rgba8-srgb":"rgba8unorm-srgb",rg11b10f:"rg11b10ufloat",rgba16f:"rgba16float",rgba32f:"rgba32float",r8:"r8unorm",rg16f:"rg16float",r32f:"r32float",depth24:"depth24plus",depth24s8:"depth24plus-stencil8",depth32f:"depth32float",canvas:"bgra8unorm"},b=5,N=8,_=null,$=r=>{let e=r.u32;return e[H(r.desc,56)]!==1?-1:((_===null||_.buffer!==e.buffer)&&(_=new Float32Array(e.buffer)),r.base+e[H(r.desc,48)]+256>>>2)};function j(r){let e=$(r);if(e<0)return 0;let i=_[e+110];return i>0?Math.min(i,1):0}function X(r,e,i,t,o,p,l){let v=1-r/e,x=(1-(v===1?1:Math.pow(v,1/(1-o))))*t,h=1-Math.min(Math.max((r/e-p)/p,0),1);return l||(x*=1-i),(i+x)*h}function R(r,e){let i=Math.max(1,Math.min(512,Math.floor(e/2)));return[Math.max(1,Math.round(r*i/e)),i]}var K=(r,e)=>({format:r,sampled:!0,filter:"linear",scale:1/(2<<e)});function B(r,e=b){let i=[];for(let t=0;t<e;t++)i.push({name:"bloom-down"+t,read:t===0?r:"bloom"+(t-1),write:"bloom"+t,up:!1,level:t});for(let t=e-2;t>=0;t--)i.push({name:"bloom-up"+t,read:"bloom"+(t+1),write:"bloom"+t,up:!0,level:t});return i}var k=class{constructor(r,e,i,t){this.g=r,this.f=e;for(let o of i)this.#n.set(o.name,o);this.#i=[b,N].map(o=>B(t,o).map(p=>this.#n.get(p.name)))}active=!1;style=0;a=1;b=0;up=new Float32Array(N);#e=b;#t=0;#r=0;#a=-1;#o=new Float64Array(5).fill(NaN);#n=new Map;#i;on(r){if(!this.active){this.active=!0,this.#e=this.style===0?b:N,this.#l();for(let e of this.#i[this.style===0?0:1])this.g.addPass(e,r)}}off(){if(this.active){this.active=!1;for(let r of this.#i[this.#e===b?0:1])this.g.removePass(r.name);for(let r=0;r<this.#e;r++)this.g.dropTarget("bloom"+r);this.#o[0]=NaN}}#l(){let r=this.g;if(this.#e===b){for(let t=0;t<b;t++)r.declareTarget("bloom"+t,K(this.f,t));return}this.#t=r.width("canvas"),this.#r=r.height("canvas");let[e,i]=R(this.#t,this.#r);for(let t=0;t<N;t++)r.declareTarget("bloom"+t,{format:this.f,sampled:!0,filter:"linear",size:{w:Math.max(1,e>>t),h:Math.max(1,i>>t)}});this.#a=r.epoch}frame(r,e,i){if(!(e>0)){this.off();return}let t=$(r),o=120,p=t<0?0:_[t+o],l=p===1||p===2?p:0;if(this.active&&l!==this.style&&(l===0||this.style===0)&&this.off(),this.style=l,!this.active)this.on(i);else if(l!==0&&this.g.epoch!==this.#a){let s=this.g.width("canvas"),w=this.g.height("canvas"),f=R(this.#t,this.#r),O=R(s,w);f[0]!==O[0]||f[1]!==O[1]?this.#l():(this.#t=s,this.#r=w,this.#a=this.g.epoch)}let v=l===0?0:_[t+o+1],x=l===0?0:_[t+o+2],h=l===0?1:_[t+o+3],u=this.#o;if(u[0]===l&&u[1]===e&&u[2]===v&&u[3]===x&&u[4]===h)return;if(u[0]=l,u[1]=e,u[2]=v,u[3]=x,u[4]=h,l===0){this.a=1-e,this.b=e/b;return}let g=l===2,n=N-1;for(let s=0;s<n;s++)this.up[s]=X(s+1,n,e,v,x,h,g);let a=X(0,n,e,v,x,h,g);this.a=g?1:1-a,this.b=a}};function Z(){return`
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
`}function ee(r,e,i){let t=r.device,o=r.graph,p=J[i],l=GPUShaderStage.FRAGMENT,v=t.createBindGroupLayout({label:"bloom",entries:[{binding:0,visibility:l,texture:{sampleType:"float"}},{binding:1,visibility:l,sampler:{type:"filtering"}},{binding:2,visibility:l,buffer:{type:"uniform"}}]}),x=t.createPipelineLayout({bindGroupLayouts:[v]}),h=t.createShaderModule({code:Z(),label:"bloom"}),u={srcFactor:"one",dstFactor:"one",operation:"add"},g=(c,y)=>t.createRenderPipeline({label:`bloom-${c}`,layout:x,vertex:{module:h,entryPoint:"vs_bloom"},fragment:{module:h,entryPoint:c,targets:[y?{format:p,blend:y}:{format:p}]},primitive:{topology:"triangle-list"}}),n={srcFactor:"zero",dstFactor:"one",operation:"add"},a=g("fs_down"),s=g("fs_up",{color:u,alpha:u}),w=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one-minus-constant",operation:"add"},alpha:n}),f=g("fs_up",{color:{srcFactor:"constant",dstFactor:"one",operation:"add"},alpha:n}),O=t.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),P=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-params"});t.queue.writeBuffer(P,0,new Float32Array([1,1,1,1]));let F=t.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,label:"bloom-src"}),m=new Float32Array(4),V=-1,U=null,q=B(e,N).map(c=>{let y={view:void 0,loadOp:c.up?"load":"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:1}},Q={colorAttachments:[y]},M={r:0,g:0,b:0,a:0},T=[null,null],L=-1,C={name:c.name,reads:[c.read],writes:[c.write],encode(Y,d){d.epoch!==L&&(L=d.epoch,T[0]=T[1]=null);let S=c.read===e?d.slot(e):0;if(T[S]===null&&(T[S]=t.createBindGroup({layout:v,entries:[{binding:0,resource:d.view(c.read)},{binding:1,resource:O},{binding:2,resource:{buffer:c.read===e?F:P}}]})),c.read===e&&d.scaleEpoch!==V){V=d.scaleEpoch;let G=d.width(e),z=d.height(e),D=d.rectW(e),I=d.rectH(e);m[0]=D/G,m[1]=I/z,m[2]=(D-.5)/G,m[3]=(I-.5)/z,t.queue.writeBuffer(F,0,m)}y.view=d.view(c.write),y.storeOp=d.storeOp(C.index,0);let E=Y.beginRenderPass(Q),A=U.style;E.setPipeline(c.up?A===0?s:A===2?f:w:a),c.up&&A!==0&&(M.r=M.g=M.b=M.a=U.up[c.level],E.setBlendConstant(M)),E.setBindGroup(0,T[S]),E.draw(3),E.end()}};return C});return U=new k(o,i,q,e)}var te=`#version 300 es
out vec2 v_uv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,W=26;function re(r){return`#version 300 es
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
}`}function ae(r,e,i){let t=r.gl,o=r.st,p=null,l=n=>r.compile(te,re(n),a=>{let s=t.getUniformLocation(a,"u_uv");o.useProgram(a),t.uniform1i(t.getUniformLocation(a,"u_src"),W),t.uniform4f(s,1,1,1,1),n||(p=s)}),v=l(!1),x=l(!0),h=-1,u=null,g=B(e,N).map(n=>({name:n.name,reads:[n.read],writes:[n.write],run(a,s){if(o.useProgram(n.up?x:v),!n.up){let f=n.read===e?s.scaleEpoch:-2;if(f!==h)if(h=f,f===-2)a.uniform4f(p,1,1,1,1);else{let O=s.width(e),P=s.height(e),F=s.rectW(e),m=s.rectH(e);a.uniform4f(p,F/O,m/P,(F-.5)/O,(m-.5)/P)}}o.bindVertexArray(r.emptyVao),o.depth(!1),o.cull(!1),o.blend(n.up);let w=u.style;if(n.up)if(w===0)a.blendFunc(a.ONE,a.ONE);else{let f=u.up[n.level];a.blendColor(f,f,f,f),a.blendFuncSeparate(a.CONSTANT_COLOR,w===2?a.ONE:a.ONE_MINUS_CONSTANT_COLOR,a.ZERO,a.ONE)}a.activeTexture(a.TEXTURE0+W),a.bindTexture(a.TEXTURE_2D,s.texture(n.read)),a.activeTexture(a.TEXTURE0),a.drawArrays(a.TRIANGLES,0,3),n.up&&a.blendFuncSeparate(a.SRC_ALPHA,a.ONE_MINUS_SRC_ALPHA,a.ONE,a.ONE_MINUS_SRC_ALPHA)}}));return u=new k(r.graph,i,g,e)}function ie(r){let e=r.render.seam??r.gpu.seam,i=r.render.ext??r.gpu.ext;!e||!i||(i.bloom={strength:j,chain:(t,o)=>e.kind==="webgpu"?ee(e,t,o):ae(e,t,o)})}var oe=721822535;export{oe as abi,ie as installWorker};
