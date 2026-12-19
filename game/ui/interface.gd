class_name JYInterface
extends Control
## In-game painting in a logical 1600 x 900 space. Native Controls handle focus and input.
signal command(tag: String)
const Practice = preload("res://combat/practice.gd")
var paused_by_focus := false
var sparring := false
var record: Dictionary = {}
const Keys = preload("res://app/bindings.gd")
const SKILLS := ["attack", "defend", "heavy", "dash", "ult"]
const SKILL_FIRST := Vector2(1046, 804)
const SKILL_STEP := 111.
const SKILL_RADIUS := 42.
var listen := ""
const SEAL := preload("res://ink/seal.png")
const SWEEP := preload("res://ink/sweep.png")
const INK_BLACK := Color("182724")
const IVORY := Color("eeeade")
const VERMILION := Color("ac3227")
var unpainted := GradientTexture2D.new()
const INK = preload("res://assets/fonts/brush.ttf")
const FONT = preload("res://assets/fonts/noto.ttf")
const Skills = preload("res://systems/skills.gd")
const MILK = Color("fff2d8")
const PAPER = Color("e6cfa2")
const GOLD = Color("efc17c")
const OCHRE = Color("b38452")
const PALE = Color("cccec3")
const DARK = Color("11212b")
const JADE = Color("85e0cc")
const RED = Color("b93c28")
const VEIL = Color("08151dcb")
const CHARCOAL = Color("211e1d")
var db: JYCatalog = preload("res://data/catalog.tres")
var font: FontVariation
var game: JYSession
var fight: JYEncounter
var mode := "title"
var paint_mode := 1
var scenery_only := false
var page := 0
var focus := 0
var hot := ""
var hover_point := Vector2(-500, -500)
var scale_factor := 1.
var origin := Vector2.ZERO
var options: Dictionary = {}
var controls: Array[Dictionary] = []
var cam: Camera3D
var subject: Dictionary = {}
var target_id := ""
var speech := ""
var yaw := 0.
var text := ""
var remain := 0.
var clock := 0.
var hero_index := 0
var look_mode := "full"
var movement := ""
var fish_timer := 0.
var red_fade := 0.
var panel_time := 0.
var popups: Array[Dictionary] = []
var shown_target := 0
var health_tail := 1.
var chip_pause := 0.
var streak_beat := 0.
var save_info: Dictionary = {}
const SAVES_PER_PAGE := 3
var reserve: Array[Dictionary] = []
var focus_keyboard := false
var shadow: GradientTexture2D
var wave: GradientTexture2D
var stats: Dictionary = {}
var fps_info := ""
var layer_enabled := true


func _ready() -> void:
    db.prepare()
    set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    mouse_filter = Control.MOUSE_FILTER_IGNORE
    font = FontVariation.new()
    font.base_font = FONT
    font.variation_opentype = {0x77676874: 480}
    theme = Theme.new()
    theme.default_font = font
    theme.default_font_size = 20
    unpainted.gradient = Gradient.new()
    unpainted.gradient.offsets = PackedFloat32Array([0., .25, .58, .85, 1.])
    unpainted.gradient.colors = PackedColorArray(
        [Color("f6f2e8fc"), Color("f6f2e8f6"), Color("f5f1e6da"), Color("f4f1e65f"), Color("f4f1e600")]
    )
    unpainted.fill_to = Vector2(1., 0.)
    shadow = GradientTexture2D.new()
    shadow.gradient = Gradient.new()
    shadow.gradient.colors = PackedColorArray([Color("09141adb"), Color("0c1d2200")])
    shadow.fill_to = Vector2(1, 0)
    wave = GradientTexture2D.new()
    wave.gradient = Gradient.new()
    wave.gradient.offsets = PackedFloat32Array([0, .18, .82, 1])
    wave.gradient.colors = PackedColorArray(
        [Color("0e161800"), Color("102026dc"), Color("102026dc"), Color("0e161800")]
    )
    wave.fill_to = Vector2(1, 0)


func set_screen(which: String) -> void:
    mode = which
    if which == "play":
        paused_by_focus = false
    controls.clear()
    panel_time = 0.
    focus_keyboard = false
    focus = 0
    page = 0
    hot = ""
    remain = 0.
    queue_redraw()


func notify(msg: String, duration := 2.3) -> void:
    text = msg
    remain = duration
    queue_redraw()


func pop(where: Vector3, amount: int, kind: String) -> void:
    var lane := 0
    for marker in popups:
        if marker.t < .31 and marker.where.distance_squared_to(where) < 4.:
            lane = 1 - int(marker.lane)
    popups.append({"where": where, "n": amount, "t": 0., "k": kind, "lane": lane})
    if kind in ["strike", "critical"]:
        streak_beat = 1.
        chip_pause = .131
    if kind == "wound":
        red_fade = .44


func pointer(q: Vector2) -> Vector2:
    return (q - origin) / scale_factor


func skill_center(i: int) -> Vector2:
    return SKILL_FIRST + Vector2.RIGHT * SKILL_STEP * i


func skill_keycap(i: int) -> Rect2:
    return Rect2(skill_center(i) + Vector2(-48, 48), Vector2(96, 34))


func over_skill(p: Vector2, i: int) -> bool:
    return (
        p.distance_squared_to(skill_center(i)) <= SKILL_RADIUS * SKILL_RADIUS
        or (options.aid and skill_keycap(i).has_point(p))
    )


func skill_at(screen_point: Vector2) -> String:
    if mode != "play" or not fight or not fight.is_active or fight.dying > 0 or not layer_enabled:
        return ""
    var logical := pointer(screen_point)
    for i in SKILLS.size():
        if over_skill(logical, i):
            return SKILLS[i]
    return ""


func highlight(q: Vector2) -> void:
    hover_point = pointer(q)
    focus_keyboard = false
    hot = ""
    for b in controls:
        if b.rect.has_point(hover_point):
            hot = b.cmd
            break


func click(q: Vector2) -> bool:
    highlight(q)
    for b in controls:
        if b.rect.has_point(hover_point):
            command.emit(b.cmd)
            return true
    if mode == "map" and Rect2(107, 101, 711, 711).has_point(hover_point):
        var p: Vector2 = (hover_point - Vector2(462.5, 456.5)) / 711. * 384.
        var n := db.closest(p, db.places)
        if (db.at(n) - p - Vector2(0, 3.5)).length() < 12:
            command.emit("select:" + n.uid)
        else:
            command.emit("mark:%s,%s" % [snappedf(p.x, .1), snappedf(p.y, .1)])
        return true
    return false


func navigate(step: int) -> void:
    if controls.is_empty():
        return
    focus_keyboard = true
    focus = posmod(focus + step, controls.size())
    hot = controls[focus].cmd


func enter() -> void:
    if controls.is_empty():
        return
    if focus_keyboard:
        command.emit(controls[focus].cmd)
    elif mode == "title" or mode == "saves":
        command.emit(hot if not hot.is_empty() else controls[0].cmd)
    elif mode == "pause":
        command.emit("resume")
    elif mode == "talk" or mode == "fish":
        command.emit(controls[0].cmd)
    else:
        command.emit(controls.back().cmd)


func _process(dt: float) -> void:
    clock += dt
    panel_time += dt
    remain -= dt
    red_fade = maxf(0., red_fade - dt * 1.82)
    chip_pause -= dt
    streak_beat = move_toward(streak_beat, 0., dt * 5.8)
    if is_instance_valid(fight) and is_instance_valid(fight.target):
        var target := fight.target
        var ratio := target.hp / float(target.cap)
        if target.get_instance_id() != shown_target:
            shown_target = target.get_instance_id()
            health_tail = ratio
        if chip_pause <= 0.:
            health_tail = move_toward(health_tail, ratio, dt * .75)
        health_tail = maxf(health_tail, ratio)
    else:
        shown_target = 0
    for i in range(popups.size() - 1, -1, -1):
        popups[i].t += dt
        if popups[i].t > .86:
            popups.remove_at(i)
    queue_redraw()


