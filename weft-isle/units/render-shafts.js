var re=1024;var de=48,ve=256,Be=1<<20,K=(t,e)=>t+e>>>2,Se=re*32,Ne=re*4,Ae=ve*de,Z=21,f="shafts",B="shafts-blur",W="shafts-veil",he=["main","decals-end","ssao-apply","ssr-apply","outline","water","liquid","gas3d-apply"],ge=class{constructor(t,e,a,v){this.g=t,this.side=e,this.map=a,this.report=v}#r=null;#e=!1;#a=!1;#t="screen";#s=-1;frame(t,e){let a=t.u32,v=a[K(t.desc,36)],o=t.base+a[K(t.desc,32)]>>>2,i=0;if(e)for(let m=0;m<v;m++){let k=o+m*4;a[k]===Z&&a[k+3]>0&&(i=a[k+2]>>>2)}if(i===0){this.#l(!0);return}(this.#r===null||this.#r.buffer!==a.buffer)&&(this.#r=new Float32Array(a.buffer));let s=this.#r,n=this.map&&s[i+3]===1,h=i+44,d=n?"shadow map":s[h+2]>0?"screen":"veil",p=d==="veil";if(p&&!(s[h+3]>0)){this.#l(!1);return}let g=s[i+7]|0;if(!(p?this.side.veiled():this.side.ready(n,g))){this.#l(!1);return}let F=this.g;if(!p&&!this.#a){let m={format:F.supports("rg16f")?"rg16f":"rgba16f",sampled:!0,scale:.5,dynamic:!0};F.declareTarget(f,m),F.declareTarget(B,m),this.#a=!0}this.#e&&p!==(this.#t==="veil")&&this.#i(),(!this.#e||F.version!==this.#s)&&this.#n(p?this.side.veil:this.side.nodes),(!this.#e||d!==this.#t)&&(this.#e=!0,this.#t=d,this.report(!0,d))}#n(t){let e=this.g,a=e.passes,v=t[0].name,o=-1,i=-1;for(let s=0;s<a.length;s++){let n=a[s].name;n===v&&(i=s),he.includes(n)&&(o=s)}if(i<o||i<0){if(i>=0)for(let n of t)e.removePass(n.name);let s=i>=0?this.g.passes[o+1-t.length]?.name:a[o+1]?.name;for(let n of t)e.addPass(n,s)}this.#s=e.version}#i(){this.#e=!1;for(let t of this.#t==="veil"?this.side.veil:this.side.nodes)this.g.removePass(t.name)}#l(t){this.#e&&(this.#i(),this.report(!1,this.#t)),t&&this.#a&&(this.#a=!1,this.g.dropTarget(f),this.g.dropTarget(B))}},me=`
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

`,ye=`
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

`,xe=[12,24,48],ae=[12,24,31],we={flt:"f32",u32:"u32",vc2:"vec2<f32>",vc3:"vec3<f32>",vc4:"vec4<f32>",iv2:"vec2<i32>"},be={flt:"float",u32:"uint",vc2:"vec2",vc3:"vec3",vc4:"vec4",iv2:"ivec2"},G="(flt|u32|vc2|vc3|vc4|iv2)";function S(t,e){return t?e.replace(/\bdef |\bvar /g,"").replace(/\bLOOP\((\w+), (\w+)\)/g,"for (int $1 = 0; $1 < $2; $1++)").replace(new RegExp(`\\b${G}\\b`,"g"),a=>be[a]):e.replace(new RegExp(`\\bdef ${G} (\\w+)\\(([^)]*)\\)`,"g"),(a,v,o,i)=>`fn ${o}(${i.replace(new RegExp(`${G} (\\w+)`,"g"),"$2: $1")}) -> ${v}`).replace(new RegExp(`\\bvar ${G} (?=\\w+ =)`,"g"),"var ").replace(new RegExp(`\\b${G} (?=\\w+ =)`,"g"),"let ").replace(/\bLOOP\((\w+), (\w+)\)/g,"for (var $1 = 0; $1 < $2; $1++)").replace(new RegExp(`\\b${G}\\b`,"g"),a=>we[a])}var _e=`@vertex
fn vs_shafts(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> {
  return vec4(vec2(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
`,Ee=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }`,N=(t,e)=>t?`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${ye}
layout(std140) uniform Shafts { ShaftsBlock u; };
uniform sampler2D t_depth;
uniform sampler2D t_in;
out vec4 o;
float dep(ivec2 q) { return texelFetch(t_depth, q, 0).r; }
vec2 got(ivec2 q) { return texelFetch(t_in, q, 0).rg; }
`:`${me}
@group(0) @binding(0) var<uniform> u: ShaftsBlock;
@group(0) @binding(1) var t_depth: texture_depth_${e?"multisampled_":""}2d;
@group(0) @binding(2) var t_in: texture_2d<f32>;
${_e}fn dep(q: vec2<i32>) -> f32 { return textureLoad(t_depth, q, 0); }
fn got(q: vec2<i32>) -> vec2<f32> { return textureLoad(t_in, q, 0).rg; }
`,I=t=>`def flt scene_t(flt z) { return (u.depth.x + u.depth.y * z) / max(u.depth.z + u.depth.w * z, 1e-9); }
def flt end_t(iv2 q) { return min(scene_t(dep(q)), u.air.y); }
def vc2 ndc_of(vc2 p) { return (p / u.rects.xy * 2.0 - 1.0) * vec2(1.0, ${t?"1.0":"-1.0"}); }
def vc3 ray_of(vc2 n) { return u.ray.xyz + u.ray_x.xyz * n.x + u.ray_y.xyz * n.y; }
`,le=(t,e)=>[`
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
    flt v = mix(u.screen.w, flt(1u - ((dark >> u32(i)) & 1u)), u.screen.z);`],Fe=[`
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
    let v = max(textureSampleCompareLevel(t_shadow, shadow_samp, uv, min(p.z, 1.0)), step(1.0, p.z));`],se=(t,[e,a])=>`def vc2 walk(vc2 px) {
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
`,ne=`def vc4 shown(vc2 px) {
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
`,oe=`def vc4 veil(vc2 px) {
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
`,M=(t,e)=>`@fragment
fn ${t}(@builtin(position) fc: vec4<f32>) -> @location(0) vec4<f32> { return ${e}; }
`,Y=t=>`void main() { o = ${t}; }`,ke=(t,e,a)=>N(!1,e)+(a??"")+S(!1,I(!1)+se(t,a===null?le(!1,t):Fe))+M("fs_walk","vec4(walk(fc.xy), 0.0, 1.0)"),V=()=>N(!1,!1)+S(!1,ie)+M("fs_h","vec4(blur(fc.xy, vec2(1, 0)), 0.0, 1.0)")+M("fs_v","vec4(blur(fc.xy, vec2(0, 1)), 0.0, 1.0)"),Re=t=>N(!1,t)+S(!1,I(!1)+X+ne)+M("fs_apply","shown(fc.xy)"),$e=t=>N(!1,t)+S(!1,I(!1)+X+oe)+M("fs_apply","veil(fc.xy)"),Oe=t=>N(!0,!1)+S(!0,I(!0)+se(t,le(!0,t)))+Y("vec4(walk(gl_FragCoord.xy), 0.0, 1.0)"),ee=t=>N(!0,!1)+S(!0,ie)+Y(`vec4(blur(gl_FragCoord.xy, ivec2(${t?"1, 0":"0, 1"})), 0.0, 1.0)`),Ue=()=>N(!0,!1)+S(!0,I(!0)+X+ne)+Y("shown(gl_FragCoord.xy)"),ze=()=>N(!0,!1)+S(!0,I(!0)+X+oe)+Y("veil(gl_FragCoord.xy)"),te=14,j=27;function Te(t){let e=t.gl,a=t.st,v=e.createBuffer(),o=new Float32Array(4);e.bindBuffer(e.UNIFORM_BUFFER,v),e.bufferData(e.UNIFORM_BUFFER,208,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,te,v);let i=b=>console.error("[weft/render-shafts] program",b),s=b=>t.compileAsync([[Ee,b]]).then(([c])=>{e.uniformBlockBinding(c,e.getUniformBlockIndex(c,"Shafts"),te),a.useProgram(c);let y=e.getUniformLocation(c,"t_depth"),R=e.getUniformLocation(c,"t_in");return y&&e.uniform1i(y,j),R&&e.uniform1i(R,j+1),c}),n=[],h=[null,null,null],d=-1,p=!1,g,F=(b,c)=>(p||(p=!0,[ee(!0),ee(!1),Ue()].forEach((y,R)=>void s(y).then(A=>{h[R]=A},i))),n[c]===void 0&&(n[c]=null,s(Oe(ae[c])).then(y=>{n[c]=y},i)),n[c]&&(d=c),d>=0&&h[0]!==null&&h[1]!==null&&h[2]!==null),m=[-1,-1],k=[-1,-1],U=(b,c,y,R,A,C)=>{let T=y==="main-color";return{name:b,reads:T?[...c,y]:c,writes:[y],run(l,$){let z=b===W?1:0;(z===1||b===f)&&($.epoch!==m[z]||$.scaleEpoch!==k[z])&&(m[z]=$.epoch,k[z]=$.scaleEpoch,o[0]=$.rectW("depth"),o[1]=$.rectH("depth"),z===0&&(o[2]=$.rectW(f),o[3]=$.rectH(f)),l.bindBuffer(l.UNIFORM_BUFFER,v),l.bufferSubData(l.UNIFORM_BUFFER,192,o)),a.useProgram(R()),a.bindVertexArray(t.emptyVao),a.depth(!1),a.cull(!1),a.blend(T),T&&l.blendFuncSeparate(l.ONE,l.ONE,l.ZERO,l.ONE),A&&(l.activeTexture(l.TEXTURE0+j),l.bindTexture(l.TEXTURE_2D,$.texture("depth-copy"))),C!==null&&(l.activeTexture(l.TEXTURE0+j+1),l.bindTexture(l.TEXTURE_2D,$.texture(C))),l.activeTexture(l.TEXTURE0),l.drawArrays(l.TRIANGLES,0,3),T&&l.blendFuncSeparate(l.SRC_ALPHA,l.ONE_MINUS_SRC_ALPHA,l.ONE,l.ONE_MINUS_SRC_ALPHA)}}};return{ready:F,veiled(){return g===void 0&&(g=null,s(ze()).then(b=>{g=b},i)),g!==null},veil:[U(W,["depth-copy"],"main-color",()=>g,!0,null)],nodes:[U(f,["depth-copy"],f,()=>n[d],!0,null),U("shafts-h",[f],B,()=>h[0],!1,f),U("shafts-v",[B],f,()=>h[1],!1,B),U("shafts-apply",[f,"depth-copy"],"main-color",()=>h[2],!0,f)],upload(b,c,y,R){e.bindBuffer(e.UNIFORM_BUFFER,v),e.bufferSubData(e.UNIFORM_BUFFER,b,R,c,y)}}}function Pe(t,e){let a=t.device,v=GPUShaderStage.FRAGMENT,o=t.main.samples===4,i=a.createBuffer({label:"shafts",size:208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s=new Float32Array(4),n={binding:0,visibility:v,buffer:{type:"uniform"}},h={binding:1,visibility:v,texture:{sampleType:"depth",multisampled:o}},d={binding:2,visibility:v,texture:{sampleType:"unfilterable-float"}},p=(r,w)=>a.createBindGroupLayout({label:r,entries:w}),g=null,F=async(r,w,_,E,x,u=1)=>{let P=a.createShaderModule({label:r,code:w});return a.createRenderPipelineAsync({label:r,layout:a.createPipelineLayout({bindGroupLayouts:[E]}),vertex:{module:P,entryPoint:"vs_shafts"},fragment:{module:P,entryPoint:_,targets:[x]},primitive:{topology:"triangle-list"},multisample:{count:u}})},m=[],k=-1,U=null,b=null,c=null,y,R=r=>console.error("[weft/render-shafts] pipeline",r),A=()=>({format:t.main.colors[0],blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}),C=(r,w)=>{let _={format:t.graph.supports("rg16f")?"rg16float":"rgba16float"};g===null&&(g={map:e?p("shafts-map",[n,h,...e.bglEntries()]):null,screen:p("shafts",[n,h]),blur:p("shafts-blur",[n,d]),apply:p("shafts-apply",[n,h,d])},F("shafts-blur",V(),"fs_h",g.blur,_).then(u=>{U=u},R),F("shafts-blur",V(),"fs_v",g.blur,_).then(u=>{b=u},R),F("shafts-apply",Re(o),"fs_apply",g.apply,A(),t.main.samples).then(u=>{c=u},R));let E=r?3:0,x=E+w;return m[x]===void 0&&(m[x]=null,F("shafts",ke((r?xe:ae)[w],o,r?e.wgsl.decl:null),"fs_walk",r?g.map:g.screen,_).then(u=>{m[x]=u},R)),m[x]?k=x:(k<E||k>=E+3)&&(k=[E,E+1,E+2].find(u=>m[u])??-1),k>=0&&U!==null&&b!==null&&c!==null},T=null,l=null,$=-1,z=-1,ce=()=>(y===void 0&&(y=null,T=p("shafts-veil",[n,h]),F("shafts-veil",$e(o),"fs_apply",T,A(),t.main.samples).then(r=>{y=r},R)),y!==null),ue=r=>{if(r.epoch!==$)l=a.createBindGroup({layout:T,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:r.view("depth")}]});else if(r.scaleEpoch===z)return;$=r.epoch,z=r.scaleEpoch,s[0]=r.rectW("depth"),s[1]=r.rectH("depth"),a.queue.writeBuffer(i,192,s)},J=-1,Q=-1,O={map:null,screen:null,h:null,v:null,a:null},fe=r=>{if(r.epoch!==J){let w={binding:0,resource:{buffer:i}},_={binding:1,resource:r.view("depth")},E=P=>({binding:2,resource:r.view(P)}),x=g,u=(P,q)=>a.createBindGroup({layout:P,entries:q});O.map=x.map?u(x.map,[w,_,...e.bindEntries()]):null,O.screen=u(x.screen,[w,_]),O.h=u(x.blur,[w,E(f)]),O.v=u(x.blur,[w,E(B)]),O.a=u(x.apply,[w,_,E(f)])}else if(r.scaleEpoch===Q)return;J=r.epoch,Q=r.scaleEpoch,s[0]=r.rectW("depth"),s[1]=r.rectH("depth"),s[2]=r.rectW(f),s[3]=r.rectH(f),a.queue.writeBuffer(i,192,s)},D=(r,w,_,E)=>{let x=_==="main-color",u={view:void 0,loadOp:x?"load":"clear",storeOp:"store"},P={label:r,colorAttachments:[u]},q={name:r,reads:x?[...w,_]:w,writes:[_],encode(pe,L){r===f?fe(L):r===W&&ue(L),u.view=L.view(_),u.storeOp=L.storeOp(q.index,0),x&&(u.resolveTarget=L.resolveTarget(q.index,0));let H=pe.beginRenderPass(P);L.viewport(H,q.index),E(H),H.draw(3),H.end()}};return q};return{ready:C,veiled:ce,veil:[D(W,["depth"],"main-color",r=>{r.setPipeline(y),r.setBindGroup(0,l)})],nodes:[D(f,["depth"],f,r=>{r.setPipeline(m[k]),r.setBindGroup(0,k>=3?O.map:O.screen)}),D("shafts-h",[f],B,r=>{r.setPipeline(U),r.setBindGroup(0,O.h)}),D("shafts-v",[B],f,r=>{r.setPipeline(b),r.setBindGroup(0,O.v)}),D("shafts-apply",[f,"depth"],"main-color",r=>{r.setPipeline(c),r.setBindGroup(0,O.a)})],upload(r,w,_,E){a.queue.writeBuffer(i,r,E,w,_)}}}function qe(t){let e=t.render.seam,a=t.render.ext;if(!e||!a||a.targets?.[Z])return;let v=(d,p)=>t.report?.("render-shafts",{active:d,way:p});e.kind==="webgpu"?e.graph.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:e.main.samples}):e.graph.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"});let o=e.kind==="webgpu"&&a.shadow!==void 0,i=(d,p)=>({core:new ge(d,p,o,v),side:p}),{core:s,side:n}=e.kind==="webgpu"?i(e.graph,Pe(e,a.shadow)):i(e.graph,Te(e));(a.targets??=[])[Z]={cap:192,unit:16,dstUnit:16,block:1,upload:(d,p,g,F,m)=>n.upload(p,g,F,m.u8)};let h=a.post;h&&(a.post={want:d=>h.want(d),flags(d){h.flags(d),s.frame(e.frame,e.main.hdr)}}),v(!1,o?"shadow map":"screen")}export{qe as installWorker};
