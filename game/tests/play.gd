extends Node
var app: Node
var folder: String
var problems: Array[String] = []


func verify(ok: bool, tag: String) -> void:
    if not ok:
        problems.append(tag)
    print("QA ", tag, ": ", ok)


func snap(label: String) -> void:
    await get_tree().create_timer(.23).timeout
    await RenderingServer.frame_post_draw
    var path := folder.path_join(label + ".jpg")
    var result := get_viewport().get_texture().get_image().save_jpg(path, .94)
    verify(result == OK, "capture " + label)


func tap(k: Key) -> void:
    for value in [true, false]:
        var ev := InputEventKey.new()
        ev.physical_keycode = k
        ev.keycode = k
        ev.pressed = value
        Input.parse_input_event(ev)
        await get_tree().process_frame


func run(host: Node, args: PackedStringArray) -> void:
    app = host
    folder = args[args.find("--qa") + 1]
    print("QA started ", folder)
    if args.has("--performance"):
        await performance(60. if not args.has("--short") else 4.)
        finish()
        return
    if args.has("--hero-film"):
        app.audio.volume = .41
        await hero_film()
        finish()
        return
    if args.has("--shortcuts"):
        await shortcuts()
        finish()
        return
    if args.has("--steps"):
        await step_test()
        finish()
        return
    if args.has("--spar"):
        await spar()
        finish()
        return
    if args.has("--film"):
        app.audio.volume = .49
        await record()
        finish()
        return
    if args.has("--cycles"):
        await cycles()
        finish()
        return
    if args.has("--combat-film"):
        app.audio.volume = .54
        await blade_film()
        finish()
        return
    if args.has("--world"):
        await world_pass()
        finish()
        return
    if args.has("--field"):
        await field()
        finish()
        return
    if args.has("--read"):
        app.command("start")
        while app.entering:
            await get_tree().process_frame
        verify(app.s.data.contracts.get("quest.letter") == "active", "independent reload letter")
        verify(app.s.data.potions == 4 and app.s.data.coins == 7, "reload money")
        verify(app.s.data.visited.has("place.changle") and app.hero.pos().x > 80., "area")
        verify(app.s.data.inner == "inner.lingxu", "reload cultivation")
        await snap("readback")
        finish()
        return
    if args.has("--route"):
        await route()
        finish()
        return
    await snap("title")
    await click("settings")
    await click("binding")
    await click("assign:interact")
    await tap(KEY_G)
    verify(app.store.options().get("keys", {}).get("interact") == KEY_G, "key remap persisted")
    await click("defaults")
    await snap("controls")
    await click("settingsback")
    await click("back")
    await click("saves")
    await snap("saves")
    await click("back")
    app.command("look")
    await snap("look")
    await click("near")
    verify(app.title.zoom > 2.5 and app.title.lift > 1.4, "portrait preset")
    await snap("inspect_face")
    await click("backview")
    verify(absf(app.title.angle) < 1.0, "cape preset")
    await snap("inspect_cape")
    await click("exhibit")
    await get_tree().create_timer(.63).timeout
    verify(app.title.actor.current.begins_with("Light"), "preview animated sword moves")
    await snap("inspect_action")
    for j in 3:
        await click("next")
        verify(app.ui.hero_index == j + 1, "variant " + str(j))
    await click("near")
    await snap("inspect_master")
    app.command("back")
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    verify(app.mode == "play", "world")
    await snap("hud")
    app.ui.remain = 0.
    await snap("town_play")
    await tap(KEY_M)
    await snap("atlas")
    app.command("resume")
    await tap(KEY_T)
    await snap("skills")
    app.command("resume")
    await tap(KEY_B)
    await snap("book")
    app.command("resume")
    await tap(KEY_ESCAPE)
    await snap("pause")
    app.command("resume")
    finish()


func finish() -> void:
    print("QA FINISHED: ", problems)
    app.audio.silence()
    await get_tree().create_timer(.139).timeout
    get_tree().quit(0 if problems.is_empty() else 1)


func hold(k: Key, pressed: bool) -> void:
    var ev := InputEventKey.new()
    ev.physical_keycode = k
    ev.keycode = k
    ev.pressed = pressed
    Input.parse_input_event(ev)


