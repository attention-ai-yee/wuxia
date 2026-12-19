shader_type spatial;
render_mode unshaded,cull_disabled,blend_mix,depth_draw_never,shadows_disabled,fog_disabled;
uniform vec4 tint:source_color=vec4(.27,.84,.81,1.);
uniform sampler2D xuan:repeat_enable, filter_linear_mipmap;
uniform float strength=1.;
void fragment(){
    float t=UV.x;
    float y=UV.y;
    float fibre=texture(xuan,vec2(.65*t,.41*y)).b;
    float bristle=.5+.5*cos(123.*y+2.4*sin(8.*t)+fibre*3.5);
    float line=smoothstep(.938,.996,y);
    float hair=pow(bristle,11.)*smoothstep(.32,.62,y);
    float pooled=smoothstep(.27,.83,y)*(.212+.38*fibre);
    vec3 black=vec3(.008,.024,.035);
    vec3 pigment=mix(black,tint.rgb,clamp(pow(y,5.)+hair*.36,0.,1.));
    ALBEDO=mix(pigment,vec3(2.27,1.94,1.51),line);
    ALPHA=clamp((pooled+line*.55+hair*.245)*pow(t,1.28)*strength,0.,1.);
}
