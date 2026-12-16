extends SceneTree
## Run the same player build with several input patterns. This is a tuning aid,
## not a playtester survey. All four runs use ordinary combat rules.
const Encounter = preload("res://combat/encounter.gd")
const Agent = preload("res://actors/agent.gd")
const Valley = preload("res://world/valley.gd")
const Store = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
var results := {}
var db: JYCatalog = preload("res://data/catalog.tres")


func _initialize() -> void:
    call_deferred("run")


func run() -> void:
    db.prepare()
    var attacks := ["attack", "break", "react", "precise"]
    var setups := {"guard": [1], "rain": [2], "master": [3], "camp": [1, 1, 2]}
    var failures := 0
    for setting: String in setups:
        results[setting] = {}
        for action: String in attacks:
            var site := Valley.new()
            root.add_child(site)
            site.add_child(site.wilds)
            site.add_child(site.garden)
            site.add_child(site.sun)
            var combat := Encounter.new()
            var player := Agent.new()
            site.add_child(combat)
            site.add_child(player)
            var data := Store.new("user://qa/loadouts").fresh()
            var game := Session.new(data)
            combat.setup(game, player, site)
            player.locate(Vector2(0., 4.35), 0.)
            combat.start(
                {
                    "ids": setups[setting],
                    "key": "master" if setting == "master" else "other",
                    "practice": true,
                    "name": setting,
                    "x": 0.,
                    "z": 0.
                }
            )
            var outcome := ["timeout"]
            combat.stopped.connect(func(result: String) -> void: outcome[0] = result)
            await physics_frame
            var input_time := 0
            var last_attacker := ""
            var length := 0
            for tick in range(5400):
                length = tick
                if not combat.is_active:
                    break
                var waiting := false
                if combat.target:
                    var target := combat.target
                    var deadline := INF
                    var lead := target
                    for e in combat.enemies:
                        if e.hp > 0 and e.impact_in() < deadline and e.covers(player.pos(), e.pos()):
                            deadline = e.impact_in()
                            lead = e
                    var clever := action in ["react", "precise"]
                    var permit := action == "precise" or lead.pattern % 2 == 0
                    if clever and permit and deadline < .309:
                        waiting = true
                        var token := str(combat.enemies.find(lead)) + "-" + str(lead.pattern)
                        if deadline <= .132 and token != last_attacker:
                            last_attacker = token
                            combat.press("defend")
                    elif action != "attack" and input_time <= 0:
                        if combat.can_finish():
                            combat.press("heavy")
                        elif combat.can_chase():
                            combat.press("attack")
                        elif data.focus == 100:
                            combat.press("ult")
                        elif target.guard and game.qi >= 30.:
                            combat.press("heavy")
                        input_time = 11 if action == "precise" else 19
                input_time -= 1
                combat.tick(1. / 60., Vector2.ZERO, false, false, not waiting, false, false)
                if not is_finite(player.position.x) or game.qi < 0. or game.qi > 100.01:
                    failures += 1
                    break
            results[setting][action] = {
                "outcome": outcome[0],
                "press_ticks": length,
                "hp": data.hp,
                "seconds": snappedf(length / 60., .01),
                "parries": combat.parries,
                "pursuits": combat.pursuits,
                "finishers": combat.finishers
            }
            print(
                setting,
                " ",
                action,
                " ",
                outcome[0],
                " HP ",
                data.hp,
                " sec ",
                snappedf(length / 60., .1),
                " parries ",
                combat.parries,
                " pursuit ",
                combat.pursuits,
                " finisher ",
                combat.finishers
            )
            if outcome[0] == "timeout":
                failures += 1
            site.queue_free()
            await process_frame
    var args := OS.get_cmdline_user_args()
    if args.size() > 0:
        FileAccess.open(args[0], FileAccess.WRITE).store_string(JSON.stringify(results, "  "))
    print("Scenario errors ", failures)
    quit(1 if failures else 0)
