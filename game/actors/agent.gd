class_name JYAgent
extends CharacterBody3D
const Footing = preload("res://actors/plant.gd")
var footing: Footing
const Visual = preload("res://actors/appearance.gd")
var db: JYCatalog = preload("res://data/catalog.tres")
var view: JYAppearance
var heading := 0.0
var desired := Vector2.ZERO
var impulse := Vector2.ZERO
var roofs: JYRoofs
var on_roof := false
var touchdown := 0
var landing_speed := 0.
# A first hop rises 1.40 m. The second press takes effect immediately.
# A tap clears a small obstacle, a sustained press clears the inn ridge.
const TAKEOFF := 7.85
const AIR_TAP := 6.72
const AIR_FULL := 18.35
const TAP_WINDOW := .07
const LIFT_DURATION := .50
const GRAVITY := 21.
var lifting := false
var lift_time := 0.
var jump_base_y := 0.
var launch_vy := TAKEOFF
var altitude := 0.
var vy := 0.
var jump_count := 0
var landing := 0.
var state := ""
var elapsed := 0.
var duration := 0.
var struck := false
var combo := 0
var charge := 0.
var charging := false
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
var walk_velocity := Vector2.ZERO
var dodge_pose := "Dodge"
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
    if DisplayServer.get_name() != "headless":
        footing = Footing.new(view.skeleton)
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
    if footing:
        footing.reset(view.skeleton)
    if view.movement:
        view.movement.reset()
    if view.reaction:
        view.reaction.reset(view.skeleton)
    altitude = 0
    landing = 0.
    landing_speed = 0.
    on_roof = false
    vy = 0
    jump_count = 0
    lifting = false
    lift_time = 0.
    heading = yaw
    rotation.y = -yaw
    velocity = Vector3.ZERO
    desired = Vector2.ZERO
    foot_phase = 0.
    foot_axis = ""
    walk_velocity = Vector2.ZERO
    impulse = Vector2.ZERO
    reset_physics_interpolation()


func leap() -> void:
    # A second tap while still rising adds lift instead of resetting the
    # velocity. Fast double taps and a press near the apex both work.
    if jump_count == 0:
        jump_base_y = position.y
    jump_count += 1
    lifting = jump_count == 2
    lift_time = 0.
    var boost := TAKEOFF if jump_count == 1 else AIR_TAP if jump_count == 2 else 11.24
    vy = sqrt(pow(maxf(0., vy), 2.) + boost * boost)
    launch_vy = vy
    on_roof = false
    landing = 0.


func release_lift() -> void:
    # Re-pressing can glide on descent, but cannot restart this boost.
    lifting = false


func sustain_lift(dt: float, held: bool) -> void:
    if not lifting:
        return
    if not held or vy <= 0. or jump_count != 2:
        release_lift()
        return
    # Give only this tick's share of the available kinetic energy. Releasing
    # leaves the current velocity intact, so the arc continues under gravity.
    var before := smoothstep(TAP_WINDOW, LIFT_DURATION, lift_time)
    lift_time = minf(lift_time + dt, LIFT_DURATION)
    var added := smoothstep(TAP_WINDOW, LIFT_DURATION, lift_time) - before
    var next_vy := sqrt(vy * vy + added * (AIR_FULL * AIR_FULL - AIR_TAP * AIR_TAP))
    # Keep the spin and landing pose in phase with the extended ascent.
    launch_vy += next_vy - vy
    vy = next_vy
    if is_equal_approx(lift_time, LIFT_DURATION):
        lift_time = LIFT_DURATION
        release_lift()


func settle(p: Vector2, yaw: float, saved_height: float) -> bool:
    if not roofs:
        return false
    var y := roofs.height(p, saved_height + .31)
    if not is_finite(y) or absf(y - saved_height) > .31 or y <= db.height(p) + .45:
        return false
    locate(p, yaw)
    position.y = y
    altitude = y - db.height(p)
    on_roof = true
    reset_physics_interpolation()
    return true


