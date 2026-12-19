class_name JYEncounter
extends Node
## Single source of move timings and hit windows. No damage from animation callbacks.
signal effect(kind: String, who: JYAgent, amount: int)
# A connected action is distinct from a swing. It carries both combatants,
# even in a crowd where the attacker is not the camera's lock target.
signal contact(source: JYAgent, victim: JYAgent, result: String, damage: int)
signal announcement(text: String)
signal stopped(outcome: String)
const SWORD_HEIGHT := 2.3
const CHARGE_START := .16
const CHARGE_SECONDS := .45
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
var closing := 0.
var now := 0.
var parries := 0
var dodges := 0
var pursuits := 0
var finishers := 0
var charged_hits := 0
var opening := 0.
var opening_kind := ""
var marked: JYAgent
var dodge_origin := Vector2.ZERO
var hit_confirmed := false
var clashed := false
var guard_grace := 0.
var flow_text := ""
var flow_left := 0.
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
    p.roofs = world.rooftops
    p.cap = game.stats.hp
    p.hp = game.data.hp
    actors = Node3D.new()
    land.add_child(actors)


func start(site: Dictionary) -> void:
    if is_active or dying > 0:
        return
    camp = site
    p.engaged = true
    opening = 0.
    marked = null
    next = 0
    combo_timer = 0.
    var index := 0
    for id in site.ids:
        var e := JYAgent.new(int(id))
        actors.add_child(e)
        e.engaged = true
        e.cooldown = .44 + index * .42
        var home: Vector2 = db.at(site)
        if site.key != "master" and (not site.get("practice", false) or site.ids.size() > 1):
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
    var trial: bool = camp.get("practice", false)
    if result == "win" and not trial:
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
    if result == "escape" and not trial:
        announcement.emit("已脱身")
    if result == "loss" and not trial:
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
    p.engaged = false
    opening = 0.
    marked = null
    flow_left = 0.
    streak = 0
    camp = {}
    avoid = 2.4
    freeze = 0.
    dying = 0.
    closing = 0.
    next = 0
    combo_timer = 0.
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
    if enemies.is_empty() or p.state in ["Pursuit", "Finisher"]:
        return
    var j := enemies.find(target)
    for i in enemies.size():
        j = (j + 1) % enemies.size()
        if enemies[j].hp > 0:
            target = enemies[j]
            if target != marked:
                marked = null
                opening = 0.
            manual_lock = 2.2
            return


func press(name_: String) -> void:
    if dying > 0 or closing > 0:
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
        p.leap()
        effect.emit("jump", p, 0)
        return
    if name_ in ["defend", "dash"]:
        queued.erase("attack")
        queued.erase("heavy")
        if name_ == "dash":
            queued.erase("defend")
    var ttl := .245 if name_ in ["heavy", "ult"] else .214
    if name_ == "attack" and opening > 0:
        ttl = .37
    queued[name_] = now + ttl


func expire_commands() -> void:
    for action: String in queued.keys():
        if buffered(action):
            continue
        queued.erase(action)
        if not is_active:
            continue
        if action == "ult" and game.data.focus < 100:
            flourish("剑意未满", .61)
        elif (
            (action == "heavy" and not can_finish() and game.qi < 30.)
            or (action == "dash" and game.qi < game.stats.dash)
        ):
            flourish("真气不足", .61)


func buffered(key: String) -> bool:
    return float(queued.get(key, -1.)) >= now


func flourish(text: String, length := .72) -> void:
    flow_text = text
    flow_left = length


func reward_window(enemy: JYAgent, type: String) -> void:
    if enemy.hp <= 0:
        return
    marked = enemy
    opening = .96
    opening_kind = type
    target = enemy
    manual_lock = .97
    flourish(type, .9)


func can_chase() -> bool:
    return (
        opening > 0
        and is_instance_valid(marked)
        and marked.hp > 0
        and absf(marked.position.y - p.position.y) <= SWORD_HEIGHT
        and p.pos().distance_squared_to(marked.pos()) <= 7.25 * 7.25
    )


