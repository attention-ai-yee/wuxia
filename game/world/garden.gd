class_name JYGarden
extends Node3D
## Batched branches, leaf cards, wayside herbs and grass.
const KIT = preload("res://assets/environment/outcrops.glb")
const GRANITE = preload("res://world/granite.gdshader")
const STEM = preload("res://world/trunk.gdshader")
const GRAIN = preload("res://assets/environment/outcrops_granite.jpg")
const BARK = preload("res://assets/environment/outcrops_bark.jpg")
const PATTERN = preload("res://world/garden.gdshader")
const WASH_LEAF = preload("res://ink/maple.png")
const WASH_PINE = preload("res://ink/pine.png")
const WASH_BAMBOO = preload("res://ink/bamboo.png")
const WASH_GRASS = preload("res://ink/grass.png")
const GRASS = preload("res://assets/textures/grass.png")
const MAPLE = preload("res://assets/textures/maple.png")
const PINE = preload("res://assets/textures/pine.png")
const BAMBOO = preload("res://assets/textures/bamboo.png")
var db: JYCatalog = preload("res://data/catalog.tres")
var rng := RandomNumberGenerator.new()
var batches: Dictionary = {}
var prototypes: Dictionary = {}
var trees: Array[Vector2] = []
var trunks: Array = []
var blocked: Callable


func randf2(x: float, y: float) -> float:
    return rng.randf_range(x, y)


func mat(c: Color) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.albedo_color = c
    m.vertex_color_use_as_albedo = true
    m.roughness = .92
    return m


func card(tex: Texture2D) -> ShaderMaterial:
    var m := ShaderMaterial.new()
    m.shader = PATTERN
    m.set_shader_parameter("pattern", tex)
    var ink_tex := (
        WASH_BAMBOO
        if tex == BAMBOO
        else WASH_PINE if tex == PINE else WASH_GRASS if tex == GRASS else WASH_LEAF
    )
    m.set_shader_parameter("brushed", ink_tex)
    m.set_shader_parameter("flex", .02 if tex == GRASS else .063)
    return m


func batch(kind: String, t: Transform3D, col: Color) -> void:
    var cell := Vector2i(floori(t.origin.x / 38.), floori(t.origin.z / 38.))
    var key := kind + str(cell)
    if not batches.has(key):
        batches[key] = {"kind": kind, "data": []}
    batches[key].data.append([t, col])


func branch(a: Vector3, b: Vector3, r: float) -> void:
    var diff := b - a
    var basis := Basis(Quaternion(Vector3.UP, diff.normalized())).scaled_local(
        Vector3(r, diff.length() * 1.147, r)
    )
    batch("branch", Transform3D(basis, (a + b) * .5), Color("583c32").darkened(randf2(.08, .37)))


func tree(p: Vector2, s: float, kind: String) -> void:
    trees.append(p)
    var a := db.point(p, -.39)
    if kind == "bamboo":
        for i in 6:
            var q := a + Vector3(randf2(-1, 1), 0, randf2(-1, 1))
            var d := Vector3(randf2(-.69, .69), randf2(4.8, 8.6) * s, randf2(-.54, .55))
            batch(
                "bamboo_trunk",
                Transform3D(
                    Basis(Quaternion(Vector3.UP, d.normalized())).scaled_local(
                        Vector3(.081, d.length(), .081)
                    ),
                    q + d * .5
                ),
                Color("758543")
            )
            for j in 5:
                var b := q + d * randf2(.6, 1.)
                var tip := b + Vector3(randf2(-.83, .83), .272, randf2(-.64, .64))
                branch(b, tip, .021)
                leaves(tip, 1.52, kind)
        return
    var phase := randf2(0, TAU)
    var axis := Vector3(cos(phase), 0, sin(phase))
    var last := a
    for j in 4:
        var q := a + (axis * .47 * sin(j * 1.8) + Vector3.UP * (j * 1.26 + 1.58)) * s
        branch(last, q, (.38 - j * .065) * s)
        last = q
        if j == 0:
            continue
        for k in 3:
            var yaw := phase + j * 2.4 + k * TAU / 3
            var ray := Vector3(cos(yaw), 0, sin(yaw))
            var elbow := q + (ray * (2.09 - .344 * j) + Vector3.UP * randf2(.4, 1.1)) * s
            var end := elbow + (ray * .75 + Vector3.UP * (.64 if kind != "pine" else .23)) * s
            branch(q, elbow, s * .116)
            branch(elbow, end, s * .064)
            for side in [-1, 1]:
                var tip := (
                    end
                    + (ray.rotated(Vector3.UP, float(side) * 1.47) * .56 + Vector3.UP * randf2(-.17, .46)) * s
                )
                branch(elbow, tip, s * .044)
                leaves(tip, s * (2.39 if kind != "pine" else 1.96), kind)
    leaves(last + Vector3.UP * s, 2.52 * s, kind)


