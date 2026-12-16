shader_type spatial;
render_mode cull_disabled, diffuse_lambert_wrap, specular_disabled;
uniform sampler2D pattern:source_color,filter_linear_mipmap,repeat_disable;
uniform float flex=.032;
uniform float cutoff=.36;
varying vec4 tint;
void vertex(){
 vec3 pos=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
 float v=sin(pos.x*1.73+pos.z*.84+TIME*1.71)+.38*sin(TIME*3.11+pos.y*1.65);
 VERTEX.x+=v*flex*(1.-UV.y);
 VERTEX.z+=.47*v*flex;
 tint=COLOR;
 NORMAL=normalize(vec3(NORMAL.x*.23,.84,NORMAL.z*.26));
}
void fragment(){
 vec4 leaf=texture(pattern,UV);
 // Stop near-camera foliage covering the player on a tight camera turn.
 float cut = smoothstep(1.85, 3.05, -VERTEX.z);
 ALPHA=leaf.a*cut;
 ALPHA_SCISSOR_THRESHOLD=cutoff;
 ALBEDO=leaf.rgb*tint.rgb;
 ROUGHNESS=.89;
 BACKLIGHT=leaf.rgb*tint.rgb*.44;
}
