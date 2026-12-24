shader_type canvas_item;
varying vec4 tint;
void vertex(){tint=COLOR;}
void fragment(){
	vec4 px=texture(TEXTURE,UV);
	float key=px.g-max(px.r,px.b);
	px.a*=1.-smoothstep(.115,.44,key);
	px.g=min(px.g,max(px.r,px.b)+.04);
	COLOR=px*tint;
}
