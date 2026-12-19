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
    if args.has("--ink-colour"):
        app.set_ink(1)
    if args.has("--roof") or args.has("--roof-read") or args.has("--roof-film") or args.has("--lift-film"):
        await rooftop(args.has("--roof-read"), args.has("--roof-film"), args.has("--lift-film"))
        finish()
        return
    if args.has("--new-game"):
        await new_game_flow()
        finish()
        return
    if args.has("--soundcheck"):
        await soundcheck()
        finish()
        return
    if args.has("--ink-film"):
        app.audio.volume = .41
        await drifting()
        finish()
        return
    if args.has("--switch-check"):
        await ink_switches(args.has("--ink-profile"))
        finish()
        return
    if args.has("--swatch") or args.has("--plates"):
        await compare_looks(args.has("--plates"))
        finish()
        return
    if args.has("--performance"):
        app.set_ink(0 if args.has("--orig") else 2 if args.has("--black") else 1)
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
    if args.has("--combat-film") or args.has("--clean-form"):
        app.audio.volume = .54
        await blade_film(args.has("--clean-form"))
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
    var data: Dictionary = app.store.read(app.active_slot)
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


func blade_film(clean := false) -> void:
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await visit(78, -128)
    await interact("challenge")
    var duel: JYEncounter = app.fight
    var observer: Camera3D
    var center := Vector3.ZERO
    if clean:
        app.fx.hide()
        app.ui.layer_enabled = false
        observer = Camera3D.new()
        app.valley.add_child(observer)
        observer.fov = 39.
        observer.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
        observer.make_current()
        center = (duel.target.position + duel.p.position) * .5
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
        if clean:
            var dest := duel.p.position.lerp(e.position, .5)
            center = center.lerp(dest, .18)
            var view := Vector3(-.89, .214, .4).normalized()
            observer.position = (
                center
                + Vector3.UP * .974
                + view * clampf(4. + duel.p.pos().distance_to(e.pos()) * .44, 4.35, 7.1)
            )
            observer.look_at(center + Vector3.UP * 1.07)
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
    verify(
        duel.p.footing.corrections > 0 and duel.p.footing.greatest_shift <= .169, "bounded ground correction"
    )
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


func compare_frames(label: String, full: bool, hide_ui := false) -> void:
    var running: bool = app.is_processing()
    var physics: bool = app.is_physics_processing()
    app.set_process(false)
    app.set_physics_process(false)
    app.ui.layer_enabled = not hide_ui
    app.ui.remain = 0.
    if app.valley:
        app.painting.set_time(app.valley.night, false)
    var views: Array = [0, 1, 2] if full else [1]
    for mode in views:
        app.set_ink(mode)
        app.ui.queue_redraw()
        for i in 5:
            await RenderingServer.frame_post_draw
        var path := folder.path_join(label + "-" + str(mode) + ".jpg")
        verify(
            get_viewport().get_texture().get_image().save_jpg(path, .977) == OK,
            "plate " + label + "-" + str(mode)
        )
    app.ui.layer_enabled = true
    app.set_process(running)
    app.set_physics_process(physics)


func compare_looks(full: bool) -> void:
    await get_tree().create_timer(.52).timeout
    await compare_frames("title", full)
    app.command("look")
    app.command("near")
    await get_tree().create_timer(.41).timeout
    await compare_frames("shen", full, true)
    app.command("back")
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    var stops := [
        ["street", -10, 52, 0., 9.4, .237, 5.39],
        ["bridge", 11, 25, 1.571, 9.4, .177, 5.39],
        ["falls", -125, -76, 0., 11., .123, 5.65],
        ["night", 93, 40, 0., 20., .195, 5.39]
    ]
    if full:
        stops.append_array(
            [
                ["water", 43, 113, -1.43, 11., .154, 5.32],
                ["snow", 78, -121, 0., 12., .161, 5.4],
                ["grove", -92, 15, 0., 10., .162, 5.39],
                ["temple", -48, -104, 0., 16., .132, 6.2],
                ["peak", -23, -36, 1.61, 7.5, .066, 6.27]
            ]
        )
    for v in stops:
        app.s.data.hour = v[4]
        app.fight.avoid = 15.
        await visit(v[1], v[2], v[3])
        app.pitch = v[5]
        app.zoom = v[6]
        app.set_camera(.1, true)
        await get_tree().create_timer(.246).timeout
        await compare_frames(v[0], full, v[0] not in ["street", "night"])
    app.s.data.hour = 10.4
    await visit(78, -128)
    await interact("challenge")
    for i in 130:
        await get_tree().physics_frame
        if app.fight.target.impact_in() < .164:
            await compare_frames("combat", full)
            break
    app.set_ink(1)


