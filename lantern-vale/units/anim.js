var f=1024;var v=48,h=256,k=1<<20,E=f*32,S=f*4,d=h*v,c={decl:`
@group(0) @binding(12) var<storage, read> joint_palette: array<mat3x4<f32>>;
struct SkinIn { @location(3) joints: vec4<u32>, @location(4) weights: vec4<f32> }
`,fn:`
// rows of the blended matrix: world = vec4(p, 1.0) * skin_mat(...), direction = vec4(d, 0.0) * skin_mat(...)
fn skin_mat(base: u32, s: SkinIn) -> mat3x4<f32> {
  return joint_palette[base + s.joints.x] * s.weights.x + joint_palette[base + s.joints.y] * s.weights.y
    + joint_palette[base + s.joints.z] * s.weights.z + joint_palette[base + s.joints.w] * s.weights.w;
}
`},l={decl:`
uniform sampler2D u_joints; // RGBA32F, 3 texels per joint, 256 joints per row
layout(location = 3) in uvec4 a_joints;
layout(location = 4) in vec4 a_weights;
`,fn:`
void skin_rows(int base, out vec4 r0, out vec4 r1, out vec4 r2) {
  r0 = vec4(0.0); r1 = vec4(0.0); r2 = vec4(0.0);
  for (int k = 0; k < 4; k++) {
    int j = base + int(a_joints[k]);
    ivec2 tc = ivec2((j % 256) * 3, j / 256);
    float w = a_weights[k];
    r0 += texelFetch(u_joints, tc, 0) * w;
    r1 += texelFetch(u_joints, tc + ivec2(1, 0), 0) * w;
    r2 += texelFetch(u_joints, tc + ivec2(2, 0), 0) * w;
  }
}
`},p={pbrEntry:"vs_pbr_skinned",casterEntry:"vs_caster_skinned",maskCasterEntry:"vs_mask_caster_skinned",pbrWgsl:c.decl+c.fn+`
// B4a: dh.instance_base is the instance's first joint in the palette; the skin matrices are in world space.
// M4-D2b: instance i of the draw starts dh.flags >> 8 joints further (L1 draws; L0 draws one, flags 0)
@vertex
fn vs_pbr_skinned(v: VbIn, s: SkinIn, @builtin(instance_index) ii: u32) -> VsOut {
  let k = skin_mat(dh.instance_base + ii * (dh.flags >> 8u), s);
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
  skin_rows(int(dh.x) + gl_InstanceID * int(dh.y >> 8u), r0, r1, r2); // M4-D2b: flags >> 8 joints an instance
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec4 p = vec4(of.xyz + a_pos.xyz * sc.xyz, 1.0);
  v_world = vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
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
fn vs_caster_skinned(@location(0) pos: vec4<f32>, s: SkinIn, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  let m = meshes[dh.user0];
  let world = vec4(m.dequant_offset.xyz + pos.xyz * m.dequant_scale.xyz, 1.0) * skin_mat(dh.instance_base + ii * (dh.flags >> 8u), s);
  var p = frame.view_proj * vec4(world, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0));
  return p;
}
`,maskCasterWgsl:c.decl+c.fn+`
@vertex
fn vs_mask_caster_skinned(v: McIn, s: SkinIn, @builtin(instance_index) ii: u32) -> McOut {
  let m = meshes[dh.user0];
  let world = vec4(m.dequant_offset.xyz + v.pos.xyz * m.dequant_scale.xyz, 1.0) * skin_mat(dh.instance_base + ii * (dh.flags >> 8u), s);
  var o: McOut;
  o.pos = frame.view_proj * vec4(world, 1.0);
  o.pos.z = max(o.pos.z, -1e6 * abs(o.pos.w - 1.0));
  o.uv = v.uv;
  return o;
}
`,maskCasterGlslVs:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(std140) uniform Draw { uvec4 dh; }; // DrawHeader: x = first joint, z = mesh gpu_id, w = material
uniform sampler2D u_meshes;
layout(location = 0) in vec4 a_pos; // unorm16x4
layout(location = 2) in vec2 a_uv;
out vec2 v_uv;
${l.decl}${l.fn}
void main() {
  vec4 r0, r1, r2;
  skin_rows(int(dh.x) + gl_InstanceID * int(dh.y >> 8u), r0, r1, r2);
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % MESH_ROW) * 2, mi / MESH_ROW);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec4 p = vec4(of.xyz + a_pos.xyz * sc.xyz, 1.0);
  gl_Position = frame.view_proj * vec4(dot(r0, p), dot(r1, p), dot(r2, p), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
  v_uv = a_uv;
}`,casterGlslVs:`#version 300 es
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
  skin_rows(int(dh.x) + gl_InstanceID * int(dh.y >> 8u), r0, r1, r2); // M4-D2b: flags >> 8 joints an instance
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % MESH_ROW) * 2, mi / MESH_ROW);
  vec4 sc = texelFetch(u_meshes, mt, 0);
  vec4 of = texelFetch(u_meshes, mt + ivec2(1, 0), 0);
  vec4 p = vec4(of.xyz + a_pos.xyz * sc.xyz, 1.0);
  gl_Position = frame.view_proj * vec4(dot(r0, p), dot(r1, p), dot(r2, p), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`},_=13,m=256*48;function x(i){let e=i.device,o=t=>e.createBuffer({size:t*48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC,label:"joint-palette"}),r=o(4096),s={joints:4096,wgsl:c,glsl:l,stages:p,vbLayout:{arrayStride:8,attributes:[{shaderLocation:3,format:"uint8x4",offset:0},{shaderLocation:4,format:"unorm8x4",offset:4}]},bglEntry:()=>({binding:12,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}),bindEntry:()=>({binding:12,resource:{buffer:r}}),upload(t,n,a,u){e.queue.writeBuffer(r,t,u,n,a)},glProgram(){},grow(t){t<=s.joints||(r.destroy(),r=o(t),s.joints=t)},paletteBuffer:()=>r};return s}function y(i){let e=i.gl,o=i.st,r=n=>{let a=e.createTexture();return e.activeTexture(e.TEXTURE0+_),e.bindTexture(e.TEXTURE_2D,a),e.texStorage2D(e.TEXTURE_2D,1,e.RGBA32F,256*3,Math.ceil(n/256)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),o.invalidate(),a},s=r(4096),t={joints:4096,wgsl:c,glsl:l,stages:p,vbLayout:{arrayStride:8,attributes:[]},bglEntry:()=>({binding:12,visibility:0}),bindEntry:()=>({binding:12,resource:null}),upload(n,a,u,T,g){o.bindTexture0(s),e.texSubImage2D(e.TEXTURE_2D,0,0,n/m,256*3,Math.ceil(u/m),e.RGBA,e.FLOAT,g,a>>>2)},glProgram(n){e.uniform1i(e.getUniformLocation(n,"u_joints"),_)},grow(n){n<=t.joints||(e.deleteTexture(s),s=r(n),t.joints=n)},paletteTexture:()=>s};return t}function w(i){let e=i.seam;if(!e||!i.ext||i.ext.anim)return;let o=i.ext.anim=e.kind==="webgpu"?x(e):y(e);(i.ext.targets??=[])[7]={get cap(){return o.joints*v},unit:v,dstUnit:d,block:d,upload:(r,s,t,n,a)=>o.upload(s,t,n,a.u8,a.f32)}}var b=19799,j=65536,z=1<<20;function D(i){w(i.render);let e=i.render.ext?.anim;e&&i.report?.("anim.palette",{joints:e.joints});for(let o of[6,5])i.addLoader({kind:o,async load(r,s){let t=new Uint8Array(await(await i.fetchBytes(r,s)).arrayBuffer()),n=new DataView(t.buffer,t.byteOffset,t.byteLength);if(t.byteLength<8||t.byteLength>(o===5?z:j)||n.getUint16(0,!0)!==b||n.getUint32(4,!0)!==t.byteLength)throw{assetError:4};return{resource:{destroy(){}},residentKib:0,meta:t}}})}export{D as installWorker};
