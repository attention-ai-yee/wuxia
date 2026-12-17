class_name JYEffects
extends Node3D
## Trails sample the actual skinned grip and tip. Ground tell follows the combat clock.
const FLYING_WHITE = preload("res://ink/arc.gdshader")
const PAPER_GRAIN = preload("res://ink/xuan.png")
var paint_mode := 0
const BRUSH = preload("res://combat/brush.gdshader")
const ECHO = preload("res://combat/echo.gdshader")
const THREAT = preload("res://combat/threat.gdshader")
var db: JYCatalog = preload("res://data/catalog.tres")
var live: Array[Dictionary] = []
var tells: Dictionary = {}
var ribbons: Dictionary = {}
var clock := 0.
var spark_shape := SphereMesh.new()
var target_ring: MeshInstance3D
var restored := false


func _ready() -> void:
    physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    spark_shape.radial_segments = 5
    spark_shape.rings = 3
    spark_shape.height = 2
    spark_shape.radius = 1
    target_ring = piece(ring(.598, .638, TAU), dye(Color("ffd471"), .92))


func dye(col: Color, alpha := 1., additive := false) -> StandardMaterial3D:
    var m := StandardMaterial3D.new()
    m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    m.albedo_color = Color(col, alpha)
    m.cull_mode = BaseMaterial3D.CULL_DISABLED
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    m.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
    m.render_priority = 2
    if additive:
        m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
    return m


func piece(mesh: Mesh, material: Material, parent: Node3D = self) -> MeshInstance3D:
    var node := MeshInstance3D.new()
    node.mesh = mesh
    node.material_override = material
    node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    parent.add_child(node)
    return node


func ring(inner: float, outer: float, arc: float) -> ArrayMesh:
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    for i in 64:
        for q in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 0), Vector2(1, 1), Vector2(0, 1)]:
            var a: float = arc * ((float(i) + q.x) / 64. - .5)
            st.add_vertex(Vector3(sin(a), 0, -cos(a)) * lerpf(inner, outer, q.y))
    return st.commit()


func burst(at: Vector3, count: int, col: Color) -> void:
    var m := dye(col, .9, true)
    if paint_mode > 0:
        m.vertex_color_use_as_albedo = true
        m.albedo_color = Color.WHITE
        m.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
    var node := MultiMeshInstance3D.new()
    node.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = paint_mode > 0
    mm.mesh = spark_shape
    mm.instance_count = count
    node.multimesh = mm
    node.material_override = m
    add_child(node)
    node.position = at
    node.reset_physics_interpolation()
    var sparks: Array[Vector3] = []
    for i in count:
        var vel := (
            Vector3(randf_range(-1, 1), randf_range(-.48, 1.2), randf_range(-1, 1)).normalized()
            * randf_range(1.3, 7.4)
        )
        var scale_ := Vector3(.012, randf_range(.046, .172), .012) * (1.4 if i % 5 == 0 else .83)
        var basis_ := Basis(Quaternion(Vector3.UP, vel.normalized())).scaled_local(scale_)
        if paint_mode > 0:
            if i % 3 != 0:
                basis_ = basis_.scaled_local(Vector3(1.62, .54 if i % 2 else .96, 1.62))
            mm.set_instance_color(i, (Color("152829") if i % 3 else col.lightened(.16)).srgb_to_linear())
        mm.set_instance_transform(i, Transform3D(basis_, Vector3.ZERO))
        mm.reset_instance_physics_interpolation(i)
        sparks.append(vel)
    live.append({"type": "burst", "obj": node, "sparks": sparks, "mat": m, "duration": .34, "t": 0.})


