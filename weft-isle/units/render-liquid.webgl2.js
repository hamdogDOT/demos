var W=256,G=1024;var Z=48,K=256,me=1<<20,Q=(e,r)=>e+r>>>2,de=G*32,fe=G*4,ue=K*Z,q="-60000.0",R=e=>e?"vec3<f32>":"vec3",D=e=>e?"vec2<f32>":"vec2",H=e=>{let r=e?"let":"vec4",o=e?"let":"float";return`${r} r2 = vec4(vp[0].z, vp[1].z, vp[2].z, vp[3].z);
  ${r} r3 = vec4(vp[0].w, vp[1].w, vp[2].w, vp[3].w);
  ${o} al = dot(r2.xyz, r3.xyz) / dot(r3.xyz, r3.xyz);
  ${o} be = r2.w - al * r3.w;`},J=Number(q),Y=`uniform float u_li_k;
uniform highp sampler2D t_li_scene;
vec4 liquid_splat(vec2 at, vec2 uv, vec3 opt, vec2 ball) {
  float r2 = dot(uv, uv);
  float h = ball.y * sqrt(max(1.0 - r2, 0.0));
  float w = ball.x - h;
  float on = step(r2, 1.0) * step(0.01, w) * step(w, texelFetch(t_li_scene, ivec2(at), 0).a);
  return vec4(opt * (2.0 * h * on), on > 0.5 ? u_li_k - w : ${q});
}`,O=`#version 300 es
void main() { gl_Position = vec4(float(gl_VertexID & 1) * 4.0 - 1.0, float(gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,ee=()=>`#version 300 es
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
}`,te=e=>{let r=e?"let":"float",o=e?"var":"float",i=e?"vec2<i32>":"ivec2",a=e?"let":"vec4",l=e?"let":"ivec2",n=e?"li.v":"u_li";return`
  ${l} p = ${i}(${e?"at.xy":"gl_FragCoord.xy"});
  ${l} e = ${e?"vec2<i32>(li.rect.xy)":"ivec2(u_rect)"} - 1;
  ${a} c = T(p);
  ${r} gap = clamp(${n}.y / max(${n}.x - c.a, 0.05), 1.0, 4.0);
  ${e?"var sum":"vec3 sum"} = min(c.rgb, ${e?"vec3<f32>":"vec3"}(1e3));
  ${o} za = c.a;
  ${o} kc = 1.0;
  ${o} kz = 1.0;
  for (${e?"var j = 1":"int j = 1"}; j <= 6; j++) {
    ${r} s = ${e?"f32":"float"}(j);
    ${l} o = ${i}(${D(e)}(1.0 - ${n}.w, ${n}.w) * floor(s * gap + 0.5));
    ${r} g = exp(s * s * ${(-2/36).toFixed(5)});
    ${a} a = T(clamp(p + o, ${i}(0), e));
    ${a} b = T(clamp(p - o, ${i}(0), e));
    sum += min(a.rgb + b.rgb, ${e?"vec3<f32>":"vec3"}(1e3)) * g; // no infinity from an overfull half float
    kc += 2.0 * g;
    ${r} gz = g * step(max(a.a, b.a), c.a + 2.0 * ${n}.z);
    za += (max(a.a, c.a - ${n}.z) + max(b.a, c.a - ${n}.z)) * gz;
    kz += 2.0 * gz;
  }
  ${e?"return":"o_c ="} vec4(sum / kc, mix(c.a, za / kz, step(${q}, c.a - 1.0)));`},re=()=>`#version 300 es
precision highp float;
precision highp int;
uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
out vec4 o_c;
#define T(p) texelFetch(t_li, p, 0)
void main() {${te(!1)}
}`,ae=e=>{let r=e?"let":"vec3";return`${r} rx = vec3(vp[0].x, vp[1].x, vp[2].x);
  ${r} ry = vec3(vp[0].y, vp[1].y, vp[2].y);
  ${r} rw = vec3(vp[0].w, vp[1].w, vp[2].w);
  ${e?"let":"float"} det = dot(rx, cross(ry, rw));`},ie="(cross(ry, rw) * q.x + cross(rw, rx) * q.y + cross(rx, ry)) / det",oe=()=>`#version 300 es
