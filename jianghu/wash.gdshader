shader_type canvas_item;
render_mode unshaded;
// Apply the paper wash to the scene only. Calligraphy and interface are drawn afterwards.
uniform sampler2D world : hint_screen_texture, repeat_disable, filter_linear_mipmap;
uniform float overview;
uniform float darkness;
uniform float winter;
uniform float clock;
uniform float focus_y=0.55;
uniform float strength=1.;
float grey(vec3 rgb){return dot(rgb,vec3(.28,.59,.13));}
float speck(vec2 co){return fract(52.982*fract(dot(co,vec2(.06711056,.00583715))));}
void fragment(){
	vec2 uv=SCREEN_UV;
	float fog=1.-smoothstep(.0,focus_y-.255,uv.y);
	float near=smoothstep(.79,1.03,uv.y);
	float softness=(fog*.68+near*1.16)*(1.-overview);
	vec3 paper=vec3(1.0,.953,.852);
	vec3 fine=textureLod(world,uv,softness).rgb;
	vec3 avg=textureLod(world,uv,1.45+softness*.60).rgb;
	float b=grey(avg);
	float v=grey(fine);
	float line=smoothstep(.06,.24,b-v);
	float sheen=smoothstep(.09,.34,v-b);
	float edge=abs(v-b);
	// Low-contrast fibres dissolve into flat colour. Keep the decisive ink edges.
	vec3 c=mix(fine,avg,.62-.51*smoothstep(.03,.146,edge)+.20*sheen);
	c=mix(c,vec3(grey(c))*vec3(1.01,1.,.98),.125);
	c=mix(c,vec3(.103,.077,.059),line*.51);
	c=(c-.44)*1.076+.459;
	c=mix(c,floor(c*14.+.5)/14.,.125);
	c=mix(c,c*vec3(1.025,.992,.946)+vec3(.028,.02,.008),smoothstep(.52,.88,v)*.65);
	c+=vec3(.014,.014,.007);
	float mist=(.023+.149*fog)*(1.-darkness);
	c=mix(c,paper,mist*(1.-overview));
	c=mix(c,vec3(.55,.655,.69),fog*darkness*.17);
	c*=1.-.105*smoothstep(.45,.72,length(uv-.5))-.076*near;
	c=mix(c,paper,.078*overview);
	c+=.014*(speck(floor(FRAGCOORD.xy))-.5);
	COLOR=vec4(c,1.);
}
