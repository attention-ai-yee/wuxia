shader_type canvas_item;
uniform float seconds;
uniform int place;
uniform float dusk;
uniform float night;

float rand2(vec2 p){
	vec3 u=fract(p.xyx*vec3(0.1031,0.1030,0.0973));
	u+=dot(u,u.yzx+33.33);
	return fract((u.x+u.y)*u.z);
}
float wash(vec2 st) {
	vec2 a=floor(st);
	vec2 f=fract(st);
	f=f*f*(3.0-2.0*f);
	return mix(mix(rand2(a),rand2(a+vec2(1.,0.)),f.x),mix(rand2(a+vec2(0.,1.)),rand2(a+vec2(1.)),f.x),f.y);
}
float oval(vec2 p,vec2 at,vec2 scale){
	return 1.0-smoothstep(0.72,1.0,length((p-at)/scale));
}
void fragment() {
	vec2 p=UV;
	float t=seconds;
	float ripples=0.0;
	if(place==1){
		float shore=max(.767,.932-p.y*.178);
		float w=smoothstep(shore,shore+.019,p.x)*smoothstep(.155,.21,p.y);
		w*=1.-oval(p,vec2(.95,.62),vec2(.15,.255));
		w*=1.-oval(p,vec2(.9,.775),vec2(.13,.094));
		w*=1.-smoothstep(.67,.79,p.y);
		w*=1.-oval(p,vec2(.953,.507),vec2(.125,.162));
		float r=sin(240.*p.y+4.*sin(p.x*22.+t)+t*1.9)+sin(p.y*320.+p.x*16.-t*2.4);
		p.x+=w*.00076*r;
		p.y+=w*.00112*sin(13.*p.x+90.*p.y+t*2.2);
		ripples=w*smoothstep(1.,1.93,r);
	}
	vec3 col=texture(TEXTURE,p).rgb;
	vec2 q=vec2(p.x+p.y*.29,p.y)*vec2(7.,5.);
	float s=wash(q*.9+vec2(t*.062,t*.024));
	float leaves=0.;
	if(p.y>.28){
		vec2 v=q*vec2(5.0,7.6)+vec2(.48*sin(1.7*t+q.y),.4*cos(1.3*t+q.x));
		leaves=smoothstep(.3,.78,wash(v)*.52+wash(v*.36)*.48)*smoothstep(.37,.70,s)*smoothstep(.28,.58,p.y);
	}
	float sun=(s-.45)*.095-leaves*(place==2?.245:.145);
	col*=1.+sun*(1.-night);
	col+=vec3(.17,.15,.10)*ripples;
	col=mix(col,col*vec3(1.09,.89,.72)+vec3(.035,.008,.001),dusk);
	col=mix(col,col*vec3(.36,.49,.65)+vec3(.014,.027,.047),night);
	if(place==1||place==0){
		float halo=oval(p,place==1?vec2(.346,.194):vec2(.159,.294),vec2(.14,.23));
		col+=vec3(.54,.26,.06)*halo*halo*(.9+.05*sin(5.*t))*(night+.42*dusk);
	}
	float edge=length((UV-.5)*vec2(.91,1.));
	COLOR=vec4(col*(1.-.20*smoothstep(.44,.74,edge)),1.);
}