func walk(k: Key, x: float, z: float, fast := false) -> void:
    if fast:
        hold(KEY_SHIFT, true)
    hold(k, true)
    var p: Vector2 = app.hero.pos()
    var travel_axis := p.direction_to(Vector2(x, z))
    for i in 950:
        if app.mode != "play":
            break
        await get_tree().physics_frame
        p = app.hero.pos()
        if p.distance_to(Vector2(x, z)) < .41:
            break
        if (Vector2(x, z) - p).dot(travel_axis) <= 0.:
            break
    hold(k, false)
    if fast:
        hold(KEY_SHIFT, false)
    await get_tree().physics_frame
    verify(p.distance_to(Vector2(x, z)) < .85, "walk " + str(p) + " goal " + str([x, z]))


func click(cmd: String) -> void:
    await get_tree().process_frame
    await get_tree().process_frame
    for b in app.ui.controls:
        if b.cmd == cmd:
            var pt: Vector2 = b.rect.get_center() * app.ui.scale_factor + app.ui.origin
            for pressed in [true, false]:
                var e := InputEventMouseButton.new()
                e.position = pt
                e.button_index = MOUSE_BUTTON_LEFT
                e.pressed = pressed
                get_viewport().push_input(e, true)
                await get_tree().process_frame
            return
    verify(false, "missing button " + cmd)


func route() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await snap("arrival")
    await walk(KEY_W, -10, 44)
    await tap(KEY_E)
    await snap("inn")
    await click("buy")
    verify(app.s.data.coins == 7 and app.s.data.potions == 4, "buy medicine")
    await click("resume")
    await walk(KEY_W, -10, 31)
    await tap(KEY_E)
    await snap("scholar")
    await click("accept:quest.letter")
    verify(app.s.data.contracts.get("quest.letter") == "active", "accept letter")
    await walk(KEY_W, -10, 25)
    await tap(KEY_M)
    await click("select:place.changle")
    await click("pin:place.changle")
    await walk(KEY_D, 11, 25, true)
    await tap(KEY_Q)
    await snap("before_bridge")
    await walk(KEY_W, 29.2, 25, true)
    await snap("on_bridge")
    await walk(KEY_W, 88, 25, true)
    verify(app.s.data.visited.has("place.changle"), "discover Changle")
    await snap("market")
    await tap(KEY_T)
    await click("equip:inner.lingxu")
    await click("resume")
    await tap(KEY_ESCAPE)
    await click("home")
    var data: Dictionary = app.store.read("journey")
    verify(data.get("inner", "") == "inner.lingxu", "save martial arts")
    verify(data.get("coins") == 7, "save money")
    verify(data.get("x", 0.) >= 87., "save location")
    print("Route saved ", data)


func visit(x: float, z: float, heading := 0.0) -> void:
    app.travel(Vector2(x, z), heading, "")
    app.ui.remain = 0.
    await get_tree().create_timer(.25).timeout


func interact(cmd: String) -> void:
    await tap(KEY_E)
    await click(cmd)


