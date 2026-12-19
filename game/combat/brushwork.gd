extends Node3D
## Brief effects in world space. Each spray uses one MultiMesh, including its
## long sparks, ink flecks and short chips. No particle can deal damage.
const FLASH = preload("res://combat/flash.gdshader")
const GROUND = preload("res://combat/ground.gdshader")
const PAPER = preload("res://ink/xuan.png")
const GOLD := Color("ffb23f")
const JADE := Color("3dcbb6")
const PEARL := Color("d6f7eb")
const RED := Color("e74626")
const INK := Color("11282a")
var db: JYCatalog = preload("res://data/catalog.tres")
var rng := RandomNumberGenerator.new()
var sprite_mesh := QuadMesh.new()
var flat := PlaneMesh.new()
var drop_mesh: ArrayMesh
var active: Array[Dictionary] = []
var feet: Dictionary = {}
var weapon: Dictionary = {}
var mode := 1
var school := "sword.liuyun"
var dust_clock := 0.
var focus_clock := 0.
var frame_number := 0
var hits := 0
var max_live := 0


func _ready() -> void:
    physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    rng.seed = 3702891
    sprite_mesh.size = Vector2(2., 2.)
    flat.size = Vector2(2., 2.)
    drop_mesh = make_drop()


func make_drop() -> ArrayMesh:
    var s := SurfaceTool.new()
    s.begin(Mesh.PRIMITIVE_TRIANGLES)
    for rot in [0., PI * .5]:
        for xy: Vector2 in [
            Vector2(0, -1.25),
            Vector2(-.94, .18),
            Vector2(1, .13),
            Vector2(-.94, .18),
            Vector2(.0, .66),
            Vector2(1, .13)
        ]:
            s.add_vertex(Vector3(xy.x * cos(rot), xy.y, xy.x * sin(rot)))
    return s.commit()


func style() -> Color:
    match school:
        "sword.tingyu":
            return Color("66c0ed")
        "sword.duanyue":
            return Color("f19738")
    return JADE if mode != 2 else Color("a5d2c5")


func stamp(pos: Vector3, radius: float, shade: Color, shape: int, floor_mark: bool) -> MeshInstance3D:
    var node := MeshInstance3D.new()
    node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    node.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
    node.mesh = flat if floor_mark else sprite_mesh
    var mat := ShaderMaterial.new()
    mat.shader = GROUND if floor_mark else FLASH
    mat.render_priority = 1 if floor_mark else 7
    mat.set_shader_parameter("tint", shade)
    mat.set_shader_parameter("shape", shape)
    mat.set_shader_parameter("xuan", PAPER)
    mat.set_shader_parameter("seed", rng.randf_range(.01, 49.))
    node.material_override = mat
    add_child(node)
    node.position = pos
    node.scale = Vector3.ONE * radius
    return node


func flare(
    pos: Vector3,
    size_: float,
    col: Color,
    shape: int,
    angle: float,
    life: float,
    alpha := 1.,
    velocity := Vector3.ZERO
) -> void:
    if active.size() >= 93:
        return
    var node := stamp(pos, size_, col, shape, false)
    var mat: ShaderMaterial = node.material_override
    mat.set_shader_parameter("tilt", angle)
    mat.set_shader_parameter("opacity", alpha)
    active.append(
        {
            "obj": node,
            "kind": "mist" if shape == 4 else "flash",
            "t": 0.,
            "life": life,
            "mat": mat,
            "from": size_ * (.41 if shape == 4 else .62),
            "to": size_,
            "vel": velocity
        }
    )


func ground(
    at: Vector3, radius: float, col: Color, shape: int, life: float, alpha := .85, angle := 0., aspect := 1.
) -> void:
    if active.size() >= 90:
        return
    var node := stamp(at + Vector3.UP * .052, radius, col, shape, true)
    var mat: ShaderMaterial = node.material_override
    mat.set_shader_parameter("opacity", alpha)
    node.rotation.y = -angle
    var start := radius * (.91 if shape == 4 else .43 if shape == 3 else .18)
    node.scale = Vector3(start * aspect, 1., start)
    active.append(
        {
            "obj": node,
            "kind": "surface",
            "t": 0.,
            "life": life,
            "mat": mat,
            "from": start,
            "to": radius,
            "aspect": aspect,
            "spin": .92 if shape == 3 else .0
        }
    )


