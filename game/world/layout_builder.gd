extends SceneTree
## Explicit one-time conversion of source placements to editable region scenes.
## Never overwrites a scene in res://. Preview the result in user://layout_preview.
var db: JYCatalog = preload("res://data/catalog.tres")


func _initialize() -> void:
    db.prepare()
    DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path("user://layout_preview"))
    var districts: Dictionary = {}
    var results: Array = []
    var count := 0
    for h: Dictionary in db.houses:
        var p := db.at(h)
        var name_: String = db.closest(p, db.places).uid.get_slice(".", 1)
        if not districts.has(name_):
            var district := Node3D.new()
            district.name = name_.capitalize().replace(" ", "")
            districts[name_] = district
        var root: Node3D = districts[name_]
        var template: PackedScene = load(
            "res://assets/environment/inn.glb" if h.floors == 2 else "res://assets/environment/shop.glb"
        )
        var building: Node3D = template.instantiate()
        building.name = "Shop%02d_" % count + h.label
        root.add_child(building)
        building.owner = root
        building.position = db.point(p)
        building.rotation.y = h.quarter_turns * PI * .5
        building.set_meta("signboard", h.label)
        building.set_meta("storeys", h.floors)
        count += 1
    for region: String in districts:
        var packed := PackedScene.new()
        var path := "user://layout_preview/" + region + ".tscn"
        if packed.pack(districts[region]) != OK or ResourceSaver.save(packed, path) != OK:
            quit(1)
        results.append(region)
        districts[region].free()
    print("Layout preview ", results, " at ", ProjectSettings.globalize_path("user://layout_preview"))
    quit()
