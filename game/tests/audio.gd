extends SceneTree
## Device-independent signal timing and routing checks. The native suite also
## runs the real music streams and collects the movie recorder's stereo output.
const Music = preload("res://systems/music.gd")
const Score = preload("res://systems/soundscape.gd")
const Agent = preload("res://actors/agent.gd")
const Encounter = preload("res://combat/encounter.gd")
const Save = preload("res://systems/save_store.gd")
var errors: Array[String] = []
var passed := 0
var events: Array[String] = []


func _initialize() -> void:
    call_deferred("run")


func check(ok: bool, label: String) -> void:
    if ok:
        passed += 1
    else:
        print("FAIL ", label)
        errors.append(label)


func run() -> void:
    var buses := AudioServer.bus_count
    var mix := Music.new()
    root.add_child(mix)
    mix.heard.connect(func(id: String): events.append(id))
    check(mix.streams.size() == 10, "five scores and five world loops")
    check(mix.sounds.size() == 63, "one-shot library")
    for id in mix.streams:
        var song: AudioStreamPlayer = mix.streams[id]
        var music: bool = id in Score.SCORE_NAMES
        check(
            (
                song.stream is AudioStreamOggVorbis
                and song.stream.loop
                and song.stream.get_length() > (50. if music else 3.5)
            ),
            "loop " + id
        )
        check(song.bus == (Music.MUSIC if music else Music.WORLD), "routing " + id)
    for id in mix.sounds:
        var sound: AudioStreamWAV = mix.sounds[id]
        check(
            (
                sound
                and sound.mix_rate == 44100
                and sound.get_length() > .07
                and sound.loop_mode == AudioStreamWAV.LOOP_DISABLED
            ),
            "clip " + id
        )
    for id in [Music.MUSIC, Music.FX, Music.WORLD]:
        check(AudioServer.get_bus_send(AudioServer.get_bus_index(id)) == Music.MIX, "mix " + id)
    check(
        AudioServer.get_bus_effect(AudioServer.get_bus_index(Music.MIX), 0) is AudioEffectHardLimiter,
        "output limiter"
    )
    check(Score.score(Vector2(-10, 42), 10., "") == "valley", "morning")
    check(Score.score(Vector2(-10, 42), 23., "") == "highlands", "evening")
    check(Score.score(Vector2(78, -130), 10., "") == "highlands", "peak")
    check(Score.score(Vector2(-92, 8), 9., "") == "bamboo", "bamboo")
    check(Score.score(Vector2(-92, 8), 23., "test") == "encounter", "ambush overrides night")
    check(Score.score(Vector2.ZERO, 12., "master") == "summit", "master")
    for row in [
        [-10, 42, 2.2, "step"],
        [29, 25, 1.4, "wood"],
        [24, 0, .13, "water"],
        [-65, 8, 5., "soil"],
        [78, -129, 31., "snow"]
    ]:
        check(Score.steps(Vector2(row[0], row[1]), false, row[2]) == row[3], "material " + row[3])
    check(Score.steps(Vector2(78, -130), true, 39.) == "tile", "roof over snow")
    var p := Agent.new()
    root.add_child(p)
    p.locate(Vector2(-10, 36), 0.)
    var encounter := Encounter.new()
    root.add_child(encounter)
    mix.update_world(.02, p, 10., encounter, true)
    encounter.camp = {"key": "test"}
    mix.update_world(.01, p, 10., encounter, true)
    check(events.count("draw") == 1 and mix.current_track == "encounter", "draw sword on entry")
    p.change("Light1", .42)
    p.elapsed = .05
    mix.anticipate(p)
    check(not events.has("slash"), "no early whoosh on wind up")
    p.elapsed = .12
    mix.anticipate(p)
    mix.anticipate(p)
    check(events.count("slash") == 1, "whoosh leads contact")
    mix.effect("slash", p)
    mix.effect("strike", p)
    mix.effect("strike", p)
    check(
        events.count("slash") == 1 and events.count("strike") + events.count("strike_b") == 1,
        "no duplicate sweep or piled up impacts"
    )
    mix.effect("parry", p)
    check(events.back() == "deflect" and mix.duck > .45, "metallic accent ducks music")
    mix._process(.61)
    check(mix.duck == 0., "score returns")
    p.change("")
    p.on_roof = true
    p.touchdown += 1
    p.landing_speed = 13.
    mix.feet(.017, p)
    mix.feet(.017, p)
    check(events.count("land") == 1 and mix.step_id == "tile", "one tile landing")
    encounter.camp = {}
    mix.update_world(.01, p, 10., encounter, true)
    check(mix.current_track == "valley", "restore exploration on exit")
    var save := Save.new("user://qa/sounds")
    save.atomic(save.filename("settings"), JSON.stringify({"volume": 0., "aid": true}))
    var legacy := save.options()
    check(
        legacy.volume == 0. and legacy.ambience > 0. and legacy.effects > 0. and legacy.music > 0.,
        "legacy master mute loads"
    )
    save.atomic(
        save.filename("settings"),
        JSON.stringify({"volume": 1.3, "music": -.3, "effects": .41, "ambience": "x", "palette": 9})
    )
    var values := save.options()
    mix.configure(values)
    check(
        (
            values.palette == 2
            and mix.volume == 1.
            and mix.levels.music == 0.
            and mix.levels.effects == .41
            and mix.levels.ambience == .73
        ),
        "validate preferences"
    )
    check(
        (
            AudioServer.is_bus_mute(AudioServer.get_bus_index(Music.MUSIC))
            and not AudioServer.is_bus_mute(AudioServer.get_bus_index(Music.FX))
        ),
        "independent mute"
    )
    p.queue_free()
    encounter.queue_free()
    mix.queue_free()
    await process_frame
    check(AudioServer.bus_count == buses, "cleanup")
    print("AUDIO ", passed, " passed. Failures ", errors)
    quit(0 if errors.is_empty() else 1)
