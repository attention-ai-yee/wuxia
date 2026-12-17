shader_type spatial;
global uniform float jy_ink;
render_mode cull_disabled;
uniform float left_y;
uniform float right_y;
uniform vec4 color:source_color=vec4(1.);
uniform sampler2D tex:source_color,filter_linear_mipmap_anisotropic,repeat_enable;
uniform bool grain=false;
void vertex(){
 float x=VERTEX.x/12.65;
 VERTEX.y+=mix(left_y,right_y,(x+1.)*.5)+.105+1.54*(1.-x*x);
}
void fragment(){
 ALBEDO=grain?texture(tex,UV).rgb:color.rgb;
 if(jy_ink>.5){
    float y=dot(ALBEDO,vec3(.29,.593,.117));
    ALBEDO=mix(vec3(.042,.051,.048),vec3(.572,.494,.331),smoothstep(.0,.345,y));
 }
 ROUGHNESS=jy_ink>.5?.95:.716;
}
