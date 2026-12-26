var g={f1:"f32",f2:"vec2<f32>",f3:"vec3<f32>",f4:"vec4<f32>",u1:"u32",u3:"vec3<u32>",i1:"i32"},n={f1:"float",f2:"vec2",f3:"vec3",f4:"vec4",u1:"uint",u3:"uvec3",i1:"int"},s=r=>r.replace(/\b([fui]\d) (\w+)\(([^)]*)\) \{/g,(f,e,o,a)=>`fn ${o}(${a.replace(/([fui]\d) (\w+)/g,"$2: $1")}) -> ${e} {`).replace(/\b[fui]\d (\w+) =/g,"var $1 =").replace(/\b[fui]\d\b/g,f=>g[f]),m=r=>r.replace(/\b[fui]\d\b/g,f=>n[f]),i=`
f3 air_rgb(f1 w) {
  u1 v = BITS(w);
  return f3(u3(v, v >> 8u, v >> 16u) & u3(255u, 255u, 255u)) * exp2(f1((v >> 24u) & 31u) - 20.0) / 255.0;
}
f3 air_through(f3 p) {
  f3 v = p - frame.camera_time.xyz;
  f2 k = f2(0.000125, frame.fog_params.y);
  f2 h = k * v.y;
  f2 s = max(abs(h), f2(0.001, 0.001)) * (step(f2(0.0, 0.0), h) * 2.0 - 1.0);
  f2 a = clamp(k * frame.camera_time.y, f2(-40.0, -40.0), f2(40.0, 40.0));
  f2 b = clamp(k * frame.camera_time.y + s, f2(-40.0, -40.0), f2(40.0, 40.0));
  f2 l = length(v) * exp(-a) * (1.0 - exp(a - b)) / s;
  return 1.0 - exp(-min(air_rgb(frame.fog_color.w) * l.x + frame.fog_params.x * l.y, f3(60.0, 60.0, 60.0)));
}
f3 air_color(f3 p) {
  f3 d = normalize(p - frame.camera_time.xyz + f3(0.0, 0.0, 0.00001));
  u1 w = BITS(frame.fog_params.z);
  f3 sun = f3(f1(w & 32767u) / 16383.5 - 1.0, frame.fog_params.w, f1(((w >> 15u) & 16383u) | ((w >> 31u) << 14u)) / 16383.5 - 1.0);
  f1 round = dot(d.xz, sun.xz) / max(length(d.xz) * length(sun.xz), 0.00001);
  f1 q = max(1.64 - 1.6 * dot(d, sun), 0.04);
  f1 side = 1.0 / (1.55 - 0.55 * sun.y * sun.y);
  f3 all = mix(air_rgb(frame.fog_color.y), air_rgb(frame.fog_color.x), round * 0.5 + 0.5) * mix(side, 1.0, round * round) + air_rgb(frame.fog_color.z) * (0.02864789 / (q * sqrt(q)));
  f3 f = air_through(p);
  return all * f / max(dot(f, f3(0.2126, 0.7152, 0.0722)), 0.000001);
}
f1 fog_share(f3 p) {
  f1 f = dot(air_through(p), f3(0.2126, 0.7152, 0.0722));
`,u="fn fog_share(p: vec3<f32>) -> f32 {",l="float fog_share(vec3 p) {",p=`${s(i).replaceAll("BITS(","bitcast<u32>(")}  return select(0.0, f, (frame.flags & 1u) != 0u);
}
`,_=`${m(i).replaceAll("BITS(","floatBitsToUint(").replaceAll("round","round_")}  return (frame.flags & 1u) != 0u ? f : 0.0;
}
`;function c(r){if(r.includes("fog_plain("))return r;let f=r.includes(u);return!f&&!r.includes(l)?r:r.replace(f?u:l,f?p+"fn fog_plain(p: vec3<f32>) -> f32 {":_+"float fog_plain(vec3 p) {").replace(/frame\.fog_color\.rgb([^;]*?)fog_share\(([\w.]+)\)/g,"air_color($2)$1fog_share($2)").replace(/fog_f = fog_share\(([\w.]+)\);([^{}]*?)frame\.fog_color\.rgb/g,"fog_f = fog_share($1);$2air_color($1)")}function d(r){let f=r.render.seam;if(f)if(f.kind==="webgpu"){let e=f.device,o=e.createShaderModule.bind(e);e.createShaderModule=a=>o({...a,code:c(a.code)})}else{let e=f.gl,o=e.shaderSource.bind(e);e.shaderSource=(a,t)=>o(a,c(t))}}var v=721822535;export{v as abi,d as installWorker};
