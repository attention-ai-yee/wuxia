class_name JYLife
extends Node3D

const Visual = preload("res://actors/appearance.gd")
const WOOD = Color("763821")
const GOLD = Color("d6a357")
const LACQUER = Color("1a2930")
const STONE = Color("777c77")
const SILK = Color("bc4224")
var db: JYCatalog = preload("res://data/catalog.tres")
var valley: JYValley
var story: JYSession
var people: Dictionary = {}
var props: Dictionary = {}
var sentries: Array[JYAppearance] = []
var preview := ""
var cast: Node3D
var line: MeshInstance3D
var float_node: Node3D
var rod: MeshInstance3D
var t := 0.
var prev_cull := Vector2.INF
var last_scan := -1.
var wanderers: Array = []
var water_rings: Array[MeshInstance3D] = []
var ash: GPUParticles3D
var swirl: GPUParticles3D
var flakes: GPUParticles3D
var active_fish: Dictionary = {}


func setup(land: JYValley, state: JYSession) -> void:
    valley = land
    story = state
    for o: Dictionary in db.objects:
        var root := land.anchor(self, db.point(db.at(o)))
        root.name = o.key
        props[o.uid] = root
        match o.type:
            "chest", "box", "collectible":
                land.block(root, Vector3(0, .267, 0), Vector3(1.081, .54, .749), WOOD)
                land.block(
                    root,
                    Vector3(0, .627, 0),
                    Vector3(1.107, .16, .768),
                    SILK if o.type == "box" else Color("a86a36")
                )
                for s in [-1, 1]:
                    land.block(root, Vector3(s * .406, .367, 0), Vector3(.073, .7, .78), GOLD)
                    land.block(root, Vector3(0, .421, s * .38), Vector3(1.116, .057, .027), GOLD)
                land.block(root, Vector3(0, .443, .407), Vector3(.171, .198, .038), GOLD)
                land.orb(root, Vector3(0, .441, .434), Vector3.ONE * .052, LACQUER)
            "tablet":
                land.block(root, Vector3(0, .157, 0), Vector3(1.22, .32, .763), STONE)
                land.block(root, Vector3(0, 1.136, 0), Vector3(.881, 1.74, .434), Color("394243"))
                land.block(root, Vector3(0, 2.012, 0), Vector3(1.057, .17, .573), STONE)
                land.label(root, Vector3(0, 1.167, .235), "\n".join(o.name.split("")), .308)
            "herb":
                for j in 9:
                    var a := j * TAU / 9
                    var v := land.orb(
                        root,
                        Vector3(.153 * sin(a), .196, .153 * cos(a)),
                        Vector3(.066, .24, .071),
                        Color("2e7545")
                    )
                    v.rotation = Vector3(cos(a) * .83, 0, -sin(a) * .83)
                    if j % 2:
                        land.orb(
                            root,
                            Vector3(.103 * sin(a), .436, .103 * cos(a)),
                            Vector3(.063, .078, .062),
                            Color("6bf9bb"),
                            .76
                        )
            "rest":
                land.orb(root, Vector3(0, .073, 0), Vector3(.61, .093, .55), Color("d59c4c"))
                land.orb(root, Vector3(0, .143, 0), Vector3(.54, .075, .488), SILK)
            "fish":
                land.pole(root, Vector3(-.49, 0, .32), Vector3(.21, 1.819, -.25), .032, WOOD)
                land.pole(root, Vector3(.21, 1.819, -.25), Vector3(.28, .33, -.41), .006, LACQUER)
                land.orb(root, Vector3(.28, .33, -.41), Vector3(.061, .144, .061), SILK)
            "lore":
                for s in [-1, 1]:
                    land.block(root, Vector3(s * .48, .667, 0), Vector3(.136, 1.41, .12), WOOD)
                land.block(root, Vector3(0, 1.34, 0), Vector3(1.63, .81, .172), WOOD)
                land.block(root, Vector3(0, 1.334, .095), Vector3(1.29, .61, .022), LACQUER)
                land.label(root, Vector3(0, 1.335, .124), o.name, .243)
            "relic":
                if o.key == "relic0":
                    land.block(root, Vector3(0, .25, 0), Vector3(.68, .5, .35), STONE)
                    land.orb(root, Vector3(0, .557, 0), Vector3(.337, .331, .046), GOLD, .275)
                elif o.key == "relic1":
                    land.orb(root, Vector3(0, .23, 0), Vector3(.468, .268, .386), Color("245265"))
                    for i in 13:
                        land.orb(
                            root, Vector3(.601 * sin(i), .032, .44 * cos(i)), Vector3(.088, .022, .089), GOLD
                        )
                else:
                    land.block(root, Vector3(0, .717, 0), Vector3(2.18, .14, .78), WOOD)
                    for s in [-1, 1]:
                        for a in [-1, 1]:
                            land.block(root, Vector3(s * .859, .346, a * .23), Vector3(.1, .72, .115), WOOD)
                    land.block(root, Vector3(0, .839, 0), Vector3(1.893, .095, .449), LACQUER)
                    for j in [-1, 0, 1]:
                        land.pole(
                            root, Vector3(-.887, .903, j * .119), Vector3(.886, .903, j * .119), .008, GOLD
                        )
        var beacon := land.orb(root, Vector3(0, .69, 0), Vector3(.037, .088, .037), Color("ffce6d"), 1.4)
        beacon.name = "Beacon"
    for path in [
        [-8.75, 55, -8.75, 21],
        [91.8, 13, 91.8, 42],
        [8, 26, 68, 26],
        [-11.15, 16, -11.15, -33],
        [-40, 109, 38, 109],
        [44, 24, 83, 24]
    ]:
        var walker := Visual.new("walker")
        add_child(walker)
        walker.hide()
        wanderers.append({"a": Vector2(path[0], path[1]), "b": Vector2(path[2], path[3]), "actor": walker})
    cast = Node3D.new()
    add_child(cast)
    cast.hide()
    rod = valley.pole(cast, Vector3.ZERO, Vector3.UP, .019, WOOD)
    line = valley.pole(cast, Vector3.ZERO, Vector3.UP, .004, Color("f5deb1"))
    float_node = valley.orb(cast, Vector3.ZERO, Vector3(.067, .171, .067), SILK, .24)
    for i in 4:
        var torus := TorusMesh.new()
        torus.inner_radius = .974
        torus.outer_radius = 1.
        torus.rings = 42
        torus.ring_segments = 4
        water_rings.append(valley.obj(cast, torus, Vector3.ZERO, valley.make_mat(Color("ddfbff"))))


