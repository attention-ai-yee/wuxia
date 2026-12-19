shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,shadows_disabled,fog_disabled;
uniform vec4 tint:source_color=vec4(1.,.69,.26,1.);
uniform float phase:hint_range(0.,1.)=0.;
uniform float tilt=0.;
uniform float seed=0.;
// 0 blade strike, 1 deflection, 2 finisher, 3 edge glint, 4 dust, 5 gathering
uniform int shape=0;
uniform sampler2D xuan : repeat_enable,filter_linear_mipmap;
uniform float opacity=1.;
float hash(float x){return fract(sin(x*31.83+seed)*4523.87);}
void vertex(){
    vec4 pivot=MODELVIEW_MATRIX[3];
    float radius=length(MODEL_MATRIX[0].xyz);
    POSITION=PROJECTION_MATRIX*(pivot+vec4(VERTEX.xy*radius,0.,0.));
}
float ray(vec2 p,float w,float end_,float rough){
    float d=abs(p.y);
    float size=w*pow(max(0.,1.-abs(p.x)*1.02),1.61)*rough;
    return (1.-smoothstep(.0,size+.003,d))*(1.-smoothstep(end_*.38,end_,abs(p.x)));
}
void fragment(){
    float k=phase;
    vec2 p=vec2(UV.x-.5,.5-UV.y)*2.;
    float a=tilt;
    p=mat2(vec2(cos(a),-sin(a)),vec2(sin(a),cos(a)))*p;
    float r=length(p);
    float angle=atan(p.y,p.x+.00001);
    vec3 paper=texture(xuan,vec2(seed*.08,0.)+p*.31+vec2(k*.029,0.)).rgb;
    float fibre=clamp(.31+paper.b*1.31+.24*paper.g,.15,1.4);
    vec3 ink=vec3(.009,.023,.026);
    vec3 fire=tint.rgb;
    float fade=1.-smoothstep(.08,1.,k);
    if(shape==4){
        float body=1.-smoothstep(.033,.96,r);
        float cloud=smoothstep(.15,.72,paper.b*.65+paper.g*.35);
        ALBEDO=mix(ink,fire,.52+.44*paper.g);
        ALPHA=opacity*body*cloud*fade;
    }else if(shape==5){
        float t=angle/6.283185;
        float hair=pow(max(0.,.5+.5*cos((t+r*.22+k*.24)*62.832)),6.);
        float swirl=smoothstep(.57,.94,.5+.5*sin(t*25.13+r*3.6-k*8.));
        float hoop=1.-smoothstep(.001,.026,abs(r-.7-.055*sin(t*12.56-k*6.)));
        float light=(hair*swirl*.71+hoop*swirl)*smoothstep(.2,.51,r)*(1.-smoothstep(.64,.93,r));
        ALBEDO=mix(ink,fire*2.3,clamp(.38+swirl,0.,1.));
        ALPHA=opacity*light*fibre;
    }else{
        float mainWidth=shape==2?.049:shape==1?.041:.026;
        float x=ray(p,mainWidth*(1.-k*.75),.987,fibre);
        float crosscut=ray(p.yx,mainWidth*.659,shape==2?.96:shape==1?.73:.384,fibre);
        float spear=ray(mat2(vec2(.81,.586),vec2(-.586,.81))*p,.016,.54,fibre);
        float glint=x+crosscut+(shape==2||shape==1?spear:0.);
        float smoke=1.-smoothstep(.0,.49,r);
        float stroke=ray(p+vec2(0.,.037-.035*abs(p.x)),.112,.82,fibre);
        float rays=angle/6.283185*(shape==2?39.:26.);
        float strand=hash(floor(rays));
        float brush=1.-smoothstep(.009,.016+.083*strand,abs(fract(rays)-.5));
        float edge=.186+.69*strand*strand;
        float sparks=brush*smoothstep(.025,.19,r)*(1.-smoothstep(edge*.55,edge,r))*fibre;
        float halo=exp(-r*9.1);
        float core=1.-smoothstep(.0,.122,r);
        float ring_at=.072+(.69-.072)*(1.-pow(1.-k,3.));
        float ring=1.-smoothstep(.003,.019,abs(r-ring_at+.004*(paper.g-.5)));
        ring*=smoothstep(.13,.58,.5+.5*sin(5.*angle-1.63*k));
        if(shape==0) ring=0.;
        if(shape==3){
            sparks=0.;ring=0.;stroke*=.55;
        }
        float dark=(smoke*.43+stroke*.75+sparks*.78+ring*.67)*fade;
        float bright=(.53*halo+glint+core+sparks*step(.39,strand)+ring*.27)*(1.-smoothstep(.075,.84,k));
        float weight=smoothstep(.04,.74,bright);
        ALBEDO=mix(ink,fire*2.15,weight)+vec3(1.95,1.76,1.4)*smoothstep(.49,1.28,bright);
        ALPHA=opacity*clamp(max(dark,bright*1.65),0.,1.)*(1.-smoothstep(.87,1.,r));
    }
}
