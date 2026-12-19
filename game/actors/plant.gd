extends RefCounted
## Keep a weighted foot on the same world point while the body turns. The
## baked ankle height is preserved. A lifting foot releases the pin gradually.
var legs: Array[Dictionary] = []
var restore_pose: Dictionary = {}
var corrections := 0
var greatest_shift := 0.


func _init(s: Skeleton3D) -> void:
    for suffix in ["L", "R"]:
        var a := s.find_bone("Thigh" + suffix)
        var b := s.find_bone("Shin" + suffix)
        var c := s.find_bone("Foot" + suffix)
        legs.append({"hip": a, "knee": b, "ankle": c, "pin": Vector3.ZERO, "active": false, "weight": 0.})


func restore(s: Skeleton3D) -> void:
    for i in restore_pose:
        s.set_bone_pose_rotation(i, restore_pose[i])
    restore_pose.clear()


func reset(s: Skeleton3D) -> void:
    restore(s)
    for leg in legs:
        leg.weight = 0.
        leg.active = false


func apply(s: Skeleton3D, dt: float, contact: bool) -> void:
    var frame := s.global_transform
    var inv := frame.affine_inverse()
    for leg in legs:
        var a: int = leg.hip
        var b: int = leg.knee
        var c: int = leg.ankle
        var ankle := s.get_bone_global_pose(c)
        var foot := frame * ankle.origin
        var touch := contact and ankle.origin.y < (.17 if leg.active else .127)
        if touch and not leg.active:
            leg.pin = foot
        leg.active = touch
        leg.weight = move_toward(leg.weight, 1. if touch else 0., dt * (17. if touch else 21.))
        if leg.weight <= 0.:
            continue
        var drift: Vector3 = leg.pin - foot
        drift.y = 0.
        # Give up an unreachable point during a lunge. Retain a small amount
        # of drag, so the boot settles instead of popping across the floor.
        drift = drift.limit_length(.168)
        leg.pin = foot + drift
        if drift.length_squared() < .000009:
            continue
        var hip := s.get_bone_global_pose(a)
        var knee := s.get_bone_global_pose(b)
        var upper := knee.origin - hip.origin
        var lower := ankle.origin - knee.origin
        var want := inv * (foot + drift * float(leg.weight)) - hip.origin
        want = want.limit_length(upper.length() + lower.length() - .002)
        if want.length() < .14:
            continue
        var axis := want.normalized()
        var pole := upper - axis * upper.dot(axis)
        if pole.length_squared() < .00032:
            continue
        var n: float = (
            (upper.length_squared() - lower.length_squared() + want.length_squared()) / (2. * want.length())
        )
        var mid := axis * n + pole.normalized() * sqrt(maxf(0., upper.length_squared() - n * n))
        var thigh_rot := (
            Quaternion(upper.normalized(), mid.normalized()) * hip.basis.get_rotation_quaternion()
        )
        var calf_rot := (
            Quaternion(lower.normalized(), (want - mid).normalized()) * knee.basis.get_rotation_quaternion()
        )
        var parent := s.get_bone_global_pose(s.get_bone_parent(a)).basis.get_rotation_quaternion()
        for id in [a, b, c]:
            restore_pose[id] = s.get_bone_pose_rotation(id)
        s.set_bone_pose_rotation(a, (parent.inverse() * thigh_rot).normalized())
        s.set_bone_pose_rotation(b, (thigh_rot.inverse() * calf_rot).normalized())
        s.set_bone_pose_rotation(c, (calf_rot.inverse() * ankle.basis.get_rotation_quaternion()).normalized())
        greatest_shift = maxf(greatest_shift, drift.length())
        corrections += 1
