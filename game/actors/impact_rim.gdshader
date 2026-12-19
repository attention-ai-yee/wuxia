shader_type spatial;
render_mode unshaded, blend_add, cull_back, depth_draw_never, shadows_disabled, fog_disabled;
uniform vec4 tint:source_color=vec4(1.,.62,.35,1.);
uniform float amount=0.;
uniform vec3 origin=vec3(0.);
uniform vec3 swipe=vec3(.25,1.,.0);
varying vec3 point;
void vertex(){
    point=(MODEL_MATRIX*vec4(VERTEX,1.)).xyz;
}
void fragment(){
    float rim=pow(1.-clamp(dot(NORMAL,VIEW),0.,1.),2.9);
    float cut=abs(dot(point-origin,swipe)-.32*(1.-amount));
    float plane=1.-smoothstep(.003,.158,cut);
    float fade=1.-smoothstep(.58,1.4,length(point-origin));
    ALBEDO=tint.rgb*(1.+1.8*plane);
    ALPHA=amount*fade*(.054+.67*rim+.32*plane);
}
