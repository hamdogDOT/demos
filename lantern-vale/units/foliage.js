var H={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},oe=(e=>(e[e.size=112]="size",e[e.align=4]="align",e[e.jobs=0]="jobs",e[e.draws=4]="draws",e[e.buckets=8]="buckets",e[e.bytes=12]="bytes",e[e.bucketsOff=16]="bucketsOff",e[e.drawsOff=20]="drawsOff",e[e.impostorK2=24]="impostorK2",e[e.entries=28]="entries",e[e.eyeX=32]="eyeX",e[e.eyeY=36]="eyeY",e[e.eyeZ=40]="eyeZ",e[e.k2=44]="k2",e[e.sideX=48]="sideX",e[e.sideY=52]="sideY",e[e.sideZ=56]="sideZ",e[e.near=60]="near",e[e.upX=64]="upX",e[e.upY=68]="upY",e[e.upZ=72]="upZ",e[e.far=76]="far",e[e.fwdX=80]="fwdX",e[e.fwdY=84]="fwdY",e[e.fwdZ=88]="fwdZ",e[e.slopeX=92]="slopeX",e[e.slopeY=96]="slopeY",e[e.invX=100]="invX",e[e.invY=104]="invY",e[e.reserved2=108]="reserved2",e))(oe||{}),u=oe,ye=4294967295,R=e=>`${e>>>2}u`,w=e=>`bitcast<f32>(tab[${R(e)}])`,be=`
@group(0) @binding(0) var<storage, read> tab: array<u32>;
@group(0) @binding(1) var<storage, read> pool: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read_write> cnt: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> list: array<u32>;
@group(0) @binding(4) var<storage, read_write> args: array<u32>;
@group(0) @binding(5) var<storage, read> counts: array<u32>;

@compute @workgroup_size(64)
fn cull(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let j = ${R(256)} + wg.x * 4u;
  let first = tab[j + ${R(0)}];
  let count = tab[j + ${R(4)}];
  let b = tab[j + ${R(8)}] & 0x0FFFFFFFu;
  let top = (tab[j + ${R(8)}] >> 28u) & 7u;
  let imp = (tab[j + ${R(8)}] >> 31u) != 0u;
  let ik2 = ${w(u.impostorK2)};
  let rad = bitcast<f32>(tab[j + ${R(12)}]);
  let bases = tab[${R(u.bucketsOff)}] / 4u;
  let eye = vec3(${w(u.eyeX)}, ${w(u.eyeY)}, ${w(u.eyeZ)});
  let sd = vec3(${w(u.sideX)}, ${w(u.sideY)}, ${w(u.sideZ)});
  let up = vec3(${w(u.upX)}, ${w(u.upY)}, ${w(u.upZ)});
  let fw = vec3(${w(u.fwdX)}, ${w(u.fwdY)}, ${w(u.fwdZ)});
  let near = ${w(u.near)};
  let far = ${w(u.far)};
  let sx = ${w(u.slopeX)};
  let sy = ${w(u.slopeY)};
  let ix = ${w(u.invX)};
  let iy = ${w(u.invY)};
  let k2 = ${w(u.k2)};
  for (var k = li; k < count; k += 64u) {
    let p = pool[first + k];
    let r = rad * unpack2x16float(p.w).y;
    let d = bitcast<vec3<f32>>(p.xyz) - eye;
    let vz = dot(d, fw);
    if (vz + r < near || vz - r > far) { continue; }
    let vx = dot(d, sd);
    if ((sx * vz - vx) * ix < -r || (sx * vz + vx) * ix < -r) { continue; }
    let vy = dot(d, up);
    if ((sy * vz - vy) * iy < -r || (sy * vz + vy) * iy < -r) { continue; }
    let d2 = dot(d, d);
    let rk2 = r * r * k2;
    var l = 3u;
    if (rk2 >= d2) { l = 0u; } else if (rk2 * 4.0 >= d2) { l = 1u; } else if (rk2 * 16.0 >= d2) { l = 2u; }
    var bb = b + min(l, top);
    if (imp && ik2 > 0.0 && r * r * ik2 < d2) { bb = b + top + 1u; }
    let at = atomicAdd(&cnt[bb], 1u);
    list[tab[bases + bb] + at] = first + k;
  }
}

@compute @workgroup_size(64)
fn finish(@builtin(global_invocation_id) g: vec3<u32>) {
  let d = g.x;
  if (d >= tab[${R(u.draws)}]) { return; }
  let e = tab[${R(u.drawsOff)}] / 4u + d * 2u;
  let o = d * 5u;
  args[o] = counts[d];
  args[o + 1u] = atomicLoad(&cnt[tab[e + ${R(4)}]]);
  args[o + 2u] = 0u;
  args[o + 3u] = 0u;
  args[o + 4u] = 0u;
}
`,ze=16384;function Fe(e,t,n,a,m,f,g){let l=e.device,s=GPUBufferUsage.STORAGE,i=4096,r=1048576,o=l.createBuffer({size:m,usage:s|GPUBufferUsage.COPY_DST,label:"foliage-cull-table"}),p=l.createBuffer({size:4*i,usage:s|GPUBufferUsage.COPY_DST,label:"foliage-cull-counters"}),c=ze,U=()=>l.createBuffer({size:4*c,usage:s,label:"foliage-cull-list"}),b=U(),$=l.createBuffer({size:20*i,usage:s|GPUBufferUsage.INDIRECT,label:"foliage-cull-args"}),x=l.createBuffer({size:4*i,usage:s|GPUBufferUsage.COPY_DST,label:"foliage-cull-index-counts"}),T=new Uint32Array(i),q=GPUShaderStage.COMPUTE,v={type:"read-only-storage"},z={type:"storage"},S=l.createBindGroupLayout({label:"foliage-cull",entries:[{binding:0,visibility:q,buffer:v},{binding:1,visibility:q,buffer:v},{binding:2,visibility:q,buffer:z},{binding:3,visibility:q,buffer:z},{binding:4,visibility:q,buffer:z},{binding:5,visibility:q,buffer:v}]}),y=()=>l.createBindGroup({layout:S,entries:[{binding:0,resource:{buffer:o}},{binding:1,resource:{buffer:t()}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:b}},{binding:4,resource:{buffer:$}},{binding:5,resource:{buffer:x}}]}),h=y(),D=l.createShaderModule({code:be,label:"foliage-cull"}),_=l.createPipelineLayout({bindGroupLayouts:[S]}),M=l.createComputePipeline({layout:_,compute:{module:D,entryPoint:"cull"},label:"foliage-cull"}),k=l.createComputePipeline({layout:_,compute:{module:D,entryPoint:"finish"},label:"foliage-cull-finish"}),N={label:"foliage-cull"},I=e.meshes,d=e.meshLive,F=new Uint32Array(n.buffer),O=A=>F[a+A>>>2],W={name:"foliage-cull",reads:[],writes:[],encode:A=>{f.jobs=0,f.draws=0;let P=Math.min(O(u.draws),i);if(P===0)return;let V=Math.min(O(u.entries),r);if(V>c){for(;c<V;)c*=2;let X=b;b=U(),h=y(),g(),X.destroy()}let L=O(u.jobs),ee=Math.min(O(u.buckets),i),xe=Math.min(O(u.bytes),m)&-4,we=a+O(u.drawsOff);for(let X=0;X<P;X++){let Z=F[we+X*8+0>>>2];T[X]=Z===ye?6:Z<d.length&&d[Z]===1?I[Z]?.count??0:0}let te=l.queue;te.writeBuffer(o,0,n.buffer,a,xe),te.writeBuffer(x,0,T,0,P),ee>0&&A.clearBuffer(p,0,4*ee);let G=A.beginComputePass(N);G.setBindGroup(0,h),L>0&&(G.setPipeline(M),G.dispatchWorkgroups(Math.min(L,65535))),G.setPipeline(k),G.dispatchWorkgroups(Math.ceil(P/64)),G.end(),f.jobs=L,f.draws=P,f.frames++}};return e.graph.addPass(W,"main"),{args:$,argSlots:i,listEntries:r,listBglEntry:()=>({binding:15,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),listBindEntry:()=>({binding:15,resource:{buffer:b}}),poolMoved(){h=y()}}}var Y="(3.14159265 / 65536.0)",Ee={wgslFrom:"@group(2) @binding(0) var<uniform> dh: DrawHeader;",wgslTo:`struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;`,glslFrom:"layout(std140) uniform Draw { uvec4 dh; };",glslTo:"layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };"},Ue=`
fn foliage_origin() -> vec3<f32> {
  let v = bitcast<i32>(dh.flags);
  return vec3(f32((v << 11u) >> 21u), 0.0, f32(v >> 21u)) * 64.0;
}
`,le=`
vec3 foliage_origin() { int v = int(dh.y); return vec3(float((v << 11) >> 21), 0.0, float(v >> 21)) * 64.0; }
`,J=Ue+`
fn wind_offset(p: vec3<f32>, root: vec3<f32>, yl: f32, s: f32) -> vec3<f32> {
  let w = dh.wind;
  let lean = length(w.xz);
  let h = clamp(yl * w.w, 0.0, 1.0);
  if (lean == 0.0 || h == 0.0) { return vec3(0.0); }
  let k = h * h * s / w.w;
  let d = w.xz / lean;
  let ph = fract(dot(root.xz, vec2(0.0713, 0.0471))) * 6.2831853;
  let gust = 0.6 + 0.4 * sin(w.y - dot(root.xz, d) * 0.15);
  var q = p + vec3(d.x, 0.0, d.y) * (lean * k * (gust + 0.25 * sin(3.0 * w.y + ph)));
  if ((dh.flags & 2u) != 0u) { q.y += 0.05 * lean * k * sin(23.0 * w.y + ph + dot(p, vec3(4.1, 3.3, 2.7))); }
  return normalize(q) * length(p) - p;
}
`,K=le+`
vec3 wind_offset(vec3 p, vec3 root, float yl, float s) {
  float lean = length(dwind.xz);
  float h = clamp(yl * dwind.w, 0.0, 1.0);
  if (lean == 0.0 || h == 0.0) return vec3(0.0);
  float k = h * h * s / dwind.w;
  vec2 d = dwind.xz / lean;
  float ph = fract(dot(root.xz, vec2(0.0713, 0.0471))) * 6.2831853;
  float gust = 0.6 + 0.4 * sin(dwind.y - dot(root.xz, d) * 0.15);
  vec3 q = p + vec3(d.x, 0.0, d.y) * (lean * k * (gust + 0.25 * sin(3.0 * dwind.y + ph)));
  if ((dh.y & 2u) != 0u) q.y += 0.05 * lean * k * sin(23.0 * dwind.y + ph + dot(p, vec3(4.1, 3.3, 2.7)));
  return normalize(q) * length(p) - p;
}
`,j=256,se=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;
${J}
fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}
`,qe=`${se}
struct CasterIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>, }
struct CasterOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, @location(1) @interpolate(flat) cut: f32, }

