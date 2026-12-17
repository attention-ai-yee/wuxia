class_name JYMusic
extends Node
## Stream long beds, keep small one-shots in memory. The game owns the buses
## below. No OS volume, input devices or external playback processes are used.
signal heard(sound_id: String)
const Score = preload("res://systems/soundscape.gd")
const TITLE := "valley"
const MUSIC := &"JY Score"
const WORLD := &"JY World"
const FX := &"JY Foley"
const MIX := &"JY Output"
const BEDS := ["breeze", "brook", "crickets", "summit_wind", "gliding"]
const CLIPS := [
    "slash",
    "backcut",
    "circlecut",
    "heavycut",
    "incoming",
    "draw",
    "strike",
    "strike_b",
    "weight",
    "chime",
    "cue",
    "deflect",
    "brace",
    "reversal",
    "wind",
    "wound",
    "final",
    "evade",
    "pursuit",
    "gather",
    "ultimate",
    "dash",
    "jump",
    "air_step",
    "cloth",
    "land",
    "bird",
    "bird_b",
    "bird_c",
    "courtyard",
    "temple",
    "chimes",
    "chimes_b",
    "ui",
    "good",
    "farewell",
    "string1",
    "string2",
    "string3",
    "learn",
    "page",
    "heal",
    "herb",
    "coins",
    "casket"
]
const SURFACES := ["step", "soil", "tile", "water", "wood", "snow"]
const AMBIENT := ["bird", "bird_b", "bird_c", "courtyard", "temple", "chimes", "chimes_b"]
const IMPORTANT := ["cue", "deflect", "evade", "reversal"]
const CHOPS := {
    "Light1": "slash",
    "Light2": "backcut",
    "Light3": "circlecut",
    "Heavy": "heavycut",
    "Finisher": "heavycut",
    "Pursuit": "slash",
    "Ultimate": "circlecut"
}
var volume := .44:
    set(value):
        volume = clampf(value, 0., 1.)
        if is_node_ready():
            adjust(MIX, volume)
var levels: Dictionary = {"music": .84, "ambience": .73, "effects": .92}
var pool: Array[AudioStreamPlayer] = []
var accents: Array[AudioStreamPlayer] = []
var streams: Dictionary = {}
var levels_now: Dictionary = {}
var beds: Dictionary = {}
var sounds: Dictionary = {}
var previous: Dictionary = {}
var original_buses: Array[StringName] = []
var filter_time: Dictionary = {}
var predicted: Dictionary = {}
var current_track := TITLE
var candidate := ""
var pending := 0.
var duck := 0.
var muted_menu := false
var menu_mix := 1.
var last_steps := 0.
var walking := false
var step_id := ""
var consecutive := 0
var last_player := 0
var last_land := 0
var clock := 0.
var next_bird := 4.7
var next_bell := 0.
var next_rattle := 0.
var next_market := 5.1
var is_duel := false
var stopped := false
var rng := RandomNumberGenerator.new()
var next := 0
var priority := 0


func create_bus(id: StringName, dst: StringName) -> int:
    var index := AudioServer.get_bus_index(id)
    if index < 0:
        index = AudioServer.bus_count
        AudioServer.add_bus()
        AudioServer.set_bus_name(index, id)
        AudioServer.set_bus_send(index, dst)
        original_buses.append(id)
    return index


func adjust(bus: StringName, gain: float) -> void:
    var index := AudioServer.get_bus_index(bus)
    if index < 0:
        return
    AudioServer.set_bus_volume_db(index, linear_to_db(maxf(.00001, gain)))
    AudioServer.set_bus_mute(index, gain <= .00001)


func configure(values: Dictionary) -> void:
    volume = values.get("volume", .44)
    for key in levels:
        levels[key] = clampf(values.get(key, levels[key]), 0., 1.)
    if is_inside_tree():
        adjust(MIX, volume)
        adjust(MUSIC, levels.music)
        adjust(WORLD, levels.ambience)
        adjust(FX, levels.effects)


func _ready() -> void:
    Score.BANK.prepare()
    rng.seed = 390612
    var master := create_bus(MIX, &"Master")
    if AudioServer.get_bus_effect_count(master) == 0:
        var limit := AudioEffectHardLimiter.new()
        limit.ceiling_db = -1.55
        limit.release = .138
        AudioServer.add_bus_effect(master, limit)
    for bus in [MUSIC, WORLD, FX]:
        create_bus(bus, MIX)
    configure({"volume": volume})
    for name_ in Score.SCORE_NAMES.keys() + BEDS:
        var track := AudioStreamPlayer.new()
        add_child(track)
        var song: AudioStreamOggVorbis = load("res://assets/audio/" + name_ + ".ogg")
        song.loop = true
        track.stream = song
        track.bus = WORLD if name_ in BEDS else MUSIC
        track.volume_db = -80.
        streams[name_] = track
        levels_now[name_] = 0.
    for key in CLIPS:
        sounds[key] = load("res://assets/audio/" + key + ".wav")
    for key in SURFACES:
        for suffix in ["", "_b", "_c"]:
            sounds[key + suffix] = load("res://assets/audio/" + key + suffix + ".wav")
    for i in 22:
        var ch := AudioStreamPlayer.new()
        add_child(ch)
        if i < 18:
            pool.append(ch)
        else:
            accents.append(ch)
    title()


