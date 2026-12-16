class_name JYSkills
extends RefCounted
static var DB: JYCatalog = preload("res://data/catalog.tres")
const COSTS := [60, 130, 240]
const NAMES := ["初窥", "小成", "大成", "圆满"]


static func stats(s: Dictionary) -> Dictionary:
    var inner: String = s.inner
    var sword: String = s.sword
    var a := int(s.ranks.get(inner, 0))
    var b := int(s.ranks.get(sword, 0))
    var life := inner == "inner.changchun"
    var air := inner == "inner.lingxu"
    var fire := inner == "inner.chiyang"
    var cloud := sword == "sword.liuyun"
    var rain := sword == "sword.tingyu"
    var rock := sword == "sword.duanyue"
    return {
        "hp": 150 + 12 * a if life else 120,
        "regen": 32 + 4 * a if air else 19,
        "atk": (1.15 + .05 * a if fire else 1.0) * (1 + .06 * b),
        "speed": 1.18 + .03 * b if cloud else 1.0,
        "heal": 2 if life else 0,
        "dash": 15 if air else 24,
        "parry": .35 if rain else .217,
        "counter": 28 + 8 * b if rain else 12,
        "heavy": 1.4 if rock else 1.0,
        "extra": 6 * b if rock else 0,
        "break": 85 if rock else 60,
        "focus": (12 if fire else 0) + (10 if s.moonArt else 0),
        "cloud": cloud
    }


static func equip(s: Dictionary, id: String, upgrade := false) -> bool:
    if not DB.lookup.has(id) or not DB.lookup[id].has("legacy_pair"):
        return false
    var old: int = stats(s).hp
    if upgrade:
        var rank := int(s.ranks.get(id, 0))
        if rank >= 3 or s.xp < COSTS[rank]:
            return false
        s.xp -= COSTS[rank]
        s.ranks[id] = rank + 1
    s["inner" if id.begins_with("inner.") else "sword"] = id
    var cap: int = stats(s).hp
    s.hp = clampi(s.hp + cap - old, 1, cap)
    return true