precision highp float;
precision highp int;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
out vec3 v_ray;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 4.0 - 1.0;
  mat4 vp = frame.view_proj;
  ${ae(!1)}
  v_ray = ${ie};
  gl_Position = vec4(q, 0.0, 1.0);
}`,le=`uniform vec4 u_li;
uniform vec2 u_rect;
uniform highp sampler2D t_li;
uniform highp sampler2D t_li_scene;
in vec3 v_ray;
`,ce=(e,r)=>{let o=e?"let":"float",i=e?"var":"float",a=e?"let":"vec2",l=e?"let":"vec3",n=e?"let":"vec4",s=e?"vec2<i32>":"ivec2",p=e?"let":"ivec2",g=e?"li.v":"u_li",d=e?"li.rect.xy":"u_rect",y=(f,v)=>e?`textureLoad(${f==="li"?"li_tex":f}, ${v}, 0)`:`texelFetch(t_${f}, ${v}, 0)`,m=(f,v,T)=>`
  ${a} f = q - 0.5;
  ${a} c = floor(f);
  ${a} t = f - c;
  ${e?"var sum = vec4(0.0)":"vec4 sum = vec4(0.0)"};
  ${i} k = 0.0;
  for (${e?"var j = 0":"int j = 0"}; j < 4; j++) {
    ${a} o = ${e?"vec2(f32(j & 1), f32(j >> 1u))":"vec2(float(j & 1), float(j >> 1))"};
    ${n} s = ${y(f,`${s}(clamp(c + o, ${D(e)}(0.0), ${d} - 1.0))`)};
    ${a} g = mix(1.0 - t, t, o);
    ${o} g1 = g.x * g.y * ${v};${T}
    sum += s * g1;
    k += g1;
  }`,_=`${e?"fn li_read(q: vec2<f32>, cover: ptr<function, f32>) -> vec4<f32>":"vec4 li_read(vec2 q, out float cover)"} {${m("li",`step(${q}, s.a - 1.0)`,"")}
  ${e?"*cover":"cover"} = k;
  ${n} m = sum / max(k, 1e-5);
  return vec4(m.rgb, ${g}.x - m.a);
}
${e?"fn li_under(q: vec2<f32>, w0: f32) -> vec4<f32>":"vec4 li_under(vec2 q, float w0)"} {${m("li_scene","(1e-4 + step(w0, s.a))","")}
  return sum / k;
}
${e?"fn li_near(a: vec3<f32>, b: vec3<f32>, ka: f32, kb: f32) -> vec3<f32>":"vec3 li_near(vec3 a, vec3 b, float ka, float kb)"} {
  ${o} da = dot(a, a) + 1e-9 + 1e6 * step(ka, 0.01);
  ${o} db = dot(b, b) + 1e-9 + 1e6 * step(kb, 0.01);
  return (a * db * db + b * da * da) / (da * da + db * db);
}
`,x=[["r","2.0, 0.0"],["l","-2.0, 0.0"],["d","0.0, 2.0"],["u","0.0, -2.0"]],F=e?"i.ray":"v_ray",N=e?"i.pos.xy":"gl_FragCoord.xy",k=e?"&":"",$=`
  ${a} q = ${N} * 0.5;
  ${l} rdx = ${e?"dpdx":"dFdx"}(${F}) * 4.0;
  ${l} rdy = ${e?"dpdy":"dFdy"}(${F}) * 4.0;
  ${i} cover = 0.0;
  ${n} m = li_read(q, ${k}cover);
  ${o} w0 = max(m.w, 0.01);
  if (cover < 0.05) { discard; }
  ${l} o0 = ${F} * w0;