func box(x: float, y: float, w: float, h: float, c: Color, line := 0.) -> void:
    draw_rect(Rect2(x, y, w, h), c, line <= 0, maxf(1, line) if line > 0 else -1., false)


func stroke(x: float, y: float, u: float, v: float, c: Color, w := 1.) -> void:
    draw_line(Vector2(x, y), Vector2(u, v), c, w, true)


func diamond(x: float, y: float, r: float, c: Color) -> void:
    draw_colored_polygon(
        PackedVector2Array([Vector2(x - r, y), Vector2(x, y - r), Vector2(x + r, y), Vector2(x, y + r)]), c
    )


func txt(
    s: String, x: float, y: float, n: int = 20, c: Color = MILK, brush := false, align := 0, shade := false
) -> void:
    var f: Font = INK if brush else font
    var pos := Vector2(x, y)
    if align:
        pos.x -= f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, n).x * float(align) * .5
    if shade:
        draw_string_outline(f, pos + Vector2(0, 2), s, HORIZONTAL_ALIGNMENT_LEFT, -1, n, 5, Color("08131a7a"))
    draw_string(f, pos, s, HORIZONTAL_ALIGNMENT_LEFT, -1, n, c)


func paragraph(s: String, x: float, y: float, w: float, n := 21, c := MILK) -> void:
    var chunk := ""
    for ch in s:
        if ch == "\n" or font.get_string_size(chunk + ch, HORIZONTAL_ALIGNMENT_LEFT, -1, n).x > w:
            txt(chunk, x, y, n, c)
            y += n * 1.57
            chunk = ""
        if ch != "\n":
            chunk += ch
    if not chunk.is_empty():
        txt(chunk, x, y, n, c)


func ornament(x: float, y: float, w: float) -> void:
    stroke(x, y, x + w * .5 - 14, y, Color("c4a66e88"))
    diamond(x + w * .5, y, 5, GOLD)
    stroke(x + w * .5 + 14, y, x + w, y, Color("c4a66e88"))


func panel(x: float, y: float, w: float, h: float) -> void:
    box(x, y, w, h, Color("0d1d25f6"))
    box(x + 6, y + 6, w - 12, h - 12, Color("b3996558"), 1)
    for i in [0, 1]:
        for j in [0, 1]:
            var a: float = x + 6 + (w - 12) * i
            var b: float = y + 6 + (h - 12) * j
            stroke(a, b, a + 23 * (1 - i * 2), b, GOLD, 2)
            stroke(a, b, a, b + 23 * (1 - j * 2), GOLD, 2)
            diamond(a, b, 3, GOLD)


func btn(
    tag: String,
    caption: String,
    x: float,
    y: float,
    w: float,
    h := 54.,
    primary := false,
    enabled := true,
    n := 26
) -> void:
    var r := Rect2(x, y, w, h)
    if enabled:
        controls.append({"cmd": tag, "rect": r})
    var over := hot == tag and enabled
    box(
        x,
        y,
        w,
        h,
        (
            (Color("f9d99a") if over else Color("d8ad69"))
            if primary
            else (Color("714128") if over else Color("122831ee"))
        )
    )
    box(x, y, w, h, GOLD if over or primary else Color("ad935a88"), 1.2)
    txt(
        caption,
        x + w / 2,
        y + h * .5 + n * .352,
        n,
        (CHARCOAL if primary else PAPER) if not enabled else CHARCOAL if primary else MILK,
        not tag.begins_with("assign:"),
        1
    )
    if not enabled:
        box(x, y, w, h, Color("1423293d"))


func rows(choices: Array, y: float) -> void:
    var wide := 0.
    for c: Array in choices:
        wide += c[2] + 16
    var x := 808 - wide * .5
    for c: Array in choices:
        btn(c[0], c[1], x, y, c[2], 54, c.size() > 3 and c[3], c.size() < 5 or c[4])
        x += c[2] + 16


func header(title: String, sup: String) -> void:
    txt(sup, 800, 97, 19, GOLD, false, 1)
    txt(title, 800, 179, 71, MILK, true, 1)
    ornament(432, 205, 736)


func stamp(x: float, y: float) -> void:
    box(x, y, 41, 79, RED)
    box(x + 3, y + 3, 35, 73, PAPER, 2)
    txt("江", x + 20, y + 33, 30, MILK, true, 1)
    txt("湖", x + 20, y + 65, 30, MILK, true, 1)


func title_screen() -> void:
    var center := 379.
    if paint_mode > 0:
        var left := origin.x / scale_factor
        var extra := origin.y / scale_factor
        draw_texture_rect(unpainted, Rect2(-left, -extra, 954 + left, 900 + 2 * extra), false)
        txt("剑隐千山", center - 13, 291, 149, INK_BLACK, true, 1)
        stamp(666, 192)
        draw_texture_rect(SWEEP, Rect2(146, 341, 122, 6), false, Color(INK_BLACK, .63))
        draw_texture_rect(SWEEP, Rect2(493, 341, 126, 6), false, Color(INK_BLACK, .63))
        txt("青   溪   江   湖", center, 352, 24, VERMILION, false, 1)
    else:
        draw_texture_rect(
            shadow, Rect2(-origin.x / scale_factor, 0, 1040 + origin.x / scale_factor, 900), false
        )
        txt("剑隐千山", center - 13, 290, 147, MILK, true, 1, true)
        stamp(662, 193)
        stroke(161, 348, 266, 348, OCHRE)
        stroke(489, 348, 594, 348, OCHRE)
        diamond(268, 348, 4, GOLD)
        diamond(488, 348, 4, GOLD)
        txt("青   溪   江   湖", center, 357, 24, GOLD, false, 1)
    var list: Array = [
        ["new_game", "新建游戏"], ["saves", "读取存档"], ["look", "侠客鉴赏"], ["settings", "系统设置"], ["exit", "退出游戏"]
    ]
    if not save_info.is_empty():
        list.push_front(["start", "继续游戏"])
    var pitch := 62. if list.size() == 6 else 69.
    var top := 393. if list.size() == 6 else 421.
    for i in list.size():
        var y := top + i * pitch
        var key: String = list[i][0]
        var active: bool = hot == key or (hot.is_empty() and i == 0)
        controls.append({"cmd": key, "rect": Rect2(center - 150, y, 300, pitch)})
        if paint_mode > 0:
            if active:
                draw_texture_rect(SWEEP, Rect2(center - 188, y - 2, 381, 69), false, INK_BLACK)
                diamond(center - 119, y + 33, 5, IVORY)
                diamond(center + 117, y + 33, 5, IVORY)
            txt(list[i][1], center, y + 46, 39 if active else 35, IVORY if active else INK_BLACK, true, 1)
            continue
        if active:
            draw_texture_rect(wave, Rect2(center - 183, y + 3, 366, 60), false, Color("ffffffdf"))
            diamond(center - 116, y + 34, 5.5, GOLD)
            diamond(center + 116, y + 34, 5.5, GOLD)
            for j in [y + 3, y + 62]:
                stroke(center - 96, j, center + 96, j, Color("c9ab6c88"))
        txt(list[i][1], center, y + 46, 39 if active else 35, GOLD if active else MILK, true, 1, true)
    var hint := ""
    if hot == "new_game" or (hot.is_empty() and save_info.is_empty()):
        hint = "从青溪镇出发" if reserve.is_empty() else "另存新档    ·    保留原有进度"
    elif hot == "saves":
        hint = "查看江湖行迹"
    elif save_info.has("day") and hot in ["", "start"]:
        hint = "行迹 %02d    ·    第 %d 日    ·    %s" % [save_info.number, save_info.day, save_info.area]
    txt(hint, center, 802, 18, INK_BLACK if paint_mode > 0 else PALE, false, 1)
    if paint_mode > 0:
        txt(
            "F6   换画风    /    " + ["原画", "青墨淡彩", "浓墨留朱"][paint_mode] + "       F7   观景",
            62,
            855,
            19,
            INK_BLACK
        )
        draw_texture_rect(SWEEP, Rect2(1370, 818, 201, 61), false, Color(INK_BLACK, .83))
        txt("F11   全屏", 1467, 855, 18, IVORY, false, 1)
        return
    txt(
        "剑隐千山    /    青溪篇    ·    " + str(ProjectSettings.get_setting("application/config/version", "")),
        53,
        858,
        16,
        Color("d2c6ad"),
        false,
        0,
        true
    )
    txt("F6   换画风    /    原画       F7   观景", 1319, 858, 18, MILK, false, 2, true)
    txt("F11   全屏", 1540, 858, 16, MILK, false, 2, true)


