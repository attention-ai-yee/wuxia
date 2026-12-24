"""Run UE gameplay inputs on a dedicated copy. No test actor is added to the play maps."""

import unreal as u
import json
from pathlib import Path

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
logs = root / "Saved/Jianyin"
assets = u.get_editor_subsystem(u.EditorAssetSubsystem)
actor = u.get_editor_subsystem(u.EditorActorSubsystem)
editor = u.get_editor_subsystem(u.UnrealEditorSubsystem)
levels = u.get_editor_subsystem(u.LevelEditorSubsystem)
source = json.loads((logs / "player.json").read_text(encoding="utf8"))
policy = [
    (1.41, "awake"),
    (0.06, "+W"),
    (0.77, "walking"),
    (0.25, "-W"),
    (0.5, "idle"),
    (0.12, "+SpaceBar"),
    (0.08, "-SpaceBar"),
    (0.21, "jump"),
    (0.054, "+SpaceBar"),
    (0.46, "lift"),
    (0.24, "air"),
    (0.52, "glide"),
    (0.01, "-SpaceBar"),
    (1.37, "landed"),
    (0.22, "+LeftMouseButton"),
    (0.05, "-LeftMouseButton"),
    (0.14, "sword1"),
    (0.061, "+LeftMouseButton"),
    (0.052, "-LeftMouseButton"),
    (0.43, "sword2"),
    (0.03, "+LeftMouseButton"),
    (0.062, "-LeftMouseButton"),
    (0.41, "sword3"),
    (0.83, "+RightMouseButton"),
    (0.55, "guard"),
    (0.04, "-RightMouseButton"),
    (0.07, "+D"),
    (0.14, "+C"),
    (0.074, "-C"),
    (0.11, "-D"),
    (0.19, "evade"),
    (0.81, "+E"),
    (0.05, "-E"),
    (0.42, "heavy"),
    (1.14, "+F"),
    (0.08, "-F"),
    (0.46, "ultimate"),
    (1.54, "+W"),
    (0.02, "+LeftShift"),
    (1.03, "running"),
    (2.29, "gate"),
    (2.12, "river"),
    (0.94, "bridge"),
    (0.72, "-W"),
    (0.03, "-LeftShift"),
    (0.51, "stop"),
    (0.62, "quit"),
]
args = u.SystemLibrary.get_command_line().split()
roof = next((x.partition("=")[2] for x in args if x.startswith("-QingxiRoof=")), "")
if roof:
    if roof not in ("Inn", "Shop"):
        raise RuntimeError("Choose Inn or Shop")
    key = "A" if roof == "Inn" else "D"
    policy = [
        (1.23, "awake"),
        (0.18, "+W"),
        (1.767, "-W"),
        (0.53, "start"),
        (0.156, "+SpaceBar"),
        (0.084, "-SpaceBar"),
        (0.224, "+SpaceBar"),
        (0.21, "+LeftShift"),
        (0.095, "+" + key),
        (0.263, "-SpaceBar"),
        (0.453, "lift"),
        (0.33, "-" + key),
        (0.096, "-LeftShift"),
        (1.3, "roof"),
        (0.59, "standing"),
        (0.513, "quit"),
    ]


def command(value):
    return '(`KismetSystemLibrary.ExecuteConsoleCommand` "' + value + '")'


lines = ["(event `self.ReceiveBeginPlay`"]
for delay, key in policy:
    lines.append(" (`KismetSystemLibrary.Delay` %.4f)" % delay)
    if key.startswith(("+", "-")):
        lines.append(command("Input." + key[0] + "key " + key[1:]))
    elif key == "quit":
        lines.append(command("quit"))
    else:
        lines.append(
            "(bind "
            + key
            + " (cast `/Game/Qingxi/Player/BP_Wanderer` (`GameplayStatics.GetPlayerCharacter` 0)))"
        )
        pose = "(`/Game/Qingxi/Player/BP_Wanderer.MotionIndex` " + key + ")"
        combo = "(`/Game/Qingxi/Player/BP_Wanderer.Combo` " + key + ")"
        location = "(`Actor.K2_GetActorLocation` :`self` " + key + ")"
        entry = '(`KismetStringLibrary.BuildString_Vector` "QX.CHECK ' + key + ' " "" ' + location + ' "")'
        entry = "(`KismetStringLibrary.BuildString_Int` " + entry + ' " Pose=" ' + pose + ' "")'
        entry = "(`KismetStringLibrary.BuildString_Int` " + entry + ' " Chain=" ' + combo + ' "")'
        lines.append("(`KismetSystemLibrary.PrintString` " + entry + " false true)")
        lines.append(command("Shot Name=QA_" + key))
lines.append(")")
script = "\n".join(lines)
(logs / "check.dsl").write_text(script, encoding="utf8")
lab = "/Game/LocalSurvey"
classname = "BP_RiverTest" + roof
bp_path = lab + "/" + classname
if not assets.does_directory_exist(lab):
    assets.make_directory(lab)
if not assets.does_asset_exist(bp_path):
    factory = u.BlueprintFactory()
    factory.set_editor_property("parent_class", u.Actor)
    bp = u.AssetToolsHelpers.get_asset_tools().create_asset(classname, lab, u.Blueprint, factory)
else:
    bp = assets.load_asset(bp_path)
response = u.ToolsetRegistry.execute_tool(
    "BlueprintToolsets.BlueprintDslToolset",
    "Write",
    json.dumps(dict(AssetPath=bp.get_path_name(), Dsl=script)),
)
if response.error:
    raise RuntimeError(response.error)
u.BlueprintEditorLibrary.compile_blueprint(bp)
if not assets.save_loaded_asset(bp, False):
    raise RuntimeError("save bp")
test = lab + "/L_InputCheck" + roof
i = 1
while assets.does_asset_exist(test):
    test = lab + "/L_InputCheck" + roof + "_" + str(i)
    i += 1
if not levels.load_level(source["play_map"]):
    raise RuntimeError("Map")
if not u.EditorLoadingAndSavingUtils.save_map(editor.get_editor_world(), test):
    raise RuntimeError("Copy")
if not u.EditorLoadingAndSavingUtils.load_map(test):
    raise RuntimeError("Reload")
assert editor.get_editor_world().get_path_name().split(".")[0] == test
probe = actor.spawn_actor_from_class(bp.generated_class(), u.Vector(0.0, 0.0, -1400.0))
assert probe
if not levels.save_current_level():
    raise RuntimeError("Save")
(logs / ("probe_map" + roof + ".txt")).write_text(test, encoding="utf-8")
u.log("[Qingxi] Interaction test " + test)
