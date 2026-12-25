var g=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 u[4];
layout(location = 0) out vec4 o0;
ivec2 lim(sampler2D t) { return textureSize(t, 0) - 1; }
`,X=`#version 300 es
void main() { gl_Position = vec4(vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0, 0.0, 1.0); }`,$=o=>`
uniform sampler2D t_in;
uniform sampler2D t_coc;
vec3 picture(vec2 p) {
  vec3 c = textureLod(t_in, min(p / u[1].zw * u[2].xy, u[2].zw), 0.0).rgb;
  return mix(vec3(0.0), min(c, vec3(${o})), greaterThanEqual(c, vec3(0.0)));
}
`,z=`
layout(location = 1) out vec4 o1;
const mat2 TURN = mat2(-0.7373688, -0.6754903, 0.6754903, -0.7373688);
`,q=o=>[`${g}
uniform sampler2D t_depth;
${o?"uniform sampler2D t_was;":""}
vec2 coc(ivec2 p) {
  float r = clamp(u[0].x - u[0].y * texelFetch(t_depth, clamp(p, ivec2(0), ivec2(u[1].xy) - 1), 0).r, -u[0].z, u[0].z);
  return vec2(r, smoothstep(0.5, 1.5, abs(r)));
}
void main() {
  ivec2 q = ivec2(floor((gl_FragCoord.xy / u[1].zw + u[3].xy) * u[1].xy));
  vec2 now = coc(q);
  ${o?`vec2 lo = now;
  vec2 hi = now;
  for (int i = 0; i < 9; i++) {
    vec2 s = coc(q + ivec2(i % 3, i / 3) - 1);
    lo = min(lo, s);
    hi = max(hi, s);
  }
  vec3 was = texelFetch(t_was, ivec2(gl_FragCoord.xy), 0).xyz;
  vec2 m = mix(now, clamp(was.zy, lo, hi), u[0].w);
  float t = mix(m.x, clamp(was.x, lo.x, hi.x), u[0].w * 0.5);
  float n = now.x;
  for (int i = 0; i < 9; i++) {
    float s = coc(q + ivec2(i % 3, i / 3) - 1).x;
    n = mix(n, s, float(abs(s - t) < abs(n - t)));
  }
  float near = 1.0 + 0.1 * abs(n);
  o0 = vec4(clamp(m.x, n - near, n + near), m.y, m.x, 1.0);`:"o0 = vec4(now, 0.0, 1.0);"}
}`,`${g}${$("1024.0")}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2;
  ivec2 e = lim(t_coc);
  vec2 m = vec2(1e9, 0.0);
  for (int i = 0; i < 4; i++) {
    vec2 s = texelFetch(t_coc, min(p + ivec2(i & 1, i >> 1), e), 0).xy;
    m = mix(m, s, bvec2(s.x < m.x));
  }
  vec4 c = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 q = min(p + ivec2(i & 1, i >> 1), e);
    vec3 x = picture(vec2(q) + 0.5);
    c += vec4(x, 1.0) * max(1.0 - abs(texelFetch(t_coc, q, 0).x - m.x) / (1.0 + 0.25 * abs(m.x)), 0.0) / (1.0 + max(x.r, max(x.g, x.b)));
  }
  o0 = vec4(c.rgb / c.a, m.x * m.y * 0.4825);
}`,`${g}
uniform sampler2D t_half;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 8;
  ivec2 e = lim(t_half);
  float r = 0.0;
  for (int i = 0; i < 64; i++) r = max(r, -texelFetch(t_half, min(p + ivec2(i & 7, i >> 3), e), 0).a);
  o0 = vec4(r, 0.0, 0.0, 1.0);
}`,`${g}
uniform sampler2D t_tile;
void main() {
  ivec2 e = lim(t_tile);
  float r = 0.0;
  for (int i = 0; i < 81; i++) {
    ivec2 o = ivec2(i % 9, i / 9) - 4;
    float s = texelFetch(t_tile, clamp(ivec2(gl_FragCoord.xy) + o, ivec2(0), e), 0).r;
    r = max(r, s * step(length(vec2(max(abs(o) - 1, ivec2(0)))) * 8.0, s));
  }
  o0 = vec4(r, 0.0, 0.0, 1.0);
}`,`${g}${z}
uniform sampler2D t_half;
uniform sampler2D t_reach;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 e = lim(t_half);
  vec4 own = texelFetch(t_half, p, 0);
  float near = clamp(-own.a * 2.0, 0.0, 1.0);
  float rf = texelFetch(t_reach, p / 8, 0).r + 0.5;
  float rb = max(max(own.a, 0.0) + 0.5, rf * near);
  vec4 bg = vec4(own.rgb, 1.0) * 1e-3;
  vec4 fg = vec4(own.rgb, 1.0) * near * rf * rf / max(own.a * own.a, 0.25);
  float seen = 0.0;
  vec2 dir = vec2(1.0, 0.0);
  for (int i = 0; i < 48; i++) {
    vec2 o = dir * sqrt((float(i) + 0.5) / 48.0);
    dir = TURN * dir;
    vec2 ob = floor(o * rb + 0.5);
    vec4 b = texelFetch(t_half, clamp(p + ivec2(ob), ivec2(0), e), 0);
    bg += vec4(b.rgb, 1.0) * clamp(mix(b.a - length(ob) + 0.5, 1.0 + b.a * 2.0, near), 0.0, 1.0) * mix(rb * rb / max(b.a * b.a, 1.0), 1.0, near);
    vec2 og = floor(o * rf + 0.5);
    vec4 f = texelFetch(t_half, clamp(p + ivec2(og), ivec2(0), e), 0);
    float a = clamp(-f.a * 2.0, 0.0, 1.0);
    fg += vec4(f.rgb, 1.0) * a * clamp(-f.a - length(og) + 0.5, 0.0, 1.0) * rf * rf / max(f.a * f.a, 0.25);
    seen += 1.0 - a;
  }
  o0 = vec4(bg.rgb / bg.a, own.a);
  o1 = fg / max(fg.a + seen, 1e-3);
}`,`${g}${z}
uniform sampler2D t_bg;
uniform sampler2D t_fg;
uniform sampler2D t_reach;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 e = lim(t_bg);
  vec4 own = texelFetch(t_bg, p, 0);
  float near = clamp(-own.a * 2.0, 0.0, 1.0);
  float rf = texelFetch(t_reach, p / 8, 0).r * 0.27;
  float rb = max(max(own.a, 0.0) * 0.27, rf * near);
  vec4 bg = vec4(own.rgb, 1.0);
  vec4 fg = texelFetch(t_fg, p, 0);
  vec2 dir = vec2(1.0, 0.0);
  for (int i = 0; i < 12; i++) {
    vec2 o = dir * sqrt((float(i) + 0.5) / 12.0);
    dir = TURN * dir;
    vec2 ob = floor(o * rb + 0.5);
    vec4 b = texelFetch(t_bg, clamp(p + ivec2(ob), ivec2(0), e), 0);
    bg += vec4(b.rgb, 1.0) * clamp(mix(b.a - length(ob) + 0.5, 1.0, near), 0.0, 1.0);
    fg += texelFetch(t_fg, clamp(p + ivec2(floor(o * rf + 0.5)), ivec2(0), e), 0);
  }
  o0 = vec4(bg.rgb / bg.a, own.a);
  o1 = fg / 13.0;
}`,`${g}${$("64512.0")}
uniform sampler2D t_bg;
uniform sampler2D t_fg;
void main() {
  vec2 r = texelFetch(t_coc, ivec2(gl_FragCoord.xy), 0).xy;
  float own = r.x * r.y * 0.4825;
  vec2 h = gl_FragCoord.xy * 0.5 - 0.5;
  ivec2 e = lim(t_bg);
  vec4 bg = vec4(0.0);
  vec4 fg = vec4(0.0);
  for (int i = 0; i < 4; i++) {
    ivec2 o = ivec2(i & 1, i >> 1);
    ivec2 q = clamp(ivec2(floor(h)) + o, ivec2(0), e);
    vec2 f = mix(1.0 - fract(h), fract(h), vec2(o));
    vec4 b = texelFetch(t_bg, q, 0);
    bg += vec4(b.rgb, 1.0) * f.x * f.y * (max(1.0 - abs(b.a - own) / (1.0 + 0.25 * abs(own)), 0.0) + 1e-3);
    fg += texelFetch(t_fg, q, 0) * f.x * f.y;
  }
  o0 = vec4(mix(picture(gl_FragCoord.xy), bg.rgb / bg.a, r.y) * (1.0 - fg.a) + fg.rgb, 1.0);
}`],N=1024;var A=48,L=256,O=1<<20,T=(o,e)=>o+e>>>2,S=N*32,j=N*4,B=L*A,R=22,k=16,y=16,P=64,Y=0,I=[["dof-coc",["depth"],["dof-coc"]],["dof-half",["dof-coc","dof-in"],["dof-half"]],["dof-tile",["dof-half"],["dof-tile"]],["dof-reach",["dof-tile"],["dof-reach"]],["dof-gather",["dof-half","dof-reach"],["dof-bg","dof-fg"]],["dof-fill",["dof-bg","dof-fg","dof-reach"],["dof-bg2","dof-fg2"]],["dof",["dof-in","dof-coc","dof-bg2","dof-fg2"],["dof"]]],x={format:"rgba16f",sampled:!0,scale:1/2},E={format:"r32f",sampled:!0,scale:1/16},U=[["dof-half",x],["dof-tile",E],["dof-reach",E],["dof-bg",x],["dof-fg",x],["dof-bg2",x],["dof-fg2",x]],W=class{constructor(o,e,r,t,i){this.g=o,this.nodes=e,this.up=r,this.ready=t,this.report=i}u=new Float32Array(k);steady=!1;#e=!1;#t=-1;#r=!1;#o=null;frame(o,e,r){let t=e?-1:H(o);if(t>=0&&!r&&!this.#r&&(this.#r=!0,console.warn("[weft/render-dof] no float render targets: no depth of field")),!(t>=0&&r&&this.#i(o,t)&&this.ready())){this.#e&&this.#a();return}let i=this.g;if(this.#e&&i.version===this.#t)return;let a=i.resolve("post-in");a!=="dof"&&i.alias("dof-in",a);let c=i.resolve("dof-in")==="taa",d=this.#e;if(!d||c!==this.steady){this.steady=c;let s={format:"rgba16f",sampled:!0};i.declareTarget("dof-coc",c?{...s,history:!0}:s)}if(!d){this.#e=!0;for(let[f,m]of U)i.declareTarget(f,m);i.declareTarget("dof",{format:i.desc("main-out").format,sampled:!0,filter:"linear"});let s=i.passes.find(f=>f.name==="exposure-lum"||f.name==="bloom-down0"||f.name==="post")?.name;for(let f of this.nodes)i.addPass(f,s);this.report(!0)}a!=="dof"&&i.alias("post-in","dof"),this.#t=i.version}sizes(o){let e=this.u,r=this.g,t=r.height("canvas"),i=r.width("dof-in"),a=r.height("dof-in"),c=r.rectW("dof-in"),d=r.rectH("dof-in"),s=Math.min(e[2]*t,P);e[0]=e[0]*t,e[1]=e[1]*t,e[2]=s,e[3]=this.steady&&o?.95:0,e[4]=r.rectW("depth"),e[5]=r.rectH("depth"),e[6]=r.width("canvas"),e[7]=t,e[8]=c/i,e[9]=d/a,e[10]=(c-.5)/i,e[11]=(d-.5)/a}#i(o,e){let r=o.u32;(this.#o===null||this.#o.buffer!==r.buffer)&&(this.#o=new Float32Array(r.buffer));let t=this.#o,i=o.base+r[T(o.desc,80)]>>>2,a=i+Y,c=this.u;if(t[a+3]===0&&t[a+7]===0&&t[a+11]===0)return!1;let d=t[e],s=t[e+1],f=Math.hypot(t[a+1],t[a+5],t[a+9]),m=s*f/(4*d);if(!(m>0&&m<1/0&&t[e+2]>0))return!1;c[0]=m,c[1]=m*d/t[a+14],c[2]=t[e+2];let l=(r[i+23]&8)!==0,n=i+48;return c[12]=l?t[n]*.5:0,c[13]=l?t[n+1]*.5*this.up:0,!0}#a(){let o=this.g;this.#e=!1,o.resolve("post-in")==="dof"&&o.alias("post-in",o.resolve("dof-in"));for(let e of this.nodes)o.removePass(e.name);for(let[e]of U)o.dropTarget(e);o.dropTarget("dof-coc"),o.dropTarget("dof"),this.report(!1)}};function H(o){let e=o.u32,r=e[T(o.desc,36)],t=o.base+e[T(o.desc,32)]>>>2;for(let i=0;i<r;i++){let a=t+i*4;if(e[a]===R)return e[a+3]<y?-1:e[a+2]>>>2}return-1}var _=27,C=[[["t_depth","depth-copy"]],[["t_in","dof-in"],["t_coc","dof-coc"]],[["t_half","dof-half"]],[["t_tile","dof-tile"]],[["t_half","dof-half"],["t_reach","dof-reach"]],[["t_bg","dof-bg"],["t_fg","dof-fg"],["t_reach","dof-reach"]],[["t_in","dof-in"],["t_coc","dof-coc"],["t_bg","dof-bg2"],["t_fg","dof-fg2"]]];function M(o,e){let r=o.gl,t=o.st,i=!1,a=!1,c=[],d=()=>(i||(i=!0,o.compileAsync([...q(!0),q(!1)[0]].map(l=>[X,l])).then(l=>{l.forEach((n,u)=>{t.useProgram(n),C[u%7].forEach(([v],h)=>r.uniform1i(r.getUniformLocation(n,v),_+h)),u===0&&r.uniform1i(r.getUniformLocation(n,"t_was"),_+1),c.push({p:n,u:r.getUniformLocation(n,"u")})}),a=!0},l=>console.error("[weft/render-dof] program",l))),a),s=(l,n)=>{r.activeTexture(r.TEXTURE0+l),r.bindTexture(r.TEXTURE_2D,n)},f=null,m=I.map(([l,n,u],v)=>({name:l,reads:v===0?["depth-copy"]:n,writes:u,run(h,w){let p=f,F=c[v===0&&!p.steady?7:v];v===0&&p.sizes(p.steady&&w.historyValid("dof-coc")),t.useProgram(F.p),F.u!==null&&h.uniform4fv(F.u,p.u),t.bindVertexArray(o.emptyVao),t.depth(!1),t.blend(!1),t.cull(!1);let D=C[v];for(let b=0;b<D.length;b++)s(_+b,w.texture(D[b][1]));v===0&&p.steady&&s(_+1,w.prevTexture("dof-coc")),h.activeTexture(h.TEXTURE0),h.drawArrays(h.TRIANGLES,0,3)}}));return f=new W(o.graph,m,1,d,e)}function K(o){let e=o.render.seam,r=o.render.ext;if(!e||!r)return;e.kind==="webgpu"?e.graph.declareTarget("depth",{format:e.depthTarget,sampled:!0,samples:e.main.samples}):e.graph.declareTarget("depth-copy",{format:e.depthTarget,sampled:!0,copyOf:"depth"});let t=a=>o.report?.("render-dof",{active:a}),i=e.kind==="webgpu"?null(e,t):M(e,t);r.dof={frame:(a,c)=>i.frame(a,c,e.main.hdr)},(r.targets??=[])[R]={cap:y,unit:y,dstUnit:y,block:1,upload(){}},t(!1)}export{K as installWorker};
