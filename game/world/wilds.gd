class_name JYWilds
extends Node3D
const PLINTH = preload("res://assets/environment/pedestal.glb")
const PAVILION = preload("res://assets/environment/pavilion.glb")
const DEER = preload("res://assets/environment/deer.glb")
var herd: Array[Dictionary] = []
const BOAT = preload("res://assets/environment/boat.glb")
var boats: Array[Node3D] = []
var props_near_camera: Array[Dictionary] = []
const PAGODA = preload("res://assets/environment/pagoda.glb")
const APOTHECARY = preload("res://assets/environment/herbs.glb")
const CASCADE = preload("res://world/falls.gdshader")
const PETAL = preload("res://assets/textures/petal.png")
const STONE = Color("696b66")
const WOOD = Color("612d21")
const RUST = Color("b64429")
var db: JYCatalog = preload("res://data/catalog.tres")
var land: JYValley
var rng := RandomNumberGenerator.new()
var snow: GPUParticles3D
var petals: GPUParticles3D
var leaves: GPUParticles3D
var stars: GPUParticles3D
var water: Node3D
var t := 0.
var flight: Array = []
var haze: GradientTexture2D
var cliffs: ArrayMesh
var flowers: MultiMeshInstance3D
var rays: DirectionalLight3D


func setup(map: JYValley) -> void:
    land = map
    rng.seed = 256609
    haze = GradientTexture2D.new()
    haze.width = 64
    haze.height = 64
    haze.fill_from = Vector2(.5, .5)
    haze.fill_to = Vector2(1., .5)
    haze.fill = GradientTexture2D.FILL_RADIAL
    haze.gradient = Gradient.new()
    haze.gradient.colors = PackedColorArray([Color.WHITE, Color("ffffff00")])
    cliffs = rock_mesh()
    for v in [[-30, 12, 1.1], [-59, -128, 1.3], [117, 34, 1.03], [136, -48, .83], [54, -139, 1.2]]:
        var q := Vector2(v[0], v[1])
        var g := land.prop(db.point(q, -.39), PAGODA, 168)
        g.scale = Vector3.ONE * v[2]
        g.rotation.y = .36
        land.obstacle(q, v[2] * 2.55, v[2] * 2.55, 12.)
    var store := land.prop(db.point(Vector2(-3.59, 36.82)), APOTHECARY, 43)
    store.rotation.y = -PI * .5
    land.obstacle(db.xz(store.position), .32, 1.19, 1.96)
    for v in [
        [-5, 54],
        [-15, 47],
        [-15, 28],
        [-5, 33],
        [85, 22],
        [99, 19],
        [99, 39],
        [89, 37],
        [38, 106],
        [-51, -108],
        [82, -134],
        [-98, 112]
    ]:
        var q := Vector2(v[0], v[1])
        var g := land.prop(db.point(q))
        land.pole(g, Vector3(0, -.27, 0), Vector3(0, 3.21, 0), .092, WOOD)
        land.block(g, Vector3(.06, 3.09, 0), Vector3(1.36, .124, .152), Color("372d2b"))
        land.pole(g, Vector3(0, 2.639, 0), Vector3(.52, 3.08, 0), .04, WOOD)
        land.lantern(g, Vector3(.442, 2.519, 0), .671)
        land.obstacle(q, .14, .14, 3.28)
        note_obstruction(g, .376)
    for pt in [
        Vector2(-10, -21),
        Vector2(79, -136),
        Vector2(119, 117),
        Vector2(-102, 118),
        Vector2(-119, -74),
        Vector2(-50, -122)
    ]:
        var shelter := land.prop(db.point(pt, .026), PAVILION, 85)
        note_obstruction(shelter, 2.62)
        for side in [-1, 1]:
            for zdir in [-1, 1]:
                land.obstacle(pt + Vector2(side * 2.05, zdir * 1.76), .167, .172, 3.04)
                land.obstacle(pt + Vector2(side * 2.05, zdir * 1.205), .263, .295, .81)
            land.lantern(shelter, Vector3(1.16 * side, 2.34, -1.7), .489)
    for q in [
        Vector2(-15.42, 39.96),
        Vector2(-15.42, 44.05),
        Vector2(86.52, 35.94),
        Vector2(86.52, 32.18),
        Vector2(-50.31, -125.32),
        Vector2(-45.69, -125.32)
    ]:
        var base := land.prop(db.point(q), PLINTH, 52.)
        var lamp := land.lantern(base, Vector3.UP * 1.193, .668)
        lamp.find_child("Tassel", true, false).hide()
        land.obstacle(q, .35, .35, 1.69)
        note_obstruction(base, .466)
    create_ruins()
    create_falls()
    create_pass()
    create_aviary()
    docks()
    snow = particles(
        self,
        Vector3.ZERO,
        Color("edfcff"),
        1240,
        Vector3(14, 8, 14),
        Vector3(.342, -1.98, .17),
        .058,
        7.,
        false
    )
    petals = particles(
        self,
        Vector3.ZERO,
        Color("ffaccd"),
        520,
        Vector3(14, 7, 14),
        Vector3(1.36, -1.23, -.264),
        .113,
        7.,
        true
    )
    leaves = particles(
        self,
        Vector3.ZERO,
        Color("e76221"),
        241,
        Vector3(14, 7, 14),
        Vector3(.659, -1.126, -.16),
        .154,
        7.,
        true
    )
    stars = particles(
        self,
        Vector3.ZERO,
        Color("ecff85"),
        244,
        Vector3(14, 2.11, 14),
        Vector3(.131, .27, .1),
        .082,
        4.,
        false
    )
    flowers_near_water()
    set_herd()