func ink_switches(ink_profile: bool) -> void:
    var default_style := 1 if ink_profile else 0
    verify(
        app.painting.style == default_style and app.ui.paint_mode == default_style,
        "default palette for edition"
    )
    var profile := "JianYinInkStudy211" if ink_profile else "JianYinQingXi"
    verify(OS.get_user_data_dir().get_file() == profile, "isolated user directory")
    if not ink_profile:
        await tap(KEY_F6)
        verify(app.painting.style == 1, "enter ink from classic")
    for expected in [2, 0, 1]:
        await tap(KEY_F6)
        verify(
            app.painting.style == expected and app.painting.visible == (expected != 0),
            "title F6 " + str(expected)
        )
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    await tap(KEY_F7)
    verify(app.ui.scenery_only, "sightseeing hides HUD")
    await tap(KEY_ESCAPE)
    verify(app.mode == "pause", "pause accessible while sightseeing")
    await tap(KEY_ESCAPE)
    await tap(KEY_F7)
    verify(not app.ui.scenery_only, "F7 restores HUD")
    await visit(78, -128)
    await interact("challenge")
    await tap(KEY_F7)
    verify(not app.ui.scenery_only, "F7 ignored in combat")
    var enemy: JYAgent = app.fight.target
    for expected in [2, 0, 1]:
        await tap(KEY_F6)
        verify(
            (
                app.ui.paint_mode == expected
                and app.valley.ink_level == expected
                and app.fx.paint_mode == expected
            ),
            "live change " + str(expected)
        )
        verify(app.fight.is_active and app.fight.target == enemy, "target not interrupted")
    verify(not app.fight.queued.has("heavy") and not app.fight.queued.has("attack"), "no unintended input")
    await tap(KEY_ESCAPE)
    await tap(KEY_F6)
    verify(app.mode == "pause" and app.painting.style == 2, "pause preview")
    await tap(KEY_ESCAPE)
    verify(app.mode == "play" and app.fight.target == enemy, "resume encounter")
    await get_tree().create_timer(.3).timeout


func hold_view(seconds: float) -> void:
    for i in int(seconds * 60.):
        await get_tree().physics_frame


func drifting() -> void:
    app.set_ink(1)
    await hold_view(2.5)
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    app.ui.remain = 0.
    await hold_view(.86)
    await tap(KEY_F7)
    hold(KEY_W, true)
    await hold_view(3.67)
    hold(KEY_W, false)
    await hold_view(.55)
    app.s.data.hour = 8.2
    await visit(10.75, 25.2, PI * .5)
    app.pitch = .127
    app.set_camera(.1, true)
    await hold_view(.6)
    hold(KEY_W, true)
    await hold_view(3.56)
    hold(KEY_W, false)
    await hold_view(.47)
    await visit(-92, 15., 0.)
    app.set_ink(2)
    app.pitch = .127
    app.set_camera(.1, true)
    for i in 229:
        app.yaw = .71 * smoothstep(0., 1., float(i) / 228.) - .15
        await get_tree().physics_frame
    app.set_ink(1)
    app.s.data.hour = 20.1
    await visit(93, 40, 0.)
    app.pitch = .178
    app.set_camera(.1, true)
    hold(KEY_W, true)
    await hold_view(2.68)
    hold(KEY_W, false)
    await hold_view(.82)
    verify(app.mode == "play", "open world traversal in ink")


func held_frames(frames: int) -> void:
    for i in frames:
        await get_tree().physics_frame