@vertex
fn vs_foliage_caster(v: CasterIn, @builtin(instance_index) ii: u32) -> CasterOut {
  let f = foliage[ii]; // first_instance is in instance_index: the slot is the same for every run of these plants
  let a = f32(f.w & 0xFFFFu) * ${Y};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(a), 0.0, cos(a));
  let m = meshes[dh.user0];
  let pl = dh.off.xyz + (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * dh.off.w;
  let root = bitcast<vec3<f32>>(f.xyz);
  var o: CasterOut;
  let lp = qrot(rot, pl * s);
  o.pos = frame.view_proj * vec4(lp + (root + foliage_origin()) + wind_offset(lp, root, pl.y, s), 1.0);
  o.pos.z = max(o.pos.z, -1e6 * abs(o.pos.w - 1.0));
  // the material's part of the alpha test, once a vertex; an opaque part passes any alpha
  let p = materials[dh.user1];
  let uv = v.uv * p.uv_offset_scale.zw;
  let c = cos(p.alpha_uv.y);
  let sn = sin(p.alpha_uv.y);
  o.uv = p.uv_offset_scale.xy + vec2(c * uv.x + sn * uv.y, -sn * uv.x + c * uv.y);
  o.cut = select(-1.0, p.alpha_uv.x / max(p.base_color.a, 1e-6), (dh.flags & 1u) != 0u);
  return o;
}

