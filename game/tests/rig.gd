extends SceneTree


func _initialize() -> void:
    call_deferred("inspect")


func inspect() -> void:
    var model: Node3D = load("res://assets/characters/shen_xingzhou.glb").instantiate()
    root.add_child(model)
    for node in model.find_children("*", "AnimationPlayer", true, false):
        print(node.get_path(), node.get_animation_list())
    for node in model.find_children("*", "Skeleton3D", true, false):
        print(node.get_path(), " bones ", node.get_bone_count())
    var triangles = 0
    for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
        print(part.name, " ", part.mesh.get_surface_count(), " skinned ", part.skin != null)
        for i in part.mesh.get_surface_count():
            triangles += part.mesh.surface_get_array_index_len(i) / 3
    print("triangles ", triangles)
    quit()
