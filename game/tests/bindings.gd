extends SceneTree
## Physical keys and conflict handling. No access to the user's preferences.
const Keys = preload("res://app/bindings.gd")
var errors: Array[String] = []
var checks := 0


func check(ok: bool, label: String) -> void:
    checks += 1
    if not ok:
        errors.append(label)
        print("FAIL ", label)


func owners(k: Key) -> Array[String]:
    var pressed := InputEventKey.new()
    pressed.physical_keycode = k
    pressed.keycode = k
    pressed.pressed = true
    var matches: Array[String] = []
    for action in Keys.MAP:
        if pressed.is_action_pressed(action):
            matches.append(action)
    return matches


func _initialize() -> void:
    Keys.setup()
    for binding in [
        ["attack", KEY_1, KEY_J], ["defend", KEY_2, KEY_K], ["heavy", KEY_3, KEY_L], ["dash", KEY_C, KEY_CTRL]
    ]:
        var action: String = binding[0]
        check(Keys.code(action) == binding[1], action + " starts close to WASD")
        check(owners(binding[1]) == [action], action + " can be triggered")
        check(owners(binding[2]) == [action], action + " retains its old key")
    check(owners(KEY_E) == ["interact"], "E stays available to explore")
    check(owners(KEY_SPACE) == ["jump"] and owners(KEY_SHIFT) == ["sprint"], "movement is unchanged")
    check(
        owners(KEY_F) == ["ult"] and owners(KEY_R) == ["use"] and owners(KEY_TAB) == ["cycle"],
        "nearby keys stay unchanged"
    )
    check(Keys.assign("use", KEY_J) and owners(KEY_J) == ["use"], "custom use takes priority over legacy J")
    check(Keys.assign("heavy", KEY_V) and owners(KEY_L).is_empty(), "rebound combat action retires its alias")
    check(
        Keys.assign("defend", KEY_1) and owners(KEY_1) == ["defend"] and owners(KEY_2) == ["attack"],
        "number keys swap cleanly"
    )
    check(
        not Keys.assign("heavy", KEY_LEFT) and not Keys.assign("dash", KEY_ESCAPE),
        "system and camera keys stay reserved"
    )
    var exact: Dictionary = JSON.parse_string(JSON.stringify(Keys.custom))
    Keys.restore(exact)
    check(
        (
            Keys.code("defend") == KEY_1
            and Keys.code("attack") == KEY_2
            and Keys.code("use") == KEY_J
            and Keys.code("heavy") == KEY_V
        ),
        "custom swaps reload without changes"
    )
    check(not Keys.combat_e() and Keys.prompt("heavy") == "V", "remap is reflected in combat cues")
    Keys.restore({"heavy": KEY_C, "attack": KEY_3, "use": KEY_1, "interact": KEY_G})
    check(
        owners(KEY_C) == ["heavy"] and owners(KEY_3) == ["attack"] and owners(KEY_1) == ["use"],
        "old overrides win over new default keys"
    )
    check(owners(KEY_G) == ["interact"] and not Keys.combat_e(), "E no longer shadows remapped interaction")
    var seen: Dictionary = {}
    for id in Keys.MAP:
        check(not seen.has(Keys.code(id)), "unique primary " + id)
        seen[Keys.code(id)] = true
    Keys.restore({"defend": KEY_E, "interact": KEY_K})
    check(
        not Keys.combat_e() and owners(KEY_E) == ["defend"] and owners(KEY_K) == ["interact"],
        "a manually assigned E is never also heavy"
    )
    Keys.restore({"use": KEY_F6, "attack": KEY_F7})
    check(owners(KEY_F6) == ["use"] and owners(KEY_F7) == ["attack"], "old F6 and F7 bindings survive")
    Keys.restore({})
    check(not Keys.assign("jump", KEY_F6) and not Keys.assign("dash", KEY_F7), "reserve visual controls")
    check(
        Keys.combat_e() and Keys.prompt("heavy") == "E / 3" and owners(KEY_C) == ["dash"],
        "restore compact defaults"
    )
    print("KEYS ", checks, " checks. Failures ", errors)
    quit(0 if errors.is_empty() else 1)