func can_finish() -> bool:
    return (
        is_instance_valid(target)
        and target.hp > 0
        and absf(target.position.y - p.position.y) <= SWORD_HEIGHT
        and target.state == "Broken"
        and not target.executed
        and target.pos().distance_squared_to(p.pos()) < 5.2 * 5.2
    )


func hurt(e: JYAgent, raw: float, stun: int, push: float, big: bool, counter := false) -> void:
    if e.hp <= 0:
        return
    var n := roundi(raw * (1.45 if e.state == "Broken" else 1.))
    e.hp = maxi(0, e.hp - n)
    streak += 1
    streak_timer = 2.2
    game.data.best = maxi(streak, game.data.best)
    var result := "Parry" if counter else "Charged" if p.state == "Heavy" and p.charge >= .999 else p.state
    if result == "Charged":
        charged_hits += 1
    contact.emit(p, e, result, n)
    if not counter:
        effect.emit("critical" if big else "strike", e, n)
    freeze = maxf(
        freeze, .093 if result == "Charged" else .067 if big else .039 if p.state == "Light2" else .033
    )
    e.impulse = p.pos().direction_to(e.pos()) * sqrt(push * 84.)
    if e.hp == 0:
        e.change("Down", .78)
        effect.emit("kill", e, 0)
        if e == target:
            nearest()
        if not target:
            closing = .46
            freeze = maxf(.083, freeze)
            queued.clear()
        return
    if e.state == "Broken":
        return
    e.posture = maxi(0, e.posture - stun)
    if e.posture == 0:
        e.riposte_pending = false
        e.nova = false
        e.guard = false
        e.stack = 0
        e.change("Broken", 1.38 if e.kind == 3 else 1.81)
        e.executed = false
        flourish("架势击溃", .88)
        effect.emit("break", e, 0)
    elif (big and e.kind != 3 and not e.arcing()) or (e.state == "" and e.kind == 1):
        e.change("Hurt", .24)
        e.cooldown = maxf(e.cooldown, .32)


func swing() -> void:
    var s := game.stats
    var special := p.state == "Ultimate"
    var finishing := p.state == "Finisher"
    var heavy := p.state == "Heavy" or finishing
    var pursuit := p.state == "Pursuit"
    var last := p.state == "Light3"
    var reach := 8.2 if special else 3.45 if pursuit else 3.93 if heavy else 3.72 if last else 3.23
    var linked := false
    clashed = false
    strike_count += 1
    effect.emit("slash", p, roundi(reach * 100))
    for e in enemies:
        if (
            e.hp <= 0
            or e.pos().distance_to(p.pos()) > reach
            or absf(e.position.y - p.position.y) > SWORD_HEIGHT
        ):
            continue
        var diff := absf(angle_difference(p.heading, db.bearing(p.pos(), e.pos())))
        if not special and diff > (1.59 if heavy else 2.08 if last else 1.31):
            continue
        if (
            e.guard
            and not heavy
            and not special
            and not pursuit
            and absf(angle_difference(e.heading, db.bearing(e.pos(), p.pos()))) < 1.8
        ):
            clashed = true
            if e.kind == 3:
                # The master can recover his stance off a blocked cut. The
                # answering move still has a full, readable wind-up.
                e.posture = mini(100, e.posture + 11)
                e.riposte_pending = true
                e.cooldown = minf(e.cooldown, .147)
            else:
                e.posture = maxi(1, e.posture - 3)
            p.impulse = -p.face_dir() * 3.4
            contact.emit(p, e, "Guard", 0)
            effect.emit("block", e, 0)
            freeze = maxf(freeze, .043)
            flourish("对手架剑")
            continue
        if heavy or special or pursuit:
            e.riposte_pending = false
            e.guard = false
            e.stack = 0
        var amount: float
        var impact: int
        var push: float
        if special:
            amount = 112.
            impact = 120
            push = 1.52
        elif finishing and e == target:
            amount = 64. * s.heavy + s.extra
            impact = 0
            push = 1.25
        elif pursuit:
            amount = 36. + s.counter * .4
            impact = 39
            push = .39
        elif heavy:
            # Commit to the planted wind-up to increase poise damage and reach
            # the guard-break threshold without changing a tapped heavy.
            var power := smoothstep(0., 1., p.charge)
            amount = (38. * s.heavy + s.extra) * (1. + .56 * power)
            impact = int(s["break"]) + roundi(40. * power)
            push = 1.13 + .54 * power
        else:
            amount = [16., 19., 29.][p.combo]
            impact = 28 if last else 13
            push = .88 if last else .22
        var executing: bool = finishing and e == target and e.executed
        hurt(e, amount * s.atk, impact, push, special or heavy or last or pursuit)
        if executing:
            freeze = .102
            effect.emit("finish", e, 0)
        if (
            e.kind > 1
            and e.hp > 0
            and (e.state == "" or (e.state == "Wind" and not e.committed))
            and not special
            and not heavy
            and not pursuit
        ):
            e.stack += 1
            if e.stack >= 2:
                e.guard = true
        linked = true
    hit_confirmed = linked
    if p.state.begins_with("Light"):
        next = (p.combo + 1) % 3 if linked else 0
        combo_timer = .87 if linked else 0.
    if linked and not special:
        game.data.focus = mini(100, game.data.focus + (18 if heavy else 24 if last and s.cloud else 14))
        game.data.hp = mini(s.hp, game.data.hp + s.heal)


