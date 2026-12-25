var de=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,ge={bc7:[36492,36493],astc4x4:[37808,37840],etc2:[37496,37497]},ce={bc7:"bc7-rgba-unorm",astc4x4:"astc-4x4-unorm",etc2:"etc2-rgba8unorm",rgba8:"rgba8unorm"};function A(a,e,r,n){let g=r[0].length,h=n.format!=="rgba8"&&n.format!=="rg8",i=n.format==="rg8"?2:4;if(a.kind==="webgpu"){let f=a.device.createTexture({label:"terrain",size:[e,e,r.length],mipLevelCount:g,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,format:n.format==="rg8"?"rg8unorm":ce[n.format]+(n.srgb?"-srgb":"")});return r.forEach((s,u)=>s.forEach((t,_)=>{let o=e>>_,c=o+3>>2;a.device.queue.writeTexture({texture:f,mipLevel:_,origin:[0,0,u]},t,h?{bytesPerRow:16*c,rowsPerImage:c}:{bytesPerRow:i*o,rowsPerImage:o},h?[4*c,4*c]:[o,o])})),{raw:f,destroy:()=>f.destroy()}}let d=a.gl,l=n.format==="rg8"?d.RG8:n.format==="rgba8"?n.srgb?d.SRGB8_ALPHA8:d.RGBA8:ge[n.format][n.srgb?1:0],{raw:v,target:b,destroy:m}=J(a,e,g,l,n.array?r.length:0,n.repeat===!0);d.pixelStorei(d.UNPACK_ALIGNMENT,1);let p=n.format==="rg8"?d.RG:d.RGBA;return r.forEach((f,s)=>f.forEach((u,t)=>{let _=e>>t;n.array?h?d.compressedTexSubImage3D(b,t,0,0,s,_,_,1,l,u):d.texSubImage3D(b,t,0,0,s,_,_,1,p,d.UNSIGNED_BYTE,u):d.texSubImage2D(b,t,0,0,_,_,p,d.UNSIGNED_BYTE,u)})),d.pixelStorei(d.UNPACK_ALIGNMENT,4),{raw:v,destroy:m}}function J(a,e,r,n,g,h){let i=a.gl,d=i.createTexture(),l=g>0?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D;g>0?(i.bindTexture(l,d),i.texStorage3D(l,r,n,e,e,g)):(a.st.bindTexture0(d),i.texStorage2D(l,r,n,e,e)),i.texParameteri(l,i.TEXTURE_MIN_FILTER,r>1?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(l,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(l,i.TEXTURE_WRAP_S,h?i.REPEAT:i.CLAMP_TO_EDGE),i.texParameteri(l,i.TEXTURE_WRAP_T,h?i.REPEAT:i.CLAMP_TO_EDGE);let v=h?i.getExtension("EXT_texture_filter_anisotropic"):null;return v&&i.texParameterf(l,v.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),{raw:d,target:l,destroy:()=>{i.deleteTexture(d),a.st.invalidate()}}}function me(a,e,r,n,g){let h=Math.log2(r)+1;if(a.kind==="webgpu"){let b=e.gpu.ext?.mips;if(!b)throw new Error("render-terrain: layers need the unit asset-image");let m=g?"rgba8unorm-srgb":"rgba8unorm",p=a.device.createTexture({label:"terrain",size:[r,r,n.length],format:m,mipLevelCount:h,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return n.forEach((f,s)=>{a.device.queue.copyExternalImageToTexture({source:f},{texture:p,origin:[0,0,s]},[r,r]),b.generate(p,m,h,s)}),{raw:p,destroy:()=>p.destroy()}}let i=a.gl,{raw:d,target:l,destroy:v}=J(a,r,h,g?i.SRGB8_ALPHA8:i.RGBA8,n.length,!0);return n.forEach((b,m)=>i.texSubImage3D(l,0,0,0,m,r,r,1,i.RGBA,i.UNSIGNED_BYTE,b)),i.generateMipmap(l),{raw:d,destroy:v}}async function fe(a,e,r,n){let g=new DataView(r.buffer,r.byteOffset,r.byteLength),h=8,i=()=>{throw{assetError:4}};(r.byteLength<h+16||g.getUint16(0,!0)!==19799||g.getUint16(2,!0)!==1)&&i();let d=t=>g.getUint32(t,!0),l=d(h+0),v=d(h+4),b=h+16;if((l<1||l>4||v<4||(v&v-1)!==0||r.byteLength<b+16*l)&&i(),v>e.gpu.maxTextureSize)throw{assetError:5};let m=Array.from({length:2*l},(t,_)=>{let o=d(b+8*_),c=o+d(b+8*_+4);return c>r.byteLength?i():r.slice(o,c)}),p=[],f=(t,_)=>t.filter((o,c)=>(c&1)===_),s=[],u=(t,_)=>{let o=_===0?v:t[0].width;return o<4||o>v||(o&o-1)!==0||t.some(c=>c.width!==o||c.height!==o)?i():o};try{if(d(h+8)!==0){let t=e.transcode;if(!t)throw new Error("render-terrain: KTX2 layers need the unit asset-ktx2");let _=await Promise.all(m.map(o=>t(async()=>o.slice(),n)));for(let o of[0,1]){let c=f(_,o),T=c[0].format,U=c[0].levels.length,P=u(c,o);c.some(x=>x.format!==T||x.levels.length!==U)&&i(),p.push(A(a,P,c.map(x=>x.levels),{format:T,srgb:o===0,array:!0,repeat:!0}))}}else{let t=e.decode??(c=>createImageBitmap(c,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),_=await Promise.allSettled(m.map(c=>t(new Blob([c]))));for(let c of _)c.status==="fulfilled"&&s.push(c.value);let o=s.length===m.length?s:i();if(n.aborted)throw n.reason;for(let c of[0,1])p.push(me(a,e,u(f(o,c),c),f(o,c),c===0))}if(n.aborted)throw n.reason}catch(t){for(let _ of p)_.destroy();throw t}finally{for(let t of s)t.close()}return{colour:p[0],surface:p[1],destroy(){for(;p.length>0;)p.pop().destroy()}}}function ve(a,e,r,n,g,h,i){let d=e+r*r,l=0;for(let v=h,b=h*r;v<i;v++)for(let m=0;m<r;m++,b++){let p=a[e+b]|a[d+b]<<8,f=m>0?g[b-1]:0,s=v>0?g[b-r]:0,u=f+s-(m>0&&v>0?g[b-r-1]:0)+(p>>>1^-(p&1))&65535;l|=u>>16-n,g[b]=u}return l===0}function be(a,e,r,n,g,h){for(let i=g,d=2*g*(e-1);i<h;i++)for(let l=0,v=i*e;l<e-1;l++,v++){let b=a[v],m=a[v+1],p=a[v+e],f=a[v+e+1],s=(m+f-b-p)*r,u=(p+f-b-m)*r,t=127/Math.sqrt(1+s*s+u*u);n[d++]=128.5-s*t,n[d++]=128.5-u*t}}function _e(a,e,r,n,g,h){let i=r*e,d=e>>1;for(let l=g,v=g*d*r;l<h;l++)for(let b=0,m=2*l*i;b<d;b++,m+=r)for(let p=0;p<r;p++,m++)n[v++]=a[m]+a[m+r]+a[m+i]+a[m+i+r]+2>>2}async function pe(a,e,r,n,g,h,i,d){let l=performance.now(),v=async(u,t,_)=>{for(let o=0;o<u;o+=t){if(_(o,Math.min(o+t,u))===!1||d.aborted)return!1;performance.now()-l>2&&(await new Promise(c=>setTimeout(c)),l=performance.now())}return!0},b=async(u,t,_)=>{let o=[u];for(;t>1;t>>=1){let c=o[o.length-1],T=t>>1,U=new Uint8Array(_*T*T),P=t;await v(T,32,(x,S)=>_e(c,P,_,U,x,S)),o.push(U)}return o},m=new Uint16Array(r*r),p=new Uint8Array(2*(r-1)**2);if(!await v(r,32,(u,t)=>ve(a,e,r,n,m,u,t)))return null;await v(r,256,(u,t)=>{for(let _=u*r;_<t*r;_++){let o=m[_];m[_]=o<<n|o>>16-2*n}}),await v(r-1,32,(u,t)=>be(m,r,g,p,u,t));let f=await b(p,r-1,2),s=i?await b(a.subarray(h),i,4):null;return d.aborted?null:{heights:new Uint8Array(m.buffer),normals:f,weights:s}}var Q=`struct TerrainDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, ta: vec4<f32>, tb: vec4<f32>, eye: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: TerrainDraw;`,ee="layout(std140) uniform Draw { uvec4 dh; vec4 ta; vec4 tb; vec4 eye; };",re=`
@group(0) @binding(26) var<uniform> patches: array<vec4<f32>, 1024>;
fn terrain_h(p: vec2<f32>) -> f32 { return dot(textureLoad(t_base, vec2<i32>(p), 0).rg, vec2(255.0, 65280.0)); }
struct TerrainVertex { world: vec3<f32>, at: vec2<f32> }
fn terrain_vertex(pos: vec4<f32>, i: u32) -> TerrainVertex {
  let q = patches[i];
  let m = meshes[dh.user0];
  let g = floor(m.dequant_offset.xz + pos.xz * m.dequant_scale.xz + 0.5);
  let row = floor(q.x / 4096.0);
  let o = vec2(q.x - row * 4096.0, row);
  let e = dh.ta.xz + (o + g * q.y) * dh.ta.w - dh.eye.xz;
  let k = clamp((length(e) - q.z) * q.w, 0.0, 1.0);
  let odd = g - 2.0 * floor(g * 0.5);
  let a = min(o + g * q.y, dh.tb.zw);
  let b = min(o + (g - odd) * q.y, dh.tb.zw);
  let h = mix(terrain_h(a), terrain_h(b), k);
  var r: TerrainVertex;
  r.at = a - (a - b) * k;
  r.world = vec3(dh.ta.x + r.at.x * dh.ta.w, dh.ta.y + h * dh.tb.x, dh.ta.z + r.at.y * dh.ta.w);
  return r;
}
`,te=`layout(std140) uniform Terrain { vec4 patches[1024]; };
uniform sampler2D u_meshes;
uniform sampler2D t_base;
layout(location = 0) in vec4 a_pos;
float terrain_h(vec2 p) { return dot(texelFetch(t_base, ivec2(p), 0).rg, vec2(255.0, 65280.0)); }
vec3 terrain_vertex(int i, out vec2 at) {
  vec4 q = patches[i];
  int mi = int(dh.z);
  ivec2 mt = ivec2((mi % 1024) * 2, mi / 1024);
  vec2 g = floor(texelFetch(u_meshes, mt + ivec2(1, 0), 0).xz + a_pos.xz * texelFetch(u_meshes, mt, 0).xz + 0.5);
  float row = floor(q.x / 4096.0);
  vec2 o = vec2(q.x - row * 4096.0, row);
  vec2 e = ta.xz + (o + g * q.y) * ta.w - eye.xz;
  float k = clamp((length(e) - q.z) * q.w, 0.0, 1.0);
  vec2 odd = g - 2.0 * floor(g * 0.5);
  vec2 a = min(o + g * q.y, tb.zw), b = min(o + (g - odd) * q.y, tb.zw);
  float h = mix(terrain_h(a), terrain_h(b), k);
  at = a - (a - b) * k;
  return vec3(ta.x + at.x * ta.w, ta.y + h * tb.x, ta.z + at.y * ta.w);
}
`,he=`${re}
@vertex
fn vs_terrain(v: VbIn, @builtin(instance_index) ii: u32) -> VsOut {
  let p = terrain_vertex(v.pos, dh.instance_base + ii);
  var o: VsOut;
  o.world = p.world;
  o.pos = frame.view_proj * vec4(p.world, 1.0);
  o.n = vec3(0.0, 1.0, 0.0);
  o.uv = p.at / (dh.tb.y - 1.0);
  o.ao = 1.0;
  return o;
}
`,ae=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
${ee}
`,ye=`${ae}out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;
${te}
void main() {
  vec2 at;
  v_world = terrain_vertex(int(dh.x) + gl_InstanceID, at);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_n = vec3(0.0, 1.0, 0.0);
  v_t = vec4(0.0);
  v_uv = at / (tb.y - 1.0);
  v_ao = 1.0;
}`,xe=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(1) @binding(1) var t_base: texture_2d<f32>;
${Q}
${re}
@vertex
fn vs_terrain_caster(@location(0) pos: vec4<f32>, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  var p = frame.view_proj * vec4(terrain_vertex(pos, ii).world, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0));
  return p;
}
`,we=`${ae}uniform uint u_first;
${te}
void main() {
  vec2 at;
  gl_Position = frame.view_proj * vec4(terrain_vertex(int(u_first) + gl_InstanceID, at), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,Te=`#version 300 es
precision highp float;
void main() {}`;function w(a,e,r,n){let g=a.indexOf(e),h=a.indexOf(r,g);if(g<0||h<0||a.indexOf(e,g+1)>=0)throw new Error(`render-terrain: anchor ${e.trim()} is not once in render-pbr's shader`);return a.slice(0,g)+n+a.slice(h+r.length)}var Ee=[0,1,2,3],L="(255.0 / 127.0) - 128.0 / 127.0",ie=a=>Ee.map(e=>`${a(e)} * w.${"xyzw"[e]}`).join(" + ");function Ue(a){let e=w(a,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",";",Q);e=w(e,"var t_occlusion: texture_2d<f32>;",";","var t_occlusion: texture_2d_array<f32>;"),e=w(e,"var t_emissive: texture_2d<f32>;",";",`var t_emissive: texture_2d_array<f32>;
@group(1) @binding(6) var tile: sampler;`);let r=n=>ie(g=>`textureSample(${n}, tile, uv * p.emissive.${"xyzw"[g]}, ${g}).rgb`);return e=w(e,"let uv = uv_transform(i.uv, p);",";",`let uv = i.uv;
  let w = textureSample(t_mr, samp, uv);
  let sf = ${r("t_emissive")};`),e=w(e," * textureSample(t_base, samp, uv);",";",` * vec4(${r("t_occlusion")}, 1.0);`),e=w(e,"let mr = textureSample(t_mr, samp, uv);",";","let mr = sf.bbb;"),e=w(e,"textureSample(t_occlusion, samp, uv).r",".r","1.0"),e=w(e,"  var tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  let tn = textureSample(t_normal, samp, uv).rg * ${L};
  let dn = sf.rg * ${L};
  let Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  let N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += p.emissive.rgb",`
`,"")}function Pe(a){let e=w(a,"layout(std140) uniform Draw { uvec4 dh; };","};",ee);for(let n of["t_occlusion","t_emissive"])e=w(e,`uniform sampler2D ${n};`,";",`uniform highp sampler2DArray ${n};`);let r=n=>ie(g=>`texture(${n}, vec3(uv * emissive.${"xyzw"[g]}, ${g}.0)).rgb`);return e=w(e,"  vec2 s = v_uv * uvOs.zw;","-sr * s.x + cr * s.y);",`  vec2 uv = v_uv;
  vec4 w = texture(t_mr, uv);
  vec3 sf = ${r("t_emissive")};`),e=w(e," * texture(t_base, uv);",";",` * vec4(${r("t_occlusion")}, 1.0);`),e=w(e,"vec4 mr = texture(t_mr, uv);",";","vec3 mr = sf.bbb;"),e=w(e,"texture(t_occlusion, uv).r",".r","1.0"),e=w(e,"  vec3 tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  vec2 tn = texture(t_normal, uv).rg * ${L}, dn = sf.rg * ${L};
  vec3 Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  vec3 N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += emissive.rgb",`
`,"")}var Re=56,j=19,H=12,Be=19799,ze=1;function Z(a,e,r){let n=[];for(let g=e,h=0;g>=1;g>>=1)n.push(a.subarray(h,h+r*g*g)),h+=r*g*g;return n}function Ae(a){let e=a.render.seam,r=a.render.ext;if(e&&r&&!r.terrain){let d=null,l,v={cap:16384,unit:16,dstUnit:16,block:1};if(e.kind==="webgpu"){let f=GPUShaderStage.VERTEX,s=GPUShaderStage.FRAGMENT,u=(_,o,c)=>({binding:_,visibility:o,texture:{sampleType:"float",viewDimension:c}});l=e.device.createBindGroupLayout({label:"material-terrain",entries:[{binding:0,visibility:s,sampler:{type:"filtering"}},u(1,f,"2d"),u(2,s,"2d"),u(3,s,"2d"),u(4,s,"2d-array"),u(5,s,"2d-array"),{binding:6,visibility:s,sampler:{type:"filtering"}}]});let t=d=e.device.createBuffer({label:"terrain",size:16384,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});(r.targets??=[])[j]={...v,upload:(_,o,c,T,U)=>e.device.queue.writeBuffer(t,o,U.u8,c,T)}}else{let f=e.gl,s=f.createBuffer();f.bindBuffer(f.UNIFORM_BUFFER,s),f.bufferData(f.UNIFORM_BUFFER,16384,f.DYNAMIC_DRAW),f.bindBufferBase(f.UNIFORM_BUFFER,H,s),(r.targets??=[])[j]={...v,upload(u,t,_,o,c){f.bindBuffer(f.UNIFORM_BUFFER,s),f.bufferSubData(f.UNIFORM_BUFFER,t,c.u8,_,o)}}}let b=()=>[{binding:26,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}],m=()=>[{binding:26,resource:{buffer:d}}],p=f=>{let s=e.gl;s.uniformBlockBinding(f,s.getUniformBlockIndex(f,"Terrain"),H)};r.terrain={material:l,stages:he,variant:(f,s)=>({wgsl:Ue(f),glsl:{vs:ye,fs:Pe(s)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,terrain:!0}),bglEntries:b,bindEntries:m,glProgram:p,caster(f){let s={p:Re,cls:934187,material:!0};if(e.kind==="webgl2")return f.addCaster({...s,vs:we,fs:Te,setup:p});let u=e.device,t=u.createBindGroupLayout({label:"frame-terrain-caster",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},...b()]});f.addCaster({...s,vb:[0],bind:u.createBindGroup({layout:t,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},...m()]}),desc:{label:"terrain-caster",layout:u.createPipelineLayout({bindGroupLayouts:[t,l,e.drawBgl]}),vertex:{module:u.createShaderModule({code:e.structs+de+xe,label:"terrain-caster"}),entryPoint:"vs_terrain_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]}}})}}}let n=(d,l)=>A(e,1,[[Uint8Array.of(...d,255)]],{format:"rgba8",srgb:l,array:!0,repeat:!0}),g=null,h=()=>g??={colour:n([255,255,255],!0),surface:n([128,128,255],!1),destroy(){}},i=null;a.addLoader({kind:28,async load(d,l){if(!e)throw{assetError:4};return{resource:await fe(e,a,new Uint8Array(await(await a.fetchBytes(d,l)).arrayBuffer()),l),residentKib:d.residentKib??0}}}),a.addLoader({kind:27,gpuKind:"material",async load(d,l,v){let b=new Uint8Array(await(await a.fetchBytes(d,l)).arrayBuffer()),m=new DataView(b.buffer),p=8,f=()=>{throw{assetError:4}};(b.byteLength<p+96||m.getUint16(0,!0)!==Be||m.getUint16(2,!0)!==ze)&&f();let s=y=>m.getUint32(p+y,!0),u=y=>m.getFloat32(p+y,!0),t=s(16),_=s(20),o=s(28),c=s(32),T=m.getUint32(4,!0),U=y=>{let E=0;for(;y>=1;y>>=1)E+=y*y;return E},P=U(t-1),x=s(76),S=m.getBigUint64(p+8,!0),N=T===o,k=N?c:c+2*P;(_<1||_>8||t!==(16<<_-1)+1||o<p+96||c!==o+(2*t*t+3&-4)||T!==c&&!N||(x&x-1)!==0||x>2048||x===0!=(S===0n)||b.byteLength!==(x===0?k:s(72)+4*(N?x*x:U(x)))||x!==0&&s(72)!==(k+3&-4))&&f();let I=u(52),ne=I<=819?3:I<=1638?2:I<=3276?1:0,C,oe=N?pe(b,o,t,ne,I/65535/(2*u(48)),s(72),x,l).catch(y=>(C=y,null)):void 0,V=x===0?[m.getBigUint64(p+0,!0)]:[m.getBigUint64(p+0,!0),S],M=await Promise.allSettled(V.map(y=>a.loadDep(y,l))),B=[],F=()=>{for(;B.length>0;)B.pop().destroy()};for(let y of M)y.status==="fulfilled"&&y.value&&B.push(y.value.resource);let D=await oe,Y=M.find(y=>y.status==="rejected");if(Y||B.length!==V.length||l.aborted||D===null)throw F(),l.aborted?l.reason:Y?.reason??C??{assetError:4};let[K,q]=M.map(y=>y.value);if(m.setBigUint64(p+0,BigInt(K.gpuId),!0),e&&r?.pbr){let y=new Float32Array(24);y.set([u(56),u(60),u(64),1],0),y.set([0,u(68),1,0],8),y.set([0,0,1,1],16),y.set([u(80),u(84),u(88),u(92)],4);try{let E=R=>(B.push(R),R),$=E(A(e,t,[[D?.heights??b.subarray(o,o+2*t*t)]],{format:"rg8"})),O=E(A(e,t-1,[D?.normals??Z(b.subarray(c),t-1,2)],{format:"rg8"})),X=E(A(e,x||1,[x===0?[Uint8Array.of(255,0,0,0)]:D?.weights??Z(b.subarray(s(72)),x,4)],{format:"rgba8"})),G=q?q.inner:h();if(e.kind==="webgl2")E(a.render.createMaterial(y,[$,X,O,G.colour,G.surface],v)),e.matTex[v].arrays=!0;else{E(a.render.createMaterial(y,[$,X,O,null,null],v));let R=e.device,W={minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"},le=e.matBinds[v];i??=[R.createSampler(W),R.createSampler({...W,addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4})];let z=(se,ue)=>se.raw.createView({dimension:ue});e.matBinds[v]=R.createBindGroup({label:"material-terrain",layout:r.terrain.material,entries:[{binding:0,resource:i[0]},{binding:1,resource:z($,"2d")},{binding:2,resource:z(X,"2d")},{binding:3,resource:z(O,"2d")},{binding:4,resource:z(G.colour,"2d-array")},{binding:5,resource:z(G.surface,"2d-array")},{binding:6,resource:i[1]}]}),E({destroy:()=>{e.matBinds[v]=le}})}}catch(E){throw F(),E}}return{resource:{destroy:F},residentKib:Math.ceil((2*t*t+2*P+(x===0?0:4*U(x)))/1024)+K.residentKib+(q?.residentKib??0),meta:b.subarray(0,T)}}})}export{Ae as installWorker};