func turn_saves(step: int) -> void:
    page = clampi(page + step, 0, maxi(0, ceili(float(reserve.size()) / SAVES_PER_PAGE) - 1))
    controls.clear()
    focus = 0
    hot = ""
    focus_keyboard = false
    queue_redraw()


func save_screen() -> void:
    var ink := paint_mode > 0
    var dark := INK_BLACK if ink else MILK
    var muted := Color("4b5a54") if ink else PALE
    var accent := VERMILION if ink else GOLD
    var pad := origin / scale_factor
    var background := unpainted if ink else shadow
    draw_texture_rect(background, Rect2(-pad.x, -pad.y, 1270 + pad.x, 900 + 2. * pad.y), false)
    txt("江湖行迹", 127, 160, 81, dark, true)
    stamp(480, 91)
    txt("读 取 存 档", 797, 151, 22, accent, false, 2)
    stroke(129, 199, 802, 199, Color(dark, .42))
    var pages := maxi(1, ceili(float(reserve.size()) / SAVES_PER_PAGE))
    var first := page * SAVES_PER_PAGE
    if reserve.is_empty():
        txt("尚无存档", 459, 362, 46, dark, true, 1)
        txt("新建游戏后，探索进度会自动保存在这里。", 459, 424, 21, muted, false, 1)
    var selected := false
    for i in range(first, mini(first + SAVES_PER_PAGE, reserve.size())):
        var item: Dictionary = reserve[i]
        var y := 218. + (i - first) * 142.
        var readable := item.has("day")
        var key := "slot:" + str(item.slot)
        if readable:
            controls.append({"cmd": key, "rect": Rect2(112, y, 700, 126)})
        var over := readable and (hot == key or (not selected and hot.is_empty()))
        selected = selected or readable
        var fg := IVORY if over else dark
        var sub := Color("dfdaca") if over else muted
        if over:
            draw_texture_rect(SWEEP, Rect2(91, y - 1, 758, 131), false, INK_BLACK if ink else Color("233a41"))
        else:
            box(124, y, 682, 126, Color("f6f2e8ae") if ink else Color("132830cf"))
        var line_color := Color(fg, .35)
        txt("%02d" % item.number, 173, y + 81, 41 if item.number < 100 else 25, fg, true, 1)
        stroke(221, y + 29, 221, y + 98, line_color)
        if readable:
            txt(item.area, 249, y + 56, 35, fg, true)
            var note := "上次游玩" if item.slot == save_info.get("slot", "") else ""
            if item.backup:
                note = "备份可用"
            if not note.is_empty():
                txt(note, 448, y + 52, 18, GOLD if over else accent)
            txt("第 %d 日    ·    修为 %d    ·    %s" % [item.day, item.xp, item.time], 250, y + 93, 19, sub)
            txt("读取", 748, y + 73, 26, fg, true, 2)
            diamond(766, y + 63, 4., GOLD if over else accent)
        else:
            txt("无法读取", 249, y + 56, 31, fg, true)
            txt("原文件已保留，可以另开新档。", 249, y + 93, 18, sub)
    if pages > 1:
        btn("saves_page:-1", "上一页", 130, 654, 115, 43, false, page > 0, 21)
        txt("%d   /   %d" % [page + 1, pages], 464, 683, 20, dark, false, 1)
        btn("saves_page:1", "下一页", 680, 654, 115, 43, false, page + 1 < pages, 21)
    stroke(129, 728, 802, 728, Color(dark, .42))
    btn("new_game", "新建游戏", 129, 761, 195, 56, true)
    btn("back", "返回主菜单", 602, 761, 195, 56)
    txt("共 %d 份行迹" % reserve.size(), 463, 796, 18, muted, false, 1)


func look_screen() -> void:
    draw_texture_rect(shadow, Rect2(-origin.x / scale_factor, 0, 990, 900), false)
    var a: Array = [
        ["沈行舟", "竹笠青衫，负剑远游。\n他沿着故人的一封信，来到青溪。"],
        ["赤衣卫", "赤衣成阵，惯于夹攻。\n错开步伐，从侧面绕过守势。"],
        ["听雨使", "藏锋于袖，听步辨位。\n进退之间，留心他突然架剑。"],
        ["谢孤鸿", "十年不见，白衣胜雪。\n他守在问雪峰，等一位老朋友。"]
    ][hero_index]
    txt("侠  客  鉴  赏     /     0" + str(hero_index + 1), 108, 226, 21, GOLD)
    txt(a[0], 100, 337, 92, MILK, true)
    stroke(109, 385, 538, 385, OCHRE)
    paragraph(a[1], 109, 445, 503, 24)
    txt("拖动旋转与取景    ·    滚轮拉近", 109, 564, 19, PALE)
    btn("prev", "上一位", 109, 612, 150)
    btn("next", "下一位", 274, 612, 151)
    if hero_index in [0, 2]:
        btn("hat", "摘戴斗笠", 440, 612, 150)
    for i in 3:
        var key: String = ["near", "backview", "exhibit"][i]
        var label: String = ["面 容", "背 纹", "演 武"][i]
        btn(
            "full" if look_mode == key else key,
            "看全身" if look_mode == key else label,
            109 + 165 * i,
            681,
            150,
            54,
            look_mode == key
        )
    btn("back", "返 回", 109, 759, 150, 55, true)
    if look_mode == "exhibit":
        txt("演武    /    " + movement, 281, 798, 24, MILK, false, 0, true)


func spar_picker() -> void:
    panel(229, 45, 1142, 810)
    header("试 剑", db.obj(game.data.inner).name + "    /    " + db.obj(game.data.sword).name)
    txt("以当前修为入境，气血与内力全满。胜负不计入江湖行迹，离开后回到原地。", 800, 252, 20, PAPER, false, 1)
    var labels := ["壹", "贰", "叁", "肆"]
    var i := 0
    for key: String in Practice.MATCHES:
        var choice: Array = Practice.MATCHES[key]
        var top := 283. + i * 86.
        box(300, top, 1000, 75, Color("162f38") if i % 2 else Color("1b3540"))
        txt(labels[i], 345, top + 48, 27, OCHRE, true, 1)
        txt(choice[0], 398, top + 51, 35, MILK, true)
        txt(choice[1], 579, top + 47, 20, GOLD)
        txt(choice[2], 715, top + 47, 19, PALE)
        btn("practice:" + key, "过 招", 1136, top + 12, 136, 51, false, true, 24)
        i += 1
    if record.is_empty():
        txt(
            (
                "金圈时 %s 弹反或 %s 闪避，接 %s 追击，破势后 %s 收招。"
                % [Keys.prompt("defend"), Keys.prompt("dash"), Keys.prompt("attack"), Keys.prompt("heavy")]
            ),
            800,
            685,
            21,
            JADE,
            false,
            1
        )
    else:
        var summary: String = {"win": "胜", "loss": "败", "escape": "收势"}[record.result]
        txt(
            "上次交手    %s    ·    %s    /    %d 秒" % [record.rival, summary, record.seconds],
            800,
            664,
            22,
            GOLD,
            false,
            1
        )
        txt(
            (
                "弹反 %d      闪避得势 %d      追击 %d      收招 %d      最高连击 %d"
                % [record.parries, record.dodges, record.pursuits, record.finishers, record.best]
            ),
            800,
            706,
            20,
            PAPER,
            false,
            1
        )
    btn("resume", "回到江湖", 687, 746, 226, 58, true)