func receive(e: JYAgent) -> void:
    var dist := e.pos().distance_to(p.pos())
    effect.emit("slash", e, roundi(e.reach * 100))
    if (
        absf(e.position.y - p.position.y) > SWORD_HEIGHT
        or p.state in ["Ultimate", "Down", "Finisher"]
        or guard_grace > 0.
    ):
        return
    if p.state == "Dodge":
        if p.elapsed <= .161 and e.covers(dodge_origin, e.pos()):
            dodges += 1
            reward_window(e, "踏影")
            game.data.focus = mini(100, game.data.focus + 22)
            contact.emit(e, p, "Evade", 0)
            effect.emit("evade", p, 0)
            freeze = .061
        return
    if not e.covers(p.pos(), e.pos()):
        return
    var blocking := (
        p.state == "Guard" and absf(angle_difference(p.heading, db.bearing(p.pos(), e.pos()))) < 1.94
    )
    if blocking and p.elapsed <= game.stats.parry:
        if e.nova and dist > 4.8:
            contact.emit(e, p, "Guard", 0)
            effect.emit("block", p, 0)
            return
        parries += 1
        e.riposte_pending = false
        e.guard = false
        e.stack = 0
        game.data.focus = mini(100, game.data.focus + 35 + game.stats.focus)
        game.qi = minf(100, game.qi + 24)
        hurt(e, game.stats.counter * game.stats.atk, 70, 1., true, true)
        effect.emit("parry", e, 0)
        p.change("Parry", .21)
        reward_window(e, "听风")
        guard_grace = .192
        freeze = .105
        return
    var damage: int = [0, 13, 19, 23][e.kind] + (9 if e.power else 0)
    var braced := blocking and game.qi >= 22.
    if braced:
        damage = ceili(damage * .17)
        game.qi -= 22
        effect.emit("block", p, 0)
    else:
        p.change("Hurt", .305)
        next = 0
        guard_lock = .29
        streak = 0
        freeze = .064
    game.data.hp = maxi(0, game.data.hp - damage)
    contact.emit(e, p, "Guard" if braced else "Wound", damage)
    if not braced:
        effect.emit("wound", p, damage)
    p.impulse = db.forward(e.heading) * (4.2 if braced else 7.9)
    if not game.data.hp:
        p.change("Down", 1.4)
        dying = 1.42


