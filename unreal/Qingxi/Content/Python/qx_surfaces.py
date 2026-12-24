"""Small material graphs shared by the river, canopy, masonry and wooden beams."""

# Normal of four travelling sinusoids. Mesh UVs repeat every six metres.
# The gradient rather than the waves' height is used to perturb reflections.
WATER = """
float2 a = UV0 * 6.2831853;
float p = dot(a, float2(0.68, 5.28)) - Phase * 1.53;
float q = dot(a, float2(-1.34, 10.2)) + Phase * 1.92;
float r = dot(a, float2(3.95, 18.1)) - Phase * 2.58 + sin(q)*0.47;
float s = dot(a, float2(-4.5, 26.43)) - Phase * 2.33 + cos(p)*0.75;
float2 n = cos(p)*float2(0.009,0.034) + sin(q)*float2(-0.006,0.026)
         + sin(r)*float2(0.012,0.019) + cos(s)*float2(-0.009,0.018);
return normalize(float3(n * Strength, 1.0));
"""

# Wind is coherent at branch scale. The sine envelope pins fallen leaves and
# the tips of the grass close to the terrain. All offsets are centimetres.
WIND = """
float3 p = P * 0.01;
float gate = saturate((p.z - 0.21) / 2.14);
float a = 1.62*Phase + dot(p.xy, float2(1.22,0.31));
float b = 3.87*Phase + dot(p, float3(2.7,0.63,1.042));
float gust = 1.18 + 0.54*sin(0.63*Phase - p.x*0.37);
return float3(gust*sin(a)+0.29*cos(b), 0.26*cos(a)-0.16*sin(b), 0.26*sin(b))
        * (gate * Strength);
"""

# Reconstruct small local slopes from the albedo gradients. The inverse of
# the screen-to-UV Jacobian makes the pattern rotate with the surface.
# Avoid aliasing on silhouettes, at UV discontinuities and in distant mips.
GRAIN = """
float value = dot(PatternRGB, float3(0.22,0.61,0.17));
float2 sx = ddx(UV0), sy = ddy(UV0);
float d = sx.x * sy.y - sx.y * sy.x;
float2 dc = float2(ddx(value), ddy(value));
float2 slope = float2(dc.x*sy.y-dc.y*sx.y, dc.y*sx.x-dc.x*sy.x);
slope *= d / max(d*d, 1.e-15);
float falloff = saturate(1.0 - max(length(sx),length(sy))*30.0);
return normalize(float3(-clamp(slope*Strength,-0.24,0.24)*falloff,1.));
"""


MOTES = """
float3 p = P*0.01;
float seed = dot(p, float3(2.478,1.094,2.003));
float a = Phase*(1.1 + .327*cos(seed)) + seed;
return Strength * float3(sin(a)+.3*sin(1.49*a),.71*cos(a*.847),.39*sin(a*.856)+.13*cos(1.977*a));
"""


def style(label, spec):
    if label.startswith("Summer"):
        return "Specks", 21.0
    if label in ("JadeCurrent", "Shallows"):
        return "River", 0.89 if label == "JadeCurrent" else 0.63
    if label.startswith(("JadeLeaf", "Maple")):
        return "Leaves", 2.34 if label.startswith("JadeLeaf") else 1.42
    maps = {
        "paving.jpg": 0.0056,
        "bark.jpg": 0.0121,
        "cedar.jpg": 0.0074,
        "rattan.jpg": 0.0041,
        "slate.jpg": 0.0068,
        "stucco.jpg": 0.0032,
        "damask.jpg": 0.0017,
        "mantle.jpg": 0.0016,
        "patina.jpg": 0.0022,
    }
    if spec.get("texture") in maps:
        return "Relief", maps[spec["texture"]]
    return "", 0.0


def detail(u, mat, expression, strength, output, variant, sampler):
    mode = {"Relief": GRAIN, "Leaves": WIND, "River": WATER, "Specks": MOTES}
    incoming = {}
    if variant in ("Leaves", "Specks"):
        incoming["P"] = expression(u.MaterialExpressionWorldPosition, -1040, 718)
    else:
        incoming["UV0"] = expression(u.MaterialExpressionTextureCoordinate, -1040, 718)
    if variant == "Relief":
        incoming["PatternRGB"] = sampler
    else:
        incoming["Phase"] = expression(u.MaterialExpressionTime, -1040, 903)
    incoming["Strength"] = strength
    pins = []
    for name in incoming:
        item = u.CustomInput()
        item.set_editor_property("input_name", name)
        pins.append(item)
    custom = expression(u.MaterialExpressionCustom, -546, 716)
    custom.set_editor_property("description", "Qingxi " + variant)
    custom.set_editor_property("code", mode[variant])
    custom.set_editor_property("output_type", u.CustomMaterialOutputType.CMOT_FLOAT3)
    custom.set_editor_property("inputs", pins)
    for name, source in incoming.items():
        if not mat.connect_material_expressions(source, "", custom, name):
            raise RuntimeError(f"Cannot connect {variant} input {name}")
    prop = u.MaterialProperty
    output(custom, prop.MP_WORLD_POSITION_OFFSET if variant in ("Leaves", "Specks") else prop.MP_NORMAL)
