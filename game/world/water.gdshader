shader_type spatial;
render_mode cull_disabled,unshaded;
uniform float night=0.;
varying vec3 wp;
void vertex(){
 wp=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
 vec2 p=wp.xz;
 float t=TIME*.84;
 float r=sin(p.x*3.+p.y*7.+t*2.+sin(p.y*2.+t))+sin(p.x*5.3+p.y*13.+t*2.2)+sin(p.y*3.+1.6*t+sin(p.x*5.));
 float wave=sin(t+.4*p.y+.2*p.x)+.28*sin(t*2.5+p.x*1.41-p.y*1.25);
 float edge=min(abs(abs(p.x-(24.+6.*sin(p.y*.042)))-9.45),abs(length(vec2((p.x-128.)*.86,p.y-143.))-16.5));
 float fresnel=pow(1.-abs(VIEW.y),3.);
 vec3 c=mix(vec3(.037,.207,.235),vec3(.427,.717,.697),fresnel*.74+.05*r+.064*wave);
 c+=vec3(.82,.81,.54)*smoothstep(2.47,2.94,r);
 c+=vec3(.237,.312,.229)*smoothstep(1.46,0.,edge+.22*wave);
 c*=1.-.75*night;
 ALBEDO=c;
}
