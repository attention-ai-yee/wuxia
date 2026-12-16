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
    "dash": [KEY_CTRL],
    "attack": [KEY_J],
    "defend": [KEY_K],
    "heavy": [KEY_L],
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


static func assign(id: String, k: int) -> bool:
    if (
        k == 0
        or not CAPTIONS.has(id)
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
    setup()
    return true


static func setup() -> void:
    for item: String in MAP:
        if not InputMap.has_action(item):
            InputMap.add_action(item)
        InputMap.action_erase_events(item)
        for value: Key in [code(item)]:
            var e := InputEventKey.new()
            e.physical_keycode = value
            if not InputMap.action_has_event(item, e):
                InputMap.action_add_event(item, e)
    var click := InputEventMouseButton.new()
    click.button_index = MOUSE_BUTTON_LEFT
    InputMap.action_add_event("attack", click)
