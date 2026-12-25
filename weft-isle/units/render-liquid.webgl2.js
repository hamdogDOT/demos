var H=256,P=1024;var M=48,X=256,ne=1<<20,B=(e,a)=>e+a>>>2,pe=P*32,ue=P*4,de=X*M,k="-60000.0",R=e=>e?"vec3<f32>":"vec3",E=e=>e?"vec2<f32>":"vec2",V=e=>{let a=e?"let":"vec4",o=e?"let":"float";return`${a} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${a} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${o} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${o} be = r2.w - al * r3.w;`},W=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,Z=Number(k),fe=`${W}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${k}, li.v.x - w, on > 0.5));
}
`,J=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${k});
}`,j=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,K=()=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
uniform highp sampler2D t_color;
uniform highp sampler2D t_depth;
out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2, e = textureSize(t_color, 0) - 1;
  vec3 c = texelFetch(t_color, min(p, e), 0).rgb + texelFetch(t_color, min(p + ivec2(1, 0), e), 0).rgb
    + texelFetch(t_color, min(p + ivec2(0, 1), e), 0).rgb + texelFetch(t_color, min(p + 1, e), 0).rgb;
  mat4 vp = frame.view_proj;
  ${V(!1)}
  o = vec4(c * 0.25, min(be / max(texelFetch(t_depth, min(p, e), 0).r - al, 1e-9), 65000.0));
}`,Q=e=>{let a=e?"let":"float",o=e?"var":"float",i=e?"vec2<i32>":"ivec2",t=e?"let":"vec4",l=e?"let":"ivec2",c=e?"li.v":"u_li";return`
  ${l} p = ${i}(${e?"at.xy":"gl_FragCoord.xy"});
  ${l} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${t} c = T(p);
  ${a} gap = clamp(${c}.y / max(${c}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${o} za = c.a;
  ${o} kc = 1.0;
  ${o} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${a} s = ${e?"f32":"float"}(j);
    ${l} o = ${i}(${E(e)}(1.0 - ${c}.w, ${c}.w) * floor(s * gap + 0.5));
    ${a} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${t} a = T(clamp(p + o, ${i}(0), e));
    ${t} b = T(clamp(p - o, ${i}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${a} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${c}.z);
    za += (max(a.a, c.a - ${c}.z) + max(b.a, c.a - ${c}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${k}, c.a - 1.0)));`},Y=()=>`#version 300 es
precision highp float;
precision highp int;
uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
out vec4 o_c;
#define T(p) texelFetch(t_li, p, 0)
void main() {${Q(!1)}
}`,ee=e=>{let a=e?"let":"vec3";return`${a} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${a} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${a} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},re="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",te=()=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 v_ray;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0;
  mat4 vp = frame.view_proj;
  ${ee(!1)}
  v_ray = ${re};
  gl_Position = vec4(q, 0.0, 1.0);
}`,ae=`uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
uniform highp sampler2D t_li_scene;
in vec3 v_ray;
`,ie=(e,a)=>{let o=e?"let":"float",i=e?"var":"float",t=e?"let":"vec2",l=e?"let":"vec3",c=e?"let":"vec4",n=e?"vec2<i32>":"ivec2",p=e?"let":"ivec2",h=e?"li.v":"u_li",g=e?"li.rect.xy":"u_rect",F=(u,d)=>e?`textureLoad(${u==="li"?"li_tex":u}, ${d}, 0)`:`texelFetch(t_${u}, ${d}, 0)`,z=(u,d,N)=>`
  ${t} f = q - 0.5;
  ${t} c = floor(f);
  ${t} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${i} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${t} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${c} s = ${F(u,`${n}(clamp(c + o, ${E(e)}(0.0), ${g} - 1.0))`)};
    ${t} g = mix(1.0 - t, t, o);
    ${o} g1 = g.x * g.y * ${d};${N}
    sum += s * g1;
    k += g1;
  }`,x=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${z("li",`step(${k}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${c} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${h}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${z("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${o} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${o} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,A=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],b=e?"i.ray":"v_ray",T=e?"i.pos.xy":"gl_FragCoord.xy",m=e?"&":"",w=`
  ${t} q = ${T} * 0.5;
  ${l} rdx = ${e?"dpdx":"dFdx"}(${b}) * 4.0;
  ${l} rdy = ${e?"dpdy":"dFdy"}(${b}) * 4.0;
  ${i} cover = 0.0;
  ${c} m = li_read(q, ${m}cover);
  ${o} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${l} o0 = ${b} * w0;
${A.map(([u,d])=>`  ${i} k${u} = 0.0;
  ${l} o${u} = (${b} ${d.includes("-")?"-":"+"} ${d.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${d}), ${m}k${u}).w;`).join(`
`)}
  ${l} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${l} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${l} V = -normalize(o0);
  ${l} n0 = cross(dx, dy);
  ${l} n1 = n0 / max(length(n0), 1e-12);
  ${l} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${l} world = frame.camera_pos.xyz + o0;
  ${o} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${o} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${o} d0 = max(${F("li_scene",`${n}(q)`)}.a - w0, 0.0);
  ${l} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${t} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${c} seen = li_under(clamp(q + off * ${g} * vec2(0.5, ${e?"-0.5":"0.5"}), ${E(e)}(0.5), ${g} - 0.5), w0);
  ${l} past = exp(-m.rgb) * (1.0 - F);
  ${l} lit = pbr_light(world, N, N, V, ${R(e)}(0.0), ${R(e)}(0.02), 0.08, 1.0, ${R(e)}(0.0));
  ${l} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${V(e)}`;return e?`${x}struct LiFrag { @location(0) c: vec4<f32>,${a>0?` @location(${a}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${w}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${a>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${x}void main() {${w}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${a>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},oe=e=>ie(!1,e),_="liquid-scene",f="liquid-a",S="liquid-b",le={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},ce=class{constructor(e,a,o,i){this.g=e,this.nodes=a,this.ready=o,this.report=i}vfx=null;u=new Float32Array(8);#r=!1;#t=!1;#e=null;frame(e,a){let o=this.vfx,i=o===null?0:o.scan(),t=e.u32;(this.#e===null||this.#e.buffer!==t.buffer)&&(this.#e=new Float32Array(t.buffer));let l=this.#e,c=e.base+t[B(e.desc,80)]+0>>>2,n=i>0&&(a||l[c+3]===0&&l[c+7]===0&&l[c+11]===0),p=i>0&&!n&&this.ready();if(p!==this.#r&&this.#a(p),(p!==this.#r||n!==this.#t)&&(this.#t=n,this.report(p,n)),!p)return;let h=Math.sqrt(l[c+1]*l[c+1]+l[c+5]*l[c+5]+l[c+9]*l[c+9]);this.u[0]=o.near,this.u[1]=o.smooth*h,this.u[2]=o.smooth}round(e,a){this.u[1]=e<2?a:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(f),e[5]=this.g.rectH(f),e[1]=e[1]*e[5]*.5/6}#a(e){let a=this.g;if(this.#r=e,this.report(e,!1),!e){for(let t of this.nodes)a.removePass(t.name);for(let t of[_,f,S])a.dropTarget(t);return}for(let t of[_,f,S])a.declareTarget(t,le);let o=-1;for(let t of["main","decals-end","ssao-apply","ssr-apply","water"])o=Math.max(o,a.passIndex(t));let i=a.passes[o+1]?.name;for(let t of this.nodes)a.addPass(t,i)}},$=27,O=29;function se(e,a,o){let i=e.gl,t=e.st,l=e.graph,c=null,n=null,p=[],h=null,g=null,F=!0,z=r=>console.error("[weft/render-liquid] program",r),x=(r,s,L)=>{let v=i.getUniformBlockIndex(r,s);v!==i.INVALID_INDEX&&i.uniformBlockBinding(r,v,L)},A=(r,s,L,v=$+1)=>{x(r,"Frame",0),t.useProgram(r);let C=i.getUniformLocation(r,s),I=i.getUniformLocation(r,L);return C&&i.uniform1i(C,$),I&&i.uniform1i(I,v),{p:r,li:i.getUniformLocation(r,"u_li"),rect:i.getUniformLocation(r,"u_rect")}},b=(r,s)=>{p[r]=null;let L=c.source(ae,oe(a),s);return e.compileAsync([[te().replace("GLSL_STRUCTS",e.structs),a>0?L.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):L]]).then(([v])=>{c.program(v),x(v,"Draw",1),x(v,"Lighting",2),p[r]=A(v,"t_li","t_li_scene",O)}).catch(z)},T=()=>c===null?!1:(p[e.mode]===void 0&&b(e.mode,e.main.hdr),F&&(F=!1,e.compileAsync([[j,K().replace("GLSL_STRUCTS",e.structs)],[j,Y()]]).then(([r,s])=>{h=A(r,"t_color","t_depth"),g=A(s,"t_li","")}).catch(z)),!!p[e.mode]&&h!==null&&g!==null),m=(r,s)=>{i.activeTexture(i.TEXTURE0+r),i.bindTexture(i.TEXTURE_2D,l.texture(s)),i.activeTexture(i.TEXTURE0)},w=r=>{t.useProgram(r.p),t.bindVertexArray(e.emptyVao),t.cull(!1),t.bindRange(0,e.frame.ring,0,256);let s=y.u;r.li&&i.uniform4f(r.li,s[0],s[1],s[2],s[3]),r.rect&&i.uniform2f(r.rect,s[4],s[5])},u={name:_,reads:["main-out","depth-copy"],writes:[_],run(r){y.sizes(),w(h),t.depth(!1),t.blend(!1),m($,"main-out"),m($+1,"depth-copy"),r.drawArrays(r.TRIANGLES,0,3)}},d=new Float32Array([0,0,0,Z]),N={name:"liquid-splat",reads:[_,"depth"],writes:[f],run(r){n.simulate(),r.clearBufferfv(r.COLOR,0,d),m($,_),t.bindRange(0,e.frame.ring,0,256),t.depth(!1),t.cull(!1),t.blend(!0),r.blendEquationSeparate(r.FUNC_ADD,r.MAX),r.blendFunc(r.ONE,r.ONE),n.draw(),r.blendEquation(r.FUNC_ADD),r.blendFuncSeparate(r.SRC_ALPHA,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA)}},U=0,q=r=>({name:`liquid-blur-${r}`,reads:[(r&1)===0?f:S],writes:[(r&1)===0?S:f],run(s){r===0&&(U=y.u[1]),y.round(r,U),w(g),t.depth(!1),t.blend(!1),m($,(r&1)===0?f:S),s.drawArrays(s.TRIANGLES,0,3)}}),D=a>0?["main-color","depth","out:velocity"]:["main-color","depth"],G={name:"liquid",reads:[...D,f,_],writes:D,run(r,s){s.passes[s.passIndex("probes")]?.run(r,s),w(p[e.mode]),t.bindRange(1,e.frame.ring,0,32),t.bindRange(2,e.frame.ring,H,512),t.depth(!0),t.depthFunc(r.GREATER),t.depthMask(!0),t.blend(!0),r.blendFuncSeparate(r.SRC_ALPHA,r.ONE_MINUS_SRC_ALPHA,r.ZERO,r.ONE),m($,f),m(O,_),r.drawArrays(r.TRIANGLES,0,3),r.blendFuncSeparate(r.SRC_ALPHA,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA)}},y=new ce(l,[u,N,q(0),q(1),q(2),q(3),G],T,o);return{ext:{splat:J,program(r){let s=i.getUniformLocation(r,"t_li_scene");t.useProgram(r),s&&i.uniform1i(s,$)},attach(r){n=r,y.vfx=r}},frame:(r,s)=>y.frame(r,s),lit(r){c=r}}}function me(e){let a=e.render.seam,o=e.render.ext;if(!a||!o||o.liquid)return;a.kind==="webgpu"?a.graph.declareTarget("depth",{format:a.depthTarget,sampled:!0,samples:a.main.samples}):a.graph.declareTarget("depth-copy",{format:a.depthTarget,sampled:!0,copyOf:"depth"});let i=(n,p)=>e.report?.("render-liquid",{active:n,off:p}),t=o.taa?.velocity??0,l=a.kind==="webgpu"?null(a,t,i):se(a,t,i);o.liquid=l.ext;let c=o.water;o.water={lit(n){c?.lit(n),l.lit(n)},frame(n,p){c?.frame(n,p),l.frame(n,p||!a.main.hdr)}},o.post??={want(){},flags(){o.water.frame(a.frame,!0)}},i(!1,!1)}export{me as installWorker};
