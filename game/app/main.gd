extends Node
const Soundtrack = preload("res://systems/music.gd")
const Feedback = preload("res://combat/effects.gd")
var audio := Soundtrack.new()
var painting := preload("res://ink/view.gd").new()
var fx: JYEffects
const Bindings = preload("res://app/bindings.gd")
const Title = preload("res://app/title.gd")
const UI = preload("res://ui/interface.gd")
const Store = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
const Skills = preload("res://systems/skills.gd")
const Land = preload("res://world/valley.tscn")
const Life = preload("res://world/life.gd")
const Agent = preload("res://actors/agent.gd")
const Practice = preload("res://combat/practice.gd")
var rehearsal: RefCounted
const Fight = preload("res://combat/encounter.gd")
var db: JYCatalog = preload("res://data/catalog.tres")
var store: JYSave
var ui: JYInterface
var settings: Dictionary
var s: JYSession
var title: JYTitle
var valley: JYValley
var life: JYLife
var hero: JYAgent
var fight: JYEncounter
var camera: Camera3D
var boom: SpringArm3D
var pivot: Node3D
var fish_cam: Camera3D
var mode := "loading"
var previous := "title"
var yaw := 0.
var pitch := .239
var zoom := 5.46
var free_look := 0.
var dragging := false
var guard_mouse := false
var heavy_mouse := false
var auto_save := 0.
var shake := 0.
var hit_side := 1.
var push_in := 0.
var dodge_frame := 0.
var framing := 0.
var crowd := 0.
var frame_target: JYAgent
var frame_side := -1.
var orbit_speed := 0.
# Remember what was under the pointer on mouse-down. Dragging across the
# skill bar must never turn a held guard (or a menu click) into an attack.
var left_action := ""
var test_mode := false
var entering := false
var pending_save := false
var qa: Node
var atmosphere := 0.
var active_slot := "journey"
var launch_args := OS.get_cmdline_user_args()


func _ready() -> void:
    get_tree().auto_accept_quit = false
    db.prepare()
    test_mode = launch_args.has("--qa")
    store = Store.new("user://qa/test_session" if test_mode else "user://saves")
    settings = store.options()
    active_slot = settings.slot
    if test_mode:
        settings = {"volume": 0., "quality": 2, "shake": true, "aid": true, "slot": active_slot}
    Bindings.restore(settings.get("keys", {}))
    var ink_profile: bool = (
        ProjectSettings.get_setting("application/config/custom_user_dir_name", "") == "JianYinInkStudy211"
    )
    if test_mode:
        settings.merge({"music": .84, "effects": .92, "ambience": .73}, true)
    painting.style = int(settings.get("palette", 1 if ink_profile else 0))
    audio.configure(settings)
    add_child(audio)
    add_child(painting)
    var layer := CanvasLayer.new()
    add_child(layer)
    ui = UI.new()
    layer.add_child(ui)
    ui.options = settings
    ui.paint_mode = painting.style
    ui.command.connect(command)
    print(
        "Jianyin native / ",
        RenderingServer.get_video_adapter_name(),
        " / ",
        RenderingServer.get_current_rendering_method(),
        " / ",
        DisplayServer.get_name()
    )
    menu()
    if test_mode:
        var test_script: Script = load("res://tests/play.gd")
        if test_script:
            qa = test_script.new()
            add_child(qa)
            qa.call_deferred("run", self, launch_args)


func list_saves() -> void:
    ui.reserve.clear()
    ui.save_info = {}
    for slot in store.slots():
        var data := store.read(slot)
        var path := store.filename(slot) + (".bak" if store.recovered else "")
        var stamp := FileAccess.get_modified_time(path) if FileAccess.file_exists(path) else 0
        var item := {"slot": slot, "number": Store.slot_number(slot), "stamp": stamp}
        if not data.is_empty():
            var site := db.closest(Vector2(data.x, data.z), db.places)
            var local_time := Time.get_datetime_string_from_unix_time(
                stamp + int(Time.get_time_zone_from_system().bias) * 60, true
            )
            item.merge(
                {
                    "area": site.name,
                    "day": data.day,
                    "xp": data.xp,
                    "time": local_time.left(16),
                    "backup": store.recovered
                }
            )
            if slot == active_slot:
                ui.save_info = item
        ui.reserve.append(item)
    ui.reserve.sort_custom(
        func(a: Dictionary, b: Dictionary) -> bool:
            if a.stamp == b.stamp:
                return a.number > b.number
            return a.stamp > b.stamp
    )
    if ui.save_info.is_empty():
        for item in ui.reserve:
            if item.has("day"):
                active_slot = item.slot
                ui.save_info = item
                break


