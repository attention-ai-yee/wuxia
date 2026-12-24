"""Native player actor setup used once the editor-side graph has compiled."""

from pathlib import Path
import unreal as u

ROOT = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
HERE = ROOT / "Saved/Jianyin"
BASE = "/Game/Qingxi"
ACTORS = u.get_editor_subsystem(u.EditorActorSubsystem)
LIB = u.get_editor_subsystem(u.EditorAssetSubsystem)
LEVEL = u.get_editor_subsystem(u.LevelEditorSubsystem)
EDIT = u.get_editor_subsystem(u.UnrealEditorSubsystem)
TOOLS = u.AssetToolsHelpers.get_asset_tools()
SUB = u.get_engine_subsystem(u.SubobjectDataSubsystem)
DATA = u.SubobjectDataBlueprintFunctionLibrary
V = u.Vector


def props(obj, **values):
    for prop, val in values.items():
        obj.set_editor_property(prop, val)
    return obj


def camera_arm(bp, ink):
    handles = SUB.k2_gather_subobject_data_for_blueprint(bp)

    def component(typ, name, parent):
        for handle in SUB.k2_gather_subobject_data_for_blueprint(bp):
            info = DATA.get_data(handle)
            if str(DATA.get_display_name(info)).removesuffix("_GEN_VARIABLE") == name:
                return handle, DATA.get_object_for_blueprint(info, bp)
        opts = u.AddNewSubobjectParams(parent_handle=parent, new_class=typ, blueprint_context=bp)
        handle, fail = SUB.add_new_subobject(opts)
        if not DATA.is_handle_valid(handle):
            raise RuntimeError(str(fail))
        SUB.rename_subobject(handle, u.Text(name))
        info = DATA.get_data(handle)
        return handle, DATA.get_object_for_blueprint(info, bp)

    arm, mount = component(u.SpringArmComponent, "ShoulderMount", handles[0])
    tune_arm(mount)
    _, cam = component(u.CameraComponent, "TravelerLens", arm)
    props(cam, field_of_view=73.0, use_pawn_control_rotation=False)
    _, ribbon = component(u.ProceduralMeshComponent, "InkStroke", handles[0])
    ribbon.set_material(0, ink)
    ribbon.set_cast_shadow(False)
    ribbon.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    u.BlueprintEditorLibrary.compile_blueprint(bp)


def tune_arm(mount):
    props(
        mount,
        target_arm_length=456.0,
        target_offset=V(0.0, 0.0, 24.0),
        socket_offset=V(0.0, 26.0, 2.0),
        use_pawn_control_rotation=True,
        do_collision_test=True,
        probe_size=10.0,
        enable_camera_lag=True,
        camera_lag_speed=17.0,
        camera_lag_max_distance=62.0,
        enable_camera_rotation_lag=True,
        camera_rotation_lag_speed=25.0,
    )


def player(bp, start, forward, model, abp):
    rot = u.MathLibrary.find_look_at_rotation(V(0.0, 0.0, 0.0), forward)
    hero = ACTORS.spawn_actor_from_class(bp.generated_class(), start, rot)
    hero.set_actor_label("ShenXingzhou_Player")
    arc = hero.get_component_by_class(u.ProceduralMeshComponent)
    arc.set_material(0, LIB.load_asset(BASE + "/Materials/M_PaleJadeStroke"))
    arc.set_cast_shadow(False)
    arc.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    if (
        len(hero.get_components_by_class(u.SpringArmComponent)) != 1
        or len(hero.get_components_by_class(u.CameraComponent)) != 1
    ):
        raise RuntimeError("Each playable character must have exactly one camera arm and one lens")
    mount = hero.get_component_by_class(u.SpringArmComponent)
    cam = hero.get_component_by_class(u.CameraComponent)
    tune_arm(mount)
    props(cam, field_of_view=73.0, use_pawn_control_rotation=False)
    props(
        hero,
        auto_possess_player=u.AutoReceiveInput.PLAYER0,
        use_controller_rotation_yaw=False,
        use_controller_rotation_pitch=False,
        use_controller_rotation_roll=False,
        jump_max_count=2,
    )
    cap = hero.get_component_by_class(u.CapsuleComponent)
    cap.set_capsule_size(31.0, 90.0, True)
    mesh = hero.get_component_by_class(u.SkeletalMeshComponent)
    mesh.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    mesh.set_skeletal_mesh_asset(model)
    mesh.set_relative_location(V(0.0, 0.0, -89.0), False, False)
    mesh.set_relative_rotation(u.Rotator(roll=0.0, pitch=0.0, yaw=-rot.yaw), False, False)
    mesh.set_animation_mode(u.AnimationMode.ANIMATION_BLUEPRINT)
    mesh.set_anim_instance_class(abp.generated_class())
    move = hero.get_component_by_class(u.CharacterMovementComponent)
    props(
        move,
        max_walk_speed=341.0,
        gravity_scale=2.142857,
        air_control=0.81,
        max_acceleration=2517.0,
        braking_deceleration_walking=2350.0,
        ground_friction=8.2,
        jump_z_velocity=785.0,
        rotation_rate=u.Rotator(roll=0.0, pitch=0.0, yaw=791.0),
        orient_rotation_to_movement=True,
        max_step_height=42.0,
        use_controller_desired_rotation=False,
    )
    move.set_walkable_floor_angle(57.0)
    return hero


def build_level(bp, abp, source, evening):
    original = source["moon_map" if evening else "free_map"]
    prefix = "L_WanderMoon_" if evening else "L_Wander_"
    take = 1
    while LIB.does_asset_exist(BASE + "/Scenes/" + prefix + f"{take:03d}"):
        take += 1
    playable = BASE + "/Scenes/" + prefix + f"{take:03d}"
    if not LEVEL.load_level(original):
        raise RuntimeError("Cannot open " + original)
    if not u.EditorLoadingAndSavingUtils.save_map(EDIT.get_editor_world(), playable):
        raise ValueError("Map duplication failed")
    if EDIT.get_editor_world().get_path_name().split(".")[0] != playable:
        if not u.EditorLoadingAndSavingUtils.load_map(playable):
            raise RuntimeError("Saved copy did not reopen " + playable)
    world = EDIT.get_editor_world()
    if world.get_path_name().split(".")[0] != playable:
        raise ValueError("Unsafe map name " + world.get_path_name())
    for obj in ACTORS.get_all_level_actors():
        if isinstance(obj, u.SkeletalMeshActor):
            if not ACTORS.destroy_actor(obj):
                raise RuntimeError("Cannot swap the study model")
    north = V(*source["axes"][1])
    player(
        bp,
        north * (3470.0 if evening else -620.0) + V(0.0, 0.0, 96.0),
        north,
        LIB.load_asset(source["meshes"]["SK_ShenXingzhou"]),
        abp,
    )
    if not LEVEL.save_current_level():
        raise RuntimeError("Unable to save the playtest map")
    return playable
