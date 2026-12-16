class_name JYAgent
extends CharacterBody3D
const Visual = preload("res://actors/appearance.gd")
var db: JYCatalog = preload("res://data/catalog.tres")
var view: JYAppearance
var heading := 0.0
var desired := Vector2.ZERO
var impulse := Vector2.ZERO
var altitude := 0.
var vy := 0.
var jump_count := 0
var landing := 0.
var state := ""
var elapsed := 0.
var duration := 0.
var struck := false
var combo := 0
var cooldown := 0.
var kind: int = 0
var hp: int = 120
var cap: int = 120
var guard := false
var stack := 0
var posture := 100
var pattern := 0
var enraged := false
var power := false
var nova := false
var reach := 3.0
var direction := Vector2.ZERO
var speed := 0.0
var foot_phase := 0.
var foot_axis := ""
var recovering := false
var desired_pose := ""
var disabled := false
var engaged := false
var technique := "Light1"
var wind_time := 0.
var sweep_time := .51
var cue_played := false
var committed := false
var executed := false
var chain := false
var riposte_pending := false
var riposting := false
var label: String = "沈行舟"


func _init(id := 0) -> void:
    kind = id
    label = ["沈行舟", "赤衣卫", "听雨使", "谢孤鸿"][id]
    cap = [120, 132, 310, 970][id]
    hp = cap
    view = Visual.new(["player", "guard", "rain", "master"][id])
    add_child(view)
    collision_layer = 2
    collision_mask = 1
    motion_mode = CharacterBody3D.MOTION_MODE_FLOATING
    var col := CollisionShape3D.new()
    var shape := CapsuleShape3D.new()
    shape.height = 1.76
    shape.radius = .312
    col.shape = shape
    col.position.y = .9
    add_child(col)


func locate(p: Vector2, yaw: float) -> void:
    position = db.point(p)
    if view.movement:
        view.movement.reset()
    altitude = 0
    vy = 0
    jump_count = 0
    heading = yaw
    rotation.y = -yaw
    velocity = Vector3.ZERO
    desired = Vector2.ZERO
    foot_phase = 0.
    foot_axis = ""
    impulse = Vector2.ZERO
    reset_physics_interpolation()


func pos() -> Vector2:
    return Vector2(position.x, position.z)


func aim(p: Vector2) -> void:
    heading = db.bearing(pos(), p)


func face_dir() -> Vector2:
    return db.forward(heading)


func phase() -> float:
    return clampf(elapsed / maxf(duration, .0001), 0., 1.)


func contact() -> float:
    return .51 if state in ["Heavy", "Finisher"] else .405


func arcing() -> bool:
    return state.begins_with("Light") or state in ["Heavy", "Ultimate", "Finisher", "Pursuit"]


func swing_start() -> float:
    return .257 if technique == "Heavy" else .16


func wind_delay() -> float:
    var fraction := .51 if technique == "Heavy" else .405
    return sweep_time * (fraction - swing_start())


func impact_in() -> float:
    if state == "Wind":
        return maxf(0., duration - elapsed) + wind_delay()
    if arcing() and not struck:
        return maxf(0., duration * contact() - elapsed)
    return INF


func technique_name() -> String:
    if riposting:
        return "截云"
    if nova:
        return "回风斩"
    if power:
        return "落霞"
    if chain:
        return "叠浪"
    return ["", "逐风", "穿雨", "听雪"][kind]


func cone() -> float:
    return PI if nova else 1.96 if power else 1.4


func covers(where: Vector2, from: Vector2) -> bool:
    var relative := where - from
    if relative.length_squared() > reach * reach:
        return false
    if relative.length_squared() < .001 or nova:
        return true
    return absf(angle_difference(heading, db.bearing(from, where))) <= cone()


func change(action: String, length := 0.) -> void:
    state = action
    duration = length
    elapsed = 0.
    struck = false


func tick(dt: float, glide := false) -> void:
    if disabled:
        return
    var start := pos()
    var stride := desired + impulse
    if stride.length_squared() > .0001:
        velocity = Vector3(stride.x, 0, stride.y)
        move_and_slide()
        position.x = clampf(position.x, -db.LIMIT, db.LIMIT)
        position.z = clampf(position.z, -db.LIMIT, db.LIMIT)
    speed = minf(10.64, start.distance_to(pos()) / maxf(dt, .00001))
    impulse = impulse.move_toward(Vector2.ZERO, dt * 42)
    landing = maxf(0, landing - dt)
    if altitude > 0.0 or vy > 0.0:
        vy -= 21 * dt
        if glide:
            vy = maxf(vy, -2.12)
        altitude = maxf(0., altitude + vy * dt)
        if altitude <= 0:
            vy = 0
            jump_count = 0
            landing = .18
    position.y = db.height(pos()) + altitude
    rotation.y = lerp_angle(rotation.y, -heading, 1. - exp(-dt * 23.0))
    var pose := state
    var k := phase()
    if pose == "":
        k = -1
        if glide:
            pose = "Glide"
        elif jump_count > 0:
            pose = "DoubleJump" if jump_count > 1 else "Jump"
            k = clampf((8.44 - vy) / 16.88, 0., 1.)
        elif landing > 0 and speed < 2.:
            pose = "Land"
            k = 1. - landing / .18
        elif guard:
            pose = "Guard"
        elif engaged and speed < 1.25:
            pose = "Ready"
        else:
            pose = desired_pose
    if pose in ["Ready", "Guard", "Fish", "Sneak", "Glide"]:
        k = -1.
    # Select the planted direction from motion after collision resolution.
    # Keep the step phase across direction changes, including transitions into
    # a moving guard. Sprinting and open exploration retain their normal gait.
    if kind == 0 and engaged and pose in ["", "Guard"] and speed > 1.2 and speed <= 6.25 and jump_count == 0:
        var travel := (pos() - start).rotated(-heading)
        if (
            absf(travel.x) > absf(travel.y) * 1.124
            or (absf(travel.x) > .866 * absf(travel.y) and foot_axis in ["Left", "Right"])
        ):
            foot_axis = "Right" if travel.x > 0 else "Left"
        else:
            foot_axis = "Back" if travel.y > 0 else "Forward"
        var period := 1.89 if foot_axis in ["Left", "Right"] else 2.23
        var frequency := clampf(speed / period, 1.08, 2.533)
        foot_phase = fposmod(foot_phase + frequency * dt, 1.)
        pose = ("Guard" if pose == "Guard" else "Step") + foot_axis
        k = foot_phase
    if pose == "Wind":
        pose = "WindSpin" if nova else "WindHeavy" if power else "Wind"
    if pose == "Down":
        pose = "Broken" if kind == 3 else "Hurt"
        var lower := smoothstep(.0, .67, k)
        view.rotation.z = .0 if kind == 3 else lower * 1.53
        view.position.y = -.25 * lower if kind == 3 else 0.
        if kind and k > .28:
            view.fade_near(smoothstep(.28, .67, k))
    else:
        view.position.y = 0.
        view.rotation.z = 0.
    view.animate(dt, speed, pose, k)
    desired = Vector2.ZERO
    desired_pose = ""
