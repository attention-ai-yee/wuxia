shader_type spatial;
global uniform float jy_ink;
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
 float grit=.56+a*.22+b*.137+c*.18+.154*value(p*.66);
 grit*=.83+.23*value(p*66.);
 vec3 meadow=mix(vec3(.057,.137,.061),vec3(.249,.274,.096),clamp(a*.82+b*.28,0.,1.));
 meadow=mix(meadow,vec3(.38,.331,.223),1.-smoothstep(.22,1.16,wp.y));
 meadow=mix(meadow,vec3(.478,.569,.681),field.z*.95);
 float path=smoothstep(.18,.68,field.x+.35*(b-.5)+.186*(c-.5));
 vec2 coords=p*vec2(.31,.209)+.004*vec2(b,c);
 vec3 stones=texture(paving,coords).rgb;
 vec3 clay=mix(vec3(.34,.225,.123)*grit,stones*(.76+a*.19),field.y);
 clay=mix(clay,vec3(.529,.553,.61),field.z*.73);
 vec3 base=mix(meadow*grit,clay,path);
 if(jy_ink>.5){
   float grey=jy_ink-1.;
   float wash=.55*value(.46*p+vec2(.11,.52))+.25*value(1.41*p)+.2*value(p*6.);
   float shade=.50*wash+.5*a;
   vec3 grass=mix(vec3(.046,.135,.121), vec3(.39,.468,.277),shade);
   float bank=value(.52*p+vec2(1.31,7.));
   float reed=value(vec2(p.x*1.41,p.y*17.)+bank*5.);
   float dry=1.-smoothstep(.24,.31,bank*.41+reed*.25+wash*.34);
   grass*=.87+.22*reed-.31*dry;
   grass=mix(grass,vec3(.481,.588,.603),field.z);
   float joints=smoothstep(.082,.333,stones.r);
   vec3 paving_wash=mix(vec3(.064,.109,.11), vec3(.484,.466,.416),joints)*(.73+.517*wash);
   vec3 track=mix(vec3(.351,.327,.252)*grit*(.841+.56*wash),paving_wash,field.y);
   track=mix(track,vec3(.509,.585,.643),field.z*.65);
   base=mix(grass*(.882+.154*c),track,smoothstep(.004,.826,field.x+b*.19-.06));
   base*=.703+.349*grit;
 }
 ALBEDO=base;
 ROUGHNESS=mix(.95,.69,path*field.y);
 float h0=stones.r;
 float hx=texture(paving,coords+vec2(.002,0.)).r;
 float hz=texture(paving,coords+vec2(0.,.002)).r;
 vec3 delta=vec3(h0-hx,0.,h0-hz)*field.y*path*1.83;
 NORMAL=normalize(NORMAL+(VIEW_MATRIX*vec4(delta,0.)).xyz*(jy_ink>.5?.41:1.));
}
