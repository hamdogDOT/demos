var se={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},N={size:96,align:16,baseColor:0,emissive:16,mrno:32,alphaUv:48,uvOffsetScale:64,reserved:80},ye={size:64,align:4,magic:0,layoutAbi:4,drawAbi:6,pages:8,schemaHash:12,regionCount:16,msgAbi:20,assetAbi:22,worldAbi:24,fieldAbi:26,engineVersion:28,maxEntities:32,maxRenderSlots:36,streamRows:40,l1UpdatesCap:44,ringSlotsCap:48,maxAssets:52,flags:56,reserved:60},te={size:16,align:4,id:0,offset:4,bytes:8,flags:12},fe={size:8,align:4,magic:0,version:2,bytes:4},$={size:48,align:8,albedo:0,normal:8,angles:16,frame:20,flags:24,radius:28,centerX:32,centerY:36,centerZ:40,reserved:44},M={size:32,align:4,cells:0,prefabs:4,runs:8,instances:12,instanceOff:16,gpuBase:20,cellSize:24,maxScale:28},Z={size:32,align:4,minX:0,minY:4,minZ:8,maxX:12,maxY:16,maxZ:20,firstRun:24,runs:28},H={size:16,align:4,prefab:0,first:4,count:8,reserved:12},J={size:8,align:2,x:0,y:2,z:4,yaw:6,scale:7},be={size:112,align:4,jobs:0,draws:4,buckets:8,bytes:12,bucketsOff:16,drawsOff:20,impostorK2:24,reserved1:28,eyeX:32,eyeY:36,eyeZ:40,k2:44,sideX:48,sideY:52,sideZ:56,near:60,upX:64,upY:68,upZ:72,far:76,fwdX:80,fwdY:84,fwdZ:88,slopeX:92,slopeY:96,invX:100,invY:104,reserved2:108},G={size:16,align:4,first:0,count:4,bucket:8,radius:12},ae={size:8,align:4,mesh:0,bucket:4},ve={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16,Strings:17,Effect:18,Scatter:19,Impostor:20},ne={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},f={MaxInstances:262144,RowInstances:1024,GpuBytes:16},re={JobsOff:256,ListMax:1048576,ArgBytes:20,MaxDraws:4096},i=be,xe=4294967295,z=t=>`${t>>>2}u`,l=t=>`bitcast<f32>(tab[${z(t)}])`,we=`
@group(0) @binding(0) var<storage, read> tab: array<u32>;
@group(0) @binding(1) var<storage, read> pool: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read_write> cnt: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> list: array<u32>;
@group(0) @binding(4) var<storage, read_write> args: array<u32>;
@group(0) @binding(5) var<storage, read> counts: array<u32>;

@compute @workgroup_size(64)
fn cull(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let j = ${z(re.JobsOff)} + wg.x * ${G.size>>>2}u;
  let first = tab[j + ${z(G.first)}];
  let count = tab[j + ${z(G.count)}];
  let b = tab[j + ${z(G.bucket)}] & 0x0FFFFFFFu;
  let top = (tab[j + ${z(G.bucket)}] >> 28u) & 7u;
  let imp = (tab[j + ${z(G.bucket)}] >> 31u) != 0u;
  let ik2 = ${l(i.impostorK2)};
  let rad = bitcast<f32>(tab[j + ${z(G.radius)}]);
  let bases = tab[${z(i.bucketsOff)}] / 4u;
  let eye = vec3(${l(i.eyeX)}, ${l(i.eyeY)}, ${l(i.eyeZ)});
  let sd = vec3(${l(i.sideX)}, ${l(i.sideY)}, ${l(i.sideZ)});
  let up = vec3(${l(i.upX)}, ${l(i.upY)}, ${l(i.upZ)});
  let fw = vec3(${l(i.fwdX)}, ${l(i.fwdY)}, ${l(i.fwdZ)});
  let near = ${l(i.near)};
  let far = ${l(i.far)};
  let sx = ${l(i.slopeX)};
  let sy = ${l(i.slopeY)};
  let ix = ${l(i.invX)};
  let iy = ${l(i.invY)};
  let k2 = ${l(i.k2)};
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
  if (d >= tab[${z(i.draws)}]) { return; }
  let e = tab[${z(i.drawsOff)}] / 4u + d * ${ae.size>>>2}u;
  let o = d * 5u;
  args[o] = counts[d];
  args[o + 1u] = atomicLoad(&cnt[tab[e + ${z(ae.bucket)}]]);
  args[o + 2u] = 0u;
  args[o + 3u] = 0u;
  args[o + 4u] = 0u;
}
`;function _e(t,e,o,r,s,c){let u=t.device,P=GPUBufferUsage.STORAGE,p=re.MaxDraws,g=re.ListMax,n=u.createBuffer({size:s,usage:P|GPUBufferUsage.COPY_DST,label:"foliage-cull-table"}),m=u.createBuffer({size:4*p,usage:P|GPUBufferUsage.COPY_DST,label:"foliage-cull-counters"}),d=u.createBuffer({size:4*g,usage:P,label:"foliage-cull-list"}),_=u.createBuffer({size:re.ArgBytes*p,usage:P|GPUBufferUsage.INDIRECT,label:"foliage-cull-args"}),F=u.createBuffer({size:4*p,usage:P|GPUBufferUsage.COPY_DST,label:"foliage-cull-index-counts"}),E=new Uint32Array(p),x=GPUShaderStage.COMPUTE,v={type:"read-only-storage"},D={type:"storage"},U=u.createBindGroupLayout({label:"foliage-cull",entries:[{binding:0,visibility:x,buffer:v},{binding:1,visibility:x,buffer:v},{binding:2,visibility:x,buffer:D},{binding:3,visibility:x,buffer:D},{binding:4,visibility:x,buffer:D},{binding:5,visibility:x,buffer:v}]}),j=u.createBindGroup({layout:U,entries:[{binding:0,resource:{buffer:n}},{binding:1,resource:{buffer:e}},{binding:2,resource:{buffer:m}},{binding:3,resource:{buffer:d}},{binding:4,resource:{buffer:_}},{binding:5,resource:{buffer:F}}]}),q=u.createShaderModule({code:we,label:"foliage-cull"}),S=u.createPipelineLayout({bindGroupLayouts:[U]}),T=u.createComputePipeline({layout:S,compute:{module:q,entryPoint:"cull"},label:"foliage-cull"}),B=u.createComputePipeline({layout:S,compute:{module:q,entryPoint:"finish"},label:"foliage-cull-finish"}),Y={label:"foliage-cull"},y=t.meshes,k=t.meshLive,R=new Uint32Array(o.buffer),a=O=>R[r+O>>>2],h={name:"foliage-cull",reads:[],writes:[],encode:O=>{c.jobs=0,c.draws=0;let w=Math.min(a(i.draws),p);if(w===0)return;let A=a(i.jobs),L=Math.min(a(i.buckets),p),W=Math.min(a(i.bytes),s)&-4,C=r+a(i.drawsOff);for(let Q=0;Q<w;Q++){let ee=R[C+Q*ae.size+ae.mesh>>>2];E[Q]=ee===xe?6:ee<k.length&&k[ee]===1?y[ee]?.count??0:0}let V=u.queue;V.writeBuffer(n,0,o.buffer,r,W),V.writeBuffer(F,0,E,0,w),L>0&&O.clearBuffer(m,0,4*L);let b=O.beginComputePass(Y);b.setBindGroup(0,j),A>0&&(b.setPipeline(T),b.dispatchWorkgroups(Math.min(A,65535))),b.setPipeline(B),b.dispatchWorkgroups(Math.ceil(w/64)),b.end(),c.jobs=A,c.draws=w,c.frames++}};return t.graph.addPass(h,"main"),{args:_,argSlots:p,listEntries:g,listBglEntry:()=>({binding:15,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),listBindEntry:()=>({binding:15,resource:{buffer:d}})}}var K="(3.14159265 / 65536.0)",he={wgslFrom:"@group(2) @binding(0) var<uniform> dh: DrawHeader;",wgslTo:`struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;`,glslFrom:"layout(std140) uniform Draw { uvec4 dh; };",glslTo:"layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };"},le=`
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
`,ie=`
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
`,oe=256,ze=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(0) @binding(5) var<storage, read> materials: array<MaterialParams>;
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(1) @binding(0) var samp: sampler;
@group(1) @binding(1) var t_base: texture_2d<f32>;
struct FoliageDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, off: vec4<f32>, wind: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: FoliageDraw;
${le}
struct CasterIn { @location(0) pos: vec4<f32>, @location(1) nt: vec4<f32>, @location(2) uv: vec2<f32>, }
struct CasterOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32>, }

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_foliage_caster(v: CasterIn, @builtin(instance_index) ii: u32) -> CasterOut {
  let f = foliage[dh.instance_base + ii];
  let a = f32(f.w & 0xFFFFu) * ${K};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(a), 0.0, cos(a));
  let m = meshes[dh.user0];
  let pl = dh.off.xyz + (m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz) * dh.off.w;
  let root = bitcast<vec3<f32>>(f.xyz);
  var o: CasterOut;
  let lp = qrot(rot, pl * s);
  o.pos = frame.view_proj * vec4(lp + root + wind_offset(lp, root, pl.y, s), 1.0);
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
`,Fe=`#version 300 es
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
${ie}
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % ${f.RowInstances}, ii / ${f.RowInstances}), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${K};
  vec4 rot = vec4(0.0, sin(a), 0.0, cos(a));
  float s = unpackHalf2x16(w).y;
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 pl = dofs.xyz + (of.xyz + a_pos.xyz * sc.xyz) * dofs.w;
  vec3 lp = qrot(rot, pl * s);
  gl_Position = frame.view_proj * vec4(lp + f.xyz + wind_offset(lp, f.xyz, pl.y, s), 1.0);
  gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
  v_uv = a_uv;
}`,Ue=`#version 300 es
precision highp float;
precision highp int;
layout(std140) uniform Draw { uvec4 dh; vec4 dofs; vec4 dwind; };
uniform highp sampler2D u_materials;
uniform sampler2D t_base;
in vec2 v_uv;
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${oe}) * 6 + k, m / ${oe}), 0); }
void main() {
  if ((dh.y & 1u) == 0u) return;
  int m = int(dh.w);
  vec4 baseColor = mat(m, 0), alphaUv = mat(m, 3), uvOs = mat(m, 4);
  vec2 s = v_uv * uvOs.zw;
  float cr = cos(alphaUv.y), sr = sin(alphaUv.y);
  vec2 uv = uvOs.xy + vec2(cr * s.x + sr * s.y, -sr * s.x + cr * s.y);
  if (baseColor.a * texture(t_base, uv).a < alphaUv.x) discard;
}`,qe=`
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
  let ya = f32(f.w & 0xFFFFu) * ${K};
  let s = unpack2x16float(f.w).y;
  let rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  let inv = vec4(0.0, -rot.y, 0.0, rot.w);
  let p = materials[dh.user1];
  let n = max(p.uv_offset_scale.x, 1.0);
  let root = bitcast<vec3<f32>>(f.xyz);
  let rad = max(p.reserved.w * s, 1e-6);
  let centre = root + qrot(rot, p.reserved.xyz * s);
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
  o.world = flat_p + wind_offset(flat_p - root, root, (flat_p.y - root.y) / s, s);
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
  let color = pbr_light(world, N, N, V, c.rgb, vec3(0.04), 1.0, 1.0, c.rgb * (sh9_irradiance(N) / PI));
  if (HDR) { return vec4(color * lighting.exposure_flags.x, 1.0); }
  return vec4(srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))), 1.0);
}
`,Te=`#version 300 es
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
vec4 mat(int m, int k) { return texelFetch(u_materials, ivec2((m % ${oe}) * 6 + k, m / ${oe}), 0); }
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
${ie}
const vec2 CS[6] = vec2[6](vec2(-1.0, -1.0), vec2(1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, -1.0), vec2(1.0, 1.0), vec2(-1.0, 1.0));
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % ${f.RowInstances}, ii / ${f.RowInstances}), 0);
  uint fw = floatBitsToUint(f.w);
  float ya = float(fw & 0xFFFFu) * ${K};
  float s = unpackHalf2x16(fw).y;
  vec4 rot = vec4(0.0, sin(ya), 0.0, cos(ya));
  vec4 inv = vec4(0.0, -rot.y, 0.0, rot.w);
  int m = int(dh.w);
  vec4 grid = mat(m, 4), cr = mat(m, 5);
  float n = max(grid.x, 1.0);
  float rad = max(cr.w * s, 1e-6);
  vec3 centre = f.xyz + qrot(rot, cr.xyz * s);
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
  v_world = flatP + wind_offset(flatP - f.xyz, f.xyz, (flatP.y - f.y) / s, s);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
  v_uv01 = vec4(imp_project(q, vr, f0, n), imp_project(q, vr, f1, n));
  v_uv2 = imp_project(q, vr, f2, n);
  v_w = w;
  v_f01 = vec4(f0, f1);
  v_f2r = vec4(f2, rot.y, rot.w);
  v_rad = rad;
}`,ke=`in vec3 v_world;
in vec4 v_uv01;
in vec2 v_uv2;
flat in vec3 v_w;
flat in vec4 v_f01;
flat in vec4 v_f2r;
flat in float v_rad;
`,$e=`vec3 imp_rot(vec4 q, vec3 v) { vec3 t = 2.0 * cross(q.xyz, v); return v + q.w * t + cross(q.xyz, t); }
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
  o = vec4(srgb_oetf(clamp(pbr_neutral(color * lighting.exposure_flags.x), vec3(0.0), vec3(1.0))), 1.0);
}`,ge={impostor:{wgsl:qe,vsEntry:"vs_impostor",fsEntry:"fs_impostor",glslVs:Te,glslFsIns:ke,glslFsMain:$e},pbrEntry:"vs_pbr_foliage",draw:he,windWgsl:le,windGlsl:ie,caster:{wgsl:ze,vsEntry:"vs_foliage_caster",fsEntry:"fs_foliage_caster",glslVs:Fe,glslFs:Ue},pbrWgsl:`
@group(0) @binding(14) var<storage, read> foliage: array<vec4<u32>>;
@group(0) @binding(15) var<storage, read> foliage_list: array<u32>; // M4-C6d: pool indices of the GPU cull lists
// dh.off = the prefab node's offset (xyz) and scale (w) in the instance's space (FrameRecorder, ring slot +16)
fn foliage_xf(i: u32) -> Transform {
  let f = foliage[i];
  let a = f32(f.w & 0xFFFFu) * ${K};
  let s = unpack2x16float(f.w).y;
  var t: Transform;
  t.rot = vec4(0.0, sin(a), 0.0, cos(a));
  t.pos = bitcast<vec3<f32>>(f.xyz) + qrot(t.rot, dh.off.xyz * s);
  t.scale = s * dh.off.w;
  return t;
}