func field() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(-10, 31)
    await interact("accept:quest.letter")
    await visit(44, 110)
    await interact("hand:quest.letter")
    verify(app.s.data.contracts.get("quest.letter") == "done", "delivered")
    await snap("delivered")
    await click("ferry")
    verify(app.hero.pos().distance_to(Vector2(11, 28)) < .3, "ferry")
    await visit(126, 125, PI)
    await tap(KEY_E)
    verify(app.mode == "fish", "fishing")
    await snap("fish")
    while app.mode == "fish" and app.ui.fish_timer < 0.:
        await get_tree().process_frame
    await tap(KEY_E)
    verify(app.s.data.fish == 1, "silver fish")
    await visit(-83, 5)
    await interact("relic:1")
    await click("relic:3")
    await click("relic:2")
    verify(app.s.data.melody, "air step")
    await click("resume")
    await tap(KEY_SPACE)
    await get_tree().create_timer(.23).timeout
    await tap(KEY_SPACE)
    await get_tree().create_timer(.23).timeout
    await tap(KEY_SPACE)
    verify(app.hero.jump_count == 3, "three jumps")
    await snap("leap")
    await visit(-147, 48)
    app.s.data.hour = 21.
    await interact("relic:moon")
    verify(app.s.data.moonArt, "moon art")
    await click("resume")
    await visit(93, 40)
    await snap("market_night")
    app.s.data.hour = 10.
    await visit(150, -38)
    hold(KEY_Z, true)
    await get_tree().create_timer(2.31).timeout
    await tap(KEY_E)
    hold(KEY_Z, false)
    verify(app.s.data.found.has("object.box0"), "sneak")
    await visit(-57, 84)
    app.fight.avoid = 0
    await get_tree().create_timer(1.1).timeout
    verify(app.fight.is_active, "trigger")
    await snap("wind")
    hold(KEY_SHIFT, true)
    hold(KEY_S, true)
    for i in 300:
        await get_tree().physics_frame
        if not app.fight.is_active:
            break
    hold(KEY_SHIFT, false)
    hold(KEY_S, false)
    await get_tree().physics_frame
    verify(not app.fight.is_active and not app.s.data.defeated.has("camp.nanshan"), "escape")
    await visit(-57, 84)
    app.fight.avoid = 0.
    await get_tree().create_timer(.53).timeout
    hold(KEY_J, true)
    await get_tree().create_timer(1.31).timeout
    await snap("sword")
    for i in 620:
        await get_tree().physics_frame
        if not app.fight.is_active:
            break
    hold(KEY_J, false)
    await get_tree().physics_frame
    verify(app.s.data.defeated.has("camp.nanshan"), "wild encounter victory")
    await visit(78, -128)
    await interact("challenge")
    verify(app.fight.is_active, "master duel")
    app.s.data.focus = 100
    await tap(KEY_F)
    await snap("ultimate")
    await get_tree().create_timer(.93).timeout
    app.s.data.hp = 1
    for i in 760:
        await get_tree().physics_frame
        if not app.fight.is_active:
            break
    verify(app.s.data.hp == app.s.stats.hp and not app.fight.is_active, "rescue")
    await snap("peak")
    await visit(-125, -76)
    await snap("falls")
    await visit(-101, 118)
    await snap("petals")
    await visit(-92, 15)
    await snap("bamboo")


func world_pass() -> void:
    await snap("title")
    await click("look")
    await snap("look")
    await click("hat")
    await snap("hat")
    await click("back")
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    var db: JYCatalog = app.db
    var world: JYValley = app.valley
    var count := 0
    var hits: Dictionary = {}
    var query := PhysicsShapeQueryParameters3D.new()
    var capsule := CapsuleShape3D.new()
    capsule.height = 1.76
    capsule.radius = .312
    query.shape = capsule
    query.collision_mask = 1
    var space := world.get_world_3d().direct_space_state
    await get_tree().physics_frame
    for path: PackedVector2Array in db.paths:
        for j in range(1, path.size()):
            var a := path[j - 1]
            var b := path[j]
            var steps := ceili(a.distance_to(b) * 3.)
            for k in steps + 1:
                var v := a.lerp(b, float(k) / steps)
                query.transform = Transform3D(Basis.IDENTITY, db.point(v, .9))
                if not space.intersect_shape(query, 1).is_empty():
                    hits[str([a, b])] = v
                count += 1
    print("Capsule samples ", count, " blocked edges ", hits)
    verify(hits.is_empty(), "roads clear")
    for o: Dictionary in db.interactives:
        var p := db.at(o)
        var at := world.safe_point(p)
        verify(at.distance_to(p) < 2.44, "interact " + o.key)
    for o: Dictionary in db.places:
        var dest := db.at(o) + Vector2(0, 3.33)
        await visit(dest.x, dest.y)
        verify(app.s.data.visited.has(o.uid), "discover " + o.uid)
        verify(not world.obstructed(app.hero.pos(), .31), "landing " + o.uid)
    for t in [
        [-10, 52, 0., 9.4, "town_play"],
        [11, 25, 1.571, 9.4, "bridge"],
        [-15.42, 43, 0., 16.5, "pedestal"],
        [53, 38, 0., 10.5, "deer"],
        [93, 40, 0, 20., "night"],
        [-10, -14, 0, 17.6, "pavilion"],
        [43, 113, -1.43, 11., "dock"],
        [-48, -106, 0, 16., "temple"],
        [-125, -76, 0, 11., "falls"],
        [-101, 116, 0, 10., "petals"],
        [-92, 15, 0, 10., "bamboo"],
        [78, -121, 0, 12., "peak"],
        [143, -20, 0, 18., "stockade"],
        [-145, 48, 0, 20., "manor"],
        [128, 119, 3.1415926, 16., "lake"]
    ]:
        app.s.data.hour = t[3]
        await visit(t[0], t[1], t[2])
        await snap(t[4])
    await visit(-10, -18)
    await walk(KEY_W, -10, -25)
    await visit(-14, -21)
    await walk(KEY_D, -6, -21)
    await visit(-10, 52)
    await tap(KEY_M)
    await click("select:place.changle")
    await click("warp:place.changle")
    verify(app.hero.pos().distance_to(Vector2(93, 28.33)) < .3, "fast travel")


