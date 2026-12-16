class_name JYEncounter
extends Node
## Single source of move timings and hit windows. No damage from animation callbacks.
signal effect(kind: String, who: JYAgent, amount: int)
signal announcement(text: String)
signal stopped(outcome: String)
var db: JYCatalog = preload("res://data/catalog.tres")
var game: JYSession
var p: JYAgent
var enemies: Array[JYAgent] = []
var camp: Dictionary = {}
var target: JYAgent
var freeze := 0.
var guard_lock := 0.
var dodge_lock := 0.
var manual_lock := 0.
var combo_timer := 0.
var next := 0
var streak := 0
var streak_timer := 0.
var shared_lock := 0.
var avoid := 1.
var queued: Dictionary = {}
var dying := 0.
var now := 0.
var parries := 0
var ghost := 0.
var strike_count := 0
var is_active: bool:
    get:
        return not camp.is_empty()
var actors: Node3D
var land: JYValley
var enemy_index := 0


func setup(state: JYSession, hero: JYAgent, world: JYValley) -> void:
    game = state
    land = world
    p = hero
    p.cap = game.stats.hp
    p.hp = game.data.hp
    actors = Node3D.new()
    land.add_child(actors)


func start(site: Dictionary) -> void:
    if is_active or dying > 0:
        return
    camp = site
    var index := 0
    for id in site.ids:
        var e := JYAgent.new(int(id))
        actors.add_child(e)
        e.cooldown = .44 + index * .42
        var home: Vector2 = db.at(site)
        if site.key != "master":
            home += Vector2([-1.63, 1.65, 0][index], -1.86 if index == 2 else 0.)
        e.locate(land.safe_point(home), db.bearing(home, p.pos()))
        enemies.append(e)
        index += 1
    nearest()
    shared_lock = .22
    streak = 0
    manual_lock = 0.
    announcement.emit("谢孤鸿   ·   切磋" if site.key == "master" else "遭遇劫匪   ·   " + site.name)


func challenge() -> void:
    var m := db.obj("master")
    start({"ids": [3], "key": "master", "name": m.name, "x": m.x, "z": m.z})


func finish(result: String) -> void:
    var master: bool = camp.get("key") == "master"
    if result == "win":
        var xp: int = (240 if game.data.duels == 0 else 55) if master else enemies.size() * 45
        var money := 0 if master else enemies.size() * 18
        if master:
            game.data.duels += 1
        else:
            game.data.defeated.append(camp.uid)
        game.data.xp += xp
        game.data.coins += money
        game.data.repute += 4 if master else 2
        announcement.emit(("谢孤鸿抱拳认输" if master else "道路重归平静") + "   修为 +%d   银钱 +%d" % [xp, money])
    if result == "escape":
        announcement.emit("已脱身")
    if result == "loss":
        var home := db.obj("place.wenxue" if master else game.data.spawn)
        p.locate(land.safe_point(db.at(home) + Vector2(0, 3.4)), 0)
        p.change("")
        game.data.hp = game.stats.hp
        game.qi = 100
        game.move(p.pos(), 0.)
        announcement.emit("伤势已好转   ·   " + home.name)
    for foe in enemies:
        foe.queue_free()
    enemies.clear()
    target = null
    streak = 0
    camp = {}
    avoid = 2.4
    freeze = 0.
    dying = 0.
    queued.clear()
    stopped.emit(result)
    game.changed.emit()


func nearest() -> void:
    var best := INF
    target = null
    for e in enemies:
        if e.hp <= 0:
            continue
        var d := p.pos().distance_squared_to(e.pos())
        if d < best:
            best = d
            target = e


func cycle() -> void:
    if enemies.is_empty():
        return
    var j := enemies.find(target)
    for i in enemies.size():
        j = (j + 1) % enemies.size()
        if enemies[j].hp > 0:
            target = enemies[j]
            manual_lock = 2.2
            return


func press(name_: String) -> void:
    if dying > 0:
        return
    if name_ == "cycle":
        cycle()
        return
    if name_ == "jump":
        if p.jump_count >= (3 if game.data.melody else 2) or p.state in ["Hurt", "Down"]:
            return
        if p.jump_count > 0:
            if game.qi < 12:
                return
            game.qi -= 12
        p.jump_count += 1
        p.vy = 8.44 if p.jump_count == 1 else 7.93
        effect.emit("jump", p, 0)
        return
    queued[name_] = now + .21