func particles(
    parent: Node3D,
    point: Vector3,
    color: Color,
    n: int,
    extent: Vector3,
    v: Vector3,
    scale_: float,
    lifetime: float,
    leaf: bool
) -> GPUParticles3D:
    var node := GPUParticles3D.new()
    node.amount = n
    node.lifetime = lifetime
    node.preprocess = lifetime * .63
    node.visibility_aabb = AABB(Vector3(-31, -28, -31), Vector3(62, 56, 62))
    node.position = point
    var part := ParticleProcessMaterial.new()
    part.emission_shape = ParticleProcessMaterial.EMISSION_SHAPE_BOX
    part.emission_box_extents = extent
    part.direction = v.normalized()
    part.gravity = Vector3.ZERO
    part.spread = 29.
    part.initial_velocity_min = v.length() * .68
    part.initial_velocity_max = v.length() * 1.13
    part.scale_min = .55
    part.scale_max = 1.46
    part.angular_velocity_min = -180.
    part.angular_velocity_max = 128.
    var gradient := Gradient.new()
    gradient.offsets = PackedFloat32Array([0, .13, .81, 1.])
    gradient.colors = PackedColorArray([Color("ffffff00"), Color.WHITE, Color.WHITE, Color("ffffff00")])
    var ramp := GradientTexture1D.new()
    ramp.gradient = gradient
    part.color_ramp = ramp
    node.process_material = part
    var card := QuadMesh.new()
    card.size = Vector2(scale_, scale_)
    var m := StandardMaterial3D.new()
    m.albedo_texture = PETAL if leaf else haze
    m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    m.albedo_color = color
    m.vertex_color_use_as_albedo = true
    m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES
    m.cull_mode = BaseMaterial3D.CULL_DISABLED
    card.material = m
    node.draw_pass_1 = card
    node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    parent.add_child(node)
    return node


func rock_mesh() -> ArrayMesh:
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    var points: Array[Vector3] = []
    var rings := [-1., -.362, .138, .679, .94, 1.]
    for y: float in rings:
        for i in 11:
            var a := i * TAU / 11
            var radius := rng.randf_range(.78, 1.16) * (1. - .191 * y - .281 * maxf(0, y - .667))
            if y == 1.:
                radius = .016
            points.append(
                Vector3(cos(a) * radius + y * .176, y + rng.randf_range(-.073, .073), sin(a) * radius)
            )
    for j in 5:
        for i in 11:
            var a := j * 11 + i
            var b := j * 11 + (i + 1) % 11
            for vert: int in [a, b, b + 11, a, b + 11, a + 11]:
                var p := points[vert]
                var dye := Color("333c42").lerp(Color("778277"), p.y * .42 + .53)
                st.set_color(dye.srgb_to_linear())
                st.add_vertex(p)
    st.generate_normals()
    return st.commit()


func rock(g: Node3D, p: Vector3, sz: Vector3, snowy := false) -> void:
    var mat := StandardMaterial3D.new()
    mat.vertex_color_use_as_albedo = true
    mat.cull_mode = BaseMaterial3D.CULL_DISABLED
    mat.roughness = .89
    var o := land.obj(g, cliffs, p, mat)
    o.scale = sz
    o.rotation.y = rng.randf_range(0, TAU)
    if snowy:
        land.orb(g, p + Vector3.UP * sz.y * .926, Vector3(sz.x * .79, .29, sz.z * .79), Color("eaf2fb"))


