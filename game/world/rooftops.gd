class_name JYRoofs
extends RefCounted
## Walkable tile surfaces in model space. Build once per shared GLB mesh.
## No ray query is needed during _ready, so a saved perch can be restored
## before the physics server has registered the street colliders.
const NONE := -INF
const CELL := .55
var entries: Array[Dictionary] = []
var sheets: Dictionary = {}


func register(root: Node3D, pattern: String, footprint := Rect2()) -> void:
    for part: MeshInstance3D in root.find_children(pattern, "MeshInstance3D", true, false):
        var mesh := part.mesh
        if not mesh or mesh.get_surface_count() < 1:
            continue
        if not sheets.has(mesh):
            # Surface zero is the curved tile bed. Finials, end caps and
            # hardware are separate surfaces and must not throw the feet up.
            sheets[mesh] = index_sheet(mesh)
        var t := part.global_transform
        assert(t.basis.y.normalized().dot(Vector3.UP) > .999)
        var bounds := t * mesh.get_aabb()
        var area := Rect2(
            Vector2(bounds.position.x, bounds.position.z), Vector2(bounds.size.x, bounds.size.z)
        )
        entries.append(
            {
                "sheet": sheets[mesh],
                "inverse": t.affine_inverse(),
                "base": t.origin.y,
                "solid": footprint.grow(.316) if footprint.has_area() else Rect2(),
                "scale": t.basis.y.length(),
                "area": area.grow(.001),
                "name": str(root.name) + "/" + str(part.name)
            }
        )


func index_sheet(mesh: Mesh) -> Dictionary:
    var data := mesh.surface_get_arrays(0)
    var pts: PackedVector3Array = data[Mesh.ARRAY_VERTEX]
    var ids: PackedInt32Array = (
        data[Mesh.ARRAY_INDEX] if data[Mesh.ARRAY_INDEX] != null else PackedInt32Array()
    )
    var cells: Dictionary = {}
    for i in range(0, ids.size() if not ids.is_empty() else pts.size(), 3):
        var a := pts[ids[i] if not ids.is_empty() else i]
        var b := pts[ids[i + 1] if not ids.is_empty() else i + 1]
        var c := pts[ids[i + 2] if not ids.is_empty() else i + 2]
        var u := b - a
        var v := c - a
        var det := u.x * v.z - u.z * v.x
        # Reject vertical fasciae and ornamental ridges. Either winding is valid.
        if absf(det) < .00005 or absf(det) < u.cross(v).length() * .35:
            continue
        var corners := Rect2(Vector2(a.x, a.z), Vector2.ZERO).expand(Vector2(b.x, b.z)).expand(
            Vector2(c.x, c.z)
        )
        var tri := [a, u, v, 1. / det]
        for x in range(floori(corners.position.x / CELL), floori(corners.end.x / CELL) + 1):
            for z in range(floori(corners.position.y / CELL), floori(corners.end.y / CELL) + 1):
                var key := Vector2i(x, z)
                if not cells.has(key):
                    cells[key] = []
                cells[key].append(tri)
    return cells


func local_height(sheet: Dictionary, p: Vector3) -> float:
    var key := Vector2i(floori(p.x / CELL), floori(p.z / CELL))
    if not sheet.has(key):
        return NONE
    var height := NONE
    for tri: Array in sheet[key]:
        var a: Vector3 = tri[0]
        var u: Vector3 = tri[1]
        var v: Vector3 = tri[2]
        var delta := p - a
        var s: float = (delta.x * v.z - delta.z * v.x) * tri[3]
        var t: float = (delta.z * u.x - delta.x * u.z) * tri[3]
        if s >= -.00015 and t >= -.00015 and s + t <= 1.00015:
            height = maxf(height, a.y + u.y * s + v.y * t)
    return height


# The existing street collider ends at the eaves. Above that, prevent
# horizontal entry through the triangular end wall, but leave the overhang
# and the space underneath a gate or an open pavilion free.
func blocks_gable(p: Vector2, y: float) -> bool:
    for e in entries:
        if not e.solid.has_point(p):
            continue
        var local: Vector3 = e.inverse * Vector3(p.x, e.base, p.y)
        var tile := local_height(e.sheet, local)
        if is_finite(tile) and e.base + (tile + .061) * e.scale > y + .22:
            return true
    return false


func height(p: Vector2, ceiling := INF) -> float:
    var top := NONE
    for e in entries:
        if not e.area.has_point(p):
            continue
        var local: Vector3 = e.inverse * Vector3(p.x, e.base, p.y)
        var y := local_height(e.sheet, local)
        if not is_finite(y):
            continue
        var world_y: float = e.base + (y + .061) * e.scale
        if world_y <= ceiling + .001:
            top = maxf(top, world_y)
    return top
