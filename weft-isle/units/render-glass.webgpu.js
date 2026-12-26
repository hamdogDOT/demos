var be=(e,t)=>e+t>>>2,Le=`
struct GlassBlock {
  @align(16) params: vec4<f32>,
  @align(16) pieces: array<vec4<f32>, 640>,
}

`,H=e=>e===2||e===4,j=e=>e>2,q=5,G=6,Oe=(e,t)=>`
${Le}
@group(1) @binding(0) var<uniform> gs: GlassBlock;
${e>0?`@group(1) @binding(1) var<uniform> gs_rect: vec4<f32>;
@group(1) @binding(2) var gs_scene: texture_2d<f32>;
`:""}${j(e)?`@group(1) @binding(3) var gs_levels: texture_2d<f32>;
`:""}struct GsOut { @builtin(position) pos: vec4<f32>, @location(0) world: vec3<f32>, @location(1) n: vec3<f32>, @location(2) @interpolate(flat) r: u32 }
@vertex
fn vs_glass(@location(0) p: vec4<f32>, @location(1) nt: vec4<f32>, @builtin(instance_index) ii: u32) -> GsOut {
  let r = ii * 5u;
  let at = gs.pieces[r];
  let q = gs.pieces[r + 1u];
  let m = u32(gs.pieces[r + 4u].x);
  var o: GsOut;
  o.world = qrot(q, (meshes[m].dequant_offset.xyz + p.xyz * meshes[m].dequant_scale.xyz) * at.w) + at.xyz;
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.n = qrot(q, oct_decode(nt.xy));
  o.r = r;
  return o;
}
${e===0?"":`
struct GsRay { out: vec3<f32>, len: f32, end: vec3<f32> }
fn gs_ray(p: vec3<f32>, d: vec3<f32>, n: vec3<f32>, ior: f32, thick: f32, bend: f32) -> GsRay {
  let t = refract(d, n, 1.0 / ior);
  let c = max(-dot(t, n), 0.05);
  let len = thick * mix(1.0 / c, c, bend);
  return GsRay(normalize(mix(d, 2.0 * dot(d, t) * t - d, bend)), len, p + t * len);
}
fn gs_w(p: vec3<f32>, one: f32) -> f32 {
  let vp = frame.view_proj;
  return dot(vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w), vec4(p, one));
}
fn gs_pixel(p: vec2<f32>) -> vec2<f32> { return clamp((p * vec2(0.5, -0.5) + 0.5) * gs_rect.xy, vec2(0.5), gs_rect.xy - 0.5); }
fn gs_under(q: vec2<f32>, base: vec4<f32>, w0: f32) -> vec3<f32> {
  let f = q - 0.5;
  let c = vec2<i32>(f);
  let t = f - vec2<f32>(c);
  var sum = base.rgb * 1e-4;
  var k = 1e-4;
  for (var j = 0; j < 4; j++) {
    let o = vec2(j & 1, j >> 1u);
    let s = textureLoad(gs_scene, min(c + o, vec2<i32>(gs_rect.xy) - 1), 0);
    let g = mix(1.0 - t, t, vec2<f32>(o));
    let g1 = g.x * g.y * step(w0, s.a);
    sum += s.rgb * g1;
    k += g1;
  }
  return sum / k;
}
${j(e)?`fn gs_soft(q: vec2<f32>, lod: f32) -> vec3<f32> {
  let m = clamp(lod - 1.0, 0.0, ${G-1}.0);
  let h = exp2(m);
  let e = vec2(exp2(ceil(m)));
  let a = clamp(q - h, e, max(gs_rect.xy - e, e)) * gs_rect.zw;
  let b = clamp(q + h, e, max(gs_rect.xy - e, e)) * gs_rect.zw;
  return 0.25 * (textureSampleLevel(gs_levels, env_samp, a, m).rgb + textureSampleLevel(gs_levels, env_samp, b, m).rgb
    + textureSampleLevel(gs_levels, env_samp, vec2(a.x, b.y), m).rgb + textureSampleLevel(gs_levels, env_samp, vec2(b.x, a.y), m).rgb);
}
`:""}`}struct GsFrag { @location(0) c: vec4<f32>${t>0?`, @location(${t}) v: vec4<f32>`:""} }
@fragment
fn fs_glass(i: GsOut) -> GsFrag { return GsFrag(gs_color(i)${t>0?", vec4(0.0)":""}); }
fn gs_color(i: GsOut) -> vec4<f32> {
  let k2 = gs.pieces[i.r + 2u];
  let k3 = gs.pieces[i.r + 3u];
  let N = normalize(i.n);
  let V = normalize(frame.camera_time.xyz - i.world);
  let fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  let f1 = (k3.x - 1.0) / (k3.x + 1.0);
  let f0 = f1 * f1;
  let F = f0 + (1.0 - f0) * fv * fv * fv * fv * fv;
  let rough = max(k3.z, 0.045);
  let expo = lighting.exposure_flags.x;
  let lit = pbr_light(i.world, N, N, V, vec3(0.0), vec3(f0), rough, 1.0, vec3(0.0)) * expo;
${j(e)?"":`  let milk = clamp((k3.z - 0.02) * 1.5, 0.0, 1.0);
`}${e===0?`  let T = exp(k2.rgb * (-k2.w / max(-dot(refract(-V, N, 1.0 / k3.x), N), 0.05)));
  let amb = sh9_irradiance(-V) * (expo / PI);
  let past = T * ((1.0 - F) * (1.0 - milk));
  let mean = dot(past, vec3(1.0 / 3.0));
  let alpha = max(1.0 - mean, 1e-3);
  let sum = max(lit + amb * (past - mean) + sh9_irradiance(N) * T * (milk * (1.0 - F) * expo / PI), vec3(0.0));
  let c = mix(sum / alpha, frame.fog_color.rgb, fog_share(i.world));
  return vec4(select(srgb_oetf(clamp(pbr_neutral(c), vec3(0.0), vec3(1.0))), c, HDR), alpha);
}`:`  let vp = frame.view_proj;
  let w0 = gs_w(i.world, 1.0);
  let behind = textureLoad(gs_scene, vec2<i32>(i.pos.xy), 0);
  let mid = gs_ray(i.world, -V, N, k3.x, k2.w, k3.w);
  let w1 = gs_w(mid.end, 1.0);
  let dw = max(gs_w(mid.out, 0.0), 0.02);
  var z = max(behind.a, w0);
  var rest = max(z - w1, 0.0) / dw;
  for (var j = 0; j < 2; j++) {
    let h = vp * vec4(mid.end + mid.out * rest, 1.0);
    let a = textureLoad(gs_scene, vec2<i32>(gs_pixel(h.xy / max(h.w, 1e-3))), 0).a;
    z = mix(z, a, step(w0, a));
    rest = max(z - w1, 0.0) / dw;
  }
  var seen = vec3(0.0);
  for (var j = 0; j < ${H(e)?3:1}; j++) {
    let ray = ${H(e)?"gs_ray(i.world, -V, N, k3.x + k3.y * f32(j - 1), k2.w, k3.w)":"mid"};
${H(e)?`    rest = max(z - gs_w(ray.end, 1.0), 0.0) / max(gs_w(ray.out, 0.0), 0.02);
`:""}    let h = vp * vec4(ray.end + ray.out * rest, 1.0);
    let p = h.xy / max(h.w, 1e-3);
    let q = gs_pixel(p);
    let there = max(clamp((1.0 - max(abs(p.x), abs(p.y))) * 10.0, 0.0, 1.0) * step(1e-3, h.w), 1.0 - lighting.ibl.z);
    let far = textureSampleLevel(t_env, env_samp, ray.out, rough * lighting.ibl.y).rgb * (lighting.ibl.x * lighting.ibl.z * expo);
${j(e)?`    let up = length(vec3(vp[0].y, vp[1].y, vp[2].y));
    let lod = log2(max(k3.z * k3.z * (k3.x - 1.0) * (rest + ray.len / k3.x) * 0.5 / max(h.w, 1e-3) * up * gs_rect.y, 1e-3));
    let near = mix(gs_under(q, behind, w0), gs_soft(q, lod), clamp(lod, 0.0, 1.0));
`:`    let near = gs_under(q, behind, w0);
`}    let s = mix(far, near, there);
    ${H(e)?"seen += s * vec3(f32(j == 0), f32(j == 1), f32(j == 2));":"seen = s;"}
  }