func rooftop(reload_save: bool, film: bool, lesson: bool) -> void:
    var sounds: Array[String] = []
    app.audio.heard.connect(func(id: String): sounds.append(id))
    if film or lesson:
        app.audio.volume = .52
        app.set_ink(1)
    app.start(reload_save)
    while app.entering:
        await get_tree().process_frame
    var player: JYAgent = app.hero
    if reload_save:
        await held_frames(25)
        verify(
            player.on_roof and player.position.y > 10.1 and player.pos().distance_to(Vector2(-20, 42)) < .6,
            "inn roof after restart"
        )
        verify(app.store.read(app.active_slot).has("roof_y"), "tile height survived loading")
        await snap("roof_return")
        return
    if film:
        await tap(KEY_F7)
    if lesson:
        # Use the same six wheel steps as the player to frame the full arc.
        app.zoom += 6. * .404
    app.s.data.hour = 8.37
    await visit(-10, 36, PI * .5)
    if lesson:
        app.ui.notify("单按空格    ·    轻跳", 1.7)
        await held_frames(13)
    await held_frames(36)
    # One press on level paving, then two presses at the same spot so the
    # ordinary jump and the air step can be compared in one continuous shot.
    var floor_y := player.position.y
    var pivot_y: float = app.pivot.position.y
    var peak := 0.
    var rise := 0.
    var before := player.touchdown
    await tap(KEY_SPACE)
    for i in 52:
        await get_tree().physics_frame
        peak = maxf(peak, player.position.y - floor_y)
        rise = maxf(rise, app.pivot.position.y - pivot_y)
        if i == 19:
            capture_move("low_jump")
    print("HOP rise ", peak, " camera ", rise)
    verify(peak > 1.3 and peak < 1.5 and rise < .8, "one press gives a low hop and steady camera")
    verify(
        player.jump_count == 0 and player.touchdown == before + 1 and not player.on_roof,
        "short hop lands on street"
    )
    verify(sounds.has("jump") and not sounds.has("air_step"), "one press plays no air step")
    if lesson:
        app.ui.notify("第二下轻点    ·    小幅借力", 2.12)
        await held_frames(23)
    await held_frames(19)
    # Keep position and interval the same for the short second tap.
    await tap(KEY_SPACE)
    await held_frames(10)
    hold(KEY_SPACE, true)
    await held_frames(4)
    hold(KEY_SPACE, false)
    peak = 0.
    for i in 74:
        await get_tree().physics_frame
        peak = maxf(peak, player.position.y - floor_y)
        if i == 16:
            capture_move("air_tap_clean" if film else "air_tap")
    print("TAP peak ", peak)
    verify(
        peak > 2.25 and peak < 2.75 and player.jump_count == 0 and not player.on_roof,
        "quick second press gives small air step"
    )
    if lesson:
        app.ui.notify("第二下按到半格    ·    约 0.25 秒    ·    登上百草堂", 3.1)
        await held_frames(35)
    await held_frames(12)
    hold(KEY_W, true)
    await tap(KEY_SPACE)
    await held_frames(10)
    hold(KEY_SPACE, true)
    await held_frames(15)
    hold(KEY_SPACE, false)
    peak = 0.
    for i in 35:
        await get_tree().physics_frame
        peak = maxf(peak, player.position.y - floor_y)
        if i == 1:
            capture_move("air_half_clean" if film else "air_half")
    print("MEDIUM peak ", peak, " held ", player.lift_time)
    verify(peak > 4.55 and peak < 5.7, "quarter second air step reaches shop height")
    hold(KEY_W, false)
    await held_frames(73)
    print("SHOP ", player.position)
    verify(player.on_roof and player.jump_count == 0 and player.position.y > 5.45, "street to shop")
    verify(
        sounds.has("jump") and sounds.has("land") and app.audio.step_id == "tile",
        "jump and tiled landing foley"
    )
    await snap("roof_shop")
    hold(KEY_W, true)
    await held_frames(27)
    hold(KEY_W, false)
    await held_frames(12)
    verify(player.on_roof and player.position.y > 6.7, "walk up the roof")
    await snap("roof_ridge")
    if film:
        # Turn to the inn on the opposite side. All travel after the opening
        # setup is driven by live controls, including the 20 m street crossing.
        var inn := Vector2(-20., 42.)
        var angle: float = app.db.bearing(player.pos(), inn)
        for i in 119:
            app.yaw = lerp_angle(PI * .5, angle, smoothstep(0., 117., i))
            app.pitch = lerpf(.237, .305, smoothstep(0., 117., i))
            await get_tree().physics_frame
        app.yaw = angle
        await held_frames(16)
        hold(KEY_SHIFT, true)
        hold(KEY_W, true)
        await tap(KEY_SPACE)
        await held_frames(25)
        hold(KEY_SPACE, true)
        for i in 100:
            await get_tree().physics_frame
            if player.pos().distance_to(inn) < .19:
                break
        hold(KEY_SPACE, false)
        hold(KEY_W, false)
        hold(KEY_SHIFT, false)
        await held_frames(70)
        verify(player.pos().distance_to(inn) < .41 and player.on_roof, "continuous street crossing")
    else:
        await visit(-10, 42, -PI * .5)
        if lesson:
            app.ui.notify("第二下按满一格    ·    约 0.5 秒    ·    飞上青溪客栈", 3.39)
            await held_frames(14)
        await held_frames(35)
        hold(KEY_W, true)
        await tap(KEY_SPACE)
        await held_frames(10)
        hold(KEY_SPACE, true)
        await held_frames(30)
        hold(KEY_SPACE, false)
        peak = 0.
        for i in 44:
            await get_tree().physics_frame
            peak = maxf(peak, player.position.y - floor_y)
            if i == 2:
                capture_move("air_full")
        print("FULL peak ", peak, " held ", player.lift_time)
        verify(peak > 8.7 and peak < 9.5, "half second reaches the inn without overshooting")
        hold(KEY_W, false)
        await held_frames(69)
    print("INN ", player.position)
    verify(player.on_roof and player.position.y > 10.1 and player.jump_count == 0, "street to inn")
    verify(sounds.has("air_step"), "second wind")
    await snap("roof_inn")
    app.save_game()
    verify(absf(app.store.read(app.active_slot).get("roof_y", -1) - player.position.y) < .02, "rooftop save")
    if lesson:
        app.ui.notify("继续按住可滑翔    ·    松开落下", 1.67)
        await held_frames(99)
    if not film:
        return
    var previous_yaw: float = app.yaw
    for i in 97:
        app.yaw = lerpf(previous_yaw, 0., smoothstep(0., 95., i))
        await get_tree().physics_frame
    await held_frames(13)
    hold(KEY_W, true)
    await tap(KEY_SPACE)
    await held_frames(82)
    hold(KEY_W, false)
    await held_frames(60)
    verify(player.on_roof and player.position.y < 8. and player.position.y > 5.6, "land across the alley")
    await snap("roof_next")
    for i in 73:
        app.yaw = lerpf(0., PI * .5, smoothstep(0., 71., i))
        await get_tree().physics_frame
    hold(KEY_W, true)
    await held_frames(57)
    hold(KEY_W, false)
    await held_frames(70)
    verify(not player.on_roof and player.jump_count == 0 and player.altitude == 0., "back on the street")
    await snap("roof_descent")


