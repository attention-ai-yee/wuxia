extends SceneTree
const Encounter = preload("res://combat/encounter.gd")
const Agent = preload("res://actors/agent.gd")
const Valley = preload("res://world/valley.gd")
const Save = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")


func _initialize() -> void:
    call_deferred("check_spawn")


func check_spawn() -> void:
    var valley := Valley.new()
    root.add_child(valley)
    valley.add_child(valley.wilds)
    valley.add_child(valley.garden)
    valley.add_child(valley.sun)
    var duel := Encounter.new()
    valley.add_child(duel)
    var hero := Agent.new()
    valley.add_child(hero)
    var session := Session.new(Save.new("user://qa/isolated").fresh())
    duel.setup(session, hero, valley)
    hero.locate(Vector2(-57, 84), 0)
    for i in 650:
        duel.tick(1. / 60., Vector2.ZERO, false, false, true, false, false)
        if session.data.defeated.size() > 0:
            break
    print("Agent check ", session.data.defeated, " ", session.data.hp, " strikes ", duel.strike_count)
    valley.queue_free()
    await process_frame
    await process_frame
    quit(0 if session.data.defeated.size() else 1)
