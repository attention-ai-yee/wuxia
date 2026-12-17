shader_type spatial;
global uniform float jy_ink;
render_mode cull_disabled, diffuse_lambert_wrap, specular_disabled;
uniform sampler2D brushed:source_color,filter_linear_mipmap,repeat_disable;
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
 vec4 leaf=jy_ink>.5?texture(brushed,UV):texture(pattern,UV);
 // Stop near-camera foliage covering the player on a tight camera turn.
 float cut = smoothstep(1.85, 3.05, -VERTEX.z);
 ALPHA=leaf.a*cut;
 ALPHA_SCISSOR_THRESHOLD=jy_ink>.5?.267:cutoff;
 ALBEDO=leaf.rgb*tint.rgb;
 ROUGHNESS=.89;
 BACKLIGHT=leaf.rgb*tint.rgb*.44;
 if(jy_ink>.5){
   float y=dot(tint.rgb,vec3(.30,.556,.144));
   vec3 tea=mix(vec3(.031,.053,.051),vec3(.173,.35,.257),smoothstep(.02,.44,y));
   if(tint.r>tint.g*1.7){
       // Thin washes of russet, kept distinct from the bright silk accents.
       tea=mix(vec3(.164,.078,.048),vec3(.583,.238,.081),smoothstep(.25,.57,y));
   }
   if(flex<.03)tea=vec3(.483,.57,.332);
   ALBEDO=(.156+leaf.rgb*1.31)*tea*(.573+.86*(1.-UV.y));
   BACKLIGHT=ALBEDO*.41;
   if(flex<.03){
       ALBEDO=mix(ALBEDO,tea, .33);
       BACKLIGHT=tea*.62;
   }
 }
}
