extends MeshInstance3D
## One post surface in the shared 3D world. HUD and targeting effects draw after it.
const INK = preload("res://ink/pigment.gdshader")
const SCROLL = preload("res://ink/shore.png")
const GRAIN = preload("res://ink/xuan.png")
const NAMES := ["原画", "青墨淡彩", "浓墨留朱"]
var material := ShaderMaterial.new()
var style := 1
var hour_tint := -1.
var showing_title := false


func _ready() -> void:
    var sheet := QuadMesh.new()
    sheet.size = Vector2(2, 2)
    mesh = sheet
    material.shader = INK
    material.render_priority = -112
    material.set_shader_parameter("xuan", GRAIN)
    material.set_shader_parameter("scroll", SCROLL)
    material_override = material
    cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    gi_mode = GeometryInstance3D.GI_MODE_DISABLED
    ignore_occlusion_culling = true
    extra_cull_margin = 800.
    apply(style)
    set_time(0., true)


func apply(which: int) -> void:
    style = posmod(which, 3)
    visible = style != 0
    RenderingServer.global_shader_parameter_set("jy_ink", float(style))


func set_time(dusk: float, is_title: bool) -> void:
    if absf(hour_tint - dusk) > .002:
        hour_tint = dusk
        RenderingServer.global_shader_parameter_set("jy_evening", hour_tint)
    if showing_title != is_title:
        showing_title = is_title
        material.set_shader_parameter("portrait", is_title)
