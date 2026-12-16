shader_type spatial;
render_mode blend_add, unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

uniform vec4 tint: source_color = vec4(.31,.93,1.,1.);
uniform float phase: hint_range(0.,1.) = .0;
uniform bool round_arc = false;

void fragment(){
    float t = UV.x;
    float page = UV.y;
    float fold = pow(max(.0,sin(3.141592*t)),.57);
    float grit = sin(63.0*t+page*76.0)*.016+sin(42.0*page-8.0*t)*.029;
    float v = page + grit*(1.0-page);
    float core = 1. - smoothstep(.01,.055,abs(v-.821));
    float ink = pow(max(.0,v+.01),2.4) * (1.-smoothstep(.82,.855,v));
    float streaks = pow(max(.0,cos(54.*v+1.7*sin(11.*t)+2.*sin(18.*t-4.*v))),12.);
    float filament = 1.-smoothstep(.003,.018,abs(v-.934+.044*sin(t*6.28)));
    float tip = round_arc ? 1. : smoothstep(.0,.18,t) * (1.-smoothstep(.64+phase*.26,1.,t));
    float end = 1.-smoothstep(.02,.99,phase);
    ALBEDO = mix(tint.rgb,vec3(1.),core*.76);
    ALPHA = min(1.,(core+.73*ink+.3*streaks+.8*filament)*tip*end*tint.a);
}
