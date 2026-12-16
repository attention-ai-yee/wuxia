extends SceneTree
const Valley = preload("res://world/valley.tscn")


func _initialize() -> void:
    call_deferred("inspect")


func inspect() -> void:
    var stage: JYValley = Valley.instantiate()
    root.add_child(stage)
    var start := Time.get_ticks_msec()
    stage.build()
    print("Built valley in ", Time.get_ticks_msec() - start, " ms")
    var cam := Camera3D.new()
    stage.add_child(cam)
    cam.fov = 54
    for view in [
        ["town", -10, 52, 0, 9.4],
        ["bridge", 11, 25, PI / 2, 9.4],
        ["night", 93, 40, 0, 20],
        ["snow", 78, -121, 0, 10]
    ]:
        var p: Vector3 = stage.db.point(Vector2(view[1], view[2]))
        var dir := Vector3(sin(view[3]), 0, -cos(view[3]))
        cam.position = p - dir * 5.32 + Vector3.UP * 2.94
        cam.look_at(p + dir * 1.19 + Vector3.UP * 1.14)
        stage.tick(.02, p, view[4])
        await create_timer(.6).timeout
        await RenderingServer.frame_post_draw
        print(
            view[0],
            " triangles ",
            Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME),
            " calls ",
            Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
        )
        root.get_texture().get_image().save_jpg(OS.get_cmdline_user_args()[0] + "/" + view[0] + ".jpg", .95)
    quit()
