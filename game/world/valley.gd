class_name JYValley
extends Node3D
const Wilds = preload("res://world/wilds.gd")
const STALL = preload("res://assets/environment/stall.glb")
var wilds := Wilds.new()
const Garden = preload("res://world/garden.gd")
const INN = preload("res://assets/environment/inn.glb")
const SHOP = preload("res://assets/environment/shop.glb")
const GATE = preload("res://assets/environment/gate.glb")
const BRIDGE = preload("res://assets/environment/bridge.glb")
const LANTERN = preload("res://assets/props/lantern.glb")
const FONT = preload("res://assets/fonts/brush.ttf")
const GROUND = preload("res://world/qingxi.res")
const SCENERY = preload("res://world/sky.gdshader")
const RIVER = preload("res://world/water.gdshader")
const SOIL = preload("res://world/soil.gdshader")
const SPAN = preload("res://world/span.gdshader")
const PAVING = preload("res://assets/textures/paving.jpg")
const STONE = Color("746e67")
const WOOD = Color("6b3520")
const GOLD = Color("c19852")
const DARK = Color("28333d")
var db: JYCatalog = preload("res://data/catalog.tres")
var garden := Garden.new()
var sky_mat := ShaderMaterial.new()
var river_mat := ShaderMaterial.new()
var env := Environment.new()
var sun := DirectionalLight3D.new()
var lamps: Array[OmniLight3D] = []
var scenery: Array[Node3D] = []
var items: Dictionary = {}
var solids: Array[Rect2] = []
var rooftops := preload("res://world/rooftops.gd").new()
var hues: Dictionary = {}
var seed_rng := RandomNumberGenerator.new()
var quality := 2
var ink_level := 0
var main_camera: Camera3D
var last_cull := Vector3(999, 999, 999)
var last_hour := -2.
var time := 0.
var light_hour := 9.4
var cull_clock := 0.
var night := 0.
var wind_particles: GPUParticles3D
var bounds: Array[Node3D] = []


func make_mat(col: Color, metal := 0., emission := 0.) -> StandardMaterial3D:
    var key := str(col) + str(metal) + str(emission)
    if hues.has(key):
        return hues[key]
    var m := StandardMaterial3D.new()
    m.albedo_color = col
    m.roughness = .84 - metal * .45
    m.metallic = metal
    if emission > 0:
        m.emission_enabled = true
        m.emission = col
        m.emission_energy_multiplier = emission
    hues[key] = m
    return m


func obj(parent: Node3D, model: Mesh, at: Vector3, m: Material) -> MeshInstance3D:
    var i := MeshInstance3D.new()
    i.mesh = model
    i.position = at
    i.material_override = m
    parent.add_child(i)
    return i


func block(parent: Node3D, at: Vector3, sz: Vector3, col: Color) -> MeshInstance3D:
    var m := BoxMesh.new()
    m.size = sz
    return obj(parent, m, at, make_mat(col, .53 if col == GOLD else 0.))


func orb(parent: Node3D, at: Vector3, sz: Vector3, col: Color, shine := 0.) -> MeshInstance3D:
    var m := SphereMesh.new()
    m.radius = 1
    m.height = 2
    m.radial_segments = 10
    m.rings = 6
    var i := obj(parent, m, at, make_mat(col, 0., shine))
    i.scale = sz
    return i


func pole(parent: Node3D, a: Vector3, b: Vector3, r: float, col: Color) -> MeshInstance3D:
    var m := CylinderMesh.new()
    m.radial_segments = 9
    m.rings = 0
    m.top_radius = r
    m.bottom_radius = r * 1.11
    m.height = a.distance_to(b)
    var i := obj(parent, m, (a + b) / 2, make_mat(col))
    i.basis = Basis(Quaternion(Vector3.UP, (b - a).normalized()))
    return i


func anchor(parent: Node3D, at: Vector3) -> Node3D:
    var g := Node3D.new()
    g.position = at
    parent.add_child(g)
    return g


func prop(at: Vector3, model: PackedScene = null, radius := 81.0) -> Node3D:
    var g: Node3D = model.instantiate() if model else Node3D.new()
    g.position = at
    add_child(g)
    g.set_meta("far", radius)
    scenery.append(g)
    return g


func label(parent: Node3D, at: Vector3, text: String, size := .52) -> Label3D:
    var l := Label3D.new()
    l.text = text
    l.font = FONT
    l.font_size = 84
    l.pixel_size = size / 84.0
    l.modulate = Color("ffdf9c")
    l.outline_size = 1
    l.position = at
    l.shaded = false
    l.double_sided = false
    parent.add_child(l)
    return l


