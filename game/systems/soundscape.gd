class_name JYSoundscape
extends RefCounted
## One map, shared by both visual profiles. Distances stay in world metres.
const BANK = preload("res://data/catalog.tres")
const SCORE_NAMES := {
    "valley": "青溪行", "bamboo": "竹间客", "highlands": "月照寒江", "encounter": "剑起风雷", "summit": "问雪听锋"
}


static func night(hour: float) -> float:
    return smoothstep(4.65, 6.78, absf(12. - hour))


static func snow(p: Vector2) -> float:
    return smoothstep(22., 51., p.x) * smoothstep(76., 105., -p.y)


static func location(p: Vector2, id: String, near: float, far: float) -> float:
    return 1. - smoothstep(near, far, p.distance_to(BANK.at(BANK.obj(id))))


static func river_distance(p: Vector2) -> float:
    var river := maxf(0., absf(p.x - BANK.river(p.y)) - 6.92)
    var lake := maxf(0., Vector2((p.x - 128.) * .86, p.y - 143.).length() - 16.)
    return minf(river, lake)


static func score(p: Vector2, hour: float, enemy: String) -> String:
    if not enemy.is_empty():
        return "summit" if enemy == "master" else "encounter"
    if night(hour) > .53 or snow(p) > .49 or p.y < -89. or location(p, "place.canyue", 20., 26.) > .5:
        return "highlands"
    if p.x < -49. or p.y > 75. or (p.x > 65. and p.y < -9.):
        return "bamboo"
    return "valley"


static func steps(p: Vector2, on_roof: bool, y: float) -> String:
    if on_roof:
        return "tile"
    for z: float in BANK.BRIDGES:
        if absf(p.y - z) < 2.58 and absf(p.x - BANK.river(z)) <= 12.75:
            return "wood"
    if y < BANK.WATER + .097:
        return "water"
    if snow(p) > .51:
        return "snow"
    for place in [
        "place.qingxi", "place.changle", "place.baiyun", "place.chixia", "place.canyue", "place.fengling"
    ]:
        var site := BANK.obj(place)
        if not site.is_empty() and BANK.at(site).distance_to(p) < site.r + 1.:
            return "step"
    return "soil"


static func weather(p: Vector2, hour: float, lift: float, flight: bool) -> Dictionary:
    var frosty := snow(p)
    var brook := maxf(1. - smoothstep(.1, 13.5, river_distance(p)), location(p, "place.xuanquan", 5., 26.))
    var evening := night(hour)
    var air := smoothstep(.37, 7.6, lift)
    return {
        "brook": brook * (.74 - .34 * air),
        "breeze": (.224 + .165 * location(p, "place.tingzhu", 9., 36.) + .236 * air) * (1. - .46 * frosty),
        "crickets": (.41 - .21 * air) * evening * (1. - frosty),
        "summit_wind": frosty * (.347 + .13 * air),
        "gliding": .53 if flight else air * .164
    }
