shader_type canvas_item;
render_mode unshaded;
uniform sampler2D field : filter_linear,repeat_disable;
uniform sampler2D atlas : source_color,filter_linear_mipmap,repeat_disable;
uniform sampler2D slabs : source_color,filter_linear_mipmap,repeat_enable;
uniform float t;
uniform float dusk;
uniform float night;
uniform vec2 extent;
uniform vec2 eye;
uniform vec2 anchor;
uniform vec4 lens; // scale, vertical foreshortening, yaw, perspective
uniform float distant;
float hash(vec2 p){
	vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
	q+=dot(q,q.yzx+33.33);
	return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
	vec2 a=floor(p);
	vec2 f=fract(p);
	f=f*f*(3.-2.*f);
	return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
vec3 tile(vec2 p, vec2 quadrant){
	vec2 coord=1.-abs(fract(p*.5)*2.-1.);
	return texture(atlas,(quadrant+mix(vec2(.009),vec2(.991),coord))*.5,0.85).rgb;
}
vec2 plane(vec2 uv) {
	vec2 s=uv*vec2(1600.,900.)-anchor;
	s.y/=lens.y;
	vec2 v=s/(lens.x+lens.w*s.y);
	vec2 p=eye+vec2(v.x-lens.z*v.y,v.y+lens.z*v.x)/(1.+lens.z*lens.z);
	float h=170.*smoothstep(300.,800.,p.x)*(1.-smoothstep(4220.,4470.,p.x));
	if(p.y<=2580.-h) p.y+=h;
	else if (p.y<2760.) p.y=2760.-(2760.-p.y)*180./(180.+h);
	return p;
}
void fragment(){
	vec2 p=plane(UV);
	vec2 uv=p/extent;
	float grain=noise(p*.076);
	float wide=noise(p*.0047);
	float n=noise(p*.019);
	vec2 d=vec2(wide+n*.32-.66,n+grain*.29-.645);
	vec4 a=texture(field,uv+14.*d/extent);
	vec2 q=p+4.*d;
	vec3 soil=tile(q/vec2(784.,660.),vec2(1.,0.));
	vec3 grass=tile(q/vec2(788.,710.),vec2(0.,1.));
	vec3 shade=tile(q/vec2(623.,710.),vec2(1.,1.));
	vec3 c=mix(shade,grass,smoothstep(.12,1.16,a.a*.64+.48*wide+.24*n));
	float bias=(n-.5)*.47+(wide-.5)*.24+(grain-.5)*.36;
	float road=smoothstep(.06,.86,a.r+bias);
	vec3 stone=texture(slabs,q/vec2(947.,1015.),.22).rgb;
	float m=dot(stone,vec3(.29,.57,.14));
	stone=mix(stone,vec3(m*1.018,m*.993,m*.94),.48);
	stone=mix(stone,vec3(.815,.761,.659),.45);
	stone+=.044*(wide-.4);
	c*=vec3(.91,.995,1.07);
	c=mix(c,vec3(.41,.54,.36),.26);
	c=mix(c,mix(soil*.91+vec3(.044,.038,.065),stone,smoothstep(.16,.82,a.g+bias)),road);
	c=mix(c,soil,.24*smoothstep(.19,.44,a.b));
	c*=.91+.14*wide+.054*(n-.5);
	if(a.b>.22){
		float dist=a.b+(n-.5)*.087+(grain-.5)*.068;
		float r1=noise(p*vec2(.013,.067)+vec2(.06*t,.51*t));
		float r2=noise(p*vec2(.045,.256)+vec2(.103*t+r1*.43,-.36*t));
		float u=sin(p.y*.173+t*1.5+2.*r1);
		float l=(r1+r2)*.43+.105*u;
		float light=sin(p.x*.066+r2*3.+r1*5.+noise(p*.011)*7.)*.5+.5;
		vec3 water=mix(vec3(.119,.25,.235),vec3(.607,.785,.68),clamp(.45*wide+.08*n+.58*l,0.,1.));
		float glint=pow(max(0.,sin((p.x+13.*r2)*.011+p.y*.0047)),3.);
		water+=vec3(.5,.36,.19)*glint*smoothstep(.49,.82,l)*.72;
		water+=vec3(.74,.69,.52)*smoothstep(.604,.78,l)*(.33+.64*light);
		water+=.18*max(0.,1.-abs(dist-.56-.034*u)*25.);
		if (p.x>1735. && p.x<4450. && p.y>3180.) water*=.68+.32*smoothstep(3208.,3430.,p.y+60.*r1);
		c*=1.-.27*max(0.,1.-abs(dist-.43)*11.);
		c=mix(c,water,smoothstep(.445,.53,dist));
	}
	float canopy=smoothstep(.44,.67,noise(p*vec2(.019,.024)+.18*sin(t*.92+p.y*.019))*.5+noise(p*.0038+vec2(t*.06,0.))*.50);
	float soft=canopy*(.65+.35*grain);
	vec3 shadow=vec3(.806,.837,.88);
	c=mix(c,c*shadow,soft*(1.-night));
	float falloff=min(min(p.x,extent.x-p.x),min(p.y,extent.y-p.y));
	c=mix(c,vec3(.73,.72,.57),.72*(1.-smoothstep(-469.,180.,falloff)));
	c=mix(c,c*vec3(1.04,.88,.74)+vec3(.035,.009,.003),dusk);
	c=mix(c,c*vec3(.38,.51,.67)+vec3(.035,.036,.045),night);
	COLOR=vec4(c,1.);
}
