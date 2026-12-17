shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled;

global uniform float jy_ink;
global uniform float jy_evening;
uniform sampler2D scroll : filter_linear_mipmap, repeat_enable;
uniform sampler2D scene_color : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D scene_depth : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D xuan : filter_linear_mipmap, repeat_enable;
uniform bool portrait = false;
uniform float wash_strength = 1.0;
uniform float stroke_strength = 1.0;

void vertex() {
    POSITION = vec4(VERTEX.xy,1.,1.);
}
float y_of(vec3 c){
    return dot(c,vec3(.28,.593,.127));
}
float value(vec3 c){
    float light=max(y_of(c),.0);
    return sqrt(light/(.495+light));
}
float coat(float x){
    return floor(x)+smoothstep(.12,.88,fract(x));
}
vec3 pigment(float f,float night,float gray){
    vec3 pine=mix(vec3(.009,.018,.022), vec3(.008,.01,.009),gray);
    vec3 slate=mix(vec3(.109,.153,.156),vec3(.076,.080,.071),gray);
    vec3 rice=mix(vec3(1.051,1.026,.927),vec3(1.23,1.19,1.06),gray);
    pine=mix(pine,vec3(.004,.009,.017),night);
    slate=mix(slate,vec3(.056,.113,.166),night);
    rice=mix(rice,vec3(.406,.573,.681),night);
    vec3 half_ink=mix(pine,slate,pow(clamp(f*2.12,0.,1.),1.82));
    return mix(half_ink,rice,pow(clamp((f-.47)/.53,.0,1.),1.65));
}
void fragment(){
    vec2 uv = SCREEN_UV;
    vec2 pixel=1./VIEWPORT_SIZE;
    float g=smoothstep(1.,2.,jy_ink);
    float night=jy_evening;
    float depth=textureLod(scene_depth,uv,0.).r;
    vec4 vp=INV_PROJECTION_MATRIX*vec4(uv*2.-1.,depth,1.);
    float dist=-vp.z/max(vp.w,.000000001);
    float far_mask=smoothstep(9.,69.,dist);
    float sky=1.-step(.0000001,depth);
    vec2 paper=FRAGCOORD.xy/1024.;
    vec3 grain=texture(xuan,paper).rgb-.5;
    float fiber=grain.r;
    float pool=grain.g;
    float scratch=grain.b;
    vec3 src=textureLod(scene_color,uv,0.).rgb;
    vec2 dx=vec2(pixel.x,0.)*(1.24+pool*1.36);
    vec2 dy=vec2(0.,pixel.y)*(1.28+pool*1.36);
    float k=clamp(VIEWPORT_SIZE.y/960.,.76,1.82);
    dx*=k;dy*=k;
    vec3 wide=textureLod(scene_color,uv,1.75).rgb;
    float lum=value(src);
    float field=value(wide);
    float range_weight=smoothstep(.0,.18,abs(lum-field));
    // Break up broad flat tones while keeping faces and embroidery distinct.
    float q=mix(lum,field,(.34+far_mask*.24)*(1.-range_weight*.87));
    q+=pool*(.072+.063*g)+scratch*.018;
    float shade=smoothstep(.078, .961-.042*g,q*(1.+.296*night));
    shade=mix(shade,coat(shade*5.)*.2,.24+.19*g);
    float contrast=(src.r-max(src.g,src.b))/(src.r+.008);
    float vermilion=smoothstep(.533,.839,contrast)*(1.-smoothstep(.082,.19,(src.g-src.b)/(src.r+.005)));
    float red=vermilion*smoothstep(.043,.157,src.r);
    float burnt=smoothstep(.09,.34,src.r-src.g)*smoothstep(.07,.27,src.g-src.b);
    float green=smoothstep(.016,.125,src.g-src.r*.85);
    float cool=smoothstep(.009,.142,src.b-src.r);
    float near_subject=1.-smoothstep(6.,11.,dist);
    float skin=smoothstep(.08,.42,src.r)*smoothstep(.018,.149,src.r-src.b)
        *(1.-smoothstep(.53,.88,(src.r-src.g)/(src.r+.003)))*near_subject;
    float lantern=smoothstep(1.22,2.91,src.r)*smoothstep(.214,.52,(src.r-src.b)/(src.r+.004));
    // Adaptive black and white. Opaque silhouettes keep their dark side.
    float l=value(textureLod(scene_color,uv-dx,0.).rgb);
    float r=value(textureLod(scene_color,uv+dx,0.).rgb);
    float u=value(textureLod(scene_color,uv-dy,0.).rgb);
    float d=value(textureLod(scene_color,uv+dy,0.).rgb);
    float mean=(l+r+u+d)*.25;
    float high=max(max(l,r),max(u,d));
    float ridge=clamp((high-lum-.012)*1.94+(mean-lum)*2.2,0.,1.);
    float zn=1./max(.0000001,depth);
    vec4 zs=vec4(textureLod(scene_depth,uv+dx,0.).r,textureLod(scene_depth,uv-dx,0.).r,
                 textureLod(scene_depth,uv+dy,0.).r,textureLod(scene_depth,uv-dy,0.).r);
    float gap=1.-min(min(zs.x,zs.y),min(zs.z,zs.w))*zn;
    float silhouette=smoothstep(.047,.25,gap)*(1.-sky);
    float outline=max(ridge*.69,silhouette*.68);
    outline*=clamp(.83+scratch*.65+pool*.4,.49,1.3);
    outline*=stroke_strength*(1.-.74*far_mask);
    float feather=clamp((field-lum)*.45,-.056,.121);
    shade=clamp(shade-feather*.48,.0,1.);
    vec3 ink=pigment(shade,night,g);
    float softened=1.-g;
    float body=mix(.066,.21,green+cool*.16);
    ink=mix(ink,src*vec3(.754,.806,.744),softened*body*(1.-sky));
    ink*=mix(vec3(.969,1.025,1.0),vec3(1.028,.994,.931),g);
    vec3 tint=src/(.12+y_of(src))*.91;
    ink*=mix(vec3(1.),clamp(tint,vec3(.39),vec3(1.67)),vec3((.464+.194*green+.152*cool)*(1.-.972*g)));
    ink=mix(ink,vec3(.53,.347,.17)*(.16+1.19*shade),burnt*.41*(1.-g)*(.52+.48*near_subject)*(1.-skin*.77));
    ink=mix(ink,src*vec3(1.04,.911,.824),min(.70,skin*(.46+.33*float(portrait)))*(1.-.62*g));
    // Protect cinnabar in silk and lanterns. Keep highlights inside the fibre.
    vec3 seal=vec3(.844,.04,.023)*(.087+.89*src.r)+.091*src;
    ink=mix(ink,seal,red*(.918+.082*g));
    ink=mix(ink,src*(.84+.23*night),lantern*.81);
    // Dry edge over a softer pool of colour. The white slivers along the
    // lighter side of a stroke survive in the high-contrast study.
    float spread=clamp((field-lum)*3.4,0.,1.)*(.69+pool+scratch*.34);
    float bristle=smoothstep(.094,.283,scratch+.37*pool);
    ink*=1.-.21*spread;
    ink+=bristle*.055*range_weight*max(ink,vec3(.072))*(.7+g);
    ink=mix(ink,vec3(.007,.013,.018),clamp(outline*(.67+.23*g),0.,.87));
    // Depth-dependent atmospheric perspective. Subtle edge bloom, no animated noise.
    float fog=smoothstep(10.,95.+16.*float(portrait),dist);
    fog=(.76+.117*g)*pow(fog,.821)+.044*smoothstep(8.,29.,dist);
    fog+=pool*.14*far_mask+scratch*.021;
    fog=clamp(fog,0.,.94)*(1.-sky)*wash_strength*(1.-.31*night);
    vec3 veil=mix(vec3(.779,.813,.751),vec3(.142,.222,.31),night);
    ink=mix(ink,veil,clamp(fog,0.,.99));
    ink=mix(ink,src,sky);
    vec3 ray=normalize(mat3(INV_VIEW_MATRIX)*vp.xyz);
    float far_blend=smoothstep(72.,142.,dist);
    if(far_blend>.0001){
        float angle=atan(ray.x,-ray.z)*.159154943+.225;
        vec2 scroll_uv=vec2(angle,clamp(.823-1.723*ray.y,.002,.998));
        float relief=textureLod(scroll,scroll_uv,.514).r;
        vec3 mist_tone=mix(vec3(.994,.987,.899),vec3(.164,.238,.297),night);
        vec3 cliff_tone=mix(vec3(.042,.123,.132),vec3(.015,.024,.023),g);
        cliff_tone=mix(cliff_tone,vec3(.009,.024,.052),night);
        float relief_weight=clamp(pow(relief,.736)*1.11,0.,1.);
        vec3 scroll_c=mix(mist_tone,cliff_tone,relief_weight);
        float solar=sky*smoothstep(.22,.55,src.r-src.g);
        float sky_amount=mix(1.,.807-.643*smoothstep(.218,.496,ray.y),sky);
        ink=mix(ink,scroll_c,far_blend*sky_amount*(1.-solar));
    }
    float vignette=dot(uv-.5,uv-.5);
    ink*=1.-vignette*.191;
    ink*=1.+.203*fiber+.108*pool+.043*scratch;
    ink+=max(.0,grain.r)*.009;
    ALBEDO=max(vec3(.0),ink);
    ALPHA=1.;
}
