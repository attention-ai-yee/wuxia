class_name JYBindings
extends RefCounted
const MAP := {
    "north": [KEY_W],
    "south": [KEY_S],
    "east": [KEY_D],
    "west": [KEY_A],
    "sprint": [KEY_SHIFT],
    "sneak": [KEY_Z],
    "jump": [KEY_SPACE],
    # First entry is the configurable key. The older key stays usable unless
    # it has been claimed by a different action or this action was rebound.
    "dash": [KEY_C, KEY_CTRL],
    "attack": [KEY_1, KEY_J],
    "defend": [KEY_2, KEY_K],
    "heavy": [KEY_3, KEY_L],
    "ult": [KEY_F],
    "cycle": [KEY_TAB],
    "interact": [KEY_E],
    "map": [KEY_M],
    "book": [KEY_B],
    "learn": [KEY_T],
    "use": [KEY_R],
    "snap": [KEY_Q],
    "left": [KEY_LEFT],
    "right": [KEY_RIGHT],
    "up": [KEY_UP],
    "down": [KEY_DOWN],
    "pause": [KEY_ESCAPE],
    "fullscreen": [KEY_F11]
}
const CAPTIONS := {
    "north": "向前",
    "south": "向后",
    "east": "向右",
    "west": "向左",
    "sprint": "疾行",
    "sneak": "潜行",
    "jump": "轻功",
    "dash": "闪避",
    "attack": "疾势连击",
    "defend": "守势弹反",
    "heavy": "破势重击",
    "ult": "剑意绝招",
    "cycle": "切换对手",
    "interact": "互动",
    "map": "舆图",
    "book": "见闻",
    "learn": "武学",
    "use": "用药",
    "snap": "镜头回正"
}
static var custom: Dictionary = {}


static func code(id: String) -> int:
    return int(custom.get(id, MAP[id][0]))


static func caption(id: String) -> String:
    var k := code(id)
    if k == KEY_SPACE:
        return "空格"
    if k == KEY_SHIFT:
        return "Shift"
    if k == KEY_CTRL:
        return "Ctrl"
    return OS.get_keycode_string(k)


static func combat_e() -> bool:
    # Talk and loot are disabled in combat. Don't shadow a player's remap.
    return code("interact") == KEY_E and code("heavy") == KEY_3


static func prompt(id: String) -> String:
    match id:
        "attack":
            return "左键 / " + caption(id)
        "defend":
            return "右键 / " + caption(id)
        "heavy":
            if combat_e():
                return "E / " + caption(id)
    return caption(id)


static func restore(values: Dictionary) -> void:
    custom.clear()
    for id in values:
        var value: Variant = values[id]
        if (value is int or value is float) and is_finite(value):
            _set_primary(id, int(value), true)
    setup()


static func assign(id: String, k: int) -> bool:
    if not _set_primary(id, k):
        return false
    setup()
    return true


static func _set_primary(id: String, k: int, restoring := false) -> bool:
    if (
        k <= 0
        or not CAPTIONS.has(id)
        or (not restoring and k in [KEY_F6, KEY_F7])
        or k in [KEY_ESCAPE, KEY_F11, KEY_ENTER, KEY_KP_ENTER, KEY_ALT, KEY_META]
    ):
        return false
    for name_: String in MAP:
        if name_ != id and code(name_) == k:
            if not CAPTIONS.has(name_):
                return false
            custom[name_] = code(id)
            break
    custom[id] = k
    return true


static func setup() -> void:
    var taken: Dictionary = {}
    for id in MAP:
        taken[code(id)] = id
    for item: String in MAP:
        if not InputMap.has_action(item):
            InputMap.add_action(item)
        InputMap.action_erase_events(item)
        var bound: Array = [code(item)]
        if code(item) == MAP[item][0]:
            for alias: Key in MAP[item].slice(1):
                if not taken.has(alias):
                    bound.append(alias)
        for value: Key in bound:
            var e := InputEventKey.new()
            e.physical_keycode = value
            if not InputMap.action_has_event(item, e):
                InputMap.action_add_event(item, e)
