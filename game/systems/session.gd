class_name JYSession
extends RefCounted
## All world state belongs to this individual run, including optional errands.
signal changed
signal notice(message: String)
var DB: JYCatalog = preload("res://data/catalog.tres")
const Skills = preload("res://systems/skills.gd")
var data: Dictionary
var stats: Dictionary
var notes := ""
var qi: float:
    get:
        return float(data.get("qi", 100.))
    set(value):
        data.qi = clampf(value, 0, 100)
var region: Dictionary
var heal_timer := 0.0
var target: Dictionary = {}


func _init(state: Dictionary) -> void:
    DB.prepare()
    data = state
    stats = Skills.stats(data)
    region = DB.closest(pos(), DB.places)
    update_target()


func pos() -> Vector2:
    return Vector2(data.x, data.z)


func move(p: Vector2, yaw: float) -> void:
    data.x = p.x
    data.z = p.y
    data.yaw = yaw


func hour_label() -> String:
    return "第 %d 日   %02d:%02d" % [data.day, int(data.hour), int(fposmod(data.hour, 1.0) * 60)]


func area() -> String:
    var p := pos()
    if p.distance_to(DB.at(region)) < float(region.r) + 9:
        return region.name
    if DB.height(p) < .18:
        return "青溪水道"
    if p.x > 22 and p.y < -90:
        return "北岭雪道"
    if p.x < -50 and p.y > 62:
        return "十里桃林"
    if p.x < -50 and p.y < 31:
        return "西山竹海"
    return "东郊野径" if p.x > 35 else "青溪古道"


func update(dt: float, busy: bool) -> void:
    data.hour += dt / 50.0
    if data.hour >= 24.0:
        data.hour -= 24.0
        data.day += 1
    if not busy and data.hp < stats.hp:
        heal_timer += dt
        if heal_timer >= 2.5:
            heal_timer = 0
            data.hp += 1
    region = DB.closest(pos(), DB.places)
    if DB.at(region).distance_to(pos()) < region.r + 1 and region.uid not in data.visited:
        data.visited.append(region.uid)
        data.xp += 18
        notice.emit("初至 " + region.name + "   ·   修为 +18")
        changed.emit()
    if not target.is_empty() and DB.at(target).distance_to(pos()) < 4.3:
        if data.track.has("x") or str(data.track.get("id", "")).begins_with("place."):
            track({})


func nearby() -> Dictionary:
    var closest: Dictionary = {}
    var best := 4.0
    var p := pos()
    for o: Dictionary in DB.interactives:
        if o.uid in data.found:
            continue
        var d := p.distance_to(DB.at(o))
        if d < best and d < (3.78 if o.type == "npc" else 3.1):
            closest = o
            best = d
    return closest


func can_deliver(q: Dictionary) -> bool:
    if q.has("requires"):
        return q.requires in data.found
    match q.id:
        "herbs":
            return data.herbs >= 3
        "wine":
            return data.fish > 0
        "case":
            return "object.box0" in data.found
        "runes":
            for o: Dictionary in DB.objects:
                if o.type == "tablet" and not o.uid in data.found:
                    return false
            return true
        "letter":
            return true
    return false


func goal(q: Dictionary) -> Dictionary:
    if not data.contracts.has(q.uid):
        return DB.obj(q.giver)
    if can_deliver(q):
        return DB.obj(q.get("end", q.giver))
    if q.has("requires"):
        return DB.obj(q.requires)
    var kind: String = {"herbs": "herb", "runes": "tablet", "case": "box", "wine": "fish"}.get(q.id, "")
    var list: Array = []
    for o: Dictionary in DB.objects:
        if o.type == kind and o.uid not in data.found:
            list.append(o)
    if list.is_empty() and kind == "herb":
        var spots := DB.objects.filter(func(item: Dictionary) -> bool: return item.type == "rest")
        var stop := DB.closest(pos(), spots).duplicate()
        if not stop.is_empty():
            stop.name = "歇脚再采药"
        return stop
    return DB.closest(pos(), list)


func update_target() -> void:
    target = {}
    if data.track.has("id"):
        var item := DB.obj(data.track.id)
        if data.track.id.begins_with("quest."):
            target = goal(item)
        else:
            target = item
    elif data.track.has("x"):
        target = {"name": "自定路标", "x": data.track.x, "z": data.track.z}


func track(mark: Dictionary) -> void:
    data.track = mark
    update_target()
    changed.emit()


func accept(q: Dictionary) -> void:
    if not data.contracts.has(q.uid):
        data.contracts[q.uid] = "active"
        track({"id": q.uid})
        notice.emit(q.ask)


