var H={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},ae=(e=>(e[e.size=112]="size",e[e.align=4]="align",e[e.jobs=0]="jobs",e[e.draws=4]="draws",e[e.buckets=8]="buckets",e[e.bytes=12]="bytes",e[e.bucketsOff=16]="bucketsOff",e[e.drawsOff=20]="drawsOff",e[e.impostorK2=24]="impostorK2",e[e.reserved1=28]="reserved1",e[e.eyeX=32]="eyeX",e[e.eyeY=36]="eyeY",e[e.eyeZ=40]="eyeZ",e[e.k2=44]="k2",e[e.sideX=48]="sideX",e[e.sideY=52]="sideY",e[e.sideZ=56]="sideZ",e[e.near=60]="near",e[e.upX=64]="upX",e[e.upY=68]="upY",e[e.upZ=72]="upZ",e[e.far=76]="far",e[e.fwdX=80]="fwdX",e[e.fwdY=84]="fwdY",e[e.fwdZ=88]="fwdZ",e[e.slopeX=92]="slopeX",e[e.slopeY=96]="slopeY",e[e.invX=100]="invX",e[e.invY=104]="invY",e[e.reserved2=108]="reserved2",e))(ae||{}),K=1024;var se=48,ne=256,Be=1<<20,Se=K*32,Re=K*4,Oe=ne*se,n=ae,fe=4294967295,$=e=>`${e>>>2}u`,_=e=>`bitcast<f32>(tab[${$(e)}])`,ve=`
@group(0) @binding(0) var<storage, read> tab: array<u32>;
@group(0) @binding(1) var<storage, read> pool: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read_write> cnt: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> list: array<u32>;
@group(0) @binding(4) var<storage, read_write> args: array<u32>;
@group(0) @binding(5) var<storage, read> counts: array<u32>;

@compute @workgroup_size(64)
fn cull(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let j = ${$(256)} + wg.x * 4u;
  let first = tab[j + ${$(0)}];
  let count = tab[j + ${$(4)}];
  let b = tab[j + ${$(8)}] & 0x0FFFFFFFu;
  let top = (tab[j + ${$(8)}] >> 28u) & 7u;
  let imp = (tab[j + ${$(8)}] >> 31u) != 0u;
  let ik2 = ${_(n.impostorK2)};
  let rad = bitcast<f32>(tab[j + ${$(12)}]);
  let bases = tab[${$(n.bucketsOff)}] / 4u;
  let eye = vec3(${_(n.eyeX)}, ${_(n.eyeY)}, ${_(n.eyeZ)});
  let sd = vec3(${_(n.sideX)}, ${_(n.sideY)}, ${_(n.sideZ)});
  let up = vec3(${_(n.upX)}, ${_(n.upY)}, ${_(n.upZ)});
  let fw = vec3(${_(n.fwdX)}, ${_(n.fwdY)}, ${_(n.fwdZ)});
  let near = ${_(n.near)};
  let far = ${_(n.far)};
  let sx = ${_(n.slopeX)};
  let sy = ${_(n.slopeY)};
  let ix = ${_(n.invX)};
  let iy = ${_(n.invY)};
  let k2 = ${_(n.k2)};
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
  if (d >= tab[${$(n.draws)}]) { return; }
  let e = tab[${$(n.drawsOff)}] / 4u + d * 2u;
  let o = d * 5u;
  args[o] = counts[d];
  args[o + 1u] = atomicLoad(&cnt[tab[e + ${$(4)}]]);
  args[o + 2u] = 0u;
  args[o + 3u] = 0u;
  args[o + 4u] = 0u;
}
`;function ce(e,t,s,r,o,d){let c=e.device,g=GPUBufferUsage.STORAGE,a=4096,f=1048576,i=c.createBuffer({size:o,usage:g|GPUBufferUsage.COPY_DST,label:"foliage-cull-table"}),p=c.createBuffer({size:4*a,usage:g|GPUBufferUsage.COPY_DST,label:"foliage-cull-counters"}),m=c.createBuffer({size:4*f,usage:g,label:"foliage-cull-list"}),v=c.createBuffer({size:20*a,usage:g|GPUBufferUsage.INDIRECT,label:"foliage-cull-args"}),F=c.createBuffer({size:4*a,usage:g|GPUBufferUsage.COPY_DST,label:"foliage-cull-index-counts"}),z=new Uint32Array(a),w=GPUShaderStage.COMPUTE,h={type:"read-only-storage"},E={type:"storage"},P=c.createBindGroupLayout({label:"foliage-cull",entries:[{binding:0,visibility:w,buffer:h},{binding:1,visibility:w,buffer:h},{binding:2,visibility:w,buffer:E},{binding:3,visibility:w,buffer:E},{binding:4,visibility:w,buffer:E},{binding:5,visibility:w,buffer:h}]}),u=c.createBindGroup({layout:P,entries:[{binding:0,resource:{buffer:i}},{binding:1,resource:{buffer:t}},{binding:2,resource:{buffer:p}},{binding:3,resource:{buffer:m}},{binding:4,resource:{buffer:v}},{binding:5,resource:{buffer:F}}]}),x=c.createShaderModule({code:ve,label:"foliage-cull"}),y=c.createPipelineLayout({bindGroupLayouts:[P]}),b=c.createComputePipeline({layout:y,compute:{module:x,entryPoint:"cull"},label:"foliage-cull"}),L=c.createComputePipeline({layout:y,compute:{module:x,entryPoint:"finish"},label:"foliage-cull-finish"}),q={label:"foliage-cull"},U=e.meshes,R=e.meshLive,O=new Uint32Array(s.buffer),l=N=>O[r+N>>>2],T={name:"foliage-cull",reads:[],writes:[],encode:N=>{d.jobs=0,d.draws=0;let D=Math.min(l(n.draws),a);if(D===0)return;let j=l(n.jobs),G=Math.min(l(n.buckets),a),A=Math.min(l(n.bytes),o)&-4,M=r+l(n.drawsOff);for(let Y=0;Y<D;Y++){let Z=O[M+Y*8+0>>>2];z[Y]=Z===fe?6:Z<R.length&&R[Z]===1?U[Z]?.count??0:0}let I=c.queue;I.writeBuffer(i,0,s.buffer,r,A),I.writeBuffer(F,0,z,0,D),G>0&&N.clearBuffer(p,0,4*G);let k=N.beginComputePass(q);k.setBindGroup(0,u),j>0&&(k.setPipeline(b),k.dispatchWorkgroups(Math.min(j,65535))),k.setPipeline(L),k.dispatchWorkgroups(Math.ceil(D/64)),k.end(),d.jobs=j,d.draws=D,d.frames++}};return e.graph.addPass(T,"main"),{args:v,argSlots:a,listEntries:f,listBglEntry:()=>({binding:15,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),listBindEntry:()=>({binding:15,resource:{buffer:m}})}}var V="(3.14159265 / 65536.0)",ue={wgslFrom:"@group(2) @binding(0) var<uniform> dh: DrawHeader;",wgslTo:`struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;`,glslFrom:"layout(std140) uniform Draw { uvec4 dh; };",glslTo:"layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };"},de=`
fn foliage_origin() -> vec3<f32> {
  let v = bitcast<i32>(dh.flags);
  return vec3(f32((v << 11u) >> 21u), 0.0, f32(v >> 21u)) * 64.0;
}
`,ie=`
vec3 foliage_origin() { int v = int(dh.y); return vec3(float((v << 11) >> 21), 0.0, float(v >> 21)) * 64.0; }
`,ee=de+`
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
`,W=ie+`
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
`,X=256,ge=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;
${ee}
struct CasterIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>, }
struct CasterOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, }

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_foliage_caster(v: CasterIn, @builtin(instance_index) ii: u32) -> CasterOut {
  let f = foliage[ii]; // first_instance is in instance_index: the slot is the same for every run of these plants
  let a = f32(f.w & 0xFFFFu) * ${V};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(a), 0.0, cos(a));
  let m = meshes[dh.user0];
  let pl = dh.off.xyz + (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * dh.off.w;
  let root = bitcast<vec3<f32>>(f.xyz);
  var o: CasterOut;
  let lp = qrot(rot, pl * s);
  o.pos = frame.view_proj * vec4(lp + (root + foliage_origin()) + wind_offset(lp, root, pl.y, s), 1.0);
  o.pos.z = max(o.pos.z, -1e6 * abs(o.pos.w - 1.0));
  o.uv = v.uv;
  return o;
}