func refresh(p: Vector2, duel: JYEncounter) -> void:
    for o: Dictionary in db.objects:
        var prop: Node3D = props[o.uid]
        prop.visible = (
            o.uid not in story.data.found and db.at(o).distance_squared_to(p) < 2209 and o != active_fish
        )
    for o: Dictionary in db.npcs:
        var near: bool = (
            p.distance_to(db.at(o)) < 37. and (o.key != "master" or duel.camp.get("key") != "master")
        )
        if near and not people.has(o.key):
            var a := Visual.new(o.get("costume", o.key))
            people[o.key] = a
            add_child(a)
            a.position = db.point(db.at(o))
            a.rotation.y = PI * .88
        if people.has(o.key):
            people[o.key].visible = near
    var nearest: Dictionary = {}
    if not duel.is_active:
        var possible := db.camps.filter(
            func(site: Dictionary) -> bool: return site.uid not in story.data.defeated
        )
        if not possible.is_empty():
            var c := db.closest(p, possible)
            if db.at(c).distance_to(p) < 39:
                nearest = c
    var key: String = nearest.get("key", "")
    if preview != key:
        for a in sentries:
            a.queue_free()
        sentries.clear()
        preview = key
        if not nearest.is_empty():
            for i in nearest.ids.size():
                var actor := Visual.new(["", "guard", "rain"][nearest.ids[i]])
                add_child(actor)
                actor.position = db.point(
                    db.at(nearest) + Vector2([-1.63, 1.65, 0][i], -1.86 if i == 2 else 0.)
                )
                sentries.append(actor)