func spray(pos: Vector3, axis: Vector3, tint: Color, n: int, force: float, long_sparks := false) -> void:
    if active.size() >= 98:
        return
    var material := StandardMaterial3D.new()
    material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    material.cull_mode = BaseMaterial3D.CULL_DISABLED
    material.depth_draw_mode = BaseMaterial3D.DEPTH_DRAW_DISABLED
    material.render_priority = 5
    material.vertex_color_use_as_albedo = true
    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = true
    mm.mesh = drop_mesh
    mm.instance_count = n
    var obj := MultiMeshInstance3D.new()
    obj.multimesh = mm
    obj.material_override = material
    obj.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(obj)
    obj.position = pos
    var pieces: Array[Dictionary] = []
    var base := db.height(db.xz(pos)) - pos.y + .026
    for j in n:
        var side: float = -1. if j % 4 == 0 else 1.
        var aimed := (
            (
                axis * side * rng.randf_range(.3, 1.47)
                + Vector3(rng.randf_range(-1., 1.), rng.randf_range(-.58, .97), rng.randf_range(-1., 1.))
            )
            . normalized()
        )
        var vel := aimed * rng.randf_range(3.4, 10.1) * force
        var dark := j % 4 == 1 or j % 9 == 0
        var color: Color = INK if dark else tint if j % 4 != 2 else Color("fff2be")
        var width := rng.randf_range(.007, .021) * (1.45 if dark else 1.)
        var length := rng.randf_range(.03, .16) * (1.61 if long_sparks and not dark else .43 if dark else .86)
        var basis_ := Basis(Quaternion(Vector3.UP, aimed)).scaled_local(Vector3(width, length, width))
        mm.set_instance_transform(j, Transform3D(basis_, aimed * .046))
        mm.set_instance_color(j, color.srgb_to_linear())
        pieces.append({"vel": vel, "w": width, "l": length, "life": rng.randf_range(.4, 1.)})
    active.append(
        {
            "obj": obj,
            "kind": "sparks",
            "parts": pieces,
            "t": 0.,
            "life": .44 if long_sparks else .33,
            "floor": base,
            "mat": material
        }
    )


func steam(origin: Vector3, forward: Vector3, count: int, force := 1.) -> void:
    var snow := origin.z < -80. and origin.x > 18.
    var color := Color("e2f3f7") if snow else Color("aea892")
    for j in count:
        var diff := forward + Vector3(rng.randf_range(-1., 1.), 0., rng.randf_range(-1., 1.))
        diff = diff.normalized()
        diff.y = rng.randf_range(.09, .51)
        flare(
            origin + Vector3.UP * .13 + diff * .19,
            rng.randf_range(.35, .87) * force,
            color,
            4,
            0.,
            rng.randf_range(.34, .6),
            .63,
            diff * rng.randf_range(.95, 3.05) * force
        )


