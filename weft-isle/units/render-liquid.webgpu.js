var J=1024;var ie=48,le=256,be=1<<20,oe=(e,t)=>e+t>>>2,we=J*32,xe=J*4,ye=le*ie,B="-60000.0",R=e=>e?"vec3<f32>":"vec3",C=e=>e?"vec2<f32>":"vec2",ee=e=>{let t=e?"let":"vec4",a=e?"let":"float";return`${t} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${t} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${a} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${a} be = r2.w - al * r3.w;`},D=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,se=Number(B),de=`${D}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${B}, li.v.x - w, on > 0.5));
}
`,_e=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${B});
}`,te=`@vertex
fn vs_tri(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
`,ce=e=>`
@group(1) @binding(0) var li_color: texture_2d<f32>;
@group(1) @binding(1) var li_depth: texture_depth_${e?"multisampled_":""}2d;
${te}@fragment
fn fs_scene(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {
  let p = vec2<i32>(at.xy) * 2;
  let e = vec2<i32>(textureDimensions(li_color)) - 1;
  let c = textureLoad(li_color, min(p, e), 0).rgb + textureLoad(li_color, min(p + vec2(1, 0), e), 0).rgb
    + textureLoad(li_color, min(p + vec2(0, 1), e), 0).rgb + textureLoad(li_color, min(p + 1, e), 0).rgb;
  let vp = frame.view_proj;
  ${ee(!0)}
  return vec4(c * 0.25, min(be / max(textureLoad(li_depth, min(p, e), 0) - al, 1e-9), 65000.0));
}
`,ue=e=>{let t=e?"let":"float",a=e?"var":"float",r=e?"vec2<i32>":"ivec2",i=e?"let":"vec4",o=e?"let":"ivec2",d=e?"li.v":"u_li";return`
  ${o} p = ${r}(${e?"at.xy":"gl_FragCoord.xy"});
  ${o} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${i} c = T(p);
  ${t} gap = clamp(${d}.y / max(${d}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${a} za = c.a;
  ${a} kc = 1.0;
  ${a} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${t} s = ${e?"f32":"float"}(j);
    ${o} o = ${r}(${C(e)}(1.0 - ${d}.w, ${d}.w) * floor(s * gap + 0.5));
    ${t} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${i} a = T(clamp(p + o, ${r}(0), e));
    ${i} b = T(clamp(p - o, ${r}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${t} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${d}.z);
    za += (max(a.a, c.a - ${d}.z) + max(b.a, c.a - ${d}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${B}, c.a - 1.0)));`},ne=()=>`${D}@group(0) @binding(0) var<uniform> li: LiquidU;
@group(0) @binding(1) var li_tex: texture_2d<f32>;
fn T(p: vec2<i32>) -> vec4<f32> { return textureLoad(li_tex, p, 0); }
${te}@fragment
fn fs_blur(@builtin(position) at: vec4<f32>) -> @location(0) vec4<f32> {${ue(!0)}
}
`,pe=e=>{let t=e?"let":"vec3";return`${t} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${t} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${t} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},ve="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",fe=(e,t)=>{let a=e?"let":"float",r=e?"var":"float",i=e?"let":"vec2",o=e?"let":"vec3",d=e?"let":"vec4",u=e?"vec2<i32>":"ivec2",v=e?"let":"ivec2",_=e?"li.v":"u_li",h=e?"li.rect.xy":"u_rect",L=(w,y)=>e?`textureLoad(${w==="li"?"li_tex":w}, ${y}, 0)`:`texelFetch(t_${w}, ${y}, 0)`,$=(w,y,j)=>`
  ${i} f = q - 0.5;
  ${i} c = floor(f);
  ${i} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${r} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${i} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${d} s = ${L(w,`${u}(clamp(c + o, ${C(e)}(0.0), ${h} - 1.0))`)};
    ${i} g = mix(1.0 - t, t, o);
    ${a} g1 = g.x * g.y * ${y};${j}
    sum += s * g1;
    k += g1;
  }`,f=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${$("li",`step(${B}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${d} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${_}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${$("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${a} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${a} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,b=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],q=e?"i.ray":"v_ray",P=e?"i.pos.xy":"gl_FragCoord.xy",T=e?"&":"",O=`
  ${i} q = ${P} * 0.5;
  ${o} rdx = ${e?"dpdx":"dFdx"}(${q}) * 4.0;
  ${o} rdy = ${e?"dpdy":"dFdy"}(${q}) * 4.0;
  ${r} cover = 0.0;
  ${d} m = li_read(q, ${T}cover);
  ${a} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${o} o0 = ${q} * w0;
${b.map(([w,y])=>`  ${r} k${w} = 0.0;
  ${o} o${w} = (${q} ${y.includes("-")?"-":"+"} ${y.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${y}), ${T}k${w}).w;`).join(`
`)}
  ${o} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${o} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${o} V = -normalize(o0);
  ${o} n0 = cross(dx, dy);
  ${o} n1 = n0 / max(length(n0), 1e-12);
  ${o} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${o} world = frame.camera_pos.xyz + o0;
  ${a} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${a} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${a} d0 = max(${L("li_scene",`${u}(q)`)}.a - w0, 0.0);
  ${o} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${i} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${d} seen = li_under(clamp(q + off * ${h} * vec2(0.5, ${e?"-0.5":"0.5"}), ${C(e)}(0.5), ${h} - 0.5), w0);
  ${o} past = exp(-m.rgb) * (1.0 - F);
  ${o} lit = pbr_light(world, N, N, V, ${R(e)}(0.0), ${R(e)}(0.02), 0.08, 1.0, ${R(e)}(0.0));
  ${o} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${ee(e)}`;return e?`${f}struct LiFrag { @location(0) c: vec4<f32>,${t>0?` @location(${t}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${O}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${t>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${f}void main() {${O}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${t>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},$e=e=>`
${D}@group(1) @binding(0) var<uniform> li: LiquidU;
@group(1) @binding(1) var li_tex: texture_2d<f32>;
@group(1) @binding(2) var li_scene: texture_2d<f32>;
struct LiOut { @builtin(position) pos: vec4<f32>, @location(0) ray: vec3<f32> }
@vertex
fn vs_liquid(@builtin(vertex_index) vi: u32) -> LiOut {
  let q = vec2(f32(vi & 1u), f32(vi >> 1u)) * 4.0 - 1.0;
  let vp = frame.view_proj;
  ${pe(!0)}
  return LiOut(vec4(q, 0.0, 1.0), ${ve});
}
${fe(!0,e)}`,x="liquid-scene",m="liquid-a",F="liquid-b",me={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},he=class{constructor(e,t,a,r){this.g=e,this.nodes=t,this.ready=a,this.report=r}#e=[];#t=[];u=new Float32Array(8);#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}simulate(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].simulate(e)}draw(e){for(let t=0;t<this.#e.length;t++)this.#t[t]>0&&this.#e[t].draw(e)}frame(e,t){let a=this.#e,r=e.u32,i=0,o=1/0,d=0;for(let $=0;$<a.length;$++){let f=a[$],b=f.scan();this.#t[$]=b,b!==0&&(i+=b,o=Math.min(o,f.near),d=Math.max(d,f.smooth))}(this.#r===null||this.#r.buffer!==r.buffer)&&(this.#r=new Float32Array(r.buffer));let u=this.#r,v=e.base+r[oe(e.desc,80)]+0>>>2,_=i>0&&(t||u[v+3]===0&&u[v+7]===0&&u[v+11]===0),h=i>0&&!_&&this.ready();if(h!==this.#a&&this.#l(h),(h!==this.#a||_!==this.#i)&&(this.#i=_,this.report(h,_)),!h)return;let L=Math.sqrt(u[v+1]*u[v+1]+u[v+5]*u[v+5]+u[v+9]*u[v+9]);for(let $=0;$<a.length;$++)a[$].near=o;this.u[0]=o,this.u[1]=d*L,this.u[2]=d}round(e,t){this.u[1]=e<2?t:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(m),e[5]=this.g.rectH(m),e[1]=e[1]*e[5]*.5/6}#l(e){let t=this.g;if(this.#a=e,this.report(e,!1),!e){for(let i of this.nodes)t.removePass(i.name);for(let i of[x,m,F])t.dropTarget(i);return}for(let i of[x,m,F])t.declareTarget(i,me);let a=-1;for(let i of["main","decals-end","ssao-apply","ssr-apply","water"])a=Math.max(a,t.passIndex(i));let r=t.passes[a+1]?.name;for(let i of this.nodes)t.addPass(i,r)}};function ge(e,t,a){let r=e.device,i=GPUShaderStage.FRAGMENT,o=e.main.samples===4,d=s=>({binding:s,visibility:i,texture:{sampleType:"unfilterable-float"}}),u={binding:0,visibility:i,buffer:{type:"uniform"}},v=r.createBindGroupLayout({label:"liquid",entries:[u,d(1)]}),_=r.createBindGroupLayout({label:x,entries:[d(0),{binding:1,visibility:i,texture:{sampleType:"depth",multisampled:o}}]}),h=r.createBindGroupLayout({label:"liquid-over",entries:[u,d(1),d(2)]}),L=[0,1,2,3].map(s=>r.createBuffer({label:`liquid-${s}`,size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})),$={format:"rgba16float",blend:{color:{srcFactor:"one",dstFactor:"one",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one",operation:"max"}}},f=null,b=[],q=null,P=null,T=!0,O=s=>console.error("[weft/render-liquid] pipeline",s),w=(s,l)=>{b[s]=null;let n=r.createShaderModule({label:"liquid",code:f.code+$e(t)}),c={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}},p=l.targets(c,t>0?1<<t:0).slice(0,t+1).map((g,k)=>k===0||k===t?g:null);return r.createRenderPipelineAsync({label:"liquid",layout:r.createPipelineLayout({bindGroupLayouts:[f.layout,h]}),vertex:{module:n,entryPoint:"vs_liquid"},fragment:{module:n,entryPoint:"fs_liquid",targets:p,constants:{HDR:l.hdr?1:0}},depthStencil:{format:l.depthFormat,depthWriteEnabled:!0,depthCompare:l.depthCompare},multisample:{count:l.samples}}).then(g=>{b[s]=g},O)},y=()=>{if(f===null)return!1;if(b[e.mode]===void 0&&w(e.mode,e.main),T){T=!1;let s=r.createShaderModule({label:x,code:f.code+ce(o)}),l=r.createShaderModule({label:"liquid-blur",code:ne()}),n=(c,p,g)=>r.createRenderPipelineAsync({label:p,layout:r.createPipelineLayout({bindGroupLayouts:g}),vertex:{module:c,entryPoint:"vs_tri"},fragment:{module:c,entryPoint:p,targets:[{format:"rgba16float"}]}});n(s,"fs_scene",[f.layout,_]).then(c=>{q=c},O),n(l,"fs_blur",[v]).then(c=>{P=c},O)}return!!b[e.mode]&&q!==null&&P!==null},j=-1,E,I,W,H=[],Q={view:void 0,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,se]},re={label:"liquid-half",colorAttachments:[Q]},M=(s,l,n,c)=>{Q.view=l.view(c);let p=s.beginRenderPass(re);return l.viewport(p,n.index),p},Y={name:x,reads:["main-out","depth"],writes:[x],encode(s,l){if(l.epoch!==j){j=l.epoch;let p=k=>({binding:0,resource:{buffer:L[k]}}),g=(k,A)=>({binding:k,resource:l.view(A)});E=r.createBindGroup({layout:_,entries:[g(0,"main-out"),g(1,"depth")]}),I=r.createBindGroup({layout:v,entries:[p(0),g(1,x)]}),H=[m,F,m,F].map((k,A)=>r.createBindGroup({layout:v,entries:[p(A),g(1,k)]})),W=r.createBindGroup({layout:h,entries:[p(0),g(1,m),g(2,x)]})}z.sizes();let n=z.u[1];for(let p=0;p<4;p++)z.round(p,n),r.queue.writeBuffer(L[p],0,z.u);let c=M(s,l,Y,x);c.setPipeline(q),c.setBindGroup(0,f.group()),c.setBindGroup(1,E),c.draw(3),c.end()}},K={name:"liquid-splat",reads:[x,"depth"],writes:[m],encode(s,l){z.simulate(s);let n=M(s,l,K,m);n.setBindGroup(2,I),z.draw(n),n.end()}},G=s=>{let l={name:`liquid-blur-${s}`,reads:[(s&1)===0?m:F],writes:[(s&1)===0?F:m],encode(n,c){let p=M(n,c,l,(s&1)===0?F:m);p.setPipeline(P),p.setBindGroup(0,H[s]),p.draw(3),p.end()}};return l},U={view:void 0,loadOp:"load",storeOp:"store"},N={view:void 0,loadOp:"load",storeOp:"store"},V={view:void 0,depthLoadOp:"load",depthStoreOp:"store"},S=[U];if(t>0){for(;S.length<t;)S.push(null);S.push(N)}let ae={label:"liquid",colorAttachments:S,depthStencilAttachment:V},X=t>0?["main-color","depth","out:velocity"]:["main-color","depth"],Z={name:"liquid",reads:[...X,m,x],writes:X,encode(s,l){let n=Z.index;U.view=l.view("main-color"),U.storeOp=l.storeOp(n,0),U.resolveTarget=l.resolveTarget(n,0),V.view=l.view("depth"),V.depthStoreOp=l.storeOp(n,1),t>0&&(N.view=l.view("out:velocity"),N.storeOp=l.storeOp(n,2),N.resolveTarget=l.resolveTarget(n,2));let c=s.beginRenderPass(ae);l.viewport(c,n),c.setPipeline(b[e.mode]),c.setBindGroup(0,f.group()),c.setBindGroup(1,W),c.draw(3),c.end()}},z=new he(e.graph,[Y,K,G(0),G(1),G(2),G(3),Z],y,a);return{ext:{splat:de,layout:v,target:$,attach(s){z.attach(s)}},frame:(s,l)=>z.frame(s,l),lit(s){f=s}}}function qe(e){let t=e.render.seam,a=e.render.ext;if(!t||!a||a.liquid)return;t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let r=(u,v)=>e.report?.("render-liquid",{active:u,off:v}),i=a.taa?.velocity??0,o=t.kind==="webgpu"?ge(t,i,r):null(t,i,r);a.liquid=o.ext;let d=a.water;a.water={lit(u){d?.lit(u),o.lit(u)},frame(u,v){d?.frame(u,v),o.frame(u,v||!t.main.hdr)}},a.post??={want(){},flags(){a.water.frame(t.frame,!0)}},r(!1,!1)}export{qe as installWorker};
