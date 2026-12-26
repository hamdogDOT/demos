var ve=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,fe={bc7:[36492,36493],astc4x4:[37808,37840],etc2:[37496,37497]},be={bc7:"bc7-rgba-unorm",astc4x4:"astc-4x4-unorm",etc2:"etc2-rgba8unorm",rgba8:"rgba8unorm"};function A(r,e,t,a){let d=t[0].length,_=a.format!=="rgba8"&&a.format!=="rg8",n=a.format==="rg8"?2:4;if(r.kind==="webgpu"){let m=r.device.createTexture({label:"terrain",size:[e,e,t.length],mipLevelCount:d,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,format:a.format==="rg8"?"rg8unorm":be[a.format]+(a.srgb?"-srgb":"")});return t.forEach((s,c)=>s.forEach((i,p)=>{let o=e>>p,g=o+3>>2;r.device.queue.writeTexture({texture:m,mipLevel:p,origin:[0,0,c]},i,_?{bytesPerRow:16*g,rowsPerImage:g}:{bytesPerRow:n*o,rowsPerImage:o},_?[4*g,4*g]:[o,o])})),{raw:m,destroy:()=>m.destroy()}}let l=r.gl,u=a.format==="rg8"?l.RG8:a.format==="rgba8"?a.srgb?l.SRGB8_ALPHA8:l.RGBA8:fe[a.format][a.srgb?1:0],{raw:f,target:b,destroy:v}=Q(r,e,d,u,a.array?t.length:0,a.repeat===!0);l.pixelStorei(l.UNPACK_ALIGNMENT,1);let x=a.format==="rg8"?l.RG:l.RGBA;return t.forEach((m,s)=>m.forEach((c,i)=>{let p=e>>i;a.array?_?l.compressedTexSubImage3D(b,i,0,0,s,p,p,1,u,c):l.texSubImage3D(b,i,0,0,s,p,p,1,x,l.UNSIGNED_BYTE,c):l.texSubImage2D(b,i,0,0,p,p,x,l.UNSIGNED_BYTE,c)})),l.pixelStorei(l.UNPACK_ALIGNMENT,4),{raw:f,destroy:v}}function Q(r,e,t,a,d,_){let n=r.gl,l=n.createTexture(),u=d>0?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D;d>0?(n.bindTexture(u,l),n.texStorage3D(u,t,a,e,e,d)):(r.st.bindTexture0(l),n.texStorage2D(u,t,a,e,e)),n.texParameteri(u,n.TEXTURE_MIN_FILTER,t>1?n.LINEAR_MIPMAP_LINEAR:n.LINEAR),n.texParameteri(u,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(u,n.TEXTURE_WRAP_S,_?n.REPEAT:n.CLAMP_TO_EDGE),n.texParameteri(u,n.TEXTURE_WRAP_T,_?n.REPEAT:n.CLAMP_TO_EDGE);let f=_?n.getExtension("EXT_texture_filter_anisotropic"):null;return f&&n.texParameterf(u,f.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,n.getParameter(f.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),{raw:l,target:u,destroy:()=>{n.deleteTexture(l),r.st.invalidate()}}}function pe(r,e,t,a,d){let _=Math.log2(t)+1;if(r.kind==="webgpu"){let b=e.gpu.ext?.mips;if(!b)throw new Error("render-terrain: layers need the unit asset-image");let v=d?"rgba8unorm-srgb":"rgba8unorm",x=r.device.createTexture({label:"terrain",size:[t,t,a.length],format:v,mipLevelCount:_,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return a.forEach((m,s)=>{r.device.queue.copyExternalImageToTexture({source:m},{texture:x,origin:[0,0,s]},[t,t]),b.generate(x,v,_,s)}),{raw:x,destroy:()=>x.destroy()}}let n=r.gl,{raw:l,target:u,destroy:f}=Q(r,t,_,d?n.SRGB8_ALPHA8:n.RGBA8,a.length,!0);return a.forEach((b,v)=>n.texSubImage3D(u,0,0,0,v,t,t,1,n.RGBA,n.UNSIGNED_BYTE,b)),n.generateMipmap(u),{raw:l,destroy:f}}async function xe(r,e,t,a){let d=new DataView(t.buffer,t.byteOffset,t.byteLength),_=8,n=()=>{throw{assetError:4}};(t.byteLength<_+16||d.getUint16(0,!0)!==19799||d.getUint16(2,!0)!==1)&&n();let l=i=>d.getUint32(i,!0),u=l(_+0),f=l(_+4),b=_+16;if((u<1||u>4||f<4||(f&f-1)!==0||t.byteLength<b+16*u)&&n(),f>e.gpu.maxTextureSize)throw{assetError:5};let v=Array.from({length:2*u},(i,p)=>{let o=l(b+8*p),g=o+l(b+8*p+4);return g>t.byteLength?n():t.slice(o,g)}),x=[],m=(i,p)=>i.filter((o,g)=>(g&1)===p),s=[],c=(i,p)=>{let o=p===0?f>>(i[0].skip??0):i[0].width;return o<4||o>f||(o&o-1)!==0||i.some(g=>g.width!==o||g.height!==o)?n():o};try{if(l(_+8)!==0){let i=e.transcode;if(!i)throw new Error("render-terrain: KTX2 layers need the unit asset-ktx2");let p=await Promise.all(v.map(o=>i(async()=>o.slice(),a)));for(let o of[0,1]){let g=m(p,o),T=g[0].format,U=g[0].levels.length,P=c(g,o);g.some(w=>w.format!==T||w.levels.length!==U)&&n(),x.push(A(r,P,g.map(w=>w.levels),{format:T,srgb:o===0,array:!0,repeat:!0}))}}else{let i=e.decode??(g=>createImageBitmap(g,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),p=await Promise.allSettled(v.map(g=>i(new Blob([g]))));for(let g of p)g.status==="fulfilled"&&s.push(g.value);let o=s.length===v.length?s:n();if(a.aborted)throw a.reason;for(let g of[0,1])x.push(pe(r,e,c(m(o,g),g),m(o,g),g===0))}if(a.aborted)throw a.reason}catch(i){for(let p of x)p.destroy();throw i}finally{for(let i of s)i.close()}return{colour:x[0],surface:x[1],destroy(){for(;x.length>0;)x.pop().destroy()}}}function _e(r,e,t,a,d,_,n){let l=e+t*t,u=0;for(let f=_,b=_*t;f<n;f++)for(let v=0;v<t;v++,b++){let x=r[e+b]|r[l+b]<<8,m=v>0?d[b-1]:0,s=f>0?d[b-t]:0,c=m+s-(v>0&&f>0?d[b-t-1]:0)+(x>>>1^-(x&1))&65535;u|=c>>16-a,d[b]=c}return u===0}function he(r,e,t,a,d,_){for(let n=d,l=2*d*(e-1);n<_;n++)for(let u=0,f=n*e;u<e-1;u++,f++){let b=r[f],v=r[f+1],x=r[f+e],m=r[f+e+1],s=(v+m-b-x)*t,c=(x+m-b-v)*t,i=127/Math.sqrt(1+s*s+c*c);a[l++]=128.5-s*i,a[l++]=128.5-c*i}}function we(r,e,t,a,d,_){let n=t*e,l=e>>1;for(let u=d,f=d*l*t;u<_;u++)for(let b=0,v=2*u*n;b<l;b++,v+=t)for(let x=0;x<t;x++,v++)a[f++]=r[v]+r[v+t]+r[v+n]+r[v+n+t]+2>>2}async function ye(r,e,t,a,d,_,n,l){let u=performance.now(),f=async(c,i,p)=>{for(let o=0;o<c;o+=i){if(p(o,Math.min(o+i,c))===!1||l.aborted)return!1;performance.now()-u>2&&(await new Promise(g=>setTimeout(g)),u=performance.now())}return!0},b=async(c,i,p)=>{let o=[c];for(;i>1;i>>=1){let g=o[o.length-1],T=i>>1,U=new Uint8Array(p*T*T),P=i;await f(T,32,(w,N)=>we(g,P,p,U,w,N)),o.push(U)}return o},v=new Uint16Array(t*t),x=new Uint8Array(2*(t-1)**2);if(!await f(t,32,(c,i)=>_e(r,e,t,a,v,c,i)))return null;await f(t,256,(c,i)=>{for(let p=c*t;p<i*t;p++){let o=v[p];v[p]=o<<a|o>>16-2*a}}),await f(t-1,32,(c,i)=>he(v,t,d,x,c,i));let m=await b(x,t-1,2),s=n?await b(r.subarray(_),n,4):null;return l.aborted?null:{heights:new Uint8Array(v.buffer),normals:m,weights:s}}var ee="max(1.0 - dot(w, vec4(1.0)), 0.0)",te=r=>`smoothstep(0.28, 0.72, cover + 6.0 * cover * (${r}.x + ${r}.y))`,re=`struct TerrainDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, ta: vec4<f32>, tb: vec4<f32>, eye: vec4<f32>, }
@group(2) @binding(0) var<uniform> dh: TerrainDraw;`,ae="layout(std140) uniform Draw { uvec4 dh; vec4 ta; vec4 tb; vec4 eye; };",ie=`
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
`,ne=`layout(std140) uniform Terrain { vec4 patches[1024]; };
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
`,Te=`${ie}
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
`,oe=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
${ae}
`,Ee=`${oe}out vec3 v_world;
out vec3 v_n;
out vec4 v_t;
out vec2 v_uv;
out float v_ao;
${ne}
void main() {
  vec2 at;
  v_world = terrain_vertex(int(dh.x) + gl_InstanceID, at);
  gl_Position = frame.view_proj * vec4(v_world, 1.0);
  gl_Position.z = WEFT_CLIP_Z(gl_Position.z, gl_Position.w);
  v_n = vec3(0.0, 1.0, 0.0);
  v_t = vec4(0.0);
  v_uv = at / (tb.y - 1.0);
  v_ao = 1.0;
}`,Ue=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(0) @binding(4) var<storage, read> meshes: array<MeshTableRow>;
@group(1) @binding(1) var t_base: texture_2d<f32>;
${re}
${ie}
@vertex
fn vs_terrain_caster(@location(0) pos: vec4<f32>, @builtin(instance_index) ii: u32) -> @builtin(position) vec4<f32> {
  var p = frame.view_proj * vec4(terrain_vertex(pos, ii).world, 1.0);
  p.z = max(p.z, -1e6 * abs(p.w - 1.0));
  return p;
}
`,Pe=`${oe}uniform uint u_first;
${ne}
void main() {
  vec2 at;
  gl_Position = frame.view_proj * vec4(terrain_vertex(int(u_first) + gl_InstanceID, at), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,Re=`#version 300 es
precision highp float;
void main() {}`;function y(r,e,t,a){let d=r.indexOf(e),_=r.indexOf(t,d);if(d<0||_<0||r.indexOf(e,d+1)>=0)throw new Error(`render-terrain: anchor ${e.trim()} is not once in render-pbr's shader`);return r.slice(0,d)+a+r.slice(_+t.length)}var X=[0,1,2,3],L="(255.0 / 127.0) - 128.0 / 127.0",se=r=>X.map(e=>`${r(e)} * w.${"xyzw"[e]}`).join(" + ");function Be(r){let e=y(r,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",";",re);e=y(e,"var t_occlusion: texture_2d<f32>;",";","var t_occlusion: texture_2d_array<f32>;"),e=y(e,"var t_emissive: texture_2d<f32>;",";",`var t_emissive: texture_2d_array<f32>;
@group(1) @binding(6) var tile: sampler;`);let t=a=>se(d=>`textureSample(${a}, tile, uv * p.emissive.${"xyzw"[d]}, ${d}).rgb`);return e=y(e,"let uv = uv_transform(i.uv, p);",";",`let uv = i.uv;
  let w = textureSample(t_mr, samp, uv);
  let cover = ${ee};
  let s0 = textureSample(t_emissive, tile, uv * p.emissive.x, 0).rgb;
  let drift = s0.rg - 0.50196;
  let under = s0 * w.x + ${X.slice(1).map(a=>`textureSample(t_emissive, tile, uv * p.emissive.${"xyzw"[a]}, ${a}).rgb * w.${"xyzw"[a]}`).join(" + ")};
  let snow = ${te("(under.rg - 0.50196 * (1.0 - cover))")};
  let bare = (1.0 - snow) / max(1.0 - cover, 0.004);
  let sf = under * bare + snow * vec3(0.50196 + drift * ${.55}, 0.62);`),e=y(e," * textureSample(t_base, samp, uv);",";",` * vec4((${t("t_occlusion")}) * bare + snow * (vec3(0.88, 0.91, 0.95) - 0.5 * abs(drift.x + drift.y)), 1.0);`),e=y(e,"let mr = textureSample(t_mr, samp, uv);",";","let mr = sf.bbb;"),e=y(e,"textureSample(t_occlusion, samp, uv).r",".r","1.0"),e=y(e,"  var tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  let tn = textureSample(t_normal, samp, uv).rg * ${L};
  let dn = sf.rg * ${L};
  let Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  let N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),y(e,"  color += p.emissive.rgb",`
`,"")}function Se(r){let e=y(r,"layout(std140) uniform Draw { uvec4 dh; };","};",ae);for(let a of["t_occlusion","t_emissive"])e=y(e,`uniform sampler2D ${a};`,";",`uniform highp sampler2DArray ${a};`);let t=a=>se(d=>`texture(${a}, vec3(uv * emissive.${"xyzw"[d]}, ${d}.0)).rgb`);return e=y(e,"  vec2 s = v_uv * uvOs.zw;","-sr * s.x + cr * s.y);",`  vec2 uv = v_uv;
  vec4 w = texture(t_mr, uv);
  float cover = ${ee};
  vec3 s0 = texture(t_emissive, vec3(uv * emissive.x, 0.0)).rgb;
  vec2 drift = s0.rg - 0.50196;
  vec3 under = s0 * w.x + ${X.slice(1).map(a=>`texture(t_emissive, vec3(uv * emissive.${"xyzw"[a]}, ${a}.0)).rgb * w.${"xyzw"[a]}`).join(" + ")};
  float snow = ${te("(under.rg - 0.50196 * (1.0 - cover))")}, bare = (1.0 - snow) / max(1.0 - cover, 0.004);
  vec3 sf = under * bare + snow * vec3(0.50196 + drift * ${.55}, 0.62);`),e=y(e," * texture(t_base, uv);",";",` * vec4((${t("t_occlusion")}) * bare + snow * (vec3(0.88, 0.91, 0.95) - 0.5 * abs(drift.x + drift.y)), 1.0);`),e=y(e,"vec4 mr = texture(t_mr, uv);",";","vec3 mr = sf.bbb;"),e=y(e,"texture(t_occlusion, uv).r",".r","1.0"),e=y(e,"  vec3 tn = ",`N = normalize(T * tn.x + B * tn.y + N * tn.z);
`,`  vec2 tn = texture(t_normal, uv).rg * ${L}, dn = sf.rg * ${L};
  vec3 Ng = vec3(tn.x, sqrt(max(1.0 - dot(tn, tn), 0.0)), tn.y);
  vec3 N = normalize(vec3(Ng.x + dn.x, Ng.y * sqrt(max(1.0 - dot(dn, dn), 0.0)), Ng.z + dn.y));
`),y(e,"  color += emissive.rgb",`
`,"")}var Ae=56,H=19,Z=12,Ne=19799,Ie=1;function J(r,e,t){let a=[];for(let d=e,_=0;d>=1;d>>=1)a.push(r.subarray(_,_+t*d*d)),_+=t*d*d;return a}function $e(r){let e=r.render.seam,t=r.render.ext;if(e&&t&&!t.terrain){let l=null,u,f={cap:16384,unit:16,dstUnit:16,block:1};if(e.kind==="webgpu"){let m=GPUShaderStage.VERTEX,s=GPUShaderStage.FRAGMENT,c=(p,o,g)=>({binding:p,visibility:o,texture:{sampleType:"float",viewDimension:g}});u=e.device.createBindGroupLayout({label:"material-terrain",entries:[{binding:0,visibility:s,sampler:{type:"filtering"}},c(1,m,"2d"),c(2,s,"2d"),c(3,s,"2d"),c(4,s,"2d-array"),c(5,s,"2d-array"),{binding:6,visibility:s,sampler:{type:"filtering"}}]});let i=l=e.device.createBuffer({label:"terrain",size:16384,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});(t.targets??=[])[H]={...f,upload:(p,o,g,T,U)=>e.device.queue.writeBuffer(i,o,U.u8,g,T)}}else{let m=e.gl,s=m.createBuffer();m.bindBuffer(m.UNIFORM_BUFFER,s),m.bufferData(m.UNIFORM_BUFFER,16384,m.DYNAMIC_DRAW),m.bindBufferBase(m.UNIFORM_BUFFER,Z,s),(t.targets??=[])[H]={...f,upload(c,i,p,o,g){m.bindBuffer(m.UNIFORM_BUFFER,s),m.bufferSubData(m.UNIFORM_BUFFER,i,g.u8,p,o)}}}let b=()=>[{binding:26,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}],v=()=>[{binding:26,resource:{buffer:l}}],x=m=>{let s=e.gl;s.uniformBlockBinding(m,s.getUniformBlockIndex(m,"Terrain"),Z)};t.terrain={material:u,stages:Te,variant:(m,s)=>({wgsl:m&&Be(m),glsl:{vs:Ee,fs:s&&Se(s)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,terrain:!0}),bglEntries:b,bindEntries:v,glProgram:x,caster(m){let s={p:Ae,cls:934187,material:!0};if(e.kind==="webgl2")return m.addCaster({...s,vs:Pe,fs:Re,setup:x});let c=e.device,i=c.createBindGroupLayout({label:"frame-terrain-caster",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},...b()]});m.addCaster({...s,vb:[0],bind:c.createBindGroup({layout:i,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},...v()]}),desc:{label:"terrain-caster",layout:c.createPipelineLayout({bindGroupLayouts:[i,u,e.drawBgl]}),vertex:{module:c.createShaderModule({code:e.structs+ve+Ue,label:"terrain-caster"}),entryPoint:"vs_terrain_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]}}})}}}let a=(l,u)=>A(e,1,[[Uint8Array.of(...l,255)]],{format:"rgba8",srgb:u,array:!0,repeat:!0}),d=null,_=()=>d??={colour:a([255,255,255],!0),surface:a([128,128,255],!1),destroy(){}},n=null;r.addLoader({kind:28,async load(l,u){if(!e)throw{assetError:4};return{resource:await xe(e,r,new Uint8Array(await(await r.fetchBytes(l,u)).arrayBuffer()),u),residentKib:l.residentKib??0}}}),r.addLoader({kind:27,gpuKind:"material",async load(l,u,f){let b=new Uint8Array(await(await r.fetchBytes(l,u)).arrayBuffer()),v=new DataView(b.buffer),x=8,m=()=>{throw{assetError:4}};(b.byteLength<x+96||v.getUint16(0,!0)!==Ne||v.getUint16(2,!0)!==Ie)&&m();let s=h=>v.getUint32(x+h,!0),c=h=>v.getFloat32(x+h,!0),i=s(16),p=s(20),o=s(28),g=s(32),T=v.getUint32(4,!0),U=h=>{let E=0;for(;h>=1;h>>=1)E+=h*h;return E},P=U(i-1),w=s(76),N=v.getBigUint64(x+8,!0),I=T===o,C=I?g:g+2*P;(p<1||p>8||i!==(16<<p-1)+1||o<x+96||g!==o+(2*i*i+3&-4)||T!==g&&!I||(w&w-1)!==0||w>2048||w===0!=(N===0n)||b.byteLength!==(w===0?C:s(72)+4*(I?w*w:U(w)))||w!==0&&s(72)!==(C+3&-4))&&m();let $=c(52),le=$<=819?3:$<=1638?2:$<=3276?1:0,V,ue=I?ye(b,o,i,le,$/65535/(2*c(48)),s(72),w,u).catch(h=>(V=h,null)):void 0,Y=w===0?[v.getBigUint64(x+0,!0)]:[v.getBigUint64(x+0,!0),N],ce=r.render.ext?.pbr?.use?.need([54],l.artifact),M=await Promise.allSettled(Y.map(h=>r.loadDep(h,u))),B=[],z=()=>{for(;B.length>0;)B.pop().destroy()};for(let h of M)h.status==="fulfilled"&&h.value&&B.push(h.value.resource);let D=await ue;try{await ce}catch(h){throw z(),h}let j=M.find(h=>h.status==="rejected");if(j||B.length!==Y.length||u.aborted||D===null)throw z(),u.aborted?u.reason:j?.reason??V??{assetError:4};let[K,F]=M.map(h=>h.value);if(v.setBigUint64(x+0,BigInt(K.gpuId),!0),e&&t?.pbr){let h=new Float32Array(24);h.set([c(56),c(60),c(64),1],0),h.set([0,c(68),1,0],8),h.set([0,0,1,1],16),h.set([c(80),c(84),c(88),c(92)],4);try{let E=R=>(B.push(R),R),q=E(A(e,i,[[D?.heights??b.subarray(o,o+2*i*i)]],{format:"rg8"})),O=E(A(e,i-1,[D?.normals??J(b.subarray(g),i-1,2)],{format:"rg8"})),k=E(A(e,w||1,[w===0?[Uint8Array.of(255,0,0,0)]:D?.weights??J(b.subarray(s(72)),w,4)],{format:"rgba8"})),G=F?F.inner:_();if(e.kind==="webgl2")E(r.render.createMaterial(h,[q,k,O,G.colour,G.surface],f)),e.matTex[f].arrays=!0;else{E(r.render.createMaterial(h,[q,k,O,null,null],f));let R=e.device,W={minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"},de=e.matBinds[f];n??=[R.createSampler(W),R.createSampler({...W,addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4})];let S=(ge,me)=>ge.raw.createView({dimension:me});e.matBinds[f]=R.createBindGroup({label:"material-terrain",layout:t.terrain.material,entries:[{binding:0,resource:n[0]},{binding:1,resource:S(q,"2d")},{binding:2,resource:S(k,"2d")},{binding:3,resource:S(O,"2d")},{binding:4,resource:S(G.colour,"2d-array")},{binding:5,resource:S(G.surface,"2d-array")},{binding:6,resource:n[1]}]}),E({destroy:()=>{e.matBinds[f]=de}})}}catch(E){throw z(),E}}return{resource:{destroy:z},residentKib:Math.ceil((2*i*i+2*P+(w===0?0:4*U(w)))/1024)+K.residentKib+(F?.residentKib??0),meta:b.subarray(0,T)}}})}var ze=854891248;export{ze as abi,$e as installWorker};