@fragment
fn fs_foliage_caster(i: CasterOut) {
  if ((dh.flags & 1u) == 0u) { return; }
  let p = materials[dh.user1];
  let s = i.uv * p.uv_offset_scale.zw;
  let c = cos(p.alpha_uv.y);
  let sn = sin(p.alpha_uv.y);
  let uv = p.uv_offset_scale.xy + vec2(c * s.x + sn * s.y, -sn * s.x + c * s.y);
  if (p.base_color.a * textureSample(t_base, samp, uv).a < p.alpha_uv.x) { discard; }
}
`,pe=`#version 300 es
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
${W}
uniform uint u_first; // DrawRecord.first_instance (WebGL2 has no base instance)
void main() {
  int ii = int(u_first) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${V};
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
}`,me=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${X}) * 6 + k, m / ${X}), 0); }
void main() {
  if ((dh.y & 1u) == 0u) return;
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,he=`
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
fn vs_impostor(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> ImpOut {
  var i = dh.instance_base + ii;
  if ((dh.flags & 4u) != 0u) { i = foliage_list[i]; } // an indirect draw reads its list (M4-C6d)
  let f = foliage[i];
  let ya = f32(f.w & 0xFFFFu) * ${V};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  let inv = vec4(0.0, -rot.y, 0.0, rot.w);
  let p = materials[dh.user1];
  let n = max(p.uv_offset_scale.x, 1.0);
  let root = bitcast<vec3<f32>>(f.xyz);
  let rad = max(p.reserved.w * s, 1e-6);
  let at = root + foliage_origin();
  let centre = at + qrot(rot, p.reserved.xyz * s);
  let te = frame.camera_pos - centre;
  let vw = select(vec3(0.0, 0.0, 1.0), te / max(length(te), 1e-9), dot(te, te) > 1e-18);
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
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.uv01 = vec4(imp_project(q, vr, f0, n), imp_project(q, vr, f1, n));
  o.uv2 = imp_project(q, vr, f2, n);
  o.w = w;
  o.f01 = vec4(f0, f1);
  o.f2r = vec4(f2, rot.y, rot.w);
  o.rad = rad;
  return o;
}

fn imp_uv(l: vec2<f32>, f: vec2<f32>, n: f32, m: f32) -> vec2<f32> { return (f + clamp(l, vec2(m), vec2(1.0 - m))) / n; }

@fragment
fn fs_impostor(i: ImpOut) -> @location(0) vec4<f32> {
  let p = materials[dh.user1];
  let n = max(p.uv_offset_scale.x, 1.0);
  let size = max(p.uv_offset_scale.y, 1.0);
  let dx = dpdx(i.uv01.xy) * size;
  let dy = dpdy(i.uv01.xy) * size;
  let lod = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), 0.0, max(log2(size) - 3.0, 0.0));
  let m = 0.5 * exp2(lod) / size;
  let a0 = imp_uv(i.uv01.xy, i.f01.xy, n, m);
  let a1 = imp_uv(i.uv01.zw, i.f01.zw, n, m);
  let a2 = imp_uv(i.uv2, i.f2r.xy, n, m);
  let c = textureSampleLevel(t_base, samp, a0, lod) * i.w.x + textureSampleLevel(t_base, samp, a1, lod) * i.w.y
    + textureSampleLevel(t_base, samp, a2, lod) * i.w.z;
  if (c.a < p.alpha_uv.x) { discard; }
  let nd = (textureSampleLevel(t_normal, samp, a0, lod) * 2.0 - 1.0) * i.w.x + (textureSampleLevel(t_normal, samp, a1, lod) * 2.0 - 1.0) * i.w.y
    + (textureSampleLevel(t_normal, samp, a2, lod) * 2.0 - 1.0) * i.w.z;
  let nn = nd.xyz;
  let N = normalize(qrot(vec4(0.0, i.f2r.z, 0.0, i.f2r.w), select(vec3(0.0, 1.0, 0.0), nn, dot(nn, nn) > 1e-8)));
  let V = normalize(frame.camera_pos - i.world);
  let world = i.world + V * (nd.w * i.rad); // the baked surface, not the billboard (shadow lookup)
  var color = pbr_light(world, N, N, V, c.rgb, vec3(0.04), 1.0, 1.0, c.rgb * (sh9_irradiance(N) / PI));
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(world)); // M4-V1a-1
  if (HDR) { return vec4(color * lighting.exposure_flags.x, 1.0); }
  return vec4(srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))), 1.0);
}
`,_e=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_foliage;
uniform highp sampler2D u_materials;
out vec3 v_world;
out vec4 v_uv01;
out vec2 v_uv2;
flat out vec3 v_w;
flat out vec4 v_f01;
flat out vec4 v_f2r;
flat out float v_rad;

vec3 qrot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${X}) * 6 + k, m / ${X}), 0); }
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
${W}
const vec2 CS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint fw = floatBitsToUint(f.w);
  float ya = float(fw & 0xFFFFu) * ${V};
  float s = unpackHalf2x16(fw).y;
  vec4 rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  vec4 inv = vec4(0.0, -rot.y, 0.0, rot.w);
  int m = int(dh.w);
  vec4 grid = mat(m, 4), cr = mat(m, 5);
  float n = max(grid.x, 1.0);
  float rad = max(cr.w * s, 1e-6);
  vec3 at = f.xyz + foliage_origin();
  vec3 centre = at + qrot(rot, cr.xyz * s);
  vec3 te = frame.camera_pos - centre;
  vec3 vw = dot(te, te) > 1e-18 ? te / max(length(te), 1e-9) : vec3(0.0, 0.0, 1.0);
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
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_uv01 = vec4(imp_project(q, vr, f0, n), imp_project(q, vr, f1, n));
  v_uv2 = imp_project(q, vr, f2, n);
  v_w = w;
  v_f01 = vec4(f0, f1);
  v_f2r = vec4(f2, rot.y, rot.w);
  v_rad = rad;
}`,xe=`in vec3 v_world;
in vec4 v_uv01;
in vec2 v_uv2;
flat in vec3 v_w;
flat in vec4 v_f01;
flat in vec4 v_f2r;
flat in float v_rad;
`,we=`vec3 imp_rot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
vec2 imp_uv(vec2 l, vec2 f, float n, float m) { return (f + clamp(l, vec2(m), vec2(1.0 - m))) / n; }
void main() {
  int m = int(dh.w);
  vec4 grid = mat(m, 4), alphaUv = mat(m, 3);
  float n = max(grid.x, 1.0), size = max(grid.y, 1.0);
  vec2 dx = dFdx(v_uv01.xy) * size, dy = dFdy(v_uv01.xy) * size;
  float lod = clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), 0.0, max(log2(size) - 3.0, 0.0));
  float mg = 0.5 * exp2(lod) / size;
  vec2 a0 = imp_uv(v_uv01.xy, v_f01.xy, n, mg), a1 = imp_uv(v_uv01.zw, v_f01.zw, n, mg), a2 = imp_uv(v_uv2, v_f2r.xy, n, mg);
  vec4 c = textureLod(t_base, a0, lod) * v_w.x + textureLod(t_base, a1, lod) * v_w.y + textureLod(t_base, a2, lod) * v_w.z;
  if (c.a < alphaUv.x) discard;
  vec4 nd = (textureLod(t_normal, a0, lod) * 2.0 - 1.0) * v_w.x + (textureLod(t_normal, a1, lod) * 2.0 - 1.0) * v_w.y
    + (textureLod(t_normal, a2, lod) * 2.0 - 1.0) * v_w.z;
  vec3 nn = nd.xyz;
  vec3 N = normalize(imp_rot(vec4(0.0, v_f2r.z, 0.0, v_f2r.w), dot(nn, nn) > 1e-8 ? nn : vec3(0.0, 1.0, 0.0)));
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 world = v_world + V * (nd.w * v_rad);
  vec3 color = pbr_light(world, N, N, V, c.rgb, vec3(0.04), 1.0, 1.0, c.rgb * (sh9_irradiance(N) / PI));
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(world)); // M4-V1a-1
  o = vec4(out_rgb(color * lighting.exposure_flags.x), 1.0);
}`,ye=`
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
const BENDER_BASE = 261120u; // M4-C8b: the pool's last row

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
  let d = length(root - frame.camera_pos);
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
  // M4-C8b: benders (the pool's last row, two texels each: (x, y, z, radius), (strength, 0, 0, 0)); w.w = benders in use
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
  let V = normalize(frame.camera_pos - i.world);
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
`,be=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform highp sampler2D t_base;
uniform highp sampler2D u_foliage; // M4-C8b: the benders, row BENDER_ROW
const int BENDER_ROW = ${262144/1024-1};
out vec3 v_world;
out vec3 v_n;
out float v_t;
flat out float v_tint;

vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${X}) * 6 + k, m / ${X}), 0); }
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
${ie}void main() {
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
  float d = length(root - frame.camera_pos);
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
}`,ze=`in vec3 v_world;
in vec3 v_n;
in float v_t;
flat in float v_tint;
`,Fe=`void main() {
  int m = int(dh.w);
  vec3 V = normalize(frame.camera_pos - v_world);
  vec3 n = normalize(v_n);
  if (dot(n, V) < 0.0) n = -n;
  vec3 N = normalize(n + vec3(0.0, 1.0, 0.0));
  vec3 base = mix(mat(m, 4).xyz, mat(m, 5).xyz, v_t) * (0.85 + 0.3 * v_tint);
  float ao = mix(0.4, 1.0, v_t);
  vec3 color = pbr_light(v_world, N, N, V, base, vec3(0.04), 1.0, ao, base * (sh9_irradiance(N) / PI) * ao);
  color = mix(color, frame.fog_color.rgb / max(lighting.exposure_flags.x, 1e-8), fog_share(v_world)); // M4-V1a-1
  o = vec4(out_rgb(color * lighting.exposure_flags.x), 1.0);
}`,oe={grass:{wgsl:ye,vsEntry:"vs_grass",fsEntry:"fs_grass",glslVs:be,glslFsIns:ze,glslFsMain:Fe},impostor:{wgsl:he,vsEntry:"vs_impostor",fsEntry:"fs_impostor",glslVs:_e,glslFsIns:xe,glslFsMain:we},pbrEntry:"vs_pbr_foliage",draw:ue,windWgsl:ee,windGlsl:W,caster:{wgsl:ge,vsEntry:"vs_foliage_caster",fsEntry:"fs_foliage_caster",glslVs:pe,glslFs:me},pbrWgsl:`
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(0) @binding(15) var<storage, read> foliage_list: array<u32>; // M4-C6d: pool indices of the GPU cull lists
// dh.off = the prefab node's offset (xyz) and scale (w) in the instance's space (FrameRecorder, ring slot +16)
fn foliage_xf(i: u32) -> Transform {
  let f = foliage[i];
  let a = f32(f.w & 0xFFFFu) * ${V};
  let s = unpack2x16float(f.w).y;
  var t: Transform;
  t.rot = vec4(0.0, sin(a), 0.0, cos(a));
  t.pos = bitcast<vec3<f32>>(f.xyz) + foliage_origin() + qrot(t.rot, dh.off.xyz * s);
  t.scale = s * dh.off.w;
  return t;
}

