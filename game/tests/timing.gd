extends SceneTree
const Appearance = preload("res://actors/appearance.gd")


func _initialize() -> void:
    call_deferred("test")


func test() -> void:
    var a := Appearance.new()
    root.add_child(a)
    var bad := 0
    var profiles := {}
    for clip: String in [
        "Light1",
        "Light2",
        "Light3",
        "Heavy",
        "Ultimate",
        "Pursuit",
        "Finisher",
        "Guard",
        "Hurt",
        "Jump",
        "Glide"
    ]:
        if not a.player.has_animation(clip):
            print("Missing ", clip)
            bad += 1
            continue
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
        var contact: int = 10 if clip in ["Heavy", "Finisher"] else 8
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
        if clip in ["Light1", "Light2", "Light3", "Heavy", "Ultimate", "Pursuit", "Finisher"]:
            profiles[clip] = positions
            var at: Vector3 = positions[contact]
            if span < 1. or at.z > -1.35 or absf(at.x) > .5 or at.y < .48 or at.y > 1.79:
                print("Poor contact ", clip)
                bad += 1
    if profiles.Light1[5].distance_to(profiles.Light3[5]) < .42:
        bad += 1
        print("Light sequence has repeated motion")
    # The travel axis of each locked step must agree with its name.
    for suffix in ["Forward", "Back", "Left", "Right"]:
        for prefix in ["Step", "Guard"]:
            var pose: String = prefix + suffix
            if not a.player.has_animation(pose):
                print("Missing ", pose)
                bad += 1
                continue
            var start: Vector3
            var end: Vector3
            for tick in 31:
                a.animate(1. / 60., 0., pose, float(tick) / 30.)
                a.skeleton.force_update_all_bone_transforms()
                var foot := a.skeleton.get_bone_global_pose(a.skeleton.find_bone("FootR")).origin
                if tick == 3:
                    start = foot
                if tick == 13:
                    end = foot
            var axis: Vector3 = {
                "Forward": Vector3.FORWARD, "Back": Vector3.BACK, "Left": Vector3.LEFT, "Right": Vector3.RIGHT
            }[suffix]
            var travel := axis.dot(start - end)
            print("STEP ", pose, " ", snappedf(travel, .001))
            if travel < .15:
                bad += 1
    # The back-travel of a planted shoe must match world displacement. The
    # centre of the stance is unaffected by the toe roll at lift-off.
    for row in [["Walk", 2.18, .51], ["Sneak", 3.09, .467], ["Jog", 5.95, .292], ["Run", 10.64, .193]]:
        var pose: String = row[0]
        if not a.player.has_animation(pose):
            print("Missing ", pose)
            bad += 1
            continue
        var t0: float = row[2] * .233
        var t1: float = row[2] * .759
        var foot_at: Array[Vector3] = []
        for t in [t0, t1]:
            for j in 6:
                a.animate(1. / 60., 0., pose, t)
            a.skeleton.force_update_all_bone_transforms()
            foot_at.append(a.skeleton.get_bone_global_pose(a.skeleton.find_bone("FootR")).origin)
        var expected: float = a.player.get_animation(pose).length * (t1 - t0) * row[1]
        var observed := foot_at[1].z - foot_at[0].z
        print("GAIT ", pose, " travel ", snappedf(observed, .001), " world ", snappedf(expected, .001))
        if absf(expected - observed) > .055:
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
