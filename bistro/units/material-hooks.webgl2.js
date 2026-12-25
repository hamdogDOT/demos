var g=()=>({data:new Float32Array(12),a:null,b:null,fresh:!1}),_=()=>Float32Array.of(0,0,0,0,1,1,0,0,1,1,0,1),f=5,h=25;function b(s){let e=s.gl,o=g(),i=e.createBuffer(),a=_();e.bindBuffer(e.UNIFORM_BUFFER,i),e.bufferData(e.UNIFORM_BUFFER,a,e.DYNAMIC_DRAW);let t=e.createTexture();return e.activeTexture(e.TEXTURE0+h),e.bindTexture(e.TEXTURE_2D,t),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,1,1,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.activeTexture(e.TEXTURE0),{changed:null,bglEntries:()=>[],bindEntries:()=>[],glProgram(l){let r=e.getUniformBlockIndex(l,"FluidPaint");r!==e.INVALID_INDEX&&(e.uniformBlockBinding(l,r,f),e.uniform1i(e.getUniformLocation(l,"fl_ta"),h),e.uniform1i(e.getUniformLocation(l,"fl_tb"),h+1))},addPass(l){s.graph.addPass({name:"fluid-paint",reads:[],writes:[],run(){let r=l(o);e.bindBuffer(e.UNIFORM_BUFFER,i),e.bufferSubData(e.UNIFORM_BUFFER,0,r?o.data:a),e.bindBufferBase(e.UNIFORM_BUFFER,f,i);for(let c=0;c<2;c++)e.activeTexture(e.TEXTURE0+h+c),e.bindTexture(e.TEXTURE_2D,(r?c===0?o.a:o.b:null)??t),e.bindSampler(h+c,null);e.activeTexture(e.TEXTURE0)}},"main")}}}var d=`struct PbrSurface { base: vec4<f32>, normal: vec3<f32>, metallic: f32, roughness: f32, occlusion: f32, emissive: vec3<f32> }
struct PbrHookIn { world: vec3<f32>, view: vec3<f32>, uv: vec2<f32>, time: f32, params: vec4<f32> }
struct PbrLight { dir: vec3<f32>, radiance: vec3<f32>, shadow: f32 }
struct PbrLit { direct: vec3<f32>, indirect: vec3<f32> }
`,v=`struct PbrSurface { vec4 base; vec3 normal; float metallic; float roughness; float occlusion; vec3 emissive; };
struct PbrHookIn { vec3 world; vec3 view; vec2 uv; float time; vec4 params; };
struct PbrLight { vec3 dir; vec3 radiance; float shadow; };
struct PbrLit { vec3 direct; vec3 indirect; };
`;function n(s,e,o){let i=typeof e=="string"?s.split(e).length-1:(s.match(new RegExp(e.source,"g"))??[]).length;if(i!==1)throw new Error(`material-hooks: anchor ${String(e).slice(0,60)} found ${i} times in render-pbr's shader`);return typeof o=="string"?s.replace(e,()=>o):s.replace(e,o)}var k=/brdf\(N, V, normalize\(lighting\.sun_dir_intensity\.xyz\), diffuse, f0, a\)\n    \* lighting\.sun_color_count\.rgb \* lighting\.sun_dir_intensity\.w( \* cloud_sun\(\))?( \* shadow_factor\(world, Ng\))?;/,p="brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;",w=/brdf\(N, V, L, diffuse, f0, a\) \* \(cl_c\.rgb \* att\)(?: \* (light_shadow\([^)]*\)))?;/g,u=`  color += ambient;
`;function m(s,e){let o=n(s,k,(i,a,t)=>`${e}(PbrLight(normalize(lighting.sun_dir_intensity.xyz), lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${a??""}, ${t?"shadow_factor(world, Ng)":"1.0"}), hook_s, hook_in);`);return n(o,p,`${e}(PbrLight(L, lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att, 1.0), hook_s, hook_in);`).replace(w,(i,a)=>`${e}(PbrLight(L, cl_c.rgb * att, ${a??"1.0"}), hook_s, hook_in);`)}function E(s,e,o){let i=e.fns.includes("surface"),a=e.fns.includes("light"),t=e.fns.includes("finish"),l=`${d}var<private> hook_in: PbrHookIn;
var<private> hook_s: PbrSurface;
${t?`var<private> hook_direct: vec3<f32>;
`:""}fn pbr_standard(l: PbrLight, s: PbrSurface, h: PbrHookIn) -> vec3<f32> {
  return brdf(s.normal, h.view, l.dir, s.base.rgb * (1.0 - s.metallic), mix(vec3(0.04), s.base.rgb, s.metallic), s.roughness * s.roughness) * l.radiance * l.shadow;
}
${e.wgsl}`,r=n(s,`
// M4-C7b: the lighting of fs_pbr`,`
// M4-V1b material hook ${e.name} (unit material-hooks)
${l}
// M4-C7b: the lighting of fs_pbr`);if(a&&(r=m(r,`mh${o}_light`)),t&&(r=n(r,u,`  hook_direct = color;
`+u)),i)for(let c of["base = p.base_color","metallic = clamp(p.mrno.x","rough = clamp(p.mrno.y","occlusion = tex_occ"])r=n(r,`  let ${c}`,`  var ${c}`);return r=n(r,`  let V = normalize(frame.camera_pos - i.world);
`,`  let V = normalize(frame.camera_pos - i.world);
  hook_in = PbrHookIn(i.world, V, uv, frame.time, p.reserved);
  ${i?"var":"let"} emis = p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
${i?`  hook_s = mh${o}_surface(hook_s, hook_in);
  base = hook_s.base; N = normalize(hook_s.normal); metallic = clamp(hook_s.metallic, 0.0, 1.0); rough = clamp(hook_s.roughness, 0.045, 1.0); occlusion = hook_s.occlusion; emis = hook_s.emissive;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
`:""}`),n(r,`  color += p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
`,`${t?`  color = mh${o}_finish(PbrLit(hook_direct, color - hook_direct), hook_s, hook_in);
`:""}  color += emis;
`)}function P(s,e,o){let i=e.fns.includes("surface"),a=e.fns.includes("light"),t=e.fns.includes("finish"),l=`${v}PbrHookIn hook_in;
PbrSurface hook_s;
${t?`vec3 hook_direct;
`:""}vec3 pbr_standard(PbrLight l, PbrSurface s, PbrHookIn h) {
  return brdf(s.normal, h.view, l.dir, s.base.rgb * (1.0 - s.metallic), mix(vec3(0.04), s.base.rgb, s.metallic), s.roughness * s.roughness) * l.radiance * l.shadow;
}
${e.glsl}`,r=n(s,`
// M4-C7b: the lighting of main`,`
// M4-V1b material hook ${e.name} (unit material-hooks)
${l}
// M4-C7b: the lighting of main`);return a&&(r=m(r,`mh${o}_light`)),t&&(r=n(r,u,`  hook_direct = color;
`+u)),r=n(r,`  vec3 V = normalize(frame.camera_pos - v_world);
`,`  vec3 V = normalize(frame.camera_pos - v_world);
  hook_in = PbrHookIn(v_world, V, uv, frame.time, mat(m, 5));
  vec3 emis = emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
${i?`  hook_s = mh${o}_surface(hook_s, hook_in);
  base = hook_s.base; N = normalize(hook_s.normal); metallic = clamp(hook_s.metallic, 0.0, 1.0); rough = clamp(hook_s.roughness, 0.045, 1.0); occlusion = hook_s.occlusion; emis = hook_s.emissive;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
`:""}`),n(r,`  color += emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
`,`${t?`  color = mh${o}_finish(PbrLit(hook_direct, color - hook_direct), hook_s, hook_in);
`:""}  color += emis;
`)}function $(s){let e=s.render.ext??s.gpu?.ext,o=s.options?.hooks;if(!e||o===void 0)return;let i;try{i=JSON.parse(o)}catch(t){throw new Error(`material-hooks: options.hooks is not the build's JSON (${String(t)})`)}e.hooks={count:i.length,wgsl:(t,l)=>E(t,i[l-1],l),glsl:(t,l)=>P(t,i[l-1],l)};let a=s.render.seam;a&&i.some(t=>t.fluid)&&(e.hooks.fluid=a.kind==="webgpu"?null(a):b(a))}export{$ as installWorker};
