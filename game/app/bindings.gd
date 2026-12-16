class_name JYBindings
extends RefCounted
const MAP:={
    "north":[KEY_W],"south":[KEY_S],"east":[KEY_D],"west":[KEY_A],
    "sprint":[KEY_SHIFT],"sneak":[KEY_Z],"jump":[KEY_SPACE],"dash":[KEY_CTRL],
    "attack":[KEY_J],"defend":[KEY_K],"heavy":[KEY_L],"ult":[KEY_F],"cycle":[KEY_TAB],
    "interact":[KEY_E],"map":[KEY_M],"book":[KEY_B],"learn":[KEY_T],"use":[KEY_R],
    "snap":[KEY_Q],"left":[KEY_LEFT],"right":[KEY_RIGHT],"up":[KEY_UP],"down":[KEY_DOWN],
    "pause":[KEY_ESCAPE],"fullscreen":[KEY_F11]
}
static func setup()->void:
    for item:String in MAP:
        if not InputMap.has_action(item):InputMap.add_action(item)
        for value:Key in MAP[item]:
            var e:=InputEventKey.new()
            e.physical_keycode=value
            if not InputMap.action_has_event(item,e):InputMap.action_add_event(item,e)
    var click:=InputEventMouseButton.new()
    click.button_index=MOUSE_BUTTON_LEFT
    InputMap.action_add_event("attack",click)

