var M={addr:720896,magic:1413891415,bytes:64,rowBytes:16,allowedPages:[256,512,1024]},D={size:96,align:16,viewProj:0,cameraPos:64,time:76,viewport:80,frameIndex:88,flags:92},Q={size:32,align:16,pos:0,scale:12,rot:16},v={size:32,align:4,pipeline:0,material:4,mesh:8,uniformSlot:12,firstInstance:16,instanceCount:20,indirectSlot:24,flags:28},$={size:64,align:4,magic:0,layoutAbi:4,drawAbi:6,pages:8,schemaHash:12,regionCount:16,msgAbi:20,assetAbi:22,worldAbi:24,fieldAbi:26,engineVersion:28,maxEntities:32,maxRenderSlots:36,streamRows:40,l1UpdatesCap:44,ringSlotsCap:48,maxAssets:52,flags:56,reserved:60},P={size:16,align:4,id:0,offset:4,bytes:8,flags:12},x={size:128,align:4,drawAbi:0,flags:2,frameIndex:4,simTick:8,alpha:12,arenaBase:16,arenaUsed:20,clearRgba:24,resourceEpoch:28,uploadsOff:32,uploadCount:36,passesOff:40,passCount:44,segmentsOff:48,segmentCount:52,drawsOff:56,drawCount:60,updatesOff:64,updateCount:68,auxUpdatesOff:72,auxUpdateCount:76,ringOff:80,ringSlots:84,dynRangesOff:88,dynRangeCount:92,indirectOff:96,indirectCount:100,lightingSlot:104,shadowSlot:108,reserved:112},K={size:16,align:4,passId:0,firstSegment:4,segmentCount:8,flags:12},X={size:48,align:4,firstDraw:0,drawCount:4,hashLo:8,hashHi:12,flags:16,stencilRef:20,view:21,reserved16:22,scissor:24,blendConstant:32,reserved:36},N={Main:1,Shadow:2,Text:3},ee={Mesh:1,Texture:2,Material:3,Atlas:4,AnimClip:5,Skeleton:6,Audio:7,Zone:8,Prefab:9,TileLayer:10,Font:11,Blob:12,Environment:13,Collision:14,Lightmap:15,Navmesh:16},H={NotInManifest:1,NoLoader:2,Fetch:3,Decode:4,TooLarge:5},j=1024,ve=N.Main,xe=N.Shadow,q=N.Text,te=48,re=256,Z=24,R=32,b=(t,i)=>t+i>>>2,be=j*Q.size,ye=j*4,he=re*te,ae=`
@group(0) @binding(0) var<uniform> frame: FrameUniforms;
@group(1) @binding(0) var atlas: texture_2d<f32>;
@group(1) @binding(1) var samp: sampler;

struct GlyphIn {
  @location(0) rect: vec4<f32>,
  @location(1) uv: vec4<f32>,
  @location(2) color: vec4<f32>,
  @location(3) px: f32,
}
struct TextOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color: vec4<f32>,
  @location(2) @interpolate(flat) px: f32,
}

@vertex fn vs_text(@builtin(vertex_index) v: u32, g: GlyphIn) -> TextOut {
  let c = vec2<f32>(f32(v & 1u), f32(v >> 1u));
  let p = mix(g.rect.xy, g.rect.zw, c);
  var o: TextOut;
  o.pos = vec4<f32>(p.x / frame.viewport.x * 2.0 - 1.0, 1.0 - p.y / frame.viewport.y * 2.0, 0.0, 1.0);
  o.uv = mix(g.uv.xy, g.uv.zw, c);
  o.color = g.color;
  o.px = g.px;
  return o;
}

@fragment fn fs_text(i: TextOut) -> @location(0) vec4<f32> {
  let m = textureSample(atlas, samp, i.uv).rgb;
  let sd = max(min(m.r, m.g), min(max(m.r, m.g), m.b));
  let a = clamp(i.px * (sd - 0.5) + 0.5, 0.0, 1.0) * i.color.a;
  return vec4<f32>(i.color.rgb, a);
}
`,ie=`#version 300 es
precision highp float;
GLSL_STRUCTS
layout(std140) uniform Frame { FrameUniforms frame; };
layout(location = 0) in vec4 a_rect;
layout(location = 1) in vec4 a_uv;
layout(location = 2) in vec4 a_color;
layout(location = 3) in float a_px;
out vec2 v_uv;
out vec4 v_color;
flat out float v_px;
void main() {
  vec2 c = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  vec2 p = mix(a_rect.xy, a_rect.zw, c);
  gl_Position = vec4(p.x / frame.viewport.x * 2.0 - 1.0, 1.0 - p.y / frame.viewport.y * 2.0, 0.0, 1.0);
  v_uv = mix(a_uv.xy, a_uv.zw, c);
  v_color = a_color;
  v_px = a_px;
}
`,oe=`#version 300 es
precision highp float;
uniform sampler2D t_atlas;
in vec2 v_uv;
in vec4 v_color;
flat in float v_px;
out vec4 o_color;
void main() {
  vec3 m = texture(t_atlas, v_uv).rgb;
  float sd = max(min(m.r, m.g), min(max(m.r, m.g), m.b));
  float a = clamp(v_px * (sd - 0.5) + 0.5, 0.0, 1.0) * v_color.a;
  o_color = vec4(v_color.rgb, a);
}
`,ne=40,W=15;function se(t){if(!t)return[0,0];let i=new DataView(t.buffer),e=i.getUint32(M.addr+$.regionCount,!0);for(let r=0;r<e;r++){let o=M.addr+M.bytes+r*P.size;if(i.getUint32(o+P.id,!0)===ne)return[i.getUint32(o+P.offset,!0),i.getUint32(o+P.bytes,!0)]}return[0,0]}function le(t,i,e){let r=!1;return{glyphBytes:t.glyphBytes,fontLive:t.fontLive,upload:t.upload,setFont:t.setFont,glFrame:t.glFrame,lost(){r=!0},resync(o){r&&(r=!1,t.upload(0,i,e,o))}}}var fe=[{shaderLocation:0,format:"float32x4",offset:0},{shaderLocation:1,format:"unorm16x4",offset:16},{shaderLocation:2,format:"unorm8x4",offset:24},{shaderLocation:3,format:"float32",offset:28}];function de(t,i){let e=t.device,r=GPUShaderStage.VERTEX,o=GPUShaderStage.FRAGMENT,n=e.createBuffer({size:i,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,label:"text-glyphs"}),g=e.createBindGroupLayout({label:"text-frame",entries:[{binding:0,visibility:r,buffer:{type:"uniform",minBindingSize:D.size}}]}),d=e.createBindGroupLayout({label:"text-font",entries:[{binding:0,visibility:o,texture:{sampleType:"float"}},{binding:1,visibility:o,sampler:{type:"filtering"}}]}),c=e.createBindGroup({layout:g,entries:[{binding:0,resource:{buffer:t.ring,offset:0,size:D.size}}]}),a=e.createSampler({magFilter:"linear",minFilter:"linear",addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge"}),l=e.createShaderModule({code:t.structs+ae,label:"text"}),u={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}},w=e.createRenderPipeline({label:"text",layout:e.createPipelineLayout({bindGroupLayouts:[g,d]}),vertex:{module:l,entryPoint:"vs_text",buffers:[{arrayStride:R,stepMode:"instance",attributes:fe}]},fragment:{module:l,entryPoint:"fs_text",targets:[{format:t.format,blend:u}]},primitive:{topology:"triangle-strip"}});t.setPipeline(Z,w,c,0,!1);let _=new Map,L={view:void 0,loadOp:"load",storeOp:"store"},z={label:"text",colorAttachments:[L]};return t.graph.addPass({name:"text",reads:[],writes:["swapchain"],last:!0,encode(m,y){let f=t.frame,s=f.u32,h=f.base,U=s[b(f.desc,x.passCount)],E=h+s[b(f.desc,x.passesOff)],S=h+s[b(f.desc,x.segmentsOff)],C=h+s[b(f.desc,x.drawsOff)];for(let A=0;A<U;A++){let B=E+A*K.size>>>2;if(s[B]!==q)continue;L.view=y.view("swapchain");let p=m.beginRenderPass(z);p.setPipeline(w),p.setBindGroup(0,c),p.setVertexBuffer(0,n);let F=s[B+1],O=F+s[B+2];for(let T=F;T<O;T++){let V=S+T*X.size>>>2,k=s[V],J=k+s[V+1];for(let I=k;I<J;I++){let G=C+I*v.size>>>2,Y=_.get(s[G+(v.material>>>2)]);Y!==void 0&&(p.setBindGroup(1,Y),p.draw(4,s[G+(v.instanceCount>>>2)],0,s[G+(v.firstInstance>>>2)]))}}p.end()}}}),{glyphBytes:i,fontLive:_,upload(m,y,f,s){e.queue.writeBuffer(n,m,s,y,f)},setFont(m,y){let f=t.texture(y);if(!f)throw new Error("[weft/text] the font atlas is not a texture of this backend");return _.set(m,e.createBindGroup({layout:d,entries:[{binding:0,resource:f.createView()},{binding:1,resource:a}]})),()=>{_.delete(m)}},glFrame(){}}}function ce(t,i){let e=t.gl,r=t.st,o=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferData(e.ARRAY_BUFFER,i,e.DYNAMIC_DRAW);let n=t.compile(ie.replace("GLSL_STRUCTS",t.structs),oe);e.uniformBlockBinding(n,e.getUniformBlockIndex(n,"Frame"),0),e.useProgram(n),e.uniform1i(e.getUniformLocation(n,"t_atlas"),W),t.setPipeline(Z,n,{cull:!1,blend:!0,depthWrite:!1}),e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);let g=e.createVertexArray();r.bindVertexArray(g),e.bindBuffer(e.ARRAY_BUFFER,o);for(let a=0;a<4;a++)e.enableVertexAttribArray(a),e.vertexAttribDivisor(a,1);let d=a=>{let l=a*R;e.vertexAttribPointer(0,4,e.FLOAT,!1,R,l),e.vertexAttribPointer(1,4,e.UNSIGNED_SHORT,!0,R,l+16),e.vertexAttribPointer(2,4,e.UNSIGNED_BYTE,!0,R,l+24),e.vertexAttribPointer(3,1,e.FLOAT,!1,R,l+28)};d(0),r.bindVertexArray(t.emptyVao),r.invalidate();let c=new Map;return{glyphBytes:i,fontLive:c,upload(a,l,u,w){e.bindBuffer(e.ARRAY_BUFFER,o),e.bufferSubData(e.ARRAY_BUFFER,a,w,l,u)},setFont(a,l){let u=t.texture(l);if(!u)throw new Error("[weft/text] the font atlas is not a texture of this backend");return c.set(a,u),()=>{c.delete(a)}},glFrame(a,l,u,w,_,L){let z=a[b(l,x.passCount)],m=u+a[b(l,x.passesOff)],y=u+a[b(l,x.segmentsOff)],f=u+a[b(l,x.drawsOff)];for(let s=0;s<z;s++){let h=m+s*K.size>>>2;if(a[h]!==q)continue;r.bindFramebuffer(null),r.viewport(0,0,_,L),r.depth(!1),r.depthMask(!1),r.cull(!1),r.blend(!0),r.useProgram(n),r.bindRange(0,w,0,D.size),r.bindVertexArray(g),e.bindBuffer(e.ARRAY_BUFFER,o);let U=a[h+1],E=U+a[h+2];for(let S=U;S<E;S++){let C=y+S*X.size>>>2,A=a[C],B=A+a[C+1];for(let p=A;p<B;p++){let F=f+p*v.size>>>2,O=c.get(a[F+(v.material>>>2)]);O!==void 0&&(r.bindTextureUnit(W,O),d(a[F+(v.firstInstance>>>2)]),e.drawArraysInstanced(e.TRIANGLE_STRIP,0,4,a[F+(v.instanceCount>>>2)]))}}r.depth(!0)}}}}function ue(t,i){let e=t.seam,[r,o]=se(i);!e||!t.ext||t.ext.text||o===0||(t.ext.text=le(e.kind==="webgpu"?de(e,o):ce(e,o),r,o))}var pe=19799,ge=56,me=64*1024;function we(t){ue(t.render,t.core);let i=t.render.ext?.text;i&&t.report?.("render-text.glyphs",{bytes:i.glyphBytes}),t.addLoader({kind:ee.Font,async load(e,r,o){let n=new Uint8Array(await(await t.fetchBytes(e,r)).arrayBuffer()),g=new DataView(n.buffer,n.byteOffset,n.byteLength);if(n.byteLength<ge||n.byteLength>me||g.getUint16(0,!0)!==pe||g.getUint32(4,!0)!==n.byteLength)throw{assetError:H.Decode};let d=await t.loadDep(g.getBigUint64(8,!0),r);if(!d)throw{assetError:H.NoLoader};let c=()=>{};try{if(r.aborted)throw r.reason??new Error("aborted");i&&(c=i.setFont(o,d.inner??d.resource))}catch(a){throw d.resource.destroy(),a}return{resource:{destroy:()=>{c(),d.resource.destroy()}},residentKib:d.residentKib+Math.ceil(n.byteLength/1024),meta:n}}})}export{we as installWorker};
