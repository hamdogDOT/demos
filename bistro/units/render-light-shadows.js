function _(t,e){let[a,l]=(e??"4,2048").split(",").map(Number),n=t?a:1;return{cascades:n,tile:l,across:n>1?2*l:l,down:n>2?2*l:l}}var p="brdf(N, V, L, diffuse, f0, a) * (cl_c.rgb * att);",f=20,k=`${p.slice(0,-1)} * light_shadow(j / 3, world, Ng, cl_q.xyz);`;function g(t,e,a){if(t.split(e).length!==2)throw new Error(`render-light-shadows: ${e.trim()} is not once in the lights' shader`);return t.replace(e,()=>a)}function u(t,e,a,l,n,r){let s="  for (",o="    while (bits != 0u) {",i=`
    }
`,c=t.indexOf(o),v=t.indexOf(i,c)+i.length,d=t.lastIndexOf(s,c);if(c<0||v<i.length)throw new Error("render-light-shadows: the light loop is not in the shader");let b=g(t.slice(c,v),p,k),y=`  ${r} cl_s = ${l}(cl.params.y);
  {
    ${n} w = 0;
    ${r==="let"?"var":r} bits = cl.masks[cl_x][0] & cl.masks[cl_y][0] & cl.masks[cl_z][0] & cl_s;
${b}  }
`,$=g(t.slice(d),"cl.masks[cl_z + v][b];",`cl.masks[cl_z + v][b] & ~(cl_s * ${l}(w == 0));`);return g(t.slice(0,d)+y+$,e,a+e)}var z=(t,e,a,l=.25)=>u(t,`
// M4-C7b: the lighting of fs_pbr`,`
struct LightViews { v: array<FrameUniforms, 16> }
@group(0) @binding(${f}) var<uniform> lsv: LightViews;
fn light_shadow(n: i32, world: vec3<f32>, normal: vec3<f32>, light: vec3<f32>) -> f32 {
  let i = lsv.v[n].prev_w;
  let to = light - world;
  let len = max(length(to), 1e-4);
  let p = world + normal * (i.z * len) + to * (i.w / len);
  let d = p - light;
  let a = abs(d);
  let fx = step(max(a.y, a.z), a.x);
  let fy = (1.0 - fx) * step(a.z, a.y);
  let neg = vec3<f32>(d < vec3<f32>(0.0));
  let face = fx * neg.x + fy * (2.0 + neg.y) + (1.0 - fx - fy) * (4.0 + neg.z);
  let k = i32(i.x + i.y * face + 0.5);
  let c = lsv.v[k].view_proj * vec4(p, 1.0);
  let w = max(c.w, 1e-4);
  let at = clamp(c.xy / w * vec2(0.5, -0.5) + 0.5, vec2(${1/512}), vec2(${511/512}));
  let uv = (vec2(f32(k % ${e}), f32(k / ${e} + ${a})) + at) * ${l} * shadow.params.yz;
  return textureSampleCompareLevel(t_shadow, shadow_samp, uv, min(c.z / w, 1.0)); // past the range: open (a float depth reference is not clamped)
}
`,"u32","let","let"),B=(t,e,a,l=.25)=>u(t,`
// M4-C7b: the lighting of main`,`
layout(std140) uniform LightViews { FrameUniforms v[16]; } lsv;
float light_shadow(int n, vec3 world, vec3 normal, vec3 light) {
  vec4 i = lsv.v[n].prev_w;
  vec3 to = light - world;
  float len = max(length(to), 1e-4);
  vec3 p = world + normal * (i.z * len) + to * (i.w / len);
  vec3 d = p - light, a = abs(d);
  float fx = step(max(a.y, a.z), a.x), fy = (1.0 - fx) * step(a.z, a.y);
  vec3 neg = vec3(lessThan(d, vec3(0.0)));
  float face = fx * neg.x + fy * (2.0 + neg.y) + (1.0 - fx - fy) * (4.0 + neg.z);
  int k = int(i.x + i.y * face + 0.5);
  vec4 c = lsv.v[k].view_proj * vec4(p, 1.0);
  float w = max(c.w, 1e-4);
  vec2 at = clamp(c.xy / w * 0.5 + 0.5, vec2(${1/512}), vec2(${511/512}));
  vec2 uv = (vec2(float(k % ${e}), float(k / ${e} + ${a})) + at) * ${l} * shadow.params.yz;
  return texture(t_shadow, vec3(uv, min(c.z / w, 1.0)));
}
`,"uint","int","uint"),h=8,w=9*256,x=16,m=x*256;function E(t){let e=t.render.seam,a=t.render.ext;if(!e||!a||a.lightShadows)return;let l=_(e.kind==="webgpu",t.options?.shadow),n=l.across/512,r=l.down/512,s=x/n*512,o=512/l.tile;a.lightShadows=e.kind==="webgpu"?{rows:s,wgsl:i=>z(i,n,r,o),glsl:i=>i,glProgram(){},glBind(){},bglEntries:()=>[{binding:f,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:f,resource:{buffer:e.ring,offset:w,size:m}}]}:{rows:s,wgsl:i=>i,glsl:i=>B(i,n,r,o),bglEntries:()=>[],bindEntries:()=>[],glProgram:i=>e.gl.uniformBlockBinding(i,e.gl.getUniformBlockIndex(i,"LightViews"),h),glBind:i=>e.gl.bindBufferRange(e.gl.UNIFORM_BUFFER,h,i,w,m)}}var U=524961716;export{U as abi,E as installWorker};