func save_options() -> void:
    settings.slot = active_slot
    settings["keys"] = Bindings.custom
    if not store.atomic(store.filename("settings"), JSON.stringify(settings)):
        ui.notify("偏好设置未保存")


func save_game() -> void:
    if (
        rehearsal != null
        or entering
        or not s
        or not is_instance_valid(hero)
        or not is_instance_valid(fight)
        or fight.dying > 0
    ):
        return
    s.move(hero.pos(), yaw)
    if hero.on_roof:
        s.data["roof_y"] = hero.position.y
    else:
        s.data.erase("roof_y")
    if not store.store(active_slot, s.data):
        ui.notify("保存失败 · " + store.error, 4)
    auto_save = 0
    pending_save = false


func mark_save() -> void:
    pending_save = true


func menu() -> void:
    if rehearsal:
        end_practice("escape")
    audio.title()
    ui.record = {}
    if valley:
        save_game()
        valley.queue_free()
        valley = null
        s = null
        ui.game = null
        ui.cam = null
        ui.fight = null
    list_saves()
    if not title:
        title = Title.new()
        add_child(title)
    ui.scenery_only = false
    title.palette(painting.style > 0)
    title.inspect = false
    title.setup_view("full")
    title.switch(0)
    title.actor.put_hat(true)
    title.camera.make_current()
    show_screen("title")


func show_screen(which: String) -> void:
    if mode == "fish" and which != "fish":
        life.end_fishing(hero)
        hero.view.fade_near(0.)
        camera.make_current()
    if which != "play" and is_instance_valid(hero):
        hero.release_lift()
    mode = which
    dragging = false
    guard_mouse = false
    heavy_mouse = false
    if which != "play" and is_instance_valid(hero):
        hero.charging = false
    left_action = ""
    ui.set_screen(which)
    audio.muted_menu = (
        which in ["pause", "map", "book", "learn", "talk", "spar", "binding"]
        or (which == "settings" and fight != null and is_instance_valid(fight) and fight.is_active)
    )
    if s and mode not in ["play", "spar"] and not entering and not rehearsal:
        save_game()
    if valley:
        valley.process_mode = (
            PROCESS_MODE_INHERIT if mode == "play" or mode == "fish" else PROCESS_MODE_DISABLED
        )
    if mode == "play":
        ui.subject = {}
        ui.cam = camera
        camera.make_current()
        life.refresh(hero.pos(), fight)
        if hero:
            hero.view.sword_visible(true)


