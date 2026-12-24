"""Build the two playable C++ levels and import the sword practice set."""
import hashlib
import json
from pathlib import Path
import unreal as u
from qx_assets import ART, AS, MAT, BASE, TOOLS, fbx_options, import_one, save, set_properties, token
from qx_player import LEVEL, ACTORS, EDIT, HERE

FILES = ART / 'Duel'
DATA = json.loads((FILES / 'duel.json').read_text(encoding='utf8'))
SCENE = json.loads((HERE / 'import.json').read_text(encoding='utf8'))
REPORT = {'owner_map': SCENE['map'], 'clips': {}, 'sounds': [], 'hashes': {}}
LAST = json.loads((HERE / 'duel.json').read_text(encoding='utf8')) if (HERE / 'duel.json').exists() else {}


def load(name):
    obj = AS.load_asset(name)
    if not obj:
        raise ValueError('Cannot load ' + name)
    return obj


def import_checked(entry, cls, opts=None):
    file = FILES / entry['file']
    digest = hashlib.sha256(file.read_bytes()).hexdigest()
    if digest != entry.get('sha256', digest):
        raise ValueError('Unexpected source change for ' + file.name)
    group = 'Duel/Jianghu' if file.suffix=='.fbx' else 'Duel'
    dest = BASE+'/'+group+'/'+file.stem
    if AS.does_asset_exist(dest) and LAST.get('hashes', {}).get(file.name, digest) != digest:
        task = set_properties(u.AssetImportTask(), filename=str(file), destination_path=BASE+'/'+group,
                              destination_name=file.stem, automated=True, replace_existing=True,
                              replace_existing_settings=True, save=True)
        if opts:
            set_properties(task,options=opts,factory=u.FbxFactory())
        TOOLS.import_asset_tasks([task])
        if not task.get_editor_property('imported_object_paths'):
            raise RuntimeError('Reimport failed for ' + file.name)
    REPORT['hashes'][file.name] = digest
    return import_one(file,group,cls,opts)


def clothes(mesh):
    # The master's eyebrow material is affected by the blink and resolve
    # curves. Cook that shader permutation before the first playable frame.
    solid = load(BASE+'/Materials/M_Qingxi_Solid')
    usage = u.MaterialUsage.MATUSAGE_MORPH_TARGETS
    if not MAT.has_material_usage(solid,usage):
        MAT.set_base_material_usage(solid,usage,True)
        MAT.recompile_material(solid)
    save(solid)
    original = {token(i.split('.',1)[1]): path for i,path in SCENE['materials'].items() if i.startswith('SK_ShenXingzhou.')}
    palette = {token(n): spec for n,spec in DATA['master']['overrides'].items()}
    slots = list(mesh.get_editor_property('materials'))
    for slot in slots:
        key = token(slot.get_editor_property('material_slot_name'))
        if key in palette:
            spec = palette[key]
            name = 'MI_Guhong_'+key
            path = BASE+'/Duel/'+name
            mi = load(path) if AS.does_asset_exist(path) else TOOLS.create_asset(
                name, BASE+'/Duel', u.MaterialInstanceConstant, u.MaterialInstanceConstantFactoryNew())
            MAT.set_material_instance_parent(mi, solid)
            MAT.set_material_instance_vector_parameter_value(mi,'Shade',u.LinearColor(*spec['shade']))
            for n, v in [('Metal',spec['metal']),('Matte',spec['roughness']),('Glow',0.)]:
                MAT.set_material_instance_scalar_parameter_value(mi,n,v)
            MAT.update_material_instance(mi)
            if key=='brow':
                assert MAT.has_material_usage(mi,usage)
            save(mi)
        else:
            mi = load(original[key])
        slot.set_editor_property('material_interface',mi)
    mesh.set_editor_property('materials',slots)
    save(mesh)


