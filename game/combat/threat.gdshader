shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;

global uniform float jy_ink;
uniform float progress: hint_range(0.0,1.0) = 0.0;
uniform bool opportunity = false;
uniform bool complete = false;

void fragment() {
    float r = UV.y;
    float w = max(fwidth(r), .0035);
    float wave = max(.04, progress);
    float leading = 1.0 - smoothstep(.006, .009 + w, abs(r - wave));
    float outer = smoothstep(.978 - w, .986, r);
    float sides = complete ? 0.0 : 1.0 - smoothstep(.003,.007, min(UV.x,1.0-UV.x));
    float inner = 1.0 - smoothstep(.0015,.003+w, abs(r-.949));
    float turn = fract(UV.x * (complete ? 96.0 : 48.0));
    float ticks = smoothstep(.9,.925,r) * step(r,.958) * step(.87,turn);
    float line = max(max(outer, .36*inner), max(ticks*.7, sides));
    vec3 lacquer = vec3(.9,.065,.018);
    vec3 warm = vec3(1.,.61,.085);
    vec3 edge = opportunity ? vec3(1.47,.91,.24) : lacquer;
    vec3 tint = mix(lacquer, edge, smoothstep(.12,.98,r));
    ALBEDO = mix(tint,warm,leading);
    ALBEDO = mix(ALBEDO,edge,line);
    float a = (.12 + .045*r + .1*step(r,wave) + leading*.57 + line*.79) * smoothstep(0.,.158,r);
    if(jy_ink>.5) {
        float border = max(smoothstep(.949-w,.971,r)*(1.-smoothstep(.974,.988,r)),
             (1.-smoothstep(.012,.022+w,abs(r-wave)))*(1.-leading));
        ALBEDO=mix(ALBEDO,vec3(.125,.052,.014),border*.97);
        ALBEDO=mix(ALBEDO,opportunity?vec3(1.42,.627,.032):vec3(.91,.04,.009),max(outer,leading));
        a=max(a,max(outer,border)*.91+leading*.18);
    }
    ALPHA=clamp(a,0.,1.);
}