@fragment
fn fs_foliage_caster(i: CasterOut) {
  // one trilinear sample: the material's sampler is anisotropic, and a level given by hand is not
  let size = vec2<f32>(textureDimensions(t_base));
  let dx = dpdx(i.uv) * size;
  let dy = dpdy(i.uv) * size;
  if (textureSampleLevel(t_base, samp, i.uv, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8))).a < i.cut) { discard; }
}
`,De=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_foliage;
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 2) in vec2 a_uv;
out vec2 v_uv;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
${K}
uniform uint u_first; // DrawRecord.first_instance (WebGL2 has no base instance)
void main() {
  int ii = int(u_first) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${Y};
  vec4 rot = vec4(0.0, sin(a), 0.0, cos(a));
  float s = unpackHalf2x16(w).y;
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 pl = dofs.xyz + (of.xyz + a_pos.xyz * sc.xyz) * dofs.w;
  vec3 lp = qrot(rot, pl * s);
  gl_Position = frame.view_proj * vec4(lp + (f.xyz + foliage_origin()) + wind_offset(lp, f.xyz, pl.y, s), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
  v_uv = a_uv;
}`,$e=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${j}) * 6 + k, m / ${j}), 0); }
void main() {
  if ((dh.y & 1u) == 0u) return;
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,ne=(e,t,n,a)=>`
struct ImpOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) uv01: vec4<f32>,
  @location(2) uv2: vec2<f32>,
  @location(3) @interpolate(flat) w: vec3<f32>,
  @location(4) @interpolate(flat) f01: vec4<f32>,
  @location(5) @interpolate(flat) f2r: vec4<f32>, // frame 2 (i, j), the yaw quaternion's y and w
  @location(6) @interpolate(flat) rad: f32, // the bounding radius x scale (the depth's unit)
}

fn imp_hemi(g: vec2<f32>) -> vec3<f32> {
  let tx = (g.x + g.y) * 0.5;
  let tz = (g.x - g.y) * 0.5;
  return normalize(vec3(tx, 1.0 - abs(tx) - abs(tz), tz));
}

// q = a billboard point relative to the centre in prefab space / radius, vr = toward the eye (prefab space)
fn imp_project(q: vec3<f32>, vr: vec3<f32>, f: vec2<f32>, n: f32) -> vec2<f32> {
  let d = imp_hemi((f + 0.5) / n * 2.0 - 1.0);
  var right = vec3(1.0, 0.0, 0.0);
  if (abs(d.y) <= 0.9999) { right = normalize(vec3(d.z, 0.0, -d.x)); }
  let up = cross(d, right);
  let p = q - vr * (dot(q, d) / max(dot(vr, d), 0.1));
  return vec2(dot(p, right) * 0.5 + 0.5, 0.5 - dot(p, up) * 0.5);
}

@vertex
fn ${e}(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> ImpOut {
  ${t}
  let f = foliage[i];
  let ya = f32(f.w & 0xFFFFu) * ${Y};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  let inv = vec4(0.0, -rot.y, 0.0, rot.w);
  let p = materials[dh.user1];
  let n = max(p.uv_offset_scale.x, 1.0);
  let root = bitcast<vec3<f32>>(f.xyz);
  let rad = max(p.reserved.w * s, 1e-6);
  let at = root + foliage_origin();
  let centre = at + qrot(rot, p.reserved.xyz * s);
  ${n}
  var bx = vec3(1.0, 0.0, 0.0);
  if (abs(vw.y) <= 0.9999) { bx = normalize(vec3(vw.z, 0.0, -vw.x)); }
  let by = cross(vw, bx);
  var cs = array(vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
  let c = cs[vi % 6u];
  let flat_p = centre + (bx * c.x + by * c.y) * rad;
  let q = qrot(inv, flat_p - centre) / rad;
  let vr = qrot(inv, vw);
  // the three frames around the view (hemisphere: y clamped)
  let vh = vec3(vr.x, max(vr.y, 0.0), vr.z);
  let g = vec2(vh.x + vh.z, vh.x - vh.z) / max(abs(vh.x) + vh.y + abs(vh.z), 1e-9);
  let top = vec2(n - 1.0);
  let fg = clamp((g * 0.5 + 0.5) * n - 0.5, vec2(0.0), top);
  let b0 = min(floor(fg), max(top - 1.0, vec2(0.0)));
  let t = fg - b0;
  var f0 = b0;
  var f1 = min(b0 + vec2(1.0, 0.0), top);
  var f2 = min(b0 + vec2(0.0, 1.0), top);
  var w = vec3(1.0 - t.x - t.y, t.x, t.y);
  if (t.x + t.y > 1.0) {
    f0 = min(b0 + vec2(1.0), top);
    f1 = min(b0 + vec2(0.0, 1.0), top);
    f2 = min(b0 + vec2(1.0, 0.0), top);
    w = vec3(t.x + t.y - 1.0, 1.0 - t.x, 1.0 - t.y);
  }
  var o: ImpOut;
  o.world = flat_p + wind_offset(flat_p - at, root, (flat_p.y - at.y) / s, s);
  o.pos = frame.view_proj * vec4(o.world, 1.0);${a}
  o.uv01 = vec4(imp_project(q, vr, f0, n), imp_project(q, vr, f1, n));
  o.uv2 = imp_project(q, vr, f2, n);
  o.w = w;
  o.f01 = vec4(f0, f1);
  o.f2r = vec4(f2, rot.y, rot.w);
  o.rad = rad;
  return o;
}

fn imp_uv(l: vec2<f32>, f: vec2<f32>, n: f32, m: f32) -> vec2<f32> { return (f + clamp(l, vec2(m), vec2(1.0 - m))) / n; }
`,fe=`
  let p = materials[dh.user1];
  let n = max(p.uv_offset_scale.x, 1.0);
  let size = max(f32(textureDimensions(t_base).x) / n, 1.0);
  let dx = dpdx(i.uv01.xy) * size;
  let dy = dpdy(i.uv01.xy) * size;
  let lod = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), 0.0, max(log2(size) - 3.0, 0.0));
  let m = 0.5 * exp2(lod) / size;
  let a0 = imp_uv(i.uv01.xy, i.f01.xy, n, m);
  let a1 = imp_uv(i.uv01.zw, i.f01.zw, n, m);
  let a2 = imp_uv(i.uv2, i.f2r.xy, n, m);
`,Te=`${ne("vs_impostor",`var i = dh.instance_base + ii;
  if ((dh.flags & 4u) != 0u) { i = foliage_list[i]; } // an indirect draw reads its list (M4-C6d)`,`let te = frame.camera_time.xyz - centre;
  let vw = select(vec3(0.0, 0.0, 1.0), te / max(length(te), 1e-9), dot(te, te) > 1e-18);`,"")}
@fragment
fn fs_impostor(i: ImpOut) -> @location(0) vec4<f32> {${fe}  let c = textureSampleLevel(t_base, samp, a0, lod) * i.w.x + textureSampleLevel(t_base, samp, a1, lod) * i.w.y
    + textureSampleLevel(t_base, samp, a2, lod) * i.w.z;
  if (c.a < p.alpha_uv.x) { discard; }
  let nd = (textureSampleLevel(t_normal, samp, a0, lod) * 2.0 - 1.0) * i.w.x + (textureSampleLevel(t_normal, samp, a1, lod) * 2.0 - 1.0) * i.w.y
    + (textureSampleLevel(t_normal, samp, a2, lod) * 2.0 - 1.0) * i.w.z;
  let nn = nd.xyz;
  let N = normalize(qrot(vec4(0.0, i.f2r.z, 0.0, i.f2r.w), select(vec3(0.0, 1.0, 0.0), nn, dot(nn, nn) > 1e-8)));
  let V = normalize(frame.camera_time.xyz - i.world);
  let world = i.world + V * (nd.w * i.rad); // the baked surface, not the billboard (shadow lookup)
  var color = pbr_light(world, N, N, V, c.rgb, vec3(0.04), p.mrno.y, 1.0, c.rgb * (sh9_irradiance(N) / PI));
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(world)); // M4-V1a-1
  if (HDR) { return vec4(color * lighting.exposure_flags.x, 1.0); }
  return vec4(srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))), 1.0);
}
`,ue="normalize(vec3(frame.view_proj[0].z, frame.view_proj[1].z, frame.view_proj[2].z))",ke=`${se}${ne("vs_impostor_caster","let i = ii;",`let vw = -${ue};`,`
  o.pos.z = max(o.pos.z, -1e6 * abs(o.pos.w - 1.0));`)}
@fragment
fn fs_impostor_caster(i: ImpOut) {${fe}
  if (textureSampleLevel(t_base, samp, a0, lod).a * i.w.x + textureSampleLevel(t_base, samp, a1, lod).a * i.w.y
    + textureSampleLevel(t_base, samp, a2, lod).a * i.w.z < p.alpha_uv.x) { discard; }
}
`,ce=(e,t,n,a)=>`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_foliage;
uniform highp sampler2D u_materials;
${e}
out vec3 v_world;
out vec4 v_uv01;
out vec2 v_uv2;
flat out vec3 v_w;
flat out vec4 v_f01;
flat out vec4 v_f2r;
flat out float v_rad;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${j}) * 6 + k, m / ${j}), 0); }
vec3 imp_hemi(vec2 g) {
  float tx = (g.x + g.y) * 0.5, tz = (g.x - g.y) * 0.5;
  return normalize(vec3(tx, 1.0 - abs(tx) - abs(tz), tz));
}
vec2 imp_project(vec3 q, vec3 vr, vec2 f, float n) {
  vec3 d = imp_hemi((f + 0.5) / n * 2.0 - 1.0);
  vec3 right = vec3(1.0, 0.0, 0.0);
  if (abs(d.y) <= 0.9999) right = normalize(vec3(d.z, 0.0, -d.x));
  vec3 up = cross(d, right);
  vec3 p = q - vr * (dot(q, d) / max(dot(vr, d), 0.1));
  return vec2(dot(p, right) * 0.5 + 0.5, 0.5 - dot(p, up) * 0.5);
}
${K}
const vec2 CS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
void main() {
  int ii = int(${t}) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint fw = floatBitsToUint(f.w);
  float ya = float(fw & 0xFFFFu) * ${Y};
  float s = unpackHalf2x16(fw).y;
  vec4 rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  vec4 inv = vec4(0.0, -rot.y, 0.0, rot.w);
  int m = int(dh.w);
  vec4 grid = mat(m, 4), cr = mat(m, 5);
  float n = max(grid.x, 1.0);
  float rad = max(cr.w * s, 1e-6);
  vec3 at = f.xyz + foliage_origin();
  vec3 centre = at + qrot(rot, cr.xyz * s);
  ${n}
  vec3 bx = vec3(1.0, 0.0, 0.0);
  if (abs(vw.y) <= 0.9999) bx = normalize(vec3(vw.z, 0.0, -vw.x));
  vec3 by = cross(vw, bx);
  vec2 c = CS[gl_VertexID % 6];
  vec3 flatP = centre + (bx * c.x + by * c.y) * rad;
  vec3 q = qrot(inv, flatP - centre) / rad;
  vec3 vr = qrot(inv, vw);
  vec3 vh = vec3(vr.x, max(vr.y, 0.0), vr.z);
  vec2 g = vec2(vh.x + vh.z, vh.x - vh.z) / max(abs(vh.x) + vh.y + abs(vh.z), 1e-9);
  vec2 top = vec2(n - 1.0);
  vec2 fg = clamp((g * 0.5 + 0.5) * n - 0.5, vec2(0.0), top);
  vec2 b0 = min(floor(fg), max(top - 1.0, vec2(0.0)));
  vec2 t = fg - b0;
  vec2 f0 = b0, f1 = min(b0 + vec2(1.0, 0.0), top), f2 = min(b0 + vec2(0.0, 1.0), top);
  vec3 w = vec3(1.0 - t.x - t.y, t.x, t.y);
  if (t.x + t.y > 1.0) {
    f0 = min(b0 + vec2(1.0), top);
    f1 = min(b0 + vec2(0.0, 1.0), top);
    f2 = min(b0 + vec2(1.0, 0.0), top);
    w = vec3(t.x + t.y - 1.0, 1.0 - t.x, 1.0 - t.y);
  }
  v_world = flatP + wind_offset(flatP - at, f.xyz, (flatP.y - at.y) / s, s);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(${a}, gl_Position.w);
  v_uv01 = vec4(imp_project(q, vr, f0, n), imp_project(q, vr, f1, n));
  v_uv2 = imp_project(q, vr, f2, n);
  v_w = w;
  v_f01 = vec4(f0, f1);
  v_f2r = vec4(f2, rot.y, rot.w);
  v_rad = rad;
}`,Pe=ce("","dh.x",`vec3 te = frame.camera_time.xyz - centre;
  vec3 vw = dot(te, te) > 1e-18 ? te / max(length(te), 1e-9) : vec3(0.0, 0.0, 1.0);`,"gl_Position.z"),Re=ce("uniform uint u_first; // DrawRecord.first_instance","u_first",`vec3 vw = -${ue};`,"max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0))"),ve=`in vec3 v_world;
in vec4 v_uv01;
in vec2 v_uv2;
flat in vec3 v_w;
flat in vec4 v_f01;
flat in vec4 v_f2r;
flat in float v_rad;
`,de=`vec2 imp_uv(vec2 l, vec2 f, float n, float m) { return (f + clamp(l, vec2(m), vec2(1.0 - m))) / n; }
void main() {
  int m = int(dh.w);
  vec4 grid = mat(m, 4), alphaUv = mat(m, 3);
  float n = max(grid.x, 1.0), size = max(float(textureSize(t_base, 0).x) / n, 1.0);
  vec2 dx = dFdx(v_uv01.xy) * size, dy = dFdy(v_uv01.xy) * size;
  float lod = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), 0.0, max(log2(size) - 3.0, 0.0));
  float mg = 0.5 * exp2(lod) / size;
  vec2 a0 = imp_uv(v_uv01.xy, v_f01.xy, n, mg), a1 = imp_uv(v_uv01.zw, v_f01.zw, n, mg), a2 = imp_uv(v_uv2, v_f2r.xy, n, mg);
`,Le=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
${ve}vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${j}) * 6 + k, m / ${j}), 0); }
${de}  if (textureLod(t_base, a0, lod).a * v_w.x + textureLod(t_base, a1, lod).a * v_w.y + textureLod(t_base, a2, lod).a * v_w.z < alphaUv.x) discard;
}`,Be=`vec3 imp_rot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
${de}  vec4 c = textureLod(t_base, a0, lod) * v_w.x + textureLod(t_base, a1, lod) * v_w.y + textureLod(t_base, a2, lod) * v_w.z;
  if (c.a < alphaUv.x) discard;
  vec4 nd = (textureLod(t_normal, a0, lod) * 2.0 - 1.0) * v_w.x + (textureLod(t_normal, a1, lod) * 2.0 - 1.0) * v_w.y
    + (textureLod(t_normal, a2, lod) * 2.0 - 1.0) * v_w.z;
  vec3 nn = nd.xyz;
  vec3 N = normalize(imp_rot(vec4(0.0, v_f2r.z, 0.0, v_f2r.w), dot(nn, nn) > 1e-8 ? nn : vec3(0.0, 1.0, 0.0)));
  vec3 V = normalize(frame.camera_time.xyz - v_world);
  vec3 world = v_world + V * (nd.w * v_rad);
  vec3 color = pbr_light(world, N, N, V, c.rgb, vec3(0.04), mat(m, 2).y, 1.0, c.rgb * (sh9_irradiance(N) / PI));
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(world)); // M4-V1a-1
  o = vec4(out_rgb(color * lighting.exposure_flags.x), 1.0);
}`,Oe=`
struct GrassOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world: vec3<f32>,
  @location(1) n: vec3<f32>,
  @location(2) t: f32,
  @location(3) @interpolate(flat) tint: f32,
}

