var B=`
struct LightsBlock {
  @align(16) params: vec4<f32>,
  @align(16) masks: array<vec4<u32>, 160>,
  @align(16) lights: array<vec4<f32>, 768>,
}

`,x=`
struct LightsBlock {
  vec4 params; // offset 0
  uvec4 masks[160]; // offset 16
  vec4 lights[768]; // offset 2576
}; // size 14864

`,u=19,p="brdf(N, V, L, diffuse, f0, a) * (cl_c.rgb * att);";function a(e,c,r){if(e.split(c).length!==2)throw new Error(`render-lights: anchor ${c.trim()} is not once in render-pbr's shader`);return e.replace(c,()=>r+c)}var h=`  color += ambient;
`,U=e=>a(a(e,`
// M4-C7b: the lighting of fs_pbr`,`
${B}
@group(0) @binding(${u}) var<uniform> cl: LightsBlock;
`),h,`  let cl_p = frame.view_proj * vec4(world, 1.0);
  let cl_t = clamp(vec2<i32>((cl_p.xy / cl_p.w * 0.5 + 0.5) * vec2(32.0, 16.0)), vec2(0), vec2(31, 15));
  let cl_x = cl_t.x * 2;
  let cl_y = cl_t.y * 2 + 64;
  let cl_z = clamp(i32(floor(log2(cl_p.w) * 3.0)) + 6, 0, 31) * 2 + 96;
  let cl_n = i32(cl.params.x);
  for (var w = 0; w < cl_n; w++) {
    let v = w >> 2u;
    let b = w & 3;
    var bits = cl.masks[cl_x + v][b] & cl.masks[cl_y + v][b] & cl.masks[cl_z + v][b];
    while (bits != 0u) {
      let j = (w * 32 + i32(countTrailingZeros(bits))) * 3;
      bits &= bits - 1u;
      let cl_q = cl.lights[j];
      let cl_c = cl.lights[j + 1];
      let cl_d = cl.lights[j + 2];
      let lv = cl_q.xyz - world;
      let d2 = max(dot(lv, lv), 1e-8);
      let L = lv * inverseSqrt(d2);
      let r = d2 * cl_q.w;
      let s = clamp(cl_d.w - dot(L, cl_d.xyz) * cl_c.w, 0.0, 1.0);
      let att = clamp(1.0 - r * r, 0.0, 1.0) / d2 * s * s;
      color += ${p}
    }
  }
`),k=e=>a(a(e,`
// M4-C7b: the lighting of main`,`
${x}
layout(std140) uniform Lights { LightsBlock cl; };
`),h,`  vec4 cl_p = frame.view_proj * vec4(world, 1.0);
  ivec2 cl_t = clamp(ivec2((cl_p.xy / cl_p.w * 0.5 + 0.5) * vec2(32.0, 16.0)), ivec2(0), ivec2(31, 15));
  int cl_x = cl_t.x * 2, cl_y = cl_t.y * 2 + 64, cl_z = clamp(int(floor(log2(cl_p.w) * 3.0)) + 6, 0, 31) * 2 + 96;
  int cl_n = int(cl.params.x);
  for (int w = 0; w < cl_n; w++) {
    int v = w >> 2, b = w & 3;
    uint bits = cl.masks[cl_x + v][b] & cl.masks[cl_y + v][b] & cl.masks[cl_z + v][b];
    while (bits != 0u) {
      int j = (w * 32 + int(floatBitsToUint(float(bits & (~bits + 1u))) >> 23) - 127) * 3;
      bits &= bits - 1u;
      vec4 cl_q = cl.lights[j], cl_c = cl.lights[j + 1], cl_d = cl.lights[j + 2];
      vec3 lv = cl_q.xyz - world;
      float d2 = max(dot(lv, lv), 1e-8);
      vec3 L = lv * inversesqrt(d2);
      float r = d2 * cl_q.w;
      float s = clamp(cl_d.w - dot(L, cl_d.xyz) * cl_c.w, 0.0, 1.0);
      float att = clamp(1.0 - r * r, 0.0, 1.0) / d2 * s * s;
      color += ${p}
    }
  }
`),w=14,m=7;function y(e){let c=e.render.seam,r=e.render.ext;if(!c||!r||r.lights)return;let n=14864,v={cap:n,unit:16,dstUnit:16,block:1},i=r.lightShadows,d={wgsl:l=>{let t=U(l);return i?i.wgsl(t):t},glsl:l=>{let t=k(l);return i?i.glsl(t):t}},o;if(c.kind==="webgpu"){let l=c.device,t=l.createBuffer({label:"lights",size:n,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});o={...d,glProgram(){},bglEntries:()=>[{binding:u,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},...i?.bglEntries()??[]],bindEntries:()=>[{binding:u,resource:{buffer:t}},...i?.bindEntries()??[]]},(r.targets??=[])[w]={...v,upload:(s,f,g,_,b)=>l.queue.writeBuffer(t,f,b.u8,g,_)}}else{let l=c.gl,t=l.createBuffer();l.bindBuffer(l.UNIFORM_BUFFER,t),l.bufferData(l.UNIFORM_BUFFER,n,l.DYNAMIC_DRAW),l.bindBufferBase(l.UNIFORM_BUFFER,m,t),o={...d,glProgram(s){l.uniformBlockBinding(s,l.getUniformBlockIndex(s,"Lights"),m),i?.glProgram(s)},bglEntries:()=>[],bindEntries:()=>[]},(r.targets??=[])[w]={...v,upload(s,f,g,_,b){l.bindBuffer(l.UNIFORM_BUFFER,t),l.bufferSubData(l.UNIFORM_BUFFER,f,b.u8,g,_)}}}r.lights=o}var F=524961716;export{F as abi,y as installWorker};