${j(e)?"":`  seen = mix(seen, sh9_irradiance(N) * (expo / PI), milk);
`}  let past = exp(-k2.rgb * mid.len) * (1.0 - F);
  return vec4(mix(lit, frame.fog_color.rgb * (1.0 - past), fog_share(i.world)) + seen * past, 1.0);
}`}
`,$e=e=>`
@group(1) @binding(3) var gs_color: texture_2d<f32>;
@group(1) @binding(4) var gs_depth: texture_depth_${e?"multisampled_":""}2d;
@vertex
fn vs_gscene(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment
fn fs_gscene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy);
  let vp = frame.view_proj;
  let r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  let r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  let al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  return vec4(textureLoad(gs_color, p, 0).rgb, min((r2.w - al * r3.w) / max(textureLoad(gs_depth, p, 0) - al, 1e-9), 65000.0));
}
`,qe=`
@group(0) @binding(0) var<uniform> last: vec4<i32>;
@group(0) @binding(1) var src: texture_2d<f32>;
@vertex
fn vs_gblur(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment
fn fs_gblur(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let c = vec2<i32>(at.xy) * 2 - 1;
  let w = vec4(0.125, 0.375, 0.375, 0.125);
  var sum = vec4(0.0);
  for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) {
    sum += textureLoad(src, clamp(c + vec2(x, y), vec2(0), last.xy), 0) * (w[x] * w[y]);
  } }
  return sum;
}
`,oe=20,x="glass-scene",ie=16,ye=80,W=128,U="glass-copy",le="water-scene",je=["main","decals-end","ssao-apply","ssr-apply","water","liquid","gas3d-apply","shafts-apply"],Ae={format:"rgba16f",sampled:!0,dynamic:!0},_e=e=>Math.ceil(e/64)*32,Se=class{constructor(e,t,a,m,r,c,l,n){this.g=e,this.scene=t,this.blur=a,this.full=m,this.plain=r,this.ready=c,this.free=l,this.report=n}#e=0;#r=!1;#t="";#s=null;count=0;mesh=new Uint32Array(W);way=new Uint8Array(W);row=new Uint8Array(W);rect=new Float32Array(4);w=new Int32Array(G+1);h=new Int32Array(G+1);lw=0;lh=0;#a=-1;#i=-1;frame(e,t){let a=e.u32,m=a[be(e.desc,16)],r=e.base+a[be(e.desc,12)]>>>2,c=0;for(let p=0;p<m;p++){let z=r+p*4;a[z+0]===oe&&a[z+3]>ie&&(c=a[z+2]>>>2)}let l=0,n=0;if(c!==0){(this.#s===null||this.#s.buffer!==a.buffer)&&(this.#s=new Float32Array(a.buffer));let p=this.#s;n=p[c+3];let z=t?0:p[c+1],A=t&&p[c]>0?1:p[c+2];if(n>0&&p[c]===0)for(let b=0;b<(t?1:5);b++)(b===0||(n&1<<b)!==0)&&this.ready(b);if(p[c]>0){let b=this.ready(0),B=!1;for(let T=1;T<5;T++)(A&1<<T)!==0&&this.ready(T)&&(B=!0);z>0&&this.ready(1)&&(B=!0),B?l=(A&24)!==0?3:2:b&&(l=1)}}c===0||t||(n&30)===0?this.#o():(n&24)===0&&this.lw>0&&(this.lw=0,this.free());let u=this.g,v=l>1?u.desc(le)!==void 0?le:U:this.#t;if(!(l===this.#e&&v===this.#t&&(l===0||u.version===this.#i||(this.#i=u.version,this.#l()<u.passIndex(l>1?this.scene.name:this.full.name))))){if(this.#e>0&&u.removePass(this.full.name),this.#e>1&&u.removePass(this.scene.name),this.#e>2&&u.removePass(this.blur.name),this.#e=l,l>1&&v!==this.#t&&(v===U?(u.declareTarget(U,Ae),this.#r=!0):this.#r&&(u.dropTarget(U),this.#r=!1),u.alias(x,v),this.#t=v),l>0){let p=u.passes[this.#l()+1]?.name;l>1&&u.addPass(this.scene,p),l>2&&u.addPass(this.blur,p),u.addPass(l>1?this.full:this.plain,p)}this.#i=u.version,this.#a=-1,this.report({active:l>0,copy:l>1,blur:l>2,shared:l>1&&v===le})}}#l(){let e=-1;for(let t of je)e=Math.max(e,this.g.passIndex(t));return e}#o(){this.#t!==""&&(this.#e>1&&(this.g.removePass(this.full.name),this.g.removePass(this.scene.name),this.g.removePass(this.blur.name),this.#e=0,this.report({active:!1,copy:!1,blur:!1,shared:!1})),this.#r&&this.g.dropTarget(U),this.#r=!1,this.#t="",this.lw=0,this.free())}sizes(){let e=this.g;if(e.scaleEpoch===this.#a)return!1;this.#a=e.scaleEpoch,this.w[0]=e.rectW(x),this.h[0]=e.rectH(x),this.#e>2&&(this.lw=_e(e.width(x)),this.lh=_e(e.height(x)));for(let t=1;t<=G;t++)this.w[t]=this.w[t-1]+1>>1,this.h[t]=this.h[t-1]+1>>1;return this.rect[0]=this.w[0],this.rect[1]=this.h[0],this.rect[2]=.5/Math.max(this.lw,1),this.rect[3]=.5/Math.max(this.lh,1),!0}read(e,t){let a=this.count=Math.min(e[t],W),m=e[t+1],r=this.#e<2;for(let n=0;n<a;n++){let u=t+(ie+n*ye>>>2)+16;this.mesh[n]=e[u],this.way[n]=r?0:e[u+1],this.row[n]=n}if(!r||m===0)return;let c=t+(ie>>>2)+18,l=ye>>>2;for(let n=0,u=m-1,v=m;n<a;n++)this.row[n]=v>=a||u>=0&&e[c+u*l]>=e[c+v*l]?u--:v++}run(e){let t=this.row[e],a=this.mesh[t],m=this.way[t],r=1;for(;e+r<this.count&&this.row[e+r]===t+r&&this.mesh[t+r]===a&&this.way[t+r]===m;)r++;return r}},Ne=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]}];function Ue(e,t,a,m){let r=e.device,c=GPUShaderStage.FRAGMENT,l=GPUShaderStage.VERTEX,n=GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,u=r.createBuffer({label:"glass",size:10256,usage:n}),v=r.createBuffer({label:"glass-rect",size:16,usage:n}),p=Array.from({length:G},()=>r.createBuffer({label:"glass-last",size:16,usage:n})),z=new Int32Array(4),A=e.main.samples===4,b=(i,s)=>({binding:i,visibility:c,texture:{sampleType:s}}),B=(i,s)=>({binding:i,visibility:s,buffer:{type:"uniform"}}),T=B(0,l|c),ne=[T,B(1,c),b(2,"unfilterable-float")],V=[[T],ne,[...ne,b(3,"float")]].map(i=>r.createBindGroupLayout({label:"glass",entries:i})),ue=r.createBindGroupLayout({label:x,entries:[b(3,"unfilterable-float"),{binding:4,visibility:c,texture:{sampleType:"depth",multisampled:A}}]}),ce=r.createBindGroupLayout({label:"glass-blur",entries:[B(0,c),b(1,"unfilterable-float")]}),X=i=>i===0?0:j(i)?2:1,de={binding:0,resource:{buffer:u}},O=[r.createBindGroup({layout:V[0],entries:[de]}),null,null],P=[],F=null,Y=null,pe=!0,Q=i=>console.error("[weft/render-glass] pipeline",i),J=(i,s,o)=>{let d=i*q+o;if(P[d]!==void 0)return Promise.resolve();P[d]=null;let f=r.createShaderModule({label:"glass",code:t.code+Oe(o,a)}),g=o===0?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,_=s.targets(g,a>0&&o>0?1<<a:0),w=a>0?_.slice(0,a+1).map((y,L)=>L===0||L===a?y:null):_.slice(0,1);return r.createRenderPipelineAsync({label:"glass",layout:r.createPipelineLayout({bindGroupLayouts:[t.layout,V[X(o)]]}),vertex:{module:f,entryPoint:"vs_glass",buffers:Ne},fragment:{module:f,entryPoint:"fs_glass",targets:w,constants:{HDR:s.hdr?1:0}},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:s.depthFormat,depthWriteEnabled:o>0,depthCompare:s.depthCompare},multisample:{count:s.samples}}).then(y=>{P[d]=y},Q)},ke=i=>{if(P[e.mode*q+i]===void 0&&J(e.mode,e.main,i),pe&&(pe=!1,e.addVariant(s=>Promise.all([J(e.mode^1,s.main,0),s.main.hdr?J(e.mode^1,s.main,1):void 0]).then(()=>{}))),i>0&&F===null&&!he){he=!0;let s=(o,d,f,g,_)=>{let w=r.createShaderModule({label:o,code:d});return r.createRenderPipelineAsync({label:o,layout:r.createPipelineLayout({bindGroupLayouts:_}),vertex:{module:w,entryPoint:f},fragment:{module:w,entryPoint:g,targets:[{format:"rgba16float"}]}})};s(x,t.code+$e(A),"vs_gscene","fs_gscene",[t.layout,ue]).then(o=>{F=o},Q),s("glass-blur",qe,"vs_gblur","fs_gblur",[ce]).then(o=>{Y=o},Q)}return!!P[e.mode*q+i]&&(i===0||F!==null&&Y!==null)},he=!1,S=null,N=[],K=[],R=0,Z=0,fe=()=>{S?.destroy(),S=null,R=0,N=[],K=[],O[2]=null},me=-1,ve=null,ze=i=>{let s=h.sizes(),o=i.epoch!==me;if(!s&&!o)return;r.queue.writeBuffer(v,0,h.rect);let d=h.lw>0,f=d&&(h.lw!==R||h.lh!==Z);if(f&&(fe(),R=h.lw,Z=h.lh,S=r.createTexture({label:"glass-levels",size:[R,Z],mipLevelCount:G,format:"rgba16float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),N=Array.from({length:G},(w,y)=>S.createView({baseMipLevel:y,mipLevelCount:1}))),d)for(let w=0;w<G;w++)z[0]=h.w[w]-1,z[1]=h.h[w]-1,r.queue.writeBuffer(p[w],0,z);if(!o&&!f)return;me=i.epoch;let g={binding:2,resource:i.view(x)},_=[de,{binding:1,resource:{buffer:v}},g];ve=r.createBindGroup({layout:ue,entries:[{binding:3,resource:i.view("main-out")},{binding:4,resource:i.view("depth")}]}),O[1]=r.createBindGroup({layout:V[1],entries:_}),d&&(O[2]=r.createBindGroup({layout:V[2],entries:[..._,{binding:3,resource:S.createView()}]}),K=N.map((w,y)=>r.createBindGroup({layout:ce,entries:[{binding:0,resource:{buffer:p[y]}},{binding:1,resource:y===0?i.view(x):N[y-1]}]})))},I={view:void 0,loadOp:"clear",storeOp:"store"},Ge={label:x,colorAttachments:[I]},ge={name:x,reads:["main-out","depth"],writes:[x],encode(i,s){ze(s),I.view=s.view(x);let o=i.beginRenderPass(Ge);s.viewport(o,ge.index),o.setPipeline(F),o.setBindGroup(0,t.group()),o.setBindGroup(1,ve),o.draw(3),o.end()}},Pe={label:"glass-blur",colorAttachments:[I]},Be={name:"glass-blur",reads:[x],writes:[],encode(i){for(let s=0;s<G;s++){I.view=N[s];let o=i.beginRenderPass(Pe);o.setViewport(0,0,h.w[s+1],h.h[s+1],0,1),o.setPipeline(Y),o.setBindGroup(0,K[s]),o.draw(3),o.end()}}},E={view:void 0,loadOp:"load",storeOp:"store"},M={view:void 0,loadOp:"load",storeOp:"store"},ee={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},C=[E];if(a>0){for(;C.length<a;)C.push(null);C.push(M)}let Te={label:"glass",colorAttachments:C,depthStencilAttachment:ee},te=a>0?["main-color","depth","out:velocity"]:["main-color","depth"],we=i=>{let s={name:"glass",reads:i?[...te,x]:te,writes:te,encode(o,d){let f=s.index;E.view=d.view("main-color"),E.storeOp=d.storeOp(f,0),E.resolveTarget=d.resolveTarget(f,0),ee.view=d.view("depth"),ee.depthStoreOp=d.storeOp(f,1),a>0&&(M.view=d.view("out:velocity"),M.storeOp=d.storeOp(f,2),M.resolveTarget=d.resolveTarget(f,2));let g=o.beginRenderPass(Te);d.viewport(g,f),g.setBindGroup(0,t.group());let _=-1,w=-1,y=-1;for(let L=0,re=1;L<h.count;L+=re){re=h.run(L);let se=h.row[L],ae=h.mesh[se],$=e.meshes[ae],k=h.way[se];k>0&&(!P[e.mode*q+k]||!O[X(k)])&&(k=1),(!i||!P[e.mode*q+k])&&(k=0);let xe=P[e.mode*q+k],D=X(k);!$||!xe||!O[D]||(k!==_&&(g.setPipeline(xe),_=k),D!==w&&(g.setBindGroup(1,O[D]),w=D),ae!==y&&(g.setVertexBuffer(0,$.vb[0]),g.setVertexBuffer(1,$.vb[1]),g.setIndexBuffer($.ib,$.format),y=ae),g.drawIndexed($.count,re,0,0,se))}g.end()}};return s},h=new Se(e.graph,ge,Be,we(!0),we(!1),ke,fe,m);return{frame:(i,s)=>h.frame(i,s),upload(i,s,o,d,f){r.queue.writeBuffer(u,s,f.u8,o,d),h.read(f.f32,o>>>2)}}}function Ve(e){let t=e.render.seam,a=e.render.ext;if(!t||!a||a.targets?.[oe])return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let m=l=>e.report?.("render-glass",l),r=null,c=a.water;a.water={lit(l){c?.lit(l);let n=a.taa?.velocity??0;r=t.kind==="webgpu"?Ue(t,l,n,m):null(t,l,n,m)},frame(l,n){c?.frame(l,n),r?.frame(l,n||!t.main.hdr)}},a.post??={want(){},flags(){a.water.frame(t.frame,!0)}},(a.targets??=[])[oe]={cap:10256,unit:16,dstUnit:16,block:1,upload:(l,n,u,v,p)=>r?.upload(l,n,u,v,p)},m({active:!1,copy:!1,blur:!1,shared:!1})}var Fe=706212598;export{Fe as abi,Ve as installWorker};