fn grass_hash(v: u32) -> u32 {
  let s = v * 747796405u + 2891336453u;
  let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
fn grass_u01(h: u32) -> f32 { return f32(h >> 8u) / 16777216.0; }
const BENDER_BASE = 0u; // M4-C8b: the pool's first row

// (height 0..1, density 0..1) of map sample (x, z), clamped to the map
fn grass_texel(x: i32, z: i32, w: i32, h: i32) -> vec2<f32> {
  let c = textureLoad(t_base, vec2<i32>(clamp(x, 0, w - 1), clamp(z, 0, h - 1)), 0);
  return vec2((round(c.r * 255.0) * 256.0 + round(c.g * 255.0)) / 65535.0, c.b);
}

@vertex
fn vs_grass(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> GrassOut {
  var o: GrassOut;
  o.pos = vec4(2.0, 2.0, 2.0, 1.0); // a dropped blade: one point outside the clip volume
  o.world = vec3(0.0);
  o.n = vec3(0.0, 1.0, 0.0);
  o.t = 0.0;
  o.tint = 0.0;
  let p = materials[dh.user1];
  let full = max(p.mrno.w, 1.0);
  let per = max(u32(full) >> u32(dh.off.w), 1u);
  let j = ii / per;
  let k = ii % per;
  let side = p.alpha_uv.x;
  let ox = dh.off.x + f32(j) * side;
  let oz = dh.off.y;
  let ix = i32(floor(ox / side + 0.5));
  let iz = i32(floor(oz / side + 0.5));
  var h = grass_hash(bitcast<u32>(ix) ^ grass_hash(bitcast<u32>(iz) ^ grass_hash(k ^ grass_hash(u32(p.alpha_uv.w)))));
  let r0 = grass_u01(h); h = grass_hash(h);
  let r1 = grass_u01(h); h = grass_hash(h);
  let r2 = grass_u01(h); h = grass_hash(h);
  let r3 = grass_u01(h); h = grass_hash(h);
  let r4 = grass_u01(h); h = grass_hash(h);
  let r5 = grass_u01(h); h = grass_hash(h);
  let r6 = grass_u01(h);
  let x = ox + r0 * side;
  let z = oz + r1 * side;
  let a = p.base_color;
  let mw = i32(p.emissive.z);
  let mh = i32(p.emissive.w);
  let u = (x - a.x) / (a.z - a.x) * f32(mw - 1);
  let v = (z - a.y) / (a.w - a.y) * f32(mh - 1);
  if (!(u >= 0.0 && v >= 0.0 && u <= f32(mw - 1) && v <= f32(mh - 1))) { return o; }
  let iu = i32(floor(u));
  let iv = i32(floor(v));
  let fu = u - f32(iu);
  let fv = v - f32(iv);
  let s = mix(mix(grass_texel(iu, iv, mw, mh), grass_texel(iu + 1, iv, mw, mh), fu),
    mix(grass_texel(iu, iv + 1, mw, mh), grass_texel(iu + 1, iv + 1, mw, mh), fu), fv);
  if (r2 >= s.y) { return o; }
  let root = vec3(x, p.emissive.x + s.x * p.emissive.y, z) + foliage_origin();
  let d = length(root - frame.camera_time.xyz);
  let keep = min(1.0, p.alpha_uv.z / max(d, 1e-3));
  let rank = f32(k) / full;
  let f = clamp((keep - rank) / (0.25 * keep), 0.0, 1.0) * clamp((p.alpha_uv.y - d) / (0.1 * p.alpha_uv.y), 0.0, 1.0);
  if (f <= 0.0) { return o; }
  let height = mix(p.mrno.x, p.mrno.y, r3) * f;
  let ya = r4 * 6.2831853;
  let face = vec3(cos(ya), 0.0, sin(ya));
  let across = vec3(-face.z, 0.0, face.x);
  let t = min(f32(vi >> 1u) / 3.0, 1.0);
  let wd = p.mrno.z * (0.7 + 0.6 * r6) * (1.0 - t);
  var hd = face * ((0.1 + 0.4 * r5) * height * t * t); // the blade's own lean
  let w = dh.wind;
  let wl = length(w.xz);
  if (wl > 0.0) {
    let dir = w.xz / wl;
    let gust = 0.6 + 0.4 * sin(w.y - dot(vec2(x, z), dir) * 0.15);
    let sway = 0.25 * sin(3.0 * w.y + r5 * 6.2831853);
    let lean = min(wl * 4.0, 0.8) * (gust + sway) * height * t * t;
    hd += vec3(dir.x, 0.0, dir.y) * lean;
  }
  // M4-C8b: benders (the pool's first row, two texels each: (x, y, z, radius), (strength, 0, 0, 0)); w.w = benders in use
  var push = vec2(0.0);
  for (var b = 0u; b < min(u32(w.w), 16u); b++) {
    let q = bitcast<vec4<f32>>(foliage[BENDER_BASE + 2u * b]);
    let dv = root.xz - q.xz;
    let dl = length(dv);
    if (q.w > 0.0 && dl < q.w && root.y > q.y - 0.5 * q.w && root.y < q.y + 2.0 * q.w) {
      let fall = 1.0 - dl / q.w;
      push += select(vec2(1.0, 0.0), dv / dl, dl > 1e-4) * (bitcast<f32>(foliage[BENDER_BASE + 2u * b + 1u].x) * fall * fall);
    }
  }
  let pushL = length(push);
  if (pushL > 0.0) { hd += vec3(push.x, 0.0, push.y) * (min(pushL, 1.0) / pushL * 0.9 * height * t); } // flattened from the root
  let up = t * height;
  let hl = length(hd);
  if (hl > 0.95 * up && hl > 0.0) { hd *= 0.95 * up / hl; } // never longer than the blade
  let y = sqrt(max(up * up - dot(hd, hd), 0.04 * up * up)); // about the blade's length
  o.world = root + across * ((f32(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z);
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.n = face;
  o.t = t;
  o.tint = r6;
  return o;
}

@fragment
fn fs_grass(i: GrassOut) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];
  let V = normalize(frame.camera_time.xyz - i.world);
  var n = normalize(i.n);
  if (dot(n, V) < 0.0) { n = -n; }
  let N = normalize(n + vec3(0.0, 1.0, 0.0)); // half way to +y: soft grass
  let base = mix(p.uv_offset_scale.xyz, p.reserved.xyz, i.t) * (0.85 + 0.3 * i.tint);
  let ao = mix(0.4, 1.0, i.t);
  var color = pbr_light(i.world, N, N, V, base, vec3(0.04), 1.0, ao, base * (sh9_irradiance(N) / PI) * ao);
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(i.world)); // M4-V1a-1
  if (HDR) { return vec4(color * lighting.exposure_flags.x, 1.0); }
  return vec4(srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))), 1.0);
}
`,Se=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform highp sampler2D t_base;
uniform highp sampler2D u_foliage; // M4-C8b: the benders, row BENDER_ROW
const int BENDER_ROW = 0;
out vec3 v_world;
out vec3 v_n;
out float v_t;
flat out float v_tint;

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${j}) * 6 + k, m / ${j}), 0); }
uint grass_hash(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float grass_u01(uint h) { return float(h >> 8u) / 16777216.0; }
vec2 grass_texel(int x, int z, int w, int h) {
  vec4 c = texelFetch(t_base, ivec2(clamp(x, 0, w - 1), clamp(z, 0, h - 1)), 0);
  return vec2((round(c.r * 255.0) * 256.0 + round(c.g * 255.0)) / 65535.0, c.b);
}
${le}void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  v_world = vec3(0.0);
  v_n = vec3(0.0, 1.0, 0.0);
  v_t = 0.0;
  v_tint = 0.0;
  int m = int(dh.w);
  vec4 area = mat(m, 0), mp = mat(m, 1), bl = mat(m, 2), pl = mat(m, 3);
  float full = max(bl.w, 1.0);
  uint per = max(uint(full) >> uint(dofs.w), 1u);
  uint ii = uint(gl_InstanceID), vi = uint(gl_VertexID);
  uint j = ii / per, k = ii % per;
  float side = pl.x;
  float ox = dofs.x + float(j) * side, oz = dofs.y;
  int ix = int(floor(ox / side + 0.5)), iz = int(floor(oz / side + 0.5));
  uint h = grass_hash(uint(ix) ^ grass_hash(uint(iz) ^ grass_hash(k ^ grass_hash(uint(pl.w)))));
  float r0 = grass_u01(h); h = grass_hash(h);
  float r1 = grass_u01(h); h = grass_hash(h);
  float r2 = grass_u01(h); h = grass_hash(h);
  float r3 = grass_u01(h); h = grass_hash(h);
  float r4 = grass_u01(h); h = grass_hash(h);
  float r5 = grass_u01(h); h = grass_hash(h);
  float r6 = grass_u01(h);
  float x = ox + r0 * side, z = oz + r1 * side;
  int mw = int(mp.z), mh = int(mp.w);
  float u = (x - area.x) / (area.z - area.x) * float(mw - 1);
  float v = (z - area.y) / (area.w - area.y) * float(mh - 1);
  if (!(u >= 0.0 && v >= 0.0 && u <= float(mw - 1) && v <= float(mh - 1))) return;
  int iu = int(floor(u)), iv = int(floor(v));
  float fu = u - float(iu), fv = v - float(iv);
  vec2 s = mix(mix(grass_texel(iu, iv, mw, mh), grass_texel(iu + 1, iv, mw, mh), fu),
    mix(grass_texel(iu, iv + 1, mw, mh), grass_texel(iu + 1, iv + 1, mw, mh), fu), fv);
  if (r2 >= s.y) return;
  vec3 root = vec3(x, mp.x + s.x * mp.y, z) + foliage_origin();
  float d = length(root - frame.camera_time.xyz);
  float keep = min(1.0, pl.z / max(d, 1e-3));
  float rank = float(k) / full;
  float f = clamp((keep - rank) / (0.25 * keep), 0.0, 1.0) * clamp((pl.y - d) / (0.1 * pl.y), 0.0, 1.0);
  if (f <= 0.0) return;
  float height = mix(bl.x, bl.y, r3) * f;
  float ya = r4 * 6.2831853;
  vec3 face = vec3(cos(ya), 0.0, sin(ya));
  vec3 across = vec3(-face.z, 0.0, face.x);
  float t = min(float(vi >> 1u) / 3.0, 1.0);
  float wd = bl.z * (0.7 + 0.6 * r6) * (1.0 - t);
  vec3 hd = face * ((0.1 + 0.4 * r5) * height * t * t);
  float wl = length(dwind.xz);
  if (wl > 0.0) {
    vec2 dir = dwind.xz / wl;
    float gust = 0.6 + 0.4 * sin(dwind.y - dot(vec2(x, z), dir) * 0.15);
    float sway = 0.25 * sin(3.0 * dwind.y + r5 * 6.2831853);
    hd += vec3(dir.x, 0.0, dir.y) * (min(wl * 4.0, 0.8) * (gust + sway) * height * t * t);
  }
  vec2 push = vec2(0.0); // M4-C8b: benders (as vs_grass)
  for (int b = 0; b < min(int(dwind.w), 16); b++) {
    vec4 q = texelFetch(u_foliage, ivec2(2 * b, BENDER_ROW), 0);
    vec2 dv = root.xz - q.xz;
    float dl = length(dv);
    if (q.w > 0.0 && dl < q.w && root.y > q.y - 0.5 * q.w && root.y < q.y + 2.0 * q.w) {
      float fall = 1.0 - dl / q.w;
      push += (dl > 1e-4 ? dv / dl : vec2(1.0, 0.0)) * (texelFetch(u_foliage, ivec2(2 * b + 1, BENDER_ROW), 0).x * fall * fall);
    }
  }
  float pushL = length(push);
  if (pushL > 0.0) hd += vec3(push.x, 0.0, push.y) * (min(pushL, 1.0) / pushL * 0.9 * height * t);
  float up = t * height;
  float hl = length(hd);
  if (hl > 0.95 * up && hl > 0.0) hd *= 0.95 * up / hl;
  float y = sqrt(max(up * up - dot(hd, hd), 0.04 * up * up));
  v_world = root + across * ((float(vi & 1u) - 0.5) * wd) + vec3(hd.x, y, hd.z);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_n = face;
  v_t = t;
  v_tint = r6;
}`,Me=`in vec3 v_world;
in vec3 v_n;
in float v_t;
flat in float v_tint;
`,Ae=`void main() {
  int m = int(dh.w);
  vec3 V = normalize(frame.camera_time.xyz - v_world);
  vec3 n = normalize(v_n);
  if (dot(n, V) < 0.0) n = -n;
  vec3 N = normalize(n + vec3(0.0, 1.0, 0.0));
  vec3 base = mix(mat(m, 4).xyz, mat(m, 5).xyz, v_t) * (0.85 + 0.3 * v_tint);
  float ao = mix(0.4, 1.0, v_t);
  vec3 color = pbr_light(v_world, N, N, V, base, vec3(0.04), 1.0, ao, base * (sh9_irradiance(N) / PI) * ao);
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(v_world)); // M4-V1a-1
  o = vec4(out_rgb(color * lighting.exposure_flags.x), 1.0);
}`,me={grass:{wgsl:Oe,vsEntry:"vs_grass",fsEntry:"fs_grass",glslVs:Se,glslFsIns:Me,glslFsMain:Ae},impostor:{wgsl:Te,vsEntry:"vs_impostor",fsEntry:"fs_impostor",glslVs:Pe,glslFsIns:ve,glslFsMain:Be},impostorCaster:{wgsl:ke,vsEntry:"vs_impostor_caster",fsEntry:"fs_impostor_caster",glslVs:Re,glslFs:Le},pbrEntry:"vs_pbr_foliage",draw:Ee,windWgsl:J,windGlsl:K,caster:{wgsl:qe,vsEntry:"vs_foliage_caster",fsEntry:"fs_foliage_caster",glslVs:De,glslFs:$e},pbrWgsl:`
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(0) @binding(15) var<storage, read> foliage_list: array<u32>; // M4-C6d: pool indices of the GPU cull lists
// dh.off = the prefab node's offset (xyz) and scale (w) in the instance's space (FrameRecorder, ring slot +16)
fn foliage_xf(i: u32) -> Transform {
  let f = foliage[i];
  let a = f32(f.w & 0xFFFFu) * ${Y};
  let s = unpack2x16float(f.w).y;
  var t: Transform;
  t.rot = vec4(0.0, sin(a), 0.0, cos(a));
  t.pos = bitcast<vec3<f32>>(f.xyz) + foliage_origin() + qrot(t.rot, dh.off.xyz * s);
  t.scale = s * dh.off.w;
  return t;
}

${J}
@vertex
fn vs_pbr_foliage(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut {
  var i = dh.instance_base + ii;
  if ((dh.flags & 4u) != 0u) { i = foliage_list[i]; } // M4-C6d: an indirect draw reads its list
  var o = shade(v, foliage_xf(i));
  let root = bitcast<vec3<f32>>(foliage[i].xyz);
  let at = root + foliage_origin();
  let m = meshes[dh.user0];
  let yl = dh.off.y + (m.dequant_offset.y + v.pos.y * m.dequant_scale.y) * dh.off.w;
  o.world = o.world + wind_offset(o.world - at, root, yl, unpack2x16float(foliage[i].w).y);
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  return o;
}
`,pbrGlslVs:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; }; // first pool instance, flags, mesh gpu_id, material gpu_id; node offset xyz, scale w; wind
uniform highp sampler2D u_foliage; // RGBA32F, 1024 instances a row
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 1) in vec4 a_nt;
layout(location = 2) in vec2 a_uv;
out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}
${K}
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${Y};
  vec4 rot = vec4(0.0, sin(a), 0.0, cos(a));
  float s = unpackHalf2x16(w).y;
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 pl = dofs.xyz + (of.xyz + a_pos.xyz * sc.xyz) * dofs.w;
  vec3 lp = qrot(rot, pl * s);
  vec3 at = f.xyz + foliage_origin();
  v_world = lp + at + wind_offset(lp, f.xyz, pl.y, s);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_n = qrot(rot, oct_decode(a_nt.xy));
  float neg = step(0.5, a_pos.w); // bit 15 = tangent sign, bits 0-14 = vertex occlusion
  v_t = vec4(qrot(rot, oct_decode(a_nt.zw)), 1.0 - 2.0 * neg);
  v_ao = 1.0 - (a_pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  v_uv = a_uv;
}`},re=21,E=1024,pe=262144/1024,C=128,ae=262144/C,ge=4;function he(e){let t=new Uint8Array(ae).fill(1,0,E/C);return{alloc(n){let a=Math.max(1,Math.ceil(n/C));for(let m=0,f=0;m<ae;m++)if(f=t[m]?0:f+1,f===a)return t.fill(1,m+1-a,m+1),e((m+1)*C),(m+1-a)*C;return-1},free(n,a){t.fill(0,n/C,n/C+Math.max(1,Math.ceil(a/C)))}}}var _e=(e,t)=>{for(;e*E<t;)e*=2;return Math.min(e,pe)};function Ce(e,t){let n=e.device,a=ge,m=()=>n.createBuffer({size:a*E*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,label:"foliage-pool"}),f=m(),g=t?Fe(e,()=>f,t.core,t.off,t.bytes,t.stats,()=>l.moved?.(!1)):void 0,l={get instances(){return a*E},stages:me,...he(s=>{let i=_e(a,s),r=f;if(i===a)return;a=i,f=m();let o=n.createCommandEncoder({label:"foliage-pool"});o.copyBufferToBuffer(r,0,f,0,r.size),n.queue.submit([o.finish()]),g?.poolMoved(),l.moved?.(!0),r.destroy()}),bglEntry:()=>({binding:14,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),bindEntry:()=>({binding:14,resource:{buffer:f}}),glProgram(){},write(s,i){n.queue.writeBuffer(f,s*16,i)},upload(s,i,r,o){n.queue.writeBuffer(f,s,o,i,r)},...g?{cull:g}:{}};return l}function je(e){let t=e.gl,n=e.st,a=e.graph.supports("rgba32f")?ge:pe,m=()=>{let g=t.createTexture();return t.activeTexture(t.TEXTURE0+re),t.bindTexture(t.TEXTURE_2D,g),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,E,a),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),n.invalidate(),g},f=m();return{get instances(){return a*E},stages:me,...he(g=>{let l=_e(a,g),s=f,i=a;if(l===a)return;a=l,f=m();let r=t.createFramebuffer(),o=t.createFramebuffer();t.bindFramebuffer(t.READ_FRAMEBUFFER,r),t.framebufferTexture2D(t.READ_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,s,0),t.bindFramebuffer(t.DRAW_FRAMEBUFFER,o),t.framebufferTexture2D(t.DRAW_FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,f,0),t.blitFramebuffer(0,0,E,i,0,0,E,i,t.COLOR_BUFFER_BIT,t.NEAREST),t.bindFramebuffer(t.FRAMEBUFFER,null),t.deleteFramebuffer(r),t.deleteFramebuffer(o),t.deleteTexture(s),n.invalidate()}),bglEntry:()=>({binding:14,visibility:0}),bindEntry:()=>({binding:14,resource:null}),glProgram(g){t.uniform1i(t.getUniformLocation(g,"u_foliage"),re)},write(g,l){n.bindTexture0(f);let s=new Float32Array(l.buffer,l.byteOffset,l.length),i=g+s.length/4;for(let r=g;r<i;){let o=r%E,p=o||i-r<E?Math.min(E-o,i-r):i-r-(i-r)%E;t.texSubImage2D(t.TEXTURE_2D,0,o,(r-o)/E,Math.min(p,E),Math.ceil(p/E),t.RGBA,t.FLOAT,s,4*(r-g)),r+=p}},upload(g,l,s,i,r){let o=g>>>4;n.bindTexture0(f),t.texSubImage2D(t.TEXTURE_2D,0,o%E,o/E|0,s>>>4,1,t.RGBA,t.FLOAT,r,l>>>2)}}}function Ne(e,t){let n=e.seam;if(!n||!e.ext||e.ext.foliage)return;let a=e.ext.foliage=n.kind==="webgpu"?Ce(n,t):je(n);(e.ext.targets??=[])[9]={cap:1024*16,unit:16,dstUnit:16,block:1,upload:(m,f,g,l,s)=>a.upload(f,g,l,s.u8,s.f32)}}var Q=19799,ie=1,Ie=16,Ve=1,Ge=256*1024,Xe=(()=>{let e=new Uint16Array(256),t=new Float32Array(1),n=new Uint32Array(t.buffer);for(let a=0;a<256;a++)t[0]=2**(a/255*8-4),e[a]=(n[0]+4096>>>13)-114688;return e})(),B=()=>{throw{assetError:4}};function Ye(e){if(!e)return[0,0];let t=new DataView(e.buffer),n=t.getUint32(H.addr+16,!0);for(let a=0;a<n;a++){let m=H.addr+H.bytes+a*16;if(t.getUint32(m+0,!0)===44)return[t.getUint32(m+4,!0),t.getUint32(m+8,!0)]}return[0,0]}function We(e){let[t,n]=Ye(e.core),a={jobs:0,draws:0,frames:0};Ne(e.render,e.core&&n>0?{core:e.core,off:t,bytes:n,stats:a}:void 0),e.render.ext?.foliage?.cull&&e.report?.("foliage.cull",a);let m=e.render.ext?.foliage,f={scatters:0,instances:0},g=()=>e.report?.("foliage",{...f});g(),e.addLoader({kind:19,async load(l,s){let i=new Uint8Array(await(await e.fetchBytes(l,s)).arrayBuffer()),r=new DataView(i.buffer,i.byteOffset,i.byteLength),o=8;(i.byteLength<o+40||r.getUint16(0,!0)!==Q||r.getUint16(2,!0)!==ie)&&B();let p=r.getUint32(4,!0),c=_=>r.getUint32(o+_,!0),U=c(0),b=c(4),$=c(8),x=c(12),T=o+40,q=T+Ie*b,v=q+32*U;if((p>Ge||p!==v+16*$||c(16)!==p||x>262144||i.byteLength!==p+8*x)&&B(),!m)return{resource:{destroy(){}},residentKib:0,meta:i.subarray(0,p)};let z=new Uint32Array(Math.max(1,x)*4),S=new Float32Array(z.buffer),y=0;for(let _=0;_<U;_++){let M=q+32*_,k=[0,1,2].map(F=>r.getFloat32(M+0+4*F,!0)),N=[0,1,2].map(F=>r.getFloat32(M+12+4*F,!0)),I=r.getUint32(M+24,!0),d=r.getUint32(M+28,!0);(I+d>$||!k.every(Number.isFinite)||!N.every(Number.isFinite))&&B();for(let F=I;F<I+d;F++){let O=v+16*F,W=r.getUint32(O+4,!0),A=r.getUint32(O+8,!0);(W+A>x||r.getUint32(O+0,!0)>=b)&&B();for(let P=W;P<W+A;P++){z[4*P+3]&&B();let V=p+8*P;for(let L=0;L<3;L++)S[4*P+L]=k[L]+r.getUint16(V+0+2*L,!0)/65535*(N[L]-k[L]);z[4*P+3]=i[V+6]<<8|Xe[i[V+7]]<<16}y+=A}}if(y!==x&&B(),await e.render.ext?.pbr?.use?.foliage(l.artifact),s.aborted)throw s.reason??new Error("aborted");let h=m.alloc(x);if(h<0)throw{assetError:5};m.write(h,z),r.setUint32(o+20,h,!0),f.scatters++,f.instances+=x,g();let D=!0;return{resource:{destroy(){D&&(D=!1,m.free(h,x),f.scatters--,f.instances-=x,g())}},residentKib:Math.ceil(x*16/1024),meta:i.subarray(0,p)}}}),e.addLoader({kind:20,gpuKind:"material",async load(l,s,i){let r=new Uint8Array(await(await e.fetchBytes(l,s)).arrayBuffer()),o=new DataView(r.buffer,r.byteOffset,r.byteLength),p=8;(r.byteLength<p+48||o.getUint16(0,!0)!==Q||o.getUint16(2,!0)!==Ve)&&B();let c=d=>o.getUint32(p+d,!0),U=d=>o.getFloat32(p+d,!0),b=c(16),$=c(20),x=c(24),T=U(28),q=U(44),v=[U(32),U(36),U(40)];if((b<1||b>64||$<1||$>4096||(x&1)===0||!(T>0&&T<1e9)||!(q>0&&q<=1)||!v.every(Number.isFinite))&&B(),!e.render.ext?.pbr)return{resource:{destroy(){}},residentKib:0};let z=e.render.ext.pbr.use?.need([32],l.artifact),S=[o.getBigUint64(p+0,!0),o.getBigUint64(p+8,!0)],y=await Promise.allSettled(S.map(d=>e.loadDep(d,s))),h=[],D=null;for(let d of y)d.status==="fulfilled"?d.value?h.push(d.value.resource):D??={assetError:4}:D??=d.reason;try{await z}catch(d){D??=d}if(D!==null||s.aborted){for(let d of h)d.destroy();throw D??s.reason??new Error("aborted")}let[_,M]=y.map(d=>{let F=d.value;return F.inner??F.resource}),k=new Float32Array(24);k.set([1,1,1,1],0),k.set([0,q,1,0],8),k.set([.5,0,0,0],12),k.set([b,$,x,0],16),k.set([v[0],v[1],v[2],T],20);let N;try{N=e.render.createMaterial(k,[_,null,M,null,null],i)}catch(d){for(let F of h)F.destroy();throw d}let I=y.reduce((d,F)=>d+(F.value.residentKib??0),0);return{resource:{destroy:()=>{N.destroy();for(let d of h)d.destroy()}},residentKib:I}}}),e.addLoader({kind:21,gpuKind:"material",async load(l,s,i){let r=new Uint8Array(await(await e.fetchBytes(l,s)).arrayBuffer()),o=new DataView(r.buffer,r.byteOffset,r.byteLength),p=8;(r.byteLength!==p+96||o.getUint16(0,!0)!==Q||o.getUint16(2,!0)!==ie||o.getUint32(4,!0)!==r.byteLength)&&B();let c=_=>o.getFloat32(p+_,!0),U=_=>o.getUint32(p+_,!0),b=[c(8),c(12),c(16),c(20)],$=U(32),x=U(36),T=U(52),q=U(68),v=[c(24),c(28),c(40),c(44),c(48),c(56),c(60),c(64)],z=[72,76,80,84,88,92].map(c);if((!b.every(Number.isFinite)||!(b[0]<b[2]&&b[1]<b[3])||$<2||x<2||$>2048||x>2048||T<1||T>1024||!v.every(Number.isFinite)||v[1]<0||!(v[2]>=0&&v[3]>=v[2])||!(v[5]>0&&v[6]>0&&v[7]>0)||!z.every(_=>_>=0&&_<=64))&&B(),!e.render.ext?.pbr)return{resource:{destroy(){}},residentKib:0,meta:r};let S=e.render.ext.pbr.use?.need([34],l.artifact),y=await e.loadDep(o.getBigUint64(p+0,!0),s);y||B();try{await S}catch(_){throw y.resource.destroy(),_}if(s.aborted)throw y.resource.destroy(),s.reason??new Error("aborted");let h=new Float32Array(24);h.set(b,0),h.set([v[0],v[1],$,x],4),h.set([v[2],v[3],v[4],T],8),h.set([v[5],v[6],v[7],q],12),h.set([z[0],z[1],z[2],0],16),h.set([z[3],z[4],z[5],0],20);let D;try{D=e.render.createMaterial(h,[y.inner??y.resource,null,null,null,null],i)}catch(_){throw y.resource.destroy(),_}return{resource:{destroy:()=>{D.destroy(),y.resource.destroy()}},residentKib:y.residentKib??0,meta:r}}})}var Ze=1319925932;export{Ze as abi,We as installWorker};