func lantern(parent: Node3D, at: Vector3, k: float, lit := true) -> Node3D:
    var lamp: Node3D = LANTERN.instantiate()
    parent.add_child(lamp)
    lamp.position = at
    lamp.scale = Vector3.ONE * k
    if lit:
        var light := OmniLight3D.new()
        parent.add_child(light)
        light.position = at + Vector3(0, -.36, .16)
        light.light_color = Color("ff8336")
        light.omni_range = 4.8
        light.light_energy = .68
        light.omni_attenuation = 1.29
        light.distance_fade_enabled = true
        light.distance_fade_begin = 17
        light.distance_fade_length = 8
        lamps.append(light)
    return lamp


func obstacle(p: Vector2, w: float, d: float, h := 3., layer := 1, y := INF) -> void:
    var b := StaticBody3D.new()
    b.position = Vector3(p.x, (db.height(p) if y == INF else y) + h * .5 - .38, p.y)
    b.collision_layer = layer | (4 if h >= 1.84 and maxf(w, d) > .39 else 0)
    b.collision_mask = 0
    var shape := BoxShape3D.new()
    shape.size = Vector3(w * 2, h + .76, d * 2)
    var collision := CollisionShape3D.new()
    collision.shape = shape
    b.add_child(collision)
    add_child(b)
    if layer & 1:
        solids.append(Rect2(p - Vector2(w, d), Vector2(w, d) * 2))


func obstructed(p: Vector2, r: float) -> bool:
    for b in solids:
        if b.grow(r).has_point(p):
            return true
    return false


func exclude_greenery(p: Vector2, r: float) -> bool:
    for o: Dictionary in db.interactives:
        if p.distance_squared_to(db.at(o)) < r * r:
            return true
    for o: Dictionary in db.camps:
        if p.distance_squared_to(db.at(o)) < 49:
            return true
    return obstructed(p, r)


func safe_point(p: Vector2) -> Vector2:
    if not obstructed(p, .34):
        return p
    for j in range(1, 22):
        for i in 16:
            var q := p + Vector2.RIGHT.rotated(i * TAU / 16) * j * .49
            if not obstructed(q, .35):
                return q
    return db.SPAWN


func setup_light() -> void:
    var environment := WorldEnvironment.new()
    add_child(environment)
    environment.environment = env
    env.background_mode = Environment.BG_SKY
    env.sky = Sky.new()
    sky_mat.shader = SCENERY
    env.sky.sky_material = sky_mat
    env.sky.radiance_size = Sky.RADIANCE_SIZE_128
    env.sky.process_mode = Sky.PROCESS_MODE_INCREMENTAL
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_sky_contribution = 0.
    env.ambient_light_color = Color("e1e5f2")
    env.ambient_light_energy = .78
    env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env.tonemap_exposure = .985
    env.tonemap_white = 4.15
    env.fog_enabled = true
    env.fog_density = .0046
    env.fog_light_energy = .58
    env.adjustment_enabled = true
    env.adjustment_contrast = 1.13
    env.adjustment_saturation = 1.04
    env.fog_light_color = Color("ffe5bf")
    env.fog_sky_affect = .09
    env.fog_sun_scatter = .1
    env.glow_enabled = true
    env.glow_intensity = .42
    env.glow_bloom = .02
    env.ssao_enabled = true
    env.ssao_radius = 1.14
    env.ssao_intensity = 2.41
    add_child(sun)
    sun.rotation_degrees = Vector3(-44, 143, 0)
    sun.light_color = Color("ffdfae")
    sun.light_energy = 2.16
    sun.shadow_enabled = true
    sun.directional_shadow_max_distance = 61
    sun.shadow_normal_bias = 1.17
    sun.shadow_bias = .044
    sun.light_angular_distance = .7
    var fill := DirectionalLight3D.new()
    add_child(fill)
    fill.rotation_degrees = Vector3(-36, -51, 0)
    fill.light_energy = .38
    fill.light_color = Color("bed2ec")
    fill.name = "Bounce"