func ink(e: JYAgent, distance: float) -> void:
    var full := e.state == "Ultimate" or e.nova
    var full_force := e.state in ["Heavy", "Finisher", "Pursuit"]
    var color := Color("ff7843") if e.kind else Color("ffcb58") if full or full_force else Color("87eeff")
    if e.state == "Pursuit":
        color = Color("5affc2")
    var tilt := .07 if full else .665 if full_force else -.451 if e.state == "Light2" else .316
    if e.state == "Light3":
        tilt = .057
    if e.state in ["Heavy", "Finisher"]:
        tilt = 1.027
    var dir := -1 if e.state in ["Light2", "Pursuit"] else 1
    var arc := TAU if full else 3.537 if e.state == "Light3" else 2.49 if full_force else 2.855
    var layer := Node3D.new()
    add_child(layer)
    layer.position = e.position + Vector3.UP * (1.07 if full else 1.128)
    layer.basis = Basis(Vector3.UP, -e.heading) * Basis(Vector3.BACK, tilt)
    var surface := SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
    for i in 81:
        var u := float(i) / 80.
        var a := arc * (.5 - u) * dir
        for v in [0., 1.]:
            var thickness := (.365 if not full else .132) * (1. if full else .19 + .81 * sin(u * PI))
            var r: float = distance * (.956 - thickness * (1. - v))
            var y: float = .094 * sin(PI * u * 4.) * (1. - v) if not full else .23 * sin(a * 6. + v)
            surface.set_uv(Vector2(u, v))
            surface.add_vertex(Vector3(r * sin(a), y, -r * cos(a)))
    var m := ShaderMaterial.new()
    m.shader = FLYING_WHITE if paint_mode > 0 else BRUSH
    if paint_mode > 0:
        m.set_shader_parameter("xuan", PAPER_GRAIN)
        color = Color("93351e") if e.kind else Color("101d20") if full_force or full else Color("164044")
        if paint_mode == 2 and not e.kind:
            color = Color("0c1111")
    m.set_shader_parameter("tint", color)
    m.set_shader_parameter("round_arc", full)
    piece(surface.commit(), m, layer)
    layer.scale = Vector3.ONE * .74
    live.append(
        {
            "type": "ink",
            "obj": layer,
            "mat": m,
            "duration": .381 if full else .263 if full_force else .194,
            "t": 0.,
            "dir": dir
        }
    )


func echo(actor: JYAgent, gold := false) -> void:
    # Snapshot only the rig, with no second animation tree or simulation.
    if DisplayServer.get_name() == "headless":
        return
    var image := JYAppearance.MODEL.instantiate()
    var pose: Skeleton3D = image.find_child("Skeleton3D", true, false)
    var source := actor.view.skeleton
    for i in source.get_bone_count():
        pose.set_bone_pose(i, source.get_bone_pose(i))
    var material := ShaderMaterial.new()
    material.shader = ECHO
    var tone := Color("ffce68") if gold else Color("56eada")
    material.set_shader_parameter("tint", tone)
    for part: MeshInstance3D in image.find_children("*", "MeshInstance3D", true, false):
        var key := str(part.name)
        if (
            not actor.view.parts[key].visible
            or key in ["Face", "FistL", "FistR", "Pendant", "Waistband", "LegL", "LegR"]
        ):
            part.hide()
            continue
        part.material_override = material
        part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(image)
    image.global_transform = actor.view.global_transform
    image.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    live.append({"type": "echo", "obj": image, "mat": material, "color": tone, "duration": .27, "t": 0.})


func warning(e: JYAgent) -> void:
    if tells.has(e):
        tells[e].root.queue_free()
    var m := ShaderMaterial.new()
    m.shader = THREAT
    m.set_shader_parameter("complete", e.nova)
    var root := piece(ImmediateMesh.new(), m)
    root.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    tells[e] = {"root": root, "pos": Vector2.INF, "yaw": 0., "duration": e.wind_time + e.wind_delay()}


func footprint(e: JYAgent, d: Dictionary, parry: float) -> void:
    var mesh: ImmediateMesh = d.root.mesh
    var mat: ShaderMaterial = d.root.material_override
    var remaining := e.impact_in()
    mat.set_shader_parameter("opportunity", remaining <= parry)
    mat.set_shader_parameter("progress", clampf(1. - remaining / d.duration, 0., 1.))
    if e.pos().distance_squared_to(d.pos) < .001 and absf(angle_difference(e.heading, d.yaw)) < .007:
        return
    d.pos = e.pos()
    d.yaw = e.heading
    mesh.clear_surfaces()
    var n := 56 if e.nova else 33
    var sections := 8 if e.nova else 5
    var arc := 2. * e.cone()
    # Terrain-projected polar strips, sharing radius and angle with covers().
    for j in sections:
        mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
        for i in n + 1:
            var u := float(i) / n
            var ray := db.forward(e.heading + (u - .5) * arc) * e.reach
            for m in 2:
                var v := float(j + m) / sections
                mesh.surface_set_uv(Vector2(u, v))
                mesh.surface_add_vertex(db.point(e.pos() + ray * v, .061))
        mesh.surface_end()