${ee}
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
${W}
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % 1024, ii / 1024), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${V};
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
}`},te=21,S=1024,qe=262144/1024,C=128,Q=262144/C;function le(){let e=new Uint8Array(Q).fill(1,Q-S/C);return{alloc(t){let s=Math.max(1,Math.ceil(t/C));for(let r=0,o=0;r<Q;r++)if(o=e[r]?0:o+1,o===s)return e.fill(1,r+1-s,r+1),(r+1-s)*C;return-1},free(t,s){e.fill(0,t/C,t/C+Math.max(1,Math.ceil(s/C)))}}}function Ue(e,t){let s=e.device,r=s.createBuffer({size:262144*16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"foliage-pool"});return{instances:262144,stages:oe,...le(),bglEntry:()=>({binding:14,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),bindEntry:()=>({binding:14,resource:{buffer:r}}),glProgram(){},write(o,d){s.queue.writeBuffer(r,o*16,d)},upload(o,d,c,g){s.queue.writeBuffer(r,o,g,d,c)},...t?{cull:ce(e,r,t.core,t.off,t.bytes,t.stats)}:{}}}function ke(e){let t=e.gl,s=e.st,r=t.createTexture();return t.activeTexture(t.TEXTURE0+te),t.bindTexture(t.TEXTURE_2D,r),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA32F,S,qe),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),t.activeTexture(t.TEXTURE0),s.invalidate(),{instances:262144,stages:oe,...le(),bglEntry:()=>({binding:14,visibility:0}),bindEntry:()=>({binding:14,resource:null}),glProgram(o){t.uniform1i(t.getUniformLocation(o,"u_foliage"),te)},write(o,d){s.bindTexture0(r);let c=new Float32Array(d.buffer,d.byteOffset,d.length),g=o+c.length/4;for(let a=o;a<g;){let f=a%S,i=f||g-a<S?Math.min(S-f,g-a):g-a-(g-a)%S;t.texSubImage2D(t.TEXTURE_2D,0,f,(a-f)/S,Math.min(i,S),Math.ceil(i/S),t.RGBA,t.FLOAT,c,4*(a-o)),a+=i}},upload(o,d,c,g,a){let f=o>>>4;s.bindTexture0(r),t.texSubImage2D(t.TEXTURE_2D,0,f%S,f/S|0,c>>>4,1,t.RGBA,t.FLOAT,a,d>>>2)}}}function Ee(e,t){let s=e.seam;if(!s||!e.ext||e.ext.foliage)return;let r=e.ext.foliage=s.kind==="webgpu"?Ue(s,t):ke(s),o=()=>r.instances>K?r.instances*16:0;(e.ext.targets??=[])[9]={get cap(){return o()},unit:16,dstUnit:16,block:1,get dstMin(){return o()-K*16},upload:(d,c,g,a,f)=>r.upload(c,g,a,f.u8,f.f32)}}var J=19799,re=1,De=16,Pe=1,Te=256*1024,$e=(()=>{let e=new Uint16Array(256),t=new Float32Array(1),s=new Uint32Array(t.buffer);for(let r=0;r<256;r++)t[0]=2**(r/255*8-4),e[r]=(s[0]+4096>>>13)-114688;return e})(),B=()=>{throw{assetError:4}};function Le(e){if(!e)return[0,0];let t=new DataView(e.buffer),s=t.getUint32(H.addr+16,!0);for(let r=0;r<s;r++){let o=H.addr+H.bytes+r*16;if(t.getUint32(o+0,!0)===44)return[t.getUint32(o+4,!0),t.getUint32(o+8,!0)]}return[0,0]}function Me(e){let[t,s]=Le(e.core),r={jobs:0,draws:0,frames:0};Ee(e.render,e.core&&s>0?{core:e.core,off:t,bytes:s,stats:r}:void 0),e.render.ext?.foliage?.cull&&e.report?.("foliage.cull",r);let o=e.render.ext?.foliage,d={scatters:0,instances:0},c=()=>e.report?.("foliage",{...d});c(),e.addLoader({kind:19,async load(g,a){let f=new Uint8Array(await(await e.fetchBytes(g,a)).arrayBuffer()),i=new DataView(f.buffer,f.byteOffset,f.byteLength),p=8;(f.byteLength<p+40||i.getUint16(0,!0)!==J||i.getUint16(2,!0)!==re)&&B();let m=i.getUint32(4,!0),v=U=>i.getUint32(p+U,!0),F=v(0),z=v(4),w=v(8),h=v(12),E=p+40,P=E+De*z,u=P+32*F;if((m>Te||m!==u+16*w||v(16)!==m||h>262144||f.byteLength!==m+8*h)&&B(),!o)return{resource:{destroy(){}},residentKib:0,meta:f.subarray(0,m)};let x=new Uint32Array(Math.max(1,h)*4),y=new Float32Array(x.buffer),b=0;for(let U=0;U<F;U++){let R=P+32*U,O=[0,1,2].map(D=>i.getFloat32(R+0+4*D,!0)),l=[0,1,2].map(D=>i.getFloat32(R+12+4*D,!0)),T=i.getUint32(R+24,!0),N=i.getUint32(R+28,!0);(T+N>w||!O.every(Number.isFinite)||!l.every(Number.isFinite))&&B();for(let D=T;D<T+N;D++){let j=u+16*D,G=i.getUint32(j+4,!0),A=i.getUint32(j+8,!0);(G+A>h||i.getUint32(j+0,!0)>=z)&&B();for(let M=G;M<G+A;M++){x[4*M+3]&&B();let I=m+8*M;for(let k=0;k<3;k++)y[4*M+k]=O[k]+i.getUint16(I+0+2*k,!0)/65535*(l[k]-O[k]);x[4*M+3]=f[I+6]<<8|$e[f[I+7]]<<16}b+=A}}b!==h&&B();let L=o.alloc(h);if(L<0)throw{assetError:5};o.write(L,x),i.setUint32(p+20,L,!0),d.scatters++,d.instances+=h,c();let q=!0;return{resource:{destroy(){q&&(q=!1,o.free(L,h),d.scatters--,d.instances-=h,c())}},residentKib:Math.ceil(h*16/1024),meta:f.subarray(0,m)}}}),e.addLoader({kind:20,gpuKind:"material",async load(g,a,f){let i=new Uint8Array(await(await e.fetchBytes(g,a)).arrayBuffer()),p=new DataView(i.buffer,i.byteOffset,i.byteLength),m=8;(i.byteLength<m+48||p.getUint16(0,!0)!==J||p.getUint16(2,!0)!==Pe)&&B();let v=l=>p.getUint32(m+l,!0),F=l=>p.getFloat32(m+l,!0),z=v(16),w=v(20),h=v(24),E=F(28),P=[F(32),F(36),F(40)];if((z<1||z>64||w<1||w>4096||(h&1)===0||!(E>0&&E<1e9)||!P.every(Number.isFinite))&&B(),!e.render.ext?.pbr)return{resource:{destroy(){}},residentKib:0};let u=[p.getBigUint64(m+0,!0),p.getBigUint64(m+8,!0)],x=await Promise.allSettled(u.map(l=>e.loadDep(l,a))),y=[],b=null;for(let l of x)l.status==="fulfilled"?l.value?y.push(l.value.resource):b??={assetError:4}:b??=l.reason;if(b!==null||a.aborted){for(let l of y)l.destroy();throw b??a.reason??new Error("aborted")}let[L,q]=x.map(l=>{let T=l.value;return T.inner??T.resource}),U=new Float32Array(24);U.set([1,1,1,1],0),U.set([0,1,1,0],8),U.set([.5,0,0,0],12),U.set([z,w,h,0],16),U.set([P[0],P[1],P[2],E],20);let R;try{R=e.render.createMaterial(U,[L,null,q,null,null],f)}catch(l){for(let T of y)T.destroy();throw l}let O=x.reduce((l,T)=>l+(T.value.residentKib??0),0);return{resource:{destroy:()=>{R.destroy();for(let l of y)l.destroy()}},residentKib:O}}}),e.addLoader({kind:21,gpuKind:"material",async load(g,a,f){let i=new Uint8Array(await(await e.fetchBytes(g,a)).arrayBuffer()),p=new DataView(i.buffer,i.byteOffset,i.byteLength),m=8;(i.byteLength!==m+96||p.getUint16(0,!0)!==J||p.getUint16(2,!0)!==re||p.getUint32(4,!0)!==i.byteLength)&&B();let v=q=>p.getFloat32(m+q,!0),F=q=>p.getUint32(m+q,!0),z=[v(8),v(12),v(16),v(20)],w=F(32),h=F(36),E=F(52),P=F(68),u=[v(24),v(28),v(40),v(44),v(48),v(56),v(60),v(64)],x=[72,76,80,84,88,92].map(v);if((!z.every(Number.isFinite)||!(z[0]<z[2]&&z[1]<z[3])||w<2||h<2||w>2048||h>2048||E<1||E>1024||!u.every(Number.isFinite)||u[1]<0||!(u[2]>=0&&u[3]>=u[2])||!(u[5]>0&&u[6]>0&&u[7]>0)||!x.every(q=>q>=0&&q<=64))&&B(),!e.render.ext?.pbr)return{resource:{destroy(){}},residentKib:0,meta:i};let y=await e.loadDep(p.getBigUint64(m+0,!0),a);if(y||B(),a.aborted)throw y.resource.destroy(),a.reason??new Error("aborted");let b=new Float32Array(24);b.set(z,0),b.set([u[0],u[1],w,h],4),b.set([u[2],u[3],u[4],E],8),b.set([u[5],u[6],u[7],P],12),b.set([x[0],x[1],x[2],0],16),b.set([x[3],x[4],x[5],0],20);let L;try{L=e.render.createMaterial(b,[y.inner??y.resource,null,null,null,null],f)}catch(q){throw y.resource.destroy(),q}return{resource:{destroy:()=>{L.destroy(),y.resource.destroy()}},residentKib:y.residentKib??0,meta:i}}})}export{Me as installWorker};
