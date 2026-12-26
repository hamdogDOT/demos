function Z(e,r,o=!1){let{gl:t,st:a}=e,l=t.createFramebuffer(),s=[];a.bindFramebuffer(l);let c=(n,p)=>{let d=t.createRenderbuffer();s.push(d),t.bindRenderbuffer(t.RENDERBUFFER,d),o&&e.main.samples>1?t.renderbufferStorageMultisample(t.RENDERBUFFER,e.main.samples,p,4,4):t.renderbufferStorage(t.RENDERBUFFER,p,4,4),t.framebufferRenderbuffer(t.FRAMEBUFFER,n,t.RENDERBUFFER,d)};return r.forEach((n,p)=>c(t.COLOR_ATTACHMENT0+p,n)),t.drawBuffers(r.map((n,p)=>t.COLOR_ATTACHMENT0+p)),o&&c(t.DEPTH_ATTACHMENT,t.DEPTH_COMPONENT32F),t.bindRenderbuffer(t.RENDERBUFFER,null),a.bindFramebuffer(null),{fb:l,free(){t.deleteFramebuffer(l);for(let n of s)t.deleteRenderbuffer(n)}}}var J=(e,r)=>{let o=e.graph.desc(r)?.format;return o==="rg11b10f"?e.gl.R11F_G11F_B10F:o==="rgba16f"?e.gl.RGBA16F:o==="rgba32f"?e.gl.RGBA32F:e.gl.RGBA8},K=(e,r)=>["main-color",...r.filter(o=>o.startsWith("out:"))].map(o=>J(e,o));function ee(e,r,o){let{gl:t,st:a}=e,l=t.createVertexArray();return a.bindVertexArray(l),t.bindBuffer(t.ARRAY_BUFFER,r),[[4,t.UNSIGNED_SHORT,!0,8],[4,t.BYTE,!0,4],[2,t.HALF_FLOAT,!1,4]].forEach(([s,c,n,p],d)=>{t.enableVertexAttribArray(d),t.vertexAttribPointer(d,s,c,n,p,0)}),o&&(t.enableVertexAttribArray(3),t.vertexAttribIPointer(3,4,t.UNSIGNED_BYTE,8,0),t.enableVertexAttribArray(4),t.vertexAttribPointer(4,4,t.UNSIGNED_BYTE,!0,8,4)),l}function P(e,r,o){let{gl:t,st:a}=e,l=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,l),t.bufferData(t.ARRAY_BUFFER,4096,t.STATIC_DRAW);let s=r.map(n=>Z(e,n.colours,n.depth)),c=r.some(n=>n.mesh)?ee(e,l,!1):null;a.bindVertexArray(e.emptyVao),e.firstDraws(r.map((n,p)=>()=>{a.bindFramebuffer(s[p].fb),a.viewport(0,0,4,4),a.cull(n.mesh===!0),a.depth(n.depth===!0),a.depthFunc(t.GREATER),a.blend(!1),n.state();for(let d of[0,1,2])t.bindBufferBase(t.UNIFORM_BUFFER,d,l);a.useProgram(n.p),a.bindVertexArray(n.mesh?c:e.emptyVao),t.drawArraysInstanced(t.TRIANGLES,0,3,1)}),()=>{for(let n of s)n.free();c&&t.deleteVertexArray(c),t.deleteBuffer(l),o()})}var te=(e,r)=>e+r>>>2,D="-60000.0",q=e=>e?"vec3<f32>":"vec3",I=e=>e?"vec2<f32>":"vec2",H=e=>{let r=e?"let":"vec4",o=e?"let":"float";return`${r} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${r} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${o} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${o} be = r2.w - al * r3.w;`},re=Number(D),ae=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${D});
}`,G=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,ie=()=>`#version 300 es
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
  ${H(!1)}
  o = vec4(c * 0.25, min(be / max(texelFetch(t_depth, min(p, e), 0).r - al, 1e-9), 65000.0));
}`,oe=e=>{let r=e?"let":"float",o=e?"var":"float",t=e?"vec2<i32>":"ivec2",a=e?"let":"vec4",l=e?"let":"ivec2",s=e?"li.v":"u_li";return`
  ${l} p = ${t}(${e?"at.xy":"gl_FragCoord.xy"});
  ${l} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${a} c = T(p);
  ${r} gap = clamp(${s}.y / max(${s}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${o} za = c.a;
  ${o} kc = 1.0;
  ${o} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${r} s = ${e?"f32":"float"}(j);
    ${l} o = ${t}(${I(e)}(1.0 - ${s}.w, ${s}.w) * floor(s * gap + 0.5));
    ${r} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${a} a = T(clamp(p + o, ${t}(0), e));
    ${a} b = T(clamp(p - o, ${t}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${r} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${s}.z);
    za += (max(a.a, c.a - ${s}.z) + max(b.a, c.a - ${s}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${D}, c.a - 1.0)));`},le=()=>`#version 300 es
precision highp float;
precision highp int;
uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
out vec4 o_c;
#define T(p) texelFetch(t_li, p, 0)
void main() {${oe(!1)}
}`,ne=e=>{let r=e?"let":"vec3";return`${r} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${r} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${r} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},ce="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",se=()=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 v_ray;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0;
  mat4 vp = frame.view_proj;
  ${ne(!1)}
  v_ray = ${ce};
  gl_Position = vec4(q, 0.0, 1.0);
}`,ue=`uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
uniform highp sampler2D t_li_scene;
in vec3 v_ray;
`,de=(e,r)=>{let o=e?"let":"float",t=e?"var":"float",a=e?"let":"vec2",l=e?"let":"vec3",s=e?"let":"vec4",c=e?"vec2<i32>":"ivec2",n=e?"let":"ivec2",p=e?"li.v":"u_li",d=e?"li.rect.xy":"u_rect",w=(f,h)=>e?`textureLoad(${f==="li"?"li_tex":f}, ${h}, 0)`:`texelFetch(t_${f}, ${h}, 0)`,m=(f,h,_)=>`
  ${a} f = q - 0.5;
  ${a} c = floor(f);
  ${a} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${t} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${a} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${s} s = ${w(f,`${c}(clamp(c + o, ${I(e)}(0.0), ${d} - 1.0))`)};
    ${a} g = mix(1.0 - t, t, o);
    ${o} g1 = g.x * g.y * ${h};${_}
    sum += s * g1;
    k += g1;
  }`,g=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${m("li",`step(${D}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${s} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${p}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${m("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${o} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${o} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,R=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],x=e?"i.ray":"v_ray",L=e?"i.pos.xy":"gl_FragCoord.xy",T=e?"&":"",N=`
  ${a} q = ${L} * 0.5;
  ${l} rdx = ${e?"dpdx":"dFdx"}(${x}) * 4.0;
  ${l} rdy = ${e?"dpdy":"dFdy"}(${x}) * 4.0;
  ${t} cover = 0.0;
  ${s} m = li_read(q, ${T}cover);
  ${o} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${l} o0 = ${x} * w0;
${R.map(([f,h])=>`  ${t} k${f} = 0.0;
  ${l} o${f} = (${x} ${h.includes("-")?"-":"+"} ${h.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${h}), ${T}k${f}).w;`).join(`
`)}
  ${l} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${l} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${l} V = -normalize(o0);
  ${l} n0 = cross(dx, dy);
  ${l} n1 = n0 / max(length(n0), 1e-12);
  ${l} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${l} world = frame.camera_time.xyz + o0;
  ${o} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${o} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${o} d0 = max(${w("li_scene",`${c}(q)`)}.a - w0, 0.0);
  ${l} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${a} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${s} seen = li_under(clamp(q + off * ${d} * vec2(0.5, ${e?"-0.5":"0.5"}), ${I(e)}(0.5), ${d} - 0.5), w0);
  ${l} past = exp(-m.rgb) * (1.0 - F);
  ${l} lit = pbr_light(world, N, N, V, ${q(e)}(0.0), ${q(e)}(0.02), 0.08, 1.0, ${q(e)}(0.0));
  ${l} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${H(e)}`;return e?`${g}struct LiFrag { @location(0) c: vec4<f32>,${r>0?` @location(${r}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${N}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${r>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${g}void main() {${N}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${r>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},pe=e=>de(!1,e),E="liquid-scene",b="liquid-a",z="liquid-b",V={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},me=class{constructor(e,r,o,t){this.g=e,this.nodes=r,this.ready=o,this.report=t}#e=[];#t=[];u=new Float32Array(8);targets=[[E,V],[b,V],[z,V]];#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}foam(e,r,o){this.nodes.splice(-1,0,e),this.targets.push([r,o])}simulate(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].simulate(e)}draw(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].draw(e)}frame(e,r){let o=this.#e,t=e.u32,a=0,l=1/0,s=0;for(let m=0;m<o.length;m++){let g=o[m],R=g.scan();this.#t[m]=R,R!==0&&(a+=R,l=Math.min(l,g.near),s=Math.max(s,g.smooth))}(this.#r===null||this.#r.buffer!==t.buffer)&&(this.#r=new Float32Array(t.buffer));let c=this.#r,n=e.base+t[te(e.desc,48)]+0>>>2,p=a>0&&(r||c[n+3]===0&&c[n+7]===0&&c[n+11]===0),d=a>0&&!p&&this.ready();if(d!==this.#a&&this.#o(d),(d!==this.#a||p!==this.#i)&&(this.#i=p,this.report(d,p)),!d)return;let w=Math.sqrt(c[n+1]*c[n+1]+c[n+5]*c[n+5]+c[n+9]*c[n+9]);for(let m=0;m<o.length;m++)o[m].near=l;this.u[0]=l,this.u[1]=s*w,this.u[2]=s}round(e,r){this.u[1]=e<2?r:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(b),e[5]=this.g.rectH(b),e[1]=e[1]*e[5]*.5/6}#o(e){let r=this.g;if(this.#a=e,this.report(e,!1),!e){for(let a of this.nodes)r.removePass(a.name);for(let[a]of this.targets)r.dropTarget(a);return}for(let[a,l]of this.targets)r.declareTarget(a,l);let o=-1;for(let a of["main","decals-end","ssao-apply","ssr-apply","water"])o=Math.max(o,r.passIndex(a));let t=r.passes[o+1]?.name;for(let a of this.nodes)r.addPass(a,t)}},A=27,M=29,j=30,ve=120;function fe(e,r,o){let t=e.gl,a=e.st,l=e.graph,s=null,c=[],n=r>0?["main-color","depth","out:velocity"]:["main-color","depth"],p=()=>{a.depth(!0),a.depthFunc(t.GREATER),a.depthMask(!0),a.blend(!0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE)},d="",w=i=>i,m=null,g=null,R=!0,x=0,L=i=>console.error("[weft/render-liquid] program",i),T=(i,u,$)=>{let v=t.getUniformBlockIndex(i,u);v!==t.INVALID_INDEX&&t.uniformBlockBinding(i,v,$)},N=(i,u,$,v=A+1)=>{T(i,"Frame",0),a.useProgram(i);let F=t.getUniformLocation(i,u),S=t.getUniformLocation(i,$);return F&&t.uniform1i(F,A),S&&t.uniform1i(S,v),{p:i,li:t.getUniformLocation(i,"u_li"),rect:t.getUniformLocation(i,"u_rect")}},f=(i,u)=>{c[i]=null;let $=w(s.source(ue,pe(r),u));return e.compileAsync([[se().replace("GLSL_STRUCTS",e.structs),r>0?$.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):$]]).then(([v])=>{s.program(v),T(v,"Draw",1),T(v,"Lighting",2);let F=N(v,"t_li","t_li_scene",M);d&&t.uniform1i(t.getUniformLocation(v,"t_li_foam"),j),i!==e.mode?c[i]=F:P(e,[{p:F.p,colours:K(e,n),depth:!0,state:p}],()=>{c[i]=F})}).catch(L)},h=()=>s===null?!1:(c[e.mode]===void 0&&f(e.mode,e.main.hdr),R&&(R=!1,e.compileAsync([[G,ie().replace("GLSL_STRUCTS",e.structs)],[G,le()]]).then(([i,u])=>{let $=N(i,"t_color","t_depth"),v=N(u,"t_li",""),F=[t.RGBA16F],S=()=>{};P(e,[{p:$.p,colours:F,state:S},{p:v.p,colours:F,state:S}],()=>{m=$,g=v})}).catch(L)),!!c[e.mode]&&m!==null&&g!==null),_=(i,u)=>{t.activeTexture(t.TEXTURE0+i),t.bindTexture(t.TEXTURE_2D,l.texture(u)),t.activeTexture(t.TEXTURE0)},k=i=>{a.useProgram(i.p),a.bindVertexArray(e.emptyVao),a.cull(!1),a.bindRange(0,e.frame.ring,0,256);let u=y.u;i.li&&t.uniform4f(i.li,u[0],u[1],u[2],u[3]),i.rect&&t.uniform2f(i.rect,u[4],u[5])},Y={name:E,reads:["main-out","depth-copy"],writes:[E],run(i){y.sizes(),k(m),a.depth(!1),a.blend(!1),_(A,"main-out"),_(A+1,"depth-copy"),i.drawArrays(i.TRIANGLES,0,3)}},B=i=>{if(i){a.depth(!1),a.cull(!1),a.blend(!0),t.blendEquationSeparate(t.FUNC_ADD,t.MAX),t.blendFunc(t.ONE,t.ONE);return}t.blendEquation(t.FUNC_ADD),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)},W=new Float32Array([0,0,0,re]),X={name:"liquid-splat",reads:[E,"depth"],writes:[b],run(i){y.simulate(),i.clearBufferfv(i.COLOR,0,W),_(A,E),a.bindRange(0,e.frame.ring,0,256),B(!0),y.draw(),B(!1)}},O=0,U=i=>({name:`liquid-blur-${i}`,reads:[(i&1)===0?b:z],writes:[(i&1)===0?z:b],run(u){i===0&&(O=y.u[1]),y.round(i,O),k(g),a.depth(!1),a.blend(!1),_(A,(i&1)===0?b:z),u.drawArrays(u.TRIANGLES,0,3)}}),C=[...n,b,E],Q={name:"liquid",reads:C,writes:n,run(i,u){u.passes[u.passIndex("probes")]?.run(i,u),k(c[e.mode]),a.bindRange(1,e.frame.ring,0,32),a.bindRange(2,e.frame.ring,256,512),p(),_(A,b),_(M,E),d&&_(j,d),i.drawArrays(i.TRIANGLES,0,3),i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA)}},y=new me(l,[Y,X,U(0),U(1),U(2),U(3),Q],h,o);return{ext:{splat:ae,program(i){let u=t.getUniformLocation(i,"t_li_scene");a.useProgram(i),u&&t.uniform1i(u,A),x||=ve},attach(i){y.attach(i)},format:t.RGBA16F,splats:B,foam(i,u,$,v){y.foam(i,u,$),C.push(d=u),w=v},surface(){_(A,b)}},frame(i,u){x>0&&--x===0&&(x=-1,u||h()),y.frame(i,u)},lit(i){s=i}}}function he(e){let r=e.render.seam,o=e.render.ext;if(!r||!o||o.liquid)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let t=(c,n)=>e.report?.("render-liquid",{active:c,off:n}),a=o.taa?.velocity??0,l=r.kind==="webgpu"?null(r,a,t):fe(r,a,t);o.liquid=l.ext;let s=o.water;o.water={lit(c){s?.lit(c),l.lit(c)},frame(c,n){s?.frame(c,n),l.frame(c,n||!r.main.hdr)}},o.post??={want(){},flags(){o.water.frame(r.frame,!0)}},t(!1,!1)}var $e=2017663020;export{$e as abi,he as installWorker};