func contact(at: Vector3, forward: Vector3, base: Vector3, result: String, side: float) -> void:
    hits += 1
    var across := forward.cross(Vector3.UP).normalized()
    if across.length_squared() < .1:
        across = Vector3.RIGHT
    var hand := (across * side + Vector3.UP * .48).normalized()
    var tilt: float = side * .56
    var tint := style()
    match result:
        "Guard":
            flare(at, .62, Color("ffaf4b"), 1, tilt, .173)
            spray(at, hand, GOLD, 13, .79, true)
        "Parry":
            flare(at, 1.31, GOLD, 1, tilt, .259)
            flare(at, .76, PEARL, 3, tilt + 1.19, .169)
            spray(at, hand, GOLD, 39, 1.22, true)
            ground(base, 1.59, GOLD, 1, .39, .82)
            steam(base, -forward, 5)
        "Evade":
            flare(at, .77, JADE, 1, -tilt, .242, .83)
            spray(at, across, JADE, 15, .77)
        "Wound":
            flare(at, .81, RED, 0, -tilt, .187)
            spray(at, hand, RED, 12, .75)
        "Finisher", "Charged", "Ultimate":
            var full := result == "Ultimate"
            var color := GOLD if not full else tint
            var slope: float = -.87 if result == "Finisher" else 1.38 if not full else .18
            flare(at, 1.89 if not full else 1.51, color, 2, slope, .307)
            spray(at, hand if not full else forward + Vector3.UP * .65, color, 41, 1.13, true)
            ground(base, 2.42 if not full else 1.89, color, 2, .72, .89)
            steam(base, forward, 9, 1.2)
        "Pursuit":
            flare(at, 1.24, tint, 0, .12 * side, .231)
            spray(at, forward + Vector3.UP * .26, tint, 26, 1.13, true)
            steam(base, forward, 4)
        "Heavy", "Light3":
            var heavy := result == "Heavy"
            flare(at, 1.33, GOLD if heavy else tint, 0, 1.28 if heavy else .16, .27)
            spray(at, hand, GOLD if heavy else tint, 24, 1.08, true)
            ground(base, 1.56, GOLD if heavy else tint, 2 if heavy else 1, .51, .71)
            steam(base, forward, 5)
        _:
            flare(at, .89, tint, 0, tilt, .203)
            spray(at, hand, GOLD if result == "Light2" else tint, 16, .94)


func body_shadow(actor: JYAgent) -> void:
    var id := actor.get_instance_id()
    if not feet.has(id):
        var shadow := stamp(actor.position, .69, INK, 0, true)
        shadow.material_override.render_priority = -3
        feet[id] = {"obj": shadow, "seen": frame_number}
    var data: Dictionary = feet[id]
    data.seen = frame_number
    var obj: MeshInstance3D = data.obj
    obj.visible = actor.visible
    var height := db.height(actor.pos())
    if actor.on_roof:
        height = actor.position.y
    var lift := maxf(0., actor.position.y - height)
    obj.position = Vector3(actor.position.x, height + .04, actor.position.z)
    var grounded := 1. - smoothstep(.04, 3.68, lift)
    var widen := .13 if actor.state in ["Dodge", "Broken", "Down"] else 0.
    obj.scale = Vector3(.764 + widen + .083 * lift, 1., .541 + widen + .042 * lift)
    var normal := Vector3.UP
    if not actor.on_roof:
        var p := actor.pos()
        normal = (
            Vector3(
                db.height(p - Vector2(.32, 0.)) - db.height(p + Vector2(.32, 0.)),
                .64,
                db.height(p - Vector2(0., .32)) - db.height(p + Vector2(0., .32))
            )
            . normalized()
        )
    obj.quaternion = Quaternion(Vector3.UP, normal) * Quaternion(Vector3.UP, -actor.heading)
    obj.material_override.set_shader_parameter("opacity", .59 * grounded + .076)


func gleam(actor: JYAgent) -> void:
    var charging := actor.charge > .0 and actor.state == "Heavy" and not actor.struck
    var incoming := actor.kind != 0 and is_finite(actor.impact_in()) and not actor.struck
    if not incoming and not charging:
        return
    var id := actor.get_instance_id()
    var col := GOLD if charging or actor.cue_played else RED
    if not weapon.has(id):
        weapon[id] = {"node": stamp(actor.position, 1., col, 3, false), "seen": frame_number}
    var data: Dictionary = weapon[id]
    data.seen = frame_number
    var node: MeshInstance3D = data.node
    var power := (
        actor.charge
        if charging
        else 1. - clampf(actor.impact_in() / (actor.wind_time + actor.wind_delay()), 0., 1.)
    )
    node.position = actor.view.grip.global_position.lerp(actor.view.tip.global_position, .32 + .64 * power)
    node.scale = Vector3.ONE * (.186 + .359 * power * power + .033 * sin(power * TAU * 4.))
    var mat: ShaderMaterial = node.material_override
    mat.set_shader_parameter("tint", col)
    mat.set_shader_parameter("tilt", power * 1.07 - .286)
    mat.set_shader_parameter("opacity", .54 + .44 * power)