func start(resume := true, requested_slot := "") -> void:
    if entering or mode not in ["title", "saves"]:
        return
    var d: Dictionary
    var first := not resume
    var backup := false
    if first:
        d = store.fresh()
        var created := store.create_journey(d)
        if created.is_empty():
            ui.notify("无法创建存档，请检查磁盘空间和写入权限。", 3.)
            return
        active_slot = created
    else:
        var slot := active_slot if requested_slot.is_empty() else requested_slot
        if Store.slot_number(slot) == 0:
            return
        d = store.read(slot)
        if d.is_empty():
            list_saves()
            ui.set_screen(mode)
            ui.notify("无法读取这份存档。请另选存档或新建游戏。", 3.)
            return
        backup = store.recovered
        active_slot = slot
    entering = true
    show_screen("loading")
    await get_tree().process_frame
    await get_tree().process_frame
    if title:
        title.queue_free()
        title = null
    if valley:
        valley.queue_free()
    s = Session.new(d)
    ui.game = s
    valley = Land.instantiate()
    add_child(valley)
    var started := Time.get_ticks_msec()
    valley.ink_level = painting.style
    valley.build()
    valley.set_quality(settings.quality)
    life = Life.new()
    valley.add_child(life)
    life.setup(valley, s)
    hero = Agent.new()
    valley.add_child(hero)
    yaw = s.data.yaw
    pitch = .237
    zoom = 5.39
    hero.roofs = valley.rooftops
    var origin := s.pos()
    if not s.data.has("roof_y") or not hero.settle(origin, yaw, float(s.data.roof_y)):
        origin = valley.safe_point(s.pos())
        hero.locate(origin, yaw)
    s.move(origin, yaw)
    fight = Fight.new()
    valley.add_child(fight)
    fight.setup(s, hero, valley)
    ui.fight = fight
    fx = Feedback.new()
    fx.paint_mode = painting.style
    valley.add_child(fx)
    connect_battle(fight)
    s.changed.connect(mark_save)
    s.notice.connect(ui.notify)
    pivot = Node3D.new()
    valley.add_child(pivot)
    boom = SpringArm3D.new()
    pivot.add_child(boom)
    boom.collision_mask = 4
    boom.margin = .11
    boom.spring_length = zoom
    boom.add_excluded_object(hero.get_rid())
    var probe := SphereShape3D.new()
    probe.radius = .177
    boom.shape = probe
    camera = Camera3D.new()
    camera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    camera.fov = 53.5
    camera.near = .071
    boom.add_child(camera)
    camera.position.z = zoom
    camera.make_current()
    ui.cam = camera
    fish_cam = Camera3D.new()
    fish_cam.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
    fish_cam.fov = 51.
    valley.add_child(fish_cam)
    valley.tick(.0, hero.position, s.data.hour)
    set_camera(.1, true)
    pivot.reset_physics_interpolation()
    entering = false
    show_screen("play")
    auto_save = 0.
    pending_save = false
    if not first:
        save_game()
    print("World ready in ", Time.get_ticks_msec() - started, " ms · ", active_slot)
    if backup:
        ui.notify("已从上一份有效备份恢复")
    elif first:
        ui.notify(
            "靠近行人按 %s 交谈    ·    按 %s 查看舆图" % [Bindings.caption("interact"), Bindings.caption("map")], 3.3
        )
    elif origin != Vector2(d.x, d.z):
        ui.notify("原落点受阻，已移动至附近安全位置")
    else:
        ui.notify("重回 " + s.area(), 1.42)
    save_options()


func connect_battle(duel: JYEncounter) -> void:
    duel.effect.connect(effect)
    duel.contact.connect(weapon_contact)
    duel.announcement.connect(ui.notify)
    duel.stopped.connect(outcome)


func end_practice(result: String) -> void:
    if not rehearsal:
        return
    rehearsal.restore(self, result)
    rehearsal = null
    audio.update_world(0., hero, s.data.hour, fight, false)


func outcome(which: String) -> void:
    if which == "win":
        audio.sound("good", .72)
    elif which == "loss":
        audio.sound("farewell", .62)
    if rehearsal:
        end_practice(which)
        return
    fx.clear()
    if which == "loss":
        yaw = 0.
        set_camera(.05, true)
        pivot.reset_physics_interpolation()
    life.refresh(hero.pos(), fight)


func weapon_contact(source: JYAgent, victim: JYAgent, result: String, damage: int) -> void:
    var force := (
        .53
        if result in ["Light1", "Light2", "Guard"]
        else 1.12 if result in ["Finisher", "Charged", "Ultimate"] else .82
    )
    var side: float = -1. if source.state in ["Light2", "Pursuit"] or result == "Parry" else 1.
    var col := Color("ff693b") if victim == hero else Color("ffce70") if force > .7 else Color("7bd6ca")
    fx.contact(source, victim, result, side)
    if result != "Evade":
        victim.view.impact(source.position, force, side, result == "Guard", col)
    if damage > 0:
        var tag := (
            "guard"
            if result == "Guard"
            else "wound" if victim == hero else "critical" if force > .7 else "strike"
        )
        ui.pop(victim.position + Vector3.UP * 1.55, damage, tag)
    hit_side = side
    if result in ["Parry", "Finisher", "Charged", "Ultimate"]:
        shake = .119
        push_in = maxf(push_in, 1. if result != "Parry" else .81)
    elif result == "Guard":
        shake = maxf(shake, .038)
    elif result == "Evade":
        push_in = maxf(push_in, .28)
    else:
        shake = maxf(shake, force * .087)
        push_in = maxf(push_in, force * .48)


func effect(kind: String, who: JYAgent, n: int) -> void:
    fx.event(kind, who, n, fight)
    audio.effect(kind, who)
    if kind in ["parry", "ultimate", "finish"]:
        shake = .113