func create_falls() -> void:
    water = land.prop(Vector3(-125, 5, -86), null, 122)
    for i in 16:
        var v := Vector3(-16.4 + i * 2.17, -1.36, -6.63 + rng.randf_range(-.47, .32))
        var r := rng.randf_range(2.34, 3.18)
        rock(water, v, Vector3(r, 14.68 + absf(i - 8) * .35 + rng.randf_range(-.42, 1.09), 3.1))
        land.obstacle(db.xz(v + water.position), r * .87, 2.39, 16)
    for i in 33:
        var side: float = 1. if i % 2 else -1.
        var x: float = rng.randf_range(3.91, 12.11) * side
        var z: float = rng.randf_range(-4.52, -2.66)
        var depth := rng.randf_range(.885, 1.64)
        rock(
            water,
            Vector3(x, -.87, z),
            Vector3(rng.randf_range(.722, 1.46), rng.randf_range(2.2, 16.8), depth),
            false
        )
    var screen := QuadMesh.new()
    screen.size = Vector2(6.19, 13.65)
    screen.subdivide_width = 26
    screen.subdivide_depth = 45
    var m := ShaderMaterial.new()
    m.shader = CASCADE
    var fall := land.obj(water, screen, Vector3(0, 6.54, -2.13), m)
    fall.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    var pond := ShaderMaterial.new()
    pond.shader = CASCADE
    pond.set_shader_parameter("pool", true)
    var puddle := PlaneMesh.new()
    puddle.size = Vector2(13.86, 8.08)
    land.obj(water, puddle, Vector3(0, .051, .885), pond)
    for i in 31:
        var a := rng.randf_range(0, TAU)
        if sin(a) > .8:
            continue
        rock(
            water,
            Vector3(cos(a) * 6.29, -.056, sin(a) * 3.61 + .8),
            Vector3(.42, rng.randf_range(.16, .53), .56)
        )
    particles(
        water,
        Vector3(0, .23, -1.65),
        Color("badfec41"),
        164,
        Vector3(2.83, .11, .54),
        Vector3(.43, .65, .72),
        1.41,
        2.4,
        false
    )


func create_ruins() -> void:
    for s in [-1, 1]:
        var g := land.prop(Vector3(143 + s * 11.3, 0, -46))
        for i in 21:
            var q := Vector3(g.position.x, 0, -46 + i * .963)
            var p := Vector3(0, db.height(db.xz(q)), i * .963)
            land.pole(g, p - Vector3.UP * .34, p + Vector3.UP * rng.randf_range(2.38, 3.17), .26, WOOD)
            land.obstacle(db.xz(q), .243, .291, 2.58)
        for h in [1., 1.83]:
            land.block(g, Vector3(0, 10 + h, 9.6), Vector3(.542, .137, 19.5), WOOD)
    for j in 19:
        var q := Vector2(-154 + j, 37)
        if absf(q.x + 138) < 2.51:
            continue
        var g := land.prop(db.point(q), null, 65)
        var count := rng.randi_range(2, 9)
        for i in count:
            var wall := land.block(
                g,
                Vector3(rng.randf_range(-.064, .064), .344 * i, 0),
                Vector3(.976, .336, .82),
                STONE.darkened(rng.randf_range(0, .21))
            )
            wall.rotation.y = rng.randf_range(-.041, .05)
        land.obstacle(q, .485, .409, count * .34)


func create_pass() -> void:
    for i in 30:
        var a := TAU * i / 30
        var q := Vector2(78, -129) + Vector2(cos(a), sin(a)) * rng.randf_range(18.7, 25.)
        if land.garden.path_dist(q) < 6 or land.exclude_greenery(q, 5.0):
            continue
        var g := land.prop(db.point(q))
        var sz := Vector3(rng.randf_range(1.6, 3.45), rng.randf_range(2.33, 7.65), rng.randf_range(1.6, 2.93))
        rock(g, Vector3.ZERO, sz, true)
        land.obstacle(q, sz.x * .87, sz.z * .84, sz.y)
    for i in 9:
        var q := Vector2(-86 + i * 1.58, 2.6)
        if land.exclude_greenery(q, 1.7) or land.garden.path_dist(q) < 3.06:
            continue
        land.garden.tree(q, 1.42, "bamboo")


