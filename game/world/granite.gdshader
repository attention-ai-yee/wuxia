shader_type spatial;
render_mode cull_disabled, specular_disabled;
uniform sampler2D grain: source_color, repeat_enable, filter_linear_mipmap;
uniform bool bare = false;
uniform bool alpine = false;
varying vec3 world;
varying vec3 local;
varying vec3 norm;
varying float ice;

void vertex(){
    world=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
    local=VERTEX;
    norm=normalize(MODEL_NORMAL_MATRIX*NORMAL);
    ice=alpine ? 1. : smoothstep(.5,.89,COLOR.r) * (bare ? 1. : 0.);
}
void fragment(){
    vec3 p=world*(bare?.79:.36);
    vec3 weights=pow(abs(norm),vec3(3.));
    weights/=max(.0001,dot(weights,vec3(1.)));
    vec3 tile=texture(grain,p.zy).rgb*weights.x+texture(grain,p.xz).rgb*weights.y+texture(grain,p.xy).rgb*weights.z;
    vec3 stone=tile*vec3(.46,.54,.57)*(1.+.24*local.y);
    float crevices=smoothstep(.32,.46,tile.g);
    float grass=smoothstep(.16,.98,norm.y)*(.22+crevices*.61);
    stone=mix(stone,vec3(.09,.153,.066),grass*(1.-ice));
    float snow=smoothstep(.21,.68,norm.y+tile.r*.57+local.y*.34-.211);
    stone=mix(stone,vec3(.612,.699,.791)*(.92+.35*tile),ice*snow);
    ALBEDO=stone;
    ROUGHNESS=.935;
}
