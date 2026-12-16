shader_type spatial;
render_mode cull_disabled;
uniform sampler2D paving : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying vec3 wp;
varying vec3 field;
float hash(vec2 p){
 vec3 t=fract(p.xyx*vec3(.13451,.11287,.10312));
 t+=dot(t,t.yzx+17.927);return fract((t.x+t.z)*t.y);
}
float value(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void vertex(){
 wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 field=COLOR.xyz;
}
void fragment(){
 vec2 p=wp.xz;
 float a=value(p*.17),b=value(p*2.72),c=value(p*14.1);
 float grit=.75+a*.22+b*.135+c*.163;
 vec3 meadow=mix(vec3(.081,.166,.038),vec3(.351,.364,.086),clamp(a*.82+b*.28,0.,1.));
 meadow=mix(meadow,vec3(.38,.331,.223),1.-smoothstep(.22,1.16,wp.y));
 meadow=mix(meadow,vec3(.72,.828,.89),field.z*.95);
 float path=smoothstep(.18,.68,field.x+.35*(b-.5)+.186*(c-.5));
 vec2 coords=p*vec2(.31,.209)+.004*vec2(b,c);
 vec3 stones=texture(paving,coords).rgb;
 vec3 clay=mix(vec3(.34,.225,.123)*grit,stones*(.89+a*.21),field.y);
 clay=mix(clay,vec3(.529,.553,.61),field.z*.73);
 vec3 base=mix(meadow*grit,clay,path);
 ALBEDO=base;
 ROUGHNESS=mix(.95,.69,path*field.y);
 float h0=stones.r;
 float hx=texture(paving,coords+vec2(.002,0.)).r;
 float hz=texture(paving,coords+vec2(0.,.002)).r;
 vec3 delta=vec3(h0-hx,0.,h0-hz)*field.y*path*1.83;
 NORMAL=normalize(NORMAL+(VIEW_MATRIX*vec4(delta,0.)).xyz);
}
