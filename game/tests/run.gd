extends SceneTree
var DB: JYCatalog = preload("res://data/catalog.tres")
const Save = preload("res://systems/save_store.gd")
const Session = preload("res://systems/session.gd")
const Skills = preload("res://systems/skills.gd")
var failures: Array[String] = []
var passed := 0


func check(condition: bool, what: String) -> void:
    if condition:
        passed += 1
    else:
        failures.append(what)
        printerr("FAIL ", what)


func _initialize() -> void:
    call_deferred("checks")


func checks() -> void:
    DB.prepare()
    var lamp: Node3D = load("res://assets/props/lantern.glb").instantiate()
    for child in ["Frame", "Silk", "Tassel"]:
        check(lamp.find_child(child, true, false) is MeshInstance3D, "Lantern " + child)
    lamp.free()
    var model: Node3D = load("res://assets/characters/shen_xingzhou.glb").instantiate()
    var skeleton: Skeleton3D = model.find_child("Skeleton3D", true, false)
    check(skeleton.get_bone_count() >= 37, "Skeleton")
    check(skeleton.find_bone("Queue") >= 0, "Hair animation")
    for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
        check(part.skin != null, "skin " + part.name)
    var player: AnimationPlayer = model.get_node("AnimationPlayer")
    for clip in [
        "Idle",
        "Jog",
        "StepLeft",
        "StepRight",
        "StepForward",
        "StepBack",
        "GuardLeft",
        "GuardRight",
        "GuardForward",
        "GuardBack",
        "Run",
        "Walk",
        "Jump",
        "DoubleJump",
        "Light1",
        "Light2",
        "Light3",
        "Fish",
        "Ultimate",
        "Dodge",
        "Guard",
        "Heavy",
        "Parry",
        "Land",
        "Glide",
        "Hurt",
        "Sneak",
        "Wind",
        "WindHeavy",
        "WindSpin",
        "Broken",
        "Ready",
        "Pursuit",
        "Finisher"
    ]:
        check(player.has_animation(clip), "clip " + clip)
    model.free()
    check(DB.lookup.size() == 88, "all content")
    var store := Save.new("user://qa/isolated")
    print(DB.skill_index, " ", DB.lookup.size(), " ", DB.lookup.has("sword.duanyue"))
    var baseline: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://tests/baseline.json"))

    for item: Dictionary in baseline.untrained_stats:
        var state := store.fresh()
        state.inner = DB.skill_index[Vector2i(0, int(item.legacy_selected[0]))]
        state.sword = DB.skill_index[Vector2i(1, int(item.legacy_selected[1]))]
        var stats := Skills.stats(state)
        for k: String in item.stats:
            check(
                is_equal_approx(float(stats[k]), float(item.stats[k])),
                "loadout " + str(item.legacy_selected) + k
            )
    for bridge: Dictionary in baseline.bridge_samples:
        for p: Dictionary in bridge.samples:
            check(absf(DB.height(Vector2(p.x, bridge.z)) - p.y) < .001, "bridge surface")
    var old := store.fresh()
    old.xp = 60
    check(Skills.equip(old, "sword.duanyue", true), "train")
    old.coins = 48
    old.visited.append("place.changle")
    old.found = ["object.chest0", "object.herb0"]
    old.known = ["npc.scribe", "npc.shop"]
    old.contracts = {"quest.letter": "active"}
    old.track = {"id": "quest.letter"}
    var restored := store.decode(JSON.stringify(old))
    check(restored.get("sword") == "sword.duanyue" and restored.ranks[restored.sword] == 1, "save ranks")
    check(restored.get("found") == old.found and restored.get("known") == old.known, "save lists")
    print("Save check ", store.error, " ", store.warnings)
    var j := Session.new(old)
    check(j.target.get("key") == "boat", "letter marker")
    j.move(DB.at(DB.obj("boat")), 0)
    var q := DB.obj("letter")
    j.deliver(q, DB.obj("boat"))
    j.deliver(q, DB.obj("boat"))
    check(old.xp == 85 and old.coins == 92 and old.track.is_empty(), "only one payment")
    check(store.store("sample", old), "save")
    check(store.read("sample").contracts[q.uid] == "done", "reload")
    old.coins = 1
    check(store.store("sample", old), "backup")
    var file := FileAccess.open(store.filename("sample"), FileAccess.WRITE)
    file.store_string("{")
    file.close()
    check(store.read("sample").coins == 92 and store.recovered, "automatic backup recovery")
    check(store.decode('{"schema_version":999}').is_empty(), "newer version rejected")
    check(store.decode('{"rank":[]}').is_empty(), "incomplete JSON")
    var example := store.fresh()
    example.x = 9999
    example.found.append("missing")
    example.aid = false
    example.volume = 0
    var sane := store.decode(JSON.stringify(example))
    check(sane.x == -10 and not sane.found.has("missing"), "sanitize")
    store.atomic(store.filename("settings"), JSON.stringify({"aid": false, "volume": 0}))
    check(not store.options().aid and store.options().volume == 0, "muted setting")
    j = Session.new(store.fresh())
    for dest: Dictionary in DB.places:
        j.move(DB.at(dest), 0)
        j.update(.001, false)
    check(j.data.visited.size() == 12 and j.data.xp == 198, "no gated destinations")
    for o: Dictionary in DB.interactives:
        j.move(DB.at(o), 0)
        check(j.nearby().uid == o.uid, "nearby " + o.uid)
    for obj: Dictionary in DB.objects:
        if obj.type in ["herb", "tablet", "box", "lore", "chest"]:
            check(j.collect(obj) != "" and j.collect(obj) == "", "one-time " + obj.uid)
    j.transact("fish")
    for job: Dictionary in DB.quests:
        j.accept(job)
        check(j.can_deliver(job), "ready " + job.uid)
        j.deliver(job, DB.obj(job.get("end", job.giver)))
        check(j.data.contracts[job.uid] == "done", "done " + job.uid)
    j.rest(false)
    check(j.data.found.has("object.chest1") and not j.data.found.has("object.herb1"), "rest refresh")
    j.relic(DB.obj("relic0"), "moon")
    check(!j.data.moonArt, "day")
    j.rest(true)
    j.relic(DB.obj("relic0"), "moon")
    check(j.data.moonArt and j.stats.focus == 10, "night")
    j.relic(DB.obj("relic1"), "return")
    j.transact("return")
    check(j.data.mercy == "return", "honesty")
    for note in ["1", "3", "2"]:
        j.relic(DB.obj("relic2"), note)
    check(j.data.melody, "triple jump")
    var j2 := Session.new(store.fresh())
    j2.qi = 0
    check(store.store("zero_qi", j2.data) and store.read("zero_qi").qi == 0., "recover empty qi bar")
    for obj: Dictionary in DB.objects:
        if obj.type == "herb":
            j2.collect(obj)
    while j2.data.herbs >= 2:
        j2.transact("craft")
    j2.accept(DB.obj("herbs"))
    check(j2.target.type == "rest", "find resting spot for herbs")
    j2.rest(false)
    check(j2.target.type == "herb", "herbs refreshed")
    j2.data.hp = 0
    check(not store.store("zero_qi", j2.data) and store.read("zero_qi").hp > 0, "reject dead saves")
    var fixture := JYCatalog.new()
    fixture.places = DB.places.duplicate(true)
    fixture.skills = DB.skills.duplicate(true)
    fixture.npcs = [{"uid": "npc.qa", "key": "qa", "type": "npc", "name": "行脚商", "x": 2., "z": 1.}]
    fixture.objects = [
        {"uid": "object.qa", "key": "qa_item", "type": "collectible", "name": "信物", "x": 4., "z": 1.}
    ]
    fixture.quests = [
        {
            "uid": "quest.qa",
            "id": "qa_job",
            "requires": "object.qa",
            "name": "测试委托",
            "ask": "寻回信物",
            "done": "已送达",
            "giver": "qa",
            "xp": 13,
            "money": 7
        }
    ]
    fixture.prepare()
    var extra := Session.new(store.fresh())
    extra.DB = fixture
    extra.accept(fixture.quests[0])
    check(extra.target.uid == "object.qa", "custom quest")
    extra.collect(fixture.objects[0])
    check(extra.target.uid == "npc.qa", "custom item")
    extra.deliver(fixture.quests[0], fixture.npcs[0])
    var local := Save.new("user://qa/fixtures")
    local.DB = fixture
    check(local.store("new_data", extra.data), "custom save")
    var reload := local.read("new_data")
    check(
        reload.contracts.get("quest.qa") == "done" and reload.xp == 13 and reload.coins == 29,
        "data-only extension"
    )
    check_save_slots()
    print("JY TESTS ", passed, " passed. Failures ", failures)
    quit(0 if failures.is_empty() else 1)


