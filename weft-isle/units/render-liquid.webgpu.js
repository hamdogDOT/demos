var se=(e,t)=>e+t>>>2,T="-60000.0",D=e=>e?"vec3<f32>":"vec3",E=e=>e?"vec2<f32>":"vec2",re=e=>{let t=e?"let":"vec4",r=e?"let":"float";return`${t} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${t} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${r} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${r} be = r2.w - al * r3.w;`},Y=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,de=Number(T),ce=`${Y}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${T}, li.v.x - w, on > 0.5));
}
`,be=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${T});
}`,ae=`@vertex
fn vs_tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
`,ue=e=>`
@group(1) @binding(0) var li_color: texture_2d<f32>;
@group(1) @binding(1) var li_depth: texture_depth_${e?"multisampled_":""}2d;
${ae}@fragment
fn fs_scene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy) * 2;
  let e = vec2<i32>(textureDimensions(li_color)) - 1;
  let c = textureLoad(li_color, min(p, e), 0).rgb + textureLoad(li_color, min(p + vec2(1, 0), e), 0).rgb
    + textureLoad(li_color, min(p + vec2(0, 1), e), 0).rgb + textureLoad(li_color, min(p + 1, e), 0).rgb;
  let vp = frame.view_proj;
  ${re(!0)}
  return vec4(c * 0.25, min(be / max(textureLoad(li_depth, min(p, e), 0) - al, 1e-9), 65000.0));
}
`,ne=e=>{let t=e?"let":"float",r=e?"var":"float",a=e?"vec2<i32>":"ivec2",s=e?"let":"vec4",o=e?"let":"ivec2",c=e?"li.v":"u_li";return`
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
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${T}, c.a - 1.0)));`},ve=()=>`${Y}@group(0) @binding(0) var<uniform> li: LiquidU;
@group(0) @binding(1) var li_tex: texture_2d<f32>;
fn T(p: vec2<i32>) -> vec4<f32> { return textureLoad(li_tex, p, 0); }
${ae}@fragment
fn fs_blur(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {${ne(!0)}
}
`,pe=e=>{let t=e?"let":"vec3";return`${t} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${t} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${t} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},fe="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",me=(e,t)=>{let r=e?"let":"float",a=e?"var":"float",s=e?"let":"vec2",o=e?"let":"vec3",c=e?"let":"vec4",n=e?"vec2<i32>":"ivec2",p=e?"let":"ivec2",w=e?"li.v":"u_li",m=e?"li.rect.xy":"u_rect",k=(g,b)=>e?`textureLoad(${g==="li"?"li_tex":g}, ${b}, 0)`:`texelFetch(t_${g}, ${b}, 0)`,f=(g,b,U)=>`
  ${s} f = q - 0.5;
  ${s} c = floor(f);
  ${s} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${a} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${s} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${c} s = ${k(g,`${n}(clamp(c + o, ${E(e)}(0.0), ${m} - 1.0))`)};
    ${s} g = mix(1.0 - t, t, o);
    ${r} g1 = g.x * g.y * ${b};${U}
    sum += s * g1;
    k += g1;
  }`,y=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${f("li",`step(${T}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${c} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${w}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${f("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${r} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${r} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,L=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],$=e?"i.ray":"v_ray",F=e?"i.pos.xy":"gl_FragCoord.xy",G=e?"&":"",P=`
  ${s} q = ${F} * 0.5;
  ${o} rdx = ${e?"dpdx":"dFdx"}(${$}) * 4.0;
  ${o} rdy = ${e?"dpdy":"dFdy"}(${$}) * 4.0;
  ${a} cover = 0.0;
  ${c} m = li_read(q, ${G}cover);
  ${r} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${o} o0 = ${$} * w0;
${L.map(([g,b])=>`  ${a} k${g} = 0.0;
  ${o} o${g} = (${$} ${b.includes("-")?"-":"+"} ${b.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${b}), ${G}k${g}).w;`).join(`
`)}
  ${o} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${o} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${o} V = -normalize(o0);
  ${o} n0 = cross(dx, dy);
  ${o} n1 = n0 / max(length(n0), 1e-12);
  ${o} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${o} world = frame.camera_time.xyz + o0;
  ${r} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${r} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${r} d0 = max(${k("li_scene",`${n}(q)`)}.a - w0, 0.0);
  ${o} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${s} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${c} seen = li_under(clamp(q + off * ${m} * vec2(0.5, ${e?"-0.5":"0.5"}), ${E(e)}(0.5), ${m} - 0.5), w0);
  ${o} past = exp(-m.rgb) * (1.0 - F);
  ${o} lit = pbr_light(world, N, N, V, ${D(e)}(0.0), ${D(e)}(0.02), 0.08, 1.0, ${D(e)}(0.0));
  ${o} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${re(e)}`;return e?`${y}struct LiFrag { @location(0) c: vec4<f32>,${t>0?` @location(${t}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${P}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${t>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${y}void main() {${P}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${t>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},$e=e=>`
${Y}@group(1) @binding(0) var<uniform> li: LiquidU;
@group(1) @binding(1) var li_tex: texture_2d<f32>;
@group(1) @binding(2) var li_scene: texture_2d<f32>;
struct LiOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex
fn vs_liquid(@builtin(vertex_index) vi: u32) -> LiOut {
  let q = vec2(f32(vi & 1u), f32(vi >> 1u)) * 4.0 - 1.0;
  let vp = frame.view_proj;
  ${pe(!0)}
  return LiOut(vec4(q, 0.0, 1.0), ${fe});
}
${me(!0,e)}`,_="liquid-scene",x="liquid-a",O="liquid-b",C={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},he=class{constructor(e,t,r,a){this.g=e,this.nodes=t,this.ready=r,this.report=a}#e=[];#t=[];u=new Float32Array(8);targets=[[_,C],[x,C],[O,C]];#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}foam(e,t,r){this.nodes.splice(-1,0,e),this.targets.push([t,r])}simulate(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].simulate(e)}draw(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].draw(e)}frame(e,t){let r=this.#e,a=e.u32,s=0,o=1/0,c=0;for(let f=0;f<r.length;f++){let y=r[f],L=y.scan();this.#t[f]=L,L!==0&&(s+=L,o=Math.min(o,y.near),c=Math.max(c,y.smooth))}(this.#r===null||this.#r.buffer!==a.buffer)&&(this.#r=new Float32Array(a.buffer));let n=this.#r,p=e.base+a[se(e.desc,48)]+0>>>2,w=s>0&&(t||n[p+3]===0&&n[p+7]===0&&n[p+11]===0),m=s>0&&!w&&this.ready();if(m!==this.#a&&this.#l(m),(m!==this.#a||w!==this.#i)&&(this.#i=w,this.report(m,w)),!m)return;let k=Math.sqrt(n[p+1]*n[p+1]+n[p+5]*n[p+5]+n[p+9]*n[p+9]);for(let f=0;f<r.length;f++)r[f].near=o;this.u[0]=o,this.u[1]=c*k,this.u[2]=c}round(e,t){this.u[1]=e<2?t:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(x),e[5]=this.g.rectH(x),e[1]=e[1]*e[5]*.5/6}#l(e){let t=this.g;if(this.#a=e,this.report(e,!1),!e){for(let s of this.nodes)t.removePass(s.name);for(let[s]of this.targets)t.dropTarget(s);return}for(let[s,o]of this.targets)t.declareTarget(s,o);let r=-1;for(let s of["main","decals-end","ssao-apply","ssr-apply","water"])r=Math.max(r,t.passIndex(s));let a=t.passes[r+1]?.name;for(let s of this.nodes)t.addPass(s,a)}};function ge(e,t,r){let a=e.device,s=GPUShaderStage.FRAGMENT,o=e.main.samples===4,c=i=>({binding:i,visibility:s,texture:{sampleType:"unfilterable-float"}}),n={binding:0,visibility:s|GPUShaderStage.VERTEX,buffer:{type:"uniform"}},p=a.createBindGroupLayout({label:"liquid",entries:[n,c(1)]}),w=a.createBindGroupLayout({label:_,entries:[c(0),{binding:1,visibility:s,texture:{sampleType:"depth",multisampled:o}}]}),m="",k=i=>i,f,y=[0,1,2,3].map(i=>a.createBuffer({label:`liquid-${i}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),L={format:"rgba16float",blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"max"}}},$=null,F=[],G=null,P=null,g=!0,b=i=>console.error("[weft/render-liquid] pipeline",i),U=(i,l)=>{F[i]=null,f??=a.createBindGroupLayout({label:"liquid-over",entries:[n,c(1),c(2),...m?[c(3)]:[]]});let u=a.createShaderModule({label:"liquid",code:$.code+k($e(t))}),d={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}},v=l.targets(d,t>0?1<<t:0).slice(0,t+1).map((h,z)=>z===0||z===t?h:null);return a.createRenderPipelineAsync({label:"liquid",layout:a.createPipelineLayout({bindGroupLayouts:[$.layout,f]}),vertex:{module:u,entryPoint:"vs_liquid"},fragment:{module:u,entryPoint:"fs_liquid",targets:v,constants:{HDR:l.hdr?1:0}},depthStencil:{format:l.depthFormat,depthWriteEnabled:!0,depthCompare:l.depthCompare},multisample:{count:l.samples}}).then(h=>{F[i]=h},b)},ie=()=>{if($===null)return!1;if(F[e.mode]===void 0&&U(e.mode,e.main),g){g=!1;let i=a.createShaderModule({label:_,code:$.code+ue(o)}),l=a.createShaderModule({label:"liquid-blur",code:ve()}),u=(d,v,h)=>a.createRenderPipelineAsync({label:v,layout:a.createPipelineLayout({bindGroupLayouts:h}),vertex:{module:d,entryPoint:"vs_tri"},fragment:{module:d,entryPoint:v,targets:[{format:"rgba16float"}]}});u(i,"fs_scene",[$.layout,w]).then(d=>{G=d},b),u(l,"fs_blur",[p]).then(d=>{P=d},b)}return!!F[e.mode]&&G!==null&&P!==null},W=-1,X,H,I,M=[],Q={view:void 0,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,de]},le={label:"liquid-half",colorAttachments:[Q]},V=(i,l,u,d)=>{Q.view=l.view(d);let v=i.beginRenderPass(le);return l.viewport(v,u.index),v},K={name:_,reads:["main-out","depth"],writes:[_],encode(i,l){if(l.epoch!==W){W=l.epoch;let v=z=>({binding:0,resource:{buffer:y[z]}}),h=(z,R)=>({binding:z,resource:l.view(R)});X=a.createBindGroup({layout:w,entries:[h(0,"main-out"),h(1,"depth")]}),H=a.createBindGroup({layout:p,entries:[v(0),h(1,_)]}),M=[x,O,x,O].map((z,R)=>a.createBindGroup({layout:p,entries:[v(R),h(1,z)]})),I=a.createBindGroup({layout:f,entries:[v(0),h(1,x),h(2,_),...m?[h(3,m)]:[]]})}q.sizes();let u=q.u[1];for(let v=0;v<4;v++)q.round(v,u),a.queue.writeBuffer(y[v],0,q.u);let d=V(i,l,K,_);d.setPipeline(G),d.setBindGroup(0,$.group()),d.setBindGroup(1,X),d.draw(3),d.end()}},J={name:"liquid-splat",reads:[_,"depth"],writes:[x],encode(i,l){q.simulate(i);let u=V(i,l,J,x);u.setBindGroup(2,H),q.draw(u),u.end()}},B=i=>{let l={name:`liquid-blur-${i}`,reads:[(i&1)===0?x:O],writes:[(i&1)===0?O:x],encode(u,d){let v=V(u,d,l,(i&1)===0?O:x);v.setPipeline(P),v.setBindGroup(0,M[i]),v.draw(3),v.end()}};return l},j={view:void 0,loadOp:"load",storeOp:"store"},N={view:void 0,loadOp:"load",storeOp:"store"},A={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},S=[j];if(t>0){for(;S.length<t;)S.push(null);S.push(N)}let oe={label:"liquid",colorAttachments:S,depthStencilAttachment:A},Z=t>0?["main-color","depth","out:velocity"]:["main-color","depth"],ee=[...Z,x,_],te={name:"liquid",reads:ee,writes:Z,encode(i,l){let u=te.index;j.view=l.view("main-color"),j.storeOp=l.storeOp(u,0),j.resolveTarget=l.resolveTarget(u,0),A.view=l.view("depth"),A.depthStoreOp=l.storeOp(u,1),t>0&&(N.view=l.view("out:velocity"),N.storeOp=l.storeOp(u,2),N.resolveTarget=l.resolveTarget(u,2));let d=i.beginRenderPass(oe);l.viewport(d,u),d.setPipeline(F[e.mode]),d.setBindGroup(0,$.group()),d.setBindGroup(1,I),d.draw(3),d.end()}},q=new he(e.graph,[K,J,B(0),B(1),B(2),B(3),te],ie,r);return{ext:{splat:ce,layout:p,target:L,attach(i){q.attach(i)},foam(i,l,u,d){q.foam(i,l,u),ee.push(m=l),k=d},surface(i){i.setBindGroup(2,M[0])}},frame:(i,l)=>q.frame(i,l),lit(i){$=i}}}function xe(e){let t=e.render.seam,r=e.render.ext;if(!t||!r||r.liquid)return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let a=(n,p)=>e.report?.("render-liquid",{active:n,off:p}),s=r.taa?.velocity??0,o=t.kind==="webgpu"?ge(t,s,a):null(t,s,a);r.liquid=o.ext;let c=r.water;r.water={lit(n){c?.lit(n),o.lit(n)},frame(n,p){c?.frame(n,p),o.frame(n,p||!t.main.hdr)}},r.post??={want(){},flags(){r.water.frame(t.frame,!0)}},a(!1,!1)}var _e=2017663020;export{_e as abi,xe as installWorker};