func heavy_windup(dt: float, held: bool) -> void:
    if not p.charging:
        return
    if not held:
        p.charging = false
        return
    if p.elapsed < CHARGE_START:
        return
    if p.charge == 0.:
        effect.emit("charge", p, 0)
    p.charge = minf(1., p.charge + dt / CHARGE_SECONDS)
    p.elapsed = CHARGE_START + .026 * p.charge
    if p.charge >= .9999:
        p.charge = 1.
        p.charging = false
        effect.emit("charged", p, 0)
        flourish("蓄力破势", .62)


func hero(
    dt: float, dir: Vector2, sprint: bool, sneak: bool, attack: bool, defend: bool, heavy_held := false
) -> void:
    p.elapsed += dt
    heavy_windup(dt, heavy_held)
    guard_lock = maxf(0., guard_lock - dt)
    dodge_lock = maxf(0., dodge_lock - dt)
    if p.elapsed >= p.duration and p.state != "" and p.state != "Guard":
        p.change("")
    # A tap may be shorter than a physics frame, including during hit stop.
    # Preserve that one parry window. Holding never restarts it.
    if p.state == "Guard":
        queued.erase("defend")
        if not defend and p.elapsed >= game.stats.parry:
            p.change("")
            guard_lock = .145
    var guard_requested := defend or buffered("defend") or p.state == "Guard"
    if combo_timer <= 0:
        next = 0
    if p.state not in ["Guard", "Heavy", "Dodge"]:
        game.qi = minf(100, game.qi + game.stats.regen * dt)
    # Cancel recovery after contact. A miss has a longer recovery. Input during
    # hit stop survives because now only advances with simulation time.
    var free := p.state in ["", "Guard"]
    if p.arcing() and p.struck and p.state not in ["Ultimate", "Finisher"]:
        var light := p.state.begins_with("Light")
        var defend_time := .47 if light else .68
        var link_time := .7 if light and p.state != "Light3" else .79
        if not hit_confirmed:
            link_time = .91
        var follow := attack or buffered("attack") or buffered("ult") or buffered("heavy")
        free = (guard_requested and p.phase() >= defend_time) or (follow and p.phase() >= link_time)
        if buffered("heavy") and (hit_confirmed or clashed) and (can_finish() or light) and p.phase() > .54:
            free = true
    if p.state == "Parry" and can_chase() and p.phase() > .55:
        free = attack or buffered("attack") or buffered("heavy")
    if p.state == "Dodge" and can_chase() and p.phase() > .67:
        free = attack or buffered("attack")
    if (
        buffered("dash")
        and game.qi >= game.stats.dash
        and dodge_lock <= 0
        and p.state not in ["Hurt", "Ultimate", "Finisher", "Dodge"]
    ):
        queued.erase("dash")
        game.qi -= game.stats.dash
        dodge_lock = .53
        dodge_origin = p.pos()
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
            flourish("万剑归宗", .89)
        elif buffered("heavy") and can_finish():
            queued.erase("heavy")
            queued.erase("attack")
            opening = 0.
            next = 0
            finishers += 1
            target.executed = true
            target.duration = maxf(target.duration, target.elapsed + .53)
            guard_grace = .44
            p.change("Finisher", .684)
            flourish("一剑定川", .91)
            effect.emit("finisher", p, 0)
        elif buffered("heavy") and game.qi >= 30:
            queued.erase("heavy")
            game.qi -= 30
            p.change("Heavy", .76)
            p.charging = heavy_held
            next = 0
        elif guard_requested and guard_lock <= 0 and not (can_chase() and buffered("attack")):
            queued.erase("defend")
            if p.state != "Guard":
                p.change("Guard", 1000.)
        elif (attack or buffered("attack")) and can_chase():
            queued.erase("attack")
            target = marked
            p.aim(target.pos())
            opening = 0.
            pursuits += 1
            next = 0
            p.change("Pursuit", .444)
            flourish("掠影追风")
            effect.emit("pursuit", p, 0)
        elif attack or buffered("attack"):
            queued.erase("attack")
            p.combo = next
            p.change("Light" + str(p.combo + 1), [.412, .443, .588][p.combo] / game.stats.speed)
        elif dir != Vector2.ZERO:
            p.desired = dir * (3.09 if sneak else 10.64 if sprint else 5.95) * (1.17 if p.jump_count else 1.)
            if sneak:
                p.desired_pose = "Sneak"
            if not target or sprint or p.pos().distance_to(target.pos()) > 5:
                p.heading = atan2(dir.x, -dir.y)
    if p.state == "Dodge":
        var t := p.phase()
        p.desired = p.direction * (4.96 / p.duration) * (.1 + .9 * 12. * t * (1. - t) * (1. - t))
    if p.state == "Guard":
        # A tap faces the nearest incoming threat, even when a different
        # opponent is locked. A held guard never refreshes a parry window.
        var imminent := .46
        for foe in enemies:
            if foe.hp <= 0 or foe.impact_in() >= imminent or not foe.covers(p.pos(), foe.pos()):
                continue
            imminent = foe.impact_in()
            p.aim(foe.pos())
        p.desired = dir * 2.48
    if p.arcing():
        if p.state in ["Pursuit", "Finisher"] and target and not p.struck:
            var offset := target.pos() - p.pos()
            p.aim(target.pos())
            p.desired = (
                p.face_dir()
                * clampf((offset.length() - 1.54) * 12.75, 0., 30. if p.state == "Pursuit" else 14.)
            )
        elif target and p.charging and p.charge > 0.:
            p.aim(target.pos())
        elif target and p.phase() < .39 and p.pos().distance_to(target.pos()) > 1.56:
            if p.phase() < .245:
                p.aim(target.pos())
            var step_speed := 6.43 if p.state == "Heavy" else 6.89 if p.state == "Light3" else 5.78
            p.desired = (
                p.face_dir() * minf(step_speed, maxf(0., p.pos().distance_to(target.pos()) - 1.54) / dt)
            )
        elif p.state.begins_with("Light") and p.struck and p.phase() > .56 and not guard_requested:
            p.desired = dir * 2.64
        if not p.struck and p.phase() >= p.contact():
            p.struck = true
            swing()


