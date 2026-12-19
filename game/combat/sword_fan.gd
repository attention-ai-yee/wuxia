extends Node3D
## Wanjian: form a pair of wings, turn the blades, then send them past the
## actual targets. The attack clock, including hit-stop, drives the entire fan.
const COUNT := 12
const EDGE = preload("res://combat/edge.gdshader")
const GRAIN = preload("res://ink/xuan.png")
var rays: Array[MeshInstance3D] = []
var goals: Array[Vector3] = []
var opponents: Array[JYAgent] = []
var trails := ImmediateMesh.new()
var axis := Vector3.FORWARD
var right := Vector3.RIGHT
var edge_material := StandardMaterial3D.new()
var tail_material := ShaderMaterial.new()
var school := Color.WHITE


func triangle(st: SurfaceTool, a: Vector3, b: Vector3, c: Vector3, shade: Color) -> void:
    st.set_color(shade.srgb_to_linear())
    for point in [a, b, c]:
        st.add_vertex(point)


func forge() -> ArrayMesh:
    var st := SurfaceTool.new()
    st.begin(Mesh.PRIMITIVE_TRIANGLES)
    var dark := Color("10212a")
    var gold := Color("f7bc52")
    var bright := Color("fff2c5")
    for k: float in [1., -1.]:
        for n: float in [1., -1.]:
            var tip := Vector3(0., 1.06, 0.)
            var high := Vector3(.046 * k, .76, 0.)
            var low := Vector3(.066 * k, -.217, 0.)
            var root := Vector3(.0, -.26, .03 * n)
            var ridge := Vector3(0, .73, .026 * n)
            var shade := dark if k * n < 0 else school.darkened(.14)
            triangle(st, tip, high, ridge, shade)
            triangle(st, ridge, high, low, shade)
            triangle(st, ridge, low, root, shade)
            var bevel := low + Vector3.RIGHT * (k * .0177)
            var back := high + Vector3.RIGHT * (k * .0135)
            triangle(st, low, bevel, back, bright)
            triangle(st, low, high, back, bright)
            triangle(st, high, back, tip, bright)
            triangle(st, root, Vector3(.0, .92, .02 * n), Vector3(.018 * k, -.226, n * .043), gold)
            var pommel := Vector3(0, -.614, 0.)
            triangle(st, pommel, Vector3(.034 * k, -.259, .0), root, dark)
            triangle(st, root, Vector3(.207 * k, -.162, 0.), Vector3(.14 * k, -.304, 0.), gold)
            triangle(st, root, Vector3(.135 * k, -.304, 0.), Vector3(0., -.35, 0.), dark)
            triangle(st, pommel, Vector3(.066 * k, -.55, .0), Vector3(.0, -.493, .054 * n), gold)
    return st.commit()


func build(actor: JYAgent, duel: JYEncounter, tint: Color) -> void:
    school = tint
    var f := actor.face_dir()
    axis = Vector3(f.x, 0., f.y)
    right = axis.cross(Vector3.UP).normalized()
    position = actor.position
    for e in duel.enemies:
        if e.hp > 0 and actor.pos().distance_to(e.pos()) < 8.8:
            opponents.append(e)
    var mesh := forge()
    edge_material.vertex_color_use_as_albedo = true
    edge_material.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
    edge_material.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
    edge_material.cull_mode = BaseMaterial3D.CULL_DISABLED
    edge_material.render_priority = 4
    for j in COUNT:
        var instance := MeshInstance3D.new()
        instance.mesh = mesh
        instance.material_override = edge_material
        instance.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        add_child(instance)
        rays.append(instance)
        goals.append(axis.rotated(Vector3.UP, (j - 5.5) * .28) * 6.35 + Vector3.UP * .9)
    var lines := MeshInstance3D.new()
    tail_material.shader = EDGE
    tail_material.set_shader_parameter("tint", tint)
    tail_material.set_shader_parameter("xuan", GRAIN)
    tail_material.render_priority = 3
    lines.mesh = trails
    lines.material_override = tail_material
    lines.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(lines)
    pose(.0)


func pose(k: float) -> void:
    trails.clear_surfaces()
    var fade := 1. - smoothstep(.577, .852, k)
    edge_material.albedo_color.a = fade * .97
    tail_material.set_shader_parameter("strength", fade * .861)
    for j in COUNT:
        var side: float = 1. if j % 2 else -1.
        var band := floorf(j / 2.) / 5.
        var summon := smoothstep(band * .102, .188 + band * .075, k)
        var pitch := smoothstep(.192 + band * .06, .358 + band * .043, k)
        var flight := smoothstep(.256 + band * .044, .519 + band * .129, k)
        var scale_ := summon * (.81 + .14 * cos(j * 2.1))
        var up := Vector3.UP
        var launch := (
            right * side * (.515 + 2.106 * band)
            + up * (2.676 - 1.643 * band * band)
            + axis * (.04 - .55 * sin(band * PI))
        )
        var point := launch + up * .064 * sin(j * 1.52 + k * 18.)
        var goal := goals[j]
        if not opponents.is_empty() and k <= .406:
            var opponent := opponents[j % opponents.size()]
            if is_instance_valid(opponent):
                goal = (
                    opponent.position
                    - position
                    + up * (1.28 - .408 * band)
                    + right * side * (.223 + band * .519)
                )
                goals[j] = goal
        var dart := (goal - launch).normalized()
        var elevated := (up + right * side * (.285 + band * 1.83) + axis * .043).normalized()
        var blade_dir := elevated.slerp(dart, pitch).normalized()
        var base := launch.lerp(goal + dart * 2.73, flight)
        point = point.lerp(base, pitch)
        point = point.lerp(Vector3.UP * .62 + right * side * .341, 1. - summon)
        point.y += sin(flight * PI) * .24
        var ray := rays[j]
        ray.visible = scale_ > .01 and fade > .003
        if not ray.visible:
            continue
        var pose_basis := Basis(Quaternion(up, blade_dir)).rotated(blade_dir, side * (.086 + flight * .87))
        ray.transform = Transform3D(pose_basis.scaled_local(Vector3(1., scale_, 1.)), point)
        if flight > .001 and flight < .999:
            var across := blade_dir.cross(axis + right * .36).normalized() * .10
            trails.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
            for i in 8:
                var t := i / 7.
                var tail := point - dart * (.28 + (1. - t) * minf(1.8, flight * 5.))
                var w := across * (.16 + .84 * t)
                trails.surface_set_uv(Vector2(t, 0.))
                trails.surface_add_vertex(tail - w)
                trails.surface_set_uv(Vector2(t, 1.))
                trails.surface_add_vertex(tail + w)
            trails.surface_end()
