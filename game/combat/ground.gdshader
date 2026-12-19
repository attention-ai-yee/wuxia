shader_type spatial;
render_mode unshaded,blend_mix,cull_disabled,depth_draw_never,shadows_disabled,fog_disabled;
uniform sampler2D xuan:repeat_enable,filter_linear_mipmap;
uniform vec4 tint:source_color=vec4(.97,.7,.24,1.);
uniform float phase:hint_range(0.,1.)=0.;
uniform float opacity=1.;
uniform float seed=.0;
// 0 contact shadow, 1 rising pressure, 2 fissure, 3 sword formation, 4 skid
uniform int shape=0;
float band(float x,float center,float w){
    float d=max(.0015,fwidth(x));
    return 1.-smoothstep(w,w+d*1.9,abs(x-center));
}
void fragment(){
    vec2 p=UV*2.-1.;
    float r=length(p);
    vec3 grain=texture(xuan,p*.281+seed).rgb;
    float f=clamp(grain.b*1.21+.23*grain.g,.0,1.);
    float a=atan(p.y,p.x+.00003);
    vec3 ink=vec3(.009,.021,.024);
    float k=phase;
    float fade=1.-smoothstep(.285,1.,k);
    vec3 pigment=tint.rgb;
    float weight=0.;
    float alpha=0.;
    if(shape==0){
        alpha=(1.-smoothstep(.07,.978,r))*opacity*(.65+.29*f);
    }else if(shape==4){
        float stroke=pow(max(0.,.5+.5*sin(p.x*74.+p.y*4.+f*3.)),4.);
        alpha=(1.-smoothstep(.1,.93,r))*(.56*f+.68*stroke)*fade*opacity;
        weight=.27*f;
    }else{
        float dry=smoothstep(.1,.82,f);
        float line=r+.009*(.5-grain.g)+.013*sin(a*4.+k*3.);
        float bristle=.55+.45*sin(a*5.+seed+k*1.37);
        float sweep=band(line,.806,.013+.024*bristle);
        float thin=band(line,.858,.0044);
        float curl=band(line+.104*sin(a*3.+k*.62),.669,.018);
        float radius=(sweep*(.34+.82*bristle)+curl*bristle*.51+thin*.61)*dry;
        weight=.88*thin+.95*smoothstep(.794,.827,line);
        alpha=radius;
        if(shape==2 || shape==3){
            float cuts=a*2.70563;
            float crack=abs(fract(cuts+.083*sin(13.*r+floor(cuts))+(grain.g-.5)*.126)-.5);
            float l=.31+.52*fract(45.1*sin(floor(cuts)*3.66+seed));
            float mark=(1.-smoothstep(.003,.019+.052*(1.-r),crack))*(1.-smoothstep(l*.48,l,r));
            mark*=smoothstep(.014,.148,r);
            weight+=mark*.46;
            alpha+=mark*dry+(1.-smoothstep(.05,.42,r))*dry*.28;
        }
        if(shape==3){
            float t=a/6.283185;
            float lotus=abs(cos(4.*a));
            float petal=.251+.428*pow(lotus,1.55);
            float points=band(r,petal,.004)+band(r,.541+.112*lotus,.008);
            float fine=band(r,.738,.0027)+band(r,.917,.0046);
            float ticks=(1.-smoothstep(.017,.071,abs(fract(72.*t)-.5)))*smoothstep(.752,.806,r)*(1.-smoothstep(.874,.891,r));
            alpha+=.61*points+.76*fine+ticks*.78;
            weight+=points*.55+ticks*.75+fine*.64;
        }
        alpha*=fade*opacity*(1.-smoothstep(.926,1.,r));
    }
    ALBEDO=mix(ink,pigment*1.85,clamp(weight,0.,1.));
    ALPHA=clamp(alpha,0.,.975);
}