func performance(duration: float) -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    var report: Dictionary = {
        "backend": RenderingServer.get_current_rendering_method(),
        "gpu": RenderingServer.get_video_adapter_name(),
        "seconds_per_run": duration,
        "resolution": str(get_viewport().get_visible_rect().size),
        "physical_size": str(DisplayServer.window_get_size()),
        "scale": get_viewport().scaling_3d_scale,
        "quality": app.settings.quality,
        "vsync": DisplayServer.window_get_vsync_mode(),
        "runs": {}
    }
    for v in [["street", -10, 46, .0], ["bridge", 23, 25, PI * .5], ["combat", 143, -25, .0]]:
        var battle: bool = v[0] == "combat"
        await visit(v[1], v[2], v[3])
        app.fight.avoid = 0.
        var t0 := Time.get_ticks_usec()
        var prev := t0
        var warmup := 10. if duration >= 60. else 1.
        var samples := PackedFloat64Array()
        var sum_draws := 0.
        var sum_prims := 0.
        var max_mem := 0.
        var max_draw := 0.
        var max_prims := 0.
        var dt_max := 0.
        var worst_pos: Vector2
        if battle:
            hold(KEY_J, true)
        while true:
            await get_tree().process_frame
            var cur := Time.get_ticks_usec()
            var t: float = float(cur - t0) / 1000000.
            if battle:
                app.s.data.hp = app.s.stats.hp
                for foe in app.fight.enemies:
                    foe.hp = foe.cap
            else:
                app.yaw = v[3] + .48 * sin(t * .73)
                var off: float = sin(t * .65) * 4.
                if v[0] == "street":
                    app.hero.position.z = 43. + off
                else:
                    app.hero.position.x = 26. + off
            if t >= warmup:
                var ms := float(cur - prev) / 1000.
                samples.append(ms)
                var draws := Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)
                var prims := Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)
                sum_draws += draws
                sum_prims += prims
                max_draw = maxf(max_draw, draws)
                max_prims = maxf(max_prims, prims)
                max_mem = maxf(max_mem, Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED))
                if ms > dt_max:
                    dt_max = ms
                    worst_pos = app.hero.pos()
            prev = cur
            if t > warmup + duration:
                break
        if battle:
            verify(app.fight.enemies.size() == 3, "benchmark three enemies")
            hold(KEY_J, false)
        samples.sort()
        var n := samples.size()
        var entry: Dictionary = {
            "frames": n,
            "fps": snappedf(n / duration, .1),
            "ms_med": samples[n / 2],
            "ms_p95": samples[floori(n * .95)],
            "ms_p99": samples[floori(n * .99)],
            "max_ms": dt_max,
            "worst": str(worst_pos),
            "avg_draws": roundi(sum_draws / n),
            "peak_draws": max_draw,
            "avg_prims": roundi(sum_prims / n),
            "peak_prims": max_prims,
            "peak_video_mib": snappedf(max_mem / 1048576., .1)
        }
        print("BENCH ", v[0], " ", entry)
        report.runs[v[0]] = entry
        FileAccess.open(folder.path_join("performance.json"), FileAccess.WRITE).store_string(
            JSON.stringify(report, "  ")
        )


