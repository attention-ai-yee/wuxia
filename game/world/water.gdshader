shader_type spatial;
global uniform float jy_ink;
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
 if(jy_ink>.5){
     // Long open streaks should follow the current, even under the bridge.
     vec2 plane=p*vec2(.92,4.7);
     float curl=sin(p.y*.87+p.x*.405+t*.52);
     float w=sin(plane.y+1.8*sin(.72*plane.x)+.7*curl+t*.62);
     float grain=sin(1.7*plane.y+sin(plane.x*1.27-t*.36)*2.7+t*.41+1.92*w);
     float marks=smoothstep(.884,.99,w)*smoothstep(-.4,.77,grain);
     float gleam=smoothstep(.955,1.,grain)*smoothstep(.12,.98,curl);
     vec3 tint=mix(vec3(.093,.254,.258),vec3(.44,.633,.556),.26+fresnel*.64+.11*wave);
     tint=mix(tint,vec3(.032,.118,.126),.325*smoothstep(.21,.91,grain-w));
     tint=mix(tint,vec3(.75,.862,.756),marks*.75+gleam*.93);
     tint+=vec3(.34,.368,.262)*(1.-smoothstep(.06,1.1,edge+wave*.23));
     c=tint*(1.-.759*night);
 }
 ALBEDO=c;
}
