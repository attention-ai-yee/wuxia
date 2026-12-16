shader_type spatial;
render_mode specular_disabled;
uniform sampler2D grain: source_color, repeat_enable,filter_linear_mipmap;
uniform bool bamboo = false;
varying vec3 dye;

void vertex(){
    dye = COLOR.rgb;
}
void fragment(){
    if (-VERTEX.z < .94) discard;
    vec3 detail=texture(grain,UV).rgb;
    if (bamboo) {
        float knot = smoothstep(.89,.998,fract(UV.y*8.));
        ALBEDO = dye*(.84+detail.r*.96)*mix(1.,.38,knot);
    } else {
        ALBEDO = dye*(vec3(.48)+detail*vec3(2.53,2.64,3.01));
    }
    ROUGHNESS=.941;
}