func record() -> void:
    await get_tree().create_timer(1.63).timeout
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await get_tree().create_timer(1.68).timeout
    await walk(KEY_W, -10, 44)
    await tap(KEY_E)
    await get_tree().create_timer(1.66).timeout
    await click("buy")
    await get_tree().create_timer(1.04).timeout
    await click("resume")
    await walk(KEY_W, -10, 31)
    await tap(KEY_E)
    await get_tree().create_timer(1.24).timeout
    await click("accept:quest.letter")
    await walk(KEY_W, -10, 25)
    hold(KEY_RIGHT, true)
    for i in 39:
        await get_tree().physics_frame
    hold(KEY_RIGHT, false)
    await get_tree().process_frame
    await get_tree().process_frame
    app.yaw = PI * .5
    await walk(KEY_W, 11, 25, true)
    await get_tree().create_timer(.56).timeout
    await walk(KEY_W, 29.2, 25)
    await walk(KEY_W, 88, 25, true)
    await get_tree().create_timer(1.2).timeout
    await tap(KEY_M)
    await get_tree().create_timer(2.).timeout
    await tap(KEY_M)
    await get_tree().create_timer(.72).timeout
    verify(
        app.s.data.visited.has("place.changle") and app.s.data.contracts.get("quest.letter") == "active",
        "film crossed valley"
    )


func cycles() -> void:
    var samples: Array = []
    var counts: Array = []
    var count0 := 0
    for i in range(6):
        app.start(false)
        while app.entering:
            await get_tree().process_frame
        await get_tree().create_timer(.65).timeout
        await visit(126, 125)
        await visit(93, 30)
        app.menu()
        await get_tree().create_timer(.58).timeout
        var textures := Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED) / 1048576.
        var memory := Performance.get_monitor(Performance.RENDER_VIDEO_MEM_USED) / 1048576.
        var nodes := int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT))
        var orphan := int(Performance.get_monitor(Performance.OBJECT_ORPHAN_NODE_COUNT))
        var objects := int(Performance.get_monitor(Performance.OBJECT_COUNT))
        if i == 0:
            count0 = nodes
        samples.append(memory)
        counts.append(nodes)
        print(
            "CYCLE ",
            i,
            " nodes=",
            nodes,
            " orphan=",
            orphan,
            " objects=",
            objects,
            " videoMiB=",
            memory,
            " texturesMiB=",
            textures
        )
        verify(orphan == 0, "orphan count")
    verify(counts.back() <= count0 + 3, "stable nodes")
    verify(samples.back() <= samples[1] + 30., "video memory stabilized")


func capture_move(label: String) -> void:
    await RenderingServer.frame_post_draw
    var shot := get_viewport().get_texture().get_image()
    verify(shot.save_jpg(folder.path_join(label + ".jpg"), .97) == OK, "move " + label)