func next_move(e: JYAgent) -> void:
    var boss := e.kind == 3
    e.pattern += 1
    e.riposting = e.riposte_pending
    e.riposte_pending = false
    e.nova = boss and e.pattern % 3 == 0 and not e.riposting
    e.power = e.nova or (e.pattern % 3 == (2 if boss else 0) and not e.riposting)
    e.chain = (e.kind == 2 and e.pattern % 3 == 2) or (e.enraged and e.pattern % 3 == 1)
    e.reach = 6.58 if e.nova else 3.97 if boss else 3.63 if e.power else 2.89
    e.technique = "Light3" if e.nova else "Heavy" if e.power else "Light1"
    e.sweep_time = .64 if e.nova else .801 if e.power else .515 if e.chain else .625
    e.wind_time = 1.03 if e.nova else .895 if e.power else .425 if e.chain else .664 if boss else .732
    if e.enraged:
        e.wind_time -= .072
    if e.riposting:
        e.wind_time = .386 if e.enraged else .461
        e.sweep_time = .526
        effect.emit("reversal", e, 0)
        e.guard = false
        e.stack = 0
    e.cue_played = false
    e.committed = false
    e.change("Wind", e.wind_time)
    shared_lock = maxf(.43, e.wind_time + e.wind_delay() - .31)
    effect.emit("wind", e, 0)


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
            # Continue the drawn pose into the attack with no return to idle.
            # Keep the fractional overrun so the cue and hit share one clock.
            var carry := e.elapsed - e.duration
            e.change(e.technique, e.sweep_time)
            e.elapsed = e.duration * e.swing_start() + carry
        else:
            if e.state == "Broken":
                e.posture = 100
                e.cooldown = .21
                e.guard = e.kind > 1
                e.executed = false
            elif e.arcing():
                var quick_next := (
                    e.riposte_pending
                    or (e.kind == 2 and e.pattern % 3 == 1)
                    or (e.enraged and e.pattern % 3 == 0)
                )
                e.cooldown = (
                    .12
                    if quick_next
                    else (.29 if e.enraged else .51) if boss else .84 + enemies.find(e) * .14
                )
                e.nova = false
                e.riposting = false
                e.power = false
                e.guard = false
                e.stack = 0
            e.change("")
    if e.impact_in() <= game.stats.parry and not e.cue_played:
        e.cue_played = true
        if e.covers(p.pos(), e.pos()):
            effect.emit("cue", e, 0)
    if e.state == "Wind":
        # Follow only in the first half. When the arc settles the player can
        # walk out of it, even if the target was directly in front at wind-up.
        if e.phase() < .55:
            e.aim(p.pos())
            if not e.nova and d > 1.66:
                var speed := 4.53 if boss else 3.67
                e.desired = e.face_dir() * minf(speed, (d - 1.66) / dt)
        elif not e.committed:
            e.committed = true
            e.guard = false
            e.stack = 0
        return
    if e.arcing():
        if not e.struck and e.phase() >= e.contact():
            e.struck = true
            receive(e)
        return
    if not e.state.is_empty():
        return
    if boss and not e.enraged and e.hp <= e.cap * .5:
        e.enraged = true
        announcement.emit("谢孤鸿   ·   狂澜")
    e.aim(p.pos())
    var dist := 4.62 if boss else 3.29
    if d < dist and e.cooldown <= 0 and shared_lock <= 0:
        next_move(e)
    elif d > dist - .63:
        var flank := 0.
        if enemies.size() == 3 and e.kind == 1 and d > 3.01:
            flank = -.862 if enemies.find(e) == 1 else .862
        elif enemies.size() > 1 and e.kind == 2 and shared_lock > 0. and d < 5.1:
            flank = -1.18
        e.desired = e.face_dir().rotated(flank) * (4.27 if boss else 2.48 if e.kind == 1 else 3.05)
    else:
        var lateral := 1.53 if e.kind == 2 else .98
        e.desired = e.face_dir().rotated(PI * .5 if enemies.find(e) % 2 else -PI * .5) * lateral
        if d < 1.67:
            e.desired -= e.face_dir() * 1.82


