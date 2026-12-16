extends RefCounted
## Rehearsals borrow the scenery and the player's build. They cannot modify
## the adventure session, its actor, or any of its three save slots.
const Session = preload("res://systems/session.gd")
const Agent = preload("res://actors/agent.gd")
const Encounter = preload("res://combat/encounter.gd")
const MATCHES := {
    "guard": ["赤衣卫", "南山小径", "看清出招前的金圈，试试弹反。", "camp.nanshan", [1]],
    "rain": ["听雨使", "伏虎坡", "留意连招，等对方架剑再破势。", "camp.fuhu", [2]],
    "band": ["三人合围", "赤霞寨", "切换对手，别让身后留下空当。", "camp.chixia", [1, 1, 2]],
    "master": ["谢孤鸿", "北岭雪亭", "留心回风斩，半血后招式更快。", "master", [3]]
}
var adventure: JYSession
var actor: JYAgent
var encounter: JYEncounter
var heading: Vector3
var match_id := ""


func begin(host: Node, which: String) -> void:
    adventure = host.s
    actor = host.hero
    encounter = host.fight
    heading = Vector3(host.yaw, host.pitch, host.zoom)
    match_id = which
    actor.hide()
    actor.process_mode = Node.PROCESS_MODE_DISABLED
    var trial := Session.new(adventure.data.duplicate(true))
    trial.data.hp = trial.stats.hp
    trial.data.focus = 0
    trial.data.best = 0
    trial.data.potions = 3
    trial.qi = 100.
    trial.data.hour = 10.4
    trial.target = {}
    var row: Array = MATCHES[which]
    var place: Dictionary = host.db.obj(row[3])
    var where := Vector2(place.x, place.z)
    var demo := Agent.new()
    host.valley.add_child(demo)
    demo.locate(host.valley.safe_point(where + Vector2(0, 4.35)), 0.)
    trial.move(demo.pos(), 0.)
    var spar := Encounter.new()
    host.valley.add_child(spar)
    spar.setup(trial, demo, host.valley)
    spar.start(
        {"ids": row[4], "key": place.key, "name": row[1], "practice": true, "x": where.x, "z": where.y}
    )
    host.connect_battle(spar)
    switch_to(host, trial, demo, spar, Vector3(0., .251, 5.64))
    host.ui.sparring = true
    host.show_screen("play")
    host.ui.notify("试剑   ·   " + row[0], 1.1)


func restore(host: Node, result: String) -> void:
    var spar: JYEncounter = host.fight
    host.ui.sparring = false
    host.ui.record = {
        "rival": MATCHES[match_id][0],
        "result": result,
        "parries": spar.parries,
        "dodges": spar.dodges,
        "pursuits": spar.pursuits,
        "finishers": spar.finishers,
        "best": spar.game.data.best,
        "seconds": roundi(spar.now)
    }
    host.hero.queue_free()
    spar.actors.queue_free()
    spar.queue_free()
    actor.process_mode = Node.PROCESS_MODE_INHERIT
    actor.show()
    switch_to(host, adventure, actor, encounter, heading)
    host.life.refresh(actor.pos(), encounter)
    host.audio.is_duel = false
    host.show_screen("spar")


func switch_to(host: Node, state: JYSession, player: JYAgent, fight: JYEncounter, look: Vector3) -> void:
    host.s = state
    host.ui.game = state
    host.life.story = state
    host.fight = fight
    host.ui.fight = fight
    host.hero = player
    host.yaw = look.x
    host.pitch = look.y
    host.zoom = look.z
    host.free_look = 0.
    host.shake = 0.
    host.ui.popups.clear()
    host.ui.red_fade = 0.
    host.fx.clear()
    host.valley.tick(0., player.position, state.data.hour)
    host.set_camera(.1, true)
    host.pivot.reset_physics_interpolation()
