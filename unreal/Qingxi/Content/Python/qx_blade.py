"""Create a transient crescent from actual hand and sword-tip positions.

The runtime Blueprint owns a six-sample ring of world space positions. Old
points stay put during a dash or a turn. Only the mesh vertices at the end of
the graph are converted to component-local coordinates. No collision is made.
"""

import unreal as u
from qx_player import BASE, LIB, TOOLS, props

HISTORY = 6
MAT_PATH = BASE + "/Materials"
MAT_NAME = "M_PaleJadeStroke"
CURVES = {
    "Light1": (0.087, 0.351),
    "Light2": (0.099, 0.37),
    "Light3": (0.141, 0.50),
    "Parry": (0.039, 0.194),
    "Heavy": (0.248, 0.546),
    "Ultimate": (0.165, 1.087),
}

PIGMENT = """
float s = saturate(Coord.x);
float r = saturate(Coord.y);
float fleck = 0.02*sin(21.0*s);
float taper = 0.53 + (r - 0.53) / max(0.001,1.0 - s*s);
float brush = smoothstep(.01,.24,taper)*(1.-smoothstep(.7,.93,taper));
float edge = saturate(1.-abs(taper - 0.895 + fleck)*24.0);
float second = saturate(1.-abs(taper - 0.274 + fleck)*42.0);
float gold = saturate(1.-abs(taper - 0.06 - fleck)*44.0);
float wet = (.69 + .24*sin(52.*r + fleck*53. - s*7.)) * (1.-smoothstep(.21,.998,s));
float3 mist = lerp(float3(.002,.048,.063),float3(.074,.396,.419),taper);
float3 edgeTint = float3(.676,1.28,1.17) * (edge*1.46+second*.62) + float3(1.64,.71,.182) * gold;
"""


def material():
    path = MAT_PATH + "/" + MAT_NAME
    if LIB.does_asset_exist(path):
        return LIB.load_asset(path)
    m = TOOLS.create_asset(MAT_NAME, MAT_PATH, u.Material, u.MaterialFactoryNew())
    props(
        m,
        two_sided=True,
        blend_mode=u.BlendMode.BLEND_TRANSLUCENT,
        shading_model=u.MaterialShadingModel.MSM_UNLIT,
    )
    graph = u.MaterialEditingLibrary
    uv = graph.create_material_expression(m, u.MaterialExpressionTextureCoordinate, -791, 0)
    for y, code, kind, slot in [
        (
            -200,
            "return mist + edgeTint;",
            u.CustomMaterialOutputType.CMOT_FLOAT3,
            u.MaterialProperty.MP_EMISSIVE_COLOR,
        ),
        (
            142,
            "return saturate(brush*.39*wet + (.85*edge+.46*second+.72*gold)*(1.-s));",
            u.CustomMaterialOutputType.CMOT_FLOAT1,
            u.MaterialProperty.MP_OPACITY,
        ),
    ]:
        expr = graph.create_material_expression(m, u.MaterialExpressionCustom, -398, y)
        props(
            expr,
            description="Pale jade, dry brush edge",
            output_type=kind,
            code=PIGMENT + code,
            inputs=[props(u.CustomInput(), input_name="Coord")],
        )
        if not graph.connect_material_expressions(
            uv, "", expr, "Coord"
        ) or not graph.connect_material_property(expr, "", slot):
            raise RuntimeError("Sword surface connection failed")
    graph.recompile_material(m)
    if not LIB.save_loaded_asset(m, False):
        raise RuntimeError(path)
    return m


def vector_fields():
    return [f"{joint}{i}" for i in range(HISTORY) for joint in ("Hilt", "Point")]


def track(dsl):
    """Sync the emission windows to the playback rates of the demonstration sword art."""
    tick = "(event `self.ReceiveTick` (params (DeltaSeconds))"
    dsl = dsl.replace(tick, tick + "\n    (if (> (`self.CutSpan`) 0.0) (`self.LeaveInk`))")
    output = []
    for line in dsl.splitlines():
        if "PlaySlotAnimationAsDynamicMontage" in line:
            name = line.split("/Actions/A_")[1].split(".")[0]
            delay, span = CURVES.get(name, (0.0, 0.0))
            output.extend(
                [
                    "    (set `self.CutAge` " + str(-delay) + ")",
                    "    (set `self.CutSpan` " + str(span) + ")",
                    "    (set `self.Pigment` false)",
                    "    (`ProceduralMeshComponent.ClearAllMeshSections` :`self` (`self.InkStroke`))",
                ]
            )
        output.append(line)
    emit = [
        "(event `LeaveInk`",
        "(set `self.CutAge` (+ (`self.CutAge`) (`GameplayStatics.GetWorldDeltaSeconds`)))",
        "(if (>= (`self.CutAge`) (`self.CutSpan`))",
        "(`ProceduralMeshComponent.ClearAllMeshSections` :`self` (`self.InkStroke`))",
        "(set `self.CutSpan` 0.0)",
        "(elif (>= (`self.CutAge`) 0.0)",
        "(bind sword (`self.Mesh`))",
        '(bind tip (`SceneComponent.GetSocketLocation` :`self` sword :`InSocketName` "BladeTip"))',
        '(bind hand (`SceneComponent.GetSocketLocation` :`self` sword :`InSocketName` "Grip"))',
        "(bind inner (`KismetMathLibrary.VLerp` hand tip .647))",
        "(bind frame (`SceneComponent.K2_GetComponentToWorld` :`self` (`self.InkStroke`)))",
        "(if (not (`self.Pigment`))",
    ]
    for i in range(HISTORY):
        emit.extend([f"(set `self.Hilt{i}` inner)", f"(set `self.Point{i}` tip)"])
    emit.append("(set `self.Pigment` true))")
    verts = []
    tris = []
    tex = []
    for j in range(HISTORY + 1):
        for col, stem in enumerate(["Hilt", "Point"]):
            v = ["inner", "tip"][col] if j == 0 else f"(`self.{stem}{j-1}`)"
            verts.append(f"(`KismetMathLibrary.InverseTransformLocation` frame {v})")
            tex.append(f"(`KismetMathLibrary.MakeVector2D` {j/HISTORY:.5f} {float(col)})")
        if j:
            a = j * 2
            tris += [a - 2, a - 1, a, a - 1, a + 1, a]
    emit += [
        "(`ProceduralMeshComponent.CreateMeshSection_LinearColor`",
        ":`self` (`self.InkStroke`) :`SectionIndex` 0",
        ":`Vertices` (`|MakeArray` " + " ".join(verts) + ")",
        ":`UV0` (`|MakeArray` " + " ".join(tex) + ")",
        ":`Triangles` (`|MakeArray` " + " ".join(map(str, tris)) + ") :`bCreateCollision` false)",
    ]
    for j in range(HISTORY - 1, 0, -1):
        emit.extend([f"(set `self.{name}{j}` (`self.{name}{j-1}`))" for name in ("Hilt", "Point")])
    emit.extend(["(set `self.Hilt0` inner)", "(set `self.Point0` tip))))"])
    return "\n".join(output + emit)
