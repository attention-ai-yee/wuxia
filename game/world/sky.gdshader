shader_type sky;
global uniform float jy_ink;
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
// Heights vary on a wrapped arc. Far washes meet the paper with soft edges,
// nearer ridges carry broken vertical strokes like ink drawn down a cliff.
vec3 landscape(vec3 d){
    float plain=jy_ink-1.;
    vec2 az=normalize(d.xz+vec2(.0001));
    float high=d.y;
    vec3 white=mix(vec3(1.018,.986,.86),vec3(1.26,1.187,1.016),plain);
    white=mix(white,vec3(.168,.246,.334),night);
    vec3 dark=mix(vec3(.041,.086,.098),vec3(.051,.052,.043),plain);
    dark=mix(dark,vec3(.004,.011,.024),night);
    vec2 paint=az*4.5+high*.3;
    float dust=fbm(paint*6.3+vec2(high*1.3,high*26.));
    float upper=smoothstep(.145,.764,high);
    vec3 out_c=mix(white,mix(vec3(.45,.619,.62),vec3(.012,.036,.093),night),upper*(1.-.74*plain));
    out_c*=.93+dust*.118;
    float sun=distance(d,normalize(disc_dir))+.00184*(dust-.5);
    vec3 ruby=mix(vec3(.847,.115,.053),vec3(.855,.911,.946),night);
    out_c=mix(out_c,ruby*(.816+dust*.264),1.-smoothstep(.042,.0439,sun));
    for(int i=0;i<4;i++){
        float j=float(i);
        vec2 xy=az*(2.1+j*.77)+vec2(51.2-j*7.49,7.+j*26.);
        float peaks=fbm(xy*2.64);
        float ridge=.253+.008*j+(.398-j*.027)*(peaks-.52)-.046*j;
        float cut=1.-smoothstep(.0,.34,sun);
        ridge-=cut*(.354-j*.013);
        float streaks=fbm(xy*14.51+vec2(high*5.,high*8.1));
        ridge+=.019*(streaks-.395);
        float fall=smoothstep(ridge-.151,ridge,high);
        float pigment=(.208+.179*j)*(.932+.42*(streaks-.5));
        vec3 slope=mix(white,dark,clamp(pigment*(.53+.54*fall),0.,1.));
        float aa=mix(.005,.0019,j/3.);
        out_c=mix(out_c,slope,1.-smoothstep(ridge-aa,ridge+aa,high));
        float m=1.-smoothstep(.0015,.028+aa,abs(high-(ridge-.086-.034*dust)));
        out_c=mix(out_c,white,.196*m);
    }
    return out_c;
}

void sky(){
 if(jy_ink>.5){
    COLOR=landscape(EYEDIR);
 } else {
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
}