func buffered(key: String) -> bool:
    return float(queued.get(key, -1.)) >= now


func hurt(e: JYAgent, raw: float, stun: int, push: float, big: bool) -> void:
    if e.hp <= 0:
        return
    var n := roundi(raw * (1.45 if e.state == "Broken" else 1.))
    e.hp = maxi(0, e.hp - n)
    streak += 1
    streak_timer = 2.2
    game.data.best = maxi(streak, game.data.best)
    e.view.pulse()
    effect.emit("critical" if big else "strike", e, n)
    freeze = .067 if big else .033
    e.impulse = p.pos().direction_to(e.pos()) * sqrt(push * 84.)
    if e.hp == 0:
        e.change("Down", 1.)
        effect.emit("kill", e, 0)
        if e == target:
            nearest()
        return
    if e.state == "Broken":
        return
    e.posture = maxi(0, e.posture - stun)
    if e.posture == 0:
        e.nova = false
        e.guard = false
        e.stack = 0
        e.change("Broken", 1.38 if e.kind == 3 else 1.81)
        announcement.emit("架势击溃")
        effect.emit("break", e, 0)
    elif (big and e.kind != 3 and e.state != "Light1") or (e.state == "" and e.kind == 1):
        e.change("Hurt", .24)
        e.cooldown = maxf(e.cooldown, .32)


func swing() -> void:
    var s := game.stats
    var special := p.state == "Ultimate"
    var heavy := p.state == "Heavy"
    var last := p.combo == 2
    var reach := 8.2 if special else 3.93 if heavy else 3.72 if last else 3.23
    var linked := false
    strike_count += 1
    effect.emit("slash", p, roundi(reach * 100))
    for e in enemies:
        if e.hp <= 0 or e.pos().distance_to(p.pos()) > reach:
            continue
        var diff := absf(angle_difference(p.heading, db.bearing(p.pos(), e.pos())))
        if not special and diff > (1.59 if heavy else 2.08 if last else 1.31):
            continue
        if (
            e.guard
            and not heavy
            and not special
            and absf(angle_difference(e.heading, db.bearing(e.pos(), p.pos()))) < 1.8
        ):
            e.posture = maxi(1, e.posture - 3)
            effect.emit("block", e, 0)
            freeze = .043
            announcement.emit("对手架剑   ·   按 L 破势")
            continue
        if heavy or special:
            e.guard = false
            e.stack = 0
        var amount: float = (
            112. if special else 38. * s.heavy + s.extra if heavy else [16., 19., 29.][p.combo]
        )
        hurt(
            e,
            amount * s.atk,
            120 if special else int(s["break"]) if heavy else 28 if last else 13,
            2.6 if special else 1.13 if heavy else .88 if last else .22,
            special or heavy or last
        )
        if e.kind > 1 and e.hp > 0 and e.state != "Broken" and not special and not heavy:
            e.stack += 1
            if e.stack >= 2:
                e.guard = true
        linked = true
    if linked and not special:
        game.data.focus = mini(100, game.data.focus + (18 if heavy else 24 if last and s.cloud else 14))
        game.data.hp = mini(s.hp, game.data.hp + s.heal)


