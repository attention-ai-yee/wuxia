class_name JYAppearance
extends Node3D
const EMBROIDERY = preload("res://actors/embroidered.gdshader")
const Motion = preload("res://actors/shen_motion.gd")
var movement: RefCounted
const COSTUMES = preload("res://assets/environment/costumes.glb")
const FINERY = preload("res://assets/environment/finery.glb")
var fade_amount := 0.0
const MODEL = preload("res://actors/shen.tscn")
const TONES := {
    "player": ["243e51", "141e29", "b92320"],
    "guard": ["92281e", "351a24", "711d21"],
    "rain": ["16636b", "141e36", "267577"],
    "master": ["ede3c6", "476176", "315267"],
    "inn": ["654235", "483c34", "bfa355"],
    "doctor": ["418578", "184749", "d1b689"],
    "scribe": ["586589", "29354a", "6487ac"],
    "boat": ["474c49", "413326", "8f9373"],
    "shop": ["782f39", "512c29", "a97941"],
    "hermit": ["425048", "233b41", "a48242"],
    "monk": ["ba7435", "67351c", "a94320"],
    "brewer": ["c05f78", "883954", "f0ba78"],
    "guide": ["305563", "1b3445", "ab5429"],
    "angler": ["2a7186", "204a58", "eeb770"],
    "walker": ["876039", "354f49", "e18f59"]
}
var model: Node3D
var player: AnimationPlayer
var tree: AnimationTree
var skeleton: Skeleton3D
var parts: Dictionary = {}
var speed := 0.
var loop_t := 0.
var prior_phase := -1.
var current := ""
var blink := 0.
var grip: BoneAttachment3D
var tip: BoneAttachment3D
var role: String
var show_hat: bool
var painted: StandardMaterial3D
const Reaction = preload("res://actors/recoil.gd")
const RIM = preload("res://actors/impact_rim.gdshader")
var reaction: Reaction
var flash: ShaderMaterial
var flash_length := .1
var eyelids := -1
var next_blink := 3.
var cloth_cache := {}


