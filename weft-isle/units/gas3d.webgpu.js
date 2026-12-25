var je={header:0,runtimeCaps:1024,frameDesc:4096,stepState:4352,highWater:8192,jsTrace:9216,cvars:12288},re={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},Ge=1024;var De=48,Ee=256,xt=1<<20,X=(e,t)=>e+t>>>2,vt=Ge*32,wt=Ge*4,$t=Ee*De,ke=(e,t,a)=>`
  if ((frame.flags & 1u) == 0u) { return 0.0; }
  ${t}v = p - frame.camera_pos;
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
`,Ie=`
fn fog_share(p: vec3<f32>) -> f32 {${ke("let ","let ",(e,t,a)=>`select(${t}, ${e}, ${a})`)}}
fn fog_apply(c: vec3<f32>, p: vec3<f32>, exposure: f32) -> vec3<f32> {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,zt=`
float fog_share(vec3 p) {${ke("float ","vec3 ",(e,t,a)=>`${a} ? ${e} : ${t}`)}}
vec3 fog_apply(vec3 c, vec3 p, float exposure) {
  return mix(c, frame.fog_color.rgb / max(exposure, 1e-8), fog_share(p));
}
`,Ce={f1:"f32",f2:"vec2<f32>",f3:"vec3<f32>",f4:"vec4<f32>",u1:"u32",u3:"vec3<u32>",i1:"i32"},ue=e=>e.replace(/\b([fui]\d) (\w+)\(([^)]*)\) \{/g,(t,a,i,s)=>`fn ${i}(${s.replace(/([fui]\d) (\w+)/g,"$2: $1")}) -> ${a} {`).replace(/\b[fui]\d (\w+) =/g,"var $1 =").replace(/\b[fui]\d\b/g,t=>Ce[t]),V="gas3d-half",E="gas3d-march",W="gas3d-apply",Re=["main","decals-end","ssao-apply","ssr-apply","outline","water","liquid"],We=4,Ne=2,Xe=.85,Ye=.3,ie=23,Se=e=>`f1 deep(f2 q) { return u[4].w / max(dep(q) - u[3].w, 0.000000001); }
f3 ray(f2 q) {
  f2 n = (q / u[9].xy * 2.0 - 1.0) * f2(1.0, ${e?"1.0":"-1.0"});
  return u[3].xyz + u[4].xyz * n.x + u[5].xyz * n.y;
}
f2 full(f2 q) { return floor((floor(q) + 0.5) * u[9].xy / u[9].zw + 0.001); }
`,He=`f4 place(f1 i) {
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
`,Qe=e=>`f3 color(f1 x) {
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
    f1 cover = exp(-hot * ${Ne}.0 * metres);
    sum += see * ((1.0 - past) * (u[6].rgb * light + u[7].rgb) + color(hot) * smoothstep(0.05, 0.6, hot) * ${We}.0 * metres);
    see *= past * cover;
    t += part;
  }
  f3 middle = u[1].xyz + 0.5 * u[0].xyz * u[1].w;
  return f4(mix(sum, frame.fog_color.rgb * (1.0 - see), fog_share(middle)), see);
}
`,Je=`f4 over(f2 px) {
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
`,Ue=`@group(0) @binding(0) var<uniform> u: array<vec4<f32>, ${ie}>;
`,Le=e=>`@group(1) @binding(0) var t_depth: texture_depth_${e?"multisampled_":""}2d;
fn dep(q: vec2<f32>) -> f32 { return textureLoad(t_depth, vec2<i32>(min(q, u[9].xy - 1.0)), 0); }
`,Ke=(e,t)=>`${Ue}${Le(t)}@group(1) @binding(1) var smp: sampler;
@group(2) @binding(0) var S: texture_3d<f32>;
fn tap(p: vec3<f32>) -> vec4<f32> { return textureSampleLevel(S, smp, p / u[0].xyz, 0.0); }
struct Fog { camera_pos: vec3<f32>, flags: u32, fog_color: vec4<f32>, fog_params: vec4<f32> }
var<private> frame: Fog;
${Ie}${ue(He+Se(!1)+Qe(e))}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return place(f32(i)); }
@fragment fn fs(@builtin(position) q: vec4<f32>) -> @location(0) vec4<f32> { frame = Fog(u[2].xyz, u32(u[6].w), u[8], u[22]); return walk(q.xy); }
`,Ze=e=>`${Ue}${Le(e)}@group(1) @binding(1) var t_half: texture_2d<f32>;
fn half_at(q: vec2<f32>) -> vec4<f32> { return textureLoad(t_half, vec2<i32>(q), 0); }
${ue(Se(!1)+Je)}
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4<f32> { return vec4(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) q: vec4<f32>) -> @location(0) vec4<f32> { return over(q.xy); }
`;function et(e,t,a,i,s){let r=t.base+t.u32[X(t.desc,80)]>>>2,d=r+0,u=r+16,f=o=>a[i+(o>>>2)],l=(o,v)=>a[d+4*v+o],g=0,y=1,p=3,b=(o,v,F)=>l(o,(F+1)%3)*l(v,(F+2)%3)-l(o,(F+2)%3)*l(v,(F+1)%3),B=l(g,0)*b(y,p,0)+l(g,1)*b(y,p,1)+l(g,2)*b(y,p,2),P=l(p,0)**2+l(p,1)**2+l(p,2)**2;if(!(Math.abs(B)>0)||!(P>1e-6))return!1;for(let o=0;o<3;o++)e[o]=s.dim[o],e[4+o]=f(0+4*o),e[8+o]=a[u+o],e[12+o]=b(g,y,o)/B,e[16+o]=b(y,p,o)/B,e[20+o]=b(p,g,o)/B;e[3]=s.n.density,e[7]=s.cell;let _=t.u32[r+23],A=(_&8)!==0;e[11]=A?t.u32[r+22]%8*5.588238:0;let j=(l(2,0)*l(p,0)+l(2,1)*l(p,1)+l(2,2)*l(p,2))/P;e[15]=j,e[19]=l(2,3)-j*l(p,3),e[23]=s.n.fire;let C=t.u32[X(t.desc,104)]===1,D=r+64,Y=s.n.fire?Ye:Xe,U=C?a[D+108]*Y/Math.PI:Y/4;for(let o=0;o<3;o++)e[24+o]=U*(C?a[D+4+o]*a[D+0+3]:1),e[28+o]=U*(C?Math.max(a[D+72+o],0):1);e[27]=_&1;let R=r+24,H=r+28;for(let o=0;o<4;o++)e[32+o]=e[27]?a[R+o]:0,e[88+o]=e[27]?a[H+o]:0;for(let o=0;o<4;o++)for(let v=0;v<4;v++)e[40+4*o+v]=l(o,v);for(let o=0;o<8;o++)for(let v=0;v<3;v++)e[56+4*o+v]=s.colors[3*o+v];return!0}var tt=class{constructor(e,t,a){this.g=e,this.nodes=t,this.report=a}#e=!1;#a=-1;frame(e){let t=this.g;if(!e){if(!this.#e)return;this.#e=!1;for(let s of this.nodes)t.removePass(s.name);t.dropTarget(V),this.report(!1);return}if(this.#e&&t.version===this.#a)return;this.#e||(t.declareTarget(V,{format:"rgba16f",sampled:!0,scale:.5,dynamic:!0}),this.report(!0));let a=-1,i=-1;if(t.passes.forEach((s,r)=>{s.name===E&&(i=r),Re.includes(s.name)&&(a=r)}),i<a||i<0){if(i>=0)for(let r of this.nodes)t.removePass(r.name);let s=t.passes[(i>=0?a-2:a)+1]?.name;for(let r of this.nodes)t.addPass(r,s)}this.#e=!0,this.#a=t.version}},rt=class{constructor(e,t,a){this.u32=e,this.word=t,this.ids=a}bytes=0;#e=[];#a=0;#t=!1;add(e,t){(this.u32[this.word>>>2]&256)===0&&this.#i(t),this.#e.push({id:e,e:t}),this.#t=!0}remove(e){let t=this.#e.findIndex(a=>a.e===e);t>=0&&this.#e.splice(t,1),this.#o(e)}hold(e){if(!(e.held||e.failed))try{this.#i(e)}catch(t){e.failed=!0,console.error("[weft] no GPU memory for an asset that came back from its rest; it is not drawn",t)}}#i(e){if(!e.held){try{e.fill()}catch(t){throw e.drop(),t}e.held=!0,this.bytes+=e.poolBytes}}#o(e){e.held&&(e.drop(),e.held=!1,this.bytes-=e.poolBytes)}frame(){let e=this.u32[this.word>>>2];if(e===this.#a&&!this.#t)return;this.#a=e,this.#t=!1;let t=e&255,a=this.ids>>>2,i=!1;for(let{id:s,e:r}of this.#e){let d=!1;for(let u=0;u<t;u++)this.u32[a+u]===s&&(d=!0);if(d)this.#o(r),r.failed=!1;else if(!r.held&&!r.failed){if(i||(e&256)!==0){this.#t=!0;continue}this.hold(r),i=!0}}}},at=8,we=1.6,se=6,G="f3(1.0, 0.0, 0.0)",k="f3(0.0, 1.0, 0.0)",S="f3(0.0, 0.0, 1.0)",$e="f3(1.0, min(c.y, 1.0), 1.0)",ze=`f3 vel(f3 p) { return f3(tap(V, p + 0.5 * ${G}).x, tap(V, p + 0.5 * ${k}).y, tap(V, p + 0.5 * ${S}).z); }
f3 before(f3 p) { return p - u[1].x / u[0].w * vel(p); }
`,_e=`f1 at(f3 c) { return loadc(P, c).x * step(0.0, min(c.x, min(c.y, c.z))); }
`,I={advv:{t:"V",body:`${ze}f3 carried(f3 p, f3 e) {
  f3 b = before(p);
  f3 m = b - u[0].xyz + 1.0;
  f4 q = tap(V, b + e);
  return q.xyz * step(0.0, min(b.x, b.z)) * step(max(m.x, max(m.y, m.z)), 0.0);
}
f4 run(f3 c) {
  f3 p = c + 0.5;
  return f4(carried(p - 0.5 * ${G}, 0.5 * ${G}).x, carried(p - 0.5 * ${k}, 0.5 * ${k}).y, carried(p - 0.5 * ${S}, 0.5 * ${S}).z, 0.0);
}`},curl:{t:"V",body:`f4 run(f3 c) {
  f3 q = load(V, c).xyz;
  f3 x = loadc(V, c - ${G}).xyz;
  f3 y = loadc(V, c - ${k}).xyz;
  f3 z = loadc(V, c - ${S}).xyz;
  f3 r = f3(q.z - y.z - q.y + z.y, q.x - z.x - q.z + x.z, q.y - x.y - q.x + y.x);
  return f4(r, length(r));
}`},force:{t:"VWS",body:`f4 run(f3 c) {
  f3 g = f3(loadc(W, c + ${G}).w - loadc(W, c - ${G}).w, loadc(W, c + ${k}).w - loadc(W, c - ${k}).w, loadc(W, c + ${S}).w - loadc(W, c - ${S}).w);
  f4 s = tap(S, c + f3(0.5, 0.0, 0.5));
  f3 a = u[1].w * min((s.x + s.y) * 5.0, 1.0) * cross(g / (length(g) + 0.0001), load(W, c).xyz);
  a.y += u[1].y * s.y - u[1].z * s.x;
  return f4(load(V, c).xyz + u[1].x * a, 0.0);
}`},div:{t:"VS",one:!0,body:`f4 run(f3 c) {
  f3 q = load(V, c).xyz * ${$e};
  f1 d = loadc(V, c + ${G}).x - q.x + loadc(V, c + ${k}).y - q.y + loadc(V, c + ${S}).z - q.z;
  return f4(d - u[4].x * load(S, c).y, 0.0, 0.0, 0.0);
}`},jacobi:{t:"PB",one:!0,body:`${_e}f4 run(f3 c) {
  f3 m = c - u[0].xyz + 1.5;
  f1 sum = at(c - ${G}) + at(c + ${G}) + at(c - ${k}) + at(c + ${k}) + at(c - ${S}) + at(c + ${S});
  f1 to = (sum * w.y - load(B, c).x) / (5.0 + min(c.y, 1.0));
  return f4(mix(load(P, c).x * w.y, to, w.x) * step(max(m.x, max(m.y, m.z)), 0.0), 0.0, 0.0, 0.0);
}`},project:{t:"VP",body:`${_e}f4 run(f3 c) {
  f3 v = load(V, c).xyz - load(P, c).x + f3(at(c - ${G}), at(c - ${k}), at(c - ${S}));
  return f4(v * ${$e}, 0.0);
}`},advs:{t:"VS",body:`${ze}f1 thick(f3 p) {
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
  f1 dark = ${Array.from({length:at},(e,t)=>`thick(p + ${t+1}.0 * u[5].xyz)`).join(" + ")};
  f3 a = f3(max(s.x * u[3].x + soot, m * (1.0 - u[4].w)), max(max(s.y * u[3].y, smoothstep(0.0, 0.35, fuel) * u[4].w), m), fuel);
  return f4(a * edge, exp(-dark * u[5].w));
}`}},it=e=>I[e].t,ae=e=>I[e].one===!0,st=`fn rnd(v: vec4<f32>) -> vec4<f32> { let b = bitcast<vec4<u32>>(clamp(v, vec4<f32>(-6e4), vec4<f32>(6e4))); return bitcast<vec4<f32>>((b + 0xFFFu + ((b >> vec4<u32>(13u)) & vec4<u32>(1u))) & vec4<u32>(0xFFFFE000u)); }
`,ot=e=>`@group(0) @binding(0) var<uniform> u: array<vec4<f32>, ${se}>;
@group(0) @binding(1) var<uniform> w: vec4<f32>;
@group(0) @binding(2) var smp: sampler;
@group(1) @binding(0) var dst: texture_storage_3d<${ae(e)?"r32float":"rgba16float"}, write>;
${[...I[e].t].map((t,a)=>`@group(1) @binding(${a+1}) var ${t}: texture_3d<f32>;
`).join("")}fn load(t: texture_3d<f32>, c: vec3<f32>) -> vec4<f32> { return textureLoad(t, vec3<i32>(c), 0); }
fn loadc(t: texture_3d<f32>, c: vec3<f32>) -> vec4<f32> { return load(t, clamp(c, vec3<f32>(0.0), u[0].xyz - 1.0)); }
${I[e].t.includes("V")||I[e].t.includes("S")?`fn tap(t: texture_3d<f32>, p: vec3<f32>) -> vec4<f32> { return textureSampleLevel(t, smp, p / u[0].xyz, 0.0); }
`:""}${ae(e)?"":st}${ue(I[e].body)}
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) i: vec3<u32>) { textureStore(dst, i, ${ae(e)?"run(vec3<f32>(i))":"rnd(run(vec3<f32>(i)))"}); }
`,N=4,ft=256,lt=.8,nt=52,ut=.95;function dt(e,t=3){let a=new DataView(e.buffer,e.byteOffset,e.byteLength),i=8;if(e.byteLength<i+248||a.getUint16(0,!0)!==19799||a.getUint16(2,!0)!==1||a.getUint32(4,!0)!==e.byteLength)return null;let s=p=>a.getUint32(i+p,!0),r=p=>a.getFloat32(i+p,!0),d=[0,1,2].map(p=>s(168+12*t+4*p)),u=s(232+4*t),f=d[0]*d[1]*d[2],l={lift:r(36),weight:r(40),swirl:r(44),swell:r(48),smokeLoss:r(52),heatLoss:r(56),fuelLoss:r(60),soot:r(64),density:r(68),fire:s(0)},g=Array.from({length:24},(p,b)=>r(72+4*b)),y=r(4);return!(y>0)||![...Object.values(l),...g].every(p=>p>=0&&p<1/0)?null:f===0?0:!d.every(p=>p>=4&&p<=256)||f>1<<22||u<2||u>64||u%2!==0?null:{cell:y/d[0],dim:d,cells:f,tiles:Math.min(Math.ceil(Math.sqrt(d[2]*d[1]/d[0])),d[2]),passes:u,n:l,colors:g}}function ct(e,t=.1){let a=Array.from({length:e},(s,r)=>1/((2+t)/2+(2-t)/2*Math.cos(Math.PI*(2*r+1)/(2*e)))).sort((s,r)=>s-r),i=new Float32Array(4*e);for(let s=0;s<e;s++)i[4*s]=s%2===0?a[s/2]:a[e-1-(s-1)/2],i[4*s+1]=s===0?ut:1;return i}var qe=e=>e>=5,pt=e=>{let t=0+e,a=1-e,i=2+e;return[["advv",a,[t]],["curl",4,[a]],["force",t,[a,4,i]],["div",5,[t,i]],["jacobi",7,[6,5]],["project",a,[t,6]],["advs",3-e,[a,i]]]},mt=e=>e.cells*nt,ht=class{constructor(e,t,a,i){this.off=t,this.stats=a,this.fr=i,this.#i=new Uint32Array(e.buffer),this.#o=new Float32Array(e.buffer),this.#f=new rt(this.#i,t+4,t+16),this.#l=this.#i[t>>>2]}u=new Float32Array(4*se);d=new Float32Array(4*ie);#e=new Int32Array(N);#a=new Float64Array(N);#t=new Map;#i;#o;#f;#l;#s(e,t){return this.off+ft*(1+e)+t>>>2}#r(e,t){return this.#i[this.#s(e,t)]}frame(e,t){let a=this.stats,i=this.#i[this.off>>>2],s=i!==this.#l;this.#l=i,a.steps=a.skipped=0,this.#f.frame();for(let r=0;r<N;r++){let d=this.#r(r,32),u=s?Math.min(this.#r(r,44),2):0;if(d===0||u===0)continue;let f=this.#t.get(d);if(f!==void 0&&this.#f.hold(f),f===void 0||!f.held){a.skipped++;continue}let l=this.#r(r,36);f.epoch!==l&&(f.epoch=l,f.side=0,e(f));for(let g=0;g<u;g++)this.#n(r,g,f.gas),t(f,g),f.side=f.side^1;a.steps+=u}a.totalSteps+=a.steps,a.bytes=this.#f.bytes}wanted(){for(let e=0;e<N;e++)if((this.#r(e,40)&1)!==0&&this.#t.has(this.#r(e,32)))return!0;return!1}draw(e){let t=this.#o,a=this.#e,i=this.fr.base+this.fr.u32[X(this.fr.desc,80)]+64>>>2,s=0;for(let r=0;r<N;r++){let d=this.#t.get(this.#r(r,32));if((this.#r(r,40)&1)===0||d===void 0||!d.held||d.epoch!==this.#r(r,36))continue;let u=0;for(let l=0;l<3;l++)u+=(t[this.#s(r,0)+l]+.5*d.gas.dim[l]*d.gas.cell-t[i+l])**2;this.#a[r]=u;let f=s++;for(;f>0&&this.#a[a[f-1]]<u;f--)a[f]=a[f-1];a[f]=r}for(let r=0;r<s;r++){let d=this.#t.get(this.#r(a[r],32));if(!et(this.d,this.fr,t,this.#s(a[r],0),d.gas))return 0;e(d,r)}return s}#n(e,t,a){let i=this.u,s=this.#o,r=a.n,d=1/a.cell,u=s[this.#s(e,52)],f=s[this.#s(e,48)]+t*u,l=this.#s(e,16),g=s[l+3];i[0]=a.dim[0],i[1]=a.dim[1],i[2]=a.dim[2],i[3]=a.cell,i[4]=u,i[5]=r.lift,i[6]=r.weight,i[7]=r.swirl,i[8]=(s[l]+.24*g*Math.sin(2.3*f))*d,i[9]=s[l+1]*d,i[10]=(s[l+2]+.24*g*Math.sin(1.7*f+1))*d,i[11]=g*d*(1+.15*Math.sin(5.1*f)),i[12]=Math.exp(-r.smokeLoss*u),i[13]=Math.exp(-r.heatLoss*u),i[14]=r.fuelLoss*u,i[15]=r.soot*u,i[16]=r.swell*a.cell,i[17]=f,i[18]=s[this.#s(e,12)],i[19]=r.fire;let{u32:y,desc:p,base:b}=this.fr,B=y[X(p,104)]===1,P=b+y[X(p,80)]+256+0>>>2;for(let _=0;_<3;_++)i[20+_]=(B?s[P+_]:_===1?1:0)*we;i[23]=we*a.cell*r.density*lt}add(e,t){this.#f.add(e,t),this.#t.set(e,t),this.stats.boxes++;let a=!1;return{bytes:t.poolBytes,destroy:()=>{a||(a=!0,this.#t.get(e)===t&&this.#t.delete(e),this.stats.boxes--,this.#f.remove(t))}}}},O=256,te=2*O,Be=e=>`@group(1) @binding(0) var dst: texture_storage_3d<${e}, write>;
@compute @workgroup_size(4, 4, 4) fn main(@builtin(global_invocation_id) i: vec3<u32>) { textureStore(dst, i, vec4<f32>(0.0)); }`,Pe=["advv","curl","force","div","jacobi","project","advs"];function gt(e,t,a,i,s){let r=e.device,d=GPUShaderStage.COMPUTE,u="gas3d",f=new ht(t,a,i,e.frame),l=(c,n)=>({binding:c,visibility:d,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:n}}),g=r.createBindGroupLayout({label:u,entries:[l(0,16*se),l(1,16),{binding:2,visibility:d,sampler:{}}]}),y=r.createSampler({label:u,magFilter:"linear",minFilter:"linear"}),p=null,b=async()=>{let c=async(n,m,w,$)=>{let z=r.createBindGroupLayout({label:`gas3d-${n}`,entries:[{binding:0,visibility:d,storageTexture:{access:"write-only",format:w?"r32float":"rgba16float",viewDimension:"3d"}},...[...$].map((q,T)=>({binding:T+1,visibility:d,texture:{sampleType:q==="P"||q==="B"?"unfilterable-float":"float",viewDimension:"3d"}}))]}),h=await r.createComputePipelineAsync({label:`gas3d-${n}`,layout:r.createPipelineLayout({bindGroupLayouts:[g,z]}),compute:{module:r.createShaderModule({label:`gas3d-${n}`,code:m}),entryPoint:"main"}});return[n,{pipe:h,bgl:z}]};return Object.fromEntries(await Promise.all([...Pe.map(n=>c(n,ot(n),ae(n),it(n))),c("none",Be("rgba16float"),!1,""),c("zero",Be("r32float"),!0,"")]))},B,P=null,_={label:u},A=new Uint32Array(2),j=(c,n,m,w)=>{let $=P,[z,h,q]=c.gas.dim;A[1]=te+w*O,$.setPipeline(n),$.setBindGroup(0,c.frame,A,0,2),$.setBindGroup(1,m),$.dispatchWorkgroups(z+3>>2,h+3>>2,q+3>>2)},C=c=>{P??=B.beginComputePass(_),A[0]=0;for(let[n,m]of c.empty)j(c,n,m,0)},D=(c,n)=>{r.queue.writeBuffer(c.ubo,n*O,f.u),P??=B.beginComputePass(_),A[0]=n*O;let m=c.steps[c.side];for(let w=0;w<m.length;w++){let $=m[w][0];if(Pe[w]!=="jacobi")j(c,$,m[w][1],0);else for(let z=0;z<c.gas.passes;z++)j(c,$,c.press[z&1],z)}},Y={name:"gas3d",reads:[],writes:[],encode(c){B=c,f.frame(C,D),P?.end(),P=null}};e.graph.addPass(Y,"main");let U=GPUShaderStage.FRAGMENT,R=e.main.samples===4,H=r.createBuffer({label:"gas3d-draw",size:4*512,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),o=r.createBindGroupLayout({label:u,entries:[{binding:0,visibility:U|GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:16*ie}}]}),v={binding:0,visibility:U,texture:{sampleType:"depth",multisampled:R}},F=r.createBindGroupLayout({label:E,entries:[v,{binding:1,visibility:U,sampler:{}}]}),de=r.createBindGroupLayout({label:W,entries:[v,{binding:1,visibility:U,texture:{sampleType:"unfilterable-float"}}]}),ce=r.createBindGroupLayout({label:u,entries:[{binding:0,visibility:U,texture:{viewDimension:"3d"}}]}),pe=r.createBindGroup({label:u,layout:o,entries:[{binding:0,resource:{buffer:H,size:16*ie}}]}),me=!1,oe=null,fe=null,Ve=()=>{if(!me){me=!0;let c=(m,w,$,z,h,q,T)=>{let Z=r.createShaderModule({label:m,code:w});return r.createRenderPipelineAsync({label:m,layout:r.createPipelineLayout({bindGroupLayouts:$}),vertex:{module:Z,entryPoint:"vs"},primitive:{cullMode:q},multisample:{count:T},fragment:{module:Z,entryPoint:"fs",targets:[{format:z,blend:{color:{srcFactor:"one",dstFactor:"src-alpha"},alpha:h}}]}})},n=m=>console.error("[weft/gas3d] pipeline",m);c(E,Ke(s,R),[o,F,ce],"rgba16float",{srcFactor:"zero",dstFactor:"src-alpha"},"front",1).then(m=>{oe=m},n),c(W,Ze(R),[o,de],e.main.colors[0],{srcFactor:"zero",dstFactor:"one"},"none",e.main.samples).then(m=>{fe=m},n)}return oe!==null&&fe!==null},he=-1,ge,ye,L,be=0,Q=new Uint32Array(1),Fe=(c,n)=>{r.queue.writeBuffer(H,n*512,f.d),Q[0]=n*512,L.setBindGroup(0,pe,Q,0,1),L.setBindGroup(2,c.seen[c.side]),L.draw(36)},xe={view:void 0,loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]},J={view:void 0,loadOp:"load",storeOp:"store"},Te={label:E,colorAttachments:[xe]},Me={label:W,colorAttachments:[J]},ve={name:E,reads:["depth"],writes:[V],encode(c,n){if(n.epoch!==he){he=n.epoch;let m={binding:0,resource:n.view("depth")};ge=r.createBindGroup({label:E,layout:F,entries:[m,{binding:1,resource:y}]}),ye=r.createBindGroup({label:W,layout:de,entries:[m,{binding:1,resource:n.view(V)}]})}f.d[36]=n.rectW("depth"),f.d[37]=n.rectH("depth"),f.d[38]=n.rectW(V),f.d[39]=n.rectH(V),xe.view=n.view(V),L=c.beginRenderPass(Te),n.viewport(L,ve.index),L.setPipeline(oe),L.setBindGroup(1,ge),be=f.draw(Fe),L.end()}},K={name:W,reads:[V,"depth","main-color"],writes:["main-color"],encode(c,n){J.view=n.view("main-color"),J.storeOp=n.storeOp(K.index,0),J.resolveTarget=n.resolveTarget(K.index,0);let m=c.beginRenderPass(Me);n.viewport(m,K.index),be>0&&(Q[0]=0,m.setPipeline(fe),m.setBindGroup(0,pe,Q,0,1),m.setBindGroup(1,ye),m.draw(3)),m.end()}},Oe=new tt(e.graph,[ve,K],c=>{i.drawn=c});return{frame(c){Oe.frame(c&&f.wanted()&&Ve())},async create(c,n){let m=await(p??=b()),[w,$,z]=n.dim,h={gas:n,epoch:-1,side:0,held:!1,poolBytes:mt(n)+te+n.passes*O,frame:null,ubo:null,tex:[],steps:[],press:[],empty:[],seen:[],fill(){for(let x=0;x<8;x++)h.tex.push(r.createTexture({label:u,size:{width:w,height:$,depthOrArrayLayers:z},dimension:"3d",format:qe(x)?"r32float":"rgba16float",usage:GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.TEXTURE_BINDING}));let q=h.tex.map(x=>x.createView()),T=h.ubo=r.createBuffer({label:u,size:te+n.passes*O,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),Z=ct(n.passes);for(let x=0;x<n.passes;x++)r.queue.writeBuffer(T,te+x*O,Z,4*x,4);h.frame=r.createBindGroup({label:u,layout:g,entries:[{binding:0,resource:{buffer:T,size:16*se}},{binding:1,resource:{buffer:T,size:16}},{binding:2,resource:y}]});let ee=(x,M,le)=>r.createBindGroup({label:u,layout:m[x].bgl,entries:[M,...le].map((ne,Ae)=>({binding:Ae,resource:q[ne]}))});h.steps=[0,1].map(x=>pt(x).map(([M,le,ne])=>[m[M].pipe,ee(M,le,ne)])),h.press=[ee("jacobi",7,[6,5]),ee("jacobi",6,[7,5])],h.seen=[2,3].map(x=>r.createBindGroup({label:u,layout:ce,entries:[{binding:0,resource:q[x]}]})),h.empty=[0,2,6].map(x=>{let M=qe(x)?"zero":"none";return[m[M].pipe,ee(M,x,[])]})},drop(){for(let q of h.tex)q.destroy();h.ubo?.destroy(),h.tex=[],h.steps=[],h.press=[],h.empty=[],h.seen=[],h.frame=h.ubo=null,h.epoch=-1}};return f.add(c,h)}}}var yt=54;function bt(e){let t=new DataView(e.buffer),a=t.getUint32(re.addr+16,!0);for(let i=0;i<a;i++){let s=re.addr+re.bytes+i*16;if(t.getUint32(s+0,!0)===yt)return t.getUint32(s+4,!0)}return 0}function _t(e){let t=e.render.seam,a=e.core?bt(e.core):0,i={supported:!1,drawn:!1,boxes:0,steps:0,skipped:0,totalSteps:0,bytes:0};e.report?.("gas3d",i);let s=e.core?new DataView(e.core.buffer).getUint32(re.addr+je.runtimeCaps+16,!0)&255:0,r=s===0?3:s-1,d=r<2?32:64,u="its region";if(t&&e.core&&a!==0&&(u=t.kind==="webgpu"?gt(t,e.core,a,i,d):null(t,e.core,a,i,d)),typeof u=="string")console.warn(`[weft/gas3d] no fire or smoke: ${u} is missing`);else{i.supported=!0,t.kind==="webgpu"?t.graph.declareTarget("depth",{format:t.depthTarget,sampled:!0,samples:t.main.samples}):t.graph.declareTarget("depth-copy",{format:t.depthTarget,sampled:!0,copyOf:"depth"});let f=e.render.ext,l=f?.post,g=u;f&&l&&(f.post={want:y=>l.want(y),flags(y){l.flags(y),g.frame(t.main.hdr)}})}e.addLoader({kind:33,async load(f,l,g){let y=new Uint8Array(await(await e.fetchBytes(f,l)).arrayBuffer()),p=dt(y,r);if(p===null)throw{assetError:4};if(p===0||typeof u=="string")return{resource:{destroy(){}},residentKib:0,meta:y};try{let b=await u.create(g,p);if(l.aborted)throw b.destroy(),l.reason??new Error("aborted");return{resource:b,residentKib:Math.ceil(b.bytes/1024),meta:y}}catch(b){throw l.aborted?b:(console.warn(`[weft/gas3d] ${f.artifact}: ${b?.message??b}`),{assetError:4})}}})}export{_t as installWorker};
