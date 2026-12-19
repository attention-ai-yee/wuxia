class_name JYSave
extends RefCounted

var DB: JYCatalog = preload("res://data/catalog.tres")
const Skills = preload("res://systems/skills.gd")
const SCHEMA := 2
# Keep existing filenames. Subsequent journeys never recycle an occupied slot.
const FIRST_SLOTS := ["journey", "second", "third"]
const SAVE_ENDINGS := [".json", ".json.bak", ".json.damaged", ".json.tmp"]
const INT_FIELDS := [
    "day", "xp", "coins", "potions", "herbs", "fish", "repute", "best", "duels", "wins", "focus", "hp"
]
const BOOL_FIELDS := ["moonArt", "melody", "started"]
var directory: String
var error := ""
var recovered := false
var warnings: Array[String] = []


func _init(folder := "user://saves") -> void:
    DB.prepare()
    directory = folder
    DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(directory))


func fresh() -> Dictionary:
    return {
        "schema_version": SCHEMA,
        "content_version": "qingxi-2",
        "started": true,
        "x": -10.0,
        "z": 52.0,
        "yaw": 0.0,
        "hour": 9.4,
        "day": 1,
        "visited": ["place.qingxi"],
        "spawn": "place.qingxi",
        "track": {},
        "found": [],
        "known": [],
        "contracts": {},
        "defeated": [],
        "inner": "inner.changchun",
        "sword": "sword.liuyun",
        "ranks": {},
        "hp": 150,
        "focus": 0,
        "best": 0,
        "duels": 0,
        "wins": 0,
        "xp": 0,
        "coins": 22,
        "potions": 3,
        "herbs": 0,
        "fish": 0,
        "repute": 0,
        "moonArt": false,
        "melody": false,
        "mercy": "",
        "qi": 100.
    }


func valid_number(v: Variant) -> bool:
    return (v is int or v is float) and is_finite(float(v))


func parse_text(text: String) -> Variant:
    var parser := JSON.new()
    if parser.parse(text) == OK:
        return parser.data
    return null


func decode(text: String) -> Dictionary:
    error = ""
    warnings.clear()
    var raw: Variant = parse_text(text.trim_prefix("\ufeff"))
    if not raw is Dictionary:
        return failed("存档不是完整的 JSON 对象")
    var r: Dictionary = raw
    if r.has("schema_version") and r.schema_version != SCHEMA:
        return failed("此存档的版本暂不支持，原文件已保留")
    if not r.has("schema_version"):
        return failed("缺少存档版本")
    if not (r.has("inner") and r.has("sword") and r.has("visited")):
        return failed("档案缺少必要的角色信息")
    var out := fresh()
    for name in INT_FIELDS:
        if r.has(name):
            if not valid_number(r[name]):
                return failed("数值异常 · " + name)
            out[name] = clampi(int(r[name]), 0, 100000000)
    for name in BOOL_FIELDS:
        if r.has(name) and r[name] is bool:
            out[name] = r[name]
    for name in ["x", "z", "yaw", "hour"]:
        if r.has(name):
            if not valid_number(r[name]):
                return failed("坐标或时间异常")
            out[name] = float(r[name])
    if valid_number(r.get("roof_y")) and absf(r.roof_y) < 150.:
        out["roof_y"] = float(r.roof_y)
    if absf(out.x) > DB.LIMIT or absf(out.z) > DB.LIMIT:
        out.erase("roof_y")
        warnings.append("位置越界，转移到青溪镇")
        out.x = -10.0
        out.z = 52.0
    out.hour = fposmod(out.hour, 24)
    out.day = maxi(out.day, 1)
    if valid_number(r.get("qi")):
        out.qi = clampf(float(r.qi), 0., 100.)
    if out.hp <= 0:
        return failed("档案中的角色尚未复苏")
    out.focus = mini(out.focus, 100)
    if r.get("mercy", "") in ["", "take", "carry", "return"]:
        out.mercy = r.get("mercy", "")
    for name in ["visited", "found", "known", "defeated"]:
        var group: String = {"visited": "place.", "found": "object.", "known": "npc.", "defeated": "camp."}[name]
        if not r.has(name):
            continue
        if not r[name] is Array:
            return failed("项目列表异常 · " + name)
        for entry in r[name]:
            var id := resolve(entry)
            if id.begins_with(group):
                if id not in out[name]:
                    out[name].append(id)
            else:
                warnings.append("忽略未知记录 " + str(entry).left(45))
    var spawn := resolve(r.get("spawn", "place.qingxi"))
    if spawn.begins_with("place."):
        out.spawn = spawn
    if r.get("contracts", {}) is Dictionary:
        for key in r.get("contracts", {}):
            var id := resolve(key)
            if id.begins_with("quest.") and r.contracts[key] in ["active", "done"]:
                out.contracts[id] = r.contracts[key]
            else:
                warnings.append("未知委托 " + str(key).left(40))
    var marker: Variant = r.get("track")
    if marker is Dictionary:
        if marker.has("id"):
            var id := resolve(marker.id)
            if id != "":
                out.track = {"id": id}
        elif valid_number(marker.get("x")) and valid_number(marker.get("z")):
            out.track = {"x": clampf(marker.x, -182, 182), "z": clampf(marker.z, -182, 182)}
    for kind in ["sword", "inner"]:
        var skill_id := resolve(r[kind])
        if not skill_id.begins_with(kind + "."):
            return failed("找不到已装备的武学")
        out[kind] = skill_id
    if not r.get("ranks", {}) is Dictionary:
        return failed("缺少武学等级")
    for key in r.get("ranks", {}):
        if resolve(key) != "" and valid_number(r.ranks[key]):
            out.ranks[key] = clampi(int(r.ranks[key]), 0, 3)
    var cap: int = Skills.stats(out).hp
    out.hp = clampi(out.hp if r.has("hp") else cap, 1, cap)
    return out


