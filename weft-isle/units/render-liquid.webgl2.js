var M=256,V=1024;var G=48,H=256,se=1<<20,X=(e,r)=>e+r>>>2,ne=V*32,pe=V*4,ue=H*G,S="-60000.0",R=e=>e?"vec3<f32>":"vec3",E=e=>e?"vec2<f32>":"vec2",O=e=>{let r=e?"let":"vec4",l=e?"let":"float";return`${r} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${r} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${l} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${l} be = r2.w - al * r3.w;`},B=`struct LiquidU { v: vec4<f32>, rect: vec4<f32> }
`,Y=Number(S),de=`${B}@group(2) @binding(0) var<uniform> li: LiquidU;
@group(2) @binding(1) var li_scene: texture_2d<f32>;
fn liquid_splat(at: vec2<f32>, uv: vec2<f32>, opt: vec3<f32>, ball: vec2<f32>) -> vec4<f32> {
  let r2 = dot(uv, uv);
  let h = ball.y * sqrt(max(1.0 - r2, 0.0));
  let w = ball.x - h;
  let on = step(r2, 1.0) * step(0.01, w) * step(w, textureLoad(li_scene, vec2<i32>(at), 0).a);
  return vec4(opt * (2.0 * h * on), select(${S}, li.v.x - w, on > 0.5));
}
`,Z=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${S});
}`,I=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,W=()=>`#version 300 es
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
  ${O(!1)}
  o = vec4(c * 0.25, min(be / max(texelFetch(t_depth, min(p, e), 0).r - al, 1e-9), 65000.0));
}`,J=e=>{let r=e?"let":"float",l=e?"var":"float",i=e?"vec2<i32>":"ivec2",a=e?"let":"vec4",o=e?"let":"ivec2",n=e?"li.v":"u_li";return`
  ${o} p = ${i}(${e?"at.xy":"gl_FragCoord.xy"});
  ${o} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${a} c = T(p);
  ${r} gap = clamp(${n}.y / max(${n}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${l} za = c.a;
  ${l} kc = 1.0;
  ${l} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${r} s = ${e?"f32":"float"}(j);
    ${o} o = ${i}(${E(e)}(1.0 - ${n}.w, ${n}.w) * floor(s * gap + 0.5));
    ${r} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${a} a = T(clamp(p + o, ${i}(0), e));
    ${a} b = T(clamp(p - o, ${i}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${r} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${n}.z);
    za += (max(a.a, c.a - ${n}.z) + max(b.a, c.a - ${n}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${S}, c.a - 1.0)));`},K=()=>`#version 300 es
precision highp float;
precision highp int;
uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
out vec4 o_c;
#define T(p) texelFetch(t_li, p, 0)
void main() {${J(!1)}
}`,Q=e=>{let r=e?"let":"vec3";return`${r} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${r} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${r} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},ee="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",te=()=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 v_ray;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0;
  mat4 vp = frame.view_proj;
  ${Q(!1)}
  v_ray = ${ee};
  gl_Position = vec4(q, 0.0, 1.0);
}`,re=`uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
uniform highp sampler2D t_li_scene;
in vec3 v_ray;
`,ae=(e,r)=>{let l=e?"let":"float",i=e?"var":"float",a=e?"let":"vec2",o=e?"let":"vec3",n=e?"let":"vec4",s=e?"vec2<i32>":"ivec2",p=e?"let":"ivec2",m=e?"li.v":"u_li",d=e?"li.rect.xy":"u_rect",y=(f,$)=>e?`textureLoad(${f==="li"?"li_tex":f}, ${$}, 0)`:`texelFetch(t_${f}, ${$}, 0)`,u=(f,$,T)=>`
  ${a} f = q - 0.5;
  ${a} c = floor(f);
  ${a} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${i} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${a} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${n} s = ${y(f,`${s}(clamp(c + o, ${E(e)}(0.0), ${d} - 1.0))`)};
    ${a} g = mix(1.0 - t, t, o);
    ${l} g1 = g.x * g.y * ${$};${T}
    sum += s * g1;
    k += g1;
  }`,v=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${u("li",`step(${S}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${n} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${m}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${u("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${l} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${l} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,F=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],L=e?"i.ray":"v_ray",g=e?"i.pos.xy":"gl_FragCoord.xy",z=e?"&":"",q=`
  ${a} q = ${g} * 0.5;
  ${o} rdx = ${e?"dpdx":"dFdx"}(${L}) * 4.0;
  ${o} rdy = ${e?"dpdy":"dFdy"}(${L}) * 4.0;
  ${i} cover = 0.0;
  ${n} m = li_read(q, ${z}cover);
  ${l} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${o} o0 = ${L} * w0;
${F.map(([f,$])=>`  ${i} k${f} = 0.0;
  ${o} o${f} = (${L} ${$.includes("-")?"-":"+"} ${$.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${$}), ${z}k${f}).w;`).join(`
`)}
  ${o} dx = li_near(or - o0, o0 - ol, kr, kl);
  ${o} dy = li_near(od - o0, o0 - ou, kd, ku);
  ${o} V = -normalize(o0);
  ${o} n0 = cross(dx, dy);
  ${o} n1 = n0 / max(length(n0), 1e-12);
  ${o} N = normalize(n1 * (step(0.0, dot(n1, V)) * 2.0 - 1.0) + V * 1e-3);
  ${o} world = frame.camera_pos.xyz + o0;
  ${l} fv = 1.0 - clamp(dot(N, V), 0.0, 1.0);
  ${l} F = 0.02 + 0.98 * fv * fv * fv * fv * fv;
  ${e?"let vp":"mat4 vp"} = frame.view_proj;
  ${l} d0 = max(${y("li_scene",`${s}(q)`)}.a - w0, 0.0);
  ${o} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${a} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${n} seen = li_under(clamp(q + off * ${d} * vec2(0.5, ${e?"-0.5":"0.5"}), ${E(e)}(0.5), ${d} - 0.5), w0);
  ${o} past = exp(-m.rgb) * (1.0 - F);
  ${o} lit = pbr_light(world, N, N, V, ${R(e)}(0.0), ${R(e)}(0.02), 0.08, 1.0, ${R(e)}(0.0));
  ${o} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${O(e)}`;return e?`${v}struct LiFrag { @location(0) c: vec4<f32>,${r>0?` @location(${r}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${q}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${r>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${v}void main() {${q}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${r>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},ie=e=>ae(!1,e),w="liquid-scene",h="liquid-a",A="liquid-b",le={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},oe=class{constructor(e,r,l,i){this.g=e,this.nodes=r,this.ready=l,this.report=i}#e=[];#t=[];u=new Float32Array(8);#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}simulate(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].simulate(e)}draw(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].draw(e)}frame(e,r){let l=this.#e,i=e.u32,a=0,o=1/0,n=0;for(let u=0;u<l.length;u++){let v=l[u],F=v.scan();this.#t[u]=F,F!==0&&(a+=F,o=Math.min(o,v.near),n=Math.max(n,v.smooth))}(this.#r===null||this.#r.buffer!==i.buffer)&&(this.#r=new Float32Array(i.buffer));let s=this.#r,p=e.base+i[X(e.desc,80)]+0>>>2,m=a>0&&(r||s[p+3]===0&&s[p+7]===0&&s[p+11]===0),d=a>0&&!m&&this.ready();if(d!==this.#a&&this.#l(d),(d!==this.#a||m!==this.#i)&&(this.#i=m,this.report(d,m)),!d)return;let y=Math.sqrt(s[p+1]*s[p+1]+s[p+5]*s[p+5]+s[p+9]*s[p+9]);for(let u=0;u<l.length;u++)l[u].near=o;this.u[0]=o,this.u[1]=n*y,this.u[2]=n}round(e,r){this.u[1]=e<2?r:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(h),e[5]=this.g.rectH(h),e[1]=e[1]*e[5]*.5/6}#l(e){let r=this.g;if(this.#a=e,this.report(e,!1),!e){for(let a of this.nodes)r.removePass(a.name);for(let a of[w,h,A])r.dropTarget(a);return}for(let a of[w,h,A])r.declareTarget(a,le);let l=-1;for(let a of["main","decals-end","ssao-apply","ssr-apply","water"])l=Math.max(l,r.passIndex(a));let i=r.passes[l+1]?.name;for(let a of this.nodes)r.addPass(a,i)}},b=27,j=29;function ce(e,r,l){let i=e.gl,a=e.st,o=e.graph,n=null,s=[],p=null,m=null,d=!0,y=t=>console.error("[weft/render-liquid] program",t),u=(t,c,k)=>{let _=i.getUniformBlockIndex(t,c);_!==i.INVALID_INDEX&&i.uniformBlockBinding(t,_,k)},v=(t,c,k,_=b+1)=>{u(t,"Frame",0),a.useProgram(t);let D=i.getUniformLocation(t,c),C=i.getUniformLocation(t,k);return D&&i.uniform1i(D,b),C&&i.uniform1i(C,_),{p:t,li:i.getUniformLocation(t,"u_li"),rect:i.getUniformLocation(t,"u_rect")}},F=(t,c)=>{s[t]=null;let k=n.source(re,ie(r),c);return e.compileAsync([[te().replace("GLSL_STRUCTS",e.structs),r>0?k.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):k]]).then(([_])=>{n.program(_),u(_,"Draw",1),u(_,"Lighting",2),s[t]=v(_,"t_li","t_li_scene",j)}).catch(y)},L=()=>n===null?!1:(s[e.mode]===void 0&&F(e.mode,e.main.hdr),d&&(d=!1,e.compileAsync([[I,W().replace("GLSL_STRUCTS",e.structs)],[I,K()]]).then(([t,c])=>{p=v(t,"t_color","t_depth"),m=v(c,"t_li","")}).catch(y)),!!s[e.mode]&&p!==null&&m!==null),g=(t,c)=>{i.activeTexture(i.TEXTURE0+t),i.bindTexture(i.TEXTURE_2D,o.texture(c)),i.activeTexture(i.TEXTURE0)},z=t=>{a.useProgram(t.p),a.bindVertexArray(e.emptyVao),a.cull(!1),a.bindRange(0,e.frame.ring,0,256);let c=x.u;t.li&&i.uniform4f(t.li,c[0],c[1],c[2],c[3]),t.rect&&i.uniform2f(t.rect,c[4],c[5])},q={name:w,reads:["main-out","depth-copy"],writes:[w],run(t){x.sizes(),z(p),a.depth(!1),a.blend(!1),g(b,"main-out"),g(b+1,"depth-copy"),t.drawArrays(t.TRIANGLES,0,3)}},f=new Float32Array([0,0,0,Y]),$={name:"liquid-splat",reads:[w,"depth"],writes:[h],run(t){x.simulate(),t.clearBufferfv(t.COLOR,0,f),g(b,w),a.bindRange(0,e.frame.ring,0,256),a.depth(!1),a.cull(!1),a.blend(!0),t.blendEquationSeparate(t.FUNC_ADD,t.MAX),t.blendFunc(t.ONE,t.ONE),x.draw(),t.blendEquation(t.FUNC_ADD),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)}},T=0,N=t=>({name:`liquid-blur-${t}`,reads:[(t&1)===0?h:A],writes:[(t&1)===0?A:h],run(c){t===0&&(T=x.u[1]),x.round(t,T),z(m),a.depth(!1),a.blend(!1),g(b,(t&1)===0?h:A),c.drawArrays(c.TRIANGLES,0,3)}}),U=r>0?["main-color","depth","out:velocity"]:["main-color","depth"],P={name:"liquid",reads:[...U,h,w],writes:U,run(t,c){c.passes[c.passIndex("probes")]?.run(t,c),z(s[e.mode]),a.bindRange(1,e.frame.ring,0,32),a.bindRange(2,e.frame.ring,M,512),a.depth(!0),a.depthFunc(t.GREATER),a.depthMask(!0),a.blend(!0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),g(b,h),g(j,w),t.drawArrays(t.TRIANGLES,0,3),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)}},x=new oe(o,[q,$,N(0),N(1),N(2),N(3),P],L,l);return{ext:{splat:Z,program(t){let c=i.getUniformLocation(t,"t_li_scene");a.useProgram(t),c&&i.uniform1i(c,b)},attach(t){x.attach(t)}},frame:(t,c)=>x.frame(t,c),lit(t){n=t}}}function fe(e){let r=e.render.seam,l=e.render.ext;if(!r||!l||l.liquid)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let i=(s,p)=>e.report?.("render-liquid",{active:s,off:p}),a=l.taa?.velocity??0,o=r.kind==="webgpu"?null(r,a,i):ce(r,a,i);l.liquid=o.ext;let n=l.water;l.water={lit(s){n?.lit(s),o.lit(s)},frame(s,p){n?.frame(s,p),o.frame(s,p||!r.main.hdr)}},l.post??={want(){},flags(){l.water.frame(r.frame,!0)}},i(!1,!1)}export{fe as installWorker};
