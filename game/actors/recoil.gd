extends RefCounted
## A small additive reaction on top of the sampled clip. Feet and collider
## stay planted. Restore before sampling even when an animation omits a bone.
const BONES := ["Spine", "Chest", "Neck", "Head", "ClavicleR", "ClavicleL"]
var ids: Array[int] = []
var rest: Array[Quaternion] = []
var original: Array[Quaternion] = []
var elapsed := 0.
var duration := 0.
var bend := Vector3.ZERO
var twist := 0.
var guard := false
var face := 0.


func _init(s: Skeleton3D) -> void:
    for name_ in BONES:
        var id := s.find_bone(name_)
        ids.append(id)
        rest.append(s.get_bone_global_rest(id).basis.orthonormalized().get_rotation_quaternion())


func restore(s: Skeleton3D) -> void:
    for i in original.size():
        s.set_bone_pose_rotation(ids[i], original[i])
    original.clear()


func reset(s: Skeleton3D) -> void:
    restore(s)
    elapsed = 0.
    duration = 0.
    face = 0.


func strike(local: Vector3, power: float, side: float, blocked: bool) -> void:
    guard = blocked
    elapsed = 0.
    duration = .185 if guard else .244 + power * .094
    bend = Vector3(local.z, 0., -local.x) * (.112 if guard else .304) * power
    twist = side * power * (.13 if guard else .31)
    face = 0. if guard else minf(1., power * .98)


func pose(s: Skeleton3D, dt: float) -> void:
    if duration <= 0.:
        return
    elapsed += dt
    var t := minf(1., elapsed / duration)
    if t >= 1.:
        duration = 0.
        face = 0.
        return
    # Fast impact, delayed head movement, then a small settling overshoot.
    var drive := (
        (.44 + .56 * smoothstep(0., .17, t)) * (1. - smoothstep(.16, .74, t))
        - .105 * sin(PI * smoothstep(.49, 1., t))
    )
    var follow := smoothstep(0., .285, t) * (1. - smoothstep(.29, .91, t))
    face *= 1. - smoothstep(.22, .88, t)
    for i in ids.size():
        var q := s.get_bone_pose_rotation(ids[i])
        original.append(q)
        var delta := Vector3.ZERO
        match i:
            0:
                delta = (bend * .43 + Vector3.UP * twist * .31) * drive
            1:
                delta = (bend * .55 + Vector3.UP * twist * .67) * drive
            2:
                delta = (bend * .19 + Vector3.UP * twist * .22) * (follow - drive * .53)
            3:
                delta = (bend * .21 + Vector3.UP * twist * .28) * (follow - drive * 1.1)
            4:
                delta = Vector3(-.128 if guard else -.067, twist * .47, .067) * drive
            5:
                delta = Vector3(-.059, -twist * .28, -.033) * drive
        var kick := rest[i].inverse() * Quaternion.from_euler(delta) * rest[i]
        s.set_bone_pose_rotation(ids[i], (q * kick).normalized())