func tick(
    dt: float,
    dir: Vector2,
    sprint: bool,
    sneak: bool,
    attack: bool,
    defend: bool,
    jump_held: bool,
    heavy_held := false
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
    if closing > 0.:
        closing = maxf(0., closing - dt)
        p.elapsed += dt
        if p.elapsed >= p.duration:
            p.change("")
        p.tick(dt)
        for foe in enemies:
            foe.elapsed += dt
            foe.tick(dt)
        if closing <= 0.:
            finish("win")
        return
    now += dt
    avoid -= dt
    shared_lock -= dt
    manual_lock -= dt
    combo_timer -= dt
    opening = maxf(0., opening - dt)
    guard_grace = maxf(0., guard_grace - dt)
    flow_left = maxf(0., flow_left - dt)
    streak_timer -= dt
    if streak_timer <= 0:
        streak = 0
    if not is_active and avoid <= 0 and not p.on_roof and p.altitude < 2.:
        for o: Dictionary in db.camps:
            if not o.uid in game.data.defeated and p.pos().distance_to(db.at(o)) < (3.15 if sneak else 9.1):
                start(o)
                break
    expire_commands()
    hero(dt, dir, sprint, sneak, attack, defend, heavy_held)
    p.sustain_lift(dt, jump_held)
    var floating := jump_held and p.jump_count >= 2 and p.vy < -2.1 and game.qi > 1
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
                if b.hp <= 0 or absf(a.position.y - b.position.y) > 1.67:
                    continue
                var diff := b.pos() - a.pos()
                if diff.length() < 1.03:
                    var push := diff.normalized() * (1.03 - diff.length()) * .49 / dt
                    a.desired -= push
                    b.desired += push
        a.tick(dt, floating and i == 0)
    if is_active and not dying:
        if closing <= 0. and (db.at(camp).distance_to(p.pos()) > 23 or p.on_roof):
            finish("escape")
