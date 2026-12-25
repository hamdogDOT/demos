var ce=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,de={bc7:[36492,36493],astc4x4:[37808,37840],etc2:[37496,37497]},ge={bc7:"bc7-rgba-unorm",astc4x4:"astc-4x4-unorm",etc2:"etc2-rgba8unorm",rgba8:"rgba8unorm"};function A(a,e,t,n){let d=t[0].length,h=n.format!=="rgba8"&&n.format!=="rg8",i=n.format==="rg8"?2:4;if(a.kind==="webgpu"){let f=a.device.createTexture({label:"terrain",size:[e,e,t.length],mipLevelCount:d,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,format:n.format==="rg8"?"rg8unorm":ge[n.format]+(n.srgb?"-srgb":"")});return t.forEach((s,u)=>s.forEach((r,p)=>{let o=e>>p,g=o+3>>2;a.device.queue.writeTexture({texture:f,mipLevel:p,origin:[0,0,u]},r,h?{bytesPerRow:16*g,rowsPerImage:g}:{bytesPerRow:i*o,rowsPerImage:o},h?[4*g,4*g]:[o,o])})),{raw:f,destroy:()=>f.destroy()}}let c=a.gl,l=n.format==="rg8"?c.RG8:n.format==="rgba8"?n.srgb?c.SRGB8_ALPHA8:c.RGBA8:de[n.format][n.srgb?1:0],{raw:b,target:v,destroy:m}=J(a,e,d,l,n.array?t.length:0,n.repeat===!0);c.pixelStorei(c.UNPACK_ALIGNMENT,1);let _=n.format==="rg8"?c.RG:c.RGBA;return t.forEach((f,s)=>f.forEach((u,r)=>{let p=e>>r;n.array?h?c.compressedTexSubImage3D(v,r,0,0,s,p,p,1,l,u):c.texSubImage3D(v,r,0,0,s,p,p,1,_,c.UNSIGNED_BYTE,u):c.texSubImage2D(v,r,0,0,p,p,_,c.UNSIGNED_BYTE,u)})),c.pixelStorei(c.UNPACK_ALIGNMENT,4),{raw:b,destroy:m}}function J(a,e,t,n,d,h){let i=a.gl,c=i.createTexture(),l=d>0?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D;d>0?(i.bindTexture(l,c),i.texStorage3D(l,t,n,e,e,d)):(a.st.bindTexture0(c),i.texStorage2D(l,t,n,e,e)),i.texParameteri(l,i.TEXTURE_MIN_FILTER,t>1?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(l,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(l,i.TEXTURE_WRAP_S,h?i.REPEAT:i.CLAMP_TO_EDGE),i.texParameteri(l,i.TEXTURE_WRAP_T,h?i.REPEAT:i.CLAMP_TO_EDGE);let b=h?i.getExtension("EXT_texture_filter_anisotropic"):null;return b&&i.texParameterf(l,b.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,i.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),{raw:c,target:l,destroy:()=>{i.deleteTexture(c),a.st.invalidate()}}}function me(a,e,t,n,d){let h=Math.log2(t)+1;if(a.kind==="webgpu"){let v=e.gpu.ext?.mips;if(!v)throw new Error("render-terrain: layers need the unit asset-image");let m=d?"rgba8unorm-srgb":"rgba8unorm",_=a.device.createTexture({label:"terrain",size:[t,t,n.length],format:m,mipLevelCount:h,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return n.forEach((f,s)=>{a.device.queue.copyExternalImageToTexture({source:f},{texture:_,origin:[0,0,s]},[t,t]),v.generate(_,m,h,s)}),{raw:_,destroy:()=>_.destroy()}}let i=a.gl,{raw:c,target:l,destroy:b}=J(a,t,h,d?i.SRGB8_ALPHA8:i.RGBA8,n.length,!0);return n.forEach((v,m)=>i.texSubImage3D(l,0,0,0,m,t,t,1,i.RGBA,i.UNSIGNED_BYTE,v)),i.generateMipmap(l),{raw:c,destroy:b}}async function fe(a,e,t,n){let d=new DataView(t.buffer,t.byteOffset,t.byteLength),h=8,i=()=>{throw{assetError:4}};(t.byteLength<h+16||d.getUint16(0,!0)!==19799||d.getUint16(2,!0)!==1)&&i();let c=r=>d.getUint32(r,!0),l=c(h+0),b=c(h+4),v=h+16;if((l<1||l>4||b<4||(b&b-1)!==0||t.byteLength<v+16*l)&&i(),b>e.gpu.maxTextureSize)throw{assetError:5};let m=Array.from({length:2*l},(r,p)=>{let o=c(v+8*p),g=o+c(v+8*p+4);return g>t.byteLength?i():t.slice(o,g)}),_=[],f=(r,p)=>r.filter((o,g)=>(g&1)===p),s=[],u=(r,p)=>{let o=p===0?b:r[0].width;return o<4||o>b||(o&o-1)!==0||r.some(g=>g.width!==o||g.height!==o)?i():o};try{if(c(h+8)!==0){let r=e.transcode;if(!r)throw new Error("render-terrain: KTX2 layers need the unit asset-ktx2");let p=await Promise.all(m.map(o=>r(async()=>o.slice(),n)));for(let o of[0,1]){let g=f(p,o),T=g[0].format,U=g[0].levels.length,P=u(g,o);g.some(x=>x.format!==T||x.levels.length!==U)&&i(),_.push(A(a,P,g.map(x=>x.levels),{format:T,srgb:o===0,array:!0,repeat:!0}))}}else{let r=e.decode??(g=>createImageBitmap(g,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),p=await Promise.allSettled(m.map(g=>r(new Blob([g]))));for(let g of p)g.status==="fulfilled"&&s.push(g.value);let o=s.length===m.length?s:i();if(n.aborted)throw n.reason;for(let g of[0,1])_.push(me(a,e,u(f(o,g),g),f(o,g),g===0))}if(n.aborted)throw n.reason}catch(r){for(let p of _)p.destroy();throw r}finally{for(let r of s)r.close()}return{colour:_[0],surface:_[1],destroy(){for(;_.length>0;)_.pop().destroy()}}}function be(a,e,t,n,d,h,i){let c=e+t*t,l=0;for(let b=h,v=h*t;b<i;b++)for(let m=0;m<t;m++,v++){let _=a[e+v]|a[c+v]<<8,f=m>0?d[v-1]:0,s=b>0?d[v-t]:0,u=f+s-(m>0&&b>0?d[v-t-1]:0)+(_>>>1^-(_&1))&65535;l|=u>>16-n,d[v]=u}return l===0}function ve(a,e,t,n,d,h){for(let i=d,c=2*d*(e-1);i<h;i++)for(let l=0,b=i*e;l<e-1;l++,b++){let v=a[b],m=a[b+1],_=a[b+e],f=a[b+e+1],s=(m+f-v-_)*t,u=(_+f-v-m)*t,r=127/Math.sqrt(1+s*s+u*u);n[c++]=128.5-s*r,n[c++]=128.5-u*r}}function pe(a,e,t,n,d,h){let i=t*e,c=e>>1;for(let l=d,b=d*c*t;l<h;l++)for(let v=0,m=2*l*i;v<c;v++,m+=t)for(let _=0;_<t;_++,m++)n[b++]=a[m]+a[m+t]+a[m+i]+a[m+i+t]+2>>2}async function _e(a,e,t,n,d,h,i,c){let l=performance.now(),b=async(u,r,p)=>{for(let o=0;o<u;o+=r){if(p(o,Math.min(o+r,u))===!1||c.aborted)return!1;performance.now()-l>2&&(await new Promise(g=>setTimeout(g)),l=performance.now())}return!0},v=async(u,r,p)=>{let o=[u];for(;r>1;r>>=1){let g=o[o.length-1],T=r>>1,U=new Uint8Array(p*T*T),P=r;await b(T,32,(x,N)=>pe(g,P,p,U,x,N)),o.push(U)}return o},m=new Uint16Array(t*t),_=new Uint8Array(2*(t-1)**2);if(!await b(t,32,(u,r)=>be(a,e,t,n,m,u,r)))return null;await b(t,256,(u,r)=>{for(let p=u*t;p<r*t;p++){let o=m[p];m[p]=o<<n|o>>16-2*n}}),await b(t-1,32,(u,r)=>ve(m,t,d,_,u,r));let f=await v(_,t-1,2),s=i?await v(a.subarray(h),i,4):null;return c.aborted?null:{heights:new Uint8Array(m.buffer),normals:f,weights:s}}var Q=`struct TerrainDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, ta: vec4<f32>, tb: vec4<f32>, eye: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: TerrainDraw;`,ee="layout(std140) uniform Draw { uvec4 dh; vec4 ta; vec4 tb; vec4 eye; };",te=`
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
`,re=`layout(std140) uniform Terrain { vec4 patches[1024]; };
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
`,he=`${te}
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
${re}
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
${te}
@vertex
fn vs_terrain_caster(@location(0) pos: vec4<f32>, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  var p = frame.view_proj * vec4(terrain_vertex(pos, ii).world, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0));
  return p;
}
`,we=`${ae}uniform uint u_first;
${re}
void main() {
  vec2 at;
  gl_Position = frame.view_proj * vec4(terrain_vertex(int(u_first) + gl_InstanceID, at), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,Te=`#version 300 es
precision highp float;
void main() {}`;function w(a,e,t,n){let d=a.indexOf(e),h=a.indexOf(t,d);if(d<0||h<0||a.indexOf(e,d+1)>=0)throw new Error(`render-terrain: anchor ${e.trim()} is not once in render-pbr's shader`);return a.slice(0,d)+n+a.slice(h+t.length)}var Ee=[0,1,2,3],L="(255.0 / 127.0) - 128.0 / 127.0",ie=a=>Ee.map(e=>`${a(e)} * w.${"xyzw"[e]}`).join(" + ");function Ue(a){let e=w(a,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",";",Q);e=w(e,"var t_occlusion: texture_2d<f32>;",";","var t_occlusion: texture_2d_array<f32>;"),e=w(e,"var t_emissive: texture_2d<f32>;",";",`var t_emissive: texture_2d_array<f32>;
@group(1) @binding(6) var tile: sampler;`);let t=n=>ie(d=>`textureSample(${n}, tile, uv * p.emissive.${"xyzw"[d]}, ${d}).rgb`);return e=w(e,"let uv = uv_transform(i.uv, p);",";",`let uv = i.uv;
  let w = textureSample(t_mr, samp, uv);
  let sf = ${t("t_emissive")};`),e=w(e," * textureSample(t_base, samp, uv);",";",` * vec4(${t("t_occlusion")}, 1.0);`),e=w(e,"let mr = textureSample(t_mr, samp, uv);",";","let mr = sf.bbb;"),e=w(e,"textureSample(t_occlusion, samp, uv).r",".r","1.0"),e=w(e,"  var tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  let tn = textureSample(t_normal, samp, uv).rg * ${L};
  let dn = sf.rg * ${L};
  let Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  let N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += p.emissive.rgb",`
`,"")}function Pe(a){let e=w(a,"layout(std140) uniform Draw { uvec4 dh; };","};",ee);for(let n of["t_occlusion","t_emissive"])e=w(e,`uniform sampler2D ${n};`,";",`uniform highp sampler2DArray ${n};`);let t=n=>ie(d=>`texture(${n}, vec3(uv * emissive.${"xyzw"[d]}, ${d}.0)).rgb`);return e=w(e,"  vec2 s = v_uv * uvOs.zw;","-sr * s.x + cr * s.y);",`  vec2 uv = v_uv;
  vec4 w = texture(t_mr, uv);
  vec3 sf = ${t("t_emissive")};`),e=w(e," * texture(t_base, uv);",";",` * vec4(${t("t_occlusion")}, 1.0);`),e=w(e,"vec4 mr = texture(t_mr, uv);",";","vec3 mr = sf.bbb;"),e=w(e,"texture(t_occlusion, uv).r",".r","1.0"),e=w(e,"  vec3 tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  vec2 tn = texture(t_normal, uv).rg * ${L}, dn = sf.rg * ${L};
  vec3 Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  vec3 N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += emissive.rgb",`
`,"")}var Re=56,j=19,H=12,Be=19799,ze=1;function Z(a,e,t){let n=[];for(let d=e,h=0;d>=1;d>>=1)n.push(a.subarray(h,h+t*d*d)),h+=t*d*d;return n}function Ae(a){let e=a.render.seam,t=a.render.ext;if(e&&t&&!t.terrain){let c=null,l,b={cap:16384,unit:16,dstUnit:16,block:1};if(e.kind==="webgpu"){let f=GPUShaderStage.VERTEX,s=GPUShaderStage.FRAGMENT,u=(p,o,g)=>({binding:p,visibility:o,texture:{sampleType:"float",viewDimension:g}});l=e.device.createBindGroupLayout({label:"material-terrain",entries:[{binding:0,visibility:s,sampler:{type:"filtering"}},u(1,f,"2d"),u(2,s,"2d"),u(3,s,"2d"),u(4,s,"2d-array"),u(5,s,"2d-array"),{binding:6,visibility:s,sampler:{type:"filtering"}}]});let r=c=e.device.createBuffer({label:"terrain",size:16384,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});(t.targets??=[])[j]={...b,upload:(p,o,g,T,U)=>e.device.queue.writeBuffer(r,o,U.u8,g,T)}}else{let f=e.gl,s=f.createBuffer();f.bindBuffer(f.UNIFORM_BUFFER,s),f.bufferData(f.UNIFORM_BUFFER,16384,f.DYNAMIC_DRAW),f.bindBufferBase(f.UNIFORM_BUFFER,H,s),(t.targets??=[])[j]={...b,upload(u,r,p,o,g){f.bindBuffer(f.UNIFORM_BUFFER,s),f.bufferSubData(f.UNIFORM_BUFFER,r,g.u8,p,o)}}}let v=()=>[{binding:26,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}],m=()=>[{binding:26,resource:{buffer:c}}],_=f=>{let s=e.gl;s.uniformBlockBinding(f,s.getUniformBlockIndex(f,"Terrain"),H)};t.terrain={material:l,stages:he,variant:(f,s)=>({wgsl:Ue(f),glsl:{vs:ye,fs:Pe(s)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,terrain:!0}),bglEntries:v,bindEntries:m,glProgram:_,caster(f){let s={p:Re,cls:934187,material:!0};if(e.kind==="webgl2")return f.addCaster({...s,vs:we,fs:Te,setup:_});let u=e.device,r=u.createBindGroupLayout({label:"frame-terrain-caster",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},...v()]});f.addCaster({...s,vb:[0],bind:u.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},...m()]}),desc:{label:"terrain-caster",layout:u.createPipelineLayout({bindGroupLayouts:[r,l,e.drawBgl]}),vertex:{module:u.createShaderModule({code:e.structs+ce+xe,label:"terrain-caster"}),entryPoint:"vs_terrain_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]}}})}}}let n=(c,l)=>A(e,1,[[Uint8Array.of(...c,255)]],{format:"rgba8",srgb:l,array:!0,repeat:!0}),d=null,h=()=>d??={colour:n([255,255,255],!0),surface:n([128,128,255],!1),destroy(){}},i=null;a.addLoader({kind:28,async load(c,l){if(!e)throw{assetError:4};return{resource:await fe(e,a,new Uint8Array(await(await a.fetchBytes(c,l)).arrayBuffer()),l),residentKib:c.residentKib??0}}}),a.addLoader({kind:27,gpuKind:"material",async load(c,l,b){let v=new Uint8Array(await(await a.fetchBytes(c,l)).arrayBuffer()),m=new DataView(v.buffer),_=8,f=()=>{throw{assetError:4}};(v.byteLength<_+96||m.getUint16(0,!0)!==Be||m.getUint16(2,!0)!==ze)&&f();let s=y=>m.getUint32(_+y,!0),u=y=>m.getFloat32(_+y,!0),r=s(16),p=s(20),o=s(28),g=s(32),T=m.getUint32(4,!0),U=y=>{let E=0;for(;y>=1;y>>=1)E+=y*y;return E},P=U(r-1),x=s(76),N=m.getBigUint64(_+8,!0),S=T===o,k=S?g:g+2*P;(p<1||p>8||r!==(16<<p-1)+1||o<_+96||g!==o+(2*r*r+3&-4)||T!==g&&!S||(x&x-1)!==0||x>2048||x===0!=(N===0n)||v.byteLength!==(x===0?k:s(72)+4*(S?x*x:U(x)))||x!==0&&s(72)!==(k+3&-4))&&f();let I=u(52),ne=I<=819?3:I<=1638?2:I<=3276?1:0,C,oe=S?_e(v,o,r,ne,I/65535/(2*u(48)),s(72),x,l).catch(y=>(C=y,null)):void 0,V=x===0?[m.getBigUint64(_+0,!0)]:[m.getBigUint64(_+0,!0),N],M=await Promise.allSettled(V.map(y=>a.loadDep(y,l))),B=[],F=()=>{for(;B.length>0;)B.pop().destroy()};for(let y of M)y.status==="fulfilled"&&y.value&&B.push(y.value.resource);let D=await oe,Y=M.find(y=>y.status==="rejected");if(Y||B.length!==V.length||l.aborted||D===null)throw F(),l.aborted?l.reason:Y?.reason??C??{assetError:4};let[K,q]=M.map(y=>y.value);if(m.setBigUint64(_+0,BigInt(K.gpuId),!0),e&&t?.pbr){let y=new Float32Array(24);y.set([u(56),u(60),u(64),1],0),y.set([0,u(68),1,0],8),y.set([0,0,1,1],16),y.set([u(80),u(84),u(88),u(92)],4);try{let E=R=>(B.push(R),R),$=E(A(e,r,[[D?.heights??v.subarray(o,o+2*r*r)]],{format:"rg8"})),X=E(A(e,r-1,[D?.normals??Z(v.subarray(g),r-1,2)],{format:"rg8"})),O=E(A(e,x||1,[x===0?[Uint8Array.of(255,0,0,0)]:D?.weights??Z(v.subarray(s(72)),x,4)],{format:"rgba8"})),G=q?q.inner:h();if(e.kind==="webgl2")E(a.render.createMaterial(y,[$,O,X,G.colour,G.surface],b)),e.matTex[b].arrays=!0;else{E(a.render.createMaterial(y,[$,O,X,null,null],b));let R=e.device,W={minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"},le=e.matBinds[b];i??=[R.createSampler(W),R.createSampler({...W,addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4})];let z=(se,ue)=>se.raw.createView({dimension:ue});e.matBinds[b]=R.createBindGroup({label:"material-terrain",layout:t.terrain.material,entries:[{binding:0,resource:i[0]},{binding:1,resource:z($,"2d")},{binding:2,resource:z(O,"2d")},{binding:3,resource:z(X,"2d")},{binding:4,resource:z(G.colour,"2d-array")},{binding:5,resource:z(G.surface,"2d-array")},{binding:6,resource:i[1]}]}),E({destroy:()=>{e.matBinds[b]=le}})}}catch(E){throw F(),E}}return{resource:{destroy:F},residentKib:Math.ceil((2*r*r+2*P+(x===0?0:4*U(x)))/1024)+K.residentKib+(q?.residentKib??0),meta:v.subarray(0,T)}}})}export{Ae as installWorker};