func status_panel() -> void:
    panel(229, 57, 1142, 786)
    header(
        ("切出后已暂停" if paused_by_focus else "暂歇片刻") if mode == "pause" else "系统设置",
        "剑  隐  千  山" if not mode == "pause" else game.area() + "    /    " + game.hour_label()
    )
    if mode == "pause":
        var actions := [
            "",
            "sprint",
            "sneak",
            "jump",
            "interact",
            "map",
            "book",
            "learn",
            "attack",
            "defend",
            "heavy",
            "dash",
            "ult",
            "use",
            "cycle",
            "snap"
        ]
        var descriptions := [
            "移动",
            "疾行",
            "潜行",
            "提纵与滑翔",
            "交谈与拾取",
            "江湖舆图",
            "行囊见闻",
            "武学修炼",
            "连击与追击",
            "格挡与弹反",
            "长按蓄力破势",
            "闪避",
            "剑意绝招",
            "服用回春散",
            "切换对手",
            "镜头回正"
        ]
        txt("按 %s 轻跳，再按借力。第二下按得越久跳得越高，半秒蓄满，继续按住滑翔。" % Keys.caption("jump"), 800, 267, 20, PAPER, false, 1)
        for i in actions.size():
            var x := 288. + (i % 4) * 265.
            var y := 349. + floori(i / 4.) * 65.
            box(x, y - 29, 102, 42, Color("ac925a83"), 1)
            var label := movement_keys() if i == 0 else Keys.prompt(actions[i])
            txt(label, x + 51, y, 16 if label.length() > 7 else 18, GOLD, false, 1)
            txt(descriptions[i], x + 118, y, 19, MILK)
        var advice := "预警变金时弹反或闪避，随后可追击。架势击溃时按 %s 收招。" % Keys.prompt("heavy")
        if Keys.combat_e():
            advice = "探索时 E 交谈或拾取，战斗时 E 破势或收招。按 %s 闪避，%s 施展绝招。" % [Keys.caption("dash"), Keys.caption("ult")]
        txt(advice, 800, 632, 20, PALE, false, 1)
        if sparring:
            rows(
                [["leavepractice", "结束试剑", 211], ["settings", "系统设置", 211], ["resume", "继续过招", 211, true]],
                719
            )
        else:
            rows(
                [
                    ["home", "保存退出", 164],
                    ["settings", "系统设置", 164],
                    ["map", "舆图", 126],
                    ["book", "见闻", 126],
                    ["spar", "试剑", 143, false, not fight.is_active],
                    ["resume", "继续探索", 171, true]
                ],
                719
            )
        return
    var settings := [
        ["quality", "画面品质", ["流畅", "标准", "精细"][options.quality]],
        ["inkmode", "画风 · F6", ["原画", "青墨淡彩", "浓墨留朱"][paint_mode]],
        ["shake", "受击震动", "开启" if options.shake else "关闭"],
        ["aid", "按键提示", "开启" if options.aid else "关闭"],
        ["fullscreen", "屏幕模式", "窗口 / 全屏"]
    ]
    txt("听 声", 302, 263, 33, GOLD, true)
    txt("观 景", 862, 263, 33, GOLD, true)
    stroke(799, 235, 799, 679, Color("b6996152"))
    for i in settings.size():
        var y := 288. + i * 78.
        stroke(859, y - 10, 1306, y - 10, Color("a48b654d"))
        txt(settings[i][1], 865, y + 37, 21, PAPER)
        btn(settings[i][0], settings[i][2], 1036, y, 254, 53, false, true, 23)
    var channels: Array = ["volume", "music", "ambience", "effects"]
    for i in channels.size():
        var group: String = channels[i]
        var suffix := "" if i == 0 else ":" + group
        var y := 291. + i * 88.
        var amount: float = options[group]
        txt(["总音量", "配乐", "环境声", "动作音效"][i], 303, y + 32, 21, PAPER)
        btn("quieter" + suffix, "−", 412, y, 49, 46)
        meter(480, y + 17, 128, 8, amount, JADE if i != 0 else GOLD)
        txt(str(roundi(amount * 100)) + "%", 678, y + 30, 18, MILK, false, 2)
        btn("louder" + suffix, "＋", 695, y, 49, 46)
    txt("动作音效包含剑招提示、脚步与菜单声。", 304, 664, 17, PALE)
    rows([["binding", "键位设置", 181], ["back", "返 回", 180, true]], 727)


func map_pos(p: Vector2) -> Vector2:
    return Vector2(462.5, 456.5) + p * (711. / 384.)


func draw_arrow(center: Vector2, a: float, r: float, dye: Color) -> void:
    var f := db.forward(a) * r
    var side := Vector2(-f.y, f.x)
    var verts := PackedVector2Array(
        [center + f * 1.23, center - f + side * .783, center - f * .44, center - f - side * .783]
    )
    draw_colored_polygon(verts, dye)
    verts.append(verts[0])
    draw_polyline(verts, MILK, 1.5, true)


func atlas() -> void:
    panel(78, 65, 1444, 778)
    box(107, 101, 711, 711, PAPER)
    box(115, 109, 695, 695, Color("8d6637"), 1.2)
    var rng := RandomNumberGenerator.new()
    rng.seed = 441985
    for i in 422:
        var p := Vector2(rng.randf_range(-176, 176), rng.randf_range(-170, 176))
        if p.x > -64 and p.y > -97 and maxf(absf(p.x), absf(p.y)) < 152:
            continue
        var h := rng.randf_range(7, 23)
        var at := map_pos(p)
        var col := Color("8d513032") if p.x < -62 and p.y > 67 else Color("26445036")
        draw_colored_polygon(
            PackedVector2Array([at + Vector2(-h, 0), at + Vector2(h * .07, -h * 1.22), at + Vector2(h, 0)]),
            col
        )
    var river := PackedVector2Array()
    for i in range(-192, 193, 3):
        river.append(map_pos(Vector2(db.river(i), i)))
    draw_polyline(river, Color("77a19d"), 23, true)
    draw_circle(map_pos(Vector2(128, 143)), 29, Color("77a19d"), true, -1, true)
    for path: PackedVector2Array in db.paths:
        var way := PackedVector2Array()
        for p in path:
            way.append(map_pos(p))
        draw_polyline(way, Color("8f653d"), 1.76, true)
    for o: Dictionary in db.camps:
        if not o.uid in game.data.defeated:
            draw_circle(map_pos(db.at(o)), 5, RED, true, -1, true)
    txt("北", 462, 140, 25, RED, true, 1)
    for o: Dictionary in db.places:
        var v := map_pos(db.at(o))
        var color := RED if o.uid in game.data.visited else Color("3e3831")
        draw_circle(v, 9, MILK)
        draw_circle(v, 6.6, color)
        draw_circle(v, 3, PAPER)
        txt(o.name, v.x, v.y - 13, 18, color, false, 1)
    var pin := map_pos(game.pos())
    if not game.target.is_empty():
        var goal := map_pos(db.at(game.target))
        draw_dashed_line(pin, goal, Color("21595a"), 1.9, 6)
        draw_circle(goal, 13, Color("176769"), false, 3, true)
    draw_arrow(pin, yaw, 11, Color("184b56"))
    txt("千山舆图", 1167, 198, 63, MILK, true, 1)
    txt(
        "已 至    %d / %d    ·    红点为劫匪" % [game.data.visited.size(), db.places.size()],
        1167,
        243,
        19,
        GOLD,
        false,
        1
    )
    for i in db.places.size():
        var o: Dictionary = db.places[i]
        btn(
            "select:" + o.uid,
            o.name,
            888 + (i % 3) * 189,
            286 + floori(i / 3.) * 59,
            175,
            49,
            o.uid == target_id,
            true,
            24
        )
    var chosen := db.obj(target_id)
    if chosen.is_empty():
        txt("自由行走" if game.target.is_empty() else game.target.name, 895, 576, 34, GOLD, true)
        paragraph("选择地点查看详情。点击空地设路标，青色箭头表示你和镜头的方向。已到过的地点可以快行。", 895, 621, 532, 19)
        if not game.target.is_empty():
            btn("clear", "取消路标", 893, 712, 178)
    else:
        var known: bool = chosen.uid in game.data.visited
        txt(chosen.name + ("   ·   已至" if known else "   ·   未至"), 895, 568, 34, GOLD, true)
        paragraph(chosen.note, 895, 609, 531, 19)
        btn("pin:" + target_id, "标记", 895, 702, 120, 52, true)
        btn("warp:" + target_id, "快行", 1029, 702, 120, 52, false, known and not fight.is_active)
    btn("book", "见闻", 1164, 702, 120, 52)
    btn("resume", "收起", 1299, 702, 120, 52, true)