func blade_film() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(78, -128)
    await interact("challenge")
    var duel: JYEncounter = app.fight
    var captured := {}
    var hit_press := -1
    var sidestep := 0
    var throttle := 0
    var parry_input := 0
    # This is a key-event replay on the regular mountain encounter. No HP,
    # timing, posture, resources or win conditions are overridden.
    for i in 2100:
        await get_tree().physics_frame
        if not duel.is_active or duel.dying > 0:
            break
        var e := duel.target
        if not e:
            continue
        if sidestep > 0:
            sidestep -= 1
            if sidestep == 0:
                hold(KEY_D, false)
        var incoming := e.impact_in()
        var tag := ""
        if incoming < .178 and e.covers(duel.p.pos(), e.pos()):
            tag = "window"
        if duel.p.state == "Parry" and duel.freeze > 0:
            tag = "deflect"
        if duel.p.state == "Dodge" and duel.dodges > 0 and duel.p.phase() > .46:
            tag = "sidestep"
        if duel.p.state == "Pursuit" and duel.p.phase() > .405:
            tag = "pursuit"
        if duel.can_finish() and duel.freeze > 0:
            tag = "opening"
        if duel.p.state == "Finisher" and duel.p.phase() > .56:
            tag = "finisher"
        if duel.p.state == "Ultimate" and duel.p.phase() > .45:
            tag = "circle"
        if not tag.is_empty() and not captured.has(tag):
            captured[tag] = true
            capture_move(tag)
        if incoming < .157 and hit_press != e.pattern and duel.p.state not in ["Ultimate", "Finisher"]:
            hit_press = e.pattern
            if e.pattern % 3 == 2:
                hold(KEY_D, true)
                sidestep = 13
                hold(KEY_C, true)
                hold(KEY_C, false)
            else:
                hold(KEY_2, true)
                hold(KEY_2, false)
                parry_input += 1
            throttle = 7
        elif throttle <= 0 and incoming > .39:
            var key: Key = KEY_NONE
            if duel.can_finish():
                key = KEY_E
            elif duel.can_chase():
                key = KEY_1
            elif (
                duel.game.data.focus >= 100
                and e.pattern > 1
                and duel.p.state in ["", "Light1", "Light2", "Light3"]
            ):
                key = KEY_F
            elif e.pattern >= 2 and duel.p.state in ["", "Light1", "Light2", "Light3"]:
                if not e.guard:
                    key = KEY_1
                elif duel.game.qi >= 30:
                    key = KEY_3
            if key != KEY_NONE:
                hold(key, true)
                hold(key, false)
                throttle = 9
        throttle -= 1
    hold(KEY_D, false)
    verify(duel.parries > 0, "parry by tapping 2")
    verify(duel.dodges > 0, "perfect dodge by C")
    verify(duel.pursuits > 0 and duel.finishers > 0, "pursuit and finisher")
    verify(app.s.data.duels > 0, "natural win against master")
    print(
        "DUEL parries ",
        duel.parries,
        " dodges ",
        duel.dodges,
        " pursuits ",
        duel.pursuits,
        " finishers ",
        duel.finishers,
        " strikes ",
        duel.strike_count,
        " hp ",
        app.s.data.hp,
        " wins ",
        app.s.data.duels
    )
    await get_tree().create_timer(1.47).timeout


func spar() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(-10, 44, .37)
    app.s.data.hp = 79
    app.s.data.focus = 51
    app.s.data.qi = 64.
    await tap(KEY_ESCAPE)
    var pos: Vector2 = app.hero.pos()
    var before := JSON.stringify(app.s.data)
    var stored := JSON.stringify(app.store.read(app.active_slot))
    var user_file: String = app.store.filename(app.active_slot)
    var checkpoint := FileAccess.get_sha256(user_file)
    await click("spar")
    verify(app.mode == "spar", "practice picker")
    if app.mode != "spar":
        return
    await snap("spar")
    for which in ["guard", "rain", "band", "master"]:
        await click("practice:" + which)
        verify(app.mode == "play" and app.fight.is_active, "start optional " + which)
        if not app.fight.is_active:
            return
        verify(app.fight.enemies.size() == (3 if which == "band" else 1), "match opponents " + which)
        verify(app.s.data.hp == app.s.stats.hp and app.s.data.focus == 0, "independent practice resources")
        await tap(KEY_M)
        verify(app.mode == "play", "map does not escape practice")
        if which == "guard":
            hold(KEY_J, true)
            for i in 420:
                if app.mode != "play":
                    break
                await get_tree().physics_frame
            hold(KEY_J, false)
            verify(app.mode == "spar", "practice victory returns to chooser")
            await snap("spar_report")
        elif which == "master":
            for j in 1600:
                if app.mode != "play":
                    break
                await get_tree().physics_frame
            verify(app.mode == "spar", "practice defeat returns to chooser")
        else:
            await get_tree().create_timer(1.15).timeout
            if which == "band":
                await snap("surrounded")
            await tap(KEY_R)
            await tap(KEY_ESCAPE)
            verify(FileAccess.get_sha256(user_file) == checkpoint, "pausing practice never rewrites the save")
            await click("leavepractice")
        verify(app.mode == "spar" and not app.fight.is_active, "return from " + which)
        verify(app.hero.pos().distance_to(pos) < .0001, "same spot after " + which)
        verify(JSON.stringify(app.s.data) == before, "all state restored " + which)
        verify(JSON.stringify(app.store.read(app.active_slot)) == stored, "saved progress unchanged " + which)
        if app.mode != "spar":
            return
    await tap(KEY_ESCAPE)
    verify(app.mode == "play" and not app.fight.is_active, "back to exploration")