func receive(e: JYAgent) -> void:
    var dist := e.pos().distance_to(p.pos())
    effect.emit("slash", e, roundi(e.reach * 100))
    if dist > e.reach or p.state in ["Dodge", "Ultimate", "Down"]:
        return
    if (
        not e.nova
        and absf(angle_difference(e.heading, db.bearing(e.pos(), p.pos()))) > (1.96 if e.power else 1.4)
    ):
        return
    var blocking := (
        p.state == "Guard" and absf(angle_difference(p.heading, db.bearing(p.pos(), e.pos()))) < 1.94
    )
    if blocking and p.elapsed <= game.stats.parry:
        if e.nova and dist > 4.8:
            effect.emit("block", p, 0)
            return
        parries += 1
        e.guard = false
        e.stack = 0
        game.data.focus = mini(100, game.data.focus + 35 + game.stats.focus)
        game.qi = minf(100, game.qi + 24)
        hurt(e, game.stats.counter * game.stats.atk, 70, 1., true)
        effect.emit("parry", e, 0)
        p.change("Parry", .21)
        announcement.emit("听风   ·   弹反")
        freeze = .105
        return
    var damage: int = [0, 13, 19, 23][e.kind] + (9 if e.power else 0)
    if blocking and game.qi >= 22:
        damage = ceili(damage * .17)
        game.qi -= 22
        effect.emit("block", p, 0)
    else:
        p.change("Hurt", .305)
        next = 0
        guard_lock = .29
        streak = 0
        freeze = .064
    p.view.pulse()
    game.data.hp = maxi(0, game.data.hp - damage)
    effect.emit("wound", p, damage)
    p.impulse = db.forward(e.heading) * (4.2 if blocking else 7.9)
    if not game.data.hp:
        p.change("Down", 1.4)
        dying = 1.42


func hero(dt: float, dir: Vector2, sprint: bool, sneak: bool, attack: bool, defend: bool) -> void:
    p.elapsed += dt
    guard_lock = maxf(0., guard_lock - dt)
    dodge_lock = maxf(0., dodge_lock - dt)
    if p.elapsed >= p.duration and p.state != "" and p.state != "Guard":
        p.change("")
    if p.state == "Guard" and not defend:
        p.change("")
        guard_lock = .145
    if combo_timer <= 0:
        next = 0
    if p.state not in ["Guard", "Heavy", "Dodge"]:
        game.qi = minf(100, game.qi + game.stats.regen * dt)
    var free := (
        p.state in ["", "Guard"]
        or ((defend or buffered("heavy")) and p.state.begins_with("Light") and p.phase() > .58)
    )
    if (
        buffered("dash")
        and game.qi >= game.stats.dash
        and dodge_lock <= 0
        and p.state not in ["Hurt", "Ultimate"]
    ):
        queued.erase("dash")
        game.qi -= game.stats.dash
        dodge_lock = .53
        p.direction = dir if dir.length() > .1 else -p.face_dir()
        p.change("Dodge", .315)
        effect.emit("dodge", p, 0)
    elif free:
        if target and manual_lock <= 0. and target.pos().distance_to(p.pos()) > 4.5:
            nearest()
        if target:
            p.aim(target.pos())
        if buffered("ult") and game.data.focus == 100:
            queued.erase("ult")
            game.data.focus = 0
            p.change("Ultimate", .88)
            effect.emit("ultimate", p, 0)
            announcement.emit("万剑归宗")
        elif buffered("heavy") and game.qi >= 30:
            queued.erase("heavy")
            game.qi -= 30
            p.change("Heavy", .76)
            next = 0
        elif defend and guard_lock <= 0:
            if p.state != "Guard":
                p.change("Guard", 1000.)
        elif attack or buffered("attack"):
            queued.erase("attack")
            p.combo = next
            next = (next + 1) % 3
            combo_timer = .95
            p.change("Light" + str(p.combo + 1), [.412, .443, .588][p.combo] / game.stats.speed)
        elif dir != Vector2.ZERO:
            p.desired = dir * (3.09 if sneak else 10.64 if sprint else 5.95) * (1.17 if p.jump_count else 1.)
            if sneak:
                p.desired_pose = "Sneak"
            if not target or sprint or p.pos().distance_to(target.pos()) > 5:
                p.heading = atan2(dir.x, -dir.y)
    if p.state == "Dodge":
        p.desired = p.direction * 15.8
    if p.state == "Guard":
        p.desired = dir * 2.48
    if p.state.begins_with("Light") or p.state in ["Heavy", "Ultimate"]:
        if target and p.phase() < .39 and p.pos().distance_to(target.pos()) > 1.56:
            p.desired = p.face_dir() * (6.0 if p.state == "Heavy" else 4.95)
        if not p.struck and p.phase() >= (.51 if p.state == "Heavy" else .405):
            p.struck = true
            swing()


