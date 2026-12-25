var ke=1024;var qe=48,Oe=256,Ie=1<<20,be=(e,t)=>e+t>>>2,Ee=ke*32,Me=ke*4,Ce=Oe*qe,$e=`
struct GlassBlock {
  @align(16) params: vec4<f32>,
  @align(16) pieces: array<vec4<f32>, 640>,
}

`,H=e=>e===2||e===4,j=e=>e>2,$=5,G=6,je=(e,t)=>`
${$e}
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
fn gs_env(f0: f32, fv: f32, rough: f32) -> f32 {
  let t = textureSampleLevel(t_lut, env_samp, vec2(1.0 - fv, rough), 0.0).rg;
  let k = f0 + (max(1.0 - rough, f0) - f0) * fv * fv * fv * fv * fv;
  return (f0 * t.x + t.y) / max(k * t.x + t.y, 1e-4);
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
  let V = normalize(frame.camera_pos - i.world);
  let fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  let f1 = (k3.x - 1.0) / (k3.x + 1.0);
  let f0 = f1 * f1;
  let F = f0 + (1.0 - f0) * fv * fv * fv * fv * fv;
  let rough = max(k3.z, 0.045);
  let expo = lighting.exposure_flags.x;
  let lit = pbr_light(i.world, N, N, V, vec3(0.0), vec3(f0), rough, gs_env(f0, fv, rough), vec3(0.0)) * expo;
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
`,Ae=e=>`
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
`,Ne=`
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
`,oe=20,w="glass-scene",le=16,ye=80,W=128,U="glass-copy",ie="water-scene",Se=["main","decals-end","ssao-apply","ssr-apply","water","liquid","shafts-apply"],Ue={format:"rgba16f",sampled:!0,dynamic:!0},_e=e=>Math.ceil(e/64)*32,Fe=class{constructor(e,t,a,v,r,u,i,n){this.g=e,this.scene=t,this.blur=a,this.full=v,this.plain=r,this.ready=u,this.free=i,this.report=n}#e=0;#r=!1;#t="";#s=null;count=0;mesh=new Uint32Array(W);way=new Uint8Array(W);row=new Uint8Array(W);rect=new Float32Array(4);w=new Int32Array(G+1);h=new Int32Array(G+1);lw=0;lh=0;#a=-1;#l=-1;frame(e,t){let a=e.u32,v=a[be(e.desc,36)],r=e.base+a[be(e.desc,32)]>>>2,u=0;for(let p=0;p<v;p++){let k=r+p*4;a[k]===oe&&a[k+3]>le&&(u=a[k+2]>>>2)}let i=0,n=0;if(u!==0){(this.#s===null||this.#s.buffer!==a.buffer)&&(this.#s=new Float32Array(a.buffer));let p=this.#s;n=p[u+3];let k=t?0:p[u+1],A=t&&p[u]>0?1:p[u+2];if(p[u]>0){let L=this.ready(0),P=!1;for(let B=1;B<5;B++)(A&1<<B)!==0&&this.ready(B)&&(P=!0);k>0&&this.ready(1)&&(P=!0),P?i=(A&24)!==0?3:2:L&&(i=1)}}u===0||t||(n&30)===0?this.#o():(n&24)===0&&this.lw>0&&(this.lw=0,this.free());let c=this.g,m=i>1?c.desc(ie)!==void 0?ie:U:this.#t;if(!(i===this.#e&&m===this.#t&&(i===0||c.version===this.#l||(this.#l=c.version,this.#i()<c.passIndex(i>1?this.scene.name:this.full.name))))){if(this.#e>0&&c.removePass(this.full.name),this.#e>1&&c.removePass(this.scene.name),this.#e>2&&c.removePass(this.blur.name),this.#e=i,i>1&&m!==this.#t&&(m===U?(c.declareTarget(U,Ue),this.#r=!0):this.#r&&(c.dropTarget(U),this.#r=!1),c.alias(w,m),this.#t=m),i>0){let p=c.passes[this.#i()+1]?.name;i>1&&c.addPass(this.scene,p),i>2&&c.addPass(this.blur,p),c.addPass(i>1?this.full:this.plain,p)}this.#l=c.version,this.#a=-1,this.report({active:i>0,copy:i>1,blur:i>2,shared:i>1&&m===ie})}}#i(){let e=-1;for(let t of Se)e=Math.max(e,this.g.passIndex(t));return e}#o(){this.#t!==""&&(this.#e>1&&(this.g.removePass(this.full.name),this.g.removePass(this.scene.name),this.g.removePass(this.blur.name),this.#e=0,this.report({active:!1,copy:!1,blur:!1,shared:!1})),this.#r&&this.g.dropTarget(U),this.#r=!1,this.#t="",this.lw=0,this.free())}sizes(){let e=this.g;if(e.scaleEpoch===this.#a)return!1;this.#a=e.scaleEpoch,this.w[0]=e.rectW(w),this.h[0]=e.rectH(w),this.#e>2&&(this.lw=_e(e.width(w)),this.lh=_e(e.height(w)));for(let t=1;t<=G;t++)this.w[t]=this.w[t-1]+1>>1,this.h[t]=this.h[t-1]+1>>1;return this.rect[0]=this.w[0],this.rect[1]=this.h[0],this.rect[2]=.5/Math.max(this.lw,1),this.rect[3]=.5/Math.max(this.lh,1),!0}read(e,t){let a=this.count=Math.min(e[t],W),v=e[t+1],r=this.#e<2;for(let n=0;n<a;n++){let c=t+(le+n*ye>>>2)+16;this.mesh[n]=e[c],this.way[n]=r?0:e[c+1],this.row[n]=n}if(!r||v===0)return;let u=t+(le>>>2)+18,i=ye>>>2;for(let n=0,c=v-1,m=v;n<a;n++)this.row[n]=m>=a||c>=0&&e[u+c*i]>=e[u+m*i]?c--:m++}run(e){let t=this.row[e],a=this.mesh[t],v=this.way[t],r=1;for(;e+r<this.count&&this.row[e+r]===t+r&&this.mesh[t+r]===a&&this.way[t+r]===v;)r++;return r}},Re=[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]},{arrayStride:4,attributes:[{shaderLocation:1,format:"snorm8x4",offset:0}]}];function Ve(e,t,a,v){let r=e.device,u=GPUShaderStage.FRAGMENT,i=GPUShaderStage.VERTEX,n=GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST,c=r.createBuffer({label:"glass",size:10256,usage:n}),m=r.createBuffer({label:"glass-rect",size:16,usage:n}),p=Array.from({length:G},()=>r.createBuffer({label:"glass-last",size:16,usage:n})),k=new Int32Array(4),A=e.main.samples===4,L=(l,s)=>({binding:l,visibility:u,texture:{sampleType:s}}),P=(l,s)=>({binding:l,visibility:s,buffer:{type:"uniform"}}),B=P(0,i|u),ne=[B,P(1,u),L(2,"unfilterable-float")],F=[[B],ne,[...ne,L(3,"float")]].map(l=>r.createBindGroupLayout({label:"glass",entries:l})),ce=r.createBindGroupLayout({label:w,entries:[L(3,"unfilterable-float"),{binding:4,visibility:u,texture:{sampleType:"depth",multisampled:A}}]}),ue=r.createBindGroupLayout({label:"glass-blur",entries:[P(0,u),L(1,"unfilterable-float")]}),Y=l=>l===0?0:j(l)?2:1,de={binding:0,resource:{buffer:c}},q=[r.createBindGroup({layout:F[0],entries:[de]}),null,null],z=[],R=null,Z=null,pe=!0,J=l=>console.error("[weft/render-glass] pipeline",l),K=(l,s,o)=>{let d=l*$+o;if(z[d]!==void 0)return Promise.resolve();z[d]=null;let h=r.createShaderModule({label:"glass",code:t.code+je(o,a)}),g=o===0?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0,y=s.targets(g,a>0&&o>0?1<<a:0),x=a>0?y.slice(0,a+1).map((b,T)=>T===0||T===a?b:null):y.slice(0,1);return r.createRenderPipelineAsync({label:"glass",layout:r.createPipelineLayout({bindGroupLayouts:[t.layout,F[Y(o)]]}),vertex:{module:h,entryPoint:"vs_glass",buffers:Re},fragment:{module:h,entryPoint:"fs_glass",targets:x,constants:{HDR:s.hdr?1:0}},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:s.depthFormat,depthWriteEnabled:o>0,depthCompare:s.depthCompare},multisample:{count:s.samples}}).then(b=>{z[d]=b},J)},Ge=l=>{if(z[e.mode*$+l]===void 0&&K(e.mode,e.main,l),pe&&(pe=!1,e.addVariant(s=>Promise.all([K(e.mode^1,s.main,0),s.main.hdr?K(e.mode^1,s.main,1):void 0]).then(()=>{}))),l>0&&R===null&&!fe){fe=!0;let s=(o,d,h,g,y)=>{let x=r.createShaderModule({label:o,code:d});return r.createRenderPipelineAsync({label:o,layout:r.createPipelineLayout({bindGroupLayouts:y}),vertex:{module:x,entryPoint:h},fragment:{module:x,entryPoint:g,targets:[{format:"rgba16float"}]}})};s(w,t.code+Ae(A),"vs_gscene","fs_gscene",[t.layout,ce]).then(o=>{R=o},J),s("glass-blur",Ne,"vs_gblur","fs_gblur",[ue]).then(o=>{Z=o},J)}return!!z[e.mode*$+l]&&(l===0||R!==null&&Z!==null)},fe=!1,N=null,S=[],Q=[],V=0,X=0,he=()=>{N?.destroy(),N=null,V=0,S=[],Q=[],q[2]=null},ve=-1,me=null,ze=l=>{let s=f.sizes(),o=l.epoch!==ve;if(!s&&!o)return;r.queue.writeBuffer(m,0,f.rect);let d=f.lw>0,h=d&&(f.lw!==V||f.lh!==X);if(h&&(he(),V=f.lw,X=f.lh,N=r.createTexture({label:"glass-levels",size:[V,X],mipLevelCount:G,format:"rgba16float",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),S=Array.from({length:G},(x,b)=>N.createView({baseMipLevel:b,mipLevelCount:1}))),d)for(let x=0;x<G;x++)k[0]=f.w[x]-1,k[1]=f.h[x]-1,r.queue.writeBuffer(p[x],0,k);if(!o&&!h)return;ve=l.epoch;let g={binding:2,resource:l.view(w)},y=[de,{binding:1,resource:{buffer:m}},g];me=r.createBindGroup({layout:ce,entries:[{binding:3,resource:l.view("main-out")},{binding:4,resource:l.view("depth")}]}),q[1]=r.createBindGroup({layout:F[1],entries:y}),d&&(q[2]=r.createBindGroup({layout:F[2],entries:[...y,{binding:3,resource:N.createView()}]}),Q=S.map((x,b)=>r.createBindGroup({layout:ue,entries:[{binding:0,resource:{buffer:p[b]}},{binding:1,resource:b===0?l.view(w):S[b-1]}]})))},I={view:void 0,loadOp:"clear",storeOp:"store"},Pe={label:w,colorAttachments:[I]},ge={name:w,reads:["main-out","depth"],writes:[w],encode(l,s){ze(s),I.view=s.view(w);let o=l.beginRenderPass(Pe);s.viewport(o,ge.index),o.setPipeline(R),o.setBindGroup(0,t.group()),o.setBindGroup(1,me),o.draw(3),o.end()}},Be={label:"glass-blur",colorAttachments:[I]},Te={name:"glass-blur",reads:[w],writes:[],encode(l){for(let s=0;s<G;s++){I.view=S[s];let o=l.beginRenderPass(Be);o.setViewport(0,0,f.w[s+1],f.h[s+1],0,1),o.setPipeline(Z),o.setBindGroup(0,Q[s]),o.draw(3),o.end()}}},E={view:void 0,loadOp:"load",storeOp:"store"},M={view:void 0,loadOp:"load",storeOp:"store"},ee={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},C=[E];if(a>0){for(;C.length<a;)C.push(null);C.push(M)}let Le={label:"glass",colorAttachments:C,depthStencilAttachment:ee},te=a>0?["main-color","depth","out:velocity"]:["main-color","depth"],xe=l=>{let s={name:"glass",reads:l?[...te,w]:te,writes:te,encode(o,d){let h=s.index;E.view=d.view("main-color"),E.storeOp=d.storeOp(h,0),E.resolveTarget=d.resolveTarget(h,0),ee.view=d.view("depth"),ee.depthStoreOp=d.storeOp(h,1),a>0&&(M.view=d.view("out:velocity"),M.storeOp=d.storeOp(h,2),M.resolveTarget=d.resolveTarget(h,2));let g=o.beginRenderPass(Le);d.viewport(g,h),g.setBindGroup(0,t.group());let y=-1,x=-1,b=-1;for(let T=0,re=1;T<f.count;T+=re){re=f.run(T);let se=f.row[T],ae=f.mesh[se],O=e.meshes[ae],_=f.way[se];_>0&&(!z[e.mode*$+_]||!q[Y(_)])&&(_=1),(!l||!z[e.mode*$+_])&&(_=0);let we=z[e.mode*$+_],D=Y(_);!O||!we||!q[D]||(_!==y&&(g.setPipeline(we),y=_),D!==x&&(g.setBindGroup(1,q[D]),x=D),ae!==b&&(g.setVertexBuffer(0,O.vb[0]),g.setVertexBuffer(1,O.vb[1]),g.setIndexBuffer(O.ib,O.format),b=ae),g.drawIndexed(O.count,re,0,0,se))}g.end()}};return s},f=new Fe(e.graph,ge,Te,xe(!0),xe(!1),Ge,he,v);return{frame:(l,s)=>f.frame(l,s),upload(l,s,o,d,h){r.queue.writeBuffer(c,s,h.u8,o,d),f.read(h.f32,o>>>2)}}}function De(e){let t=e.render.seam,a=e.render.ext;if(!t||!a||a.targets?.[oe])return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let v=i=>e.report?.("render-glass",i),r=null,u=a.water;a.water={lit(i){u?.lit(i);let n=a.taa?.velocity??0;r=t.kind==="webgpu"?Ve(t,i,n,v):null(t,i,n,v)},frame(i,n){u?.frame(i,n),r?.frame(i,n||!t.main.hdr)}},a.post??={want(){},flags(){a.water.frame(t.frame,!0)}},(a.targets??=[])[oe]={cap:10256,unit:16,dstUnit:16,block:1,upload:(i,n,c,m,p)=>r?.upload(i,n,c,m,p)},v({active:!1,copy:!1,blur:!1,shared:!1})}export{De as installWorker};