func title() -> void:
    is_duel = false
    muted_menu = false
    select(TITLE)
    last_player = 0
    beds = {"breeze": .202}
    predicted.clear()


func select(name_: String) -> void:
    current_track = name_
    candidate = ""
    pending = 0.
    if name_ in ["encounter", "summit"]:
        # Begin combat from a downbeat, even after a long time walking.
        var player: AudioStreamPlayer = streams[name_]
        if player.playing:
            player.stop()
            levels_now[name_] = 0.


func _process(dt: float) -> void:
    if stopped:
        return
    clock += dt
    duck = move_toward(duck, 0., dt * 1.56)
    menu_mix = move_toward(menu_mix, .436 if muted_menu else 1., dt * 2.1)
    for key in streams:
        var track: AudioStreamPlayer = streams[key]
        var music: bool = key in Score.SCORE_NAMES
        var ideal := 0.
        if music:
            ideal = 1. if key == current_track else 0.
        else:
            ideal = beds.get(key, 0.)
        var rate: float = (2.94 if is_duel else .71) if music else (3.4 if key == "gliding" else .72)
        var k := move_toward(levels_now[key], ideal, dt * rate)
        levels_now[key] = k
        if k < .0001:
            if track.playing:
                if music:
                    previous[key] = track.get_playback_position()
                track.stop()
            continue
        var gain := k
        if music:
            gain = sin(k * PI * .5) * (.827 if is_duel else .996) * (1. - duck)
        else:
            gain *= .51 if is_duel else 1.
        track.volume_db = linear_to_db(maxf(.00001, gain * menu_mix))
        if not track.playing and DisplayServer.get_name() != "headless":
            var start: float = 0. if key in ["encounter", "summit"] else previous.get(key, 0.)
            track.play(start)


func sound(id: String, level := .68, pitch := 1.) -> void:
    if stopped or not sounds.has(id):
        return
    # Signals are also useful to verify timing on a headless QA machine.
    heard.emit(id)
    if volume <= .00001 or DisplayServer.get_name() == "headless":
        return
    var ch: AudioStreamPlayer
    if id in IMPORTANT:
        ch = accents[priority]
        priority = (priority + 1) % accents.size()
    else:
        ch = pool[next]
        next = (next + 1) % pool.size()
    ch.stop()
    ch.stream = sounds[id]
    ch.bus = WORLD if id in AMBIENT else FX
    ch.pitch_scale = pitch
    ch.volume_db = linear_to_db(maxf(.00001, level))
    ch.play()


func permit(id: String, interval: float) -> bool:
    if clock < float(filter_time.get(id, -1.)):
        return false
    filter_time[id] = clock + interval
    return true


func sweep(actor: JYAgent) -> void:
    var name_: String = "incoming" if actor.kind else CHOPS.get(actor.state, "slash")
    sound(name_, .414 if actor.kind else .517, rng.randf_range(.968, 1.041))


func anticipate(actor: JYAgent) -> void:
    var id := actor.get_instance_id()
    if not actor.arcing() or actor.struck:
        predicted.erase(id)
        return
    var delay := .098 if actor.state in ["Heavy", "Finisher"] else .067
    if actor.impact_in() <= delay and not predicted.has(id):
        sweep(actor)
        predicted[id] = actor.state


func effect(kind: String, actor: JYAgent) -> void:
    match kind:
        "jump":
            if actor.jump_count <= 1:
                sound("jump", .31, 1.085)
            else:
                sound("air_step", .539, 1. if actor.jump_count == 2 else 1.189)
        "dodge":
            sound("dash", .607)
        "wound":
            sound("wound", .668, rng.randf_range(.956, 1.047))
        "strike":
            if permit("hit", .055):
                sound("strike" if rng.randf() < .5 else "strike_b", .661, rng.randf_range(.907, 1.129))
        "critical":
            if permit("hit", .055):
                sound("weight", .573, rng.randf_range(.89, 1.086))
                duck = maxf(duck, .219)
        "parry":
            sound("deflect", .941)
            duck = .62
        "block":
            if permit("block", .069):
                sound("brace", .75, rng.randf_range(.94, 1.073))
        "break":
            sound("chime", .586, .85)
        "evade":
            sound("evade", .79)
            duck = .497
        "pursuit":
            sound("pursuit", .61)
        "finisher":
            sound("gather", .554)
        "finish":
            sound("final", .772)
            duck = .63
        "cue":
            if permit("cue", .109):
                sound("cue", .677)
                duck = maxf(duck, .323)
        "reversal":
            sound("reversal", .578)
        "wind":
            if permit("wind", .127):
                sound("wind", .451)
        "slash":
            var id := actor.get_instance_id()
            if predicted.get(id, "") != actor.state:
                sweep(actor)
            predicted.erase(id)
        "ultimate":
            sound("ultimate", .789)
            duck = .353


