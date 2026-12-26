var K=(t,e)=>t+e>>>2,Z=21,f="shafts",P="shafts-blur",W="shafts-veil",pe=["main","decals-end","ssao-apply","ssr-apply","outline","water","liquid","gas3d-apply"],de=class{constructor(t,e,a,v){this.g=t,this.side=e,this.map=a,this.report=v}#r=null;#e=!1;#a=!1;#t="screen";#i=-1;frame(t,e){let a=t.u32,v=a[K(t.desc,16)],o=t.base+a[K(t.desc,12)]>>>2,s=0;if(e)for(let m=0;m<v;m++){let F=o+m*4;a[F+0]===Z&&a[F+3]>0&&(s=a[F+2]>>>2)}if(s===0){this.#l(!0);return}(this.#r===null||this.#r.buffer!==a.buffer)&&(this.#r=new Float32Array(a.buffer));let i=this.#r,n=this.map&&i[s+3]===1,h=s+44,d=n?"shadow map":i[h+2]>0?"screen":"veil",p=d==="veil";if(p&&!(i[h+3]>0)){this.#l(!1);return}let g=i[s+7]|0;if(!(p?this.side.veiled():this.side.ready(n,g))){this.#l(!1);return}let $=this.g;if(!p&&!this.#a){let m={format:$.supports("rg16f")?"rg16f":"rgba16f",sampled:!0,scale:.5,dynamic:!0};$.declareTarget(f,m),$.declareTarget(P,m),this.#a=!0}this.#e&&p!==(this.#t==="veil")&&this.#s(),(!this.#e||$.version!==this.#i)&&this.#n(p?this.side.veil:this.side.nodes),(!this.#e||d!==this.#t)&&(this.#e=!0,this.#t=d,this.report(!0,d))}#n(t){let e=this.g,a=e.passes,v=t[0].name,o=-1,s=-1;for(let i=0;i<a.length;i++){let n=a[i].name;n===v&&(s=i),pe.includes(n)&&(o=i)}if(s<o||s<0){if(s>=0)for(let n of t)e.removePass(n.name);let i=s>=0?this.g.passes[o+1-t.length]?.name:a[o+1]?.name;for(let n of t)e.addPass(n,i)}this.#i=e.version}#s(){this.#e=!1;for(let t of this.#t==="veil"?this.side.veil:this.side.nodes)this.g.removePass(t.name)}#l(t){this.#e&&(this.#s(),this.report(!1,this.#t)),t&&this.#a&&(this.#a=!1,this.g.dropTarget(f),this.g.dropTarget(P))}},ve=`
struct ShaftsBlock {
  @align(16) origin: vec4<f32>,
  @align(16) origin_x: vec4<f32>,
  @align(16) origin_y: vec4<f32>,
  @align(16) ray: vec4<f32>,
  @align(16) ray_x: vec4<f32>,
  @align(16) ray_y: vec4<f32>,
  @align(16) depth: vec4<f32>,
  @align(16) light: vec4<f32>,
  @align(16) sun: vec4<f32>,
  @align(16) air: vec4<f32>,
  @align(16) fog: vec4<f32>,
  @align(16) screen: vec4<f32>,
  @align(16) rects: vec4<f32>,
}

`,he=`
struct ShaftsBlock {
  vec4 origin; // offset 0
  vec4 origin_x; // offset 16
  vec4 origin_y; // offset 32
  vec4 ray; // offset 48
  vec4 ray_x; // offset 64
  vec4 ray_y; // offset 80
  vec4 depth; // offset 96
  vec4 light; // offset 112
  vec4 sun; // offset 128
  vec4 air; // offset 144
  vec4 fog; // offset 160
  vec4 screen; // offset 176
  vec4 rects; // offset 192
}; // size 208

`,ge=[12,24,48],re=[12,24,31],me={flt:"f32",u32:"u32",vc2:"vec2<f32>",vc3:"vec3<f32>",vc4:"vec4<f32>",iv2:"vec2<i32>"},ye={flt:"float",u32:"uint",vc2:"vec2",vc3:"vec3",vc4:"vec4",iv2:"ivec2"},I="(flt|u32|vc2|vc3|vc4|iv2)";function N(t,e){return t?e.replace(/\bdef |\bvar /g,"").replace(/\bLOOP\((\w+), (\w+)\)/g,"for (int $1 = 0; $1 < $2; $1++)").replace(new RegExp(`\\b${I}\\b`,"g"),a=>ye[a]):e.replace(new RegExp(`\\bdef ${I} (\\w+)\\(([^)]*)\\)`,"g"),(a,v,o,s)=>`fn ${o}(${s.replace(new RegExp(`${I} (\\w+)`,"g"),"$2: $1")}) -> ${v}`).replace(new RegExp(`\\bvar ${I} (?=\\w+ =)`,"g"),"var ").replace(new RegExp(`\\b${I} (?=\\w+ =)`,"g"),"let ").replace(/\bLOOP\((\w+), (\w+)\)/g,"for (var $1 = 0; $1 < $2; $1++)").replace(new RegExp(`\\b${I}\\b`,"g"),a=>me[a])}var xe=`@vertex
fn vs_shafts(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
`,we=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }`,S=(t,e)=>t?`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${he}
layout(std140) uniform Shafts { ShaftsBlock u; };
uniform sampler2D t_depth;
uniform sampler2D t_in;
out vec4 o;
float dep(ivec2 q) { return texelFetch(t_depth, q, 0).r; }
vec2 got(ivec2 q) { return texelFetch(t_in, q, 0).rg; }
`:`${ve}
@group(0) @binding(0) var<uniform> u: ShaftsBlock;
@group(0) @binding(1) var t_depth: texture_depth_${e?"multisampled_":""}2d;
@group(0) @binding(2) var t_in: texture_2d<f32>;
${xe}fn dep(q: vec2<i32>) -> f32 { return textureLoad(t_depth, q, 0); }
fn got(q: vec2<i32>) -> vec2<f32> { return textureLoad(t_in, q, 0).rg; }
`,G=t=>`def flt scene_t(flt z) { return (u.depth.x + u.depth.y * z) / max(u.depth.z + u.depth.w * z, 1e-9); }
def flt end_t(iv2 q) { return min(scene_t(dep(q)), u.air.y); }
def vc2 ndc_of(vc2 p) { return (p / u.rects.xy * 2.0 - 1.0) * vec2(1.0, ${t?"1.0":"-1.0"}); }
def vc3 ray_of(vc2 n) { return u.ray.xyz + u.ray_x.xyz * n.x + u.ray_y.xyz * n.y; }
`,ae=(t,e)=>[`
  vc2 way = u.screen.xy - n;
  vc2 sg = step(vec2(0.0), way) * 2.0 - 1.0;
  vc2 ex = (sg - n) / (sg * max(abs(way), vec2(1e-6)));
  flt cut = clamp(min(ex.x, ex.y), 0.0, 1.0) / ${e}.0;
  var u32 dark = 0u;
  LOOP(i, ${e}) {
    flt s = (flt(i) + j) * cut;
    vc2 at = ((n + way * s) * vec2(0.5, ${t?"0.5":"-0.5"}) + 0.5) * u.rects.xy;
    flt w = scene_t(dep(iv2(clamp(at, vec2(0.0), u.rects.xy - 1.0))));
    vc2 b = clamp(ceil(vec2(w * max(1.0 - flt(i + 1) * cut, 1e-3), (w * 1.1 + 0.5) * (1.0 - flt(i) * cut)) / dt - j), vec2(0.0), vec2(${e}.0));
    dark = dark | (((1u << u32(b.y - b.x)) - 1u) << u32(b.x));
  }`,`
    flt v = mix(u.screen.w, flt(1u - ((dark >> u32(i)) & 1u)), u.screen.z);`],be=[`
  var p0: array<vec3<f32>, 4>;
  var dp: array<vec3<f32>, 4>;
  for (var c = 0; c < 4; c++) {
    let used = step(f32(c) + 0.5, shadow.params.x);
    p0[c] = mix(vec3(9.0), (shadow.light_view_proj[c] * vec4(o, 1.0)).xyz, used);
    dp[c] = (shadow.light_view_proj[c] * vec4(d, 0.0)).xyz * used;
  }`,`
    var p = vec3(0.0, 0.0, 9.0);
    var at = vec2(0.0);
    for (var c = 3; c >= 0; c--) {
      let k = p0[c] + dp[c] * t;
      let holds = (max(abs(k.x), abs(k.y)) < 0.996) & (k.z >= 0.0) & (k.z < 1.0);
      p = select(p, k, holds);
      at = select(at, vec2(f32(c & 1), f32(c >> 1u)), holds);
    }
    let uv = (p.xy * vec2(0.5, -0.5) + 0.5 + at) * shadow.params.yz;
    let v = max(textureSampleCompareLevel(t_shadow, shadow_samp, uv, min(p.z, 1.0)), step(1.0, p.z));`],le=(t,[e,a])=>`def vc2 walk(vc2 px) {
  iv2 f = (iv2(px) * 2 + 1) * iv2(u.rects.xy) / (2 * iv2(u.rects.zw));
  vc2 n = ndc_of(vc2(f) + 0.5);
  flt t1 = end_t(f);
  vc3 o = u.origin.xyz + u.origin_x.xyz * n.x + u.origin_y.xyz * n.y;
  vc3 d = ray_of(n);
  flt l = length(d);
  flt dt = t1 / ${t}.0;
  flt j = fract(52.9829189 * fract(dot(px + u.air.z, vec2(0.06711056, 0.00583715))));
  flt a = exp(-u.air.x * l * dt);${e}
  var flt e = 1.0;
  var flt sum = 0.0;
  var flt tau = 0.0;
  LOOP(i, ${t}) {
    flt t = (flt(i) + j) * dt;${a}
    flt mid = (flt(i) + 0.5) * dt;
    flt k = u.fog.x * l * dt * step(u.fog.w, mid * l) * exp(-clamp(u.fog.y * (o.y + d.y * mid - u.fog.z), -80.0, 80.0));
    sum += v * (e - e * a) * max(exp(-tau - 0.5 * k), u.air.w);
    tau += k;
    e *= a;
  }
  return vec2(sum, t1);
}
`,ie=`def vc2 blur(vc2 px, iv2 dir) {
  iv2 q = iv2(px);
  flt end = got(q).y;
  flt tol = 1.0 / (0.05 * end + 0.05);
  var flt sum = 0.0;
  var flt ws = 0.0;
  LOOP(i, 9) {
    vc2 s = got(clamp(q + dir * (i - 4), iv2(0), iv2(u.rects.zw) - 1));
    flt w = exp(-0.125 * flt((i - 4) * (i - 4))) * clamp(1.0 - abs(s.y - end) * tol, 0.0, 1.0);
    sum += s.x * w;
    ws += w;
  }
  return vec2(sum / ws, end);
}
`,se=`def vc4 shown(vc2 px) {
  flt end = end_t(iv2(px));
  flt tol = 1.0 / (0.05 * end + 0.05);
  vc2 p = px * u.rects.zw / u.rects.xy - 0.5;
  vc2 f = fract(p);
  var flt sum = 0.0;
  var flt ws = 0.0;
  LOOP(i, 4) {
    iv2 at = iv2(i & 1, i >> 1u);
    vc2 s = got(clamp(iv2(floor(p)) + at, iv2(0), iv2(u.rects.zw) - 1));
    vc2 g = mix(1.0 - f, f, vc2(at));
    flt w = (g.x * g.y + 1e-3) * (clamp(1.0 - abs(s.y - end) * tol, 0.0, 1.0) + 1e-3);
    sum += s.x * w;
    ws += w;
  }
  return thrown(px, sum / ws);
}
`,X=`def vc4 thrown(vc2 px, flt share) {
  flt g = u.light.w;
  flt c = dot(normalize(ray_of(ndc_of(px))), u.sun.xyz);
  flt k = max(1.0 + g * g - 2.0 * g * c, 1e-4);
  return vec4(u.light.rgb * ((1.0 - g * g) / (k * sqrt(k)) * share), 1.0);
}
`,ne=`def vc4 veil(vc2 px) {
  vc2 n = ndc_of(px);
  flt y = u.origin.y + u.origin_x.y * n.x + u.origin_y.y * n.y;
  vc3 d = ray_of(n);
  flt l = length(d) * end_t(iv2(px));
  flt mid = 0.5 * l;
  flt k = u.fog.x * step(u.fog.w, mid) * exp(-clamp(u.fog.y * (y + d.y / length(d) * mid - u.fog.z), -80.0, 80.0));
  flt a = u.air.x;
  flt clear = 1.0 - exp(-a * l);
  return thrown(px, u.screen.w * max(a / max(a + k, 1e-12) * (1.0 - exp(-(a + k) * l)), u.air.w * clear));
}
`,C=(t,e)=>`@fragment
fn ${t}(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return ${e}; }
`,Y=t=>`void main() { o = ${t}; }`,_e=(t,e,a)=>S(!1,e)+(a??"")+N(!1,G(!1)+le(t,a===null?ae(!1,t):be))+C("fs_walk","vec4(walk(fc.xy), 0.0, 1.0)"),V=()=>S(!1,!1)+N(!1,ie)+C("fs_h","vec4(blur(fc.xy, vec2(1, 0)), 0.0, 1.0)")+C("fs_v","vec4(blur(fc.xy, vec2(0, 1)), 0.0, 1.0)"),Ee=t=>S(!1,t)+N(!1,G(!1)+X+se)+C("fs_apply","shown(fc.xy)"),$e=t=>S(!1,t)+N(!1,G(!1)+X+ne)+C("fs_apply","veil(fc.xy)"),Fe=t=>S(!0,!1)+N(!0,G(!0)+le(t,ae(!0,t)))+Y("vec4(walk(gl_FragCoord.xy), 0.0, 1.0)"),ee=t=>S(!0,!1)+N(!0,ie)+Y(`vec4(blur(gl_FragCoord.xy, ivec2(${t?"1, 0":"0, 1"})), 0.0, 1.0)`),ze=()=>S(!0,!1)+N(!0,G(!0)+X+se)+Y("shown(gl_FragCoord.xy)"),Re=()=>S(!0,!1)+N(!0,G(!0)+X+ne)+Y("veil(gl_FragCoord.xy)"),te=14,D=27;function ke(t){let e=t.gl,a=t.st,v=e.createBuffer(),o=new Float32Array(4);e.bindBuffer(e.UNIFORM_BUFFER,v),e.bufferData(e.UNIFORM_BUFFER,208,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,te,v);let s=b=>console.error("[weft/render-shafts] program",b),i=b=>t.compileAsync([[we,b]]).then(([c])=>{e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Shafts"),te),a.useProgram(c);let y=e.getUniformLocation(c,"t_depth"),z=e.getUniformLocation(c,"t_in");return y&&e.uniform1i(y,D),z&&e.uniform1i(z,D+1),c}),n=[],h=[null,null,null],d=-1,p=!1,g,$=(b,c)=>(p||(p=!0,[ee(!0),ee(!1),ze()].forEach((y,z)=>void i(y).then(q=>{h[z]=q},s))),n[c]===void 0&&(n[c]=null,i(Fe(re[c])).then(y=>{n[c]=y},s)),n[c]&&(d=c),d>=0&&h[0]!==null&&h[1]!==null&&h[2]!==null),m=[-1,-1],F=[-1,-1],B=(b,c,y,z,q,H)=>{let U=y==="main-color";return{name:b,reads:U?[...c,y]:c,writes:[y],run(l,R){let O=b===W?1:0;(O===1||b===f)&&(R.epoch!==m[O]||R.scaleEpoch!==F[O])&&(m[O]=R.epoch,F[O]=R.scaleEpoch,o[0]=R.rectW("depth"),o[1]=R.rectH("depth"),O===0&&(o[2]=R.rectW(f),o[3]=R.rectH(f)),l.bindBuffer(l.UNIFORM_BUFFER,v),l.bufferSubData(l.UNIFORM_BUFFER,192,o)),a.useProgram(z()),a.bindVertexArray(t.emptyVao),a.depth(!1),a.cull(!1),a.blend(U),U&&l.blendFuncSeparate(l.ONE,l.ONE,l.ZERO,l.ONE),q&&(l.activeTexture(l.TEXTURE0+D),l.bindTexture(l.TEXTURE_2D,R.texture("depth-copy"))),H!==null&&(l.activeTexture(l.TEXTURE0+D+1),l.bindTexture(l.TEXTURE_2D,R.texture(H))),l.activeTexture(l.TEXTURE0),l.drawArrays(l.TRIANGLES,0,3),U&&l.blendFuncSeparate(l.SRC_ALPHA,l.ONE_MINUS_SRC_ALPHA,l.ONE,l.ONE_MINUS_SRC_ALPHA)}}};return{ready:$,veiled(){return g===void 0&&(g=null,i(Re()).then(b=>{g=b},s)),g!==null},veil:[B(W,["depth-copy"],"main-color",()=>g,!0,null)],nodes:[B(f,["depth-copy"],f,()=>n[d],!0,null),B("shafts-h",[f],P,()=>h[0],!1,f),B("shafts-v",[P],f,()=>h[1],!1,P),B("shafts-apply",[f,"depth-copy"],"main-color",()=>h[2],!0,f)],upload(b,c,y,z){e.bindBuffer(e.UNIFORM_BUFFER,v),e.bufferSubData(e.UNIFORM_BUFFER,b,z,c,y)}}}function Be(t,e){let a=t.device,v=GPUShaderStage.FRAGMENT,o=t.main.samples===4,s=a.createBuffer({label:"shafts",size:208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),i=new Float32Array(4),n={binding:0,visibility:v,buffer:{type:"uniform"}},h={binding:1,visibility:v,texture:{sampleType:"depth",multisampled:o}},d={binding:2,visibility:v,texture:{sampleType:"unfilterable-float"}},p=(r,w)=>a.createBindGroupLayout({label:r,entries:w}),g=null,$=async(r,w,_,E,x,u=1)=>{let T=a.createShaderModule({label:r,code:w});return a.createRenderPipelineAsync({label:r,layout:a.createPipelineLayout({bindGroupLayouts:[E]}),vertex:{module:T,entryPoint:"vs_shafts"},fragment:{module:T,entryPoint:_,targets:[x]},primitive:{topology:"triangle-list"},multisample:{count:u}})},m=[],F=-1,B=null,b=null,c=null,y,z=r=>console.error("[weft/render-shafts] pipeline",r),q=()=>({format:t.main.colors[0],blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}),H=(r,w)=>{let _={format:t.graph.supports("rg16f")?"rg16float":"rgba16float"};g===null&&(g={map:e?p("shafts-map",[n,h,...e.bglEntries()]):null,screen:p("shafts",[n,h]),blur:p("shafts-blur",[n,d]),apply:p("shafts-apply",[n,h,d])},$("shafts-blur",V(),"fs_h",g.blur,_).then(u=>{B=u},z),$("shafts-blur",V(),"fs_v",g.blur,_).then(u=>{b=u},z),$("shafts-apply",Ee(o),"fs_apply",g.apply,q(),t.main.samples).then(u=>{c=u},z));let E=r?3:0,x=E+w;return m[x]===void 0&&(m[x]=null,$("shafts",_e((r?ge:re)[w],o,r?e.wgsl.decl:null),"fs_walk",r?g.map:g.screen,_).then(u=>{m[x]=u},z)),m[x]?F=x:(F<E||F>=E+3)&&(F=[E,E+1,E+2].find(u=>m[u])??-1),F>=0&&B!==null&&b!==null&&c!==null},U=null,l=null,R=-1,O=-1,oe=()=>(y===void 0&&(y=null,U=p("shafts-veil",[n,h]),$("shafts-veil",$e(o),"fs_apply",U,q(),t.main.samples).then(r=>{y=r},z)),y!==null),ce=r=>{if(r.epoch!==R)l=a.createBindGroup({layout:U,entries:[{binding:0,resource:{buffer:s}},{binding:1,resource:r.view("depth")}]});else if(r.scaleEpoch===O)return;R=r.epoch,O=r.scaleEpoch,i[0]=r.rectW("depth"),i[1]=r.rectH("depth"),a.queue.writeBuffer(s,192,i)},J=-1,Q=-1,k={map:null,screen:null,h:null,v:null,a:null},ue=r=>{if(r.epoch!==J){let w={binding:0,resource:{buffer:s}},_={binding:1,resource:r.view("depth")},E=T=>({binding:2,resource:r.view(T)}),x=g,u=(T,A)=>a.createBindGroup({layout:T,entries:A});k.map=x.map?u(x.map,[w,_,...e.bindEntries()]):null,k.screen=u(x.screen,[w,_]),k.h=u(x.blur,[w,E(f)]),k.v=u(x.blur,[w,E(P)]),k.a=u(x.apply,[w,_,E(f)])}else if(r.scaleEpoch===Q)return;J=r.epoch,Q=r.scaleEpoch,i[0]=r.rectW("depth"),i[1]=r.rectH("depth"),i[2]=r.rectW(f),i[3]=r.rectH(f),a.queue.writeBuffer(s,192,i)},M=(r,w,_,E)=>{let x=_==="main-color",u={view:void 0,loadOp:x?"load":"clear",storeOp:"store"},T={label:r,colorAttachments:[u]},A={name:r,reads:x?[...w,_]:w,writes:[_],encode(fe,L){r===f?ue(L):r===W&&ce(L),u.view=L.view(_),u.storeOp=L.storeOp(A.index,0),x&&(u.resolveTarget=L.resolveTarget(A.index,0));let j=fe.beginRenderPass(T);L.viewport(j,A.index),E(j),j.draw(3),j.end()}};return A};return{ready:H,veiled:oe,veil:[M(W,["depth"],"main-color",r=>{r.setPipeline(y),r.setBindGroup(0,l)})],nodes:[M(f,["depth"],f,r=>{r.setPipeline(m[F]),r.setBindGroup(0,F>=3?k.map:k.screen)}),M("shafts-h",[f],P,r=>{r.setPipeline(B),r.setBindGroup(0,k.h)}),M("shafts-v",[P],f,r=>{r.setPipeline(b),r.setBindGroup(0,k.v)}),M("shafts-apply",[f,"depth"],"main-color",r=>{r.setPipeline(c),r.setBindGroup(0,k.a)})],upload(r,w,_,E){a.queue.writeBuffer(s,r,E,w,_)}}}function Oe(t){let e=t.render.seam,a=t.render.ext;if(!e||!a||a.targets?.[Z])return;let v=(d,p)=>t.report?.("render-shafts",{active:d,way:p});e.kind==="webgpu"?e.graph.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:e.main.samples}):e.graph.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"});let o=e.kind==="webgpu"&&a.shadow!==void 0,s=(d,p)=>({core:new de(d,p,o,v),side:p}),{core:i,side:n}=e.kind==="webgpu"?s(e.graph,Be(e,a.shadow)):s(e.graph,ke(e));(a.targets??=[])[Z]={cap:192,unit:16,dstUnit:16,block:1,upload:(d,p,g,$,m)=>n.upload(p,g,$,m.u8)};let h=a.post;h&&(a.post={want:d=>h.want(d),flags(d){h.flags(d),i.frame(e.frame,e.main.hdr)}}),v(!1,o?"shadow map":"screen")}var Ue=1218984496;export{Ue as abi,Oe as installWorker};
