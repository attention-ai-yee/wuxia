class_name JYTitle
extends Node3D
const Appearance = preload("res://actors/appearance.gd")
const SkyScreen = preload("res://world/sky.gdshader")
const Gate = preload("res://assets/environment/gate.glb")
const Lantern = preload("res://assets/props/lantern.glb")
const Garden = preload("res://world/garden.gd")
const LEAF = preload("res://assets/textures/petal.png")
var atmosphere: Environment
var daylight_source: DirectionalLight3D
var actor: JYAppearance
var camera: Camera3D
var leaves: MultiMeshInstance3D
var particles: Array = []
var t := 0.
var angle := PI + .36
var lift := 1.0
var zoom := 1.
var inspect := false
var showing := 0
var view_mode := "full"
var demonstration := 0.
var movement := ""
const SEQUENCE := [
    ["Ready", .48, "起势"],
    ["Light1", .6, "疾势 · 一"],
    ["Light2", .64, "疾势 · 二"],
    ["Light3", .89, "疾势 · 三"],
    ["Guard", .73, "守势"],
    ["Parry", .409, "听风"],
    ["Pursuit", .763, "掠影追风"],
    ["Finisher", 1.14, "一剑定川"],
    ["Ready", .58, "收势"]
]
var path := RandomNumberGenerator.new()


func _ready() -> void:
    physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    path.seed = 6722
    var world := WorldEnvironment.new()
    var env := Environment.new()
    var mat := ShaderMaterial.new()
    mat.shader = SkyScreen
    mat.set_shader_parameter("top_color", Color("7b9eaa"))
    mat.set_shader_parameter("low_color", Color("ffdeb0"))
    mat.set_shader_parameter("disc_dir", Vector3(.012, .14, -1))
    env.background_mode = Environment.BG_SKY
    env.sky = Sky.new()
    env.sky.sky_material = mat
    env.sky.radiance_size = Sky.RADIANCE_SIZE_128
    env.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color("c6d7e4")
    env.ambient_light_energy = .68
    env.ambient_light_sky_contribution = .05
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env.tonemap_exposure = 1.1
    env.fog_enabled = true
    env.fog_density = .014
    env.fog_light_energy = .43
    env.adjustment_enabled = true
    env.adjustment_contrast = 1.116
    env.fog_light_color = Color("fad8ac")
    env.fog_light_energy = .63
    env.fog_sky_affect = .08
    env.glow_enabled = true
    env.glow_intensity = .32
    atmosphere = env
    world.environment = env
    add_child(world)
    var sun := DirectionalLight3D.new()
    sun.light_color = Color("ffc67e")
    sun.light_energy = 1.76
    sun.rotation_degrees = Vector3(-28, 157, 0)
    daylight_source = sun
    sun.shadow_enabled = true
    sun.directional_shadow_max_distance = 24
    add_child(sun)
    var rim := DirectionalLight3D.new()
    rim.light_energy = .93
    rim.rotation_degrees = Vector3(-15, -39, 0)
    rim.light_color = Color("ffe1cb")
    add_child(rim)
    camera = Camera3D.new()
    camera.fov = 36
    add_child(camera)
    camera.make_current()
    switch(0)
    var g := Garden.new()
    add_child(g)
    var floor_model := CylinderMesh.new()
    floor_model.top_radius = 2.66
    floor_model.bottom_radius = 3.45
    floor_model.radial_segments = 12
    floor_model.height = 4.
    var m := StandardMaterial3D.new()
    m.albedo_color = Color("54433c")
    m.albedo_texture = preload("res://assets/textures/paving.jpg")
    m.uv1_scale = Vector3(1.8, 1.8, 1.)
    m.roughness = .81
    floor_model.material = m
    var floor_node := MeshInstance3D.new()
    floor_node.mesh = floor_model
    floor_node.position = Vector3(.71, -2., .973)
    add_child(floor_node)
    for i in 36:
        var stone := MeshInstance3D.new()
        var mesh := SphereMesh.new()
        mesh.radial_segments = 9
        mesh.rings = 5
        mesh.material = g.mat(Color("585353").darkened(path.randf_range(0., .48)))
        stone.mesh = mesh
        var a := TAU * i / 36.
        stone.position = Vector3(.76 + 2.46 * sin(a), -.615, .91 + 2.45 * cos(a))
        stone.scale = Vector3(path.randf_range(1.51, 2.9), path.randf_range(.485, .866), 1.44)
        add_child(stone)
    for i in 3:
        var pk := MeshInstance3D.new()
        var rock := SphereMesh.new()
        var r := 5. + i
        rock.radius = r + 2.5
        rock.height = 47.
        rock.radial_segments = 11
        rock.rings = 7
        rock.material = g.mat(Color("39424b"))
        pk.mesh = rock
        pk.position = [Vector3(21.85, -26, -42), Vector3(-31, -33, -58), Vector3(2, -32, -65)][i]
        add_child(pk)
        for k in 16:
            var side := MeshInstance3D.new()
            side.mesh = rock
            side.scale = Vector3(path.randf_range(.24, .71), path.randf_range(.67, 1.04), .44)
            side.position = (
                pk.position + Vector3(sin(k * 2.4) * 5.4, -path.randf_range(1., 7.8), cos(k * 2.4) * 4.6)
            )
            add_child(side)
        var tower: Node3D = preload("res://assets/environment/pagoda.glb").instantiate()
        tower.position = pk.position + Vector3(0, 22.9, 0)
        tower.scale = Vector3.ONE * (.772 - .143 * i)
        tower.rotation.y = .238
        add_child(tower)
    var branch := Node3D.new()
    add_child(branch)
    draw_sprig(branch, Vector3(4.89, 3.7, -1.05), Vector3(3.46, 3.237, -1.42), .096, 4)
    var mm := MultiMesh.new()
    mm.transform_format = MultiMesh.TRANSFORM_3D
    mm.use_colors = true
    var quad := QuadMesh.new()
    quad.material = g.card(LEAF)
    mm.mesh = quad
    mm.instance_count = 246
    leaves = MultiMeshInstance3D.new()
    leaves.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    leaves.multimesh = mm
    add_child(leaves)
    for i in mm.instance_count:
        var p := Vector3(path.randf_range(-4, 4), path.randf_range(-1, 6), path.randf_range(-2, 2.51))
        particles.append(p)
        mm.set_instance_color(i, [Color("ce3017"), Color("e7571b"), Color("87261a")][i % 3].srgb_to_linear())
        if i >= 90:
            p.y = .01
            mm.set_instance_transform(
                i,
                Transform3D(
                    (
                        Basis(Vector3.UP, i * .3)
                        * Basis(Vector3.RIGHT, PI * .5).scaled_local(Vector3.ONE * .118)
                    ),
                    p
                )
            )
    update(0.)