func feather_light() -> ArrayMesh:
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    # A long faceted dart of light with swept plumes. Its vertex colours shade
    # the core and let the tip dissolve without a solid, glowing crossbar.
    for side in [-1., 1.]:
        for plane in 2:
            var points := [
                Vector2(.0, -.96),
                Vector2(.041, -.728),
                Vector2(.035, .68),
                Vector2(.0, 1.131),
                Vector2(.0, -.23),
                Vector2(.0, .742),
                Vector2(.111, -.45),
                Vector2(.044, -.536),
                Vector2(.137, -.223)
            ]
            for t: int in [0, 1, 4, 4, 1, 2, 4, 2, 5, 5, 2, 3, 1, 6, 7, 6, 7, 8]:
                var a: Vector2 = points[t]
                var r: float = a.x * side
                var fade := .12 if t == 0 else .89 if t in [3, 4, 5] else .39 if t < 6 else .34
                st.set_color(Color(1., 1., 1., fade))
                st.add_vertex(Vector3(r, a.y, 0.) if plane == 0 else Vector3(0., a.y, r))
    return st.commit()


func blades(e: JYAgent) -> void:
    var root := Node3D.new()
    add_child(root)
    root.position = e.position
    var m := dye(Color("65e3e7"), .79, true)
    var shimmer := dye(Color("ffbc67"), .79, true)
    m.vertex_color_use_as_albedo = true
    shimmer.vertex_color_use_as_albedo = true
    var models: Array = []
    var feather := feather_light()
    for j in 18:
        var pivot := Node3D.new()
        root.add_child(pivot)
        pivot.rotation.y = j * TAU / 18.
        var ray := piece(feather, m if j % 3 else shimmer, pivot)
        models.append(ray)
    live.append(
        {
            "type": "blades",
            "obj": root,
            "models": models,
            "mat": m,
            "other": shimmer,
            "duration": .878,
            "t": 0.
        }
    )
    var k := dye(Color("d3fbef"), .76, true)
    for radius in [1.87, 1.98]:
        var disc := piece(ring(radius - .027, radius, TAU), k)
        disc.position = e.position + Vector3.UP * .118
        live.append({"type": "slash", "obj": disc, "mat": k, "duration": .47, "t": 0.})


func event(kind: String, e: JYAgent, amount: int) -> void:
    var pos := e.position + Vector3.UP * 1.09
    match kind:
        "critical", "strike", "wound", "parry", "block", "kill", "break":
            var hue := (
                Color("83ffff")
                if kind in ["parry", "block"]
                else Color("ff6036") if kind == "wound" else Color("ffcf72")
            )
            burst(pos, 17 if kind == "strike" else 29, hue)
        "slash":
            ink(e, amount * .01)
        "finisher", "pursuit":
            echo(e, kind == "finisher")
        "finish":
            burst(pos, 41, Color("ffba41"))
        "evade":
            echo(e)
            burst(pos, 11, Color("7fffd8"))
        "cue":
            burst(e.view.grip.global_position, 6, Color("ffd672"))
        "dodge", "jump":
            if kind == "jump" and e.jump_count == 1:
                return
            if kind == "dodge":
                echo(e)
            var m := dye(Color("7dedf2"), .65, true)
            var item := piece(ring(.71, .84, TAU), m)
            item.position = e.position + Vector3.UP * .087
            live.append({"type": "slash", "obj": item, "mat": m, "duration": .313, "t": 0.})
        "ultimate":
            blades(e)
        "wind":
            warning(e)