func journal() -> void:
    panel(198, 53, 1204, 803)
    header("行囊见闻", "声 望    %d      ·      修 为    %d" % [game.data.repute, game.data.xp])
    var p := game.data
    var chests: int = p.found.filter(func(key: String) -> bool: return key.begins_with("object.chest")).size()
    txt(
        (
            "银钱    %d       碧心草    %d       银鳞鱼    %d       回春散    %d       寻宝    %d / 12"
            % [p.coins, p.herbs, p.fish, p.potions, chests]
        ),
        800,
        247,
        21,
        PAPER,
        false,
        1
    )
    if page == 0:
        for i in db.quests.size():
            var quest: Dictionary = db.quests[i]
            var y := 287. + i * 84
            var v: String = p.contracts.get(quest.uid, "")
            box(276, y, 1048, 77, Color("1f3239"))
            txt(quest.name, 303, y + 47, 30, GOLD, true)
            txt(
                {"done": "已了结", "active": "已应下", "": "传闻"}[v], 488, y + 46, 17, JADE if v == "done" else PAPER
            )
            var note: String = (
                "去找" + db.obj(quest.giver).name + "打听消息。"
                if v == ""
                else (
                    quest.ask
                    if v == "active"
                    else "已帮助" + db.obj(quest.giver).name + "。获得 %d 修为，%d 银钱。" % [quest.xp, quest.money]
                )
            )
            paragraph(note, 591, y + 35, 556, 18, MILK)
            if v != "done":
                btn(
                    "guide:" + quest.uid,
                    "指路",
                    1181,
                    y + 15,
                    119,
                    46,
                    p.track.get("id") == quest.uid,
                    true,
                    23
                )
    else:
        var entries: Array = []
        if p.moonArt:
            entries.append("月下回锋    ·    从半面铜镜中悟得，弹反额外获得 10 剑意。")
        if p.melody:
            entries.append("鹤凌空    ·    听竹坞琴声引鹤，可在空中再借力一次。")
        if p.mercy != "":
            entries.append(
                {"carry": "在桥东拾起行李，带给长乐集的何九。", "take": "你留下了木牌，取走了行囊中的钱串。", "return": "物归原主，何记记下了这份人情。"}[
                    p.mercy
                ]
            )
        for o: Dictionary in db.objects:
            if o.uid in p.found and o.type in ["lore", "tablet"]:
                entries.append(o.name + "   ·   " + o.text)
        if not entries.size():
            entries.append("沿途阅读石碑与残笺，江湖奇遇也会记在这里。")
        for i in entries.size():
            txt(entries[i], 288, 315 + i * 41, 19, MILK)
    rows(
        [
            ["pages", "随手录" if not page else "委托", 145],
            ["map", "舆图", 120],
            ["learn", "武学修炼", 176, false, not fight.is_active],
            ["use", "服药", 120, false, p.potions > 0 and p.hp < game.stats.hp],
            ["resume", "收起", 133, true]
        ],
        748
    )


func manuals() -> void:
    panel(131, 41, 1338, 822)
    var p := game.data
    var st := game.stats
    txt("修为  %d       ·       声望  %d" % [p.xp, p.repute], 800, 93, 20, GOLD, false, 1)
    txt("武学修炼", 800, 164, 64, MILK, true, 1)
    txt(
        (
            "气血  %d        回气  %d／秒        剑招威力  %d%%        弹反  %d 毫秒"
            % [st.hp, st.regen, roundi(st.atk * 100), roundi(st.parry * 1000)]
        ),
        800,
        216,
        21,
        PAPER,
        false,
        1
    )
    for i in db.skills.size():
        var m: Dictionary = db.skills[i]
        var x := 184. + (i % 3) * 416.
        var y := 280. + floori(i / 3.) * 255.
        if i % 3 == 0:
            txt("心法 · 内功" if i == 0 else "武学 · 剑法", x, y - 14, 28, GOLD, true)
        var rank := int(p.ranks.get(m.uid, 0))
        var chosen: bool = m.uid in [p.inner, p.sword]
        box(x, y, 401, 197, Color("34413d") if chosen else Color("1d3038"))
        box(x, y, 401, 197, GOLD if chosen else Color("49544f"), 1.5)
        txt(m.glyph, x + 300, y + 124, 152, Color("f5e8bb15"), true, 1)
        txt(m.name, x + 18, y + 42, 34, MILK, true)
        txt(Skills.NAMES[rank], x + 380, y + 39, 19, GOLD, false, 2)
        paragraph(m.note, x + 20, y + 77, 362, 17, MILK)
        txt(m.gain, x + 20, y + 133, 16, GOLD)
        btn("equip:" + m.uid, "已装备" if chosen else "装备", x + 17, y + 146, 160, 40, false, not chosen, 22)
        btn(
            "train:" + m.uid,
            "圆满" if rank == 3 else "修炼 · " + str(Skills.COSTS[rank]),
            x + 189,
            y + 146,
            194,
            40,
            true,
            rank < 3 and p.xp >= Skills.COSTS[rank],
            22
        )
    rows([["resume", "返回江湖", 210, true]], 770)


func conversation() -> void:
    var choices: Array = []
    var o := subject
    var p := game.data
    var message := speech
    if o.type == "npc":
        if message == "":
            message = o.words
        if o.key == "shop" and p.mercy == "carry":
            choices.append(["return", "物归原主", 178, true])
        for q: Dictionary in db.quests:
            var status: String = p.contracts.get(q.uid, "")
            if q.get("end", q.giver) == o.key and status == "active" and game.can_deliver(q):
                choices.append(["hand:" + q.uid, "交付 · " + q.name, 236, true])
            elif o.key == q.giver:
                if status == "":
                    choices.append(["accept:" + q.uid, "应下 · " + q.name, 234, true])
                elif status == "active":
                    choices.append(["guide:" + q.uid, "指路", 117, true])
                elif not speech:
                    message = q.done
        if o.key in ["inn", "doctor", "shop"]:
            choices.append(["buy", "回春散 · 15 钱", 198, false, p.coins >= 15])
        if o.key == "doctor":
            choices.append(["craft", "制药 · 两株草", 189, false, p.herbs >= 2])
        if o.key == "boat":
            choices.append(["ferry", "乘舟回镇", 175])
        if o.key == "master":
            choices.append(["challenge", "切磋剑法", 170, true])
    if o.type == "rest":
        message = "在此休整，气血与真气将会恢复。药草会再生，林间可能有劫匪重现。"
    if o.key == "inn" or o.type == "rest":
        choices.append(["rest", "歇到明早", 169])
        choices.append(["evening", "等到夜里", 169])
    if o.type == "relic" and o.uid not in p.found:
        if message == "":
            message = o.text
        if o.key == "relic0":
            choices.append(["relic:moon", "借月观镜", 172, true])
        elif o.key == "relic1":
            choices.append(["relic:return", "送还失主", 176, true])
            choices.append(["relic:take", "取走钱串", 178])
        else:
            for n in 3:
                choices.append(["relic:" + str(n + 1), ["低弦", "中弦", "高弦"][n], 137])
    choices.append(["resume", "告辞" if o.type == "npc" else "离开", 140])
    panel(188, 553, 1224, 289)
    txt(o.name, 243, 624, 44, GOLD, true)
    txt(o.get("role", game.area()), 545, 622, 18, PALE)
    txt("银钱   %d     ·     回春散   %d" % [p.coins, p.potions], 1351, 618, 18, PAPER, false, 2)
    paragraph(message, 246, 678, 1118, 22)
    rows(choices, 747)


