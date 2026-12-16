class_name JYCatalog
extends Resource
## Static content. All dynamic changes belong to a session.
@export var places: Array
@export var skills: Array
@export var npcs: Array
@export var quests: Array
@export var objects: Array
@export var camps: Array
@export var houses: Array
@export var roads_xz: Array
const BRIDGES := [-72.0, 25.0, 108.0]
const WATER := 0.13
const LIMIT := 182.0
const SPAWN := Vector2(-10, 52)
var lookup: Dictionary = {}
var interactives: Array = []
var legacy: Dictionary = {}
var by_index: Dictionary = {}
var skill_index: Dictionary = {}
var paths: Array = []


func prepare() -> void:
    if not lookup.is_empty():
        return
    interactives = npcs + objects
    for group: Array in [places, skills, interactives, quests, camps]:
        for o: Dictionary in group:
            assert(not lookup.has(o.uid))
            lookup[o.uid] = o
            if o.has("key"):
                legacy[o.key] = o.uid
            if o.has("id"):
                legacy[o.id] = o.uid
            if o.has("legacy_index"):
                by_index[int(o.legacy_index)] = o.uid
            if o.has("legacy_pair"):
                skill_index[Vector2i(o.legacy_pair[0], o.legacy_pair[1])] = o.uid
    for road: Array in roads_xz:
        var points := PackedVector2Array()
        for pair: Array in road:
            points.append(Vector2(pair[0], pair[1]))
        paths.append(points)


func at(o: Dictionary) -> Vector2:
    return Vector2(o.x, o.z)


func obj(key: String) -> Dictionary:
    return lookup.get(legacy.get(key, key), {})


func closest(p: Vector2, items: Array) -> Dictionary:
    var best: Dictionary = {}
    var d := INF
    for item: Dictionary in items:
        var dd := at(item).distance_squared_to(p)
        if dd < d:
            d = dd
            best = item
    return best


func river(z: float) -> float:
    return 24.0 + 6.0 * sin(z * .042)


func terrain(x: float, z: float) -> float:
    var h := (
        3.66
        + 1.14 * sin(x * .061 + z * .021)
        + 1.29 * cos(z * .075)
        + .57 * sin(x * .143 - z * .059)
        + .22 * cos(x * .214 + z * .129)
    )
    h += (
        smoothstep(30.0, 135.0, -z) * (10 + 17 * smoothstep(-6, 72, x))
        + 6 * smoothstep(107, 146, x) * smoothstep(-29, 34, -z)
        + 4 * smoothstep(115, 153, -x)
    )
    h += smoothstep(158, 193, maxf(absf(x), absf(z))) * 33
    for o: Dictionary in places:
        var d := Vector2(x - o.x, z - o.z).length()
        if d < o.r + 24:
            h = lerpf(o.h, h, smoothstep(o.r, o.r + 24, d))
    var shore := absf(x - river(z))
    if shore < 17:
        h = lerpf(-.9, h, smoothstep(5.8, 17, shore))
    var lake := Vector2((x - 128) * .86, z - 143).length()
    if lake < 23:
        h = lerpf(-1, h, smoothstep(13, 23, lake))
    return h


func height(p: Vector2) -> float:
    for z: float in BRIDGES:
        if absf(p.y - z) > 2.53:
            continue
        var x := river(z)
        var u := (p.x - x) / 12.65
        if absf(u) < 1.0:
            return (
                lerpf(terrain(x - 12.65, z), terrain(x + 12.65, z), (u + 1) * .5) + .105 + 1.54 * (1 - u * u)
            )
    return maxf(WATER, terrain(p.x, p.y))


func point(p: Vector2, offset := 0.0) -> Vector3:
    return Vector3(p.x, height(p) + offset, p.y)


func xz(p: Vector3) -> Vector2:
    return Vector2(p.x, p.z)


func bearing(a: Vector2, b: Vector2) -> float:
    return atan2(b.x - a.x, a.y - b.y)


func forward(yaw: float) -> Vector2:
    return Vector2(sin(yaw), -cos(yaw))