func daylight(hour: float, ice := false) -> void:
    light_hour = hour
    night = smoothstep(4.5, 6.51, absf(12 - hour))
    var amber := 1. - smoothstep(.26, 3.34, absf(absf(12 - hour) - 5.37))
    var low := Color("ffe2bb").lerp(Color("ffb078"), amber).lerp(Color("41638d"), night)
    sky_mat.set_shader_parameter("night", night)
    sky_mat.set_shader_parameter("low_color", low)
    sky_mat.set_shader_parameter("top_color", Color("5191bd").lerp(Color("0c1632"), night))
    sky_mat.set_shader_parameter(
        "disc_dir", Vector3(cos((hour - 6) * PI / 12) * .51, .247 + .18 * (1 - amber), -1)
    )
    river_mat.set_shader_parameter("night", night)
    env.ambient_light_color = Color("e4eaff").lerp(Color("a1b7e1"), night)
    env.ambient_light_energy = lerpf(.64, .38, night)
    env.fog_light_color = low.lerp(Color("c5e4f5"), .51 if ice else .15)
    sun.light_color = Color("ffdfb4").lerp(Color("ffae72"), amber * .61).lerp(Color("a1caff"), night)
    sun.light_energy = lerpf(2.03, .71, night)
    sun.rotation_degrees = Vector3(-45 + 13 * amber, 146 + (hour - 9.4) * 2.37, 0)
    var paint := ink_level
    if paint > 0:
        var mist := Color("c8d2c8").lerp(Color("34485d"), night)
        env.ambient_light_color = Color("ebece7").lerp(Color("a5bed7"), night)
        env.ambient_light_energy = lerpf(.829, .433, night)
        env.fog_light_color = mist
        sun.light_color = Color("fff0d6").lerp(Color("d2e5f4"), night)
        sun.light_energy = lerpf(1.694, .59, night)
        sky_mat.set_shader_parameter("disc_dir", Vector3(.622, .172, -.745))
    env.fog_density = .00115 if paint > 0 else .0046
    env.adjustment_contrast = 1.025 if paint > 0 else 1.13
    env.adjustment_saturation = .98 if paint > 0 else 1.04
    env.glow_intensity = .174 if paint > 0 else .42
    sun.shadow_opacity = .644 if paint > 0 else 1.
    for light in lamps:
        light.light_energy = lerpf(.19, 2.65, night) if paint > 0 else lerpf(.31, 4.9, night)


func set_quality(value: int) -> void:
    quality = value
    sun.shadow_enabled = value > 0
    env.ssao_enabled = value == 2
    env.glow_enabled = value > 0
    sun.directional_shadow_max_distance = 62 if value == 2 else 32
    get_viewport().msaa_3d = Viewport.MSAA_2X if value == 2 else Viewport.MSAA_DISABLED
    get_viewport().scaling_3d_scale = [.77, .92, 1.0][value]
    last_cull = Vector3(999, 999, 999)


func create_land() -> void:
    if not has_node("Terrain"):
        var floor_material := ShaderMaterial.new()
        floor_material.shader = SOIL
        floor_material.set_shader_parameter("paving", PAVING)
        obj(self, GROUND, Vector3.ZERO, floor_material).cast_shadow = (
            GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        )
    var lake := PlaneMesh.new()
    lake.size = Vector2(385, 385)
    river_mat.shader = RIVER
    obj(self, lake, Vector3.UP * db.WATER, river_mat).cast_shadow = (
        GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    )


func install_bridge(z: float) -> void:
    var x := db.river(z)
    var g := prop(Vector3(x, 0, z), BRIDGE, 120)
    for part: MeshInstance3D in g.find_children("*", "MeshInstance3D", true, false):
        part.extra_cull_margin = 25
        for i in part.mesh.get_surface_count():
            var m: StandardMaterial3D = part.mesh.surface_get_material(i)
            var span := ShaderMaterial.new()
            span.shader = SPAN
            span.set_shader_parameter("left_y", db.terrain(x - 12.65, z))
            span.set_shader_parameter("right_y", db.terrain(x + 12.65, z))
            span.set_shader_parameter("color", m.albedo_color)
            if m.albedo_texture:
                span.set_shader_parameter("tex", m.albedo_texture)
                span.set_shader_parameter("grain", true)
            part.set_surface_override_material(i, span)
    for side in [-1, 1]:
        for s in [-1, 1]:
            var q := Vector2(x + s * 12.21, z + side * 2.39)
            var a := db.point(q)
            pole(
                g,
                Vector3(a.x - x, a.y, z - z + side * 2.39),
                Vector3(a.x - x, a.y + 2.66, side * 2.39),
                .066,
                WOOD
            )
            lantern(g, Vector3(a.x - x, a.y + 2.155, side * 2.39), .592)
        for k in 10:
            var q := Vector2(x + (k - 4.5) * 2.44, z + side * 2.37)
            obstacle(q, 1.23, .082, 1.06, 1, db.height(q) - .24)