func meter(x: float, y: float, w: float, h: float, amt: float, col: Color) -> void:
    var t := clampf(amt, 0, 1)
    box(x - 1, y - 1, w + 2, h + 2, Color("b1956066"))
    box(x, y, w, h, Color("07131ddd"))
    box(x, y, w * t, h, col)
    stroke(x, y, x + w * t, y, col.lightened(.32))


func radar() -> void:
    var c := Vector2(1449, 145)
    var p := game.pos()
    if paint_mode > 0:
        draw_texture_rect(SEAL, Rect2(c - Vector2.ONE * 111., Vector2.ONE * 222.), false, Color("13221ef3"))
        draw_arc(c, 94, -.41, 5.43, 98, Color("dfd4ae9e"), 1.86, true)
        draw_texture_rect(SWEEP, Rect2(c.x - 119., c.y + 108., 241., 83.), false, Color("122220dd"))
    else:
        draw_circle(c, 98, Color("101e26da"), true, -1, true)
        draw_arc(c, 98, 0, TAU, 100, GOLD, 1.55, true)
        draw_arc(c, 91, 0, TAU, 100, Color("cfb67a52"), 1, true)
    var bank := PackedVector2Array()
    var prev: Vector2
    for i in range(-18, 19):
        var v := p.y + 2 * i
        var q := Vector2(db.river(v), v) - p
        if q.length() < 30.:
            bank.append(c + q * 2.2)
        elif bank.size() > 1:
            draw_polyline(bank, Color("3c6875"), 23)
            bank.clear()
    if bank.size() > 1:
        draw_polyline(bank, Color("3c6875"), 23)
    for road: PackedVector2Array in db.paths:
        for j in range(1, road.size()):
            var a := road[j - 1] - p
            var b := road[j] - p
            var center := Geometry2D.get_closest_point_to_segment_uncapped(Vector2.ZERO, a, b)
            if center.length() > 40:
                continue
            var dir := a.direction_to(b)
            var max_len := sqrt(maxf(0, 1600 - center.length_squared()))
            var l := maxf(-max_len, (a - center).dot(dir))
            var r := minf(max_len, (b - center).dot(dir))
            if l < r:
                draw_line(
                    c + (center + l * dir) * 2.2, c + (center + r * dir) * 2.2, Color("aa9569"), 2.4, true
                )
    for o: Dictionary in db.interactives:
        var rel := db.at(o) - p
        if rel.length() > 39 or o.uid in game.data.found:
            continue
        var npc: bool = o.type == "npc"
        draw_circle(c + rel * 2.2, 3.1 if npc else 2.1, MILK if npc else JADE if o.type == "herb" else GOLD)
    for o: Dictionary in db.camps:
        var rel := db.at(o) - p
        if rel.length() < 39 and o.uid not in game.data.defeated:
            draw_circle(c + rel * 2.2, 5, Color("ff6b44"))
    draw_arrow(c, yaw, 10, JADE)
    txt("北", c.x, c.y - 78, 17, GOLD, false, 1)
    txt(game.area(), c.x, 282, 35, MILK, true, 1, true)
    txt(game.hour_label(), c.x, 310, 16, MILK, false, 1, true)


func enemy_meter(e: JYAgent) -> void:
    var attack := is_finite(e.impact_in())
    var warning: bool = e.impact_in() <= game.stats.parry and e.covers(fight.p.pos(), e.pos())
    var danger := Color("ff8a56") if attack and not warning else GOLD
    var tag := e.label
    var state := ""
    if e.enraged:
        tag += "  ·  狂澜"
    if e.state == "Broken":
        state = "破绽"
        danger = JADE
    elif attack:
        state = e.technique_name()
    elif e.guard:
        state = "架剑"
    var pivot := e.position + Vector3.UP * (2.32 if e.kind == 3 else 2.17)
    var pt := pointer(cam.unproject_position(pivot))
    var active := fight.target == e
    if active:
        if paint_mode > 0:
            draw_texture_rect(SWEEP, Rect2(486., -1., 660., 144.), false, Color("111d1bdd"))
        else:
            draw_texture_rect(wave, Rect2(474, 23, 652, 105), false)
        txt(tag, 800, 67, 34, MILK, true, 1)
        txt("%d / %d" % [e.hp, e.cap], 1022, 67, 16, PAPER, false, 2)
        txt(state, 578, 67, 19, danger)
        diamond(561, 88, 7, GOLD)
        diamond(1039, 88, 7, GOLD)
        meter(578, 81, 444, 10, health_tail, Color("f3d49d"))
        var hp_width := 444. * e.hp / float(e.cap)
        box(578, 81, hp_width, 10, Color("c3462a"))
        stroke(578, 81, 578 + hp_width, 81, Color("ff9165"), 1.35)
        if e.hp > 0:
            stroke(578 + hp_width, 80, 578 + hp_width, 92, MILK, 1.7)
        if e.state == "Broken":
            meter(590, 99, 420, 5, 1. - e.phase(), JADE)
        else:
            meter(590, 99, 420, 5, e.posture / 100., GOLD)
        for i in [1, 2, 3]:
            stroke(590 + 105 * i, 99, 590 + 105 * i, 104, DARK, 2.)
    if cam.is_position_behind(pivot) or not Rect2(72, 123, 1456, 633).has_point(pt):
        var diff := angle_difference(yaw, db.bearing(fight.p.pos(), e.pos()))
        var tip := Vector2(800, 450) + db.forward(diff) * Vector2(638, 287)
        if attack or active:
            draw_circle(tip, 21, Color("091823cc"))
            draw_arrow(tip, diff, 10, danger if attack else PAPER)
            if attack:
                txt(state, tip.x, tip.y + 49, 18, danger, false, 1, true)
        return
    if not active:
        if not attack:
            txt(e.label, pt.x, pt.y - 18, 18, PAPER, false, 1, true)
        meter(pt.x - 46, pt.y - 6, 92, 5, e.hp / float(e.cap), Color("dd5e39"))
        meter(pt.x - 46, pt.y + 3, 92, 3, e.posture / 100., GOLD)
    if attack:
        var percent := 1. - clampf(e.impact_in() / (e.wind_time + e.wind_delay()), 0., 1.)
        var pos := pt + Vector2(0, -43. if not active else -27.)
        var rad := 21. if warning else 17.
        draw_circle(pos, rad + 2., Color("361d1bdd"))
        draw_arc(pos, rad, -PI / 2, TAU * percent - PI / 2, 40, danger, 3.5, true)
        txt("守" if warning else "势", pos.x, pos.y + 8, 24, danger, true, 1)
    elif active:
        diamond(pt.x, pt.y - 5, 9, Color("31251ccc"))
        diamond(pt.x, pt.y - 5, 6, danger)
        diamond(pt.x, pt.y - 5, 2, DARK)


