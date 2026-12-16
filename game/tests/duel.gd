extends SceneTree
## Play each of the nine starting styles against all three enemy profiles.
const Encounter = preload("res://combat/encounter.gd")
const Agent = preload("res://actors/agent.gd")
const Valley = preload("res://world/valley.gd")
const Save = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
var db: JYCatalog = preload("res://data/catalog.tres")
var errors: Array[String] = []
var total_hits := 0
var worst_delta := 0.


func _initialize() -> void:
    call_deferred("test")


func check_hit(who: JYAgent) -> void:
    if who.kind:
        return
    var actual := who.phase()
    var expected := .51 if who.state == "Heavy" else .405
    var delay: float = (actual - expected) * who.duration
    worst_delta = maxf(worst_delta, absf(delay))
    total_hits += 1
    if delay < -.001 or delay > 1. / 60. + .00001:
        errors.append("Strike timing failed")


func test() -> void:
    db.prepare()
    var saved := Save.new("user://qa/loadouts")
    var wins := 0
    for i in 3:
        for j in 3:
            for enemy in [1, 2, 3]:
                var g := Valley.new()
                root.add_child(g)
                g.add_child(g.wilds)
                g.add_child(g.garden)
                g.add_child(g.sun)
                var duel := Encounter.new()
                var hero := Agent.new()
                g.add_child(duel)
                g.add_child(hero)
                var data := saved.fresh()
                data.inner = db.skill_index[Vector2i(0, i)]
                data.sword = db.skill_index[Vector2i(1, j)]
                var session := Session.new(data)
                data.hp = session.stats.hp
                duel.setup(session, hero, g)
                duel.effect.connect(
                    func(k: String, who: JYAgent, _n: int) -> void:
                        if k == "slash":
                            check_hit(who)
                )
                hero.locate(Vector2(0, 2.33), 0.)
                duel.start({"ids": [enemy], "key": "master", "name": "对手", "x": 0., "z": 0.})
                var foe: JYAgent = duel.target
                var attacks := 0
                await physics_frame
                for step in 3700:
                    if not duel.is_active or duel.dying > 0:
                        break
                    var reading := foe.state == "Wind" and foe.phase() > .49
                    var block := foe.state == "Light1" and not foe.struck
                    if not reading and not block:
                        if data.focus == 100:
                            duel.press("ult")
                        elif foe.guard:
                            duel.press("heavy")
                    duel.tick(
                        1. / 60.,
                        Vector2.ZERO,
                        false,
                        false,
                        not (reading or block or foe.guard),
                        block,
                        false
                    )
                    if not is_finite(hero.position.x) or session.qi < 0. or session.qi > 100.01:
                        errors.append("invalid resource")
                        break
                    if duel.strike_count > attacks:
                        attacks = duel.strike_count
                if data.duels == 1:
                    wins += 1
                elif is_instance_valid(foe):
                    print(
                        "Incomplete location ",
                        hero.pos(),
                        foe.pos(),
                        " foe hp ",
                        foe.hp,
                        " active ",
                        duel.is_active
                    )
                print(
                    "Style ",
                    i,
                    "/",
                    j,
                    " enemy ",
                    enemy,
                    " hp ",
                    data.hp,
                    " parries ",
                    duel.parries,
                    " hits ",
                    attacks,
                    " victory ",
                    data.duels
                )
                g.queue_free()
                await process_frame
    print(
        "Styles won ", wins, "/27; ", total_hits, " sword timing checks, worst delay ms ", worst_delta * 1000.
    )
    if wins < 27:
        errors.append("loadout regression")
    print("Failures ", errors)
    quit(0 if errors.is_empty() else 1)