func set_camera(dt: float, cut := false) -> void:
    var target := fight.target
    var locked := target != null and free_look <= 0 and not Input.is_action_pressed("sprint")
    var separation := Vector2.ZERO
    var goal := hero.position
    var pressure := 0.
    if target:
        separation = target.pos() - hero.pos()
    # In close quarters orbit toward the open side of the pair. A straight
    # over-the-shoulder view puts the opponent exactly behind the straw hat.
    if cut or not target:
        frame_target = null
    if locked:
        var bearing := db.bearing(hero.pos(), target.pos())
        if frame_target != target:
            frame_target = target
            frame_side = -1. if angle_difference(yaw, bearing) >= 0. else 1.
        var gap := separation.length()
        var nearby := []
        for foe in fight.enemies:
            if foe.hp > 0 and foe != target and hero.pos().distance_to(foe.pos()) < 5.8:
                nearby.append(foe.pos())
        pressure = float(nearby.size()) * .45
        var slant := lerpf(.88, .146, smoothstep(1.4, 5.95, gap))
        var angle_to := bearing + frame_side * slant
        var error := angle_difference(yaw, angle_to)
        var limit := 2.91 if gap < 3.6 else 3.58
        if hero.state == "Dodge" and hero.phase() < .64:
            limit *= .41
        var turn_rate := clampf(error * 6.3, -limit, limit)
        if absf(error) < .017:
            turn_rate = 0.
        orbit_speed = lerpf(orbit_speed, turn_rate, 1. - exp(-dt * 14.))
        yaw += orbit_speed * dt * (.21 if fight.freeze > 0. else 1.)
        if cut:
            yaw = angle_to
            orbit_speed = 0.
        var between := separation.limit_length(3.92) * .36
        if not nearby.is_empty():
            var center := between
            for others: Vector2 in nearby:
                center += (others - hero.pos()).limit_length(3.67) * .29
            between = between.lerp(center / (1. + nearby.size() * .65), .622)
        goal += Vector3(between.x, 0., between.y)
        goal.y = lerpf(goal.y, target.position.y, .182)
    else:
        orbit_speed = 0.
    if cut:
        dodge_frame = 0.
        push_in = 0.
        shake = 0.
    var dodging := hero.state == "Dodge" and locked
    dodge_frame = lerpf(dodge_frame, 1. if dodging else 0., 1. - exp(-dt * (20. if dodging else 6.2)))
    var close_aim := 1. if locked else 0.
    var k := 1. if cut else 1. - exp(-dt * 7.4)
    framing = lerpf(framing, close_aim, k)
    crowd = lerpf(crowd, pressure, k)
    # Absorb half of a short hop. Measure from the launch surface so a
    # small jump on tiles does not dip the camera on the first frame.
    var air := 0.
    if hero.jump_count > 0:
        air = clampf((hero.position.y - hero.jump_base_y) * .51, 0., .744)
    var aim := goal + Vector3.UP * (1.413 - air - framing * .232 - dodge_frame * .106)
    if not cut:
        var speed := 41. if hero.state in ["Dodge", "Pursuit"] else 17.
        var glide := 1. - exp(-dt * lerpf(82., speed, framing))
        aim.x = lerpf(pivot.position.x, aim.x, glide)
        aim.z = lerpf(pivot.position.z, aim.z, glide)
        aim.y = lerpf(pivot.position.y, aim.y, 1. - exp(-dt * 15.))
    pivot.position = aim
    pivot.rotation.y = -yaw
    var extra := sin(hero.phase() * PI) if hero.state == "Ultimate" else 0.
    var finisher := sin(hero.phase() * PI) if hero.state == "Finisher" else 0.
    var angle := pitch + framing * .109 + crowd * .155 + extra * .095 + dodge_frame * .053
    angle += smoothstep(1.6, 6.4, hero.altitude) * .133
    var reach := (
        zoom
        - framing * .314
        + dodge_frame * .73
        + extra * .86
        + crowd * .77
        - finisher * .33
        + framing * .49 * smoothstep(1.54, 3.44, separation.length())
    )
    reach = maxf(reach, 2.12 + framing * 1.75)
    var behind := db.xz(aim) - db.forward(yaw) * cos(angle) * reach
    angle = maxf(angle, asin(clampf((db.height(behind) + .51 - aim.y) / reach, -.84, .84)))
    boom.rotation.x = -angle
    boom.spring_length = reach
    var kick := push_in if settings.shake else 0.
    camera.fov = 53.5 + crowd * 3.4 + extra * 4. - finisher * 2. + dodge_frame * 2.1 - kick * 2.93
    push_in *= exp(-dt * 13.)
    shake = maxf(0., shake - dt * .79)
    # Apply a tiny decaying kick in screen space. It cannot feed back into
    # camera smoothing, lock direction, or the player's movement vector.
    var strength := shake if settings.shake else 0.
    camera.h_offset = hit_side * (.27 * strength * sin(shake * 127.) + .022 * kick)
    camera.v_offset = .34 * strength * sin(shake * 85.) + .018 * kick
    var close := camera.global_position.distance_to(aim)
    var fade := 1. - smoothstep(.45, 1.52, close)
    if target and separation.length() < 3.71:
        var crossed := absf(angle_difference(yaw, db.bearing(hero.pos(), target.pos())))
        fade = maxf(fade, (1. - smoothstep(.075, .3, crossed)) * .53)
    hero.view.fade_near(fade)
    valley.wilds.opponent = target
    ui.yaw = yaw