func resolve(value: Variant) -> String:
    var id := str(value)
    if DB.lookup.has(id):
        return id
    return ""


func failed(reason: String) -> Dictionary:
    error = reason
    return {}


static func slot_id(number: int) -> String:
    if number < 1:
        return ""
    return FIRST_SLOTS[number - 1] if number <= FIRST_SLOTS.size() else "journey_" + str(number)


static func slot_number(slot: String) -> int:
    var fixed := FIRST_SLOTS.find(slot)
    if fixed >= 0:
        return fixed + 1
    if not slot.begins_with("journey_"):
        return 0
    var suffix := slot.trim_prefix("journey_")
    if not suffix.is_valid_int():
        return 0
    var number := suffix.to_int()
    return number if number > FIRST_SLOTS.size() and str(number) == suffix else 0


func slots() -> Array[String]:
    var result: Array[String] = []
    var dir := DirAccess.open(directory)
    if dir == null:
        return result
    for entry in dir.get_files():
        var slot := entry.get_slice(".", 0)
        if slot_number(slot) > 0 and entry.substr(slot.length()) in SAVE_ENDINGS and slot not in result:
            result.append(slot)
    return result


func create_journey(data: Dictionary) -> String:
    # Freshly check the files at click time. Even a backup with a missing
    # primary, or an unreadable save, owns its place in the list.
    var dir := DirAccess.open(directory)
    if not dir:
        error = "无法打开存档目录"
        return ""
    var number := 1
    while true:
        var slot := slot_id(number)
        var occupied := false
        for suffix in SAVE_ENDINGS:
            if dir.file_exists(slot + suffix) or dir.dir_exists(slot + suffix):
                occupied = true
                break
        if not occupied:
            return slot if store(slot, data) else ""
        number += 1
    return ""


func filename(slot: String) -> String:
    return directory.path_join(slot.validate_filename() + ".json")


func read_text(path: String) -> String:
    var f := FileAccess.open(path, FileAccess.READ)
    if f == null or f.get_length() > 2097152:
        return ""
    return f.get_as_text()


func read(slot: String) -> Dictionary:
    recovered = false
    error = ""
    var path := filename(slot)
    if not FileAccess.file_exists(path) and not FileAccess.file_exists(path + ".bak"):
        return {}
    var txt := read_text(path)
    var d := decode(txt)
    if d.is_empty() and not error.contains("版本") and FileAccess.file_exists(path + ".bak"):
        d = decode(read_text(path + ".bak"))
        recovered = not d.is_empty()
    return d


func store(slot: String, data: Dictionary) -> bool:
    var encoded := JSON.stringify(data, "\t")
    if decode(encoded).is_empty():
        return false
    var path := filename(slot)
    if FileAccess.file_exists(path):
        var raw: Variant = parse_text(read_text(path))
        if raw is Dictionary and raw.get("schema_version", SCHEMA) != SCHEMA:
            error = "已保留其他版本的存档"
            return false
    return atomic(path, encoded)


func atomic(path: String, text: String) -> bool:
    var tmp := path + ".tmp"
    var f := FileAccess.open(tmp, FileAccess.WRITE)
    if not f:
        error = "无法写入 " + path
        return false
    f.store_string(text)
    f.flush()
    f.close()
    if read_text(tmp) != text or not parse_text(read_text(tmp)) is Dictionary:
        error = "临时档案校验失败"
        return false
    var dir := DirAccess.open(path.get_base_dir())
    var base := path.get_file()
    if dir.file_exists(base):
        var previous := read_text(path)
        var valid: bool = parse_text(previous) is Dictionary
        if base != "settings.json":
            valid = not decode(previous).is_empty()
        var suffix := ".bak" if valid else ".damaged"
        if dir.file_exists(base + suffix):
            dir.remove(base + suffix)
        if dir.rename(base, base + suffix) != OK:
            error = "无法备份旧档"
            return false
    if dir.rename(base + ".tmp", base) != OK:
        if dir.file_exists(base + ".bak"):
            dir.copy(base + ".bak", base)
        error = "替换存档失败"
        return false
    error = ""
    return true


func options() -> Dictionary:
    var result: Dictionary = {
        "volume": .44,
        "music": .84,
        "effects": .92,
        "ambience": .73,
        "quality": 2,
        "shake": true,
        "aid": true,
        "slot": "journey"
    }
    var r: Variant = parse_text(read_text(filename("settings")))
    if not r is Dictionary:
        return result
    for layer in ["volume", "music", "ambience", "effects"]:
        if valid_number(r.get(layer)):
            result[layer] = clampf(r[layer], 0., 1.)
    if valid_number(r.get("palette")):
        result["palette"] = clampi(int(r.palette), 0, 2)
    if valid_number(r.get("quality")):
        result.quality = clampi(int(r.quality), 0, 2)
    for key in ["shake", "aid"]:
        if r.get(key) is bool:
            result[key] = r[key]
    if r.get("keys") is Dictionary:
        result["keys"] = r["keys"]
    if r.get("slot") is String and slot_number(r.slot) > 0:
        result.slot = r.slot
    return result
