extends RefCounted
## Secondary motion in the character's rest frame. The original animation is
## restored before every sample so offsets cannot accumulate on unkeyed bones.
const JOINTS := ["Queue", "Jade", "Cape", "Tail", "Silk0", "Silk1", "Silk2", "Silk3", "Silk4", "Silk5"]
const FACE_KEYS := ["Blink", "Resolve", "Wince", "GlanceL", "GlanceR"]
var ids: Array[int] = []
var bind: Array[Quaternion] = []
var base: Array[Quaternion] = []
var channels: Array[int] = []
var side := 0.
var side_speed := 0.
var fan := 0.
var fan_speed := 0.
var time := 0.
var focus := 0.
var pain := 0.
var eyes := 0.
var prev_yaw := INF
var next_blink := 3.03
var last_pose := ""
var crossfade: Array[Transform3D] = []
var outgoing: Array[Transform3D] = []
var prior: Array[Transform3D] = []
var prev_dt := .0167
var turn_lag := 0.
var lean := 0.
var speed_last := 0.
var body_ids: Array[int] = []
var body_base: Array[Quaternion] = []
var left_blend := 0.
var blend_length := .108


func _init(skel: Skeleton3D, face: MeshInstance3D) -> void:
    for bone in ["Spine", "Chest", "Head"]:
        body_ids.append(skel.find_bone(bone))
    for key in JOINTS:
        var i := skel.find_bone(key)
        assert(i >= 0, "Missing secondary joint " + key)
        ids.append(i)
        bind.append(skel.get_bone_global_rest(i).basis.orthonormalized().get_rotation_quaternion())
    for name_ in FACE_KEYS:
        var idx := face.find_blend_shape_by_name(name_)
        assert(idx >= 0, "Missing facial shape " + name_)
        channels.append(idx)


func restore(skel: Skeleton3D) -> void:
    for j in base.size():
        skel.set_bone_pose_rotation(ids[j], base[j])
    base.clear()
    for i in body_base.size():
        skel.set_bone_pose_rotation(body_ids[i], body_base[i])
    body_base.clear()


func reset() -> void:
    prev_yaw = INF
    side = 0.
    fan = 0.
    side_speed = 0.
    fan_speed = 0.
    eyes = 0.
    turn_lag = 0.
    lean = 0.
    speed_last = 0.
    outgoing.clear()
    prior.clear()
    crossfade.clear()
    left_blend = 0.


# Cache the outgoing velocity as well as the pose. The next clip keeps a
# short continuation of the previous motion instead of stopping for a blend.
func transition(skel: Skeleton3D, before: String, after: String, restart := false) -> void:
    if before == after and not restart:
        return
    crossfade.clear()
    outgoing.clear()
    left_blend = 0.
    if prior.size() != skel.get_bone_count():
        return
    if before.begins_with("Wind") and after in ["Light1", "Heavy", "Light3"]:
        return
    if after.is_empty() or after == "Ready":
        blend_length = .137
    elif after.begins_with("Dodge") or after in ["Hurt", "Parry", "Guard"]:
        blend_length = .063
    elif after in ["Light1", "Light2", "Pursuit", "Jump", "DoubleJump"]:
        blend_length = .084
    elif after == "Broken" or after == "Finisher":
        blend_length = .113
    else:
        blend_length = .101
    left_blend = blend_length
    for i in skel.get_bone_count():
        var a := skel.get_bone_pose(i)
        var q := a.basis.get_rotation_quaternion()
        var diff := (prior[i].basis.get_rotation_quaternion().inverse() * q).normalized()
        if diff.w < 0.:
            diff = -diff
        var ahead := Quaternion.IDENTITY.slerp(
            diff, minf(.024 / maxf(prev_dt, .006), .213 / maxf(.001, diff.get_angle()))
        )
        var offset := (a.origin - prior[i].origin).limit_length(.023)
        outgoing.append(Transform3D(Basis(q * ahead), a.origin + offset))
        crossfade.append(a)


func cache_pose(skel: Skeleton3D) -> void:
    prior.resize(skel.get_bone_count())
    for i in prior.size():
        prior[i] = skel.get_bone_pose(i)


