extends SceneTree
## In-engine turntable. Use identical framing on both sides of a model change.
const Appearance = preload("res://actors/appearance.gd")
var stage := Node3D.new()
var camera := Camera3D.new()
var folder: String


func _initialize() -> void:
    call_deferred("run")


func light(angles: Vector3, tint: String, energy: float, shadows := false) -> void:
    var lamp := DirectionalLight3D.new()
    lamp.rotation_degrees = angles
    lamp.light_color = Color(tint)
    lamp.light_energy = energy
    lamp.shadow_enabled = shadows
    lamp.directional_shadow_max_distance = 10.
    lamp.shadow_bias = .021
    stage.add_child(lamp)


func subject(role: String, x: float, turn: float, hat: bool) -> JYAppearance:
    var player := Appearance.new(role)
    stage.add_child(player)
    player.position.x = x
    player.rotation.y = turn
    player.put_hat(hat)
    player.animate(.38)
    return player


func shot(key: String, h: float, width: float, angle := .018) -> void:
    camera.position = Vector3(0, h + angle * width, width * 1.412)
    camera.look_at(Vector3(0, h, 0))
    await create_timer(.12).timeout
    await RenderingServer.frame_post_draw
    var error := root.get_texture().get_image().save_jpg(folder.path_join(key + ".jpg"), .98)
    print("ATELIER ", key, " ", error_string(error))


func run() -> void:
    folder = OS.get_cmdline_user_args()[0]
    root.add_child(stage)
    stage.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    var world := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("405265")
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color("d5dce5")
    env.ambient_light_energy = .55
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    world.environment = env
    stage.add_child(world)
    light(Vector3(-23, -43, 0), "ffebd6", 1.43, true)
    light(Vector3(-31, 154, 0), "ffdb99", 2.15)
    light(Vector3(-18, 45, 0), "a7cef3", .38)
    stage.add_child(camera)
    camera.fov = 22.55
    camera.near = .03
    var people: Array = [subject("player", -.216, PI - .05, false), subject("player", .216, PI + .73, false)]
    await shot("portrait", 1.614, .921)
    if people[0].eyelids >= 0:
        people[0].animate(.016)
        people[0].parts.Face.set_blend_shape_value(people[0].eyelids, 1.)
        await shot("blink", 1.614, .921)
        people[0].parts.Face.set_blend_shape_value(people[0].eyelids, 0.)
    people[0].position.x = -.412
    people[0].rotation.y = PI - .38
    people[1].position.x = .437
    people[1].rotation.y = -.48
    people[1].put_hat(true)
    await shot("stitch", 1.304, 1.944)
    for unit in people:
        unit.queue_free()
    people = [
        subject("player", -1.684, PI + .25, true),
        subject("guard", -.545, PI + .51, false),
        subject("rain", .591, PI - .19, true),
        subject("master", 1.718, PI - .38, false)
    ]
    await shot("fighters", 1.023, 4.74)
    for unit in people:
        unit.queue_free()
    people = [
        subject("player", -2.01, PI - .31, true),
        subject("player", -.72, PI - .31, false),
        subject("player", .62, PI - .31, true),
        subject("player", 1.91, PI - .31, false)
    ]
    if people[0].player.has_animation("Pursuit"):
        for pose in [
            "Jog",
            "Run",
            "Jump",
            "DoubleJump",
            "Glide",
            "GuardLeft",
            "Light1",
            "Light2",
            "Light3",
            "Dodge",
            "DodgeLeft",
            "DodgeRight",
            "DodgeForward",
            "Heavy",
            "Parry",
            "Broken",
            "Pursuit",
            "Finisher",
            "Guard"
        ]:
            for i in people.size():
                var a: JYAppearance = people[i]
                a.rotation.y = PI * (.67 if pose in ["Run", "Jog", "Jump", "DoubleJump", "Glide"] else .858)
                for j in 8:
                    a.animate(.01667, 0., pose, [.217, .405, .554, .72][i])
            await shot("motion_" + pose, 1.07, 5.98)
    for unit in people:
        unit.queue_free()
    var props: Node3D = load("res://assets/environment/casket.glb").instantiate()
    stage.add_child(props)
    props.find_child("Keepsake", true, false).position.x = -.682
    props.find_child("Keepsake", true, false).rotation.y = .53
    props.find_child("Cushion", true, false).position.x = .718
    await shot("craft", .35, 3.31, .582)
    props.queue_free()
    var stones: Node3D = load("res://assets/environment/wayside.glb").instantiate()
    stage.add_child(stones)
    var slab: MeshInstance3D = stones.find_child("Inscription", true, false)
    var plant: MeshInstance3D = stones.find_child("SpiritHerb", true, false)
    slab.position.x = -.83
    slab.rotation.y = .216
    plant.position.x = 1.04
    plant.scale = Vector3.ONE * 2.46
    await shot("wayside", 1.046, 4.72, .27)
    quit()