func ai(e: JYAgent, dt: float) -> void:
    e.elapsed += dt
    if e.hp <= 0:
        if e.elapsed > .78:
            e.visible = false
        return
    e.cooldown = maxf(0., e.cooldown - dt)
    var boss := e.kind == 3
    var d := e.pos().distance_to(p.pos())
    if e.elapsed >= e.duration and not e.state.is_empty():
        if e.state == "Wind":
            e.change("Light1", .39 if e.enraged else .51)
        else:
            if e.state == "Broken":
                e.posture = 100
                e.cooldown = .12
                e.guard = e.kind > 1
            elif e.state == "Light1":
                e.cooldown = (.26 if e.enraged else .57) if boss else 1.07 + enemies.find(e) * .17
                e.nova = false
                if e.guard and e.stack >= 4:
                    e.guard = false
                    e.stack = 0
            e.change("")
    if e.state == "Wind":
        if e.phase() < .55:
            e.aim(p.pos())
        return
    if e.state == "Light1":
        if not e.struck:
            if not e.nova and d > 1.43:
                e.desired = e.face_dir() * (9. if boss else 6.2)
            if e.phase() >= .38:
                e.struck = true
                receive(e)
        return
    if e.state != "":
        return
    if boss and not e.enraged and e.hp <= e.cap * .5:
        e.enraged = true
        announcement.emit("谢孤鸿   ·   狂澜")
    e.aim(p.pos())
    var dist := 4.78 if boss else 3.33
    if d < dist and e.cooldown <= 0 and shared_lock <= 0:
        e.pattern += 1
        e.power = e.pattern % 3 == 0 or (boss and e.pattern % 2 == 0)
        e.nova = boss and e.pattern % 3 == 0
        e.reach = 6.58 if e.nova else 3.97 if boss else 3.63 if e.power else 2.89
        if e.nova:
            announcement.emit("回风斩   ·   留意脚下")
        if e.guard:
            e.stack += 1
        e.change(
            "Wind",
            (
                (.94 if e.nova else .65 if boss else .78)
                + (.225 if e.power else 0.)
                - (.173 if e.enraged else 0.)
            )
        )
        shared_lock = .69
        effect.emit("wind", e, 0)
    elif d > dist - .59:
        var flank := 0.
        if enemies.size() == 3 and e.kind == 1 and d > 4:
            flank = -.58 if enemies.find(e) == 1 else .58
        e.desired = e.face_dir().rotated(flank) * (3.9 if boss else 2.37 if e.kind == 1 else 2.79)
    else:
        e.desired = e.face_dir().rotated(PI * .5 if enemies.find(e) % 2 else -PI * .5) * 1.08
        if d < 1.65:
            e.desired -= e.face_dir() * 1.74


func tick(
    dt: float, dir: Vector2, sprint: bool, sneak: bool, attack: bool, defend: bool, glide: bool
) -> void:
    if freeze > 0:
        freeze -= dt
        return
    if dying > 0:
        dying -= dt
        p.tick(dt)
        if dying <= 0:
            finish("loss")
        return
    now += dt
    avoid -= dt
    shared_lock -= dt
    manual_lock -= dt
    combo_timer -= dt
    streak_timer -= dt
    if streak_timer <= 0:
        streak = 0
    if not is_active and avoid <= 0:
        for o: Dictionary in db.camps:
            if not o.uid in game.data.defeated and p.pos().distance_to(db.at(o)) < (3.15 if sneak else 9.1):
                start(o)
                break
    hero(dt, dir, sprint, sneak, attack, defend)
    var floating := glide and p.jump_count >= 2 and p.vy < -2.1 and game.qi > 1
    if floating:
        game.qi = maxf(0., game.qi - 28 * dt)
    for e in enemies:
        if game.data.hp > 0:
            ai(e, dt)
    var all: Array = [p] + enemies
    for i in all.size():
        var a: JYAgent = all[i]
        if a.hp > 0:
            for j in range(i + 1, all.size()):
                var b: JYAgent = all[j]
                if b.hp <= 0:
                    continue
                var diff := b.pos() - a.pos()
                if diff.length() < 1.03:
                    var push := diff.normalized() * (1.03 - diff.length()) * .49 / dt
                    a.desired -= push
                    b.desired += push
        a.tick(dt, floating and i == 0)
    if is_active and not dying:
        if target == null:
            finish("win")
        elif db.at(camp).distance_to(p.pos()) > 23:
            finish("escape")