func draw_sprig(parent: Node3D, a: Vector3, b: Vector3, width: float, count: int) -> void:
    var pole := MeshInstance3D.new()
    var tube := CylinderMesh.new()
    tube.radial_segments = 7
    tube.rings = 1
    tube.bottom_radius = width
    tube.top_radius = width * .71
    tube.height = a.distance_to(b) + .008
    var wood := StandardMaterial3D.new()
    wood.albedo_color = Color("42221a")
    tube.material = wood
    pole.mesh = tube
    pole.basis = Basis(Quaternion(Vector3.UP, a.direction_to(b)))
    pole.position = (a + b) * .5
    parent.add_child(pole)
    if count > 1:
        for j in 3:
            var end := (
                b
                + (b - a) * .46
                + Vector3(path.randf_range(-.244, .275), .21 + (j - 1) * .26, path.randf_range(-.37, .31))
            )
            draw_sprig(parent, b, end, width * .58, count - 1)
    else:
        var twig := MeshInstance3D.new()
        var surface := QuadMesh.new()
        var shade := StandardMaterial3D.new()
        shade.albedo_texture = preload("res://assets/textures/maple.png")
        shade.albedo_color = Color("d13f1d").lightened(path.randf_range(-.19, .116))
        shade.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
        shade.cull_mode = BaseMaterial3D.CULL_DISABLED
        surface.material = shade
        surface.size = Vector2.ONE * path.randf_range(.64, 1.39)
        twig.mesh = surface
        twig.position = b
        twig.rotation = Vector3(
            path.randf_range(-1.1, .9), path.randf_range(-.6, .6), path.randf_range(-PI, PI)
        )
        parent.add_child(twig)


func switch(index: int) -> void:
    if actor and index == showing:
        return
    if actor:
        actor.queue_free()
    showing = index
    actor = Appearance.new(["player", "guard", "rain", "master"][index])
    add_child(actor)
    if inspect:
        setup_view(view_mode)


func setup_view(which: String) -> void:
    if actor.movement:
        actor.movement.reset()
    view_mode = which
    demonstration = 0.
    movement = ""
    var h := actor.scale.y
    match which:
        "near":
            lift = 1.592 * h
            zoom = 3.652 / h
            angle = PI + .262
        "backview":
            lift = 1.108 * h
            zoom = 1.786 / h
            angle = -.182
        "exhibit":
            lift = 1.029 * h
            zoom = .943 / h
            angle = PI - .541
        _:
            lift = 1.02 * h
            zoom = 1.13 / h
            angle = PI + .39


func display_moves(dt: float) -> void:
    demonstration += dt
    var time := demonstration
    for item in SEQUENCE:
        if time < item[1]:
            var pose: String = item[0]
            movement = item[2]
            actor.animate(dt, 0., pose, -1. if pose in ["Guard", "Ready"] else time / item[1])
            return
        time -= item[1]
    demonstration = time


func update(dt: float) -> void:
    if not actor:
        return
    t += dt
    if inspect and view_mode == "exhibit":
        display_moves(dt)
    else:
        actor.animate(dt)
    var depth := 4.61 / zoom if inspect else 4.59
    camera.position = Vector3(0, lift + minf(.19, .06 * depth) if inspect else 1.312, depth)
    camera.look_at(Vector3(0, lift if inspect else 1.12, 0))
    actor.position = Vector3(depth * (.217 if inspect else .174), 0, 0)
    actor.rotation.y = angle if inspect else .39 + .023 * sin(t * .51)
    if leaves:
        for i in 90:
            var v: Vector3 = particles[i]
            v.x = fposmod(v.x + t * .392 + 4., 8.) - 4.
            v.y = 5. - fposmod(v.y + t * (.318 + .125 * sin(i)), 6.)
            v.z += .231 * sin(i + t * .6)
            var basis := Basis.from_euler(Vector3(t + i, t * 1.21, i + t * .655)).scaled_local(
                Vector3.ONE * (.053 + .021 * cos(i))
            )
            leaves.multimesh.set_instance_transform(i, Transform3D(basis, v))


func palette(active: bool) -> void:
    atmosphere.fog_density = .0021 if active else .014
    atmosphere.fog_light_color = Color("b0c3bd") if active else Color("fad8ac")
    atmosphere.tonemap_exposure = 1. if active else 1.1
    atmosphere.adjustment_contrast = 1.035 if active else 1.116
    atmosphere.glow_intensity = .135 if active else .32
    daylight_source.light_color = Color("ffedcb") if active else Color("ffc67e")
    daylight_source.light_energy = 1.38 if active else 1.76