func leaves(p: Vector3, s: float, kind: String) -> void:
    var name_ := kind if kind in ["pine", "bamboo"] else "maple"
    var c: Color = {
        "maple": Color("d94b1a"),
        "gold": Color("e7a232"),
        "peach": Color("fca6b6"),
        "pine": Color("2d5944"),
        "leaf": Color("709044"),
        "bamboo": Color("649040")
    }[kind]
    for j in 3:
        var a := randf2(0, TAU)
        var rot := (
            Basis(Vector3.UP, a) * Basis(Vector3.RIGHT, randf2(-.64, .54) + (-.8 if kind == "pine" else 0.))
        )
        batch(
            name_, Transform3D(rot.scaled_local(Vector3(s, s * .79, s)), p), c.lightened(randf2(-.18, .108))
        )


func path_dist(p: Vector2) -> float:
    var d := INF
    for line: PackedVector2Array in db.paths:
        for i in range(1, line.size()):
            var q := Geometry2D.get_closest_point_to_segment(p, line[i - 1], line[i])
            d = minf(d, q.distance_squared_to(p))
    return sqrt(d)


func build(land_free: Callable) -> void:
    blocked = land_free
    rng.seed = 442921
    var kit := KIT.instantiate()
    for desc in [["branch", "Twig"], ["bamboo_trunk", "BambooStem"], ["stone", "Boulder"]]:
        var source: MeshInstance3D = kit.find_child(desc[1], true, false)
        var mesh := source.mesh.duplicate() as ArrayMesh
        var shader := ShaderMaterial.new()
        if desc[0] == "stone":
            shader.shader = GRANITE
            shader.set_shader_parameter("grain", GRAIN)
            shader.set_shader_parameter("bare", true)
        else:
            shader.shader = STEM
            shader.set_shader_parameter("grain", BARK)
            shader.set_shader_parameter("bamboo", desc[0] == "bamboo_trunk")
        mesh.surface_set_material(0, shader)
        prototypes[desc[0]] = mesh
    for kind in ["Sedge", "Meadow"]:
        prototypes[kind] = kit.find_child(kind, true, false).mesh
    kit.free()
    for k in ["grass", "maple", "pine", "bamboo"]:
        var panel := QuadMesh.new()
        panel.material = card({"grass": GRASS, "maple": MAPLE, "pine": PINE, "bamboo": BAMBOO}[k])
        prototypes[k] = panel
    for item in [
        [-16, 51, "maple"],
        [-4.5, 45, "gold"],
        [-4.4, 31, "maple"],
        [-16, 21, "gold"],
        [-20, 16, "maple"],
        [10, 30, "gold"],
        [14, 19, "maple"],
        [47, 20, "maple"],
        [56, 32, "gold"],
        [88, 18, "maple"],
        [99, 37, "gold"],
        [-17, -28, "maple"],
        [-60, -116, "pine"],
        [-36, -118, "pine"],
        [77, -142, "pine"],
        [87, -132, "pine"],
        [-113, 104, "peach"],
        [-96, 104, "peach"],
        [-90, 114, "peach"],
        [-98, 122, "peach"],
        [-110, 117, "peach"],
        [-104, 114, "peach"],
        [-99, 15, "bamboo"],
        [-84, 15, "bamboo"],
        [-84, 1, "bamboo"]
    ]:
        tree(Vector2(item[0], item[1]), randf2(.96, 1.36), item[2])
    for i in 760:
        var p := Vector2(randf2(-180, 180), randf2(-180, 180))
        if db.height(p) < 1.17 or path_dist(p) < 4.72 or blocked.call(p, 2.12):
            continue
        var place := db.closest(p, db.places)
        if db.at(place).distance_to(p) < place.r + 3:
            continue
        var kind: String = (
            "pine"
            if p.y < -51
            else (
                "bamboo"
                if p.x < -56 and p.y < 40
                else "peach" if p.x < -52 and p.y > 64 else ["maple", "gold", "pine", "leaf", "leaf"][i % 5]
            )
        )
        tree(p, randf2(.688, 1.64), kind)
    for j in 53:
        var pt := Vector2(randf2(-115, -74), randf2(-5, 24))
        if path_dist(pt) > 3.5 and not blocked.call(pt, 1.8):
            tree(pt, randf2(.79, 1.29), "bamboo")
    for i in 30720:
        var p := Vector2(randf2(-180, 180), randf2(-180, 180))
        var d := path_dist(p)
        if d < 2.74 or db.height(p) < .28:
            continue
        var icy := p.x > 31 and p.y < -89
        if icy and i % 7 != 0:
            continue
        var origin := db.point(p)
        if i % 15 == 0 and d > 5 and not blocked.call(p, 1.8):
            var w := randf2(.18, 1.28)
            var b := Basis(Vector3.UP, randf2(0, TAU)).scaled_local(Vector3(w, w * .72, w * .93))
            batch(
                "stone",
                Transform3D(b, origin - Vector3.UP * .12),
                Color("8d877b") if not icy else Color("c4c6c9")
            )
        else:
            var size := randf2(.147, .55) * clampf(d * .16, .32, 1.0)
            if not icy and i % 3 == 0:
                var form := "Meadow" if i % 9 == 0 else "Sedge"
                var basis := Basis(Vector3.UP, p.x * 1.394).scaled_local(Vector3.ONE * size)
                batch(form, Transform3D(basis, origin), Color.WHITE)
            for a in 1 if not icy and i % 3 == 0 else 2:
                var b := Basis(Vector3.UP, a * 1.58 + sin(p.y)).scaled_local(Vector3(1.24, 1, 1) * size)
                batch(
                    "grass",
                    Transform3D(b, origin + Vector3.UP * (size * .4)),
                    Color("adbb68") if not icy else Color("d4e5f2")
                )
    for entry: Dictionary in batches.values():
        var node := MultiMeshInstance3D.new()
        var mm := MultiMesh.new()
        mm.transform_format = MultiMesh.TRANSFORM_3D
        mm.use_colors = true
        mm.mesh = prototypes[entry.kind]
        mm.instance_count = entry.data.size()
        for i in entry.data.size():
            mm.set_instance_transform(i, entry.data[i][0])
            mm.set_instance_color(i, entry.data[i][1].srgb_to_linear())
        node.multimesh = mm
        var center := mm.get_aabb().get_center()
        node.set_meta("center", center)
        node.set_meta(
            "far", 48. if entry.kind in ["Sedge", "Meadow"] else 75. if entry.kind == "grass" else 135.
        )
        if entry.kind in ["grass", "Sedge", "Meadow"]:
            node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        add_child(node)
    batches.clear()


func refresh(p: Vector3) -> void:
    for node in get_children():
        var at: Vector3 = node.get_meta("center")
        node.visible = at.distance_to(p) < float(node.get_meta("far"))