func talk() -> void:
    if fight.is_active or hero.on_roof or hero.altitude > 1:
        return
    var o := s.nearby()
    if o.is_empty():
        ui.notify("靠近人物或物件后按 E", 1.16)
        return
    ui.subject = o
    ui.speech = ""
    match o.type:
        "npc", "rest", "relic":
            s.notes = ""
            if o.type == "npc":
                if not o.uid in s.data.known:
                    s.data.known.append(o.uid)
                hero.aim(db.at(o))
                hero.rotation.y = -hero.heading
            show_screen("talk")
        "fish":
            show_screen("fish")
            hero.view.fade_near(0.)
            fish_cam.make_current()
            ui.fish_timer = -randf_range(1.5, 3.5)
            life.fishing(hero, o, fish_cam, ui.fish_timer)
        _:
            var msg := s.collect(o)
            if o.type in ["lore", "tablet"]:
                ui.speech = msg
                show_screen("talk")
            else:
                ui.notify(msg)
    match o.type:
        "herb":
            audio.sound("herb", .524)
        "chest", "collectible", "box":
            audio.sound("casket", .608)
        "lore", "tablet":
            audio.sound("page", .5)
        _:
            audio.sound("ui", .411)
    life.refresh(hero.pos(), fight)
    save_game()


func travel(p: Vector2, facing: float, msg: String) -> void:
    if fight.is_active:
        return
    hero.locate(valley.safe_point(p), facing)
    hero.change("")
    yaw = facing
    free_look = 0.
    s.move(hero.pos(), yaw)
    s.update(0, false)
    fight.avoid = 2.
    set_camera(.1, true)
    pivot.reset_physics_interpolation()
    show_screen("play")
    ui.notify(msg)
    save_game()


