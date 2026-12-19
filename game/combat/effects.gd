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
const Stroke = preload("res://combat/brushwork.gd")
const Fan = preload("res://combat/sword_fan.gd")
const EDGE = preload("res://combat/edge.gdshader")
var strokes := Stroke.new()
var contacts: Array[Dictionary] = []
var target_ring: MeshInstance3D


func _ready() -> void:
    physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    add_child(strokes)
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


func contact(source: JYAgent, victim: JYAgent, result: String, side: float) -> void:
    contacts.append({"source": source, "victim": victim, "result": result, "side": side})


func resolve_contact(record: Dictionary) -> void:
    if not is_instance_valid(record.source) or not is_instance_valid(record.victim):
        return
    var a: JYAgent = record.source
    var b: JYAgent = record.victim
    var action: String = record.result
    var center := b.position + Vector3.UP * 1.14
    var dir := b.position - a.position
    dir.y = 0.
    if dir.length_squared() < .01:
        dir = Vector3(a.face_dir().x, 0., a.face_dir().y)
    dir = dir.normalized()
    # Read the sampled blades after this physics frame has posed both rigs.
    var grip := a.view.grip.global_position
    var tip := a.view.tip.global_position
    var at := center - dir * .195
    if action in ["Parry", "Guard"]:
        var stopped := b if action == "Parry" else a
        for cut in live:
            if cut.type == "ink" and cut.source == stopped.get_instance_id():
                cut.t = cut.duration * .6
        var blades := Geometry3D.get_closest_points_between_segments(
            grip, tip, b.view.grip.global_position, b.view.tip.global_position
        )
        var middle := center - dir * minf(.776, a.position.distance_to(b.position) * .48)
        at = middle + ((blades[0] + blades[1]) * .5 - middle).limit_length(.484)
    elif action == "Evade":
        at = center - dir * .424
    elif action != "Ultimate":
        var closest := Geometry3D.get_closest_point_to_segment(center, grip, tip)
        at += (closest - at).limit_length(.253)
    strokes.contact(at, dir, b.position, action, record.side)