func battle_hud() -> void:
    var p := game.data
    var chase := fight.can_chase()
    var finish := fight.can_finish()
    var hero := fight.p
    var threat := false
    for e in fight.enemies:
        if not e.hp:
            continue
        enemy_meter(e)
        if e.impact_in() <= game.stats.parry and e.covers(hero.pos(), e.pos()):
            threat = true
    var blocked: bool = fight.target != null and fight.target.guard and not chase
    var prompts := []
    for action: String in SKILLS:
        prompts.append(Keys.prompt(action))
    var preparing := hero.charging and hero.charge > 0.
    var glyphs := ["追" if chase else "疾", "守", "蓄" if preparing else "斩" if finish else "破", "闪", "绝"]
    var actions := [
        hero.state.begins_with("Light") or hero.state == "Pursuit",
        hero.state in ["Parry", "Guard"],
        hero.state in ["Finisher", "Heavy"],
        hero.state == "Dodge",
        hero.state == "Ultimate"
    ]
    for i in SKILLS.size():
        var center := skill_center(i)
        var hovered := over_skill(hover_point, i)
        var ready: bool = not (
            (i == 4 and p.focus < 100)
            or (i == 2 and game.qi < 30 and not finish)
            or (i == 3 and (game.qi < game.stats.dash or fight.dodge_lock > 0))
            or (i == 1 and fight.guard_lock > 0)
        )
        var emphasis: bool = [chase, threat, finish or blocked, threat, p.focus >= 100][i]
        var col := JADE if ready and emphasis else GOLD if ready else Color("9ca3a4")
        var pressed: bool = actions[i]
        var progress := 1.
        if i == 2 and preparing:
            progress = hero.charge
            col = GOLD
        elif i == 0 and chase:
            progress = clampf(fight.opening / .96, 0., 1.)
        elif i == 2 and finish:
            progress = 1. - fight.target.phase()
        elif i == 4:
            progress = p.focus / 100.
        elif i == 3:
            progress = 1. - fight.dodge_lock / .53
        draw_circle(
            center,
            SKILL_RADIUS,
            Color("ac4829db") if pressed else Color("314b50f3") if hovered else Color("0d1c26e2")
        )
        if hovered:
            draw_circle(center, SKILL_RADIUS + 3., MILK, false, 1.6, true)
        if paint_mode > 0:
            draw_texture_rect(
                SEAL,
                Rect2(center - Vector2.ONE * 51., Vector2.ONE * 102.),
                false,
                Color("9b321ff5") if pressed else Color("1a2622f4")
            )
        else:
            draw_circle(center, 38, col.darkened(.38), false, 1., true)
        draw_arc(
            center,
            42,
            -PI / 2,
            -PI / 2 + TAU * progress,
            56,
            col,
            4.7 if preparing and i == 2 else 3. if emphasis else 1.5,
            true
        )
        if emphasis and ready:
            draw_circle(center, 46. + 1.2 * sin(clock * 12.), Color(col, .62), false, 1.45, true)
        txt(glyphs[i], center.x, center.y + 13, 39, MILK if pressed else col, true, 1)
        if options.aid:
            var cap := skill_keycap(i)
            draw_rect(cap, Color("263e48f5") if hovered else Color("0b1d28e0"))
            draw_rect(cap, MILK if hovered else Color(col, .67), false, 1.4)
            var pt := 21
            while (
                pt > 12
                and font.get_string_size(prompts[i], HORIZONTAL_ALIGNMENT_LEFT, -1, pt).x > cap.size.x - 7
            ):
                pt -= 1
            txt(
                prompts[i],
                center.x,
                cap.get_center().y + pt * .36,
                pt,
                JADE if emphasis and ready else MILK,
                false,
                1
            )
    if fight.streak > 1 or fight.flow_left > 0.:
        draw_texture_rect(
            SWEEP,
            Rect2(1321., 211. if fight.streak > 1 else 297., 284., 177. if fight.streak > 1 else 87.),
            false,
            Color("121e20c9")
        )
    if fight.streak > 1:
        var v := clampf(fight.streak_timer / 2.2, 0., 1.)
        txt(
            str(fight.streak),
            1448,
            295,
            61 + roundi(streak_beat * 11.),
            GOLD if fight.streak < 10 else Color("ff9564"),
            true,
            2,
            true
        )
        txt("连击", 1462, 292, 25, MILK, true, 0, true)
        stroke(1372, 308, 1514, 308, Color("31251c95"), 4.)
        stroke(1514 - 142 * v, 308, 1514, 308, GOLD, 2.)
    if fight.flow_left > 0.:
        txt(fight.flow_text, 1514, 354, 30, Color(GOLD, minf(1., fight.flow_left * 6)), true, 2, true)
    var callout := ""
    var tint := JADE
    if threat and hero.state not in ["Dodge", "Parry", "Ultimate", "Finisher"]:
        callout = "弹反  " + prompts[1] + "     ·     闪避  " + prompts[3]
        tint = GOLD
    elif preparing:
        callout = "蓄力    ·    松开出剑    ·    满势自动斩出"
        tint = GOLD
    elif finish:
        callout = "破绽    " + prompts[2] + "   一剑定川"
    elif chase:
        callout = fight.opening_kind + "    " + prompts[0] + "   追击"
    elif blocked:
        callout = "对手架剑    长按 " + prompts[2] + "  破势"
        tint = GOLD if game.qi >= 30 else PALE
    elif p.focus >= 100:
        callout = "剑意已满    " + prompts[4] + "   万剑归宗"
        tint = GOLD
    if not callout.is_empty() and options.aid and not fight.dying:
        if paint_mode > 0:
            draw_texture_rect(SWEEP, Rect2(536., 771., 413., 86.), false, Color("10201df8"))
        else:
            draw_texture_rect(wave, Rect2(513, 786, 470, 58), false)
        txt(callout, 748, 823, 21, tint, false, 1)