func tick(dt: float, p: Vector2, duel: JYEncounter) -> void:
    t += dt
    if last_scan < 0 or t - last_scan > .136 or prev_cull.distance_to(p) > 2.:
        refresh(p, duel)
        prev_cull = p
        last_scan = t
    for key in people:
        var a: JYAppearance = people[key]
        if not a.visible:
            continue
        if db.xz(a.position).distance_squared_to(p) < 70:
            a.rotation.y = lerp_angle(a.rotation.y, -db.bearing(db.xz(a.position), p), 1. - exp(-dt * 4.))
        a.animate(dt)
    for i in wanderers.size():
        var w: Dictionary = wanderers[i]
        var person: JYAppearance = w.actor
        var a: Vector2 = w.a
        var b: Vector2 = w.b
        var k := fposmod(t * 1.76 / a.distance_to(b) + .382 + i * .49, 2.)
        var at := a.lerp(b, k if k < 1 else 2. - k)
        var on: bool = p.distance_squared_to(at) < 880. and story.data.hour < 21 and story.data.hour > 6
        if on:
            person.position = db.point(at)
            person.rotation.y = -db.bearing(a, b) + (PI if k > 1 else 0.)
            if not person.visible:
                person.reset_physics_interpolation()
            person.animate(dt, 3.74)
        person.visible = on
    for a in sentries:
        a.animate(dt)
        a.rotation.y = -db.bearing(db.xz(a.position), p)
    for prop: Node3D in props.values():
        if prop.visible:
            var spark: Node3D = prop.get_node("Beacon")
            spark.position.y = .82 + .147 * sin(t * 2.8 + prop.position.x)
            spark.rotation.y = t * 1.7


func segment(part: Node3D, a: Vector3, b: Vector3) -> void:
    part.position = (a + b) * .5
    part.basis = Basis(Quaternion(Vector3.UP, a.direction_to(b))).scaled_local(
        Vector3(1, a.distance_to(b), 1)
    )


func fishing(p: JYAgent, o: Dictionary, cam: Camera3D, time: float) -> void:
    active_fish = o
    props[o.uid].hide()
    cast.show()
    p.view.sword_visible(false)
    var at := Vector2(128, 136) if o.key == "fish0" else Vector2(db.river(115), 116)
    var direction := p.pos().direction_to(at)
    var f := Vector3(direction.x, 0, direction.y)
    var side := Vector3(-direction.y, 0, direction.x)
    p.rotation.y = -db.bearing(p.pos(), at)
    p.view.animate(.016, 0, "Fish")
    var start := p.view.grip.global_position
    var tip := start + f * 3.811 + Vector3.UP * (1.85 + .062 * sin(time * 4))
    segment(rod, start - f * .29, tip)
    float_node.position = Vector3(at.x, .223 + .054 * sin(time * 4), at.y)
    if time > 0 and time < 1.65:
        float_node.position.y = .051 + .056 * cos(time * 32.)
    segment(line, tip, float_node.position + Vector3.UP * .159)
    for i in 4:
        var q := fposmod(time * (.288 if time < 0 else .81) + .25 * i, 1.)
        var r := water_rings[i]
        r.position = Vector3(at.x, .158, at.y)
        r.scale = Vector3(q * 1.53, .158, q * 1.53)
    cam.global_position = p.position + Vector3.UP * 2.128 - f * 2.161 + side * 1.697
    cam.look_at(p.position.lerp(float_node.position, .7) + Vector3.UP * .37)


func end_fishing(p: JYAgent) -> void:
    p.view.sword_visible(true)
    cast.hide()
    active_fish = {}
