var p=256,u=1024;var z=9,x=16,E=48,B=256,V=1<<20,M=u*32,R=u*4,S=B*E;function F(l,e){let[a,t]=(e??"4,2048").split(",").map(Number),n=l?a:1;return{cascades:n,tile:t,across:n>1?2*t:t,down:n>2?2*t:t}}var b="brdf(N, V, L, diffuse, f0, a) * (cl_c.rgb * att);",f=20,U=`${b.slice(0,-1)} * light_shadow(j / 3, world, Ng, cl_q.xyz);`;function g(l,e,a){if(l.split(e).length!==2)throw new Error(`render-light-shadows: ${e.trim()} is not once in the lights' shader`);return l.replace(e,()=>a)}function y(l,e,a,t,n,r){let s="  for (",o="    while (bits != 0u) {",i=`
    }
`,c=l.indexOf(o),v=l.indexOf(i,c)+i.length,d=l.lastIndexOf(s,c);if(c<0||v<i.length)throw new Error("render-light-shadows: the light loop is not in the shader");let _=g(l.slice(c,v),b,U),$=`  ${r} cl_s = ${t}(cl.params.y);
  {
    ${n} w = 0;
    ${r==="let"?"var":r} bits = cl.masks[cl_x][0] & cl.masks[cl_y][0] & cl.masks[cl_z][0] & cl_s;
${_}  }
`,k=g(l.slice(d),"cl.masks[cl_z + v][b];",`cl.masks[cl_z + v][b] & ~(cl_s * ${t}(w == 0));`);return g(l.slice(0,d)+$+k,e,a+e)}var L=(l,e,a,t=.25)=>y(l,`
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
  let uv = (vec2(f32(k % ${e}), f32(k / ${e} + ${a})) + at) * ${t} * shadow.params.yz;
  return textureSampleCompareLevel(t_shadow, shadow_samp, uv, min(c.z / w, 1.0)); // past the range: open (a float depth reference is not clamped)
}
`,"u32","let","let"),N=(l,e,a,t=.25)=>y(l,`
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
  vec2 uv = (vec2(float(k % ${e}), float(k / ${e} + ${a})) + at) * ${t} * shadow.params.yz;
  return texture(t_shadow, vec3(uv, min(c.z / w, 1.0)));
}
`,"uint","int","uint"),h=8,w=z*p,m=x*p;function j(l){let e=l.render.seam,a=l.render.ext;if(!e||!a||a.lightShadows)return;let t=F(e.kind==="webgpu",l.options?.shadow),n=t.across/512,r=t.down/512,s=x/n*512,o=512/t.tile;a.lightShadows=e.kind==="webgpu"?{rows:s,wgsl:i=>L(i,n,r,o),glsl:i=>i,glProgram(){},glBind(){},bglEntries:()=>[{binding:f,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}],bindEntries:()=>[{binding:f,resource:{buffer:e.ring,offset:w,size:m}}]}:{rows:s,wgsl:i=>i,glsl:i=>N(i,n,r,o),bglEntries:()=>[],bindEntries:()=>[],glProgram:i=>e.gl.uniformBlockBinding(i,e.gl.getUniformBlockIndex(i,"LightViews"),h),glBind:i=>e.gl.bindBufferRange(e.gl.UNIFORM_BUFFER,h,i,w,m)}}export{j as installWorker};
