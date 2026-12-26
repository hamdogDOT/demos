var O=`
struct ProbesBlock {
  @align(16) params: vec4<f32>,
  @align(16) probes: array<vec4<f32>, 48>,
}

`,X=`
struct ProbesBlock {
  vec4 params; // offset 0
  vec4 probes[48]; // offset 16
}; // size 784

`,B=24,A=25;function T(p,o,d){if(p.split(o).length!==2)throw new Error(`render-probes: anchor ${o.trim()} is not once in render-pbr's shader`);return p.replace(o,()=>d)}var G="color += prefiltered * (fss + fms) * (lighting.ibl.x * lighting.ibl.z * occlusion);";function C(p){let o=`
// M4-C7b: the lighting of fs_pbr`,d=T(p,o,`
${O}
@group(0) @binding(${B}) var<uniform> pb: ProbesBlock;
@group(0) @binding(${A}) var t_probes: texture_2d_array<f32>;
fn probe_read(i: i32, world: vec3<f32>, r: vec3<f32>, lod: f32) -> vec3<f32> {
  let at = pb.probes[i];
  let s = select(vec3(-1.0), vec3(1.0), r >= vec3(0.0));
  let far = (select(pb.probes[i + 1].xyz, pb.probes[i + 2].xyz, r >= vec3(0.0)) - world) / (s * max(abs(r), vec3(1e-6)));
  var d = world + r * max(min(far.x, min(far.y, far.z)), 0.0) - at.xyz;
  d /= abs(d.x) + abs(d.y) + abs(d.z) + 1e-6;
  let o = select(d.xz, (1.0 - abs(d.zx)) * select(vec2(-1.0), vec2(1.0), d.xz >= vec2(0.0)), d.y < 0.0);
  return textureSampleLevel(t_probes, env_samp, o * 0.5 + 0.5, i32(at.w), lod).rgb;
}
fn probes_over(sky: vec3<f32>, world: vec3<f32>, n: vec3<f32>, r: vec3<f32>, rough: f32) -> vec3<f32> {
  var rest = 1.0;
  var w = vec2(0.0);
  var k = vec2(0.0);
  let end = i32(pb.params.x) * 3;
  for (var i = 0; i < end; i += 3) {
    let lo = pb.probes[i + 1];
    let hi = pb.probes[i + 2];
    let p = world + n * hi.w;
    let e = min(p - lo.xyz, hi.xyz - p);
    let a = rest * clamp(1.0 + min(e.x, min(e.y, e.z)) * lo.w, 0.0, 1.0);
    rest -= a;
    let b = vec2<f32>(vec2(a) > w); // w.x >= w.y: the heaviest two so far
    k = vec2(mix(k.x, f32(i), b.x), mix(mix(k.y, f32(i), b.y), k.x, b.x));
    w = vec2(max(w.x, a), max(w.y, min(w.x, a)));
  }
  w *= (1.0 - rest) / max(w.x + w.y, 1e-6);
  let lod = rough * pb.params.z;
  return sky * rest + (probe_read(i32(k.x), world, r, lod) * w.x + probe_read(i32(k.y), world, r, lod) * w.y) * pb.params.w;
}
`+o);return d=T(d,G,`var mirrored = prefiltered * (lighting.ibl.x * lighting.ibl.z);
  if (pb.params.x > 0.0) { mirrored = probes_over(mirrored, world, N, reflect(-V, N), rough); } // the same for the whole frame
  color += mirrored * ((fss + fms) * occlusion);`),d}function S(p){let o=`
// M4-C7b: the lighting of main`,d=T(p,o,`
${X}
layout(std140) uniform Probes { ProbesBlock pb; };
uniform highp sampler2DArray t_probes;
vec3 probe_read(int i, vec3 world, vec3 r, float lod) {
  vec4 at = pb.probes[i];
  vec3 up = vec3(greaterThanEqual(r, vec3(0.0)));
  vec3 far = (mix(pb.probes[i + 1].xyz, pb.probes[i + 2].xyz, up) - world) / ((up * 2.0 - 1.0) * max(abs(r), vec3(1e-6)));
  vec3 d = world + r * max(min(far.x, min(far.y, far.z)), 0.0) - at.xyz;
  d /= abs(d.x) + abs(d.y) + abs(d.z) + 1e-6;
  vec2 o = mix(d.xz, (1.0 - abs(d.zx)) * (vec2(greaterThanEqual(d.xz, vec2(0.0))) * 2.0 - 1.0), float(d.y < 0.0));
  return textureLod(t_probes, vec3(o * 0.5 + 0.5, at.w), lod).rgb;
}
vec3 probes_over(vec3 sky, vec3 world, vec3 n, vec3 r, float rough) {
  float rest = 1.0;
  vec2 w = vec2(0.0);
  vec2 k = vec2(0.0);
  int end = int(pb.params.x) * 3;
  for (int i = 0; i < end; i += 3) {
    vec4 lo = pb.probes[i + 1], hi = pb.probes[i + 2];
    vec3 p = world + n * hi.w, e = min(p - lo.xyz, hi.xyz - p);
    float a = rest * clamp(1.0 + min(e.x, min(e.y, e.z)) * lo.w, 0.0, 1.0);
    rest -= a;
    vec2 b = vec2(greaterThan(vec2(a), w)); // w.x >= w.y: the heaviest two so far
    k = vec2(mix(k.x, float(i), b.x), mix(mix(k.y, float(i), b.y), k.x, b.x));
    w = vec2(max(w.x, a), max(w.y, min(w.x, a)));
  }
  w *= (1.0 - rest) / max(w.x + w.y, 1e-6);
  float lod = rough * pb.params.z;
  return sky * rest + (probe_read(int(k.x), world, r, lod) * w.x + probe_read(int(k.y), world, r, lod) * w.y) * pb.params.w;
}
`+o);return T(d,G,`vec3 mirrored = prefiltered * (lighting.ibl.x * lighting.ibl.z);
  if (pb.params.x > 0.0) { mirrored = probes_over(mirrored, world, N, reflect(-V, N), rough); } // the same for the whole frame
  color += mirrored * ((fss + fms) * occlusion);`)}var M=16,D=10,P=28,$=19799;function q(p){let o=p.render.seam,d=p.render.ext;if(!o||!d||d.probes)return;let U=784,F={cap:U,unit:16,dstUnit:16,block:1},_=new Map,m,w,u,E,R=()=>{},I={wgsl:C,glsl:S};if(o.kind==="webgpu"){let e=o.device,f=GPUShaderStage.FRAGMENT,l=e.createBuffer({label:"probes",size:U,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});m=(r,n,i,c)=>{let t=e.createTexture({label:"probes",size:[r,r,i],mipLevelCount:n,format:"rgba16float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});for(let b=0,a=0;b<n;b++){let s=r>>b,x=s*s*8*i;e.queue.writeTexture({texture:t,mipLevel:b},c,{offset:a,bytesPerRow:s*8,rowsPerImage:s},[s,s,i]),a+=x}return{view:t.createView({dimension:"2d-array"}),tex:null,destroy:()=>t.destroy()}},E=m(1,1,1,new Uint8Array(8)),w={...I,glProgram(){},changed:null,bglEntries:()=>[{binding:B,visibility:f,buffer:{type:"uniform"}},{binding:A,visibility:f,texture:{viewDimension:"2d-array"}}],bindEntries:()=>[{binding:B,resource:{buffer:l}},{binding:A,resource:(u??E).view}]},R=()=>w.changed?.(),(d.targets??=[])[M]={...F,upload(r,n,i,c,t){e.queue.writeBuffer(l,n,t.u8,i,c),L(t.f32[(i>>>2)+1])}}}else{let e=o.gl,f=e.createBuffer(),l=e.TEXTURE_2D_ARRAY;e.bindBuffer(e.UNIFORM_BUFFER,f),e.bufferData(e.UNIFORM_BUFFER,U,e.DYNAMIC_DRAW),e.bindBufferBase(e.UNIFORM_BUFFER,D,f),m=(r,n,i,c)=>{let t=e.createTexture(),b=new Uint16Array(c.buffer,c.byteOffset,c.byteLength>>1);e.activeTexture(e.TEXTURE0+P),e.bindTexture(l,t),e.texStorage3D(l,n,e.RGBA16F,r,r,i);for(let a=0,s=0;a<n;a++){let x=r>>a;e.texSubImage3D(l,a,0,0,0,x,x,i,e.RGBA,e.HALF_FLOAT,b,s),s+=x*x*4*i}return e.texParameteri(l,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(l,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(l,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(l,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.activeTexture(e.TEXTURE0),{view:null,tex:t,destroy:()=>e.deleteTexture(t)}},E=m(1,1,1,new Uint8Array(8)),(d.targets??=[])[M]={...F,upload(r,n,i,c,t){e.bindBuffer(e.UNIFORM_BUFFER,f),e.bufferSubData(e.UNIFORM_BUFFER,n,t.u8,i,c),L(t.f32[(i>>>2)+1])}},o.graph.addPass({name:"probes",reads:[],writes:[],run(){e.activeTexture(e.TEXTURE0+P),e.bindTexture(l,(u??E).tex),e.activeTexture(e.TEXTURE0)}},"main"),w={...I,changed:null,bglEntries:()=>[],bindEntries:()=>[],glProgram(r){e.uniformBlockBinding(r,e.getUniformBlockIndex(r,"Probes"),D),e.uniform1i(e.getUniformLocation(r,"t_probes"),P)}}}let L=e=>{let f=e>0?_.get(e):void 0;f!==u&&(u=f,R())};d.probes=w,p.addLoader({kind:25,async load(e,f,l){let r=new Uint8Array(await(await p.fetchBytes(e,f)).arrayBuffer()),n=new DataView(r.buffer),i=8,c={assetError:4};if(r.byteLength<i+32||n.getUint16(0,!0)!==$||n.getUint16(2,!0)!==1)throw c;let t=h=>n.getUint32(i+h,!0),b=t(0),a=t(4),s=t(8),x=t(12),v=t(16),z=n.getUint32(4,!0);if(b<1||b>64||a<1||a>1024||s<1||a>>s-1<1||z!==i+32+b*40||x<z||(x&1)!==0)throw c;let g=0;for(let h=0;h<s;h++)g+=(a>>h)**2*8*b;let k=v===0?0:a*a*12*b;if(v!==0&&(v<x+g||(v&3)!==0||a<2||(a&a-1)!==0)||r.byteLength!==(v||x+g)+k)throw c;if(f.aborted)throw f.reason??new Error("aborted");let y=m(a,s,b,r.subarray(x));_.set(l,y);let N=k>0?w.live?.(y,r.subarray(v),a,s,b):void 0;return{resource:{destroy:()=>{_.get(l)===y&&_.delete(l),u===y&&(u=void 0,R()),N?.(),y.destroy()}},residentKib:Math.ceil((N?2*g+k:g)/1024),meta:r.subarray(0,z)}}})}var V=1690405811;export{V as abi,q as installWorker};
