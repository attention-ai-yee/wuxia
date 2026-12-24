"""Create a native UE5 level, assets and autoplaying Level Sequence.
The launcher invokes this via -ExecutePythonScript with a dedicated project.
Nothing is created outside /Game/Qingxi and this project's Saved directory.
"""

from pathlib import Path
import json, math, sys, traceback

import unreal as u

PY = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_content_dir())) / "Python"
sys.path.insert(0, str(PY))
from qx_assets import (
    ROOT,
    ART,
    DB,
    STAGE,
    EDGES,
    REPORT,
    BASE,
    AS,
    TOOLS,
    save,
    import_geometry,
    import_motion,
    animate_face,
    materials,
    assign_materials,
    import_one,
    safe,
    warn,
    set_properties,
)
from qx_shots import FPS, END, CAMERAS, hero, camera, flurry

LEVEL = u.get_editor_subsystem(u.LevelEditorSubsystem)
ACTORS = u.get_editor_subsystem(u.EditorActorSubsystem)
EDIT = u.get_editor_subsystem(u.UnrealEditorSubsystem)
HERE = ROOT / "Saved" / "Jianyin"
HERE.mkdir(exist_ok=True, parents=True)
ZERO = u.Vector(0.0, 0.0, 0.0)
NEUTRAL = u.Rotator(0.0, 0.0, 0.0)
AXES = []
HANDED = 1.0
PROPS = 1.0
WALKABLE = {
    "SM_SlateLane",
    "SM_Harbour",
    "SM_Bridge",
    "SM_Inn",
    "SM_Shop",
    "SM_Gate",
    "SM_Stall",
    "SM_Pagoda",
    "SM_Pavilion",
    "SM_Ferry",
    "SM_MirrorRiver",
}


def checkpoint(name):
    u.log("[Qingxi] " + name)
    REPORT["step"] = name
    payload = json.dumps(REPORT, ensure_ascii=False, indent=2)
    # Keep the most recent playable level available during a lighting pass.
    # A failed import must not strand the player without a launch target.
    for key in ["build-status", "import"] if REPORT.get("ready") else ["build-status"]:
        draft = HERE / (key + ".tmp")
        draft.write_text(payload, encoding="utf-8")
        draft.replace(HERE / (key + ".json"))


def vtuple(v):
    return [float(v.x), float(v.y), float(v.z)]


def length(vec):
    return math.sqrt(sum(v * v for v in vec))


def position(point):
    return u.Vector(
        *[sum(axis[i] * distance * 100.0 for axis, distance in zip(AXES, point)) for i in range(3)]
    )


def spawn(cls, label, pos=ZERO, rot=NEUTRAL):
    item = ACTORS.spawn_actor_from_class(cls, pos, rot)
    if item is None:
        raise RuntimeError("Could not spawn " + label)
    item.set_actor_label(label)
    return item


def set_prop(mesh, label, location=ZERO, rotation=NEUTRAL, scale=1.0, moving=False):
    o = spawn(u.StaticMeshActor, label, location, rotation)
    c = o.get_component_by_class(u.StaticMeshComponent)
    c.set_mobility(u.ComponentMobility.MOVABLE if moving else u.ComponentMobility.STATIC)
    if not c.set_static_mesh(mesh) and c.get_editor_property("static_mesh") != mesh:
        raise RuntimeError("Cannot attach " + label)
    c.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    o.set_actor_scale3d(u.Vector(scale, scale, scale))
    return o


def calibrate(meshes):
    # A three-metre measured offset per axis accounts for the FBX import
    # transform, including mirroring. Do not guess the character's forward axis.
    global HANDED, PROPS
    for key in ["East", "North", "Up"]:
        marker = set_prop(meshes["SM_Check" + key], "Measure_" + key)
        center, _ = marker.get_actor_bounds(False)
        xyz = vtuple(center)
        scale = length(xyz)
        if scale < 0.001:
            raise ValueError("FBX pivot was recentered for " + key)
        AXES.append([round(v / scale, 6) for v in xyz])
        ACTORS.destroy_actor(marker)
    HANDED = AXES[0][0] * AXES[1][1] - AXES[0][1] * AXES[1][0]
    PROPS = 300.0 / scale
    if abs(HANDED) < 0.99 or AXES[2][2] < 0.99:
        raise RuntimeError("FBX orientation not Z-up: " + repr(AXES))
    REPORT.update(axes=AXES, scale=PROPS)
    checkpoint("Axis and scale check")


