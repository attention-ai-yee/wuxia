shader_type spatial;
global uniform float jy_ink;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;
uniform sampler2D weave : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform bool red = false;
uniform bool matte = false;
uniform float density = 1.;

float rise(vec3 p) {
    return dot(p,vec3(.32,.53,.15));
}
void fragment() {
    vec3 c=texture(weave,UV).rgb;
    vec2 unit=vec2(1.)/vec2(textureSize(weave,0));
    vec2 grain = vec2(
        rise(texture(weave,UV+vec2(unit.x,0.)).rgb)-rise(texture(weave,UV-vec2(unit.x,0.)).rgb),
        rise(texture(weave,UV+vec2(0.,unit.y)).rgb)-rise(texture(weave,UV-vec2(0.,unit.y)).rgb)
    );
    float stitch = smoothstep(.044,.224,c.g)*smoothstep(.053,.253,c.r);
    float metal = stitch*smoothstep(.017,.179,c.r-c.b);
    vec2 cycles=UV*vec2(438.,702.)*density;
    float thread=(1.-smoothstep(.19,.68,length(fwidth(cycles))))*sin((cycles.x+cycles.y)*6.2831);
    vec3 n=normalize(vec3(-grain.x*.487+thread*.054,grain.y*.487+thread*.037,1.));
    NORMAL_MAP=n*.5+.5;
    NORMAL_MAP_DEPTH=matte?.45:1.;
    ALBEDO=c*(red?.763:.91)+c*.041*thread;
    ROUGHNESS = mix(matte?.75:.663, .396, stitch);
    METALLIC = metal*.311;
    SPECULAR = mix(.183,.46,stitch);
    RIM=.081+.083*stitch;
    RIM_TINT=.9;
    if(jy_ink>.5){
        float indigo=1.-smoothstep(.042,.233,c.r);
        ALBEDO=mix(c,c*vec3(.41,.655,.78),indigo);
        if(red)ALBEDO=c*vec3(.937,.62,.45);
        METALLIC*=.163;
        SPECULAR*=.64;
        RIM*=.62;
        ROUGHNESS=max(.69,ROUGHNESS);
    }
}
