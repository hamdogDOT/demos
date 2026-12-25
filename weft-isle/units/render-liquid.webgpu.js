var ee=1024;var le=48,oe=256,xe=1<<20,se=(e,t)=>e+t>>>2,we=ee*32,ye=ee*4,_e=oe*le,G="-60000.0",U=e=>e?"vec3<f32>":"vec3",C=e=>e?"vec2<f32>":"vec2",te=e=>{let t=e?"let":"vec4",r=e?"let":"float";return`${t} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${t} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${r} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${r} be = r2.w - al * r3.w;`},D=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,de=Number(G),ce=`${D}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${G}, li.v.x - w, on > 0.5));
}
`,qe=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${G});
}`,re=`@vertex
fn vs_tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
`,ue=e=>`
@group(1) @binding(0) var li_color: texture_2d<f32>;
@group(1) @binding(1) var li_depth: texture_depth_${e?"multisampled_":""}2d;
${re}@fragment
fn fs_scene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy) * 2;
  let e = vec2<i32>(textureDimensions(li_color)) - 1;
  let c = textureLoad(li_color, min(p, e), 0).rgb + textureLoad(li_color, min(p + vec2(1, 0), e), 0).rgb
    + textureLoad(li_color, min(p + vec2(0, 1), e), 0).rgb + textureLoad(li_color, min(p + 1, e), 0).rgb;
  let vp = frame.view_proj;
  ${te(!0)}
  return vec4(c * 0.25, min(be / max(textureLoad(li_depth, min(p, e), 0) - al, 1e-9), 65000.0));
}
`,ne=e=>{let t=e?"let":"float",r=e?"var":"float",a=e?"vec2<i32>":"ivec2",l=e?"let":"vec4",i=e?"let":"ivec2",d=e?"li.v":"u_li";return`
  ${i} p = ${a}(${e?"at.xy":"gl_FragCoord.xy"});
  ${i} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${l} c = T(p);
  ${t} gap = clamp(${d}.y / max(${d}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${r} za = c.a;
  ${r} kc = 1.0;
  ${r} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${t} s = ${e?"f32":"float"}(j);
    ${i} o = ${a}(${C(e)}(1.0 - ${d}.w, ${d}.w) * floor(s * gap + 0.5));
    ${t} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${l} a = T(clamp(p + o, ${a}(0), e));
    ${l} b = T(clamp(p - o, ${a}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${t} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${d}.z);
    za += (max(a.a, c.a - ${d}.z) + max(b.a, c.a - ${d}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${G}, c.a - 1.0)));`},pe=()=>`${D}@group(0) @binding(0) var<uniform> li: LiquidU;
@group(0) @binding(1) var li_tex: texture_2d<f32>;
fn T(p: vec2<i32>) -> vec4<f32> { return textureLoad(li_tex, p, 0); }
${re}@fragment
fn fs_blur(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {${ne(!0)}
}
`,ve=e=>{let t=e?"let":"vec3";return`${t} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${t} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${t} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},fe="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",$e=(e,t)=>{let r=e?"let":"float",a=e?"var":"float",l=e?"let":"vec2",i=e?"let":"vec3",d=e?"let":"vec4",p=e?"vec2<i32>":"ivec2",v=e?"let":"ivec2",_=e?"li.v":"u_li",q=e?"li.rect.xy":"u_rect",L=(f,x)=>e?`textureLoad(${f==="li"?"li_tex":f}, ${x}, 0)`:`texelFetch(t_${f}, ${x}, 0)`,T=(f,x,V)=>`
  ${l} f = q - 0.5;
  ${l} c = floor(f);
  ${l} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${a} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${l} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${d} s = ${L(f,`${p}(clamp(c + o, ${C(e)}(0.0), ${q} - 1.0))`)};
    ${l} g = mix(1.0 - t, t, o);
    ${r} g1 = g.x * g.y * ${x};${V}
    sum += s * g1;
    k += g1;
  }`,g=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${T("li",`step(${G}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${d} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${_}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${T("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${r} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${r} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,F=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],h=e?"i.ray":"v_ray",O=e?"i.pos.xy":"gl_FragCoord.xy",z=e?"&":"",P=`
  ${l} q = ${O} * 0.5;
  ${i} rdx = ${e?"dpdx":"dFdx"}(${h}) * 4.0;
  ${i} rdy = ${e?"dpdy":"dFdy"}(${h}) * 4.0;
  ${a} cover = 0.0;
  ${d} m = li_read(q, ${z}cover);
  ${r} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${i} o0 = ${h} * w0;
${F.map(([f,x])=>`  ${a} k${f} = 0.0;
  ${i} o${f} = (${h} ${x.includes("-")?"-":"+"} ${x.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${x}), ${z}k${f}).w;`).join(`
`)}
  ${i} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${i} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${i} V = -normalize(o0);
  ${i} n0 = cross(dx, dy);
  ${i} n1 = n0 / max(length(n0), 1e-12);
  ${i} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${i} world = frame.camera_pos.xyz + o0;
  ${r} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${r} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${r} d0 = max(${L("li_scene",`${p}(q)`)}.a - w0, 0.0);
  ${i} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${l} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${d} seen = li_under(clamp(q + off * ${q} * vec2(0.5, ${e?"-0.5":"0.5"}), ${C(e)}(0.5), ${q} - 0.5), w0);
  ${i} past = exp(-m.rgb) * (1.0 - F);
  ${i} lit = pbr_light(world, N, N, V, ${U(e)}(0.0), ${U(e)}(0.02), 0.08, 1.0, ${U(e)}(0.0));
  ${i} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${te(e)}`;return e?`${g}struct LiFrag { @location(0) c: vec4<f32>,${t>0?` @location(${t}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${P}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${t>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${g}void main() {${P}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${t>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},me=e=>`
${D}@group(1) @binding(0) var<uniform> li: LiquidU;
@group(1) @binding(1) var li_tex: texture_2d<f32>;
@group(1) @binding(2) var li_scene: texture_2d<f32>;
struct LiOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex
fn vs_liquid(@builtin(vertex_index) vi: u32) -> LiOut {
  let q = vec2(f32(vi & 1u), f32(vi >> 1u)) * 4.0 - 1.0;
  let vp = frame.view_proj;
  ${ve(!0)}
  return LiOut(vec4(q, 0.0, 1.0), ${fe});
}
${$e(!0,e)}`,b="liquid-scene",$="liquid-a",y="liquid-b",ge={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},be=class{constructor(e,t,r,a){this.g=e,this.nodes=t,this.ready=r,this.report=a}vfx=null;u=new Float32Array(8);#t=!1;#r=!1;#e=null;frame(e,t){let r=this.vfx,a=r===null?0:r.scan(),l=e.u32;(this.#e===null||this.#e.buffer!==l.buffer)&&(this.#e=new Float32Array(l.buffer));let i=this.#e,d=e.base+l[se(e.desc,80)]+0>>>2,p=a>0&&(t||i[d+3]===0&&i[d+7]===0&&i[d+11]===0),v=a>0&&!p&&this.ready();if(v!==this.#t&&this.#a(v),(v!==this.#t||p!==this.#r)&&(this.#r=p,this.report(v,p)),!v)return;let _=Math.sqrt(i[d+1]*i[d+1]+i[d+5]*i[d+5]+i[d+9]*i[d+9]);this.u[0]=r.near,this.u[1]=r.smooth*_,this.u[2]=r.smooth}round(e,t){this.u[1]=e<2?t:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW($),e[5]=this.g.rectH($),e[1]=e[1]*e[5]*.5/6}#a(e){let t=this.g;if(this.#t=e,this.report(e,!1),!e){for(let l of this.nodes)t.removePass(l.name);for(let l of[b,$,y])t.dropTarget(l);return}for(let l of[b,$,y])t.declareTarget(l,ge);let r=-1;for(let l of["main","decals-end","ssao-apply","ssr-apply","water"])r=Math.max(r,t.passIndex(l));let a=t.passes[r+1]?.name;for(let l of this.nodes)t.addPass(l,a)}};function he(e,t,r){let a=e.device,l=GPUShaderStage.FRAGMENT,i=e.main.samples===4,d=o=>({binding:o,visibility:l,texture:{sampleType:"unfilterable-float"}}),p={binding:0,visibility:l,buffer:{type:"uniform"}},v=a.createBindGroupLayout({label:"liquid",entries:[p,d(1)]}),_=a.createBindGroupLayout({label:b,entries:[d(0),{binding:1,visibility:l,texture:{sampleType:"depth",multisampled:i}}]}),q=a.createBindGroupLayout({label:"liquid-over",entries:[p,d(1),d(2)]}),L=[0,1,2,3].map(o=>a.createBuffer({label:`liquid-${o}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),T={format:"rgba16float",blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"max"}}},g=null,F=null,h=[],O=null,z=null,P=!0,f=o=>console.error("[weft/render-liquid] pipeline",o),x=(o,s)=>{h[o]=null;let u=a.createShaderModule({label:"liquid",code:g.code+me(t)}),c={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}},n=s.targets(c,t>0?1<<t:0).slice(0,t+1).map((m,w)=>w===0||w===t?m:null);return a.createRenderPipelineAsync({label:"liquid",layout:a.createPipelineLayout({bindGroupLayouts:[g.layout,q]}),vertex:{module:u,entryPoint:"vs_liquid"},fragment:{module:u,entryPoint:"fs_liquid",targets:n,constants:{HDR:s.hdr?1:0}},depthStencil:{format:s.depthFormat,depthWriteEnabled:!0,depthCompare:s.depthCompare},multisample:{count:s.samples}}).then(m=>{h[o]=m},f)},V=()=>{if(g===null)return!1;if(h[e.mode]===void 0&&x(e.mode,e.main),P){P=!1;let o=a.createShaderModule({label:b,code:g.code+ue(i)}),s=a.createShaderModule({label:"liquid-blur",code:pe()}),u=(c,n,m)=>a.createRenderPipelineAsync({label:n,layout:a.createPipelineLayout({bindGroupLayouts:m}),vertex:{module:c,entryPoint:"vs_tri"},fragment:{module:c,entryPoint:n,targets:[{format:"rgba16float"}]}});u(o,"fs_scene",[g.layout,_]).then(c=>{O=c},f),u(s,"fs_blur",[v]).then(c=>{z=c},f)}return!!h[e.mode]&&O!==null&&z!==null},E=-1,H,I,W,Q=[],X={view:void 0,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,de]},ae={label:"liquid-half",colorAttachments:[X]},A=(o,s,u,c)=>{X.view=s.view(c);let n=o.beginRenderPass(ae);return s.viewport(n,u.index),n},Y={name:b,reads:["main-out","depth"],writes:[b],encode(o,s){if(s.epoch!==E){E=s.epoch;let n=w=>({binding:0,resource:{buffer:L[w]}}),m=(w,R)=>({binding:w,resource:s.view(R)});H=a.createBindGroup({layout:_,entries:[m(0,"main-out"),m(1,"depth")]}),I=a.createBindGroup({layout:v,entries:[n(0),m(1,b)]}),Q=[$,y,$,y].map((w,R)=>a.createBindGroup({layout:v,entries:[n(R),m(1,w)]})),W=a.createBindGroup({layout:q,entries:[n(0),m(1,$),m(2,b)]})}k.sizes();let u=k.u[1];for(let n=0;n<4;n++)k.round(n,u),a.queue.writeBuffer(L[n],0,k.u);let c=A(o,s,Y,b);c.setPipeline(O),c.setBindGroup(0,g.group()),c.setBindGroup(1,H),c.draw(3),c.end()}},K={name:"liquid-splat",reads:[b,"depth"],writes:[$],encode(o,s){F.simulate(o);let u=A(o,s,K,$);u.setBindGroup(2,I),F.draw(u),u.end()}},j=o=>{let s={name:`liquid-blur-${o}`,reads:[(o&1)===0?$:y],writes:[(o&1)===0?y:$],encode(u,c){let n=A(u,c,s,(o&1)===0?y:$);n.setPipeline(z),n.setBindGroup(0,Q[o]),n.draw(3),n.end()}};return s},B={view:void 0,loadOp:"load",storeOp:"store"},N={view:void 0,loadOp:"load",storeOp:"store"},M={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},S=[B];if(t>0){for(;S.length<t;)S.push(null);S.push(N)}let ie={label:"liquid",colorAttachments:S,depthStencilAttachment:M},Z=t>0?["main-color","depth","out:velocity"]:["main-color","depth"],J={name:"liquid",reads:[...Z,$,b],writes:Z,encode(o,s){let u=J.index;B.view=s.view("main-color"),B.storeOp=s.storeOp(u,0),B.resolveTarget=s.resolveTarget(u,0),M.view=s.view("depth"),M.depthStoreOp=s.storeOp(u,1),t>0&&(N.view=s.view("out:velocity"),N.storeOp=s.storeOp(u,2),N.resolveTarget=s.resolveTarget(u,2));let c=o.beginRenderPass(ie);s.viewport(c,u),c.setPipeline(h[e.mode]),c.setBindGroup(0,g.group()),c.setBindGroup(1,W),c.draw(3),c.end()}},k=new be(e.graph,[Y,K,j(0),j(1),j(2),j(3),J],V,r);return{ext:{splat:ce,layout:v,target:T,attach(o){F=o,k.vfx=o}},frame:(o,s)=>k.frame(o,s),lit(o){g=o}}}function ze(e){let t=e.render.seam,r=e.render.ext;if(!t||!r||r.liquid)return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let a=(p,v)=>e.report?.("render-liquid",{active:p,off:v}),l=r.taa?.velocity??0,i=t.kind==="webgpu"?he(t,l,a):null(t,l,a);r.liquid=i.ext;let d=r.water;r.water={lit(p){d?.lit(p),i.lit(p)},frame(p,v){d?.frame(p,v),i.frame(p,v||!t.main.hdr)}},r.post??={want(){},flags(){r.water.frame(t.frame,!0)}},a(!1,!1)}export{ze as installWorker};