def stage_collision(meshes):
    """Keep the doorways and curved tile beds accessible to the camera and player."""
    for name in WALKABLE:
        mesh = meshes[name]
        body = mesh.get_editor_property("body_setup")
        if body is None:
            body = u.BodySetup(outer=mesh)
            mesh.set_editor_property("body_setup", body)
        body.set_editor_property("collision_trace_flag", u.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
        save(mesh)
    REPORT["collidable"] = sorted(WALKABLE)


def virtualize_scenery(meshes):
    """Choose dense, opaque scenery. Keep the original walkable triangles for physics."""
    subsystem = u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
    report = []
    for key in (
        "SM_Inn",
        "SM_Shop",
        "SM_Gate",
        "SM_Bridge",
        "SM_Stall",
        "SM_Pavilion",
        "SM_Pagoda",
        "SM_Lantern",
        "SM_SlateLane",
        "SM_Signboards",
        "SM_Harbour",
        "SM_Ferry",
        "SM_RedMaple",
        "SM_Bamboo",
    ):
        mesh = meshes[key]
        settings = subsystem.get_nanite_settings(mesh)
        if not settings.get_editor_property("enabled"):
            settings.set_editor_property("enabled", True)
            if key in ("SM_RedMaple", "SM_Bamboo"):
                settings.set_editor_property("shape_preservation", u.NaniteShapePreservation.PRESERVE_AREA)
            if key in WALKABLE:
                set_properties(
                    settings,
                    fallback_target=u.NaniteFallbackTarget.PERCENT_TRIANGLES,
                    fallback_percent_triangles=1.0,
                )
            subsystem.set_nanite_settings(mesh, settings, True)
            save(mesh)
        report.append(key)
    REPORT["nanite"] = report


def direction(vec):
    return u.MathLibrary.find_look_at_rotation(ZERO, position(vec))


def add_lighting(evening):
    spawn(u.SkyAtmosphere, "AutumnSky")
    sun_ray = (-19.8, -114.3, -32.7) if evening else (-5.4, -17.2, -13.8)
    sun = spawn(
        u.DirectionalLight,
        "Moonlight" if evening else "SunThroughLeaves",
        position((0.0, 7.0, 15.0)),
        direction(sun_ray),
    )
    c = sun.get_component_by_class(u.DirectionalLightComponent)
    c.set_mobility(u.ComponentMobility.MOVABLE)
    c.set_intensity(1.81 if evening else 6.5)
    c.set_light_color(
        u.LinearColor(0.213, 0.503, 1.0, 1.0) if evening else u.LinearColor(1.0, 0.757, 0.517, 1.0)
    )
    safe(c, "light_source_angle", 3.18)
    safe(c, "atmosphere_sun_light", True)
    safe(c, "forward_shading_priority", 1)
    # Cool reflected light from the open end of the market keeps the ink cloak
    # legible under the tree canopy and the face readable beneath the brim.
    bounce_sun = spawn(
        u.DirectionalLight, "RiverSkylight", position((0.0, -17.0, 7.0)), direction((0.19, 1.0, -0.82))
    )
    bounced = bounce_sun.get_component_by_class(u.DirectionalLightComponent)
    bounced.set_mobility(u.ComponentMobility.MOVABLE)
    bounced.set_cast_shadows(False)
    bounced.set_intensity(1.21 if evening else 1.54)
    bounced.set_light_color(u.LinearColor(0.525, 0.721, 1.0, 1.0))
    safe(bounced, "atmosphere_sun_light", False)
    sky = spawn(u.SkyLight, "ColdSky", position((0.0, 2.0, 10.0)))
    skylight = sky.get_component_by_class(u.SkyLightComponent)
    skylight.set_mobility(u.ComponentMobility.MOVABLE)
    skylight.set_intensity(3.15 if evening else 3.19)
    safe(skylight, "real_time_capture", True)
    fog = spawn(u.ExponentialHeightFog, "JadeMist", position((0.0, 0.0, 0.4)))
    f = fog.get_component_by_class(u.ExponentialHeightFogComponent)
    f.set_fog_density(0.048 if evening else 0.052)
    f.set_fog_height_falloff(0.112)
    f.set_start_distance(364.0)
    f.set_volumetric_fog(True)
    f.set_volumetric_fog_extinction_scale(1.66)
    safe(f, "volumetric_fog_distance", 11300.0)
    safe(f, "volumetric_fog_scattering_distribution", 0.29)
    haze = u.LinearColor(0.058, 0.119, 0.246, 1.0) if evening else u.LinearColor(0.372, 0.509, 0.617, 1.0)
    safe(f, "fog_inscattering_luminance", haze)
    for i, data in enumerate(STAGE["lights"] + (STAGE["evening"]["lights"] if evening else [])):
        xyz = list(data["location"])
        xyz[0] += 0.28 if xyz[0] < 0.0 else -0.28
        xyz[2] -= 0.086
        o = spawn(u.PointLight, "Lantern_%02d" % i, position(xyz))
        light = o.get_component_by_class(u.PointLightComponent)
        light.set_mobility(u.ComponentMobility.MOVABLE)
        light.set_cast_shadows(False)
        light.set_light_color(u.LinearColor(1.0, 0.212, 0.042, 1.0))
        light.set_intensity(data["watts"] * (0.103 if evening else 0.029))
        light.set_attenuation_radius(337.0 if evening else 254.0)
        safe(light, "source_radius", 14.0)
    bounce = [
        ("EmbroideredRim", (2.6, 2.18, 3.74), (0.614, 0.807, 1.0, 1.0), 762.0),
        ("CloakFill", (-3.38, -2.23, 4.28), (1.0, 0.811, 0.594, 1.0), 431.0),
        ("FaceBounce", (-0.8, 2.41, 1.55), (1.0, 0.8, 0.64, 1.0), 134.0),
    ]
    if evening:
        bounce = [
            ("RimOnTheWater", (2.24, 2.7, 3.07), (0.22, 0.51, 1.0, 1.0), 125.0),
            ("FerryLamp", (-3.31, -1.4, 2.93), (1.0, 0.37, 0.14, 1.0), 79.0),
            ("LightUnderHat", (-0.9, 2.12, 1.71), (1.0, 0.524, 0.233, 1.0), 16.0),
        ]
    for name, xyz, hue, energy in bounce:
        spot = (xyz[0], xyz[1] + (36.0 if evening else 0.0), xyz[2])
        o = spawn(u.RectLight, name, position(spot), direction((-xyz[0], -xyz[1], 1.36 - xyz[2])))
        light = o.get_component_by_class(u.RectLightComponent)
        light.set_mobility(u.ComponentMobility.MOVABLE)
        light.set_light_color(u.LinearColor(*hue))
        light.set_cast_shadows(False)
        light.set_intensity(
            energy * (0.093 if evening else 0.026 if name in ("CloakFill", "FaceBounce") else 0.012)
        )
        safe(light, "source_width", 152.0)
        safe(light, "source_height", 180.0)
        safe(light, "attenuation_radius", 628.0)
    volume = spawn(u.PostProcessVolume, "QingxiWarmPaper")
    volume.set_editor_property("unbound", True)
    pp = volume.get_editor_property("settings")
    for key, value in [
        ("auto_exposure_min_brightness", 0.0),
        ("auto_exposure_max_brightness", 0.0),
        ("auto_exposure_bias", 0.145 if evening else -0.075),
        ("vignette_intensity", 0.245),
        ("bloom_intensity", 0.258),
        ("motion_blur_amount", 0.182),
        ("color_saturation", u.Vector4(0.953, 0.941, 0.956, 0.91)),
    ]:
        if safe(pp, "override_" + key, True):
            safe(pp, key, value)
    volume.set_editor_property("settings", pp)
    if hasattr(skylight, "recapture_sky"):
        skylight.recapture_sky()


def riverside_audio(evening):
    """Keep the cue for the sword sequence separate from free exploration."""
    stems = {
        ("QX_Moon" if evening else "QX_Valley"): ((0.0, 0.0, 1.0), 0.54),
        ("QX_NightAir" if evening else "QX_Air"): ((0.0, 6.0, 3.0), 0.6),
        "QX_Stream": ((-4.2, 48.0, -0.83), 0.35),
    }
    sounds = json.loads((ART / "Audio/sounds.json").read_text(encoding="utf8"))
    REPORT["exploration_audio"] = {}
    for name in sounds:
        wave = import_one(ART / "Audio" / (name + ".wav"), "Sound", u.SoundWave)
        REPORT["exploration_audio"][name] = wave.get_path_name()
        if name not in stems:
            continue
        where, volume = stems[name]
        wave.set_editor_property("looping", True)
        save(wave)
        actor = spawn(u.AmbientSound, name, position(where))
        comp = actor.get_component_by_class(u.AudioComponent)
        set_properties(
            comp,
            sound=wave,
            volume_multiplier=volume,
            auto_activate=True,
            allow_spatialization=name == "QX_Stream",
        )
        if name == "QX_Stream":
            falloff = comp.get_editor_property("attenuation_overrides")
            set_properties(
                falloff,
                attenuate=True,
                spatialize=True,
                attenuation_shape_extents=u.Vector(930.0, 0.0, 0.0),
                falloff_distance=3550.0,
            )
            set_properties(comp, override_attenuation=True, attenuation_overrides=falloff)


def motion_track(binding, first, last, fn):
    track = binding.add_track(u.MovieScene3DTransformTrack)
    section = track.add_section()
    section.set_range(first, last)
    channels = section.get_all_channels()
    if len(channels) < 9:
        raise RuntimeError("Invalid transform channels")
    previous = None
    for tick in range(first, last):
        loc, angle, scale = fn(tick)
        yaw = float(angle.yaw)
        if previous is not None:
            yaw = previous + ((yaw - previous + 180.0) % 360.0) - 180.0
        previous = yaw
        values = [loc.x, loc.y, loc.z, angle.roll, angle.pitch, yaw, scale, scale, scale]
        for chan, val in zip(channels, values):
            chan.add_key(u.FrameNumber(tick), float(val), interpolation=u.MovieSceneKeyInterpolation.LINEAR)


def sequencer(seq, principal, clips, leaf_actor, meshes):
    seq.set_display_rate(u.FrameRate(numerator=FPS, denominator=1))
    seq.set_playback_start(0)
    seq.set_playback_end(END)
    binding = seq.add_possessable(principal)
    track = binding.add_track(u.MovieSceneSkeletalAnimationTrack)
    section = track.add_section()
    params = section.get_editor_property("params")
    set_properties(params, animation=clips["QingxiDemo"])
    section.set_editor_property("params", params)
    section.set_range(0, END)
    motion_track(binding, 0, END, lambda t: (position(hero(t)), NEUTRAL, 1.0))
    if leaf_actor:
        leaf_binding = seq.add_possessable(leaf_actor)
        motion_track(
            leaf_binding,
            0,
            END,
            lambda t: (position(flurry(t)), NEUTRAL, PROPS),
        )
    for cue in EDGES["cues"]:
        anchor = position(cue["location"])
        blade = set_prop(meshes[cue["mesh"]], cue["mesh"], anchor, NEUTRAL, 0.0001, True)
        blade.get_component_by_class(u.StaticMeshComponent).set_cast_shadow(False)
        target = seq.add_possessable(blade)
        # A clipped, feathered curve avoids full-frame flashes at camera cuts.
        section = target.add_track(u.MovieScene3DTransformTrack).add_section()
        section.set_range(0, END)
        channels = section.get_all_channels()
        for ch, val in zip(channels[:6], [anchor.x, anchor.y, anchor.z, 0.0, 0.0, 0.0]):
            ch.set_default(val)
        keys = [
            (0, 0.0001),
            (cue["on"] - 1, 0.0001),
            (cue["on"], 0.979),
            (cue["off"] - 1, 1.02),
            (cue["off"], 0.0001),
            (END - 1, 0.0001),
        ]
        for ch in channels[6:9]:
            for tick, amount in keys:
                ch.add_key(
                    u.FrameNumber(tick),
                    float(amount * PROPS),
                    interpolation=u.MovieSceneKeyInterpolation.LINEAR,
                )
    REPORT["edge_strips"] = len(EDGES["cues"])
    cuts = seq.add_track(u.MovieSceneCameraCutTrack)
    for i, shot in enumerate(CAMERAS):
        start, stop = shot[:2]

        def camera_pose(t):
            eye, look, _, _ = camera(shot, t)
            eye, look = position(eye), position(look)
            return eye, u.MathLibrary.find_look_at_rotation(eye, look), 1.0

        location, rotation, _ = camera_pose(start)
        cam = spawn(u.CineCameraActor, "Lens_%02d" % (i + 1), location, rotation)
        comp = cam.get_cine_camera_component()
        comp.set_mobility(u.ComponentMobility.MOVABLE)
        filmback = comp.get_editor_property("filmback")
        set_properties(filmback, sensor_width=36.0, sensor_height=20.25)
        comp.set_editor_property("filmback", filmback)
        set_properties(comp, current_focal_length=float(shot[6]), current_aperture=float(shot[7]))
        focus = comp.get_editor_property("focus_settings")
        tracking = u.CameraTrackingFocusSettings(
            actor_to_track=principal, relative_offset=position((0.0, 0.039, 1.574 if i == 1 else 1.23))
        )
        set_properties(
            focus,
            focus_method=u.CameraFocusMethod.TRACKING,
            tracking_focus_settings=tracking,
            smooth_focus_changes=False,
        )
        comp.set_editor_property("focus_settings", focus)
        binding = seq.add_possessable(cam)
        motion_track(binding, start, stop, camera_pose)
        cut = cuts.add_section()
        cut.set_range(start, stop)
        cut.set_camera_binding_id(seq.get_binding_id(binding))
        if i == 0:
            safe(cam, "auto_activate_for_player", u.AutoReceiveInput.PLAYER0)
            # The spectator's collision sphere is visible from a cutaway camera.
            # Keep the pawn below the river throughout the cinematic.
            spawn(u.PlayerStart, "Viewpoint", position((0.0, -9.0, -23.0)), rotation)
            EDIT.set_level_viewport_camera_info(location, rotation)
    soundfile = ART / "Audio/QingxiDemo.wav"
    if soundfile.exists():
        sound = import_one(soundfile, "Sound", u.SoundWave)
        audio = seq.add_track(u.MovieSceneAudioTrack).add_section()
        audio.set_sound(sound)
        audio.set_range(0, END)
        REPORT["sound"] = sound.get_path_name()
    save(seq)
    player = spawn(u.LevelSequenceActor, "Qingxi_Show")
    player.set_sequence(seq)
    opts = player.get_editor_property("playback_settings")
    set_properties(opts, auto_play=True, loop_count=u.MovieSceneSequenceLoopCount(value=-1))
    player.set_editor_property("playback_settings", opts)
    REPORT["frames"] = END
    REPORT["cameras"] = len(cuts.get_sections())
    if REPORT["cameras"] != len(CAMERAS):
        raise RuntimeError("Missing camera cut")


def render_preset(take):
    name = "MRQ_Sword_%03d" % take
    preset = TOOLS.create_asset(
        name, BASE + "/Scenes", u.MoviePipelinePrimaryConfig, u.MoviePipelinePrimaryConfigFactory()
    )
    if preset is None:
        raise RuntimeError("Cannot make render preset")
    add = preset.find_or_add_setting_by_class
    add(u.MoviePipelineDeferredPassBase)
    add(u.MoviePipelineImageSequenceOutput_PNG)
    o = add(u.MoviePipelineOutputSetting)
    set_properties(
        o,
        output_directory=u.DirectoryPath(path="{project_dir}/Saved/MovieRenders/" + name),
        file_name_format="Qingxi_{frame_number_rel}",
        output_resolution=u.IntPoint(1920, 1080),
        zero_pad_frame_numbers=4,
        override_existing_output=True,
    )
    aa = add(u.MoviePipelineAntiAliasingSetting)
    set_properties(
        aa, engine_warm_up_count=40, render_warm_up_count=12, spatial_sample_count=1, temporal_sample_count=1
    )
    save(preset)
    REPORT["render_preset"] = preset.get_path_name()
    REPORT["render_folder"] = "Saved/MovieRenders/" + name


def build():
    checkpoint("Reading exports")
    for folder in ("Materials", "Actions", "Hero", "Town", "Scenes", "Sound", "Textures"):
        if not AS.does_directory_exist(BASE + "/" + folder):
            AS.make_directory(BASE + "/" + folder)
    meshes = import_geometry()
    checkpoint("Imported geometry")
    hero_mesh = meshes["SK_ShenXingzhou"]
    clips = import_motion(hero_mesh)
    for key in ("QingxiDemo", "Idle", "Ready"):
        animate_face(hero_mesh, clips[key], key)
    checkpoint("Imported and checked actions")
    assign_materials(meshes, materials())
    virtualize_scenery(meshes)
    stage_collision(meshes)
    checkpoint("Assigned native materials")
    # Make new maps for successive lighting passes rather than overwriting a
    # hand-edited level or a take the user has already reviewed.
    take = 1
    while True:
        map_name = BASE + "/Scenes/L_Qingxi_%03d" % take
        sequence_name = "LS_Sword_%03d" % take
        if (
            not AS.does_asset_exist(map_name)
            and not AS.does_asset_exist(BASE + "/Scenes/" + sequence_name)
            and not AS.does_asset_exist(BASE + "/Scenes/L_Jianghu_%03d" % take)
            and not AS.does_asset_exist(BASE + "/Scenes/L_Moon_%03d" % take)
        ):
            break
        take += 1
    free_map = BASE + "/Scenes/L_Jianghu_%03d" % take
    if not LEVEL.new_level(free_map):
        raise RuntimeError("Cannot create " + free_map)
    calibrate(meshes)
    populate(meshes, hero_mesh, clips, True)
    if not LEVEL.save_current_level():
        raise RuntimeError("Inspection level did not save")
    REPORT["free_map"] = free_map
    moon_map = BASE + "/Scenes/L_Moon_%03d" % take
    if not LEVEL.new_level(moon_map):
        raise RuntimeError("Cannot create " + moon_map)
    populate(meshes, hero_mesh, clips, True, evening=True)
    if not LEVEL.save_current_level():
        raise RuntimeError("Cannot save moonlit ferry level")
    REPORT["moon_map"] = moon_map
    if not LEVEL.new_level(map_name):
        raise RuntimeError("Cannot create " + map_name)
    principal, leaf_actor = populate(meshes, hero_mesh, clips, False)
    checkpoint("Built street and lighting")
    seq = TOOLS.create_asset(sequence_name, BASE + "/Scenes", u.LevelSequence, u.LevelSequenceFactoryNew())
    if seq is None:
        raise RuntimeError("Cannot create sequence")
    sequencer(seq, principal, clips, leaf_actor, meshes)
    REPORT["map"] = map_name
    REPORT["sequence"] = seq.get_path_name()
    REPORT["actor_count"] = len(ACTORS.get_all_level_actors())
    if not LEVEL.save_current_level():
        raise RuntimeError("Level save failed")
    AS.save_directory(BASE, True, True)
    if not AS.does_asset_exist(map_name) or not AS.does_asset_exist(free_map):
        raise RuntimeError("Level not saved")
    if len(clips) != len(DB["actions"]):
        raise RuntimeError("Clip inventory mismatch")
    try:
        render_preset(take)
    except Exception as err:
        warn("Unable to generate an MRQ preset: " + str(err))
    REPORT["ready"] = True
    checkpoint("Native level and sequence saved")


def populate(meshes, hero_mesh, clips, inspection, evening=False):
    leaf_actor = None
    entries = STAGE["actors"] + (STAGE["evening"]["actors"] if evening else [])
    entries += [
        dict(mesh="SM_Bamboo", location=(s * x, y, -0.231), scale=k, yaw=s * a)
        for s in (-1.0, 1.0)
        for x, y, k, a in [
            (5.57, -22.54, 1.18, 37.0),
            (4.83, -23.53, 1.34, 174.0),
            (7.44, -22.02, 1.44, 86.0),
        ]
    ]
    for i, item in enumerate(entries):
        key = item["mesh"]
        label = key[3:] + "_%03d" % i
        rot = u.Rotator(roll=0.0, pitch=0.0, yaw=HANDED * float(item["yaw"]))
        instance = set_prop(
            meshes[key], label, position(item["location"]), rot, item["scale"] * PROPS, key == "SM_Breeze"
        )
        if key == "SM_Breeze":
            leaf_actor = instance
        if inspection and key in WALKABLE:
            solid = instance.get_component_by_class(u.StaticMeshComponent)
            solid.set_collision_profile_name("BlockAll")
            solid.set_collision_enabled(u.CollisionEnabled.QUERY_ONLY)
        if key in (
            "SM_WetPatches",
            "SM_FallenLeaves",
            "SM_Breeze",
            "SM_Fireflies",
            "SM_RiceMoon",
            "SM_MirrorRiver",
            "SM_JadeRange",
            "SM_SlateLane",
        ):
            instance.get_component_by_class(u.StaticMeshComponent).set_cast_shadow(False)
    start = (0.0, 36.0 if evening else 0.0, 0.008) if inspection else hero(0)
    principal = spawn(u.SkeletalMeshActor, "ShenXingzhou", position(start))
    component = principal.get_component_by_class(u.SkeletalMeshComponent)
    component.set_mobility(u.ComponentMobility.MOVABLE)
    component.set_skeletal_mesh_asset(hero_mesh)
    component.set_animation_mode(u.AnimationMode.ANIMATION_SINGLE_NODE)
    component.set_editor_property(
        "animation_data",
        u.SingleAnimationPlayData(
            anim_to_play=clips["Ready" if evening or not inspection else "Idle"],
            saved_looping=True,
            saved_playing=True,
            saved_position=0.0,
            saved_play_rate=1.0,
        ),
    )
    component.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    REPORT["height_extent_cm"] = vtuple(principal.get_actor_bounds(False)[1])
    add_lighting(evening)
    if inspection:
        riverside_audio(evening)
        loc = position((-1.08, 32.12, 1.31) if evening else (-1.11, 2.47, 1.29))
        target = (0.29, 37.61, 1.77) if evening else (0.16, 0.03, 1.36)
        rot = u.MathLibrary.find_look_at_rotation(loc, position(target))
        spawn(u.PlayerStart, "LookAround", loc, rot)
        EDIT.set_level_viewport_camera_info(loc, rot)
    return principal, leaf_actor


try:
    build()
except Exception:
    REPORT["ready"] = False
    REPORT["exception"] = traceback.format_exc()
    checkpoint("Import interrupted")
    u.log_error(REPORT["exception"])
    raise
