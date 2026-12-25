var re=1024;var de=48,ce=256,ye=1<<20,ue=(e,t)=>e+t>>>2,_e=re*32,qe=re*4,ze=ce*de,j="-60000.0",C=e=>e?"vec3<f32>":"vec3",E=e=>e?"vec2<f32>":"vec2",ae=e=>{let t=e?"let":"vec4",r=e?"let":"float";return`${t} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${t} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${r} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${r} be = r2.w - al * r3.w;`},Y=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,ne=Number(j),pe=`${Y}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${j}, li.v.x - w, on > 0.5));
}
`,ke=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${j});
}`,ie=`@vertex
fn vs_tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
`,ve=e=>`
@group(1) @binding(0) var li_color: texture_2d<f32>;
@group(1) @binding(1) var li_depth: texture_depth_${e?"multisampled_":""}2d;
${ie}@fragment
fn fs_scene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy) * 2;
  let e = vec2<i32>(textureDimensions(li_color)) - 1;
  let c = textureLoad(li_color, min(p, e), 0).rgb + textureLoad(li_color, min(p + vec2(1, 0), e), 0).rgb
    + textureLoad(li_color, min(p + vec2(0, 1), e), 0).rgb + textureLoad(li_color, min(p + 1, e), 0).rgb;
  let vp = frame.view_proj;
  ${ae(!0)}
  return vec4(c * 0.25, min(be / max(textureLoad(li_depth, min(p, e), 0) - al, 1e-9), 65000.0));
}
`,fe=e=>{let t=e?"let":"float",r=e?"var":"float",a=e?"vec2<i32>":"ivec2",s=e?"let":"vec4",o=e?"let":"ivec2",c=e?"li.v":"u_li";return`
  ${o} p = ${a}(${e?"at.xy":"gl_FragCoord.xy"});
  ${o} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${s} c = T(p);
  ${t} gap = clamp(${c}.y / max(${c}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${r} za = c.a;
  ${r} kc = 1.0;
  ${r} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${t} s = ${e?"f32":"float"}(j);
    ${o} o = ${a}(${E(e)}(1.0 - ${c}.w, ${c}.w) * floor(s * gap + 0.5));
    ${t} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${s} a = T(clamp(p + o, ${a}(0), e));
    ${s} b = T(clamp(p - o, ${a}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${t} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${c}.z);
    za += (max(a.a, c.a - ${c}.z) + max(b.a, c.a - ${c}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${j}, c.a - 1.0)));`},$e=()=>`${Y}@group(0) @binding(0) var<uniform> li: LiquidU;
@group(0) @binding(1) var li_tex: texture_2d<f32>;
fn T(p: vec2<i32>) -> vec4<f32> { return textureLoad(li_tex, p, 0); }
${ie}@fragment
fn fs_blur(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {${fe(!0)}
}
`,me=e=>{let t=e?"let":"vec3";return`${t} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${t} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${t} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},he="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",ge=(e,t)=>{let r=e?"let":"float",a=e?"var":"float",s=e?"let":"vec2",o=e?"let":"vec3",c=e?"let":"vec4",n=e?"vec2<i32>":"ivec2",v=e?"let":"ivec2",y=e?"li.v":"u_li",$=e?"li.rect.xy":"u_rect",k=(g,b)=>e?`textureLoad(${g==="li"?"li_tex":g}, ${b}, 0)`:`texelFetch(t_${g}, ${b}, 0)`,f=(g,b,V)=>`
  ${s} f = q - 0.5;
  ${s} c = floor(f);
  ${s} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${a} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${s} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${c} s = ${k(g,`${n}(clamp(c + o, ${E(e)}(0.0), ${$} - 1.0))`)};
    ${s} g = mix(1.0 - t, t, o);
    ${r} g1 = g.x * g.y * ${b};${V}
    sum += s * g1;
    k += g1;
  }`,_=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${f("li",`step(${j}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${c} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${y}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${f("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${r} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${r} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,L=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],m=e?"i.ray":"v_ray",F=e?"i.pos.xy":"gl_FragCoord.xy",G=e?"&":"",P=`
  ${s} q = ${F} * 0.5;
  ${o} rdx = ${e?"dpdx":"dFdx"}(${m}) * 4.0;
  ${o} rdy = ${e?"dpdy":"dFdy"}(${m}) * 4.0;
  ${a} cover = 0.0;
  ${c} m = li_read(q, ${G}cover);
  ${r} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${o} o0 = ${m} * w0;
${L.map(([g,b])=>`  ${a} k${g} = 0.0;
  ${o} o${g} = (${m} ${b.includes("-")?"-":"+"} ${b.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${b}), ${G}k${g}).w;`).join(`
`)}
  ${o} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${o} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${o} V = -normalize(o0);
  ${o} n0 = cross(dx, dy);
  ${o} n1 = n0 / max(length(n0), 1e-12);
  ${o} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${o} world = frame.camera_pos.xyz + o0;
  ${r} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${r} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${r} d0 = max(${k("li_scene",`${n}(q)`)}.a - w0, 0.0);
  ${o} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${s} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${c} seen = li_under(clamp(q + off * ${$} * vec2(0.5, ${e?"-0.5":"0.5"}), ${E(e)}(0.5), ${$} - 0.5), w0);
  ${o} past = exp(-m.rgb) * (1.0 - F);
  ${o} lit = pbr_light(world, N, N, V, ${C(e)}(0.0), ${C(e)}(0.02), 0.08, 1.0, ${C(e)}(0.0));
  ${o} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${ae(e)}`;return e?`${_}struct LiFrag { @location(0) c: vec4<f32>,${t>0?` @location(${t}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${P}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${t>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${_}void main() {${P}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${t>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},be=e=>`
${Y}@group(1) @binding(0) var<uniform> li: LiquidU;
@group(1) @binding(1) var li_tex: texture_2d<f32>;
@group(1) @binding(2) var li_scene: texture_2d<f32>;
struct LiOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex
fn vs_liquid(@builtin(vertex_index) vi: u32) -> LiOut {
  let q = vec2(f32(vi & 1u), f32(vi >> 1u)) * 4.0 - 1.0;
  let vp = frame.view_proj;
  ${me(!0)}
  return LiOut(vec4(q, 0.0, 1.0), ${he});
}
${ge(!0,e)}`,w="liquid-scene",x="liquid-a",T="liquid-b",D={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},xe=class{constructor(e,t,r,a){this.g=e,this.nodes=t,this.ready=r,this.report=a}#e=[];#t=[];u=new Float32Array(8);targets=[[w,D],[x,D],[T,D]];#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}foam(e,t,r){this.nodes.splice(-1,0,e),this.targets.push([t,r])}simulate(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].simulate(e)}draw(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].draw(e)}frame(e,t){let r=this.#e,a=e.u32,s=0,o=1/0,c=0;for(let f=0;f<r.length;f++){let _=r[f],L=_.scan();this.#t[f]=L,L!==0&&(s+=L,o=Math.min(o,_.near),c=Math.max(c,_.smooth))}(this.#r===null||this.#r.buffer!==a.buffer)&&(this.#r=new Float32Array(a.buffer));let n=this.#r,v=e.base+a[ue(e.desc,80)]+0>>>2,y=s>0&&(t||n[v+3]===0&&n[v+7]===0&&n[v+11]===0),$=s>0&&!y&&this.ready();if($!==this.#a&&this.#l($),($!==this.#a||y!==this.#i)&&(this.#i=y,this.report($,y)),!$)return;let k=Math.sqrt(n[v+1]*n[v+1]+n[v+5]*n[v+5]+n[v+9]*n[v+9]);for(let f=0;f<r.length;f++)r[f].near=o;this.u[0]=o,this.u[1]=c*k,this.u[2]=c}round(e,t){this.u[1]=e<2?t:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(x),e[5]=this.g.rectH(x),e[1]=e[1]*e[5]*.5/6}#l(e){let t=this.g;if(this.#a=e,this.report(e,!1),!e){for(let s of this.nodes)t.removePass(s.name);for(let[s]of this.targets)t.dropTarget(s);return}for(let[s,o]of this.targets)t.declareTarget(s,o);let r=-1;for(let s of["main","decals-end","ssao-apply","ssr-apply","water"])r=Math.max(r,t.passIndex(s));let a=t.passes[r+1]?.name;for(let s of this.nodes)t.addPass(s,a)}};function we(e,t,r){let a=e.device,s=GPUShaderStage.FRAGMENT,o=e.main.samples===4,c=i=>({binding:i,visibility:s,texture:{sampleType:"unfilterable-float"}}),n={binding:0,visibility:s|GPUShaderStage.VERTEX,buffer:{type:"uniform"}},v=a.createBindGroupLayout({label:"liquid",entries:[n,c(1)]}),y=a.createBindGroupLayout({label:w,entries:[c(0),{binding:1,visibility:s,texture:{sampleType:"depth",multisampled:o}}]}),$="",k=i=>i,f,_=[0,1,2,3].map(i=>a.createBuffer({label:`liquid-${i}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),L={format:"rgba16float",blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"max"}}},m=null,F=[],G=null,P=null,g=!0,b=i=>console.error("[weft/render-liquid] pipeline",i),V=(i,l)=>{F[i]=null,f??=a.createBindGroupLayout({label:"liquid-over",entries:[n,c(1),c(2),...$?[c(3)]:[]]});let u=a.createShaderModule({label:"liquid",code:m.code+k(be(t))}),d={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}},p=l.targets(d,t>0?1<<t:0).slice(0,t+1).map((h,z)=>z===0||z===t?h:null);return a.createRenderPipelineAsync({label:"liquid",layout:a.createPipelineLayout({bindGroupLayouts:[m.layout,f]}),vertex:{module:u,entryPoint:"vs_liquid"},fragment:{module:u,entryPoint:"fs_liquid",targets:p,constants:{HDR:l.hdr?1:0}},depthStencil:{format:l.depthFormat,depthWriteEnabled:!0,depthCompare:l.depthCompare},multisample:{count:l.samples}}).then(h=>{F[i]=h},b)},le=()=>{if(m===null)return!1;if(F[e.mode]===void 0&&V(e.mode,e.main),g){g=!1;let i=a.createShaderModule({label:w,code:m.code+ve(o)}),l=a.createShaderModule({label:"liquid-blur",code:$e()}),u=(d,p,h)=>a.createRenderPipelineAsync({label:p,layout:a.createPipelineLayout({bindGroupLayouts:h}),vertex:{module:d,entryPoint:"vs_tri"},fragment:{module:d,entryPoint:p,targets:[{format:"rgba16float"}]}});u(i,"fs_scene",[m.layout,y]).then(d=>{G=d},b),u(l,"fs_blur",[v]).then(d=>{P=d},b)}return!!F[e.mode]&&G!==null&&P!==null},I=-1,Q,W,H,N=[],X={view:void 0,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,ne]},oe={label:"liquid-half",colorAttachments:[X]},A=(i,l,u,d)=>{X.view=l.view(d);let p=i.beginRenderPass(oe);return l.viewport(p,u.index),p},J={name:w,reads:["main-out","depth"],writes:[w],encode(i,l){if(l.epoch!==I){I=l.epoch;let p=z=>({binding:0,resource:{buffer:_[z]}}),h=(z,R)=>({binding:z,resource:l.view(R)});Q=a.createBindGroup({layout:y,entries:[h(0,"main-out"),h(1,"depth")]}),W=a.createBindGroup({layout:v,entries:[p(0),h(1,w)]}),N=[x,T,x,T].map((z,R)=>a.createBindGroup({layout:v,entries:[p(R),h(1,z)]})),H=a.createBindGroup({layout:f,entries:[p(0),h(1,x),h(2,w),...$?[h(3,$)]:[]]})}q.sizes();let u=q.u[1];for(let p=0;p<4;p++)q.round(p,u),a.queue.writeBuffer(_[p],0,q.u);let d=A(i,l,J,w);d.setPipeline(G),d.setBindGroup(0,m.group()),d.setBindGroup(1,Q),d.draw(3),d.end()}},K={name:"liquid-splat",reads:[w,"depth"],writes:[x],encode(i,l){q.simulate(i);let u=A(i,l,K,x);u.setBindGroup(2,W),q.draw(u),u.end()}},O=i=>{let l={name:`liquid-blur-${i}`,reads:[(i&1)===0?x:T],writes:[(i&1)===0?T:x],encode(u,d){let p=A(u,d,l,(i&1)===0?T:x);p.setPipeline(P),p.setBindGroup(0,N[i]),p.draw(3),p.end()}};return l},B={view:void 0,loadOp:"load",storeOp:"store"},U={view:void 0,loadOp:"load",storeOp:"store"},M={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},S=[B];if(t>0){for(;S.length<t;)S.push(null);S.push(U)}let se={label:"liquid",colorAttachments:S,depthStencilAttachment:M},Z=t>0?["main-color","depth","out:velocity"]:["main-color","depth"],ee=[...Z,x,w],te={name:"liquid",reads:ee,writes:Z,encode(i,l){let u=te.index;B.view=l.view("main-color"),B.storeOp=l.storeOp(u,0),B.resolveTarget=l.resolveTarget(u,0),M.view=l.view("depth"),M.depthStoreOp=l.storeOp(u,1),t>0&&(U.view=l.view("out:velocity"),U.storeOp=l.storeOp(u,2),U.resolveTarget=l.resolveTarget(u,2));let d=i.beginRenderPass(se);l.viewport(d,u),d.setPipeline(F[e.mode]),d.setBindGroup(0,m.group()),d.setBindGroup(1,H),d.draw(3),d.end()}},q=new xe(e.graph,[J,K,O(0),O(1),O(2),O(3),te],le,r);return{ext:{splat:pe,layout:v,target:L,attach(i){q.attach(i)},foam(i,l,u,d){q.foam(i,l,u),ee.push($=l),k=d},surface(i){i.setBindGroup(2,N[0])}},frame:(i,l)=>q.frame(i,l),lit(i){m=i}}}function Le(e){let t=e.render.seam,r=e.render.ext;if(!t||!r||r.liquid)return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let a=(n,v)=>e.report?.("render-liquid",{active:n,off:v}),s=r.taa?.velocity??0,o=t.kind==="webgpu"?we(t,s,a):null(t,s,a);r.liquid=o.ext;let c=r.water;r.water={lit(n){c?.lit(n),o.lit(n)},frame(n,v){c?.frame(n,v),o.frame(n,v||!t.main.hdr)}},r.post??={want(){},flags(){r.water.frame(t.frame,!0)}},a(!1,!1)}export{Le as installWorker};
