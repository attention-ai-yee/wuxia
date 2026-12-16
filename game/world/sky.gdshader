shader_type sky;
uniform vec3 top_color:source_color=vec3(0.23,0.52,0.72);
uniform vec3 low_color:source_color=vec3(1.,.847,.68);
uniform float night:hint_range(0.,1.)=0.;
uniform vec3 disc_dir=vec3(.11,.167,-1.);
float hash(vec2 p){
 vec3 t=fract(p.xyx*vec3(.13451,.11287,.10312));
 t+=dot(t,t.yzx+17.927);
 return fract((t.x+t.z)*t.y);
}
float noise(vec2 p){
 vec2 f=fract(p);vec2 i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 p){
 float s=0.,a=.53;
 for(int i=0;i<6;i++){s+=noise(p)*a;a*=.485;p=p*2.09+54.26;}
 return s;
}
void sky(){
 vec3 d=EYEDIR;
 vec3 c=mix(low_color,top_color,smoothstep(-.072,.56,d.y));
 float r=distance(d,normalize(disc_dir));
 vec2 proj=d.xz/(.16+max(0.,d.y));
 float density=fbm(proj*2.63+vec2(TIME*.003,0.));
 vec3 cloud=mix(vec3(1.,.862,.718),vec3(.137,.165,.25),night);
 c=mix(c,cloud,smoothstep(.4,.77,density)*smoothstep(-.012,.136,d.y)*.88);
 float stars=smoothstep(.9988,1.,hash(floor(proj*145.)));
 c+=night*stars*.63*smoothstep(.04,.46,d.y);
 c+=mix(vec3(1.,.594,.251),vec3(.26,.36,.5),night)*exp(-r*7.)*.65;
 c+=vec3(1.7,1.54,1.28)*(1.-smoothstep(.042,.043,r));
 // Distance-layered mountain silhouettes.
 float az=atan(d.z,d.x);
 for(int i=0;i<5;i++){
  float j=float(i);
  float h=fbm(vec2(az*(5.+j),j*7.31+14.))*(.49-j*.035)-.015-j*.036;
  h-=.075*exp(-r*3.);
  vec3 ink=mix(vec3(.102,.192,.218),vec3(.013,.028,.058),night);
  vec3 mountain=mix(low_color,ink,.068+j*.117);
  c=mix(c,mix(mountain,low_color,.62*(1.-smoothstep(-.08,max(-.05,h),d.y))),1.-smoothstep(h-.005,h+.002,d.y));
 }
 COLOR=c;
}
