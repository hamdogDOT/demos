var pe={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},I={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},re=1024;var de=48,he=256,He=1<<20,M=(e,r)=>e+r>>>2,Ke=re*32,Ze=re*4,Ye=he*de,ae=(e,r,a)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${r}v = p - frame.camera_pos;
  ${e}L = length(v);
  ${e}s = frame.fog_params.w;
  ${e}len = L - s;
  if (len <= 0.0) { return 0.0; }
  ${e}k = frame.fog_params.y;
  ${e}y0 = frame.camera_pos.y + v.y * (s / L);
  ${e}h = k * v.y * (len / L);
  ${e}ca = clamp(k * (y0 - frame.fog_params.z), -80.0, 80.0);
  ${e}cb = clamp(k * (y0 - frame.fog_params.z) + h, -80.0, 80.0);
  ${e}shape = ${a("1.0","(1.0 - exp(ca - cb)) / h","abs(h) < 1e-4")};
  ${e}tau = frame.fog_params.x * len * exp(-ca) * shape;
  return min(1.0 - exp(-tau), frame.fog_color.w);
`,Je=`
fn fog_share(p: vec3<f32>) -> f32 {${ae("let ","let ",(e,r,a)=>`select(${r}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,me=`
float fog_share(vec3 p) {${ae("float ","vec3 ",(e,r,a)=>`${a} ? ${e} : ${r}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,xe={f1:"float",f2:"vec2",f3:"vec3",f4:"vec4",u1:"uint",u3:"uvec3",i1:"int"},W=e=>e.replace(/\b[fui]\d\b/g,r=>xe[r]),A="gas3d-half",se="gas3d-march",ge="gas3d-apply",ye=["main","decals-end","ssao-apply","ssr-apply","outline","water","liquid"],ve=4,be=2,we=.85,ze=.3,ie=23,oe=e=>`f1 deep(f2 q) { return u[4].w / max(dep(q) - u[3].w, 0.000000001); }
f3 ray(f2 q) {
  f2 n = (q / u[9].xy * 2.0 - 1.0) * f2(1.0, ${e?"1.0":"-1.0"});
  return u[3].xyz + u[4].xyz * n.x + u[5].xyz * n.y;
}
f2 full(f2 q) { return floor((floor(q) + 0.5) * u[9].xy / u[9].zw + 0.001); }
`,$e=`f4 place(f1 i) {
  f1 face = floor(i / 6.0);
  f1 k = i - 6.0 * face;
  f1 side = step(2.5, face);
  f1 axis = face - 3.0 * side;
  f2 q = f2(step(0.5, k) * step(k, 2.5) + step(3.5, k) * step(k, 4.5), step(1.5, k) * step(k, 2.5) + step(3.5, k));
  f2 t = mix(q.yx, q, side);
  f3 p = mix(mix(f3(side, t), f3(t.y, side, t.x), step(0.5, axis)), f3(t, side), step(1.5, axis));
  f4 at = f4(u[1].xyz + p * u[0].xyz * u[1].w, 1.0);
  return f4(dot(u[10], at), dot(u[11], at), dot(u[12], at), dot(u[13], at));
}
`,_e=e=>`f3 color(f1 x) {
  f1 at = clamp(x, 0.0, 1.0) * 7.0;
  i1 i = i1(min(at, 6.0));
  return mix(u[14 + i].rgb, u[15 + i].rgb, at - floor(min(at, 6.0)));
}
f4 walk(f2 px) {
  f2 q = full(px);
  f3 d = ray(q + 0.5);
  f3 o = (u[2].xyz - u[1].xyz) / u[1].w;
  f3 v = d / u[1].w;
  v += (1.0 - step(f3(0.000001), abs(v))) * 0.000001;
  f3 a = -o / v;
  f3 b = (u[0].xyz - o) / v;
  f3 lo = min(a, b);
  f3 hi = max(a, b);
  f1 first = max(max(lo.x, max(lo.y, lo.z)), 0.0);
  f1 last = min(min(hi.x, min(hi.y, hi.z)), deep(q));
  f1 part = length(u[0].xyz) / ${e}.0 / length(v);
  f1 metres = part * length(d);
  f1 t = first + part * fract(52.9829189 * fract(dot(px + u[2].w, f2(0.06711056, 0.00583715))));
  f3 sum = f3(0.0);
  f1 see = 1.0;
  for (i1 i = 0; i < ${e}; i++) {
    if (t >= last || see < 0.01) { break; }
    f3 p = o + v * t;
    f4 s = tap(p);
    f1 light = s.w;
    s *= smoothstep(0.0, 0.3, 1.0 - p.y / u[0].y);
    f1 hot = s.z * u[5].w;
    f1 past = exp(-s.x * u[0].w * metres);
    f1 cover = exp(-hot * ${be}.0 * metres);
    sum += see * ((1.0 - past) * (u[6].rgb * light + u[7].rgb) + color(hot) * smoothstep(0.05, 0.6, hot) * ${ve}.0 * metres);
    see *= past * cover;
    t += part;
  }
  f3 middle = u[1].xyz + 0.5 * u[0].xyz * u[1].w;
  return f4(mix(sum, frame.fog_color.rgb * (1.0 - see), fog_share(middle)), see);
}
`,Ee=`f4 over(f2 px) {
  f1 end = deep(floor(px));
  f2 p = px * u[9].zw / u[9].xy - 0.5;
  f2 f = fract(p);
  f4 sum = f4(0.0);
  f1 all = 0.0;
  for (i1 i = 0; i < 4; i++) {
    f2 at = f2(f1(i % 2), f1(i / 2));
    f2 h = clamp(floor(p) + at, f2(0.0), u[9].zw - 1.0);
    f2 g = mix(1.0 - f, f, at);
    f1 w = (g.x * g.y + 0.001) * (clamp(1.0 - abs(deep(full(h)) - end) / (0.05 * end + 0.05), 0.0, 1.0) + 0.001);
    sum += half_at(h) * w;
    all += w;
  }
  return sum / all;
}
`,G=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec4 u[${ie}];
`,fe=`uniform sampler2D t_depth;
out vec4 o_color;
float dep(vec2 q) { return texelFetch(t_depth, ivec2(min(q, u[9].xy - 1.0)), 0).r; }
`,Te=()=>`${G}${W($e)}void main() {
  gl_Position = place(float(gl_VertexID));
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
}`,Fe=e=>`${G}${fe}uniform sampler2D S;
uniform int tiles;
vec4 tap(vec3 p) {
  vec2 q = clamp(p.xy, vec2(0.5), u[0].xy - 0.5), size = vec2(textureSize(S, 0));
  float z = clamp(p.z - 0.5, 0.0, u[0].z - 1.0), f = floor(z);
  int a = int(f), b = int(min(f + 1.0, u[0].z - 1.0));
  return mix(textureLod(S, (q + vec2(a % tiles, a / tiles) * u[0].xy) / size, 0.0), textureLod(S, (q + vec2(b % tiles, b / tiles) * u[0].xy) / size, 0.0), z - f);
}
struct Fog { vec3 camera_pos; uint flags; vec4 fog_color; vec4 fog_params; };
Fog frame;
${me}${W(oe(!0)+_e(e))}
void main() { frame = Fog(u[2].xyz, uint(u[6].w), u[8], u[22]); o_color = walk(gl_FragCoord.xy); }`,Ae=()=>`${G}${fe}uniform sampler2D t_half;
vec4 half_at(vec2 q) { return texelFetch(t_half, ivec2(q), 0); }
${W(oe(!0)+Ee)}
void main() { o_color = over(gl_FragCoord.xy); }`;function Le(e,r,a,s,o){let t=r.base+r.u32[M(r.desc,80)]>>>2,i=t+0,p=t+16,u=f=>a[s+(f>>>2)],l=(f,y)=>a[i+4*y+f],m=0,g=1,d=3,x=(f,y,q)=>l(f,(q+1)%3)*l(y,(q+2)%3)-l(f,(q+2)%3)*l(y,(q+1)%3),w=l(m,0)*x(g,d,0)+l(m,1)*x(g,d,1)+l(m,2)*x(g,d,2),L=l(d,0)**2+l(d,1)**2+l(d,2)**2;if(!(Math.abs(w)>0)||!(L>1e-6))return!1;for(let f=0;f<3;f++)e[f]=o.dim[f],e[4+f]=u(0+4*f),e[8+f]=a[p+f],e[12+f]=x(m,g,f)/w,e[16+f]=x(g,d,f)/w,e[20+f]=x(d,m,f)/w;e[3]=o.n.density,e[7]=o.cell;let z=r.u32[t+23],O=(z&8)!==0;e[11]=O?r.u32[t+22]%8*5.588238:0;let R=(l(2,0)*l(d,0)+l(2,1)*l(d,1)+l(2,2)*l(d,2))/L;e[15]=R,e[19]=l(2,3)-R*l(d,3),e[23]=o.n.fire;let U=r.u32[M(r.desc,104)]===1,b=t+64,k=o.n.fire?ze:we,B=U?a[b+108]*k/Math.PI:k/4;for(let f=0;f<3;f++)e[24+f]=B*(U?a[b+4+f]*a[b+0+3]:1),e[28+f]=B*(U?Math.max(a[b+72+f],0):1);e[27]=z&1;let P=t+24,C=t+28;for(let f=0;f<4;f++)e[32+f]=e[27]?a[P+f]:0,e[88+f]=e[27]?a[C+f]:0;for(let f=0;f<4;f++)for(let y=0;y<4;y++)e[40+4*f+y]=l(f,y);for(let f=0;f<8;f++)for(let y=0;y<3;y++)e[56+4*f+y]=o.colors[3*f+y];return!0}var Re=class{constructor(e,r,a){this.g=e,this.nodes=r,this.report=a}#e=!1;#a=-1;frame(e){let r=this.g;if(!e){if(!this.#e)return;this.#e=!1;for(let o of this.nodes)r.removePass(o.name);r.dropTarget(A),this.report(!1);return}if(this.#e&&r.version===this.#a)return;this.#e||(r.declareTarget(A,{format:"rgba16f",sampled:!0,scale:.5,dynamic:!0}),this.report(!0));let a=-1,s=-1;if(r.passes.forEach((o,t)=>{o.name===se&&(s=t),ye.includes(o.name)&&(a=t)}),s<a||s<0){if(s>=0)for(let t of this.nodes)r.removePass(t.name);let o=r.passes[(s>=0?a-2:a)+1]?.name;for(let t of this.nodes)r.addPass(t,o)}this.#e=!0,this.#a=r.version}},Ue=class{constructor(e,r,a){this.u32=e,this.word=r,this.ids=a}bytes=0;#e=[];#a=0;#t=!1;add(e,r){(this.u32[this.word>>>2]&256)===0&&this.#s(r),this.#e.push({id:e,e:r}),this.#t=!0}remove(e){let r=this.#e.findIndex(a=>a.e===e);r>=0&&this.#e.splice(r,1),this.#o(e)}hold(e){if(!(e.held||e.failed))try{this.#s(e)}catch(r){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",r)}}#s(e){if(!e.held){try{e.fill()}catch(r){throw e.drop(),r}e.held=!0,this.bytes+=e.poolBytes}}#o(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#a&&!this.#t)return;this.#a=e,this.#t=!1;let r=e&255,a=this.ids>>>2,s=!1;for(let{id:o,e:t}of this.#e){let i=!1;for(let p=0;p<r;p++)this.u32[a+p]===o&&(i=!0);if(i)this.#o(t),t.failed=!1;else if(!t.held&&!t.failed){if(s||(e&256)!==0){this.#t=!0;continue}this.hold(t),s=!0}}}},qe=8,H=1.6,le=6,_="f3(1.0, 0.0, 0.0)",E="f3(0.0, 1.0, 0.0)",T="f3(0.0, 0.0, 1.0)",K="f3(1.0, min(c.y, 1.0), 1.0)",Z=`f3 vel(f3 p) { return f3(tap(V, p + 0.5 * ${_}).x, tap(V, p + 0.5 * ${E}).y, tap(V, p + 0.5 * ${T}).z); }
f3 before(f3 p) { return p - u[1].x / u[0].w * vel(p); }
`,Y=`f1 at(f3 c) { return loadc(P, c).x * step(0.0, min(c.x, min(c.y, c.z))); }
`,X={advv:{t:"V",body:`${Z}f3 carried(f3 p, f3 e) {
  f3 b = before(p);
  f3 m = b - u[0].xyz + 1.0;
  f4 q = tap(V, b + e);
  return q.xyz * step(0.0, min(b.x, b.z)) * step(max(m.x, max(m.y, m.z)), 0.0);
}
f4 run(f3 c) {
  f3 p = c + 0.5;
  return f4(carried(p - 0.5 * ${_}, 0.5 * ${_}).x, carried(p - 0.5 * ${E}, 0.5 * ${E}).y, carried(p - 0.5 * ${T}, 0.5 * ${T}).z, 0.0);
}`},curl:{t:"V",body:`f4 run(f3 c) {
  f3 q = load(V, c).xyz;
  f3 x = loadc(V, c - ${_}).xyz;
  f3 y = loadc(V, c - ${E}).xyz;
  f3 z = loadc(V, c - ${T}).xyz;
  f3 r = f3(q.z - y.z - q.y + z.y, q.x - z.x - q.z + x.z, q.y - x.y - q.x + y.x);
  return f4(r, length(r));
}`},force:{t:"VWS",body:`f4 run(f3 c) {
  f3 g = f3(loadc(W, c + ${_}).w - loadc(W, c - ${_}).w, loadc(W, c + ${E}).w - loadc(W, c - ${E}).w, loadc(W, c + ${T}).w - loadc(W, c - ${T}).w);
  f4 s = tap(S, c + f3(0.5, 0.0, 0.5));
  f3 a = u[1].w * min((s.x + s.y) * 5.0, 1.0) * cross(g / (length(g) + 0.0001), load(W, c).xyz);
  a.y += u[1].y * s.y - u[1].z * s.x;
  return f4(load(V, c).xyz + u[1].x * a, 0.0);
}`},div:{t:"VS",one:!0,body:`f4 run(f3 c) {
  f3 q = load(V, c).xyz * ${K};
  f1 d = loadc(V, c + ${_}).x - q.x + loadc(V, c + ${E}).y - q.y + loadc(V, c + ${T}).z - q.z;
  return f4(d - u[4].x * load(S, c).y, 0.0, 0.0, 0.0);
}`},jacobi:{t:"PB",one:!0,body:`${Y}f4 run(f3 c) {
  f3 m = c - u[0].xyz + 1.5;
  f1 sum = at(c - ${_}) + at(c + ${_}) + at(c - ${E}) + at(c + ${E}) + at(c - ${T}) + at(c + ${T});
  f1 to = (sum * w.y - load(B, c).x) / (5.0 + min(c.y, 1.0));
  return f4(mix(load(P, c).x * w.y, to, w.x) * step(max(m.x, max(m.y, m.z)), 0.0), 0.0, 0.0, 0.0);
}`},project:{t:"VP",body:`${Y}f4 run(f3 c) {
  f3 v = load(V, c).xyz - load(P, c).x + f3(at(c - ${_}), at(c - ${E}), at(c - ${T}));
  return f4(v * ${K}, 0.0);
}`},advs:{t:"VS",body:`${Z}f1 thick(f3 p) {
  f3 e = min(p, u[0].xyz - p);
  return tap(S, p).x * step(0.0, min(e.x, min(e.y, e.z)));
}
f4 run(f3 c) {
  f3 p = c + 0.5;
  f3 b = before(p);
  f4 s = tap(S, b);
  f3 q = (p - u[2].xyz) / u[2].w * f3(1.0, 2.4, 1.0);
  f3 e = min(p, u[0].xyz - p);
  f1 m = (1.0 - smoothstep(0.5, 1.0, length(q))) * (0.75 + 0.25 * sin(q.x * 5.0 + u[4].y * 7.0) * sin(q.z * 5.0 - u[4].y * 5.0)) * u[4].z;
  f1 edge = smoothstep(0.5, 4.0, min(min(e.x, e.z), u[0].y - p.y));
  f1 fuel = max(max(s.z - u[3].z, 0.0), m * u[4].w);
  f1 soot = u[3].w * smoothstep(0.0, 0.15, s.z) * (1.0 - smoothstep(0.15, 0.45, s.z));
  f1 dark = ${Array.from({length:qe},(e,r)=>`thick(p + ${r+1}.0 * u[5].xyz)`).join(" + ")};
  f3 a = f3(max(s.x * u[3].x + soot, m * (1.0 - u[4].w)), max(max(s.y * u[3].y, smoothstep(0.0, 0.35, fuel) * u[4].w), m), fuel);
  return f4(a * edge, exp(-dark * u[5].w));
}`}},ke=e=>X[e].t,Pe=e=>X[e].one===!0,J=()=>`#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`,Se=`uniform vec4 u[${le}];
uniform vec4 w;
uniform int tiles;
out vec4 o;
vec2 slice(float z) { int k = int(z); return vec2(k % tiles, k / tiles) * u[0].xy; }
vec4 load(sampler2D t, vec3 c) { return texelFetch(t, ivec2(c.xy + slice(c.z)), 0); }
vec4 loadc(sampler2D t, vec3 c) { return load(t, clamp(c, vec3(0.0), u[0].xyz - 1.0)); }
vec4 tap(sampler2D t, vec3 p) {
  vec2 q = clamp(p.xy, vec2(0.5), u[0].xy - 0.5), size = vec2(textureSize(t, 0));
  float z = clamp(p.z - 0.5, 0.0, u[0].z - 1.0), f = floor(z);
  return mix(textureLod(t, (q + slice(f)) / size, 0.0), textureLod(t, (q + slice(min(f + 1.0, u[0].z - 1.0))) / size, 0.0), z - f);
}
vec4 rnd(vec4 v) { uvec4 b = floatBitsToUint(clamp(v, vec4(-6e4), vec4(6e4))); return uintBitsToFloat((b + 0xFFFu + ((b >> 13u) & 1u)) & 0xFFFFE000u); }
`,Ve=e=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
${[...X[e].t].map(r=>`uniform sampler2D ${r};
`).join("")}${Se}${W(X[e].body)}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), k = p / ivec2(u[0].xy);
  vec4 r = run(vec3(p - k * ivec2(u[0].xy), k.y * tiles + k.x));
  o = ${Pe(e)?"r":"rnd(r)"};
}`,D=4,De=256,Me=.8,Oe=52,Be=.95;function Ce(e,r=3){let a=new DataView(e.buffer,e.byteOffset,e.byteLength),s=8;if(e.byteLength<s+248||a.getUint16(0,!0)!==19799||a.getUint16(2,!0)!==1||a.getUint32(4,!0)!==e.byteLength)return null;let o=d=>a.getUint32(s+d,!0),t=d=>a.getFloat32(s+d,!0),i=[0,1,2].map(d=>o(168+12*r+4*d)),p=o(232+4*r),u=i[0]*i[1]*i[2],l={lift:t(36),weight:t(40),swirl:t(44),swell:t(48),smokeLoss:t(52),heatLoss:t(56),fuelLoss:t(60),soot:t(64),density:t(68),fire:o(0)},m=Array.from({length:24},(d,x)=>t(72+4*x)),g=t(4);return!(g>0)||![...Object.values(l),...m].every(d=>d>=0&&d<1/0)?null:u===0?0:!i.every(d=>d>=4&&d<=256)||u>1<<22||p<2||p>64||p%2!==0?null:{cell:g/i[0],dim:i,cells:u,tiles:Math.min(Math.ceil(Math.sqrt(i[2]*i[1]/i[0])),i[2]),passes:p,n:l,colors:m}}function Ne(e,r=.1){let a=Array.from({length:e},(o,t)=>1/((2+r)/2+(2-r)/2*Math.cos(Math.PI*(2*t+1)/(2*e)))).sort((o,t)=>o-t),s=new Float32Array(4*e);for(let o=0;o<e;o++)s[4*o]=o%2===0?a[o/2]:a[e-1-(o-1)/2],s[4*o+1]=o===0?Be:1;return s}var Q=e=>e>=5,ee=e=>{let r=0+e,a=1-e,s=2+e;return[["advv",a,[r]],["curl",4,[a]],["force",r,[a,4,s]],["div",5,[r,s]],["jacobi",7,[6,5]],["project",a,[r,6]],["advs",3-e,[a,s]]]},Ie=e=>e.cells*Oe,Xe=class{constructor(e,r,a,s){this.off=r,this.stats=a,this.fr=s,this.#s=new Uint32Array(e.buffer),this.#o=new Float32Array(e.buffer),this.#f=new Ue(this.#s,r+4,r+16),this.#l=this.#s[r>>>2]}u=new Float32Array(4*le);d=new Float32Array(4*ie);#e=new Int32Array(D);#a=new Float64Array(D);#t=new Map;#s;#o;#f;#l;#i(e,r){return this.off+De*(1+e)+r>>>2}#r(e,r){return this.#s[this.#i(e,r)]}frame(e,r){let a=this.stats,s=this.#s[this.off>>>2],o=s!==this.#l;this.#l=s,a.steps=a.skipped=0,this.#f.frame();for(let t=0;t<D;t++){let i=this.#r(t,32),p=o?Math.min(this.#r(t,44),2):0;if(i===0||p===0)continue;let u=this.#t.get(i);if(u!==void 0&&this.#f.hold(u),u===void 0||!u.held){a.skipped++;continue}let l=this.#r(t,36);u.epoch!==l&&(u.epoch=l,u.side=0,e(u));for(let m=0;m<p;m++)this.#c(t,m,u.gas),r(u,m),u.side=u.side^1;a.steps+=p}a.totalSteps+=a.steps,a.bytes=this.#f.bytes}wanted(){for(let e=0;e<D;e++)if((this.#r(e,40)&1)!==0&&this.#t.has(this.#r(e,32)))return!0;return!1}draw(e){let r=this.#o,a=this.#e,s=this.fr.base+this.fr.u32[M(this.fr.desc,80)]+64>>>2,o=0;for(let t=0;t<D;t++){let i=this.#t.get(this.#r(t,32));if((this.#r(t,40)&1)===0||i===void 0||!i.held||i.epoch!==this.#r(t,36))continue;let p=0;for(let l=0;l<3;l++)p+=(r[this.#i(t,0)+l]+.5*i.gas.dim[l]*i.gas.cell-r[s+l])**2;this.#a[t]=p;let u=o++;for(;u>0&&this.#a[a[u-1]]<p;u--)a[u]=a[u-1];a[u]=t}for(let t=0;t<o;t++){let i=this.#t.get(this.#r(a[t],32));if(!Le(this.d,this.fr,r,this.#i(a[t],0),i.gas))return 0;e(i,t)}return o}#c(e,r,a){let s=this.u,o=this.#o,t=a.n,i=1/a.cell,p=o[this.#i(e,52)],u=o[this.#i(e,48)]+r*p,l=this.#i(e,16),m=o[l+3];s[0]=a.dim[0],s[1]=a.dim[1],s[2]=a.dim[2],s[3]=a.cell,s[4]=p,s[5]=t.lift,s[6]=t.weight,s[7]=t.swirl,s[8]=(o[l]+.24*m*Math.sin(2.3*u))*i,s[9]=o[l+1]*i,s[10]=(o[l+2]+.24*m*Math.sin(1.7*u+1))*i,s[11]=m*i*(1+.15*Math.sin(5.1*u)),s[12]=Math.exp(-t.smokeLoss*p),s[13]=Math.exp(-t.heatLoss*p),s[14]=t.fuelLoss*p,s[15]=t.soot*p,s[16]=t.swell*a.cell,s[17]=u,s[18]=o[this.#i(e,12)],s[19]=t.fire;let{u32:g,desc:d,base:x}=this.fr,w=g[M(d,104)]===1,L=x+g[M(d,80)]+256+0>>>2;for(let z=0;z<3;z++)s[20+z]=(w?o[L+z]:z===1?1:0)*H;s[23]=H*a.cell*t.density*Me}add(e,r){this.#f.add(e,r),this.#t.set(e,r),this.stats.boxes++;let a=!1;return{bytes:r.poolBytes,destroy:()=>{a||(a=!0,this.#t.get(e)===r&&this.#t.delete(e),this.stats.boxes--,this.#f.remove(r))}}}},j=4,te=["advv","curl","force","div","jacobi","project","advs"];function We(e,r,a,s,o){let{gl:t,st:i}=e,p=new Float32Array(4);if(!e.graph.supports("rgba32f")||!e.graph.supports("rgba16f"))return"EXT_color_buffer_float";let u=new Xe(r,a,s,e.frame),l=[ee(0),ee(1)],m,g=null,d=async()=>{m=(await e.compileAsync(te.map(c=>[J(),Ve(c)]))).map((c,n)=>(i.useProgram(c),[...ke(te[n])].forEach((h,v)=>t.uniform1i(t.getUniformLocation(c,h),j+v)),{p:c,u:t.getUniformLocation(c,"u"),w:t.getUniformLocation(c,"w"),tiles:t.getUniformLocation(c,"tiles")}))},x=c=>c.gas.dim[0]*c.gas.tiles,w=c=>c.gas.dim[1]*Math.ceil(c.gas.dim[2]/c.gas.tiles),L=c=>{for(let n=0;n<8;n++)n!==0&&n!==2&&n!==6||(i.bindFramebuffer(c.fbs[n]),t.clearBufferfv(t.COLOR,0,p))},z=c=>{i.depth(!1),i.cull(!1),i.coverage(!1),i.blend(!1),i.bindVertexArray(e.emptyVao),i.viewport(0,0,x(c),w(c));let n=l[c.side];for(let h=0;h<n.length;h++){let v=m[h],[S,V,F]=n[h],N=S==="jacobi"?c.gas.passes:1;i.useProgram(v.p),t.uniform4fv(v.u,u.u),t.uniform1i(v.tiles,c.gas.tiles);for(let $=1;$<F.length;$++)i.bindTextureUnit(j+$,c.tex[F[$]]);for(let $=0;$<N;$++)i.bindFramebuffer(c.fbs[$&1?F[0]:V]),i.bindTextureUnit(j,c.tex[$&1?V:F[0]]),N>1&&t.uniform4fv(v.w,c.weights,4*$,4),t.drawArrays(t.TRIANGLES,0,3)}};e.graph.addPass({name:"gas3d",reads:[],writes:[],run(){u.frame(L,z),s.steps!==0&&i.bindFramebuffer(null)}},"main");let O=27,R=28,U=!1,b=null,k=0,B=()=>(U||(U=!0,e.compileAsync([[Te(),Fe(o)],[J(),Ae()]]).then(c=>{b=c.map((n,h)=>(i.useProgram(n),t.uniform1i(t.getUniformLocation(n,"t_depth"),O),t.uniform1i(t.getUniformLocation(n,h===0?"S":"t_half"),R),{p:n,u:t.getUniformLocation(n,"u"),tiles:t.getUniformLocation(n,"tiles")}))},c=>console.error("[weft/gas3d] program",c))),b!==null),P=(c,n)=>{t.activeTexture(t.TEXTURE0+c),t.bindTexture(t.TEXTURE_2D,n)},C=(c,n)=>{i.useProgram(c.p),i.bindVertexArray(e.emptyVao),i.depth(!1),i.coverage(!1),i.blend(!0),P(O,n.texture("depth-copy"))},f=()=>{t.activeTexture(t.TEXTURE0),t.blendFuncSeparate(t.SRC_ALPHA,t.ONE_MINUS_SRC_ALPHA,t.ONE,t.ONE_MINUS_SRC_ALPHA)},y=c=>{P(R,c.tex[2+c.side]),t.uniform4fv(b[0].u,u.d),t.uniform1i(b[0].tiles,c.gas.tiles),t.drawArrays(t.TRIANGLES,0,36)},q=new Float32Array([0,0,0,1]),ce={name:se,reads:["depth-copy"],writes:[A],run(c,n){t.clearBufferfv(t.COLOR,0,q);let h=u.d;h[36]=n.rectW("depth"),h[37]=n.rectH("depth"),h[38]=n.rectW(A),h[39]=n.rectH(A),C(b[0],n),i.cull(!0),t.cullFace(t.FRONT),t.blendFuncSeparate(t.ONE,t.SRC_ALPHA,t.ZERO,t.SRC_ALPHA),k=u.draw(y),t.cullFace(t.BACK),f()}},ue={name:ge,reads:[A,"depth-copy","main-color"],writes:["main-color"],run(c,n){k!==0&&(C(b[1],n),i.cull(!1),t.blendFuncSeparate(t.ONE,t.SRC_ALPHA,t.ZERO,t.ONE),P(R,n.texture(A)),t.uniform4fv(b[1].u,u.d),t.drawArrays(t.TRIANGLES,0,3),f())}},ne=new Re(e.graph,[ce,ue],c=>{s.drawn=c});return{frame(c){ne.frame(c&&u.wanted()&&B())},async create(c,n){await(g??=d());let h={gas:n,epoch:-1,side:0,held:!1,poolBytes:0,tex:[],fbs:[],weights:Ne(n.passes),fill(){for(let v=0;v<8;v++){let S=t.createTexture(),V=t.createFramebuffer(),F=Q(v)?t.NEAREST:t.LINEAR;h.tex.push(S),h.fbs.push(V),i.bindTexture0(S),t.texStorage2D(t.TEXTURE_2D,1,Q(v)?t.R32F:t.RGBA16F,x(h),w(h)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,F),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,F),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),i.bindTexture0(null),i.bindFramebuffer(V),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,S,0);let N=t.checkFramebufferStatus(t.FRAMEBUFFER)===t.FRAMEBUFFER_COMPLETE;if(i.bindFramebuffer(null),!N)throw new Error("a float texture cannot be drawn to")}},drop(){for(let v of h.fbs)t.deleteFramebuffer(v);for(let v of h.tex)t.deleteTexture(v);h.fbs=[],h.tex=[],h.epoch=-1}};return h.poolBytes=Ie(n)/n.cells*x(h)*w(h),u.add(c,h)}}}var je=54;function Ge(e){let r=new DataView(e.buffer),a=r.getUint32(I.addr+16,!0);for(let s=0;s<a;s++){let o=I.addr+I.bytes+s*16;if(r.getUint32(o+0,!0)===je)return r.getUint32(o+4,!0)}return 0}function Qe(e){let r=e.render.seam,a=e.core?Ge(e.core):0,s={supported:!1,drawn:!1,boxes:0,steps:0,skipped:0,totalSteps:0,bytes:0};e.report?.("gas3d",s);let o=e.core?new DataView(e.core.buffer).getUint32(I.addr+pe.runtimeCaps+16,!0)&255:0,t=o===0?3:o-1,i=t<2?32:64,p="its region";if(r&&e.core&&a!==0&&(p=r.kind==="webgpu"?null(r,e.core,a,s,i):We(r,e.core,a,s,i)),typeof p=="string")console.warn(`[weft/gas3d] no fire or smoke: ${p} is missing`);else{s.supported=!0,r.kind==="webgpu"?r.graph.declareTarget("depth",{format:r.depthTarget,sampled:!0,samples:r.main.samples}):r.graph.declareTarget("depth-copy",{format:r.depthTarget,sampled:!0,copyOf:"depth"});let u=e.render.ext,l=u?.post,m=p;u&&l&&(u.post={want:g=>l.want(g),flags(g){l.flags(g),m.frame(r.main.hdr)}})}e.addLoader({kind:33,async load(u,l,m){let g=new Uint8Array(await(await e.fetchBytes(u,l)).arrayBuffer()),d=Ce(g,t);if(d===null)throw{assetError:4};if(d===0||typeof p=="string")return{resource:{destroy(){}},residentKib:0,meta:g};try{let x=await p.create(m,d);if(l.aborted)throw x.destroy(),l.reason??new Error("aborted");return{resource:x,residentKib:Math.ceil(x.bytes/1024),meta:g}}catch(x){throw l.aborted?x:(console.warn(`[weft/gas3d] ${u.artifact}: ${x?.message??x}`),{assetError:4})}}})}export{Qe as installWorker};
