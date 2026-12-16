extends SceneTree
## Bake only the main landscape. Hand placed buildings and encounters remain editable.
var db: JYCatalog = preload("res://data/catalog.tres")


func _initialize() -> void:
    db.prepare()
    const SIDE := 385
    var heights := PackedFloat32Array()
    var masks := PackedColorArray()
    var road := PackedFloat32Array()
    road.resize(SIDE * SIDE)
    road.fill(90.)
    for line: PackedVector2Array in db.paths:
        for j in range(1, line.size()):
            var a := line[j - 1] + Vector2(192, 192)
            var b := line[j] + Vector2(192, 192)
            for x in range(int(minf(a.x, b.x)) - 6, int(maxf(a.x, b.x)) + 7):
                for z in range(int(minf(a.y, b.y)) - 6, int(maxf(a.y, b.y)) + 7):
                    var p := Vector2(x, z)
                    var key := z * SIDE + x
                    road[key] = minf(
                        road[key], p.distance_to(Geometry2D.get_closest_point_to_segment(p, a, b))
                    )
    for z in range(-192, 193):
        for x in range(-192, 193):
            var h := db.terrain(x, z)
            var p := Vector2(x, z)
            var d := road[heights.size()]
            heights.append(h)
            var cobble := maxf(
                1. - smoothstep(18, 30, p.distance_to(Vector2(-10, 42))),
                1. - smoothstep(20, 33, p.distance_to(Vector2(93, 25)))
            )
            var snow := smoothstep(86, 113, -z) * smoothstep(32, 51, x)
            var path := 1. - smoothstep(1.03 + cobble, 3.46 + cobble, d)
            if cobble > .82:
                path = maxf(path, (1. - smoothstep(1.3, 6.7, d)) * .88)
            masks.append(Color(path, cobble, snow, 1.))
    var mesh := ArrayMesh.new()
    var vert := PackedVector3Array()
    var norms := PackedVector3Array()
    var faces := PackedInt32Array()
    for z in SIDE:
        for x in SIDE:
            var i := z * SIDE + x
            vert.append(Vector3(x - 192, heights[i], z - 192))
            var a := heights[maxi(0, i - 1)] - heights[mini(i + 1, SIDE * SIDE - 1)]
            var b := heights[maxi(0, i - SIDE)] - heights[mini(i + SIDE, SIDE * SIDE - 1)]
            norms.append(Vector3(a, 2, b).normalized())
            if z and x:
                faces.append_array(PackedInt32Array([i - SIDE - 1, i - SIDE, i, i - SIDE - 1, i, i - 1]))
    var arrays: Array = []
    arrays.resize(Mesh.ARRAY_MAX)
    arrays[Mesh.ARRAY_VERTEX] = vert
    arrays[Mesh.ARRAY_NORMAL] = norms
    arrays[Mesh.ARRAY_COLOR] = masks
    arrays[Mesh.ARRAY_INDEX] = faces
    mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
    var status := ResourceSaver.save(mesh, "res://world/qingxi.res", ResourceSaver.FLAG_COMPRESS)
    print("Terrain bake ", status, " vertices ", vert.size())
    quit(status)
