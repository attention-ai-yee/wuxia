class_name JYEffects
extends Node3D
## Trails sample the actual skinned grip and tip. Ground tell follows the combat clock.
var db: JYCatalog = preload("res://data/catalog.tres")
var live: Array[Dictionary] = []
var tells: Dictionary = {}
var ribbons: Dictionary = {}
var clock := 0.
var spark_shape := SphereMesh.new()
var target_ring: MeshInstance3D
var restored := false


func _ready() -> void:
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
    var node := Node3D.new()
    add_child(node)
    node.position = at
    var sparks: Array = []
    for i in count:
        var p := piece(spark_shape, m, node)
        var vel := (
            Vector3(randf_range(-1, 1), randf_range(-.51, 1.4), randf_range(-1, 1)).normalized()
            * randf_range(1.85, 8.)
        )
        p.basis = Basis(Quaternion(Vector3.UP, vel.normalized())).scaled_local(
            Vector3(.014, randf_range(.061, .176), .014)
        )
        sparks.append({"p": p, "v": vel})
    live.append({"type": "burst", "obj": node, "sparks": sparks, "mat": m, "duration": .39, "t": 0.})


func blades(e: JYAgent) -> void:
    var root := Node3D.new()
    add_child(root)
    root.position = e.position
    var m := dye(Color("9cffff"), .84, true)
    var shimmer := dye(Color("ffdd8b"), .81, true)
    var models: Array = []
    var wing := PrismMesh.new()
    wing.size = Vector3(.074, 1.83, .046)
    var hilt := BoxMesh.new()
    hilt.size = Vector3(.313, .05, .051)
    for j in 20:
        var pivot := Node3D.new()
        root.add_child(pivot)
        pivot.rotation.y = j * TAU / 20.
        var sword := piece(wing, m if j % 3 else shimmer, pivot)
        piece(hilt, shimmer, sword).position.y = -.65
        models.append(sword)
    live.append(
        {
            "type": "blades",
            "obj": root,
            "models": models,
            "mat": m,
            "other": shimmer,
            "duration": .82,
            "t": 0.
        }
    )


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
            var full := e.state == "Ultimate" or e.nova
            var power := e.state == "Heavy"
            var c := Color("ff6736") if e.kind else Color("ffd76e") if full or power else Color("a1ecff")
            var m := dye(c, .78, true)
            var radius := amount * .01
            var root := Node3D.new()
            add_child(root)
            root.position = pos
            for j in 3:
                var r := radius * (.83 + j * .05)
                piece(ring(r - .016 - j * .014, r, TAU if full else 2.46 - .118 * j), m, root).position.y = (
                    .038 * j
                )
            root.rotation.y = -e.heading
            root.rotation.z = .016 if full else .788 if power else -.238 if e.combo == 1 else .27
            root.scale = Vector3.ONE * .659
            live.append({"type": "slash", "obj": root, "mat": m, "duration": .37 if full else .213, "t": 0.})
        "dodge", "jump":
            var m := dye(Color("7dedf2"), .65, true)
            var item := piece(ring(.71, .84, TAU), m)
            item.position = e.position + Vector3.UP * .087
            live.append({"type": "slash", "obj": item, "mat": m, "duration": .313, "t": 0.})
        "ultimate":
            blades(e)
        "wind":
            var root := Node3D.new()
            add_child(root)
            var a := TAU if e.nova else 2.79
            var zone := piece(ring(.11, 1.0, a), dye(Color("ce371b"), .21), root)
            var edge := piece(ring(.972, 1., a), dye(Color("ff622f"), .9), root)
            var warning := piece(ring(.93, 1., a), dye(Color("ffd769"), .74), root)
            tells[e] = {"root": root, "edge": edge, "mark": warning, "zone": zone}


func tail(actor: JYAgent, dt: float) -> void:
    var fast := actor.state.begins_with("Light") or actor.state in ["Heavy", "Ultimate"]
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
            mesh.surface_add_vertex(p[0].lerp(p[1], .34))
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


func tick(dt: float, duel: JYEncounter) -> void:
    clock += dt
    target_ring.visible = duel.target != null
    if duel.target:
        target_ring.position = duel.target.position + Vector3.UP * .072
    for e: JYAgent in tells.keys():
        var data: Dictionary = tells[e]
        if not is_instance_valid(e) or e.state != "Wind":
            data.root.queue_free()
            tells.erase(e)
            continue
        var k := e.phase()
        var root: Node3D = data.root
        root.position = e.position + Vector3.UP * .091
        root.rotation.y = -e.heading
        root.scale = Vector3.ONE * e.reach
        data.mark.scale = Vector3.ONE * (.11 + k * .89)
        data.edge.material_override.albedo_color = Color("ffe496") if k > .74 else Color("ff4b18")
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
        var mat: StandardMaterial3D = d.mat
        var root: Node3D = d.obj
        mat.albedo_color.a = (1. - k * k) * .81
        match d.type:
            "slash":
                root.scale = Vector3.ONE * (.65 + .48 * (1. - pow(1. - k, 3)))
                root.rotate_y(-dt * 3.7)
            "burst":
                for particle in d.sparks:
                    particle.p.position += particle.v * dt * (1 - k * .71)
                    particle.v.y -= dt * 8.
            "blades":
                var t := clampf((k - .37) * 2.22, 0, 1)
                d.other.albedo_color.a = 1. - k * k
                root.rotation.y = 1.6 * k
                for j in d.models.size():
                    var sword: Node3D = d.models[j]
                    sword.position = Vector3(
                        0,
                        1.4 + 1.72 * sin(minf(k / .37, 1.) * PI * .5) - 2. * t + .164 * sin(j),
                        -1.4 - k - 5.26 * t
                    )
                    sword.rotation.x = -.135 - .36 * k - t * 1.81
                    sword.scale = Vector3.ONE * minf(1, k * 5.) * (1. - t * .51)