${le}
@vertex
fn vs_pbr_foliage(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut {
  var i = dh.instance_base + ii;
  if ((dh.flags & 4u) != 0u) { i = foliage_list[i]; } // M4-C6d: an indirect draw reads its list
  var o = shade(v, foliage_xf(i));
  let root = bitcast<vec3<f32>>(foliage[i].xyz);
  let m = meshes[dh.user0];
  let yl = dh.off.y + (m.dequant_offset.y + v.pos.y * m.dequant_scale.y) * dh.off.w;
  o.world = o.world + wind_offset(o.world - root, root, yl, unpack2x16float(foliage[i].w).y);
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
uniform highp sampler2D u_foliage; // RGBA32F, ${f.RowInstances} instances a row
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
${ie}
void main() {
  int ii = int(dh.x) + gl_InstanceID;
  vec4 f = texelFetch(u_foliage, ivec2(ii % ${f.RowInstances}, ii / ${f.RowInstances}), 0);
  uint w = floatBitsToUint(f.w);
  float a = float(w & 0xFFFFu) * ${K};
  vec4 rot = vec4(0.0, sin(a), 0.0, cos(a));
  float s = unpackHalf2x16(w).y;
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec3 pl = dofs.xyz + (of.xyz + a_pos.xyz * sc.xyz) * dofs.w;
  vec3 lp = qrot(rot, pl * s);
  v_world = lp + f.xyz + wind_offset(lp, f.xyz, pl.y, s);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
  v_n = qrot(rot, oct_decode(a_nt.xy));
  float neg = step(0.5, a_pos.w); // bit 15 = tangent sign, bits 0-14 = vertex occlusion
  v_t = vec4(qrot(rot, oct_decode(a_nt.zw)), 1.0 - 2.0 * neg);
  v_ao = 1.0 - (a_pos.w - neg * (32768.0 / 65535.0)) * (65535.0 / 32767.0);
  v_uv = a_uv;
}`},ue=21,I=f.RowInstances,ce=f.MaxInstances/f.RowInstances;function me(){let t=new Uint8Array(ce);return{alloc(e){let o=Math.max(1,Math.ceil(e/I));for(let r=0,s=0;r<ce;r++)if(s=t[r]?0:s+1,s===o)return t.fill(1,r+1-o,r+1),(r+1-o)*I;return-1},free(e,o){t.fill(0,e/I,e/I+Math.max(1,Math.ceil(o/I)))}}}function Pe(t,e){let o=t.device,r=o.createBuffer({size:f.MaxInstances*f.GpuBytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"foliage-pool"});return{instances:f.MaxInstances,stages:ge,...me(),bglEntry:()=>({binding:14,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),bindEntry:()=>({binding:14,resource:{buffer:r}}),glProgram(){},write(s,c){o.queue.writeBuffer(r,s*f.GpuBytes,c)},...e?{cull:_e(t,r,e.core,e.off,e.bytes,e.stats)}:{}}}function Ee(t){let e=t.gl,o=t.st,r=e.createTexture();return e.activeTexture(e.TEXTURE0+ue),e.bindTexture(e.TEXTURE_2D,r),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,I,ce),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),o.invalidate(),{instances:f.MaxInstances,stages:ge,...me(),bglEntry:()=>({binding:14,visibility:0}),bindEntry:()=>({binding:14,resource:null}),glProgram(s){e.uniform1i(e.getUniformLocation(s,"u_foliage"),ue)},write(s,c){o.bindTexture0(r),e.texSubImage2D(e.TEXTURE_2D,0,0,s/I,I,c.length/(4*I),e.RGBA,e.FLOAT,new Float32Array(c.buffer,c.byteOffset,c.length))}}}function De(t,e){let o=t.seam;!o||!t.ext||t.ext.foliage||(t.ext.foliage=o.kind==="webgpu"?Pe(o,e):Ee(o))}var de=19799,Se=1,Ie=16,Be=1,Re=256*1024,pe=f.RowInstances,Le=(()=>{let t=new Uint16Array(256),e=new Float32Array(1),o=new Uint32Array(e.buffer);for(let r=0;r<256;r++)e[0]=2**(r/255*8-4),t[r]=(o[0]+4096>>>13)-114688;return t})(),X=()=>{throw{assetError:ne.Decode}};function Me(t){if(!t)return[0,0];let e=new DataView(t.buffer),o=e.getUint32(se.addr+ye.regionCount,!0);for(let r=0;r<o;r++){let s=se.addr+se.bytes+r*te.size;if(e.getUint32(s+te.id,!0)===44)return[e.getUint32(s+te.offset,!0),e.getUint32(s+te.bytes,!0)]}return[0,0]}function Oe(t){let[e,o]=Me(t.core),r={jobs:0,draws:0,frames:0};De(t.render,t.core&&o>0?{core:t.core,off:e,bytes:o,stats:r}:void 0),t.render.ext?.foliage?.cull&&t.report?.("foliage.cull",r);let s=t.render.ext?.foliage,c={scatters:0,instances:0},u=()=>t.report?.("foliage",{...c});u(),t.addLoader({kind:ve.Scatter,async load(P,p){let g=new Uint8Array(await(await t.fetchBytes(P,p)).arrayBuffer()),n=new DataView(g.buffer,g.byteOffset,g.byteLength),m=fe.size;(g.byteLength<m+M.size||n.getUint16(0,!0)!==de||n.getUint16(2,!0)!==Se)&&X();let d=n.getUint32(4,!0),_=y=>n.getUint32(m+y,!0),F=_(M.cells),E=_(M.prefabs),x=_(M.runs),v=_(M.instances),D=m+M.size,U=D+Ie*E,j=U+Z.size*F;if((d>Re||d!==j+H.size*x||_(M.instanceOff)!==d||v>f.MaxInstances||g.byteLength!==d+J.size*v)&&X(),!s)return{resource:{destroy(){}},residentKib:0,meta:g.subarray(0,d)};let q=new Uint32Array(Math.max(1,Math.ceil(v/pe))*pe*4),S=new Float32Array(q.buffer),T=0;for(let y=0;y<F;y++){let k=U+Z.size*y,R=[0,1,2].map(w=>n.getFloat32(k+Z.minX+4*w,!0)),a=[0,1,2].map(w=>n.getFloat32(k+Z.maxX+4*w,!0)),h=n.getUint32(k+Z.firstRun,!0),O=n.getUint32(k+Z.runs,!0);(h+O>x||!R.every(Number.isFinite)||!a.every(Number.isFinite))&&X();for(let w=h;w<h+O;w++){let A=j+H.size*w,L=n.getUint32(A+H.first,!0),W=n.getUint32(A+H.count,!0);(L!==T||L+W>v||n.getUint32(A+H.prefab,!0)>=E)&&X();for(let C=L;C<L+W;C++){let V=d+J.size*C;for(let b=0;b<3;b++)S[4*C+b]=R[b]+n.getUint16(V+J.x+2*b,!0)/65535*(a[b]-R[b]);q[4*C+3]=g[V+J.yaw]<<8|Le[g[V+J.scale]]<<16}T=L+W}}T!==v&&X();let B=s.alloc(v);if(B<0)throw{assetError:ne.TooLarge};s.write(B,q),n.setUint32(m+M.gpuBase,B,!0),c.scatters++,c.instances+=v,u();let Y=!0;return{resource:{destroy(){Y&&(Y=!1,s.free(B,v),c.scatters--,c.instances-=v,u())}},residentKib:Math.ceil(v*f.GpuBytes/1024),meta:g.subarray(0,d)}}}),t.addLoader({kind:ve.Impostor,gpuKind:"material",async load(P,p,g){let n=new Uint8Array(await(await t.fetchBytes(P,p)).arrayBuffer()),m=new DataView(n.buffer,n.byteOffset,n.byteLength),d=fe.size;(n.byteLength<d+$.size||m.getUint16(0,!0)!==de||m.getUint16(2,!0)!==Be)&&X();let _=a=>m.getUint32(d+a,!0),F=a=>m.getFloat32(d+a,!0),E=_($.angles),x=_($.frame),v=_($.flags),D=F($.radius),U=[F($.centerX),F($.centerY),F($.centerZ)];if((E<1||E>64||x<1||x>4096||(v&1)===0||!(D>0&&D<1e9)||!U.every(Number.isFinite))&&X(),!t.render.ext?.pbr)return{resource:{destroy(){}},residentKib:0};let j=[m.getBigUint64(d+$.albedo,!0),m.getBigUint64(d+$.normal,!0)],q=await Promise.allSettled(j.map(a=>t.loadDep(a,p))),S=[],T=null;for(let a of q)a.status==="fulfilled"?a.value?S.push(a.value.resource):T??={assetError:ne.Decode}:T??=a.reason;if(T!==null||p.aborted){for(let a of S)a.destroy();throw T??p.reason??new Error("aborted")}let[B,Y]=q.map(a=>{let h=a.value;return h.inner??h.resource}),y=new Float32Array(N.size>>>2);y.set([1,1,1,1],N.baseColor>>>2),y.set([0,1,1,0],N.mrno>>>2),y.set([.5,0,0,0],N.alphaUv>>>2),y.set([E,x,v,0],N.uvOffsetScale>>>2),y.set([U[0],U[1],U[2],D],N.reserved>>>2);let k;try{k=t.render.createMaterial(y,[B,null,Y,null,null],g)}catch(a){for(let h of S)h.destroy();throw a}let R=q.reduce((a,h)=>a+(h.value.residentKib??0),0);return{resource:{destroy:()=>{k.destroy();for(let a of S)a.destroy()}},residentKib:R}}})}export{Oe as installWorker};