func command(tag: String) -> void:
    if entering:
        return
    var split := tag.split(":", true, 1)
    var k := split[0]
    if k in ["map", "book", "pages", "learn", "saves"]:
        audio.sound("page", .417)
    elif k not in ["relic", "use", "train", "buy", "craft", "return", "hand", "louder", "quieter"]:
        audio.sound("ui", .345)
    var arg := split[1] if split.size() > 1 else ""
    if rehearsal and k in ["map", "learn", "book", "warp", "train", "equip", "challenge", "spar"]:
        return
    match k:
        "spar":
            if mode == "pause" and not fight.is_active:
                show_screen("spar")
        "practice":
            if mode == "spar" and not rehearsal and Practice.MATCHES.has(arg):
                rehearsal = Practice.new()
                rehearsal.begin(self, arg)
        "leavepractice":
            end_practice("escape")
        "start":
            if mode == "title":
                start()
        "new_game":
            start(false)
        "exit":
            shutdown()
        "saves":
            list_saves()
            previous = "title"
            show_screen("saves")
        "slot":
            if mode == "saves" and not arg.is_empty():
                start(true, arg)
        "saves_page":
            if mode == "saves":
                ui.turn_saves(int(arg))
        "home":
            menu()
        "resume":
            show_screen("play")
        "back":
            if previous == "title":
                menu()
            else:
                show_screen(previous)
        "settings":
            previous = mode
            show_screen("settings")
        "binding":
            ui.listen = ""
            show_screen("binding")
        "assign":
            ui.listen = arg
        "defaults":
            Bindings.restore({})
            ui.listen = ""
            save_options()
        "settingsback":
            ui.listen = ""
            show_screen("settings")
        "fullscreen":
            var win := get_window()
            win.mode = (
                Window.MODE_WINDOWED
                if win.mode in [Window.MODE_FULLSCREEN, Window.MODE_EXCLUSIVE_FULLSCREEN]
                else Window.MODE_FULLSCREEN
            )
        "inkmode":
            set_ink(painting.style + 1)
        "quality", "shake", "aid", "louder", "quieter":
            if k == "quality":
                settings.quality = (int(settings.quality) + 1) % 3
                if valley:
                    valley.set_quality(settings.quality)
            elif k in ["louder", "quieter"]:
                var group: String = "volume" if arg.is_empty() else arg
                if group not in ["volume", "music", "ambience", "effects"]:
                    return
                settings[group] = snappedf(
                    clampf(settings[group] + (.1 if k == "louder" else -.1), 0., 1.), .01
                )
            else:
                settings[k] = not settings[k]
            audio.configure(settings)
            if k in ["louder", "quieter"]:
                if arg == "ambience":
                    audio.sound("chimes", .231)
                elif arg != "music":
                    audio.sound("ui", .457)
            save_options()
        "look":
            title.inspect = true
            title.setup_view("full")
            ui.hero_index = 0
            previous = "title"
            show_screen("look")
        "prev", "next":
            ui.hero_index = posmod(ui.hero_index + (1 if k == "next" else -1), 4)
            title.switch(ui.hero_index)
        "near", "backview", "exhibit", "full":
            title.setup_view(k)
        "hat":
            title.actor.put_hat(not title.actor.show_hat)
        "map":
            var id: String = s.data.track.get("id", "")
            ui.target_id = id if id.begins_with("place.") else ""
            show_screen("map")
        "select":
            ui.target_id = arg
        "clear":
            s.track({})
            ui.target_id = ""
        "mark":
            var v := arg.split(",")
            s.track({"x": clampf(v[0].to_float(), -182, 182), "z": clampf(v[1].to_float(), -182, 182)})
            ui.target_id = ""
        "guide", "pin":
            s.track({"id": arg})
            show_screen("play")
        "warp":
            if arg in s.data.visited and not fight.is_active:
                var town := db.obj(arg)
                travel(db.at(town) + Vector2(0, 3.33), 0, "已抵达 " + town.name)
        "book":
            show_screen("book")
        "pages":
            ui.page = 1 - ui.page
        "learn":
            if not fight.is_active:
                show_screen("learn")
            else:
                ui.notify("交手时无法修炼")
        "train", "equip":
            if Skills.equip(s.data, arg, k == "train"):
                s.stats = Skills.stats(s.data)
                audio.sound("learn" if k == "train" else "page", .6)
                save_game()
        "challenge":
            show_screen("play")
            fight.challenge()
            life.refresh(hero.pos(), fight)
        "ferry":
            travel(Vector2(11, 28), -PI / 2, "青溪渡头到了")
        "accept":
            show_screen("play")
            s.accept(db.obj(arg))
        "hand":
            ui.speech = s.deliver(db.obj(arg), ui.subject)
            if ui.speech != "尚未完成":
                audio.sound("coins", .538)
        "relic":
            if ui.subject.key == "relic2":
                audio.sound("string" + arg)
            ui.speech = s.relic(ui.subject, arg)
        "buy", "craft", "return":
            var coins_before: int = s.data.coins
            var herbs_before: int = s.data.herbs
            ui.speech = s.transact(k)
            if s.data.coins != coins_before:
                audio.sound("coins", .525)
            elif s.data.herbs != herbs_before:
                audio.sound("herb", .58)
        "rest", "evening":
            show_screen("play")
            s.rest(k == "evening")
            life.refresh(hero.pos(), fight)
            valley.tick(.0, hero.position, s.data.hour)
        "use":
            if mode == "book":
                show_screen("play")
            var before: int = s.data.potions
            ui.notify(s.transact("use"))
            if s.data.potions < before:
                audio.sound("heal", .735)
        "pull":
            var won := ui.fish_timer >= 0 and ui.fish_timer < 1.65
            show_screen("play")
            ui.notify(s.transact("fish") if won else "鱼儿溜走了，下回把握时机。")
    if pending_save:
        save_game()


