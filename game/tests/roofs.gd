extends SceneTree
const Valley = preload("res://world/valley.tscn")
const Encounter = preload("res://combat/encounter.gd")
const Actor = preload("res://actors/agent.gd")
const Store = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
var passed := 0
var problems: Array[String] = []


func _initialize() -> void:
    call_deferred("run")


func check(ok: bool, label: String) -> void:
    if not ok:
        problems.append(label)
        print("FAIL ", label)
    else:
        passed += 1


func run() -> void:
    var w: JYValley = Valley.instantiate()
    root.add_child(w)
    w.build()
    var map := w.rooftops
    print("Roof instances ", map.entries.size(), " shared tile beds ", map.sheets.size())
    for g in map.entries:
        var center: Vector2 = g.area.get_center()
        var height := map.height(center)
        check(is_finite(height) and height > w.db.height(center) + 1.5, "tile bed for " + g.name)
    check(map.entries.size() > 30, "roof registry")
    var single := Vector2(0, 36)
    var inn := Vector2(-20, 42)
    var low := map.height(single)
    var high := map.height(inn)
    var eave := map.height(Vector2(-3.7, 36))
    print("Above ground ", low - 2.2, " / ", high - 2.2, " slope ", low - eave)
    check(absf(low - 2.2 - 4.91) < .15, "shop ridge")
    check(absf(high - 2.2 - 8.31) < .15, "upper inn ridge")
    check(low > eave + 1., "slope follows tile")
    check(not is_finite(map.height(Vector2(-10, 43))), "open street")
    check(not is_finite(map.height(single, 3.)), "no snapping from inside")
    var actor := Actor.new()
    var fight := Encounter.new()
    w.add_child(actor)
    w.add_child(fight)
    var save := Store.new("user://qa/roofs")
    var data := save.fresh()
    var game := Session.new(data)
    fight.setup(game, actor, w)
    await physics_frame
    var fly := func(frames: int, dir: Vector2, held_frames := 0) -> void:
        for i in frames:
            fight.tick(1. / 60., dir, false, false, false, false, i < held_frames)
    # Record the full arcs in open space. A held key may glide only after
    # a second press. Holding the second press should always reach the inn.
    for delay in [-1, 2, 12, 22, 32]:
        actor.locate(Vector2(-10, 42), PI / 2)
        var floor_height := actor.position.y
        var before := actor.touchdown
        game.qi = 100.
        fight.press("jump")
        var peak := 0.
        var frames := 0
        for frame in 220:
            if frame == delay:
                fight.press("jump")
                check(game.qi == 88., "one air step costs 12 qi")
            fight.tick(
                1. / 60.,
                Vector2.ZERO,
                false,
                false,
                false,
                false,
                delay < 0 or (frame >= delay and frame < delay + 30)
            )
            peak = maxf(peak, actor.position.y - floor_height)
            frames += 1
            if actor.jump_count == 0:
                break
        print(
            "JUMP delay=", delay, " rise=", snappedf(peak, .001), " duration=", snappedf(frames / 60., .001)
        )
        check(actor.touchdown == before + 1 and actor.jump_count == 0, "one landing " + str(delay))
        if delay < 0:
            check(peak >= 1.25 and peak <= 1.55, "low first jump")
            check(frames >= 40 and frames <= 48, "compact airtime")
            check(game.qi == 100., "normal jump is free")
        else:
            check(peak >= 8.85 and peak <= 9.75, "sufficient double jump height " + str(delay))
    var last_peak := 0.
    for held in [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 36, 48]:
        actor.locate(Vector2(-10, 42), PI / 2)
        var start_y := actor.position.y
        game.qi = 100.
        fight.press("jump")
        fly.call(12, Vector2.ZERO)
        fight.press("jump")
        var peak := 0.
        var phase := 0.
        var forward := true
        var constant_energy := true
        for frame in 195:
            var speed := actor.vy
            fight.tick(1. / 60., Vector2.ZERO, false, false, false, false, frame < held)
            peak = maxf(peak, actor.position.y - start_y)
            if actor.jump_count == 0:
                break
            var pose := (actor.launch_vy - actor.vy) / (2. * actor.launch_vy)
            if pose < phase - .0001:
                forward = false
            phase = pose
            if frame >= held and absf(actor.vy - speed + Actor.GRAVITY / 60.) > .0001:
                constant_energy = false
        print("HOLD ", held, " frames peak=", snappedf(peak, .001))
        check(forward and constant_energy, "no spin reversal or velocity cut " + str(held))
        check(
            not actor.lifting and actor.lift_time == 0. and actor.jump_count == 0,
            "lift ends on touchdown " + str(held)
        )
        if held <= 3:
            check(peak > 2.2 and peak < 2.7, "small tap " + str(held))
        elif held <= 30:
            check(peak > last_peak + .05, "longer hold increases height " + str(held))
        else:
            check(absf(peak - last_peak) < .01, "half-second ceiling " + str(held))
        if held == 15:
            check(peak > 4.8 and peak < 5.3, "quarter second clears shop")
        if held == 30:
            check(peak > 8.7 and peak < 9.45, "half second clears inn")
        last_peak = peak
    # Release, press again to glide without a third jump or renewed lift.
    actor.locate(Vector2(-10, 42), 0.)
    fight.press("jump")
    fly.call(12, Vector2.ZERO)
    fight.press("jump")
    fly.call(9, Vector2.ZERO, 8)
    var cut_vy := actor.vy
    fight.press("jump")
    fly.call(5, Vector2.ZERO, 5)
    check(
        not actor.lifting and absf(actor.vy - cut_vy + 5. * Actor.GRAVITY / 60.) < .001,
        "release latches the chosen lift"
    )
    fly.call(25, Vector2.ZERO, 25)
    check(actor.view.current == "Glide" and absf(actor.vy + 2.12) < .01, "re-press glides on descent")
    fly.call(70, Vector2.ZERO)
    check(actor.jump_count == 0, "release glide to land")
    actor.locate(Vector2(-10, 36), PI / 2)
    fight.press("jump")
    fly.call(14, Vector2.RIGHT)
    game.qi = 11.
    fight.press("jump")
    check(actor.jump_count == 1 and game.qi == 11., "insufficient qi does not trigger an air step")
    fly.call(50, Vector2.RIGHT)
    check(
        not actor.on_roof and actor.jump_count == 0 and actor.position.x < -3.1,
        "one tap stays below the shop eaves"
    )
    game.qi = 100.
    actor.locate(Vector2(-10, 36), PI / 2)
    fight.press("jump")
    fly.call(13, Vector2.RIGHT)
    fight.press("jump")
    fly.call(49, Vector2.RIGHT, 15)
    fly.call(86, Vector2.ZERO)
    print("Shop landing ", actor.position, " jumps ", actor.jump_count)
    check(actor.on_roof and actor.position.y > 5.45 and actor.jump_count == 0, "air step to low eave")
    fly.call(28, Vector2.RIGHT)
    check(actor.position.y > 6.71, "walk up ridge")
    actor.locate(Vector2(-10, 42), -PI / 2)
    fight.press("jump")
    fly.call(12, Vector2.LEFT)
    fight.press("jump")
    fly.call(74, Vector2.LEFT, 30)
    fly.call(76, Vector2.ZERO)
    print("Second landing ", actor.position, " jumps ", actor.jump_count)
    check(absf(actor.position.y - high) < .38 and actor.jump_count == 0, "two jumps to the inn")
    check(actor.on_roof, "high perch has roof state")
    var old_pos := actor.pos()
    var y := actor.position.y
    data.x = old_pos.x
    data.z = old_pos.y
    data["roof_y"] = y
    var decoded := save.decode(JSON.stringify(data))
    actor.locate(Vector2(-10, 44), 0.)
    check(
        actor.settle(old_pos, 0., float(decoded.get("roof_y", -1))) and absf(actor.position.y - y) < .035,
        "reload high perch"
    )
    check(not actor.settle(Vector2(-10, 42), 0., y), "invalid airborne save cannot float")
    fight.press("jump")
    fly.call(84, Vector2.UP)
    fly.call(80, Vector2.ZERO)
    print("Neighbor landing ", actor.position, " on roof ", actor.on_roof)
    check(
        actor.on_roof and actor.position.y < 8. and actor.position.y > 5.6,
        "cross the alley onto the next roof"
    )
    fly.call(57, Vector2.RIGHT)
    fly.call(79, Vector2.ZERO)
    check(
        not actor.on_roof and actor.jump_count == 0 and actor.altitude == 0.,
        "walk off the edge to the street"
    )
    actor.locate(Vector2(-10, 36), PI / 2)
    fly.call(158, Vector2.RIGHT)
    check(actor.position.x < -3.04 and not actor.on_roof, "grounded movement cannot cross a wall")
    actor.locate(Vector2(-10, 42), -PI / 2)
    fight.press("jump")
    fly.call(3, Vector2.LEFT)
    fight.press("jump")
    fly.call(82, Vector2.LEFT, 30)
    fly.call(66, Vector2.ZERO)
    check(actor.on_roof and actor.position.y > 10.1, "early second hold also reaches the high ridge")
    actor.locate(Vector2(-10, 24.7), 0.)
    fight.press("jump")
    fly.call(34, Vector2.UP)
    fight.press("jump")
    fly.call(15, Vector2.UP, 15)
    fly.call(110, Vector2.ZERO, 15)
    check(actor.on_roof and actor.position.y > 8.42, "town gate canopy")
    actor.locate(Vector2(-10, -14.), 0.)
    fight.press("jump")
    fly.call(20, Vector2.UP)
    fight.press("jump")
    fly.call(32, Vector2.UP, 21)
    fly.call(130, Vector2.ZERO)
    check(actor.on_roof and actor.position.y > w.db.height(actor.pos()) + 3.47, "pavilion slope")
    # Approach the taller gable squarely. Missing the ridge must leave the
    # actor outside the solid footprint and able to jump again.
    for x in [0., .3, 1.4, 2.7]:
        for z in [27.9, 29.6, 30.9]:
            for air_step in [false, true]:
                actor.locate(Vector2(x, z), PI)
                game.qi = 100.
                fight.press("jump")
                fly.call(14, Vector2.DOWN)
                if air_step:
                    fight.press("jump")
                fly.call(39, Vector2.DOWN, 15 if air_step else 0)
                fly.call(91, Vector2.ZERO)
                check(
                    actor.jump_count == 0 and (actor.on_roof or not w.obstructed(actor.pos(), .25)),
                    "no gable clipping " + str([x, z, air_step, actor.position])
                )
    actor.locate(Vector2(-3.36, 36), PI / 2)
    fight.press("jump")
    fly.call(12, Vector2.RIGHT)
    check(not actor.on_roof and actor.position.x < -3.1, "short jump does not pass the shop wall")
    fight.press("jump")
    fly.call(42, Vector2.RIGHT, 15)
    fly.call(80, Vector2.ZERO)
    check(actor.on_roof, "air step while pressed against shop wall")
    actor.locate(Vector2(-16.63, 42), -PI / 2)
    fight.press("jump")
    fly.call(13, Vector2.LEFT)
    fight.press("jump")
    fly.call(49, Vector2.LEFT, 30)
    fly.call(92, Vector2.ZERO)
    check(actor.on_roof, "double jump from directly against inn")
    w.queue_free()
    await process_frame
    print("ROOFS ", passed, " passed. Failures ", problems)
    quit(0 if problems.is_empty() else 1)