func bar_hud() -> void:
    var p := game.data
    if paint_mode > 0:
        draw_texture_rect(SWEEP, Rect2(-58., 4., 557., 176.), false, Color("182722d6"))
        draw_texture_rect(SEAL, Rect2(39., 38., 100., 100.), false, Color("a92d1c"))
        draw_arc(Vector2(89, 88), 40., -.13, 5.78, 58, Color("f2e9c894"), 1.2, true)
    else:
        draw_texture_rect(shadow, Rect2(-30, 21, 514, 150), false)
        draw_circle(Vector2(89, 88), 46, Color("772f22e9"))
        draw_circle(Vector2(89, 88), 40, GOLD, false, 1.4, true)
    txt("沈", 89, 105, 49, MILK, true, 1)
    txt("沈行舟", 151, 67, 33, MILK, true)
    txt("%d / %d" % [p.hp, game.stats.hp], 432, 65, 17, MILK, false, 2, true)
    meter(151, 84, 284, 10, p.hp / float(game.stats.hp), Color("de5342"))
    meter(151, 101, 247, 6, game.qi / 100., JADE)
    meter(151, 114, 247, 5, p.focus / 100., GOLD)
    txt(db.obj(p.inner).name + "   ·   " + db.obj(p.sword).name, 151, 147, 17, PAPER, false, 0, true)
    if not fight.is_active:
        radar()
    if not fight.is_active and not game.target.is_empty():
        var diff := angle_difference(yaw, db.bearing(game.pos(), db.at(game.target)))
        draw_texture_rect(wave, Rect2(622, 33, 356, 53), false)
        draw_arrow(Vector2(705, 60), diff, 9, GOLD)
        txt(
            game.target.name + "   %d 米" % ceili(game.pos().distance_to(db.at(game.target))),
            824,
            68,
            21,
            MILK,
            false,
            1
        )
    if options.aid:
        var help := (
            "%s 移动    %s 疾行    %s 轻功    右键拖动 视角"
            % [movement_keys(), Keys.caption("sprint"), Keys.caption("jump")]
        )
        var second := (
            "%s 舆图    %s 见闻    %s 修炼    %s 潜行    Esc 暂歇"
            % [Keys.caption("map"), Keys.caption("book"), Keys.caption("learn"), Keys.caption("sneak")]
        )
        if fight.p.on_roof:
            help = (
                "%s 走瓦    %s 疾行    %s 越脊    右键拖动 视角"
                % [movement_keys(), Keys.caption("sprint"), Keys.caption("jump")]
            )
            second = "踏瓦而行    ·    离开屋檐后仍可按 %s 借力" % Keys.caption("jump")
        elif fight.p.jump_count > 0:
            if fight.p.jump_count == 1:
                second = (
                    "再按 %s 借力    ·    按得越久跳得越高" % Keys.caption("jump")
                    if game.qi >= 12.
                    else "真气不足    ·    借力需十二点真气"
                )
            else:
                second = "按住 %s 滑翔    ·    松开落下" % Keys.caption("jump")
        elif game.area() in ["青溪镇", "长乐集"]:
            help = (
                "%s 移动    %s 疾行    %s 轻跳 · 第二下长按上房"
                % [movement_keys(), Keys.caption("sprint"), Keys.caption("jump")]
            )
        if fight.is_active:
            help = "%s 换敌     %s 回春散 ×%d" % [Keys.caption("cycle"), Keys.caption("use"), p.potions]
            second = (
                "试剑中    ·    Esc 可结束试剑" if sparring else "长按 %s 蓄力    ·    金色预警时弹反" % Keys.prompt("heavy")
            )
        if paint_mode > 0:
            draw_texture_rect(
                SWEEP, Rect2(-69., 760., 548. if fight.is_active else 632., 136.), false, Color("172521c9")
            )
        else:
            draw_texture_rect(shadow, Rect2(-15, 781, 631, 95), false)
        txt(help, 55, 818, 18, MILK, false, 0, true)
        if not fight.is_active and fight.p.jump_count == 2 and fight.p.vy > 0.:
            var held := clampf(fight.p.lift_time / JYAgent.LIFT_DURATION, 0., 1.)
            var colour := GOLD if held >= 1. else JADE
            txt("借力", 55, 852, 18, MILK, false, 0, true)
            meter(106, 840, 174, 7, held, colour)
            stroke(193, 837, 193, 850, MILK, 1.6)
            var hint := "松开收力" if fight.p.lifting else "按住 %s 滑翔" % Keys.caption("jump")
            if held >= 1.:
                hint = "已满    ·    按住滑翔"
            txt(hint, 298, 852, 18, MILK, false, 0, true)
        else:
            txt(second, 55, 852, 18, MILK, false, 0, true)
    if fight.is_active:
        battle_hud()
    elif fight.p.altitude < 1.5:
        for o: Dictionary in db.interactives:
            var dist := game.pos().distance_to(db.at(o))
            var person: bool = o.type == "npc"
            if dist > (17. if person else 8.) or o.uid in p.found:
                continue
            var where := db.point(db.at(o), 2.17 if person else 1.22)
            if cam.is_position_behind(where):
                continue
            var at := pointer(cam.unproject_position(where))
            if at.y < 153 and at.x < 467 or at.y < 322 and at.x > 1298:
                continue
            if o.type in ["lore", "tablet"] and dist > 3.1:
                continue
            if not subject.is_empty() and o.uid == subject.uid and not person:
                continue
            txt(
                o.name,
                at.x,
                at.y,
                25 if person else 17,
                MILK if person else JADE if o.type == "herb" else GOLD,
                person,
                1,
                true
            )
        if not subject.is_empty():
            draw_texture_rect(wave, Rect2(569, 693, 462, 64), false)
            var act: String = {
                "collectible": "拾取",
                "npc": "交谈",
                "chest": "开启",
                "herb": "采集",
                "tablet": "参悟",
                "box": "拾取",
                "lore": "阅读",
                "fish": "垂钓",
                "rest": "歇脚",
                "relic": "查看"
            }[subject.type]
            txt(
                Keys.caption("interact") + "     " + act + "   ·   " + subject.name,
                800,
                734,
                23,
                MILK,
                false,
                1
            )
    for popup: Dictionary in popups:
        var t: float = popup.t
        var loc: Vector3 = popup.where
        if cam.is_position_behind(loc):
            continue
        var pt := pointer(cam.unproject_position(loc))
        var decay := 1. - smoothstep(.31, .754, t)
        var defended: bool = popup.k == "guard"
        var big: bool = popup.k == "critical"
        var hurt: bool = popup.k == "wound"
        var dir := 1. if hurt or popup.lane == 1 else -1.
        pt.x = clampf(pt.x + dir * (78. + 49. * (1. - exp(-t * 4.))), 85., 1520.)
        pt.y = maxf(pt.y - 27. - 74. * (1. - exp(-t * 4.)) + 24. * t * t, 144.)
        var ink_color := Color("151d1e") if not hurt else Color("5c1511")
        var text_color := Color("ff7862") if hurt else JADE if defended else GOLD if big else MILK
        var n := (35 if big else 26 if defended else 30) + roundi(12. * (1. - smoothstep(.013, .21, t)))
        var label := ("挡 " if defended else "−" if hurt else "") + str(popup.n)
        var width := float(n) * (.64 * label.length() + 1.39)
        draw_texture_rect(
            SWEEP,
            Rect2(pt.x - width * .57, pt.y - n * .99, width * 1.16, n * 1.37),
            false,
            Color(ink_color, .87 * decay)
        )
        txt(label, pt.x, pt.y, n, Color(text_color, decay), true, 1, true)
    if red_fade > 0:
        box(-800, -800, 3200, 2600, Color(.7, .06, .02, red_fade * .44))


func _draw() -> void:
    if not layer_enabled or (mode == "play" and scenery_only and fight and not fight.is_active):
        return
    controls.clear()
    scale_factor = minf(size.x / 1600., size.y / 900.)
    origin = (size - Vector2(1600, 900) * scale_factor) / 2
    draw_set_transform(origin, 0, Vector2.ONE * scale_factor)
    if mode in ["pause", "map", "book", "learn", "settings", "choice", "confirm", "binding", "spar"]:
        box(-800, -700, 3200, 2400, Color("07121ce6"))
    match mode:
        "title":
            title_screen()
        "play":
            bar_hud()
        "pause", "settings":
            status_panel()
        "spar":
            spar_picker()
        "map":
            atlas()
        "book":
            journal()
        "learn":
            manuals()
        "look":
            look_screen()
        "talk":
            conversation()
        "fish":
            panel(1083, 617, 429, 222)
            txt("静候鱼讯", 1298, 680, 38, GOLD, true, 1)
            txt(
                (
                    "水面很静，等浮标下沉…"
                    if fish_timer < 0
                    else "鱼咬钩了！按 " + Keys.caption("interact") + " 提竿" if fish_timer < 1.65 else "鱼儿溜走了"
                ),
                1298,
                729,
                20,
                MILK,
                false,
                1
            )
            btn("pull", "提竿", 1136, 761, 154, 47, true)
            btn("resume", "收竿", 1304, 761, 154, 47)
        "binding":
            bindings()
        "saves":
            save_screen()
        "loading":
            box(-800, -700, 3200, 2400, DARK)
            txt("剑隐千山", 800, 440, 92, GOLD, true, 1)
            txt("正 在 入 境", 800, 516, 21, MILK, false, 1)
    if remain > 0.:
        if mode == "play" and fight.is_active:
            txt(text, 800, 161, 20, MILK, false, 1, true)
        else:
            draw_texture_rect(wave, Rect2(330, 143, 940, 62), false)
            txt(text, 800, 182, 22, GOLD, false, 1)
    if fps_info != "":
        txt(fps_info, 800, 886, 15, MILK, false, 1, true)


func movement_keys() -> String:
    return Keys.caption("north") + Keys.caption("west") + Keys.caption("south") + Keys.caption("east")


func bindings() -> void:
    panel(186, 48, 1228, 807)
    header("键位设置", "选中动作后按下新键    ·    重复键位会互换    ·    Esc 取消")
    var actions := Keys.CAPTIONS.keys()
    for i in actions.size():
        var action: String = actions[i]
        var x := 255. + (i % 3) * 366
        var y := 251. + floori(i / 3.) * 66
        txt(Keys.CAPTIONS[action], x, y + 32, 20, PAPER)
        btn(
            "assign:" + action,
            "请按键" if listen == action else Keys.caption(action),
            x + 132,
            y,
            177,
            46,
            listen == action,
            true,
            21
        )
    var side := "战斗中左键连击，右键格挡，鼠标侧键 4 闪避、侧键 5 重击"
    if Keys.combat_e():
        side += "，E 也可重击"
    txt(side, 800, 726, 18, JADE, false, 1)
    rows([["defaults", "恢复默认", 185], ["settingsback", "返回", 142, true]], 756)