${x.map(([f,v])=>`  ${i} k${f} = 0.0;
  ${l} o${f} = (${F} ${v.includes("-")?"-":"+"} ${v.includes("0.0, ")?"rdy":"rdx"}) * li_read(q + vec2(${v}), ${k}k${f}).w;`).join(`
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
  ${o} d0 = max(${y("li_scene",`${s}(q)`)}.a - w0, 0.0);
  ${l} bend = (N - V * dot(N, V)) * (-0.25 * min(d0, 1.0) / w0);
  ${a} off = vec2(dot(vec3(vp[0].x, vp[1].x, vp[2].x), bend), dot(vec3(vp[0].y, vp[1].y, vp[2].y), bend));
  ${n} seen = li_under(clamp(q + off * ${d} * vec2(0.5, ${e?"-0.5":"0.5"}), ${D(e)}(0.5), ${d} - 0.5), w0);
  ${l} past = exp(-m.rgb) * (1.0 - F);
  ${l} lit = pbr_light(world, N, N, V, ${R(e)}(0.0), ${R(e)}(0.02), 0.08, 1.0, ${R(e)}(0.0));
  ${l} own = mix(lit * lighting.exposure_flags.x, frame.fog_color.rgb * (1.0 - past), fog_share(world));
  ${H(e)}`;return e?`${_}struct LiFrag { @location(0) c: vec4<f32>,${r>0?` @location(${r}) vel: vec4<f32>,`:""} @builtin(frag_depth) d: f32 }
@fragment
fn fs_liquid(i: LiOut) -> LiFrag {${$}
  return LiFrag(vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover)), ${r>0?"vec4(0.0), ":""}clamp(al + be / w0, 0.0, 1.0));
}
`:`${_}void main() {${$}
  o = vec4(own + seen.rgb * past, smoothstep(0.05, 0.6, cover));${r>0?`
  o_vel = vec4(0.0, 0.0, 0.0, 1.0);`:""}
  gl_FragDepth = clamp(al + be / w0, 0.0, 1.0);
}`},se=e=>ce(!1,e),L="liquid-scene",h="liquid-a",S="liquid-b",E={format:"rgba16f",sampled:!0,dynamic:!0,scale:.5},ne=class{constructor(e,r,o,i){this.g=e,this.nodes=r,this.ready=o,this.report=i}#e=[];#t=[];u=new Float32Array(8);targets=[[L,E],[h,E],[S,E]];#a=!1;#i=!1;#r=null;attach(e){this.#e.push(e),this.#t.push(0)}foam(e,r,o){this.nodes.splice(-1,0,e),this.targets.push([r,o])}simulate(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].simulate(e)}draw(e){for(let r=0;r<this.#e.length;r++)this.#t[r]>0&&this.#e[r].draw(e)}frame(e,r){let o=this.#e,i=e.u32,a=0,l=1/0,n=0;for(let m=0;m<o.length;m++){let _=o[m],x=_.scan();this.#t[m]=x,x!==0&&(a+=x,l=Math.min(l,_.near),n=Math.max(n,_.smooth))}(this.#r===null||this.#r.buffer!==i.buffer)&&(this.#r=new Float32Array(i.buffer));let s=this.#r,p=e.base+i[Q(e.desc,80)]+0>>>2,g=a>0&&(r||s[p+3]===0&&s[p+7]===0&&s[p+11]===0),d=a>0&&!g&&this.ready();if(d!==this.#a&&this.#o(d),(d!==this.#a||g!==this.#i)&&(this.#i=g,this.report(d,g)),!d)return;let y=Math.sqrt(s[p+1]*s[p+1]+s[p+5]*s[p+5]+s[p+9]*s[p+9]);for(let m=0;m<o.length;m++)o[m].near=l;this.u[0]=l,this.u[1]=n*y,this.u[2]=n}round(e,r){this.u[1]=e<2?r:0,this.u[3]=e&1}sizes(){let e=this.u;e[4]=this.g.rectW(h),e[5]=this.g.rectH(h),e[1]=e[1]*e[5]*.5/6}#o(e){let r=this.g;if(this.#a=e,this.report(e,!1),!e){for(let a of this.nodes)r.removePass(a.name);for(let[a]of this.targets)r.dropTarget(a);return}for(let[a,l]of this.targets)r.declareTarget(a,l);let o=-1;for(let a of["main","decals-end","ssao-apply","ssr-apply","water"])o=Math.max(o,r.passIndex(a));let i=r.passes[o+1]?.name;for(let a of this.nodes)r.addPass(a,i)}},w=27,P=29,M=30;function pe(e,r,o){let i=e.gl,a=e.st,l=e.graph,n=null,s=[],p="",g=t=>t,d=null,y=null,m=!0,_=t=>console.error("[weft/render-liquid] program",t),x=(t,c,z)=>{let u=i.getUniformBlockIndex(t,c);u!==i.INVALID_INDEX&&i.uniformBlockBinding(t,u,z)},F=(t,c,z,u=w+1)=>{x(t,"Frame",0),a.useProgram(t);let j=i.getUniformLocation(t,c),V=i.getUniformLocation(t,z);return j&&i.uniform1i(j,w),V&&i.uniform1i(V,u),{p:t,li:i.getUniformLocation(t,"u_li"),rect:i.getUniformLocation(t,"u_rect")}},N=(t,c)=>{s[t]=null;let z=g(n.source(le,se(r),c));return e.compileAsync([[oe().replace("GLSL_STRUCTS",e.structs),r>0?z.replace("out vec4 o;",`layout(location = 0) out vec4 o;
layout(location = 1) out vec4 o_vel;`):z]]).then(([u])=>{n.program(u),x(u,"Draw",1),x(u,"Lighting",2),s[t]=F(u,"t_li","t_li_scene",P),p&&i.uniform1i(i.getUniformLocation(u,"t_li_foam"),M)}).catch(_)},k=()=>n===null?!1:(s[e.mode]===void 0&&N(e.mode,e.main.hdr),m&&(m=!1,e.compileAsync([[O,ee().replace("GLSL_STRUCTS",e.structs)],[O,re()]]).then(([t,c])=>{d=F(t,"t_color","t_depth"),y=F(c,"t_li","")}).catch(_)),!!s[e.mode]&&d!==null&&y!==null),$=(t,c)=>{i.activeTexture(i.TEXTURE0+t),i.bindTexture(i.TEXTURE_2D,l.texture(c)),i.activeTexture(i.TEXTURE0)},f=t=>{a.useProgram(t.p),a.bindVertexArray(e.emptyVao),a.cull(!1),a.bindRange(0,e.frame.ring,0,256);let c=b.u;t.li&&i.uniform4f(t.li,c[0],c[1],c[2],c[3]),t.rect&&i.uniform2f(t.rect,c[4],c[5])},v={name:L,reads:["main-out","depth-copy"],writes:[L],run(t){b.sizes(),f(d),a.depth(!1),a.blend(!1),$(w,"main-out"),$(w+1,"depth-copy"),t.drawArrays(t.TRIANGLES,0,3)}},T=new Float32Array([0,0,0,J]),X={name:"liquid-splat",reads:[L,"depth"],writes:[h],run(t){b.simulate(),t.clearBufferfv(t.COLOR,0,T),$(w,L),a.bindRange(0,e.frame.ring,0,256),a.depth(!1),a.cull(!1),a.blend(!0),t.blendEquationSeparate(t.FUNC_ADD,t.MAX),t.blendFunc(t.ONE,t.ONE),b.draw(),t.blendEquation(t.FUNC_ADD),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)}},U=0,A=t=>({name:`liquid-blur-${t}`,reads:[(t&1)===0?h:S],writes:[(t&1)===0?S:h],run(c){t===0&&(U=b.u[1]),b.round(t,U),f(y),a.depth(!1),a.blend(!1),$(w,(t&1)===0?h:S),c.drawArrays(c.TRIANGLES,0,3)}}),C=r>0?["main-color","depth","out:velocity"]:["main-color","depth"],I=[...C,h,L],B={name:"liquid",reads:I,writes:C,run(t,c){c.passes[c.passIndex("probes")]?.run(t,c),f(s[e.mode]),a.bindRange(1,e.frame.ring,0,32),a.bindRange(2,e.frame.ring,W,512),a.depth(!0),a.depthFunc(t.GREATER),a.depthMask(!0),a.blend(!0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ZERO,t.ONE),$(w,h),$(P,L),p&&$(M,p),t.drawArrays(t.TRIANGLES,0,3),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)}},b=new ne(l,[v,X,A(0),A(1),A(2),A(3),B],k,o);return{ext:{splat:Y,program(t){let c=i.getUniformLocation(t,"t_li_scene");a.useProgram(t),c&&i.uniform1i(c,w)},attach(t){b.attach(t)},foam(t,c,z,u){b.foam(t,c,z),I.push(p=c),g=u},surface(){$(w,h)}},frame:(t,c)=>b.frame(t,c),lit(t){n=t}}}function $e(e){let r=e.render.seam,o=e.render.ext;if(!r||!o||o.liquid)return;r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let i=(s,p)=>e.report?.("render-liquid",{active:s,off:p}),a=o.taa?.velocity??0,l=r.kind==="webgpu"?null(r,a,i):pe(r,a,i);o.liquid=l.ext;let n=o.water;o.water={lit(s){n?.lit(s),l.lit(s)},frame(s,p){n?.frame(s,p),l.frame(s,p||!r.main.hdr)}},o.post??={want(){},flags(){o.water.frame(r.frame,!0)}},i(!1,!1)}export{$e as installWorker};
