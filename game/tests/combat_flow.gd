extends SceneTree
## Replays at the same public input and simulation boundary as duel.gd. Real
## CharacterBody3Ds, impulses, skill stats and imported animations are used.
const Encounter = preload("res://combat/encounter.gd")
const Agent = preload("res://actors/agent.gd")
const Valley = preload("res://world/valley.gd")
const Store = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
const DT := 1. / 60.
var errors: Array[String] = []
var successes := 0
var land: JYValley
var hero: JYAgent
var rival: JYAgent
var combat: JYEncounter
var game: JYSession
var events: Array[String] = []
var moves: Array[String] = []


func _initialize() -> void:
    call_deferred("run")


func check(ok: bool, label: String) -> void:
    if ok:
        successes += 1
    else:
        errors.append(label)
        print("FAIL ", label, " ", events, " ", moves)


func setup(kind := 3, distance := 2.2, school := "sword.liuyun") -> void:
    if land:
        land.queue_free()
        await process_frame
    land = Valley.new()
    root.add_child(land)
    land.add_child(land.wilds)
    land.add_child(land.garden)
    land.add_child(land.sun)
    combat = Encounter.new()
    hero = Agent.new()
    land.add_child(combat)
    land.add_child(hero)
    var data := Store.new("user://qa/loadouts").fresh()
    data.sword = school
    game = Session.new(data)
    data.hp = game.stats.hp
    combat.setup(game, hero, land)
    hero.locate(Vector2(0., distance), 0.)
    combat.start({"ids": [kind], "key": "master", "name": "对手", "x": 0., "z": 0.})
    rival = combat.target
    events.clear()
    moves.clear()
    combat.effect.connect(
        func(event: String, who: JYAgent, _amount: int) -> void:
            events.append(event)
            if event == "slash" and who == hero:
                moves.append(hero.state)
    )
    await physics_frame


func advance(n: int, movement := Vector2.ZERO, attack := false, defend := false) -> void:
    for i in n:
        combat.tick(DT, movement, false, false, attack, defend, false)


func windup() -> void:
    for i in 205:
        if rival.state == "Light1" and not rival.struck:
            return
        advance(1)
    check(false, "opponent begins a visible swing")