func shutdown() -> void:
    save_game()
    audio.silence()
    mode = "exit"
    await get_tree().create_timer(.125).timeout
    get_tree().quit()


func _notification(what: int) -> void:
    if what == NOTIFICATION_WM_CLOSE_REQUEST:
        shutdown()
    if (
        what == NOTIFICATION_APPLICATION_FOCUS_OUT
        and mode == "play"
        and not test_mode
        and fight
        and not fight.dying
    ):
        for input_id in Bindings.MAP:
            Input.action_release(input_id)
        show_screen("pause")
        ui.paused_by_focus = true


func _input(e: InputEvent) -> void:
    if entering or not is_instance_valid(ui):
        return
    if e is InputEventMouseMotion:
        ui.highlight(e.position)
        if dragging:
            if mode == "look":
                title.angle += e.relative.x * .012
                title.lift = clampf(title.lift + e.relative.y * .003, .34, 1.975)
            elif mode == "play":
                yaw += e.relative.x * .005
                pitch = clampf(pitch + e.relative.y * .004, -.23, 1.12)
                free_look = 2.42
    if e is InputEventMouseButton:
        if not e.pressed:
            if e.button_index == MOUSE_BUTTON_LEFT:
                left_action = ""
            if e.button_index == MOUSE_BUTTON_RIGHT:
                guard_mouse = false
            elif e.button_index == MOUSE_BUTTON_XBUTTON2:
                heavy_mouse = false
            dragging = false
            return
        if e.button_index == MOUSE_BUTTON_LEFT and mode != "play" and ui.click(e.position):
            return
        if e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
            var inc := 1. if e.button_index == MOUSE_BUTTON_WHEEL_UP else -1.
            if mode == "look":
                title.zoom = clampf(title.zoom * exp(.12 * inc), .76, 5.25)
            if mode == "play":
                zoom = clampf(zoom - .404 * inc, 2.47, 9.85)
            return
        if mode == "look":
            dragging = true
        if mode == "play":
            if (
                e.button_index == MOUSE_BUTTON_MIDDLE
                or (e.button_index == MOUSE_BUTTON_RIGHT and not fight.is_active)
            ):
                dragging = true
            elif e.button_index == MOUSE_BUTTON_RIGHT:
                guard_mouse = true
                fight.press("defend")
            elif e.button_index == MOUSE_BUTTON_LEFT:
                left_action = ui.skill_at(e.position)
                if left_action.is_empty():
                    left_action = "attack"
                fight.press(left_action)
            elif fight.is_active and e.button_index == MOUSE_BUTTON_XBUTTON1:
                fight.press("dash")
            elif fight.is_active and e.button_index == MOUSE_BUTTON_XBUTTON2:
                heavy_mouse = true
                fight.press("heavy")
        return
    # Handle key-up even if release and re-press share a physics frame.
    if e.is_action_released("jump") and is_instance_valid(hero):
        hero.release_lift()
    if not e is InputEventKey or not e.pressed or e.echo:
        return
    if mode == "binding" and not ui.listen.is_empty():
        if e.keycode == KEY_ESCAPE:
            ui.listen = ""
        elif Bindings.assign(ui.listen, e.physical_keycode):
            ui.listen = ""
            save_options()
        else:
            ui.notify("此键已保留，请换一个键")
        return
    if (e.physical_keycode == KEY_F7 or e.keycode == KEY_F7) and KEY_F7 not in Bindings.custom.values():
        if mode == "play" and fight and not fight.is_active:
            ui.scenery_only = not ui.scenery_only
            ui.remain = 0.
            ui.queue_redraw()
        return
    if (e.physical_keycode == KEY_F6 or e.keycode == KEY_F6) and KEY_F6 not in Bindings.custom.values():
        set_ink(painting.style + 1)
        return
    if e.is_action_pressed("fullscreen"):
        command("fullscreen")
    elif e.is_action_pressed("pause"):
        if mode == "play" and not fight.dying:
            show_screen("pause")
        elif mode in ["map", "book", "talk", "pause", "fish", "learn", "spar"]:
            command("resume")
        elif mode == "binding":
            command("settingsback")
        elif mode in ["look", "saves", "settings"]:
            command("back")
    elif mode == "play" and not fight.dying:
        for k in ["heavy", "attack", "jump", "dash", "ult", "cycle", "defend"]:
            if e.is_action_pressed(k):
                fight.press(k)
                if k == "cycle":
                    free_look = 0.
                return
        if e.is_action_pressed("interact"):
            if fight.is_active and Bindings.combat_e():
                fight.press("heavy")
            else:
                talk()
        elif e.is_action_pressed("snap"):
            yaw = db.bearing(hero.pos(), fight.target.pos()) if fight.target else hero.heading
            free_look = 0.
        else:
            for k in ["map", "book", "learn", "use"]:
                if e.is_action_pressed(k):
                    command(k)
    elif mode in ["map", "book", "learn"] and e.is_action_pressed(mode):
        command("resume")
    elif mode == "fish" and e.is_action_pressed("interact"):
        command("pull")
    elif mode == "talk" and e.is_action_pressed("interact"):
        command("resume")
    elif e.keycode in [KEY_ENTER, KEY_KP_ENTER]:
        ui.enter()
    elif e.keycode in [KEY_DOWN, KEY_RIGHT, KEY_TAB]:
        ui.navigate(1)
    elif e.keycode in [KEY_UP, KEY_LEFT]:
        ui.navigate(-1)


