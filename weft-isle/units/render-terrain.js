var ce=`
struct MeshTableRow {
  @align(16) dequant_scale: vec4<f32>,
  @align(16) dequant_offset: vec4<f32>,
}

`,de={bc7:[36492,36493],astc4x4:[37808,37840],etc2:[37496,37497]},ge={bc7:"bc7-rgba-unorm",astc4x4:"astc-4x4-unorm",etc2:"etc2-rgba8unorm",rgba8:"rgba8unorm"};function A(a,e,t,n){let d=t[0].length,_=n.format!=="rgba8"&&n.format!=="rg8",i=n.format==="rg8"?2:4;if(a.kind==="webgpu"){let m=a.device.createTexture({label:"terrain",size:[e,e,t.length],mipLevelCount:d,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST,format:n.format==="rg8"?"rg8unorm":ge[n.format]+(n.srgb?"-srgb":"")});return t.forEach((s,u)=>s.forEach((r,p)=>{let o=e>>p,g=o+3>>2;a.device.queue.writeTexture({texture:m,mipLevel:p,origin:[0,0,u]},r,_?{bytesPerRow:16*g,rowsPerImage:g}:{bytesPerRow:i*o,rowsPerImage:o},_?[4*g,4*g]:[o,o])})),{raw:m,destroy:()=>m.destroy()}}let c=a.gl,l=n.format==="rg8"?c.RG8:n.format==="rgba8"?n.srgb?c.SRGB8_ALPHA8:c.RGBA8:de[n.format][n.srgb?1:0],{raw:v,target:b,destroy:f}=Q(a,e,d,l,n.array?t.length:0,n.repeat===!0);c.pixelStorei(c.UNPACK_ALIGNMENT,1);let h=n.format==="rg8"?c.RG:c.RGBA;return t.forEach((m,s)=>m.forEach((u,r)=>{let p=e>>r;n.array?_?c.compressedTexSubImage3D(b,r,0,0,s,p,p,1,l,u):c.texSubImage3D(b,r,0,0,s,p,p,1,h,c.UNSIGNED_BYTE,u):c.texSubImage2D(b,r,0,0,p,p,h,c.UNSIGNED_BYTE,u)})),c.pixelStorei(c.UNPACK_ALIGNMENT,4),{raw:v,destroy:f}}function Q(a,e,t,n,d,_){let i=a.gl,c=i.createTexture(),l=d>0?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D;d>0?(i.bindTexture(l,c),i.texStorage3D(l,t,n,e,e,d)):(a.st.bindTexture0(c),i.texStorage2D(l,t,n,e,e)),i.texParameteri(l,i.TEXTURE_MIN_FILTER,t>1?i.LINEAR_MIPMAP_LINEAR:i.LINEAR),i.texParameteri(l,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(l,i.TEXTURE_WRAP_S,_?i.REPEAT:i.CLAMP_TO_EDGE),i.texParameteri(l,i.TEXTURE_WRAP_T,_?i.REPEAT:i.CLAMP_TO_EDGE);let v=_?i.getExtension("EXT_texture_filter_anisotropic"):null;return v&&i.texParameterf(l,v.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,i.getParameter(v.MAX_TEXTURE_MAX_ANISOTROPY_EXT))),{raw:c,target:l,destroy:()=>{i.deleteTexture(c),a.st.invalidate()}}}function fe(a,e,t,n,d){let _=Math.log2(t)+1;if(a.kind==="webgpu"){let b=e.gpu.ext?.mips;if(!b)throw new Error("render-terrain: layers need the unit asset-image");let f=d?"rgba8unorm-srgb":"rgba8unorm",h=a.device.createTexture({label:"terrain",size:[t,t,n.length],format:f,mipLevelCount:_,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});return n.forEach((m,s)=>{a.device.queue.copyExternalImageToTexture({source:m},{texture:h,origin:[0,0,s]},[t,t]),b.generate(h,f,_,s)}),{raw:h,destroy:()=>h.destroy()}}let i=a.gl,{raw:c,target:l,destroy:v}=Q(a,t,_,d?i.SRGB8_ALPHA8:i.RGBA8,n.length,!0);return n.forEach((b,f)=>i.texSubImage3D(l,0,0,0,f,t,t,1,i.RGBA,i.UNSIGNED_BYTE,b)),i.generateMipmap(l),{raw:c,destroy:v}}async function me(a,e,t,n){let d=new DataView(t.buffer,t.byteOffset,t.byteLength),_=8,i=()=>{throw{assetError:4}};(t.byteLength<_+16||d.getUint16(0,!0)!==19799||d.getUint16(2,!0)!==1)&&i();let c=r=>d.getUint32(r,!0),l=c(_+0),v=c(_+4),b=_+16;if((l<1||l>4||v<4||(v&v-1)!==0||t.byteLength<b+16*l)&&i(),v>e.gpu.maxTextureSize)throw{assetError:5};let f=Array.from({length:2*l},(r,p)=>{let o=c(b+8*p),g=o+c(b+8*p+4);return g>t.byteLength?i():t.slice(o,g)}),h=[],m=(r,p)=>r.filter((o,g)=>(g&1)===p),s=[],u=(r,p)=>{let o=p===0?v:r[0].width;return o<4||o>v||(o&o-1)!==0||r.some(g=>g.width!==o||g.height!==o)?i():o};try{if(c(_+8)!==0){let r=e.transcode;if(!r)throw new Error("render-terrain: KTX2 layers need the unit asset-ktx2");let p=await Promise.all(f.map(o=>r(async()=>o.slice(),n)));for(let o of[0,1]){let g=m(p,o),T=g[0].format,U=g[0].levels.length,P=u(g,o);g.some(y=>y.format!==T||y.levels.length!==U)&&i(),h.push(A(a,P,g.map(y=>y.levels),{format:T,srgb:o===0,array:!0,repeat:!0}))}}else{let r=e.decode??(g=>createImageBitmap(g,{premultiplyAlpha:"none",colorSpaceConversion:"none"})),p=await Promise.allSettled(f.map(g=>r(new Blob([g]))));for(let g of p)g.status==="fulfilled"&&s.push(g.value);let o=s.length===f.length?s:i();if(n.aborted)throw n.reason;for(let g of[0,1])h.push(fe(a,e,u(m(o,g),g),m(o,g),g===0))}if(n.aborted)throw n.reason}catch(r){for(let p of h)p.destroy();throw r}finally{for(let r of s)r.close()}return{colour:h[0],surface:h[1],destroy(){for(;h.length>0;)h.pop().destroy()}}}function ve(a,e,t,n,d,_,i){let c=e+t*t,l=0;for(let v=_,b=_*t;v<i;v++)for(let f=0;f<t;f++,b++){let h=a[e+b]|a[c+b]<<8,m=f>0?d[b-1]:0,s=v>0?d[b-t]:0,u=m+s-(f>0&&v>0?d[b-t-1]:0)+(h>>>1^-(h&1))&65535;l|=u>>16-n,d[b]=u}return l===0}function be(a,e,t,n,d,_){for(let i=d,c=2*d*(e-1);i<_;i++)for(let l=0,v=i*e;l<e-1;l++,v++){let b=a[v],f=a[v+1],h=a[v+e],m=a[v+e+1],s=(f+m-b-h)*t,u=(h+m-b-f)*t,r=127/Math.sqrt(1+s*s+u*u);n[c++]=128.5-s*r,n[c++]=128.5-u*r}}function pe(a,e,t,n,d,_){let i=t*e,c=e>>1;for(let l=d,v=d*c*t;l<_;l++)for(let b=0,f=2*l*i;b<c;b++,f+=t)for(let h=0;h<t;h++,f++)n[v++]=a[f]+a[f+t]+a[f+i]+a[f+i+t]+2>>2}async function he(a,e,t,n,d,_,i,c){let l=performance.now(),v=async(u,r,p)=>{for(let o=0;o<u;o+=r){if(p(o,Math.min(o+r,u))===!1||c.aborted)return!1;performance.now()-l>2&&(await new Promise(g=>setTimeout(g)),l=performance.now())}return!0},b=async(u,r,p)=>{let o=[u];for(;r>1;r>>=1){let g=o[o.length-1],T=r>>1,U=new Uint8Array(p*T*T),P=r;await v(T,32,(y,S)=>pe(g,P,p,U,y,S)),o.push(U)}return o},f=new Uint16Array(t*t),h=new Uint8Array(2*(t-1)**2);if(!await v(t,32,(u,r)=>ve(a,e,t,n,f,u,r)))return null;await v(t,256,(u,r)=>{for(let p=u*t;p<r*t;p++){let o=f[p];f[p]=o<<n|o>>16-2*n}}),await v(t-1,32,(u,r)=>be(f,t,d,h,u,r));let m=await b(h,t-1,2),s=i?await b(a.subarray(_),i,4):null;return c.aborted?null:{heights:new Uint8Array(f.buffer),normals:m,weights:s}}var J=`struct TerrainDraw { instance_base: u32, flags: u32, user0: u32, user1: u32, ta: vec4<f32>, tb: vec4<f32>, eye: vec4<f32>, }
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
`,_e=`${te}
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
`,xe=`${ae}out vec3 v_world;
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
}`,ye=`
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
`,we=`${ae}uniform uint u_first;
${re}
void main() {
  vec2 at;
  gl_Position = frame.view_proj * vec4(terrain_vertex(int(u_first) + gl_InstanceID, at), 1.0);
  gl_Position.z = WEFT_CLIP_Z(max(gl_Position.z, -1e6 * abs(gl_Position.w - 1.0)), gl_Position.w);
}`,Te=`#version 300 es
precision highp float;
void main() {}`;function w(a,e,t,n){let d=a.indexOf(e),_=a.indexOf(t,d);if(d<0||_<0||a.indexOf(e,d+1)>=0)throw new Error(`render-terrain: anchor ${e.trim()} is not once in render-pbr's shader`);return a.slice(0,d)+n+a.slice(_+t.length)}var Ee=[0,1,2,3],L="(255.0 / 127.0) - 128.0 / 127.0",ie=a=>Ee.map(e=>`${a(e)} * w.${"xyzw"[e]}`).join(" + ");function Ue(a){let e=w(a,"@group(2) @binding(0) var<uniform> dh: DrawHeader;",";",J);e=w(e,"var t_occlusion: texture_2d<f32>;",";","var t_occlusion: texture_2d_array<f32>;"),e=w(e,"var t_emissive: texture_2d<f32>;",";",`var t_emissive: texture_2d_array<f32>;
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
`,"")}var Re=56,j=19,H=12,Be=19799,ze=1;function Z(a,e,t){let n=[];for(let d=e,_=0;d>=1;d>>=1)n.push(a.subarray(_,_+t*d*d)),_+=t*d*d;return n}function Ae(a){let e=a.render.seam,t=a.render.ext;if(e&&t&&!t.terrain){let c=null,l,v={cap:16384,unit:16,dstUnit:16,block:1};if(e.kind==="webgpu"){let m=GPUShaderStage.VERTEX,s=GPUShaderStage.FRAGMENT,u=(p,o,g)=>({binding:p,visibility:o,texture:{sampleType:"float",viewDimension:g}});l=e.device.createBindGroupLayout({label:"material-terrain",entries:[{binding:0,visibility:s,sampler:{type:"filtering"}},u(1,m,"2d"),u(2,s,"2d"),u(3,s,"2d"),u(4,s,"2d-array"),u(5,s,"2d-array"),{binding:6,visibility:s,sampler:{type:"filtering"}}]});let r=c=e.device.createBuffer({label:"terrain",size:16384,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});(t.targets??=[])[j]={...v,upload:(p,o,g,T,U)=>e.device.queue.writeBuffer(r,o,U.u8,g,T)}}else{let m=e.gl,s=m.createBuffer();m.bindBuffer(m.UNIFORM_BUFFER,s),m.bufferData(m.UNIFORM_BUFFER,16384,m.DYNAMIC_DRAW),m.bindBufferBase(m.UNIFORM_BUFFER,H,s),(t.targets??=[])[j]={...v,upload(u,r,p,o,g){m.bindBuffer(m.UNIFORM_BUFFER,s),m.bufferSubData(m.UNIFORM_BUFFER,r,g.u8,p,o)}}}let b=()=>[{binding:26,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}}],f=()=>[{binding:26,resource:{buffer:c}}],h=m=>{let s=e.gl;s.uniformBlockBinding(m,s.getUniformBlockIndex(m,"Terrain"),H)};t.terrain={material:l,stages:_e,variant:(m,s)=>({wgsl:Ue(m),glsl:{vs:xe,fs:Pe(s)},indexed:!1,cull:"back",blend:!1,depthWrite:!0,terrain:!0}),bglEntries:b,bindEntries:f,glProgram:h,caster(m){let s={p:Re,cls:934187,material:!0};if(e.kind==="webgl2")return m.addCaster({...s,vs:we,fs:Te,setup:h});let u=e.device,r=u.createBindGroupLayout({label:"frame-terrain-caster",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform",hasDynamicOffset:!0,minBindingSize:256}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},...b()]});m.addCaster({...s,vb:[0],bind:u.createBindGroup({layout:r,entries:[{binding:0,resource:{buffer:e.ring,offset:0,size:256}},{binding:4,resource:{buffer:e.meshTable()}},...f()]}),desc:{label:"terrain-caster",layout:u.createPipelineLayout({bindGroupLayouts:[r,l,e.drawBgl]}),vertex:{module:u.createShaderModule({code:e.structs+ce+ye,label:"terrain-caster"}),entryPoint:"vs_terrain_caster",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,format:"unorm16x4",offset:0}]}]}}})}}}let n=(c,l)=>A(e,1,[[Uint8Array.of(...c,255)]],{format:"rgba8",srgb:l,array:!0,repeat:!0}),d=null,_=()=>d??={colour:n([255,255,255],!0),surface:n([128,128,255],!1),destroy(){}},i=null;a.addLoader({kind:28,async load(c,l){if(!e)throw{assetError:4};return{resource:await me(e,a,new Uint8Array(await(await a.fetchBytes(c,l)).arrayBuffer()),l),residentKib:c.residentKib??0}}}),a.addLoader({kind:27,gpuKind:"material",async load(c,l,v){let b=new Uint8Array(await(await a.fetchBytes(c,l)).arrayBuffer()),f=new DataView(b.buffer),h=8,m=()=>{throw{assetError:4}};(b.byteLength<h+96||f.getUint16(0,!0)!==Be||f.getUint16(2,!0)!==ze)&&m();let s=x=>f.getUint32(h+x,!0),u=x=>f.getFloat32(h+x,!0),r=s(16),p=s(20),o=s(28),g=s(32),T=f.getUint32(4,!0),U=x=>{let E=0;for(;x>=1;x>>=1)E+=x*x;return E},P=U(r-1),y=s(76),S=f.getBigUint64(h+8,!0),N=T===o,k=N?g:g+2*P;(p<1||p>8||r!==(16<<p-1)+1||o<h+96||g!==o+(2*r*r+3&-4)||T!==g&&!N||(y&y-1)!==0||y>2048||y===0!=(S===0n)||b.byteLength!==(y===0?k:s(72)+4*(N?y*y:U(y)))||y!==0&&s(72)!==(k+3&-4))&&m();let I=u(52),ne=I<=819?3:I<=1638?2:I<=3276?1:0,C,oe=N?he(b,o,r,ne,I/65535/(2*u(48)),s(72),y,l).catch(x=>(C=x,null)):void 0,V=y===0?[f.getBigUint64(h+0,!0)]:[f.getBigUint64(h+0,!0),S],M=await Promise.allSettled(V.map(x=>a.loadDep(x,l))),B=[],F=()=>{for(;B.length>0;)B.pop().destroy()};for(let x of M)x.status==="fulfilled"&&x.value&&B.push(x.value.resource);let D=await oe,Y=M.find(x=>x.status==="rejected");if(Y||B.length!==V.length||l.aborted||D===null)throw F(),l.aborted?l.reason:Y?.reason??C??{assetError:4};let[K,$]=M.map(x=>x.value);if(f.setBigUint64(h+0,BigInt(K.gpuId),!0),e&&t?.pbr){let x=new Float32Array(24);x.set([u(56),u(60),u(64),1],0),x.set([0,u(68),1,0],8),x.set([0,0,1,1],16),x.set([u(80),u(84),u(88),u(92)],4);try{let E=R=>(B.push(R),R),q=E(A(e,r,[[D?.heights??b.subarray(o,o+2*r*r)]],{format:"rg8"})),O=E(A(e,r-1,[D?.normals??Z(b.subarray(g),r-1,2)],{format:"rg8"})),X=E(A(e,y||1,[y===0?[Uint8Array.of(255,0,0,0)]:D?.weights??Z(b.subarray(s(72)),y,4)],{format:"rgba8"})),G=$?$.inner:_();if(e.kind==="webgl2")E(a.render.createMaterial(x,[q,X,O,G.colour,G.surface],v)),e.matTex[v].arrays=!0;else{E(a.render.createMaterial(x,[q,X,O,null,null],v));let R=e.device,W={minFilter:"linear",magFilter:"linear",mipmapFilter:"linear"},le=e.matBinds[v];i??=[R.createSampler(W),R.createSampler({...W,addressModeU:"repeat",addressModeV:"repeat",maxAnisotropy:4})];let z=(se,ue)=>se.raw.createView({dimension:ue});e.matBinds[v]=R.createBindGroup({label:"material-terrain",layout:t.terrain.material,entries:[{binding:0,resource:i[0]},{binding:1,resource:z(q,"2d")},{binding:2,resource:z(X,"2d")},{binding:3,resource:z(O,"2d")},{binding:4,resource:z(G.colour,"2d-array")},{binding:5,resource:z(G.surface,"2d-array")},{binding:6,resource:i[1]}]}),E({destroy:()=>{e.matBinds[v]=le}})}}catch(E){throw F(),E}}return{resource:{destroy:F},residentKib:Math.ceil((2*r*r+2*P+(y===0?0:4*U(y)))/1024)+K.residentKib+($?.residentKib??0),meta:b.subarray(0,T)}}})}export{Ae as installWorker};