func vertical(dt: float, glide: bool) -> void:
    var ground := db.height(pos())
    if on_roof:
        var tile := roofs.height(pos(), position.y + .39)
        if is_finite(tile) and absf(tile - position.y) < .46 and tile > ground:
            position.y = tile
            altitude = tile - ground
            return
        # Stepping outside the eave starts a real descent, leaving the
        # remaining air step available.
        on_roof = false
        jump_count = 1
        jump_base_y = position.y
        launch_vy = TAKEOFF
        vy = 0.
    if jump_count == 0:
        position.y = ground
        altitude = 0.
        return
    var before := position.y
    vy -= GRAVITY * dt
    if glide:
        vy = maxf(vy, -2.12)
    var next_y := before + vy * dt
    var floor_y := ground
    if vy <= 0. and roofs and before > ground + .45:
        var support := roofs.height(pos(), before + .23)
        if is_finite(support):
            floor_y = maxf(ground, support)
    if vy <= 0. and next_y <= floor_y + .001:
        position.y = floor_y
        on_roof = floor_y > ground + .001
        landing_speed = -vy
        vy = 0.
        jump_count = 0
        lifting = false
        lift_time = 0.
        landing = .18
        touchdown += 1
    else:
        position.y = maxf(next_y, ground)
    altitude = maxf(0., position.y - ground)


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
    if action == "Dodge":
        var local := direction.rotated(-heading)
        if absf(local.x) > .64:
            dodge_pose = "DodgeRight" if local.x > 0. else "DodgeLeft"
        else:
            dodge_pose = "DodgeForward" if local.y < 0. else "Dodge"
    charge = 0.
    charging = false
    duration = length
    elapsed = 0.
    struck = false


func tick(dt: float, glide := false) -> void:
    if disabled:
        return
    var start := pos()
    var stride := desired
    if state in ["", "Guard"] and jump_count == 0:
        # A few ticks to transfer the weight of a planted foot. Dashing,
        # being struck and jumping bypass ground acceleration.
        var braking := (
            desired.length_squared() < walk_velocity.length_squared() or desired.dot(walk_velocity) < 0.
        )
        walk_velocity = walk_velocity.move_toward(desired, (116. if braking else 86.) * dt)
        stride = walk_velocity
    else:
        walk_velocity = Vector2.ZERO
    stride += impulse
    if stride.length_squared() > .0001:
        velocity = Vector3(stride.x, 0, stride.y)
        move_and_slide()
        position.x = clampf(position.x, -db.LIMIT, db.LIMIT)
        position.z = clampf(position.z, -db.LIMIT, db.LIMIT)
        if roofs and jump_count > 0 and roofs.blocks_gable(pos(), position.y):
            # Slide along the gable until the feet clear the tiles.
            if not roofs.blocks_gable(Vector2(start.x, position.z), position.y):
                position.x = start.x
            elif not roofs.blocks_gable(Vector2(position.x, start.y), position.y):
                position.z = start.y
            else:
                position.x = start.x
                position.z = start.y
    speed = minf(10.64, start.distance_to(pos()) / maxf(dt, .00001))
    impulse = impulse.move_toward(Vector2.ZERO, dt * 42)
    landing = maxf(0, landing - dt)
    vertical(dt, glide)
    var quick_turn := arcing() or state in ["Guard", "Parry", "Dodge", "Wind"]
    var limit := (22. if quick_turn else 11.7) * dt
    var turn := angle_difference(rotation.y, -heading) * (1. - exp(-dt * (25. if quick_turn else 16.)))
    rotation.y += clampf(turn, -limit, limit)
    var pose := dodge_pose if state == "Dodge" else state
    var k := phase()
    if pose == "":
        k = -1
        if glide:
            pose = "Glide"
        elif jump_count > 0:
            pose = "DoubleJump" if jump_count > 1 else "Jump"
            k = clampf((launch_vy - vy) / (2. * launch_vy), 0., 1.)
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
    if engaged and pose in ["", "Guard"] and speed > 1.2 and speed <= 6.25 and jump_count == 0:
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
    if footing:
        footing.restore(view.skeleton)
    view.animate(dt, speed, pose, k)
    if footing:
        var grounded := (
            jump_count == 0 and state not in ["Down", "Dodge", "Pursuit", "Ultimate", "Hurt"] and speed < 7.1
        )
        footing.apply(view.skeleton, dt, grounded and (engaged or arcing() or speed < .05))
    desired = Vector2.ZERO
    desired_pose = ""