func soundcheck() -> void:
    var sounds: Array[String] = []
    var mix: JYMusic = app.audio
    mix.heard.connect(func(id: String): sounds.append(id))
    await click("settings")
    verify(AudioServer.is_bus_mute(AudioServer.get_bus_index(mix.MIX)), "master mute")
    await click("louder")
    for group in ["music", "ambience", "effects"]:
        var before: float = app.settings[group]
        await click("quieter:" + group)
        verify(absf(app.store.options()[group] - before + .1) < .001, group + " saved")
        await click("louder:" + group)
        verify(absf(mix.levels[group] - before) < .001, group + " restored")
    verify(not AudioServer.is_bus_mute(AudioServer.get_bus_index(mix.MIX)), "master unmute")
    await snap("hearing")
    await click("back")
    app.start(false)
    while app.entering:
        await get_tree().process_frame
    verify(mix.current_track == "valley" and mix.streams.valley.playing, "town music")
    await visit(-92, 8)
    verify(mix.current_track == "valley", "crossing briefly keeps music")
    await held_frames(80)
    verify(mix.current_track == "bamboo" and mix.streams.bamboo.playing, "bamboo music")
    await visit(-10, -19)
    verify(sounds.has("chimes") or sounds.has("chimes_b"), "pavilion bells")
    await visit(-48, -116)
    await held_frames(80)
    verify(mix.current_track == "highlands" and sounds.has("temple"), "temple bell")
    await visit(-125, -82)
    verify(mix.beds.brook > .56, "waterfall")
    app.s.data.hour = 22.
    await visit(-10, 42)
    await held_frames(90)
    verify(mix.current_track == "highlands" and mix.beds.crickets > .26, "night crickets")
    await tap(KEY_SPACE)
    await held_frames(10)
    hold(KEY_SPACE, true)
    var glide_start := -1
    var sync := true
    var apex_seen := false
    for i in 88:
        await get_tree().physics_frame
        var flying: bool = app.hero.view.current == "Glide"
        if app.hero.vy < 0.:
            apex_seen = true
        if flying and glide_start < 0:
            glide_start = i + 1
        if (mix.beds.gliding > .4) != flying or (flying and not apex_seen):
            sync = false
        if i in [63, 69, 71, 72, 75, 87]:
            print(
                "FLIGHT frame=",
                i + 1,
                " vy=",
                app.hero.vy,
                " pose=",
                app.hero.view.current,
                " wind=",
                mix.beds.gliding
            )
    verify(
        glide_start > 0 and glide_start < 82 and sync and app.hero.view.current == "Glide", "glide and wind"
    )
    verify(app.hero.lift_time == JYAgent.LIFT_DURATION and not app.hero.lifting, "lift caps before gliding")
    hold(KEY_SPACE, false)
    await held_frames(3)
    verify(app.hero.view.current != "Glide" and mix.beds.gliding < .4, "release exits glide and reduces wind")
    await held_frames(88)
    verify(mix.beds.gliding == 0. and app.hero.jump_count == 0, "wind recedes on landing")
    await visit(78, -128)
    await interact("challenge")
    await held_frames(5)
    verify(
        mix.current_track == "summit" and mix.streams.summit.playing and sounds.has("draw"),
        "mountain duel music"
    )
    var enemy: JYAgent = app.fight.target
    for i in 160:
        await get_tree().physics_frame
        if enemy.impact_in() < .117:
            click_world(MOUSE_BUTTON_RIGHT)
            break
    await held_frames(14)
    verify(sounds.has("cue") and sounds.has("deflect") and mix.duck > .1, "parry cue cuts through music")