func create_aviary() -> void:
    for i in 9:
        var b := Node3D.new()
        add_child(b)
        land.orb(b, Vector3.ZERO, Vector3(.091, .099, .375), Color("fff5d8"))
        land.pole(b, Vector3(0, 0, -.22), Vector3(0, .146, -.522), .047, Color("fff5d8"))
        land.orb(b, Vector3(0, .149, -.541), Vector3(.061, .052, .087), RUST)
        var wings: Array = []
        for s in [-1, 1]:
            var w := land.anchor(b, Vector3.ZERO)
            land.orb(w, Vector3(.281 * s, .045, 0), Vector3(.34, .052, .187), Color("fff5e1"))
            land.orb(w, Vector3(.635 * s, -.007, .06), Vector3(.283, .036, .138), Color("27313a")).rotation.z = (
                -s * .257
            )
            wings.append(w)
        flight.append([b, wings])


func flowers_near_water() -> void:
    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = true
    var base := SphereMesh.new()
    base.radius = 1
    base.height = 2
    base.radial_segments = 7
    base.rings = 3
    var mat := StandardMaterial3D.new()
    mat.vertex_color_use_as_albedo = true
    base.material = mat
    mm.mesh = base
    var coords: Array = []
    for i in 1080:
        var z := rng.randf_range(-163, 157)
        var x := db.river(z) + (1 if i % 2 else -1) * rng.randf_range(5.77, 10.25)
        var q := Vector2(x, z)
        if db.height(q) > .246 or land.garden.path_dist(q) < 3.96:
            continue
        var w := rng.randf_range(.139, .342)
        var mid := Vector3(x, .149, z)
        coords.append([mid, Vector3(w, .019, w * .844), Color("3c784e")])
        if i % 4 == 0:
            for j in 6:
                coords.append(
                    [
                        mid + Vector3(.072 * sin(j), .088, .072 * cos(j)),
                        Vector3(.046, .083, .047),
                        Color("ee92aa")
                    ]
                )
    mm.instance_count = coords.size()
    for i in coords.size():
        mm.set_instance_transform(i, Transform3D(Basis.IDENTITY.scaled(coords[i][1]), coords[i][0]))
        mm.set_instance_color(i, coords[i][2].srgb_to_linear())
    flowers = MultiMeshInstance3D.new()
    flowers.multimesh = mm
    add_child(flowers)


func tick(dt: float, p: Vector3, moon: float) -> void:
    t += dt
    deer_motion(dt, db.xz(p))
    fade_obstructions(p, dt)
    for i in boats.size():
        boats[i].position.y = .119 + .034 * sin(t * 1.63 + i)
        boats[i].rotation.z = .035 * cos(t * 1.42 + i)
    var north := p.x > 29 and p.z < -84
    var flower := p.x < -61 and p.z > 68
    snow.visible = north
    petals.visible = flower
    leaves.visible = not north and not flower and p.x < 107 and p.z < 108
    stars.visible = moon > .11
    for node in [snow, petals, leaves]:
        node.position = p + Vector3.UP * 5
        node.emitting = node.visible
    stars.emitting = stars.visible
    stars.position = p + Vector3.UP * 1.2
    for i in flight.size():
        var bird: Array = flight[i]
        var angle := t * .084 + i * .074
        var at := Vector3(
            38 * cos(angle) + 3 * sin(i * .9),
            13.83 + 1.58 * sin(i * 13.47) + .48 * sin(t + i),
            39 - 35 * sin(angle) + 5.2 * cos(i * 12)
        )
        bird[0].visible = at.distance_squared_to(p) < 10816
        if not bird[0].visible:
            continue
        bird[0].position = at
        bird[0].rotation.y = angle
        bird[1][0].rotation.z = .527 * sin(t * 4.3 + i)
        bird[1][1].rotation.z = -bird[1][0].rotation.z


func docks() -> void:
    for xz in [
        Vector2(db.river(117) + 2.72, 117),
        Vector2(db.river(99) - 2.55, 99),
        Vector2(db.river(35) + 1.68, 35),
        Vector2(135, 141)
    ]:
        var boat := land.prop(Vector3(xz.x, .13, xz.y), BOAT, 91)
        boat.rotation.y = rng.randf_range(-.26, .31)
        boats.append(boat)
    for i in 2:
        var g := land.prop(Vector3(29.21, .1, 111.77 + i * 1.69), null, 58)
        for j in 6:
            land.pole(g, Vector3(j * 1.63, -.96, 0), Vector3(j * 1.63, .91, 0), .104, WOOD)
            land.block(g, Vector3(j * 1.63, .714, 0), Vector3(.28, .112, .265), Color("9b8361"))
        land.pole(g, Vector3(0, .74, 0), Vector3(8.2, .74, 0), .041, WOOD)
        for j in 18:
            var x := j * .45
            var y := db.height(Vector2(29.21 + x, 112.614))
            land.block(g, Vector3(x, y - .137, .46 * (1 - i * 2)), Vector3(.444, .138, .861), Color("805333"))