func run() -> void:
    await setup()
    windup()
    advance(5)
    combat.press("defend")
    advance(15)
    check(
        "parry" in events and game.data.hp == game.stats.hp, "a short guard tap parries the incoming strike"
    )

    await setup()
    advance(96, Vector2.ZERO, false, true)
    check(not events.has("wound"), "a held guard does not play a normal wound")
    check("block" in events and not "parry" in events, "held guard is a normal block after the first window")
    check(
        game.data.hp < game.stats.hp and game.qi <= 78., "sustained blocking costs qi and allows chip damage"
    )

    await setup()
    combat.press("attack")
    advance(4)
    combat.press("dash")
    advance(23, Vector2.RIGHT)
    combat.press("attack")
    advance(14)
    check(moves == ["Light1"], "evading before contact does not skip to step two")

    await setup()
    windup()
    advance(5)
    combat.press("dash")
    advance(13, Vector2.RIGHT)
    check("evade" in events and game.data.hp == game.stats.hp, "a late sideways dodge earns one opening")
    combat.press("attack")
    advance(29)
    check(moves == ["Pursuit"] and rival.hp < rival.cap, "the opening closes distance for one follow-up")

    await setup()
    combat.press("dash")
    advance(28, Vector2.RIGHT)
    combat.press("attack")
    advance(20)
    check("evade" not in events and moves == ["Light1"], "a free dodge gives no pursuit")

    await setup()
    windup()
    advance(4)
    combat.press("defend")
    advance(14)
    combat.press("attack")
    advance(31)
    check(
        "parry" in events and moves == ["Pursuit"], "tapping attack during parry hit stop buffers a riposte"
    )

    await setup()
    windup()
    advance(4)
    combat.press("defend")
    advance(14)
    combat.press("attack")
    advance(27)
    check(rival.state == "Broken", "parry into pursuit breaks a fresh stance")
    var before: int = rival.hp
    var qi_before := game.qi
    combat.press("heavy")
    advance(50)
    check(
        moves.has("Finisher") and before - rival.hp >= 75,
        "a broken target permits a powerful finishing strike"
    )
    check(game.qi >= qi_before, "the earned finisher is free")
    combat.press("heavy")
    advance(55)
    check(moves.count("Finisher") == 1, "a single break cannot give two finishers")

    await setup()
    var shapes: Array[String] = []
    var samples := 0
    var signals := 0
    combat.effect.connect(
        func(kind: String, who: JYAgent, _amount: int) -> void:
            if who.kind and kind == "slash":
                shapes.append(who.state)
    )
    for i in 590:
        if not combat.is_active or shapes.size() == 3:
            break
        var remaining := rival.impact_in()
        if remaining < .19:
            samples += 1
            var count := shapes.size()
            advance(1)
            if count < shapes.size():
                signals += 1
                check(
                    remaining >= 0. and remaining <= DT + .0001,
                    "incoming countdown matches impact within one tick"
                )
            continue
        advance(1)
    check(samples > 18 and signals == 3, "threat remains visible until hit on three attacks")
    check(
        shapes.has("Light1") and shapes.has("Heavy") and shapes.has("Light3"),
        "the master's three attacks have distinct tells and swings"
    )

    await setup(1)
    var hit_end := -1
    for i in 260:
        advance(1, Vector2.ZERO, true)
        if "kill" in events:
            hit_end = i
            break
    check(
        hit_end >= 0 and combat.is_active and rival.visible,
        "the last impact holds before returning to exploration"
    )
    advance(54)
    check(not combat.is_active and game.data.duels == 1, "last impact resolves exactly one victory")
    await setup(1)
    combat.press("attack")
    advance(10)
    combat.press("attack")
    advance(37)
    check(moves == ["Light1", "Light2"], "tapping the next attack on hit stop flows into the second cut")
    await setup()
    combat.press("attack")
    advance(11)
    combat.press("dash")
    advance(8, Vector2.LEFT)
    check("dodge" in events and hero.state == "Dodge", "dodge takes priority during impact recovery")

    await setup()
    windup()
    advance(4)
    combat.press("defend")
    advance(15, Vector2.ZERO, false, true)
    combat.press("attack")
    advance(27, Vector2.ZERO, false, true)
    check(moves.has("Pursuit"), "explicit attack can riposte without first releasing the parry key")

    await setup()
    advance(1000, Vector2.ZERO, true, false)
    check("reversal" in events, "pressuring a master guard invites a telegraphed response")

    await setup(3, 22.2)
    for i in 3:
        combat.press("heavy")
        advance(47)
    check(game.qi < 30., "three committed heavies exhaust initial qi")
    var strikes := moves.size()
    combat.press("heavy")
    advance(28)
    check(moves.size() == strikes and game.qi >= 0., "an unaffordable follow-up cannot take qi below zero")
    check(combat.flow_text == "真气不足", "explain a rejected heavy input")

    await setup()
    combat.press("ult")
    advance(18)
    check("ultimate" not in events and combat.flow_text == "剑意未满", "insufficient focus is visible")
    await setup()
    rival.change("Broken", 2.)
    combat.marked = rival
    combat.opening = 1.
    check(combat.can_finish() and combat.can_chase(), "opening within reach")
    hero.position.y += 4.2
    check(not combat.can_finish() and not combat.can_chase(), "no ground finishers or pursuit through a roof")
    await setup(1)
    var contacts: Array[String] = []
    combat.contact.connect(
        func(_a: JYAgent, _b: JYAgent, result: String, n: int): contacts.append(result + "/" + str(n))
    )
    combat.press("heavy")
    advance(27)
    check(contacts == ["Heavy/38"] and rival.posture == 40, "tap heavy unchanged")
    await setup(1)
    contacts.clear()
    combat.contact.connect(
        func(_a: JYAgent, _b: JYAgent, result: String, n: int): contacts.append(result + "/" + str(n))
    )
    combat.press("heavy")
    for i in 30:
        combat.tick(DT, Vector2.ZERO, false, false, false, false, false, true)
    check(hero.charging and hero.charge > .5 and rival.hp == rival.cap, "held heavy gathers before impact")
    for i in 32:
        combat.tick(DT, Vector2.ZERO, false, false, false, false, false, true)
    check(
        contacts == ["Charged/59"] and rival.state == "Broken" and combat.charged_hits == 1,
        "a full charge breaks a fresh guard"
    )
    check(
        events.count("charge") == 1 and events.count("charged") == 1 and game.qi == 70.,
        "one cost and cue per charge"
    )
    await setup(1)
    combat.press("heavy")
    for i in 18:
        combat.tick(DT, Vector2.ZERO, false, false, false, false, false, true)
    advance(22)
    check(
        rival.hp < rival.cap - 38 and rival.hp > rival.cap - 59 and not hero.charging,
        "release early for a partial strike"
    )
    await setup(1)
    combat.press("heavy")
    for i in 19:
        combat.tick(DT, Vector2.ZERO, false, false, false, false, false, true)
    combat.press("dash")
    advance(8, Vector2.RIGHT)
    check(
        hero.state == "Dodge" and hero.charge == 0. and moves.is_empty(),
        "dodge cancels a charge before impact"
    )
    land.queue_free()
    await process_frame
    print("COMBAT ", successes, " passed. Failures ", errors)
    quit(0 if errors.is_empty() else 1)