func _init(who := "player") -> void:
    role = who
    model = MODEL.instantiate()
    add_child(model)
    player = model.get_node("Rig/AnimationPlayer")
    skeleton = model.find_child("Skeleton3D", true, false)
    var fighter := role in ["player", "guard", "rain", "master"]
    if fighter and DisplayServer.get_name() != "headless":
        flash = ShaderMaterial.new()
        flash.shader = RIM
        flash.render_priority = 1
        reaction = Reaction.new(skeleton)
    var colors: Array = TONES.get(role, TONES.player)
    var lining: Texture2D
    var robe: MeshInstance3D = model.find_child("CrossCollar", true, false)
    if DisplayServer.get_name() != "headless" and role != "player":
        for i in robe.mesh.get_surface_count():
            var source := robe.mesh.surface_get_material(i) as StandardMaterial3D
            if source and source.resource_name == "Lining":
                lining = source.albedo_texture
    for part: MeshInstance3D in model.find_children("*", "MeshInstance3D", true, false):
        parts[str(part.name)] = part
        if role == "player" and DisplayServer.get_name() != "headless":
            decorate(part)
        if role != "player" and str(part.name) == "TravelSash":
            part.hide()
        if (
            not fighter
            and (
                str(part.name)
                in ["Scarf", "CollarScarf", "Qingfeng", "Mantle", "EpauletteL", "EpauletteR", "Pendant"]
            )
        ):
            part.visible = false
        if role != "player" and DisplayServer.get_name() != "headless":
            for i in part.mesh.get_surface_count():
                var mat := part.mesh.surface_get_material(i) as StandardMaterial3D
                if not mat:
                    continue
                var slot := -1
                var name_ := mat.resource_name
                if cloth_cache.has(name_):
                    part.set_surface_override_material(i, cloth_cache[name_])
                    continue
                if name_ in ["Brocade", "Damascene"]:
                    slot = 0
                if name_ in ["InkSilk", "CraneEmbroidery", "GuardSilk"]:
                    slot = 1
                if name_ in ["Satin", "Cinnabar", "DeepCrimson"]:
                    slot = 2
                var silver := role == "master" and name_ in ["Hair", "BlackSilk", "HairHighlight", "Brow"]
                var armor := name_ == "Armor" and fighter
                var hat := name_ == "BambooPlait" and role == "rain"
                if slot < 0 and not silver and not armor and not hat:
                    continue
                var cloth := mat.duplicate() as StandardMaterial3D
                if silver:
                    cloth.albedo_texture = null
                    cloth.albedo_color = Color(
                        "bdc4ca" if name_ == "Hair" else "838590" if name_ != "Brow" else "484244"
                    )
                elif armor:
                    cloth.albedo_color = Color(
                        {"guard": "ff936f", "rain": "72d5db", "master": "e5e3ca"}[role]
                    )
                elif hat:
                    cloth.albedo_color = Color("326478")
                else:
                    cloth.albedo_texture = (
                        lining if name_ in ["Brocade", "Damascene", "CraneEmbroidery", "Satin"] else null
                    )
                    cloth.albedo_color = Color(colors[slot])
                    if name_ == "DeepCrimson":
                        cloth.albedo_color = cloth.albedo_color.darkened(.31)
                cloth_cache[name_] = cloth
                part.set_surface_override_material(i, cloth)
    if DisplayServer.get_name() != "headless":
        eyelids = parts.Face.find_blend_shape_by_name("Blink")
        next_blink = 2.2 + float(get_instance_id() % 151) * .01
        if fighter:
            movement = Motion.new(skeleton, parts.Face)
    put_hat(role in ["player", "rain", "hermit", "angler", "boat", "walker"])
    if role == "master":
        scale = Vector3.ONE * 1.085
    if not fighter:
        scale = Vector3.ONE * .949
    if role == "monk":
        parts.Hair.hide()
        parts.Topknot.hide()
    match role:
        "guard":
            scale = Vector3(1.105, .99, 1.067)
            parts.Scarf.hide()
            parts.Mantle.hide()
            parts.Pendant.hide()
            parts.Topknot.hide()
            parts.Hair.hide()
            wear("Veil", "Head")
            wear("Sentinel", "Head", FINERY)
            wear("Gorget", "Chest", FINERY)
        "rain":
            scale = Vector3(.938, 1.02, .957)
            parts.EpauletteL.hide()
            parts.EpauletteR.hide()
            parts.Scarf.hide()
            wear("Veil", "Head")
            wear("RainFringe", "Head", FINERY)
            wear("RainLace", "Chest", FINERY)
        "master":
            parts.Topknot.hide()
            parts.EpauletteL.hide()
            parts.EpauletteR.hide()
            wear("MoonComb", "Head", FINERY)
            wear("CloudStole", "Chest", FINERY)
        "doctor", "brewer", "angler":
            wear("Flower", "Head")
            scale = Vector3(.83, .92, .87)
        "scribe":
            parts.Topknot.hide()
            wear("Scholar", "Head")
        "shop", "walker":
            wear("Basket", "Chest")
        "hermit":
            wear("Basket", "Chest")
            wear("Beard", "Head")
        "boat":
            wear("Beard", "Head")
        "monk":
            wear("Monk", "Head")
            wear("Beads", "Chest")
    grip = socket("Grip")
    tip = socket("BladeTip")
    for clip in ["Idle", "Run", "Walk", "Jog", "Guard", "Sneak", "Fish", "Glide", "Ready"]:
        player.get_animation(clip).loop_mode = Animation.LOOP_LINEAR
    var blend := AnimationNodeBlendSpace1D.new()
    blend.min_space = 0.0
    blend.max_space = 10.64
    var gaits := (
        [["Idle", 0.], ["Walk", 2.18], ["Jog", 5.95], ["Run", 10.64]]
        if role == "player"
        else [["Idle", 0.], ["Walk", 5.95], ["Run", 10.64]]
    )
    for item in gaits:
        var node := AnimationNodeAnimation.new()
        node.animation = item[0]
        blend.add_blend_point(node, item[1], -1, item[0])
    tree = AnimationTree.new()
    tree.tree_root = blend
    add_child(tree)
    tree.anim_player = tree.get_path_to(player)
    tree.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
    tree.active = true
    player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL


func decorate(part: MeshInstance3D) -> void:
    for i in part.mesh.get_surface_count():
        var mat := part.mesh.surface_get_material(i) as StandardMaterial3D
        if not mat:
            continue
        var id := mat.resource_name
        if cloth_cache.has(id):
            part.set_surface_override_material(i, cloth_cache[id])
            continue
        var shader: Material
        if id in ["Brocade", "Satin", "Damascene", "CraneEmbroidery"] and mat.albedo_texture:
            var surface := ShaderMaterial.new()
            surface.shader = EMBROIDERY
            surface.set_shader_parameter("weave", mat.albedo_texture)
            surface.set_shader_parameter("matte", id == "Damascene")
            surface.set_shader_parameter("red", id == "Satin")
            surface.set_shader_parameter("density", .362 if id == "Satin" else .74 if id == "Brocade" else 1.)
            shader = surface
        elif id in ["Hair", "BlackSilk", "Armor", "GoldLeaf", "BambooPlait", "Complexion"]:
            var pigment := mat.duplicate() as StandardMaterial3D
            pigment.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
            if id in ["Hair", "BlackSilk"]:
                pigment.roughness = .634
                pigment.metallic_specular = .311
            if id == "BambooPlait":
                pigment.albedo_color = Color("d8c2a7")
                pigment.roughness = .876
            if id == "Complexion":
                pigment.metallic_specular = .184
            shader = pigment
        if shader:
            cloth_cache[id] = shader
            part.set_surface_override_material(i, shader)