func ink(e: JYAgent, distance: float) -> void:
    var full := e.state == "Ultimate" or e.nova
    var full_force := e.state in ["Heavy", "Finisher", "Pursuit"]
    if not full:
        distance = minf(distance, 2.54 if full_force else 2.34)
    else:
        distance = 5.37 if e.nova else 4.61
    var color := Color("ff7843") if e.kind else Color("ffcb58") if full or full_force else Color("87eeff")
    if e.state == "Pursuit":
        color = Color("5affc2")
    var tilt := .07 if full else .665 if full_force else -.451 if e.state == "Light2" else .316
    if e.state == "Light3":
        tilt = .057
    if e.state in ["Heavy", "Finisher"]:
        tilt = -1.012 if e.state == "Finisher" else 1.16
    var dir := -1 if e.state in ["Light2", "Pursuit"] else 1
    var arc := TAU if full else 3.46 if e.state == "Light3" else 1.69 if full_force else 2.24
    var layer := Node3D.new()
    add_child(layer)
    layer.position = e.position + Vector3.UP * (1.07 if full else 1.128)
    if not full:
        var face := e.face_dir()
        layer.position += Vector3(face.x, 0., face.y) * .13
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
        m.set_shader_parameter(
            "edge_light", Stroke.RED if e.kind else Stroke.GOLD if full_force or full else strokes.style()
        )
        color = Color("93351e") if e.kind else Color("101d20") if full_force or full else Color("164044")
        if paint_mode == 2 and not e.kind:
            color = Color("0c1111")
    m.set_shader_parameter("tint", color)
    m.set_shader_parameter("round_arc", full)
    piece(surface.commit(), m, layer)
    layer.scale = Vector3.ONE * .87
    live.append(
        {
            "type": "ink",
            "source": e.get_instance_id(),
            "obj": layer,
            "mat": m,
            "duration": .372 if full else .276 if full_force else .212,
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


func blades(e: JYAgent, duel: JYEncounter) -> void:
    var fan := Fan.new()
    add_child(fan)
    fan.build(e, duel, strokes.style())
    strokes.ground(e.position, 3.35, strokes.style(), 3, .913, .96)
    live.append({"type": "blades", "obj": fan, "actor": e, "duration": e.duration, "t": 0.})


func event(kind: String, e: JYAgent, amount: int, duel: JYEncounter) -> void:
    var face := Vector3(e.face_dir().x, 0., e.face_dir().y)
    match kind:
        "break":
            strokes.ground(e.position, 1.84, Stroke.GOLD, 1, .52, .84)
            strokes.spray(e.position + Vector3.UP * .58, Vector3.UP * .3, Stroke.GOLD, 11, .67)
        "kill":
            strokes.steam(e.position, -face, 7)
        "charged":
            strokes.flare(e.view.tip.global_position, .94, Stroke.GOLD, 3, .74, .27)
        "charge":
            strokes.ground(e.position, 1.19, Stroke.GOLD, 1, .48, .74)
        "slash":
            ink(e, amount * .01)
        "finisher", "pursuit":
            echo(e, kind == "finisher")
        "finish":
            strokes.ground(e.position, 2.3, Stroke.GOLD, 1, .51, .78)
        "evade":
            echo(e)
            strokes.ground(e.position, 1.38, Stroke.JADE, 1, .39)
        "cue":
            var point := e.view.tip.global_position
            strokes.flare(point, .685, Stroke.GOLD, 3, .462, .225)
            strokes.spray(point, Vector3.UP, Stroke.GOLD, 7, .49)
        "dodge", "jump":
            if kind == "jump" and e.jump_count == 1:
                return
            if kind == "dodge":
                echo(e)
                if e.jump_count == 0:
                    strokes.steam(e.position, -Vector3(e.direction.x, 0., e.direction.y), 5, .8)
                    strokes.ground(e.position, .82, Stroke.JADE, 1, .264, .69)
                return
            var m := dye(Color("7dedf2"), .65, true)
            var item := piece(ring(.71, .84, TAU), m)
            item.position = e.position + Vector3.UP * .087
            live.append({"type": "slash", "obj": item, "mat": m, "duration": .313, "t": 0.})
        "ultimate":
            blades(e, duel)
        "wind":
            warning(e)


func tail(actor: JYAgent, dt: float) -> void:
    var fast := actor.arcing() and actor.phase() < .78 and actor.phase() > .12
    if not fast and not ribbons.has(actor):
        return
    if not ribbons.has(actor):
        var pen := ShaderMaterial.new()
        pen.shader = EDGE
        pen.render_priority = 4
        pen.set_shader_parameter("xuan", PAPER_GRAIN)
        pen.set_shader_parameter(
            "tint",
            (
                Stroke.RED
                if actor.kind
                else Stroke.GOLD if actor.state in ["Heavy", "Finisher"] else strokes.style()
            )
        )
        ribbons[actor] = {"obj": piece(ImmediateMesh.new(), pen), "pts": []}
    var data: Dictionary = ribbons[actor]
    var pts: Array = data.pts
    if fast:
        var tip := actor.view.tip.global_position
        if pts.is_empty() or tip.distance_squared_to(pts.back()[1]) > .000022:
            pts.append([actor.view.grip.global_position, tip, clock])
    while pts.size() and clock - pts.front()[2] > .116:
        pts.pop_front()
    var mesh: ImmediateMesh = data.obj.mesh
    mesh.clear_surfaces()
    if pts.size() > 2:
        mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
        for p in pts:
            var taper := clampf((clock - p[2]) / .116, 0., 1.)
            mesh.surface_set_uv(Vector2(1. - taper, 0.))
            mesh.surface_add_vertex(p[0].lerp(p[1], .18 + .69 * taper))
            mesh.surface_set_uv(Vector2(1. - taper, 1.))
            mesh.surface_add_vertex(p[1])
        mesh.surface_end()
    elif not fast:
        data.obj.queue_free()
        ribbons.erase(actor)


func clear() -> void:
    contacts.clear()
    strokes.clear()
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
    strokes.mode = paint_mode
    strokes.school = duel.game.data.sword
    for hit in contacts:
        resolve_contact(hit)
    contacts.clear()
    strokes.tick(dt, duel)
    for unit in ribbons.keys():
        if not is_instance_valid(unit) or (unit != duel.p and unit not in duel.enemies):
            ribbons[unit].obj.queue_free()
            ribbons.erase(unit)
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
        d.t += dt * (.39 if duel.freeze > 0. and d.type == "ink" else 1.)
        var k: float = clampf(d.t / d.duration, 0, 1)
        if k >= 1:
            d.obj.queue_free()
            live.remove_at(i)
            continue
        var root: Node3D = d.obj
        if d.type == "blades":
            if is_instance_valid(d.actor) and d.actor.state == "Ultimate":
                d.t = d.actor.elapsed
                d.obj.pose(d.actor.phase())
            else:
                root.queue_free()
                live.remove_at(i)
            continue
        if d.type == "ink":
            d.mat.set_shader_parameter("phase", k)
            root.scale = Vector3.ONE * (.87 + .28 * (1. - pow(1. - k, 3)))
            root.rotate_y(float(d.dir) * dt * 1.84)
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