func set_herd() -> void:
    for site in [
        [52, 31, 1.09],
        [54, 34, .88],
        [-49, 31, 1.0],
        [-92, 71, 1.22],
        [63, -29, .98],
        [-109, -68, 1.07],
        [111, 108, 1.04],
        [61, 93, .97]
    ]:
        var at := Vector2(site[0], site[1])
        var actor: Node3D = DEER.instantiate()
        add_child(actor)
        actor.position = db.point(at)
        actor.scale = Vector3.ONE * site[2]
        var legs: Array = []
        for j in ["LegFL", "LegFR", "LegBL", "LegBR"]:
            legs.append(actor.find_child(j, true, false))
        herd.append(
            {
                "node": actor,
                "home": at,
                "legs": legs,
                "neck": actor.find_child("HeadNeck", true, false),
                "stride": 0.,
                "a": rng.randf_range(0, TAU),
                "speed": 0.
            }
        )


func joint(part: Node3D, b: Basis, p: Vector3) -> void:
    part.transform = Transform3D(b, p - b * p)


func deer_motion(dt: float, viewer: Vector2) -> void:
    for animal in herd:
        var actor: Node3D = animal.node
        var at := db.xz(actor.position)
        var range_: float = at.distance_to(viewer)
        actor.visible = range_ < 65
        if not actor.visible:
            continue
        var startled := range_ < 7.1
        var desired: Vector2 = (
            animal.home + Vector2(cos(t * .17 + animal.home.y), sin(t * .22 + animal.home.x)) * 4.2
        )
        var heading := db.bearing(viewer, at) if startled else db.bearing(at, desired)
        animal.a = lerp_angle(animal.a, heading, minf(1, dt * 3.7))
        var speed := 4.8 if startled else .0 if desired.distance_to(at) < 3.02 else .78
        animal.speed = move_toward(animal.speed, speed, dt * 5.9)
        animal.stride += dt * (animal.speed * 2.42 + 3.41)
        var new_point: Vector2 = at + db.forward(animal.a) * animal.speed * dt
        if land.obstructed(new_point, .454) or db.height(new_point) < .68:
            animal.a += dt * 5.4
            new_point = at
        var amp := clampf(animal.speed * .53, 0., 1.)
        actor.position = db.point(new_point, amp * .051 * absf(sin(animal.stride)))
        actor.rotation.y = -animal.a
        var bend := lerpf(-.49 + .44 * sin(t * 1.03 + animal.home.x), .155, amp)
        joint(
            animal.neck,
            Basis(Vector3.UP, .13 * cos(t * 1.1)) * Basis(Vector3.RIGHT, bend),
            Vector3(0, .8, -.5)
        )
        for i in 4:
            var front := i < 2
            var s: float = -1 if i % 2 == 0 else 1
            var axis := Vector3(s * .145, .7, -.49) if front else Vector3(s * .152, .725, .382)
            var k := s * amp * .55 * sin(animal.stride) * (1. if front else -1.)
            joint(animal.legs[i], Basis(Vector3.RIGHT, k), axis)


func note_obstruction(obj: Node3D, r: float) -> void:
    props_near_camera.append(
        {
            "node": obj,
            "radius": r,
            "parts": obj.find_children("*", "MeshInstance3D", true, false),
            "amount": 0.
        }
    )


func fade_obstructions(p: Vector3, dt: float) -> void:
    var cam := get_viewport().get_camera_3d()
    if not cam:
        return
    var eye := db.xz(cam.global_position)
    var focus := db.xz(p)
    var to_cam := focus.direction_to(eye)
    for note in props_near_camera:
        var center := db.xz(note.node.global_position)
        var target := 0.
        var radius: float = note.radius
        if center.distance_squared_to(focus) < 210:
            var to_item := center - focus
            var along := to_cam.dot(to_item)
            var dx := absf(to_cam.cross(to_item))
            if along > -.1 and along < eye.distance_to(focus) + radius * .69 and dx < radius + .347:
                target = .89 * (1. - smoothstep(radius * .69, radius + .347, dx))
        var amount := move_toward(note.amount, target, dt * 5.8)
        if is_equal_approx(note.amount, amount):
            continue
        note.amount = amount
        for piece: MeshInstance3D in note.parts:
            piece.transparency = amount
