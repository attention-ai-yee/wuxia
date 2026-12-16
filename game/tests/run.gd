extends SceneTree

func _initialize() -> void:
    var lamp:Node3D=load("res://assets/props/lantern.glb").instantiate()
    var ok:=true
    for name in ["Frame","Silk","Tassel"]:
        if not lamp.find_child(name,true,false) is MeshInstance3D:
            ok=false
            push_error("Missing "+name)
    lamp.free()
    print("Lantern parts: ",ok)
    quit(0 if ok else 1)