func shoe(actor: JYAgent, scale_: float) -> void:
    var material := Score.steps(actor.pos(), actor.on_roof, actor.position.y)
    var id: String = material + ["", "_b", "_c"][consecutive % 3]
    consecutive += 1
    step_id = material
    sound(id, scale_, rng.randf_range(.919, 1.084))


func feet(dt: float, p: JYAgent) -> void:
    if p.touchdown != last_land:
        last_land = p.touchdown
        var force := smoothstep(1., 17., p.landing_speed)
        shoe(p, .262 + .168 * force)
        sound("land", .184 + .348 * force, 1.091 - .191 * force)
        last_steps = .0
        walking = true
        return
    if p.speed <= .71 or p.jump_count != 0 or p.state not in ["", "Guard"]:
        walking = false
        return
    if not walking:
        last_steps = .618
        walking = true
    var length := clampf(p.speed * .252, .839, 2.48)
    if p.view.current == "Sneak":
        length = .926
    elif p.state == "Guard":
        length = .891
    last_steps += dt * p.speed / length
    if last_steps >= 1.:
        last_steps = fposmod(last_steps, 1.)
        var gain := .092 if p.view.current == "Sneak" else .172 + .126 * clampf(p.speed / 10.64, 0., 1.)
        shoe(p, gain)
        if consecutive % 3 == 0:
            sound("cloth", gain * .39, rng.randf_range(.919, 1.071))


func update_world(dt: float, p: JYAgent, hour: float, duel: JYEncounter, active: bool) -> void:
    if stopped:
        return
    if p.get_instance_id() != last_player:
        last_player = p.get_instance_id()
        last_land = p.touchdown
        walking = false
        predicted.clear()
    var playing := duel.is_active
    if playing != is_duel:
        predicted.clear()
        if playing:
            sound("draw", .619)
    var transition := playing != is_duel
    is_duel = playing
    var enemy: String = duel.camp.get("key", "") if playing else ""
    var wanted := Score.score(p.pos(), hour, enemy)
    if wanted == current_track:
        candidate = ""
        pending = 0.
    elif transition or playing:
        select(wanted)
    elif candidate != wanted:
        candidate = wanted
        pending = 1.08
    else:
        pending -= dt
        if pending <= 0.:
            select(wanted)
    beds = Score.weather(p.pos(), hour, p.altitude, p.view.current == "Glide")
    if not active:
        return
    feet(dt, p)
    anticipate(p)
    for e in duel.enemies:
        anticipate(e)
    if playing:
        return
    var at := p.pos()
    var temple := Score.location(at, "place.baiyun", 5., 43.)
    var pavilion := Score.location(at, "place.fengling", 3., 21.)
    var town := maxf(
        Score.location(at, "place.qingxi", 6., 23.), Score.location(at, "place.changle", 9., 24.)
    )
    if clock > next_bell and temple > .28:
        sound("temple", .392 * temple)
        next_bell = clock + rng.randf_range(29., 45.)
    if clock > next_rattle and pavilion > .136:
        sound("chimes" if rng.randf() < .5 else "chimes_b", pavilion * .289)
        next_rattle = clock + rng.randf_range(6.7, 14.2)
    if clock > next_market and town > .3 and hour >= 6. and hour < 19.5:
        sound("courtyard", town * .19, rng.randf_range(.816, 1.026))
        next_market = clock + rng.randf_range(10., 22.)
    if clock > next_bird and hour >= 6. and hour < 18. and Score.snow(at) < .27:
        sound(["bird", "bird_b", "bird_c"][rng.randi_range(0, 2)], .137, rng.randf_range(.863, 1.114))
        next_bird = clock + rng.randf_range(7.7, 17.)


func silence() -> void:
    stopped = true
    for ch in streams.values():
        ch.stop()
    for ch in pool + accents:
        ch.stop()


func _exit_tree() -> void:
    silence()
    original_buses.reverse()
    for id in original_buses:
        var index := AudioServer.get_bus_index(id)
        if index > 0:
            AudioServer.remove_bus(index)
