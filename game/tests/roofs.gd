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
    var fly := func(frames: int, dir: Vector2) -> void:
        for i in frames:
            fight.tick(1. / 60., dir, false, false, false, false, false)
    actor.locate(Vector2(-10, 36), PI / 2)
    fight.press("jump")
    fly.call(62, Vector2.RIGHT)
    fly.call(44, Vector2.ZERO)
    print("First landing ", actor.position, " jumps ", actor.jump_count)
    check(actor.position.y > 5.45 and actor.jump_count == 0, "one jump to low eave")
    fly.call(28, Vector2.RIGHT)
    check(actor.position.y > 6.71, "walk up ridge")
    actor.locate(Vector2(-10, 42), -PI / 2)
    fight.press("jump")
    fly.call(12, Vector2.LEFT)
    fight.press("jump")
    fly.call(74, Vector2.LEFT)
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
    fly.call(82, Vector2.LEFT)
    fly.call(66, Vector2.ZERO)
    check(actor.on_roof and actor.position.y > 10.1, "quick double tap also reaches the high ridge")
    actor.locate(Vector2(-10, 24.7), 0.)
    fight.press("jump")
    fly.call(34, Vector2.UP)
    fight.press("jump")
    fly.call(15, Vector2.UP)
    fly.call(110, Vector2.ZERO)
    check(actor.on_roof and actor.position.y > 8.42, "town gate canopy")
    actor.locate(Vector2(-10, -14.), 0.)
    fight.press("jump")
    fly.call(20, Vector2.UP)
    fight.press("jump")
    fly.call(32, Vector2.UP)
    fly.call(130, Vector2.ZERO)
    check(actor.on_roof and actor.position.y > w.db.height(actor.pos()) + 3.47, "pavilion slope")
    # Approach the taller gable squarely. Missing the ridge must leave the
    # actor outside the solid footprint and able to jump again.
    for x in [0., .3, 1.4, 2.7]:
        for z in [27.9, 29.6, 30.9]:
            actor.locate(Vector2(x, z), PI)
            fight.press("jump")
            fly.call(53, Vector2.DOWN)
            fly.call(88, Vector2.ZERO)
            check(
                actor.on_roof or not w.obstructed(actor.pos(), .25),
                "no gable clipping " + str([x, z, actor.position])
            )
    actor.locate(Vector2(-3.36, 36), PI / 2)
    fight.press("jump")
    fly.call(51, Vector2.RIGHT)
    fly.call(55, Vector2.ZERO)
    check(actor.on_roof, "jump while pressed against shop wall")
    actor.locate(Vector2(-16.63, 42), -PI / 2)
    fight.press("jump")
    fly.call(13, Vector2.LEFT)
    fight.press("jump")
    fly.call(49, Vector2.LEFT)
    fly.call(92, Vector2.ZERO)
    check(actor.on_roof, "double jump from directly against inn")
    w.queue_free()
    await process_frame
    print("ROOFS ", passed, " passed. Failures ", problems)
    quit(0 if problems.is_empty() else 1)
