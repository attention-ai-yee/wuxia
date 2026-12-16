extends SceneTree


func _initialize() -> void:
    call_deferred("inspect")


func inspect() -> void:
    var stage := Node3D.new()
    root.add_child(stage)
    var we := WorldEnvironment.new()
    var e := Environment.new()
    e.background_mode = Environment.BG_COLOR
    e.background_color = Color("586678")
    e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    e.ambient_light_color = Color("e9e3d4")
    e.ambient_light_energy = .74
    we.environment = e
    stage.add_child(we)
    var key := DirectionalLight3D.new()
    key.rotation_degrees = Vector3(-30, -42, 3)
    key.light_energy = 1.82
    key.shadow_enabled = true
    stage.add_child(key)
    var rim := DirectionalLight3D.new()
    rim.rotation_degrees = Vector3(-32, 155, 0)
    rim.light_energy = 2.3
    rim.light_color = Color("ffdcab")
    stage.add_child(rim)
    var cam := Camera3D.new()
    stage.add_child(cam)
    cam.position = Vector3(0, 1.21, 5.97)
    cam.fov = 21
    cam.look_at(Vector3(0, .951, 0))
    var units = []
    for i in 3:
        var m: Node3D = load("res://assets/characters/shen_xingzhou.glb").instantiate()
        stage.add_child(m)
        m.position.x = (i - 1) * 1.41
        m.rotation.y = [PI + .38, .34, PI - .24][i]
        m.find_child("RainHat", true, false).visible = i != 2
        m.find_child("Topknot", true, false).visible = i == 2
        units.append(m)
    for pose in ["Idle", "Run", "Light1"]:
        for i in 3:
            var a: AnimationPlayer = units[i].get_node("AnimationPlayer")
            a.play(pose)
            a.advance(a.current_animation_length * [.14, .36, .59][i])
            a.pause()
        await create_timer(.36).timeout
        await RenderingServer.frame_post_draw
        root.get_texture().get_image().save_png(OS.get_cmdline_user_args()[0] + "/" + pose + ".png")
    quit()