func await_world() -> void:
    while app.entering:
        await get_tree().process_frame
    await held_frames(4)
    verify(app.mode == "play", "world started")


func go_home() -> void:
    await tap(KEY_ESCAPE)
    await click("home")
    await held_frames(4)
    verify(app.mode == "title", "back to title")


func new_game_flow() -> void:
    # A separate QA namespace lets the first-run path be exercised repeatedly.
    var saves := JYSave.new("user://qa/new_game_%s_%s" % [OS.get_process_id(), Time.get_ticks_usec()])
    app.store = saves
    app.active_slot = "journey"
    app.menu()
    await snap("first_title")
    verify(
        app.ui.controls[0].cmd == "new_game" and app.ui.save_info.is_empty(),
        "new game is default without progress"
    )
    await click("saves")
    await snap("empty_saves")
    verify(saves.slots().is_empty(), "opening save list does not create a file")
    await tap(KEY_ESCAPE)
    await tap(KEY_ENTER)
    await await_world()
    verify(
        app.active_slot == "journey" and app.s.data.xp == 0 and saves.read("journey").day == 1,
        "new journey in first slot"
    )
    app.s.data.day = 7
    app.s.data.coins = 613
    app.s.data.xp = 209
    app.s.data.melody = true
    await visit(93, 40)
    await go_home()
    var saved_xp: int = saves.read("journey").xp
    verify(saved_xp == 227, "first visit to Changle grants discovery experience")
    var file := saves.filename("journey")
    var hash1 := FileAccess.get_sha256(file)
    var prev1 := FileAccess.get_sha256(file + ".bak")
    verify(
        app.ui.controls[0].cmd == "start" and app.ui.controls[1].cmd == "new_game",
        "continue and new are distinct"
    )
    await tap(KEY_DOWN)
    verify(app.ui.hot == "new_game", "keyboard highlights new game")
    await snap("new_game_menu")
    await tap(KEY_ENTER)
    await await_world()
    verify(
        (
            app.active_slot == "second"
            and app.s.data.day == 1
            and app.s.data.xp == 0
            and not app.s.data.melody
            and app.hero.pos().distance_to(Vector2(-10, 52)) < .1
        ),
        "second start is a fresh Qingxi session"
    )
    verify(saves.options().slot == "second", "new slot is current after opening")
    app.s.data.coins = 75
    await go_home()
    await click("start")
    await await_world()
    verify(app.s.data.coins == 75 and app.active_slot == "second", "continue reads the last active slot")
    await go_home()
    await click("new_game")
    await await_world()
    verify(app.active_slot == "third" and app.s.data.coins == 22, "mouse click starts a third journey")
    app.s.data.xp = 61
    await go_home()
    await click("saves")
    await snap("three_saves")
    await click("new_game")
    await await_world()
    verify(
        app.active_slot == "journey_4" and saves.slots().size() == 4 and saves.options().slot == "journey_4",
        "three occupied slots add a fourth"
    )
    verify(
        saves.read("second").coins == 75 and saves.read("third").xp == 61,
        "unselected journeys retain progress"
    )
    verify(
        FileAccess.get_sha256(file) == hash1 and FileAccess.get_sha256(file + ".bak") == prev1,
        "original and backup are byte-identical"
    )
    await go_home()
    await click("saves")
    await snap("save_pages")
    await click("saves_page:1")
    verify(app.ui.page == 1, "access earlier save page")
    await click("slot:journey")
    await await_world()
    verify(
        app.s.data.day == 7 and app.s.data.xp == saved_xp and app.s.data.coins == 613 and app.s.data.melody,
        "loading old journey restores progression"
    )
    verify(
        saves.options().slot == "journey" and saves.read("journey_4").xp == 0,
        "switching updates active file only"
    )
    await go_home()
    await tap(KEY_ENTER)
    await await_world()
    verify(app.active_slot == "journey" and app.s.data.day == 7, "enter follows selected journey")