def pigment():
    name = 'M_Trace'
    path = BASE+'/Duel/'+name
    if AS.does_asset_exist(path):
        return load(path)
    m = TOOLS.create_asset(name, BASE+'/Duel', u.Material, u.MaterialFactoryNew())
    set_properties(m,two_sided=True,blend_mode=u.BlendMode.BLEND_TRANSLUCENT,
                   shading_model=u.MaterialShadingModel.MSM_UNLIT)
    colour = MAT.create_material_expression(m, u.MaterialExpressionVertexColor, -670, 0)
    glow = MAT.create_material_expression(m, u.MaterialExpressionMultiply, -368, 0)
    glow.set_editor_property('const_b',2.1)
    assert MAT.connect_material_expressions(colour,'',glow,'A')
    assert MAT.connect_material_property(glow,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    assert MAT.connect_material_property(colour,'A',u.MaterialProperty.MP_OPACITY)
    MAT.recompile_material(m)
    save(m)
    return m


def level(evening):
    source = SCENE['moon_map' if evening else 'free_map']
    key = 'play_moon' if evening else 'play_map'
    stem = BASE + '/Scenes/' + ('L_SparNight_' if evening else 'L_Spar_')
    name = stem + source.rsplit('_',1)[1]
    if not AS.does_asset_exist(name):
        if not LEVEL.load_level(source):
            raise ValueError('Cannot open ' + source)
        if not u.EditorLoadingAndSavingUtils.save_map(EDIT.get_editor_world(),name):
            raise RuntimeError('Cannot duplicate level')
    if not LEVEL.load_level(name) or EDIT.get_editor_world().get_path_name().split('.')[0]!=name:
        raise RuntimeError('Cannot reopen level ' + name)
    world = EDIT.get_editor_world()
    starts = []
    for obj in ACTORS.get_all_level_actors():
        if isinstance(obj,u.SkeletalMeshActor):
            assert ACTORS.destroy_actor(obj)
        if isinstance(obj,u.PlayerStart):
            starts.append(obj)
    assert len(starts)==1
    start = u.Vector(0.,-3470. if evening else 620.,98.)
    starts[0].set_actor_location_and_rotation(start,u.Rotator(roll=0.,pitch=0.,yaw=-90.),False,True)
    mode = u.load_class(None,'/Script/Qingxi.QingxiMode')
    assert mode
    settings = world.get_world_settings()
    settings.set_editor_property('default_game_mode',mode)
    assert LEVEL.save_current_level()
    if not LEVEL.load_level(name) or EDIT.get_editor_world().get_world_settings().get_editor_property('default_game_mode') != mode:
        raise RuntimeError('Level failed to persist native game mode')
    REPORT[key] = name


def build():
    AS.make_directory(BASE+'/Duel')
    skeleton = load(SCENE['meshes']['SK_ShenXingzhou']).get_editor_property('skeleton')
    rig = fbx_options('rig')
    rig.set_editor_property('skeleton',skeleton)
    model = import_checked(DATA['master'],u.SkeletalMesh,rig)
    if model.get_editor_property('skeleton') != skeleton:
        raise RuntimeError('Both swordsmen must share the same bind pose')
    clothes(model)
    REPORT['master'] = model.get_path_name()
    for name, entry in (DATA['actions'] | DATA['transitions']).items():
        clip = import_checked(entry,u.AnimSequence,fbx_options('clip',skeleton))
        assert clip.get_editor_property('skeleton')==skeleton
        assert abs(clip.get_play_length()-entry['frames']/30.)<.002
        REPORT['clips'][name] = clip.get_path_name()
    for file in sorted(FILES.glob('JY_*.wav')):
        wave = import_checked({'file':file.name},u.SoundWave)
        wave.set_editor_property('looping',file.stem=='JY_encounter')
        save(wave)
        REPORT['sounds'].append(file.stem)
    assert len(REPORT['sounds'])>=20 and len(REPORT['clips'])==17
    REPORT['effects'] = pigment().get_path_name()
    for evening in [False,True]:
        level(evening)
    REPORT['ready'] = True
    (HERE/'duel.json').write_text(json.dumps(REPORT,indent=2),encoding='utf8')
    u.log('QINGXI DUEL READY')


build()