func check_save_slots() -> void:
    var saves := Save.new("user://qa/slots_%s_%s" % [OS.get_process_id(), Time.get_ticks_usec()])
    check(saves.slots().is_empty(), "empty save list")
    var previous := saves.fresh()
    previous.day = 17
    var raw := JSON.stringify(previous)
    var protected := {
        "journey.json": "{",
        "second.json.bak": raw,
        "third.json": '{"schema_version":999}',
        "journey_4.json.tmp": raw,
        "journey_5.json.damaged": raw
    }
    for key in protected:
        var f := FileAccess.open(saves.directory.path_join(key), FileAccess.WRITE)
        f.store_string(protected[key])
        f.close()
    check(saves.read("second").day == 17 and saves.recovered, "backup-only save is loadable")
    check(
        saves.create_journey(saves.fresh()) == "journey_6",
        "preserve unreadable and recovery files on new game"
    )
    check(saves.read("journey_6").day == 1 and not saves.recovered, "fresh game has clean progress")
    for key in protected:
        check(saves.read_text(saves.directory.path_join(key)) == protected[key], "preserved " + key)
    saves.atomic(saves.filename("settings"), JSON.stringify({"slot": "journey_6", "music": .3}))
    check(saves.options().slot == "journey_6" and saves.slots().size() == 6, "expanded slot setting persists")
    for bad in ["settings", "../journey", "journey_01", "journey_3", "journey_4.json", "journey_-1"]:
        check(Save.slot_number(bad) == 0, "reject invalid slot " + bad)
