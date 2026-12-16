extends SceneTree
const Appearance = preload("res://actors/appearance.gd")


func _initialize() -> void:
    call_deferred("test")


func test() -> void:
    var a := Appearance.new()
    root.add_child(a)
    var bad := 0
    for clip: String in ["Light1", "Light2", "Light3", "Heavy", "Ultimate", "Guard", "Hurt", "Jump", "Glide"]:
        var positions: Array = []
        var count := 0
        for i in 21:
            a.animate(1. / 60., 0., clip, i / 20.)
            a.skeleton.force_update_all_bone_transforms()
            var tip := a.skeleton.get_bone_global_pose(a.skeleton.find_bone("BladeTip")).origin
            positions.append(tip)
        var span: float = 0.
        for p: Vector3 in positions:
            span = maxf(span, p.distance_to(positions[0]))
        var contact: int = 10 if clip == "Heavy" else 8
        print(
            "MOTION ",
            clip,
            " distance=",
            snappedf(span, .001),
            " bind=",
            positions[0],
            " contact=",
            positions[contact],
            " last=",
            positions[20]
        )
        if clip in ["Light1", "Light2", "Light3", "Heavy", "Ultimate"] and span < 1:
            bad += 1
    var first: Vector3
    var dist := 0.
    for i in 60:
        a.animate(1. / 60., 10.64)
        a.skeleton.force_update_all_bone_transforms()
        var p := a.skeleton.get_bone_global_pose(a.skeleton.find_bone("FootL")).origin
        if i == 12:
            first = p
        if i > 12:
            dist = maxf(dist, first.distance_to(p))
    print("Run, left foot travel = ", dist)
    if dist < .35:
        bad += 1
    a.queue_free()
    await process_frame
    print("Motion errors ", bad)
    quit(bad)