func turn_actor(from_angle: float, to_angle: float, seconds: float) -> void:
    var steps := roundi(seconds * 60.)
    var character: JYAppearance = app.title.actor
    for j in steps:
        await get_tree().physics_frame
        var k := smoothstep(0., 1., float(j) / steps)
        app.title.angle = lerpf(from_angle, to_angle, k)
        if not (
            character.skeleton.get_bone_pose_rotation(character.skeleton.find_bone("Tail")).is_normalized()
        ):
            verify(false, "invalid cloth pose")
            break
    verify(character.role == "player", "Shen remains the subject")


func hero_film() -> void:
    await get_tree().create_timer(.56).timeout
    await click("look")
    await turn_actor(PI + .44, PI - .49, 2.08)
    await click("near")
    await turn_actor(PI + .412, PI - .331, 2.62)
    await click("hat")
    await turn_actor(PI - .331, PI + .441, 2.28)
    await click("hat")
    await click("backview")
    await turn_actor(.567, -.446, 2.86)
    await click("full")
    await turn_actor(PI + .239, -PI + .239, 5.96)
    await click("exhibit")
    await turn_actor(PI - .429, PI + .147, 6.55)
    verify(app.ui.hero_index == 0 and app.title.actor.show_hat, "complete single-character showcase")


func click_world(button: MouseButton) -> void:
    for value in [true, false]:
        var event := InputEventMouseButton.new()
        event.position = get_viewport().get_visible_rect().get_center()
        event.button_index = button
        event.pressed = value
        get_viewport().push_input(event, true)


func step_test() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(78, -128)
    await interact("challenge")
    var p: JYAgent = app.hero
    var duel: JYEncounter = app.fight
    var enemy := duel.target
    for i in 160:
        await get_tree().physics_frame
        if enemy.impact_in() < .117:
            click_world(MOUSE_BUTTON_RIGHT)
            break
    for i in 45:
        await get_tree().physics_frame
        if duel.can_chase():
            click_world(MOUSE_BUTTON_LEFT)
            break
    for i in 49:
        await get_tree().physics_frame
    verify(duel.parries > 0 and duel.pursuits > 0, "brief mouse taps parry and pursue")
    # The encounter is still live while the direction changes.
    for block in [false, true]:
        hold(KEY_K, block)
        for pair in [[KEY_D, "Right"], [KEY_A, "Left"], [KEY_S, "Back"], [KEY_W, "Forward"]]:
            var found := false
            var label: String = ("Guard" if block else "Step") + pair[1]
            hold(pair[0], true)
            for i in 32:
                await get_tree().physics_frame
                if p.view.current == label and i >= 6:
                    found = true
                    if label in ["StepLeft", "GuardRight"]:
                        capture_move(label)
                    break
            hold(pair[0], false)
            verify(found, "live footwork " + label)
    hold(KEY_K, false)
    verify(duel.is_active and app.hero.pos().distance_to(enemy.pos()) < 9., "camera retained target")
    await get_tree().create_timer(.262).timeout


func pointer_event(button: MouseButton, down: bool, at: Vector2) -> void:
    var event := InputEventMouseButton.new()
    event.position = at * app.ui.scale_factor + app.ui.origin
    event.button_index = button
    event.pressed = down
    get_viewport().push_input(event, true)


func fresh_practice() -> void:
    if app.fight.is_active:
        await tap(KEY_ESCAPE)
        await click("leavepractice")
    await click("practice:master")
    await get_tree().physics_frame


