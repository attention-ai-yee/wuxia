"""Author the controllable version with UE 5.9 Blueprint and animation graph tools."""

import unreal as u
from pathlib import Path
import traceback, json, sys

work = Path(__file__).resolve().parent
sys.path.insert(0, str(work))
import qx_player as cs
import qx_blade
from qx_player import LIB, TOOLS, HERE, BASE, props

BLUE = "BlueprintToolsets.BlueprintDslToolset"
ANIM = "AnimBlueprintToolset.AnimBlueprintDslToolset"
E = u.BlueprintEditorLibrary
NAME = "/Game/Qingxi/Player"
log = []


def call(group, method, **input_):
    res = u.ToolsetRegistry.execute_tool(group, method, json.dumps(input_))
    if not res.is_complete or res.error:
        raise ValueError("Problem calling " + method + ": " + str(res.error))
    return json.loads(res.value).get("returnValue")


def character(name, anim=False):
    path = NAME + "/" + name
    found = LIB.load_asset(path) if LIB.does_asset_exist(path) else None
    if found:
        return found
    if anim:
        skeleton = LIB.load_asset(BASE + "/Hero/SK_ShenXingzhou_Skeleton")
        factory = props(u.AnimBlueprintFactory(), target_skeleton=skeleton, parent_class=u.AnimInstance)
        return TOOLS.create_asset(name, NAME, u.AnimBlueprint, factory)
    factory = props(u.BlueprintFactory(), parent_class=u.Character)
    return TOOLS.create_asset(name, NAME, u.Blueprint, factory)


def fields(bp, **listing):
    prior = {str(k) for k in E.list_member_variable_names(bp)}
    for key, typ in listing.items():
        if key in prior:
            continue
        pin = E.pin_type_from_text(typ) if typ.endswith(" Structure") else E.get_basic_type_by_name(typ)
        if not E.add_member_variable(bp, key, pin):
            raise ValueError("Member type " + typ + " for " + key)
        log.append((key, E.pin_type_to_text(pin)))
    E.compile_blueprint(bp)


def construct(bp, group, script):
    path = bp.get_path_name()
    result = call(group, "Write", AssetPath=path, Dsl=script, Scope="")
    (HERE / (bp.get_name() + group + ".json")).write_text(
        json.dumps(result, indent=2, ensure_ascii=False), encoding="utf8"
    )
    errors = call("BlueprintToolsets.BlueprintToolset", "CompileBlueprint", Blueprint=path)
    if errors:
        raise ValueError(str(errors))
    E.compile_blueprint(bp)
    if not LIB.save_loaded_asset(bp, False):
        raise RuntimeError("save " + path)
    log.append("OK: " + bp.get_name() + " " + str(group))


def base_anim():
    names = ["Idle", "Walk", "Jog", "Run", "Jump", "DoubleJump", "Glide", "Guard", "Ready"]
    elements = []
    for i, key in enumerate(names):
        uri = BASE + "/Actions/A_" + key + ".A_" + key
        elements.append(f'(bind p{i} (`SequencePlayer` :`Sequence` "{uri}" :`bLoopAnimation` true))')
    inputs = " ".join(f":`BlendPose_{i}` p{i}" for i, _ in enumerate(names))
    elements.append(
        f'(bind gait (`BlendListByInt` {inputs} :`ActiveChildIndex` (`self.MotionIndex`) :`BlendTime` [.16 .16 .14 .135 .08 .078 .13 .08 .15] :`BlendType` "Cubic" :`ChildUpateMode` "ResetChildOnActivate"))'
    )
    elements.append(
        '(bind cuts (`Slot` :`Source` gait :`SlotName` "DefaultSlot" :`bAlwaysUpdateSourcePose` true))'
    )
    elements.append("(bind result (`Root` :`Result` cuts))")
    return "(animgraph `AnimGraph`\n" + "\n".join(elements) + ")\n"


def main():
    body = character("BP_Wanderer")
    fields(
        body,
        **{
            key: typ
            for typ, keys in {
                "float": "ForwardStep BackStep RightStep LeftStep StrikeTime CombatTime LiftTime StepClock RollTime GraceTime CutAge CutSpan",
                "int": "MotionIndex Combo StepNo",
                "bool": "Rushing Guarding AirStep Boosting HeldJump Buffered Falling Pigment",
                "Vector Structure": " ".join(qx_blade.vector_fields()),
            }.items()
            for key in keys.split()
        },
    )
    cs.camera_arm(body, qx_blade.material())
    construct(body, BLUE, qx_blade.track((work / "player.dsl").read_text(encoding="utf8")))
    abp = character("ABP_Wanderer", True)
    fields(abp, MotionIndex="int")
    construct(
        abp,
        BLUE,
        """(event `self.BlueprintUpdateAnimation`
      (bind body (cast `/Game/Qingxi/Player/BP_Wanderer` (`self.TryGetPawnOwner`)))
      (set `self.MotionIndex` (`/Game/Qingxi/Player/BP_Wanderer.MotionIndex` body)))""",
    )
    construct(abp, ANIM, base_anim())
    record = HERE / "import.json"
    if not record.is_file():
        return
    source = json.loads(record.read_text(encoding="utf8"))
    if not source.get("ready"):
        raise RuntimeError("Base levels are required")
    result = {
        "owner_map": source["map"],
        "blueprint": body.get_path_name(),
        "anim_blueprint": abp.get_path_name(),
    }
    result["play_map"] = cs.build_level(body, abp, source, False)
    result["play_moon"] = cs.build_level(body, abp, source, True)
    (HERE / "player.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    u.log("[Qingxi] Player levels saved")


try:
    main()
except:
    log.append(traceback.format_exc())
    u.log_error(log[-1])
    raise
finally:
    (HERE / "player-build.json").write_text(json.dumps(log, ensure_ascii=False, indent=2), encoding="utf-8")
