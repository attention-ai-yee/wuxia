shader_type spatial;
render_mode unshaded,cull_disabled,blend_mix,depth_draw_never,shadows_disabled,fog_disabled;
uniform vec4 tint: source_color = vec4(.1,.17,.2,1.);
uniform float phase:hint_range(0.,1.)=0.;
uniform bool round_arc=false;
uniform sampler2D xuan: repeat_enable, filter_linear_mipmap;
global uniform float jy_evening;
void fragment(){
    vec2 p=UV;
    float k=1.-phase;
    float fold=round_arc ? 1. : pow(max(0.,sin(p.x*3.141593)),.74);
    vec3 wet=texture(xuan,vec2(p.x*1.97,p.y*.54)).rgb-.5;
    float jitter=wet.b*.042+wet.g*.071+wet.r*.055;
    float y=p.y+jitter+.073*sin(p.x*6.28);
    float grain=texture(xuan,vec2(p.x*.57,y*.293+phase*.021)).b;
    float width=(.18+.43*grain)*fold*(.42+.57*k);
    float edge=smoothstep(.8-width-.019,.84-width,y)*(1.-smoothstep(.803,.842,y));
    float alive=1.-smoothstep(.05,.999,phase);
    float side=smoothstep(.0,.278,abs(y-.825));
    float hair=pow(.5+.5*cos(115.*y+1.9*sin(27.*p.x)+wet.g*8.2),9.);
    float dry=clamp(.255+grain*1.08-.23*phase,0.,1.);
    float pen=1.-smoothstep(.012,.043,abs(y-.819));
    float rim=1.-smoothstep(.0,.017,abs(y-.882-.032*sin(p.x*5.)));
    float chips=step(.662,grain)*(1.-smoothstep(.165,.5,abs(y-.68)));
    vec3 c=mix(tint.rgb, vec3(.081,.232,.248),.22*jy_evening);
    ALBEDO=mix(c,vec3(1.264,1.19,.936),clamp(pen+rim*.52,0.,1.));
    float body=(edge*dry+.458*pen+.149*chips+.28*hair*(1.-side)+.42*rim);
    ALPHA=clamp(body,0.,.96)*smoothstep(.0,.383,fold)*alive;
}
