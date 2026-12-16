class_name JYMusic
extends Node
## Two background tracks, separate polyphonic foley, interface and impact channels.
var calm := AudioStreamPlayer.new()
var tense := AudioStreamPlayer.new()
var mix := 0.0
var volume := .4
var pool: Array[AudioStreamPlayer] = []
var sounds: Dictionary = {}
var next := 0
var stride := 0.0
var bird := 8.0
var beat := 0.0
var waters := 0.0
var is_duel := false


func _ready() -> void:
    for key in [
        "valley",
        "encounter",
        "step",
        "wood",
        "water",
        "strike",
        "dash",
        "slash",
        "chime",
        "wind",
        "bird",
        "ui",
        "good",
        "string1",
        "string2",
        "string3",
        "ultimate"
    ]:
        var path: String = (
            "res://assets/audio/" + key + (".ogg" if key in ["valley", "encounter"] else ".wav")
        )
        sounds[key] = load(path)
    for p in [calm, tense]:
        add_child(p)
        p.stream = sounds.valley if p == calm else sounds.encounter
        p.stream.loop = true
        p.volume_db = -80.
        if DisplayServer.get_name() != "headless":
            p.play()
    for i in 14:
        var ch := AudioStreamPlayer.new()
        add_child(ch)
        pool.append(ch)


func _process(dt: float) -> void:
    mix = move_toward(mix, 1. if is_duel else 0., dt * 1.42)
    calm.volume_db = linear_to_db(maxf(.00001, .52 * volume * (1. - mix)))
    tense.volume_db = linear_to_db(maxf(.00001, .64 * volume * mix))


func sound(id: String, level := .68, pitch := 1.) -> void:
    if volume <= .00001 or not sounds.has(id):
        return
    var ch := pool[next]
    next = (next + 1) % pool.size()
    ch.stop()
    ch.stream = sounds[id]
    ch.pitch_scale = pitch
    ch.volume_db = linear_to_db(level * volume)
    ch.play()


func effect(kind: String) -> void:
    match kind:
        "jump", "dodge":
            sound("dash", .45)
        "wound", "strike", "critical":
            sound("strike", .71, randf_range(.83, 1.136))
        "parry", "break", "block":
            sound("chime", .67 if kind != "block" else .32)
        "wind":
            sound("wind", .32)
        "slash":
            sound("slash", .53, randf_range(.92, 1.12))
        "ultimate":
            sound("ultimate", .96)


func update(dt: float, p: JYAgent, hour: float) -> void:
    if p.speed > 1. and p.altitude < .061:
        stride += dt * p.speed
        var step_length := clampf(p.speed * .23, .87, 2.42)
        if stride > step_length:
            stride = 0.
            var planks: bool = absf(p.position.x - (24. + 6 * sin(p.position.z * .042))) < 12.65
            var id := "water" if p.position.y < .165 else "wood" if planks else "step"
            sound(id, .244, randf_range(.79, 1.19))
    else:
        stride = .665
    bird -= dt
    if bird <= 0 and not is_duel and hour >= 6 and hour < 18:
        sound("bird", .116, randf_range(.83, 1.11))
        bird = randf_range(6.3, 14.4)


func silence() -> void:
    calm.stop()
    tense.stop()
    for ch in pool:
        ch.stop()