func animate(
    skel: Skeleton3D, face: MeshInstance3D, dt: float, yaw: float, speed: float, pose: String
) -> void:
    time += dt
    prev_dt = dt
    if left_blend > 0.:
        left_blend = maxf(0., left_blend - dt)
        var t := 1. - left_blend / blend_length
        var follow := clampf(t * blend_length / .024, 0., 1.)
        var weight := smoothstep(0., 1., t)
        for i in crossfade.size():
            var departure := crossfade[i].interpolate_with(outgoing[i], follow)
            skel.set_bone_pose(i, departure.interpolate_with(skel.get_bone_pose(i), weight))
        if left_blend <= 0.:
            crossfade.clear()
            outgoing.clear()
    var turn := 0.
    if is_finite(prev_yaw) and dt > 0.:
        turn = clampf(angle_difference(prev_yaw, yaw) / dt, -8., 8.)
    prev_yaw = yaw
    var cutting := pose.begins_with("Light") or pose in ["Heavy", "Parry", "Ultimate", "Finisher", "Pursuit"]
    if pose != last_pose:
        if cutting:
            side_speed += 2.4 if pose in ["Light2", "Pursuit"] else -2.1
        if pose.begins_with("Dodge") or pose in ["Jump", "DoubleJump", "Pursuit"]:
            fan_speed += 3.2
        last_pose = pose
    # Let the gaze arrive before the shoulders when turning. Tags that lock a
    # blade to its contact frame damp the turn overlay almost completely.
    var free := pose.is_empty() or pose.begins_with("Step") or pose in ["Ready", "Sneak"]
    var weight_turn := 1. if free else .12 if cutting else .38
    turn_lag = lerpf(turn_lag, clampf(turn / 7., -1., 1.) * weight_turn, 1. - exp(-dt * 14.))
    var accel := (speed - speed_last) / maxf(dt, .001)
    speed_last = speed
    lean = lerpf(lean, clampf(accel / 74., -.7, 1.) if free else .0, 1. - exp(-dt * 11.))
    for i in body_ids.size():
        var q := skel.get_bone_pose_rotation(body_ids[i])
        body_base.append(q)
        var twist: float = [-.071, -.046, .226][i] * turn_lag
        var bank: float = [.051, .072, -.079][i] * turn_lag * clampf(speed / 6., .24, 1.)
        var flex: float = [-.076, -.053, .074][i] * lean
        skel.set_bone_pose_rotation(
            body_ids[i], (q * Quaternion.from_euler(Vector3(flex, twist, bank))).normalized()
        )
    # Bounded critically damped response. A stop lets the loose end settle
    # behind the wearer. A fast change of heading produces lateral lag.
    var gust := .063 * sin(time * 2.3) + .034 * sin(time * 4.7)
    var hanging := clampf(speed / 11., 0., 1.) + .13 * float(cutting)
    var left := minf(dt, .088)
    while left > 0.:
        var step := minf(left, 1. / 120.)
        left -= step
        side_speed += ((-turn * .105 - side) * 98. - side_speed * 13.7) * step
        side = clampf(side + side_speed * step, -.83, .83)
        fan_speed += ((hanging - fan) * 91. - fan_speed * 14.1) * step
        fan = clampf(fan + fan_speed * step, -.037, 1.21)
    for j in ids.size():
        var q := skel.get_bone_pose_rotation(ids[j])
        base.append(q)
        var offset: Vector3
        match j:
            0:
                offset = Vector3(-.091 * fan, .188 * side, .218 * side + gust * .43)
            1:
                offset = Vector3(-.146 * fan, -.17 * side, .128 * side)
            2:
                offset = Vector3(-.071 * fan, .124 * side, .043 * side)
            3:
                offset = Vector3(-.11 * fan + gust * .38, .37 * side + gust, .083 * side)
            _:
                var s := float(j - 4) / 5.
                offset = Vector3(
                    -.042 * fan + gust * .25,
                    .161 * side + .029 * sin(time * 3.64 - s * 4.1),
                    .071 * fan + .044 * sin(time * 3.13 - s * 3.6)
                )
        var change := Quaternion.from_euler(offset)
        skel.set_bone_pose_rotation(ids[j], (q * bind[j].inverse() * change * bind[j]).normalized())

    var tense := (
        cutting
        or pose.begins_with("Step")
        or pose.begins_with("Guard")
        or pose.begins_with("Dodge")
        or pose in ["Ready", "Hurt"]
    )
    focus = lerpf(focus, 1. if tense else .072, 1. - exp(-dt * (11. if tense else 4.4)))
    pain = lerpf(pain, 1. if pose == "Hurt" else 0., 1. - exp(-dt * 16.))
    var gaze := clampf(-turn * .112, -.891, .891)
    if not tense:
        gaze += .129 * sin(time * 1.024) + .233 * sin(time * .607) * smoothstep(.36, .74, sin(time * 2.139))
    eyes = lerpf(eyes, gaze, 1. - exp(-dt * 9.8))
    next_blink -= dt
    if next_blink <= 0.:
        next_blink = 3.42 + .95 * sin(time * .858)
    if cutting and next_blink < .27:
        next_blink = .344
    var shut := smoothstep(0., .9, 1. - absf(clampf(next_blink / .151, 0., 1.) * 2. - 1.))
    shut = maxf(shut, pain * .776)
    var shift := eyes * (1. - shut)
    var values := [shut, focus * (1. - pain), pain, maxf(0., -shift), maxf(0., shift)]
    for i in channels.size():
        face.set_blend_shape_value(channels[i], values[i])
