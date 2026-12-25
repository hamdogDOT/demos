var de=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,ge={bc7:[36492,36493],astc4x4:[37808,37840],etc2:[37496,37497]},fe={bc7:"bc7-rgba-unorm",astc4x4:"astc-4x4-unorm",etc2:"etc2-rgba8unorm",rgba8:"rgba8unorm"};function A(r,e,t,n){let d=t[0].length,_=n.format!=="rgba8"&&n.format!=="rg8",i=n.format==="rg8"?2:4;if(r.kind==="webgpu"){let m=r.device.createTexture({label:"terrain",size:[e,e,t.length],mipLevelCount:d,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,format:n.format==="rg8"?"rg8unorm":fe[n.format]+(n.srgb?"-srgb":"")});return t.forEach((u,c)=>u.forEach((a,p)=>{let o=e>>p,g=o+3>>2;r.device.queue.writeTexture({texture:m,mipLevel:p,origin:[0,0,c]},a,_?{bytesPerRow:16*g,rowsPerImage:g}:{bytesPerRow:i*o,rowsPerImage:o},_?[4*g,4*g]:[o,o])})),{raw:m,destroy:()=>m.destroy()}}let l=r.gl,s=n.format==="rg8"?l.RG8:n.format==="rgba8"?n.srgb?l.SRGB8_ALPHA8:l.RGBA8:ge[n.format][n.srgb?1:0],{raw:b,target:v,destroy:f}=Q(r,e,d,s,n.array?t.length:0,n.repeat===!0);l.pixelStorei(l.UNPACK_ALIGNMENT,1);let h=n.format==="rg8"?l.RG:l.RGBA;return t.forEach((m,u)=>m.forEach((c,a)=>{let p=e>>a;n.array?_?l.compressedTexSubImage3D(v,a,0,0,u,p,p,1,s,c):l.texSubImage3D(v,a,0,0,u,p,p,1,h,l.UNSIGNED_BYTE,c):l.texSubImage2D(v,a,0,0,p,p,h,l.UNSIGNED_BYTE,c)})),l.pixelStorei(l.UNPACK_ALIGNMENT,4),{raw:b,destroy:f}}function Q(r,e,t,n,d,_){let i=r.gl,l=i.createTexture(),s=d>0?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D;d>0?(i.bindTexture(s,l),i.texStorage3D(s,t,n,e,e,d)):(r.st.bindTexture0(l),i.texStorage2D(s,t,n,e,e)),i.texParameteri(s,i.TEXTURE_MIN_FILTER,t>1?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(s,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(s,i.TEXTURE_WRAP_S,_?i.REPEAT:i.CLAMP_TO_EDGE),i.texParameteri(s,i.TEXTURE_WRAP_T,_?i.REPEAT:i.CLAMP_TO_EDGE);let b=_?i.getExtension("EXT_texture_filter_anisotropic"):null;return b&&i.texParameterf(s,b.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,i.getParameter(b.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),{raw:l,target:s,destroy:()=>{i.deleteTexture(l),r.st.invalidate()}}}function me(r,e,t,n,d){let _=Math.log2(t)+1;if(r.kind==="webgpu"){let v=e.gpu.ext?.mips;if(!v)throw new Error("render-terrain: layers need the unit asset-image");let f=d?"rgba8unorm-srgb":"rgba8unorm",h=r.device.createTexture({label:"terrain",size:[t,t,n.length],format:f,mipLevelCount:_,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return n.forEach((m,u)=>{r.device.queue.copyExternalImageToTexture({source:m},{texture:h,origin:[0,0,u]},[t,t]),v.generate(h,f,_,u)}),{raw:h,destroy:()=>h.destroy()}}let i=r.gl,{raw:l,target:s,destroy:b}=Q(r,t,_,d?i.SRGB8_ALPHA8:i.RGBA8,n.length,!0);return n.forEach((v,f)=>i.texSubImage3D(s,0,0,0,f,t,t,1,i.RGBA,i.UNSIGNED_BYTE,v)),i.generateMipmap(s),{raw:l,destroy:b}}async function be(r,e,t,n){let d=new DataView(t.buffer,t.byteOffset,t.byteLength),_=8,i=()=>{throw{assetError:4}};(t.byteLength<_+16||d.getUint16(0,!0)!==19799||d.getUint16(2,!0)!==1)&&i();let l=a=>d.getUint32(a,!0),s=l(_+0),b=l(_+4),v=_+16;if((s<1||s>4||b<4||(b&b-1)!==0||t.byteLength<v+16*s)&&i(),b>e.gpu.maxTextureSize)throw{assetError:5};let f=Array.from({length:2*s},(a,p)=>{let o=l(v+8*p),g=o+l(v+8*p+4);return g>t.byteLength?i():t.slice(o,g)}),h=[],m=(a,p)=>a.filter((o,g)=>(g&1)===p),u=[],c=(a,p)=>{let o=p===0?b:a[0].width;return o<4||o>b||(o&o-1)!==0||a.some(g=>g.width!==o||g.height!==o)?i():o};try{if(l(_+8)!==0){let a=e.transcode;if(!a)throw new Error("render-terrain: KTX2 layers need the unit asset-ktx2");let p=await Promise.all(f.map(o=>a(async()=>o.slice(),n)));for(let o of[0,1]){let g=m(p,o),T=g[0].format,U=g[0].levels.length,P=c(g,o);g.some(y=>y.format!==T||y.levels.length!==U)&&i(),h.push(A(r,P,g.map(y=>y.levels),{format:T,srgb:o===0,array:!0,repeat:!0}))}}else{let a=e.decode??(g=>createImageBitmap(g,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),p=await Promise.allSettled(f.map(g=>a(new Blob([g]))));for(let g of p)g.status==="fulfilled"&&u.push(g.value);let o=u.length===f.length?u:i();if(n.aborted)throw n.reason;for(let g of[0,1])h.push(me(r,e,c(m(o,g),g),m(o,g),g===0))}if(n.aborted)throw n.reason}catch(a){for(let p of h)p.destroy();throw a}finally{for(let a of u)a.close()}return{colour:h[0],surface:h[1],destroy(){for(;h.length>0;)h.pop().destroy()}}}function ve(r,e,t,n,d,_,i){let l=e+t*t,s=0;for(let b=_,v=_*t;b<i;b++)for(let f=0;f<t;f++,v++){let h=r[e+v]|r[l+v]<<8,m=f>0?d[v-1]:0,u=b>0?d[v-t]:0,c=m+u-(f>0&&b>0?d[v-t-1]:0)+(h>>>1^-(h&1))&65535;s|=c>>16-n,d[v]=c}return s===0}function pe(r,e,t,n,d,_){for(let i=d,l=2*d*(e-1);i<_;i++)for(let s=0,b=i*e;s<e-1;s++,b++){let v=r[b],f=r[b+1],h=r[b+e],m=r[b+e+1],u=(f+m-v-h)*t,c=(h+m-v-f)*t,a=127/Math.sqrt(1+u*u+c*c);n[l++]=128.5-u*a,n[l++]=128.5-c*a}}function he(r,e,t,n,d,_){let i=t*e,l=e>>1;for(let s=d,b=d*l*t;s<_;s++)for(let v=0,f=2*s*i;v<l;v++,f+=t)for(let h=0;h<t;h++,f++)n[b++]=r[f]+r[f+t]+r[f+i]+r[f+i+t]+2>>2}async function _e(r,e,t,n,d,_,i,l){let s=performance.now(),b=async(c,a,p)=>{for(let o=0;o<c;o+=a){if(p(o,Math.min(o+a,c))===!1||l.aborted)return!1;performance.now()-s>2&&(await new Promise(g=>setTimeout(g)),s=performance.now())}return!0},v=async(c,a,p)=>{let o=[c];for(;a>1;a>>=1){let g=o[o.length-1],T=a>>1,U=new Uint8Array(p*T*T),P=a;await b(T,32,(y,S)=>he(g,P,p,U,y,S)),o.push(U)}return o},f=new Uint16Array(t*t),h=new Uint8Array(2*(t-1)**2);if(!await b(t,32,(c,a)=>ve(r,e,t,n,f,c,a)))return null;await b(t,256,(c,a)=>{for(let p=c*t;p<a*t;p++){let o=f[p];f[p]=o<<n|o>>16-2*n}}),await b(t-1,32,(c,a)=>pe(f,t,d,h,c,a));let m=await v(h,t-1,2),u=i?await v(r.subarray(_),i,4):null;return l.aborted?null:{heights:new Uint8Array(f.buffer),normals:m,weights:u}}var J=`struct TerrainDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, ta: vec4<f32>, tb: vec4<f32>, eye: vec4<f32>, }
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
`,xe=`${te}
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
}`,we=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(1) @binding(1) var t_base: texture_2d<f32>;
${J}
${te}
@vertex
fn vs_terrain_caster(@location(0) pos: vec4<f32>, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  var p = frame.view_proj * vec4(terrain_vertex(pos, ii).world, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0));
  return p;
}
`,Te=`${ae}uniform uint u_first;
${re}
void main() {
  vec2 at;
  gl_Position = frame.view_proj * vec4(terrain_vertex(int(u_first) + gl_InstanceID, at), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,Ee=`#version 300 es
precision highp float;
void main() {}`;function w(r,e,t,n){let d=r.indexOf(e),_=r.indexOf(t,d);if(d<0||_<0||r.indexOf(e,d+1)>=0)throw new Error(`render-terrain: anchor ${e.trim()} is not once in render-pbr's shader`);return r.slice(0,d)+n+r.slice(_+t.length)}var Ue=[0,1,2,3],M="(255.0 / 127.0) - 128.0 / 127.0",ie=r=>Ue.map(e=>`${r(e)} * w.${"xyzw"[e]}`).join(" + ");function Pe(r){let e=w(r,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",";",J);e=w(e,"var t_occlusion: texture_2d<f32>;",";","var t_occlusion: texture_2d_array<f32>;"),e=w(e,"var t_emissive: texture_2d<f32>;",";",`var t_emissive: texture_2d_array<f32>;
@group(1) @binding(6) var tile: sampler;`);let t=n=>ie(d=>`textureSample(${n}, tile, uv * p.emissive.${"xyzw"[d]}, ${d}).rgb`);return e=w(e,"let uv = uv_transform(i.uv, p);",";",`let uv = i.uv;
  let w = textureSample(t_mr, samp, uv);
  let sf = ${t("t_emissive")};`),e=w(e," * textureSample(t_base, samp, uv);",";",` * vec4(${t("t_occlusion")}, 1.0);`),e=w(e,"let mr = textureSample(t_mr, samp, uv);",";","let mr = sf.bbb;"),e=w(e,"textureSample(t_occlusion, samp, uv).r",".r","1.0"),e=w(e,"  var tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  let tn = textureSample(t_normal, samp, uv).rg * ${M};
  let dn = sf.rg * ${M};
  let Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  let N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += p.emissive.rgb",`
`,"")}function Re(r){let e=w(r,"layout(std140) uniform Draw { uvec4 dh; };","};",ee);for(let n of["t_occlusion","t_emissive"])e=w(e,`uniform sampler2D ${n};`,";",`uniform highp sampler2DArray ${n};`);let t=n=>ie(d=>`texture(${n}, vec3(uv * emissive.${"xyzw"[d]}, ${d}.0)).rgb`);return e=w(e,"  vec2 s = v_uv * uvOs.zw;","-sr * s.x + cr * s.y);",`  vec2 uv = v_uv;
  vec4 w = texture(t_mr, uv);
  vec3 sf = ${t("t_emissive")};`),e=w(e," * texture(t_base, uv);",";",` * vec4(${t("t_occlusion")}, 1.0);`),e=w(e,"vec4 mr = texture(t_mr, uv);",";","vec3 mr = sf.bbb;"),e=w(e,"texture(t_occlusion, uv).r",".r","1.0"),e=w(e,"  vec3 tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  vec2 tn = texture(t_normal, uv).rg * ${M}, dn = sf.rg * ${M};
  vec3 Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  vec3 N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),w(e,"  color += emissive.rgb",`
`,"")}var Be=56,W=19,H=12,ze=19799,Ae=1;function Z(r,e,t){let n=[];for(let d=e,_=0;d>=1;d>>=1)n.push(r.subarray(_,_+t*d*d)),_+=t*d*d;return n}function Se(r){let e=r.render.seam,t=r.render.ext;if(e&&t&&!t.terrain){let l=null,s,b={cap:16384,unit:16,dstUnit:16,block:1};if(e.kind==="webgpu"){let m=GPUShaderStage.VERTEX,u=GPUShaderStage.FRAGMENT,c=(p,o,g)=>({binding:p,visibility:o,texture:{sampleType:"float",viewDimension:g}});s=e.device.createBindGroupLayout({label:"material-terrain",entries:[{binding:0,visibility:u,sampler:{type:"filtering"}},c(1,m,"2d"),c(2,u,"2d"),c(3,u,"2d"),c(4,u,"2d-array"),c(5,u,"2d-array"),{binding:6,visibility:u,sampler:{type:"filtering"}}]});let a=l=e.device.createBuffer({label:"terrain",size:16384,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});(t.targets??=[])[W]={...b,upload:(p,o,g,T,U)=>e.device.queue.writeBuffer(a,o,U.u8,g,T)}}else{let m=e.gl,u=m.createBuffer();m.bindBuffer(m.UNIFORM_BUFFER,u),m.bufferData(m.UNIFORM_BUFFER,16384,m.DYNAMIC_DRAW),m.bindBufferBase(m.UNIFORM_BUFFER,H,u),(t.targets??=[])[W]={...b,upload(c,a,p,o,g){m.bindBuffer(m.UNIFORM_BUFFER,u),m.bufferSubData(m.UNIFORM_BUFFER,a,g.u8,p,o)}}}let v=()=>[{binding:26,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}],f=()=>[{binding:26,resource:{buffer:l}}],h=m=>{let u=e.gl;u.uniformBlockBinding(m,u.getUniformBlockIndex(m,"Terrain"),H)};t.terrain={material:s,stages:xe,variant:(m,u)=>({wgsl:Pe(m),glsl:{vs:ye,fs:Re(u)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,terrain:!0}),bglEntries:v,bindEntries:f,glProgram:h,caster(m){let u={p:Be,cls:934187,material:!0};if(e.kind==="webgl2")return m.addCaster({...u,vs:Te,fs:Ee,setup:h});let c=e.device,a=c.createBindGroupLayout({label:"frame-terrain-caster",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},...v()]});m.addCaster({...u,vb:[0],bind:c.createBindGroup({layout:a,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},...f()]}),desc:{label:"terrain-caster",layout:c.createPipelineLayout({bindGroupLayouts:[a,s,e.drawBgl]}),vertex:{module:c.createShaderModule({code:e.structs+de+we,label:"terrain-caster"}),entryPoint:"vs_terrain_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]}}})}}}let n=(l,s)=>A(e,1,[[Uint8Array.of(...l,255)]],{format:"rgba8",srgb:s,array:!0,repeat:!0}),d=null,_=()=>d??={colour:n([255,255,255],!0),surface:n([128,128,255],!1),destroy(){}},i=null;r.addLoader({kind:28,async load(l,s){if(!e)throw{assetError:4};return{resource:await be(e,r,new Uint8Array(await(await r.fetchBytes(l,s)).arrayBuffer()),s),residentKib:l.residentKib??0}}}),r.addLoader({kind:27,gpuKind:"material",async load(l,s,b){let v=new Uint8Array(await(await r.fetchBytes(l,s)).arrayBuffer()),f=new DataView(v.buffer),h=8,m=()=>{throw{assetError:4}};(v.byteLength<h+96||f.getUint16(0,!0)!==ze||f.getUint16(2,!0)!==Ae)&&m();let u=x=>f.getUint32(h+x,!0),c=x=>f.getFloat32(h+x,!0),a=u(16),p=u(20),o=u(28),g=u(32),T=f.getUint32(4,!0),U=x=>{let E=0;for(;x>=1;x>>=1)E+=x*x;return E},P=U(a-1),y=u(76),S=f.getBigUint64(h+8,!0),N=T===o,k=N?g:g+2*P;(p<1||p>8||a!==(16<<p-1)+1||o<h+96||g!==o+(2*a*a+3&-4)||T!==g&&!N||(y&y-1)!==0||y>2048||y===0!=(S===0n)||v.byteLength!==(y===0?k:u(72)+4*(N?y*y:U(y)))||y!==0&&u(72)!==(k+3&-4))&&m();let I=c(52),ne=I<=819?3:I<=1638?2:I<=3276?1:0,C,oe=N?_e(v,o,a,ne,I/65535/(2*c(48)),u(72),y,s).catch(x=>(C=x,null)):void 0,V=y===0?[f.getBigUint64(h+0,!0)]:[f.getBigUint64(h+0,!0),S],le=r.render.ext?.pbr?.use?.need([54],l.artifact),F=await Promise.allSettled(V.map(x=>r.loadDep(x,s))),B=[],D=()=>{for(;B.length>0;)B.pop().destroy()};for(let x of F)x.status==="fulfilled"&&x.value&&B.push(x.value.resource);let G=await oe;try{await le}catch(x){throw D(),x}let Y=F.find(x=>x.status==="rejected");if(Y||B.length!==V.length||s.aborted||G===null)throw D(),s.aborted?s.reason:Y?.reason??C??{assetError:4};let[K,q]=F.map(x=>x.value);if(f.setBigUint64(h+0,BigInt(K.gpuId),!0),e&&t?.pbr){let x=new Float32Array(24);x.set([c(56),c(60),c(64),1],0),x.set([0,c(68),1,0],8),x.set([0,0,1,1],16),x.set([c(80),c(84),c(88),c(92)],4);try{let E=R=>(B.push(R),R),$=E(A(e,a,[[G?.heights??v.subarray(o,o+2*a*a)]],{format:"rg8"})),O=E(A(e,a-1,[G?.normals??Z(v.subarray(g),a-1,2)],{format:"rg8"})),X=E(A(e,y||1,[y===0?[Uint8Array.of(255,0,0,0)]:G?.weights??Z(v.subarray(u(72)),y,4)],{format:"rgba8"})),L=q?q.inner:_();if(e.kind==="webgl2")E(r.render.createMaterial(x,[$,X,O,L.colour,L.surface],b)),e.matTex[b].arrays=!0;else{E(r.render.createMaterial(x,[$,X,O,null,null],b));let R=e.device,j={minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"},se=e.matBinds[b];i??=[R.createSampler(j),R.createSampler({...j,addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4})];let z=(ue,ce)=>ue.raw.createView({dimension:ce});e.matBinds[b]=R.createBindGroup({label:"material-terrain",layout:t.terrain.material,entries:[{binding:0,resource:i[0]},{binding:1,resource:z($,"2d")},{binding:2,resource:z(X,"2d")},{binding:3,resource:z(O,"2d")},{binding:4,resource:z(L.colour,"2d-array")},{binding:5,resource:z(L.surface,"2d-array")},{binding:6,resource:i[1]}]}),E({destroy:()=>{e.matBinds[b]=se}})}}catch(E){throw D(),E}}return{resource:{destroy:D},residentKib:Math.ceil((2*a*a+2*P+(y===0?0:4*U(y)))/1024)+K.residentKib+(q?.residentKib??0),meta:v.subarray(0,T)}}})}export{Se as installWorker};
