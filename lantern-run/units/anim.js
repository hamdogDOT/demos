var f={size:8,align:4,magic:0,version:2,bytes:4},v={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16,Strings:17,Effect:18,Scatter:19,Impostor:20},p={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},i={MaxJoints:4096,RowJoints:256,JointBytes:48},c={decl:`
@group(0) @binding(12) var<storage, read> joint_palette: array<mat3x4<f32>>;
struct SkinIn { @location(3) joints: vec4<u32>, @location(4) weights: vec4<f32> }
`,fn:`
// rows of the blended matrix: world = vec4(p, 1.0) * skin_mat(...), direction = vec4(d, 0.0) * skin_mat(...)
fn skin_mat(base: u32, s: SkinIn) -> mat3x4<f32> {
  return joint_palette[base + s.joints.x] * s.weights.x + joint_palette[base + s.joints.y] * s.weights.y
    + joint_palette[base + s.joints.z] * s.weights.z + joint_palette[base + s.joints.w] * s.weights.w;
}
`},l={decl:`
uniform sampler2D u_joints; // RGBA32F, 3 texels per joint, ${i.RowJoints} joints per row
layout(location = 3) in uvec4 a_joints;
layout(location = 4) in vec4 a_weights;
`,fn:`
void skin_rows(int base, out vec4 r0, out vec4 r1, out vec4 r2) {
  r0 = vec4(0.0); r1 = vec4(0.0); r2 = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    int j = base + int(a_joints[k]);
    ivec2 tc = ivec2((j % ${i.RowJoints}) * 3, j / ${i.RowJoints});
    float w = a_weights[k];
    r0 += texelFetch(u_joints, tc, 0) * w;
    r1 += texelFetch(u_joints, tc + ivec2(1, 0), 0) * w;
    r2 += texelFetch(u_joints, tc + ivec2(2, 0), 0) * w;
  }
}
`},m={pbrEntry:"vs_pbr_skinned",casterEntry:"vs_caster_skinned",pbrWgsl:c.decl+c.fn+`
// B4a: dh.instance_base is the instance's first joint in the palette; the skin matrices are in world space
@vertex
fn vs_pbr_skinned(v: VbIn, s: SkinIn) -> VsOut {
  let k = skin_mat(dh.instance_base, s);
  let m = meshes[dh.user0];
  var o: VsOut;
  o.world = vec4(m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz, 1.0) * k;
  o.pos = frame.view_proj * vec4(o.world, 1.0);
  o.n = normalize(vec4(oct_decode(v.nt.xy), 0.0) * k);
  o.t = vec4(normalize(vec4(oct_decode(v.nt.zw), 0.0) * k), select(1.0, -1.0, v.pos.w > 0.5));
  o.ao = 1.0; // skinned meshes carry no vertex occlusion
  o.uv = v.uv;
  return o;
}
`,pbrGlslVs:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // first joint, flags, mesh gpu_id, material gpu_id
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos;
layout(location = 1) in vec4 a_nt;
layout(location = 2) in vec2 a_uv;
${l.decl}
out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;

vec3 oct_decode(vec2 e) {
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(e.yx)) * vec2(e.x >= 0.0 ? 1.0 : -1.0, e.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}
${l.fn}
void main() {
  vec4 r0, r1, r2;
  skin_rows(int(dh.x), r0, r1, r2);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec4 p = vec4(of.xyz + a_pos.xyz * sc.xyz, 1.0);
  v_world = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = gl_Position.z * 2.0 - gl_Position.w;
  vec4 n = vec4(oct_decode(a_nt.xy), 0.0), t = vec4(oct_decode(a_nt.zw), 0.0);
  v_n = normalize(vec3(dot(r0, n), dot(r1, n), dot(r2, n)));
  v_t = vec4(normalize(vec3(dot(r0, t), dot(r1, t), dot(r2, t))), a_pos.w > 0.5 ? -1.0 : 1.0);
  v_ao = 1.0;
  v_uv = a_uv;
}`,casterWgsl:`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(2) @binding(0) var<uniform> dh: DrawHeader;
${c.decl}${c.fn}
@vertex
fn vs_caster_skinned(@location(0) pos: vec4<f32>, s: SkinIn) -> @builtin(position) vec4<f32> {
  let m = meshes[dh.user0];
  let world = vec4(m.dequant_offset.xyz + pos.xyz * m.dequant_scale.xyz, 1.0) * skin_mat(dh.instance_base, s);
  var p = frame.view_proj * vec4(world, 1.0);
  p.z = max(p.z, 0.0);
  return p;
}
`,casterGlslVs:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // DrawHeader: x = first joint, z = mesh gpu_id
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos; // unorm16x4
${l.decl}${l.fn}
void main() {
  vec4 r0, r1, r2;
  skin_rows(int(dh.x), r0, r1, r2);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % MESH_ROW) * 2, mi / MESH_ROW);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec4 p = vec4(of.xyz + a_pos.xyz * sc.xyz, 1.0);
  gl_Position = frame.view_proj * vec4(dot(r0, p), dot(r1, p), dot(r2, p), 1.0);
  gl_Position.z = max(gl_Position.z, 0.0) * 2.0 - gl_Position.w;
}`},d=13,u=i.RowJoints*i.JointBytes;function g(t){let e=t.device,n=e.createBuffer({size:i.MaxJoints*i.JointBytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,label:"joint-palette"});return{joints:i.MaxJoints,wgsl:c,glsl:l,stages:m,vbLayout:{arrayStride:8,attributes:[{shaderLocation:3,format:"uint8x4",offset:0},{shaderLocation:4,format:"unorm8x4",offset:4}]},bglEntry:()=>({binding:12,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),bindEntry:()=>({binding:12,resource:{buffer:n}}),upload(s,r,o,a){e.queue.writeBuffer(n,s,a,r,o)},glProgram(){}}}function h(t){let e=t.gl,n=t.st,s=e.createTexture();return e.activeTexture(e.TEXTURE0+d),e.bindTexture(e.TEXTURE_2D,s),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,i.RowJoints*3,i.MaxJoints/i.RowJoints),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),n.invalidate(),{joints:i.MaxJoints,wgsl:c,glsl:l,stages:m,vbLayout:{arrayStride:8,attributes:[]},bglEntry:()=>({binding:12,visibility:0}),bindEntry:()=>({binding:12,resource:null}),upload(r,o,a,E,_){n.bindTexture0(s),e.texSubImage2D(e.TEXTURE_2D,0,0,r/u,i.RowJoints*3,Math.ceil(a/u),e.RGBA,e.FLOAT,_,o>>>2)},glProgram(r){e.uniform1i(e.getUniformLocation(r,"u_joints"),d)}}}function x(t){let e=t.seam;!e||!t.ext||t.ext.anim||(t.ext.anim=e.kind==="webgpu"?g(e):h(e))}var y=19799,w=65536,b=1<<20;function T(t){x(t.render);let e=t.render.ext?.anim;e&&t.report?.("anim.palette",{joints:e.joints});for(let n of[v.Skeleton,v.AnimClip])t.addLoader({kind:n,async load(s,r){let o=new Uint8Array(await(await t.fetchBytes(s,r)).arrayBuffer()),a=new DataView(o.buffer,o.byteOffset,o.byteLength);if(o.byteLength<f.size||o.byteLength>(n===v.AnimClip?b:w)||a.getUint16(0,!0)!==y||a.getUint32(4,!0)!==o.byteLength)throw{assetError:p.Decode};return{resource:{destroy(){}},residentKib:0,meta:o}}})}export{T as installWorker};