func _physics_process(dt: float) -> void:
    if mode != "play" or entering:
        return
    free_look -= dt
    var turn := Input.get_axis("left", "right")
    if turn != 0.:
        yaw += turn * 2.4 * dt
        free_look = 1.8
    pitch = clampf(pitch + dt * Input.get_axis("up", "down"), -.23, 1.12)
    var axis := yaw
    if fight.target and not Input.is_action_pressed("sprint") and free_look <= 0:
        axis = lerp_angle(yaw, db.bearing(hero.pos(), fight.target.pos()), framing * .86)
    var dir := Input.get_vector("west", "east", "north", "south").rotated(axis)
    var sneak := Input.is_action_pressed("sneak") and not fight.is_active
    fight.tick(
        dt,
        dir,
        Input.is_action_pressed("sprint"),
        sneak,
        left_action == "attack" or Input.is_action_pressed("attack"),
        guard_mouse or left_action == "defend" or Input.is_action_pressed("defend"),
        Input.is_action_pressed("jump"),
        (
            heavy_mouse
            or left_action == "heavy"
            or Input.is_action_pressed("heavy")
            or (fight.is_active and Bindings.combat_e() and Input.is_action_pressed("interact"))
        )
    )
    if mode != "play":
        return
    audio.update_world(dt, hero, s.data.hour, fight, true)
    s.move(hero.pos(), yaw)
    if rehearsal:
        set_camera(dt)
        ui.subject = {}
        return
    if not fight.dying:
        s.update(dt, fight.is_active)
    set_camera(dt)
    ui.subject = s.nearby() if hero.altitude < 1 else {}
    auto_save += dt
    if (auto_save >= 5. or pending_save) and hero.jump_count == 0:
        save_game()


func set_ink(which: int) -> void:
    painting.apply(which)
    ui.paint_mode = painting.style
    if is_instance_valid(title):
        title.palette(painting.style > 0)
    if is_instance_valid(valley):
        valley.ink_level = painting.style
        if is_instance_valid(fx):
            fx.paint_mode = painting.style
        valley.daylight(s.data.hour, hero.position.x > 26 and hero.position.z < -85)
    if not test_mode:
        settings["palette"] = painting.style
        save_options()
        ui.notify("画风    ·    " + painting.NAMES[painting.style], .94)


func _process(dt: float) -> void:
    painting.set_time(valley.night if is_instance_valid(valley) else 0., is_instance_valid(title))
    if is_instance_valid(title):
        title.update(dt)
        ui.look_mode = title.view_mode
        ui.movement = title.movement
    if mode == "play" and valley:
        valley.tick(dt, hero.position, s.data.hour)
        life.tick(dt, hero.pos(), fight)
        fx.tick(dt, fight)
    if mode == "fish":
        audio.update_world(dt, hero, s.data.hour, fight, false)
        if ui.fish_timer < 0 and ui.fish_timer + dt >= 0:
            audio.sound("water")
        ui.fish_timer += dt
        life.fishing(hero, ui.subject, fish_cam, ui.fish_timer)