func socket(bone_name: String) -> BoneAttachment3D:
    var attachment := BoneAttachment3D.new()
    skeleton.add_child(attachment)
    attachment.bone_name = bone_name
    return attachment


func put_hat(value: bool) -> void:
    show_hat = value
    parts.RainHat.visible = value
    parts.Topknot.visible = not value and role not in ["master", "guard", "monk", "scribe"]
    if parts.has("RainFringe"):
        parts.RainFringe.visible = value
    if parts.has("MoonComb"):
        parts.MoonComb.visible = not value
    if parts.has("Sentinel"):
        parts.Sentinel.visible = not value
        parts.Hair.visible = value


func sword_visible(value: bool) -> void:
    parts.Qingfeng.visible = value


func impact(from: Vector3, power: float, side: float, guarded: bool, col: Color) -> void:
    if not reaction:
        return
    var dir := global_position - from
    dir.y = 0.
    dir = dir.normalized()
    reaction.strike(global_basis.orthonormalized().inverse() * dir, power, side, guarded)
    if guarded:
        return
    flash_length = .096 + .034 * power
    blink = flash_length
    flash.set_shader_parameter("amount", .83)
    flash.set_shader_parameter("origin", global_position + Vector3.UP * 1.11)
    flash.set_shader_parameter("tint", col)
    flash.set_shader_parameter("swipe", (Vector3.UP + dir.cross(Vector3.UP) * side * .73).normalized())
    for part in parts.values():
        if part.visible:
            part.material_overlay = flash


func animate(dt: float, move_speed := 0., pose := "", phase := -1.) -> void:
    if reaction:
        reaction.restore(skeleton)
    if movement:
        movement.restore(skeleton)
        var repeat := (
            phase >= 0.
            and prior_phase > phase + .4
            and not pose.begins_with("Step")
            and not pose.begins_with("Guard")
        )
        movement.transition(skeleton, current, pose, repeat)
        movement.cache_pose(skeleton)
        prior_phase = phase
    elif eyelids >= 0:
        next_blink -= dt
        if next_blink < .17:
            var shut := 1. - absf(clampf(next_blink / .17, 0., 1.) * 2. - 1.)
            parts.Face.set_blend_shape_value(eyelids, smoothstep(0., .88, shut))
            if next_blink <= 0:
                next_blink = 2.89 + randf() * 2.83
    if blink > 0:
        blink = maxf(0., blink - dt)
        flash.set_shader_parameter("amount", .83 * blink / flash_length)
        if blink <= 0:
            for part in parts.values():
                part.material_overlay = null
    speed = lerpf(speed, move_speed, 1. - exp(-dt * 17.))
    if pose == "":
        if not tree.active:
            player.stop()
            tree.active = true
        tree.set("parameters/blend_position", speed)
        var factor := 1. if role == "player" else clampf(speed / 2.18, .59, 1.157) if speed > 1. else 1.
        tree.advance(dt * factor)
    else:
        if tree.active:
            tree.active = false
        if current != pose:
            player.play(pose, 0. if movement else .046)
            loop_t = 0.0
        loop_t += dt
        if phase >= 0:
            player.advance(dt)
            player.seek(clampf(phase, 0., .999) * player.current_animation_length, true)
        else:
            player.advance(dt)
    if movement:
        movement.animate(skeleton, parts.Face, dt, global_rotation.y, move_speed, pose)
    if reaction:
        reaction.pose(skeleton, dt)
        if not movement and eyelids >= 0 and reaction.face > .03:
            parts.Face.set_blend_shape_value(eyelids, reaction.face)
    current = pose


func wear(model_name: String, bone_name: String, collection: PackedScene = COSTUMES) -> void:
    var items := collection.instantiate()
    var o: MeshInstance3D = items.find_child(model_name, true, false)
    if o:
        o.owner = null
        o.get_parent().remove_child(o)
        var where := socket(bone_name)
        where.add_child(o)
        o.transform = (
            skeleton.get_bone_global_rest(skeleton.find_bone(bone_name)).affine_inverse() * o.transform
        )
        parts[model_name] = o
    items.free()


func fade_near(amt: float) -> void:
    if absf(amt - fade_amount) < .005:
        return
    fade_amount = amt
    for model_part: MeshInstance3D in parts.values():
        model_part.transparency = amt
