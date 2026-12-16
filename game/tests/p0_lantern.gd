extends Node
const DISPLAY := preload("res://assets/fonts/brush.ttf")
const BODY := preload("res://assets/fonts/noto.ttf")
const LAMP := preload("res://assets/props/lantern.glb")
var item: Node3D
var elapsed := 0.0


func _ready() -> void:
    InputMap.add_action("interact")
    var key := InputEventKey.new()
    key.physical_keycode = KEY_E
    InputMap.action_add_event("interact", key)
    var world := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("#0c202b")
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color("#ffdfb3")
    env.ambient_light_energy = 0.87
    env.glow_enabled = true
    world.environment = env
    add_child(world)
    var cam := Camera3D.new()
    add_child(cam)
    cam.position = Vector3(0, 1.57, 3.42)
    cam.look_at(Vector3(-.59, 1.52, 0))
    cam.fov = 39
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-28, 26, 0)
    sun.light_energy = 1.12
    sun.shadow_enabled = true
    add_child(sun)
    var floor_body := StaticBody3D.new()
    var floor_shape := CollisionShape3D.new()
    floor_shape.shape = BoxShape3D.new()
    floor_body.add_child(floor_shape)
    add_child(floor_body)
    floor_body.position.y = -.5
    var floor_mesh := MeshInstance3D.new()
    floor_mesh.mesh = PlaneMesh.new()
    floor_mesh.scale = Vector3(18, 1, 16)
    floor_mesh.material_override = StandardMaterial3D.new()
    floor_mesh.material_override.albedo_color = Color("#29434c")
    add_child(floor_mesh)
    item = LAMP.instantiate()
    item.position = Vector3(.38, 1.72, 0)
    add_child(item)
    var light := OmniLight3D.new()
    light.light_color = Color("ff832e")
    light.light_energy = 2.3
    light.omni_range = 3.4
    item.add_child(light)
    for line in [["剑隐千山", 110, 210, 306], ["青溪镇    /    灯市初明", 32, 225, 457], ["按 E 转动花灯", 23, 225, 546]]:
        var label = Label.new()
        label.text = line[0]
        label.add_theme_font_override("font", DISPLAY if line[1] > 50 else BODY)
        label.add_theme_font_size_override("font_size", line[1])
        label.position = Vector2(line[2], line[3])
        label.modulate = Color("ffdd9b")
        add_child(label)
    var tassel: MeshInstance3D = item.find_child("Tassel", true, false)
    assert(tassel != null)
    print("NATIVE P0 ", RenderingServer.get_video_adapter_name(), " tassel: ", tassel.get_aabb())
    if OS.get_cmdline_user_args().size():
        await get_tree().create_timer(1.0).timeout
        await RenderingServer.frame_post_draw
        var im := get_viewport().get_texture().get_image()
        print("CAPTURE ", im.save_png(OS.get_cmdline_user_args()[0]))
        get_tree().quit()


func _process(dt: float) -> void:
    elapsed += dt
    if Input.is_action_pressed("interact"):
        item.rotate_y(dt)
