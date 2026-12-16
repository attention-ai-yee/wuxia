shader_type spatial;
render_mode blend_add, unshaded, depth_draw_never, cull_back, shadows_disabled;
uniform vec4 tint: source_color = vec4(.36,.85,.96,.74);

void fragment() {
    float rim = pow(1.0 - max(dot(NORMAL, VIEW), 0.), 2.);
    ALBEDO = tint.rgb;
    ALPHA = (.105 + rim*.79)*tint.a;
}