func street() -> void:
    var buildings: Array[Node3D] = []
    if has_node("Districts"):
        for area in $Districts.get_children():
            for building: Node3D in area.get_children():
                if not building.has_meta("signboard"):
                    continue
                building.set_meta("far", 132.)
                scenery.append(building)
                buildings.append(building)
    for g in buildings:
        var floors: int = g.get_meta("storeys", 1)
        var sign_text: String = g.get_meta("signboard")
        var p := db.xz(g.global_position)
        var sideways := absf(sin(g.global_rotation.y)) > .5
        var half := Vector2(2.951, 4.071) if sideways else Vector2(4.071, 2.951)
        obstacle(p, half.x, half.y, 3.35 * floors)
        rooftops.register(g, "GlazedRoof*", Rect2(p - half, half * 2.))
        var width := 2.89 if len(sign_text) > 1 else 1.21
        block(g, Vector3(0, 2.86, 3.248), Vector3(width, .819, .139), DARK)
        for s in [-1, 1]:
            block(g, Vector3(0, 2.86 + s * .36, 3.324), Vector3(width - .105, .026, .037), GOLD)
            block(g, Vector3(s * (width * .5 - .067), 2.86, 3.324), Vector3(.026, .736, .037), GOLD)
            lantern(g, Vector3(s * 2.74, 2.31, 3.363), .73)
            if floors == 2:
                lantern(g, Vector3(s * 1.23, 5.89, 3.42), .673, false)
        label(g, Vector3(0, 2.858, 3.347), sign_text, .56)
    for spec in [[-10, 19, "青溪镇"], [-10, 59, "青溪镇"], [-48, -104, "白云寺"], [143, -23, "赤霞寨"], [93, 48, "长乐集"]]:
        var p := Vector2(spec[0], spec[1])
        var g := prop(db.point(p), GATE, 136)
        g.scale = Vector3.ONE * .91
        rooftops.register(g, "Canopy*")
        label(g, Vector3(0, 5.59, .442), spec[2], .646)
        for side in [-1, 1]:
            for offset in [2.84, 5.61]:
                obstacle(p + Vector2(side * offset * .91, 0), .37, .36, 5.7)
            lantern(g, Vector3(side * 1.76, 4.46, .075), .95)
            lantern(g, Vector3(side * 4.12, 3.64, .056), .63)
        wilds.note_obstruction(g, 1.42, 6.31)
    for spec in [[-4.6, 40, -1], [-15.5, 34.3, 1], [87, 29, 1], [100, 30, -1], [100, 34, -1]]:
        var p := Vector2(spec[0], spec[1])
        var g := prop(db.point(p), STALL, 48)
        g.rotation.y = spec[2] * PI * .5
        obstacle(p, .94, 1.66, 2.25)
        wilds.note_obstruction(g, 1.71)
        if spec[2] > 0:
            var awning: MeshInstance3D = g.find_child("Awning", true, false)
            for i in awning.mesh.get_surface_count():
                var cloth: StandardMaterial3D = awning.mesh.surface_get_material(i)
                if cloth.resource_name == "Wax":
                    var blue := cloth.duplicate() as StandardMaterial3D
                    blue.albedo_color = Color("1f5758")
                    awning.set_surface_override_material(i, blue)
    for z: float in db.BRIDGES:
        install_bridge(z)


func build() -> void:
    db.prepare()
    seed_rng.seed = 1858
    setup_light()
    create_land()
    street()
    add_child(wilds)
    wilds.setup(self)
    add_child(garden)
    garden.build(exclude_greenery)
    for p in garden.trees:
        obstacle(p, .27, .27, 3.42)
    daylight(9.4)


func tick(dt: float, p: Vector3, h: float) -> void:
    time += dt
    wilds.tick(dt, p, night)
    if absf(h - last_hour) > .035:
        daylight(h, p.x > 26 and p.z < -85)
        last_hour = h
    if p.distance_squared_to(last_cull) > 4:
        last_cull = p
        var far: float = [.6, .82, 1.0][quality]
        for g in scenery:
            g.visible = g.global_position.distance_to(p) < g.get_meta("far") * far
        garden.refresh(p)
