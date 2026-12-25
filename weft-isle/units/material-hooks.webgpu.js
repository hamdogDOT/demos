var L=()=>({data:new Float32Array(12),a:null,b:null,fresh:!1}),T=()=>Float32Array.of(0,0,0,0,1,1,0,0,1,1,0,1),P=27,$=28,x=29;function U(s){let e=s.device,o=GPUShaderStage.FRAGMENT,r=L(),a=e.createBuffer({label:"fluid-paint",size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),t=T();e.queue.writeBuffer(a,0,t);let l=e.createTexture({label:"fluid-paint-none",size:[1,1],format:"rg16float",usage:GPUTextureUsage.TEXTURE_BINDING}),i=[l,l],g=[],f=!1,d={changed:null,bglEntries:()=>[{binding:P,visibility:o,buffer:{type:"uniform"}},{binding:$,visibility:o,texture:{}},{binding:x,visibility:o,texture:{}}],bindEntries:()=>[{binding:P,resource:{buffer:a}},{binding:$,resource:i[0].createView()},{binding:x,resource:i[1].createView()}],glProgram(){},addPass(S){let v={texture:l},k={texture:l},b=[1,1],p=(m,h,n)=>{let u=i[h],w=!1;return(u.width!==n.width||u.height!==n.height||u.format!==n.format||u===l)&&(u!==l&&g.push(u),i[h]=u=e.createTexture({label:"fluid-paint",size:[n.width,n.height],format:n.format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),w=!0),v.texture=n,k.texture=u,b[0]=n.width,b[1]=n.height,m.copyTextureToTexture(v,k,b),w},N={name:"fluid-paint",reads:[],writes:[],encode(m){for(let h=g.pop();h!==void 0;h=g.pop())h.destroy();if(!S(r)){f&&e.queue.writeBuffer(a,0,t),f=!1;return}if(e.queue.writeBuffer(a,0,r.data),!f||r.fresh){let h=p(m,0,r.a),n=r.b!==null&&p(m,1,r.b);(h||n)&&d.changed?.()}f=!0}};s.graph.addPass(N,"main")}};return d}var z=`struct PbrSurface { base: vec4<f32>, normal: vec3<f32>, metallic: f32, roughness: f32, occlusion: f32, emissive: vec3<f32> }
struct PbrHookIn { world: vec3<f32>, view: vec3<f32>, uv: vec2<f32>, time: f32, params: vec4<f32> }
struct PbrLight { dir: vec3<f32>, radiance: vec3<f32>, shadow: f32 }
struct PbrLit { direct: vec3<f32>, indirect: vec3<f32> }
`,I=`struct PbrSurface { vec4 base; vec3 normal; float metallic; float roughness; float occlusion; vec3 emissive; };
struct PbrHookIn { vec3 world; vec3 view; vec2 uv; float time; vec4 params; };
struct PbrLight { vec3 dir; vec3 radiance; float shadow; };
struct PbrLit { vec3 direct; vec3 indirect; };
`;function c(s,e,o){let r=typeof e=="string"?s.split(e).length-1:(s.match(new RegExp(e.source,"g"))??[]).length;if(r!==1)throw new Error(`material-hooks: anchor ${String(e).slice(0,60)} found ${r} times in render-pbr's shader`);return typeof o=="string"?s.replace(e,()=>o):s.replace(e,o)}var V=/brdf\(N, V, normalize\(lighting\.sun_dir_intensity\.xyz\), diffuse, f0, a\)\n    \* lighting\.sun_color_count\.rgb \* lighting\.sun_dir_intensity\.w( \* cloud_sun\(\))?( \* shadow_factor\(world, Ng\))?;/,E="brdf(N, V, L, diffuse, f0, a) * lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att;",G=/brdf\(N, V, L, diffuse, f0, a\) \* \(cl_c\.rgb \* att\)(?: \* (light_shadow\([^)]*\)))?;/g,_=`  color += ambient;
`;function y(s,e){let o=c(s,V,(r,a,t)=>`${e}(PbrLight(normalize(lighting.sun_dir_intensity.xyz), lighting.sun_color_count.rgb * lighting.sun_dir_intensity.w${a??""}, ${t?"shadow_factor(world, Ng)":"1.0"}), hook_s, hook_in);`);return c(o,E,`${e}(PbrLight(L, lighting.light_color_intensity[k].rgb * lighting.light_color_intensity[k].w * att, 1.0), hook_s, hook_in);`).replace(G,(r,a)=>`${e}(PbrLight(L, cl_c.rgb * att, ${a??"1.0"}), hook_s, hook_in);`)}function H(s,e,o){let r=e.fns.includes("surface"),a=e.fns.includes("light"),t=e.fns.includes("finish"),l=`${z}var<private> hook_in: PbrHookIn;
var<private> hook_s: PbrSurface;
${t?`var<private> hook_direct: vec3<f32>;
`:""}fn pbr_standard(l: PbrLight, s: PbrSurface, h: PbrHookIn) -> vec3<f32> {
  return brdf(s.normal, h.view, l.dir, s.base.rgb * (1.0 - s.metallic), mix(vec3(0.04), s.base.rgb, s.metallic), s.roughness * s.roughness) * l.radiance * l.shadow;
}
${e.wgsl}`,i=c(s,`
// M4-C7b: the lighting of fs_pbr`,`
// M4-V1b material hook ${e.name} (unit material-hooks)
${l}
// M4-C7b: the lighting of fs_pbr`);if(a&&(i=y(i,`mh${o}_light`)),t&&(i=c(i,_,`  hook_direct = color;
`+_)),r)for(let g of["base = p.base_color","metallic = clamp(p.mrno.x","rough = clamp(p.mrno.y","occlusion = tex_occ"])i=c(i,`  let ${g}`,`  var ${g}`);return i=c(i,`  let V = normalize(frame.camera_pos - i.world);
`,`  let V = normalize(frame.camera_pos - i.world);
  hook_in = PbrHookIn(i.world, V, uv, frame.time, p.reserved);
  ${r?"var":"let"} emis = p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
${r?`  hook_s = mh${o}_surface(hook_s, hook_in);
  base = hook_s.base; N = normalize(hook_s.normal); metallic = clamp(hook_s.metallic, 0.0, 1.0); rough = clamp(hook_s.roughness, 0.045, 1.0); occlusion = hook_s.occlusion; emis = hook_s.emissive;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
`:""}`),c(i,`  color += p.emissive.rgb * (p.emissive.w * lighting.exposure_flags.y) * textureSample(t_emissive, samp, uv).rgb;
`,`${t?`  color = mh${o}_finish(PbrLit(hook_direct, color - hook_direct), hook_s, hook_in);
`:""}  color += emis;
`)}function B(s,e,o){let r=e.fns.includes("surface"),a=e.fns.includes("light"),t=e.fns.includes("finish"),l=`${I}PbrHookIn hook_in;
PbrSurface hook_s;
${t?`vec3 hook_direct;
`:""}vec3 pbr_standard(PbrLight l, PbrSurface s, PbrHookIn h) {
  return brdf(s.normal, h.view, l.dir, s.base.rgb * (1.0 - s.metallic), mix(vec3(0.04), s.base.rgb, s.metallic), s.roughness * s.roughness) * l.radiance * l.shadow;
}
${e.glsl}`,i=c(s,`
// M4-C7b: the lighting of main`,`
// M4-V1b material hook ${e.name} (unit material-hooks)
${l}
// M4-C7b: the lighting of main`);return a&&(i=y(i,`mh${o}_light`)),t&&(i=c(i,_,`  hook_direct = color;
`+_)),i=c(i,`  vec3 V = normalize(frame.camera_pos - v_world);
`,`  vec3 V = normalize(frame.camera_pos - v_world);
  hook_in = PbrHookIn(v_world, V, uv, frame.time, mat(m, 5));
  vec3 emis = emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
${r?`  hook_s = mh${o}_surface(hook_s, hook_in);
  base = hook_s.base; N = normalize(hook_s.normal); metallic = clamp(hook_s.metallic, 0.0, 1.0); rough = clamp(hook_s.roughness, 0.045, 1.0); occlusion = hook_s.occlusion; emis = hook_s.emissive;
  hook_s = PbrSurface(base, N, metallic, rough, occlusion, emis);
`:""}`),c(i,`  color += emissive.rgb * (emissive.w * lighting.exposure_flags.y) * texture(t_emissive, uv).rgb;
`,`${t?`  color = mh${o}_finish(PbrLit(hook_direct, color - hook_direct), hook_s, hook_in);
`:""}  color += emis;
`)}function M(s){let e=s.render.ext??s.gpu?.ext,o=s.options?.hooks;if(!e||o===void 0)return;let r;try{r=JSON.parse(o)}catch(t){throw new Error(`material-hooks: options.hooks is not the build's JSON (${String(t)})`)}e.hooks={count:r.length,wgsl:(t,l)=>H(t,r[l-1],l),glsl:(t,l)=>B(t,r[l-1],l)};let a=s.render.seam;a&&r.some(t=>t.fluid)&&(e.hooks.fluid=a.kind==="webgpu"?U(a):null(a))}export{M as installWorker};