func deliver(q: Dictionary, npc: Dictionary) -> String:
    if data.contracts.get(q.uid, "") != "active" or q.get("end", q.giver) != npc.key or not can_deliver(q):
        return "尚未完成"
    if q.id == "herbs":
        data.herbs -= 3
        data.potions += 2
    if q.id == "wine":
        data.fish -= 1
        data.potions += 1
    data.contracts[q.uid] = "done"
    data.xp += q.xp
    data.coins += q.money
    data.repute += 3
    if data.track.get("id", "") == q.uid:
        data.track = {}
    update_target()
    changed.emit()
    return q.done + "   修为 +%d  银钱 +%d" % [q.xp, q.money]


func collect(o: Dictionary) -> String:
    if o.uid in data.found:
        return ""
    var msg: String = o.get("text", "")
    match o.type:
        "herb":
            data.herbs += 1
            data.xp += 6
            msg = "碧心草 +1    修为 +6"
        "chest":
            data.coins += 26
            data.potions += 1
            data.xp += 36
            msg = "银钱 +26    回春散 +1    修为 +36"
        "tablet":
            data.xp += 80
            msg += "    修为 +80"
        "collectible":
            msg = "获得 " + o.name
            data.xp += int(o.get("xp", 0))
        "box":
            msg = "找到镖局漆盒，可以拿去长乐集问问何九。"
        "lore":
            data.xp += 12
        _:
            return ""
    data.found.append(o.uid)
    if data.track.get("id", "") == o.uid:
        data.track = {}
    update_target()
    changed.emit()
    return msg


func relic(o: Dictionary, choice: String) -> String:
    if o.uid in data.found:
        return ""
    var msg := ""
    match o.key:
        "relic0":
            if data.hour >= 6 and data.hour < 18:
                return "镜面一片灰白。入夜再试，也许能看见旧人的剑影。"
            data.moonArt = true
            data.xp += 135
            stats = Skills.stats(data)
            msg = "月光穿过镜裂，拼出半式剑招。悟得「月下回锋」，弹反多得 10 点剑意。修为 +135"
        "relic1":
            if choice == "take":
                data.mercy = "take"
                data.coins += 72
                data.repute = maxi(0, data.repute - 1)
                msg = "你取走钱串，留下木牌。银钱 +72"
            else:
                data.mercy = "carry"
                data.track = {"id": "npc.shop"}
                msg = "行李收妥了。去长乐集找何九吧。"
        "relic2":
            notes += choice
            if notes.length() < 3:
                return "林中回响   " + notes.replace("1", "低  ").replace("2", "中  ").replace("3", "高  ")
            var success := notes == "132"
            notes = ""
            if not success:
                return "琴音断了。「流水先低，山岚次高，月落居中」。"
            data.melody = true
            data.xp += 125
            msg = "白鹤应声而起。你悟得「鹤凌空」，可三段腾空。修为 +125"
    data.found.append(o.uid)
    update_target()
    changed.emit()
    return msg


func rest(evening: bool) -> void:
    if not evening or data.hour >= 20:
        data.day += 1
    data.hour = 20.0 if evening else 8.0
    data.spawn = region.uid
    data.found = data.found.filter(func(key: String) -> bool: return not key.begins_with("object.herb"))
    data.defeated.clear()
    data.hp = stats.hp
    qi = 100
    update_target()
    changed.emit()
    notice.emit("灯火初明，夜色已至" if evening else "天光初照，气血与真气已恢复")


func transact(action: String) -> String:
    var msg := ""
    match action:
        "return":
            if data.mercy != "carry":
                return ""
            data.mercy = "return"
            data.xp += 95
            data.coins += 25
            data.repute += 4
            if data.track.get("id", "") == "npc.shop":
                data.track = {}
            msg = "物归原主，何记欠你一份人情。声望 +4    修为 +95    银钱 +25"
        "buy", "craft":
            if action == "buy":
                if data.coins < 15:
                    return "银钱不足"
                data.coins -= 15
            else:
                if data.herbs < 2:
                    return "需要两株碧心草"
                data.herbs -= 2
            data.potions += 1
            msg = "回春散已放进行囊。你现有 %d 瓶。" % data.potions
        "use":
            if data.hp >= stats.hp:
                return "气血充足"
            if data.potions <= 0:
                return "回春散用尽了，可到药铺购买。"
            data.hp = mini(stats.hp, data.hp + 60)
            data.potions -= 1
            msg = "服下回春散    气血恢复"
        "fish":
            data.fish += 1
            data.xp += 14
            msg = "银鳞鱼 +1    修为 +14"
    update_target()
    changed.emit()
    return msg
