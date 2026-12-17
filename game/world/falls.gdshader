shader_type spatial;
global uniform float jy_ink;
render_mode unshaded,cull_disabled,blend_mix,depth_draw_never;
uniform bool pool=false;
float hash(vec2 p){
 vec3 t=fract(p.xyx*vec3(.13451,.11287,.10312));
 t+=dot(t,t.yzx+17.927);return fract((t.x+t.z)*t.y);
}
float vnoise(vec2 p){
 vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void vertex(){
 if(!pool){
    VERTEX.z+=sin(VERTEX.x*3.+TIME*2.72)*.086+.48*pow(UV.y,4.);
    VERTEX.x*=1.+.19*pow(UV.y,5.);
 }
}
void fragment(){
 float t=TIME*1.85;
 vec2 p=UV;
 if(pool){
    vec2 q=(p-.5)*2.;float r=length(q);
    float b=vnoise(q*11.+t*.37);
    vec3 c=mix(vec3(.043,.247,.235),vec3(.31,.6,.65),.14+r*.65+b*.23);
    float ripple=sin(length(q-vec2(0.,-.39))*59.-t*7.+b);
    c+=smoothstep(.766,1.,ripple)*.19+smoothstep(.65,.16,length(q-vec2(0.,-.39)))*.47;
    if(jy_ink>.5){
        float paper=smoothstep(.59,1.,ripple);
        c=mix(vec3(.126,.281,.266),vec3(.468,.614,.553),r*.87+.07*b)+vec3(.176,.219,.204)*paper;
        if(jy_ink>1.5)c=mix(vec3(.131,.152,.144),vec3(.722,.716,.674),r*.68+.25*b+.21*paper);
    }
    ALBEDO=c;
    ALPHA=1.-smoothstep(.83,1.,r+b*.07);
 }else{
    p.x+=sin(p.y*3.+t)*.011;
    float n=vnoise(vec2(p.x*47.,p.y*3.3-t*2.));
    float n2=vnoise(vec2(p.x*113.,p.y*7.9-t*5.));
    float a=smoothstep(.0,.13,p.x)*smoothstep(1.,.85,p.x);
    vec3 color=mix(vec3(.17,.58,.69),vec3(.917,1.06,1.17),.72*n+.32*n2+.19*p.y);
    if(jy_ink>.5){
        float stroke=smoothstep(.31,.62,n*.92+n2*.17);
        color=mix(vec3(.212,.301,.299),vec3(.971,.963,.878),.27+.286*n2+.33*stroke+.061*p.y);
    }
    ALBEDO=color;
    ALPHA=a*(.49+n*.52+n2*.17);
 }
}