func track(dt: float, fight: JYEncounter) -> void:
    frame_number += 1
    school = fight.game.data.sword
    var player := fight.p
    if fight.is_active or player.state != "" or player.jump_count > 0:
        body_shadow(player)
        gleam(player)
    for foe in fight.enemies:
        body_shadow(foe)
        gleam(foe)
    for id in feet.keys():
        if feet[id].seen != frame_number:
            feet[id].obj.queue_free()
            feet.erase(id)
    for id in weapon.keys():
        if weapon[id].seen != frame_number:
            weapon[id].node.queue_free()
            weapon.erase(id)
    if fight.freeze > 0.:
        return
    dust_clock -= dt
    focus_clock -= dt
    if (
        player.speed > 5.2
        and player.state in ["Dodge", "Pursuit", "Finisher"]
        and player.jump_count == 0
        and dust_clock <= 0.
    ):
        var dir := player.direction if player.state == "Dodge" else player.face_dir()
        var back := -Vector3(dir.x, 0., dir.y)
        steam(player.position, back, 3, .72)
        ground(player.position, .737, style(), 4, .39, .64, atan2(dir.x, -dir.y), .32)
        dust_clock = .059
    if player.charging and player.charge > .02 and focus_clock <= 0.:
        var at := player.view.grip.global_position.lerp(player.view.tip.global_position, .79)
        flare(at, .584 + .3 * player.charge, GOLD, 5, 0., .216, .84)
        var source := Vector3(
            rng.randf_range(-.5, .5), rng.randf_range(-.47, .47), rng.randf_range(-.52, .52)
        )
        flare(at + source, .175, GOLD, 3, .31, .167, .89, -source * 6.)
        focus_clock = .065


func update_spray(d: Dictionary, k: float, dt: float) -> void:
    var mm: MultiMesh = d.obj.multimesh
    d.mat.albedo_color.a = 1. - smoothstep(.34, 1., k)
    for j in d.parts.size():
        var v: Dictionary = d.parts[j]
        if v.life <= 0.:
            continue
        var tr := mm.get_instance_transform(j)
        var f: float = k / v.life
        if f >= 1.:
            v.life = 0.
            tr.basis = Basis.IDENTITY.scaled(Vector3.ONE * .0001)
        else:
            v.vel *= exp(-dt * 4.4)
            v.vel.y -= dt * 10.6
            tr.origin += v.vel * dt
            if tr.origin.y < d.floor:
                tr.origin.y = d.floor
                v.vel.y = absf(v.vel.y) * .24
            var w: float = v.w * (1. - f * f)
            var length: float = v.l * (1. - f) * (.63 + .73 * clampf(v.vel.length() / 6., 0., 1.))
            tr.basis = Basis(Quaternion(Vector3.UP, v.vel.normalized())).scaled_local(Vector3(w, length, w))
        mm.set_instance_transform(j, tr)


func tick(dt: float, fight: JYEncounter) -> void:
    track(dt, fight)
    max_live = maxi(max_live, active.size())
    # Keep a clear first contact during hit stop. Animation and physics do not
    # depend on the rendering frame rate.
    for i in range(active.size() - 1, -1, -1):
        var d := active[i]
        var step := dt * (.41 if fight.freeze > 0. and d.t > .046 else 1.)
        d.t += step
        var k: float = clampf(d.t / d.life, 0., 1.)
        if k >= 1.:
            d.obj.queue_free()
            active.remove_at(i)
            continue
        if d.kind == "sparks":
            update_spray(d, k, step)
            continue
        d.mat.set_shader_parameter("phase", k)
        var size_ := lerpf(d.from, d.to, 1. - pow(1. - k, 4.))
        if d.kind == "surface":
            d.obj.scale = Vector3(size_ * d.aspect, 1., size_)
            d.obj.rotate_y(d.spin * step)
        else:
            d.obj.scale = Vector3.ONE * size_
            d.obj.position += d.vel * step
            d.vel *= exp(-step * 3.2)


func clear() -> void:
    for item in active:
        item.obj.queue_free()
    active.clear()
    for item in feet.values():
        item.obj.queue_free()
    for item in weapon.values():
        item.node.queue_free()
    feet.clear()
    weapon.clear()
    dust_clock = 0.
    focus_clock = 0.