func shortcuts() -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(-10, 44)
    await tap(KEY_E)
    verify(app.mode == "talk" and app.hero.state.is_empty(), "E interacts during exploration")
    await tap(KEY_ESCAPE)
    await tap(KEY_ESCAPE)
    await click("spar")
    await fresh_practice()
    await snap("shortcut_bar")
    for pair in [
        [KEY_1, "Light1"],
        [KEY_2, "Guard"],
        [KEY_3, "Heavy"],
        [KEY_E, "Heavy"],
        [KEY_C, "Dodge"],
        [KEY_J, "Light1"],
        [KEY_K, "Guard"],
        [KEY_L, "Heavy"],
        [KEY_CTRL, "Dodge"]
    ]:
        await fresh_practice()
        await tap(pair[0])
        await get_tree().physics_frame
        verify(app.hero.state == pair[1], "key " + OS.get_keycode_string(pair[0]) + " triggers " + pair[1])
    for pair in [[MOUSE_BUTTON_XBUTTON1, "Dodge"], [MOUSE_BUTTON_XBUTTON2, "Heavy"]]:
        await fresh_practice()
        click_world(pair[0])
        await get_tree().physics_frame
        await get_tree().physics_frame
        verify(app.hero.state == pair[1], "mouse side button " + str(pair[0]) + " triggers " + pair[1])
    var states := ["Light1", "Guard", "Heavy", "Dodge", "Ultimate"]
    for i in states.size():
        await fresh_practice()
        if i == 4:
            app.s.data.focus = 100
        var center := Vector2(1046. + 111. * i, 804.)
        pointer_event(MOUSE_BUTTON_LEFT, true, center)
        for t in 4:
            await get_tree().physics_frame
        verify(app.hero.state == states[i], "HUD button " + states[i])
        if i == 1:
            for t in 18:
                await get_tree().physics_frame
            verify(app.hero.state == "Guard", "hold guard past initial parry window via HUD")
        pointer_event(MOUSE_BUTTON_LEFT, false, Vector2(737, 443))
        for t in 22:
            await get_tree().physics_frame
        if i > 0:
            verify(
                (
                    app.fight.strike_count <= (1 if i in [2, 4] else 0)
                    and not app.hero.state.begins_with("Light")
                ),
                "HUD did not leak attack " + states[i]
            )
        if i == 1:
            verify(app.hero.state != "Guard", "release guard outside button")
    await fresh_practice()
    pointer_event(MOUSE_BUTTON_LEFT, true, Vector2(1268, 871))
    pointer_event(MOUSE_BUTTON_LEFT, false, Vector2(1268, 871))
    for t in 3:
        await get_tree().physics_frame
    verify(app.hero.state == "Heavy", "the keycap below a skill also activates it")
    await fresh_practice()
    pointer_event(MOUSE_BUTTON_LEFT, true, Vector2(706, 413))
    for t in 40:
        await get_tree().physics_frame
    pointer_event(MOUSE_BUTTON_LEFT, false, Vector2(1268, 804))
    verify(app.fight.strike_count >= 2, "holding left click still chains outside the bar")
    await fresh_practice()
    pointer_event(MOUSE_BUTTON_LEFT, true, Vector2(1157, 804))
    await tap(KEY_ESCAPE)
    pointer_event(MOUSE_BUTTON_LEFT, false, Vector2(1157, 804))
    await click("resume")
    for t in 19:
        await get_tree().physics_frame
    verify(app.hero.state == "" and app.fight.strike_count == 0, "pause clears held pointer state")
    await tap(KEY_ESCAPE)
    await click("settings")
    await click("binding")
    await click("assign:heavy")
    await tap(KEY_V)
    verify(app.store.options().keys.get("heavy", 0) == KEY_V, "rebound heavy saved")
    await click("settingsback")
    await click("back")
    await click("resume")
    await fresh_practice()
    await tap(KEY_E)
    verify(app.hero.state == "", "E cannot override a custom heavy")
    await tap(KEY_V)
    await get_tree().physics_frame
    verify(app.hero.state == "Heavy", "custom heavy works")
    await tap(KEY_ESCAPE)
    await click("settings")
    await click("binding")
    await click("defaults")
    verify(app.store.options().keys.is_empty(), "defaults restored")