func tail(actor: JYAgent, dt: float) -> void:
    var fast := actor.arcing() and actor.phase() < .78 and actor.phase() > .12
    if not fast and not ribbons.has(actor):
        return
    if not ribbons.has(actor):
        ribbons[actor] = {
            "obj":
            piece(ImmediateMesh.new(), dye(Color("ffd995") if actor.kind else Color("96eafe"), .57, true)),
            "pts": []
        }
    var data: Dictionary = ribbons[actor]
    var pts: Array = data.pts
    if fast:
        pts.append([actor.view.grip.global_position, actor.view.tip.global_position, clock])
    while pts.size() and clock - pts.front()[2] > .116:
        pts.pop_front()
    var mesh: ImmediateMesh = data.obj.mesh
    mesh.clear_surfaces()
    if pts.size() > 2:
        mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
        for p in pts:
            var taper := clampf((clock - p[2]) / .116, 0., 1.)
            mesh.surface_add_vertex(p[0].lerp(p[1], .45 + .55 * taper))
            mesh.surface_add_vertex(p[1])
        mesh.surface_end()
    elif not fast:
        data.obj.queue_free()
        ribbons.erase(actor)


func clear() -> void:
    for d in tells.values():
        d.root.queue_free()
    for d in ribbons.values():
        d.obj.queue_free()
    tells.clear()
    ribbons.clear()
    target_ring.hide()
    for d in live:
        d.obj.queue_free()
    live.clear()


func tick(dt: float, duel: JYEncounter) -> void:
    clock += dt
    target_ring.visible = duel.target != null
    if duel.target:
        target_ring.position = duel.target.position + Vector3.UP * .072
    for e: JYAgent in tells.keys():
        var data: Dictionary = tells[e]
        if not is_instance_valid(e) or not is_finite(e.impact_in()):
            data.root.queue_free()
            tells.erase(e)
            continue
        footprint(e, data, duel.game.stats.parry)
    if not duel.freeze > 0:
        tail(duel.p, dt)
        for e in duel.enemies:
            tail(e, dt)
    for i in range(live.size() - 1, -1, -1):
        var d: Dictionary = live[i]
        d.t += dt
        var k: float = clampf(d.t / d.duration, 0, 1)
        if k >= 1:
            d.obj.queue_free()
            live.remove_at(i)
            continue
        var root: Node3D = d.obj
        if d.type == "ink":
            d.mat.set_shader_parameter("phase", k)
            root.scale = Vector3.ONE * (.74 + .41 * (1. - pow(1. - k, 3)))
            root.rotate_y(float(d.dir) * dt * 3.12)
            continue
        if d.type == "echo":
            d.mat.set_shader_parameter("tint", Color(d.color, pow(1. - k, 1.5) * .87))
            continue
        var mat: StandardMaterial3D = d.mat
        mat.albedo_color.a = (1. - k * k) * .81
        match d.type:
            "slash":
                root.scale = Vector3.ONE * (.65 + .48 * (1. - pow(1. - k, 3)))
                root.rotate_y(-dt * 3.7)
            "burst":
                var mm: MultiMesh = d.obj.multimesh
                for j in d.sparks.size():
                    var trans := mm.get_instance_transform(j)
                    trans.origin += d.sparks[j] * dt * (1. - k * .71)
                    d.sparks[j].y -= dt * 8.
                    mm.set_instance_transform(j, trans)
            "blades":
                var t := smoothstep(.324, .89, k)
                d.other.albedo_color.a = 1. - k * k
                root.rotation.y = 1.84 * sin(k * PI * .47)
                for j in d.models.size():
                    var sword: Node3D = d.models[j]
                    sword.position = Vector3(
                        0,
                        1.1 + 1.32 * sin(minf(k / .37, 1.) * PI * .5) - 1.94 * t + .197 * sin(j),
                        -1.34 - .65 * k - 5.28 * t
                    )
                    sword.rotation = Vector3(-.165 - .62 * k - t * 1.39, j * .27, .23 * (1. - t))
                    sword.scale = Vector3(1., .75 + .25 * sin(j), 1.) * minf(1, k * 5.) * (1. - t * .26)
