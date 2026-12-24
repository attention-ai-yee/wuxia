# 剑隐千山 · 青溪试剑

UE 5.9 的 Windows 试玩工程。沈行舟可以走街、上房、游渡口，也可以与谢孤鸿一对一切磋。保留六镜演武和两个自由相机场景。使用本项目的 Blender 人物、建筑、动画与声音。

## 试玩

在本机双击仓库根目录的「启动剑隐千山 · UE5」或 Windows 包内的 `Qingxi.exe`。解压后需保留同级的 Engine 和 Qingxi 文件夹。Windows 包启动不需要打开编辑器。按 T 发起切磋，Tab 查看要诀。详见 [试玩说明](试玩说明.txt)。

- 沈行舟束发垂剑，谢孤鸿戴月冠，双方默认站直。发起切磋后可以抢先出手，原地不动则会等到对方先出招。
- 初始使用长春诀、流云剑法和第二档切磋。战前或结算页用 1、2、3 切换内功、剑法、难度。三个强度共用谢孤鸿，分别套用原版赤衣卫、听雨使、谢孤鸿的战斗模式。
- 左键连续出剑，右键短按弹反、长按格挡，E 重剑或终结，C 定向闪避，F 消耗剑意，R 用药。交手时可用 1、2、3 或 J、K、L 代替轻剑、格挡、重剑。
- 结算时 T 再来，X 返回游历地点。离开交手范围或站上屋顶则就地脱战。每局都会重置，切磋不会读写 Godot 存档。委托、冒险成长、多人围攻和存档暂留原版。

## 本地开发

Windows 使用 UE 5.9、Visual Studio 2022 的 MSVC x64、Windows SDK 和 .NET Framework 4.8 SDK。在根目录用 PowerShell 7 运行。若引擎位置不同，为脚本指定 `-EngineRoot`。关闭使用同一工程的编辑器和试玩窗口后再编译或写入资产。

```powershell
./tools/unreal/compile.ps1
./tools/unreal/preview.ps1 -Mode Status
./tools/unreal/preview.ps1 -Mode Play
```

- `Qingxi-Native.zip` 包含 C++、导入源和已导入的原生资产。解压后可以按上面的顺序编译和试玩。Night 从夜间开始。Editor 打开编辑器。Links 重建编辑器的本机快捷方式。
- `Qingxi-Import.zip` 包含 C++、导入源和脚本。解压后先编译，再按顺序执行下方 Build、PlayerBuild、Verify。用 VS 打开项目时可以从 `Qingxi.uproject` 生成工程文件。
- 从完整仓库的母版重建时先运行 `./tools/unreal/prepare.ps1`。制作环境使用 Blender 5.3、Python 3.12、NumPy、fontTools 和 FFmpeg。只改剑术角色或步态时，可直接运行 `./tools/unreal/duel_assets.ps1 -Rebake`，在当前场景重新导入并核验。不要直接编辑自动生成的 L_Spar 地图，要保留的手工场景先另存。

```powershell
./tools/unreal/preview.ps1 -Mode Build
./tools/unreal/preview.ps1 -Mode PlayerBuild
./tools/unreal/preview.ps1 -Mode Verify
```

Build 根据 FBX、站位、灯光和演武时间线搭建原生场景。PlayerBuild 从当前日夜地图生成带原生游戏模式的 L_Spar 和 L_SparNight，绑定两张地图的 V、B 快捷键。Verify 在新的编辑器进程检查资源、骨架、角色类、出生点、地面和屋顶碰撞。记录位于 `Saved/Jianyin` 下的 `import.json`、`duel.json` 和 `verified.json`。

## 迭代入口

| 文件 | 工作内容 |
| --- | --- |
| [DuelRules](Source/Qingxi/DuelRules.cpp) 和 [头文件](Source/Qingxi/DuelRules.h) | 以米、秒为单位的战斗规则。接收碰撞后的真实位置，每次推进不超过 1/120 秒。负责按键缓冲、命中、蓄力、弹反、闪避、破势、AI 与结算 |
| [SwordPlayer](Source/Qingxi/SwordPlayer.cpp) | 键鼠、游历切换、锁定镜头、音乐淡入淡出、攻防反馈 |
| [SwordFighter](Source/Qingxi/SwordFighter.cpp) 和 [SwordMotion](Source/Qingxi/SwordMotion.cpp) | UE 角色移动、轻功与骨骼采样。步态依据实际位移，攻击动作依照战斗相位 |
| [SwordTravel](Source/Qingxi/SwordTravel.cpp) | 根据步速、转角和前脚位置选左右脚起步、转向、收步，计算跑动出剑的步态权重 |
| [SwordEffects](Source/Qingxi/SwordEffects.cpp) 和 [SwordHUD](Source/Qingxi/SwordHUD.cpp) | 剑尖与剑柄拖尾、起手扇形、剑影、火星、中文界面和结算 |
| [sword_art.py](../../tools/unreal/sword_art.py) | Blender 双腿逆运动学、脚掌接地、衣摆和共用骨架的谢孤鸿装束 |
| [proportions.py](../../tools/unreal/proportions.py) | UE 版的体型、双腿重定向、站立呼吸和两种垂剑手势 |
| [stride_links.py](../../tools/unreal/stride_links.py) | 制作六段重心转移动作，分配肩肘与手腕旋转，固定剑柄与手掌的相对位置 |
| [双人 Blender 文件](../../dist/unreal/Blender/Qingxi-Swordsmen.blend) | 独立的两套可编辑骨架和 54 段动作。在完整仓库中用 Blender 执行 paired_cast.py 可重新生成 |
| [build_duel.py](Content/Python/build_duel.py) | 导入 11 个步态循环、6 段过渡、对手、材质与音频。导入脚本只在编辑器内执行 |

## 验证与分发

```powershell
./tools/unreal/test_duel.ps1
./tools/unreal/spar_check.ps1 -Route Practice -Label duel -Seconds 17 -Silent
./tools/unreal/spar_check.ps1 -Route Walk -Label walk -Seconds 11 -Silent
./tools/unreal/spar_check.ps1 -Route Flow -Label flow -Seconds 15 -Silent
./tools/unreal/spar_check.ps1 -Route Footwork -Label turn -Seconds 12 -Silent
python -X utf8 tools/unreal/assess_duel.py duel walk flow turn
```

第一条直接编译生产战斗代码运行规则测试。游戏测试使用 [SwordPlaytest](Source/Qingxi/SwordPlaytest.cpp) 把按键事件交给 UE，记录动作、坐标、气血和结局。测试只在开发包显式传入 `-JianTest` 时启用。用不同的 Label 区分各次输出。支持 `-Package` 指向已打包程序，`-NullRhi` 只跑逻辑，`-All -Audio` 逐帧输出并录制游戏自身混音。用 Master、Lose 两条路线时分别留出 30 秒、22 秒。

完整仓库运行 `python -X utf8 tools/unreal/bundle.py` 生成导入包，校验成功后加 `--native` 生成原生包。再用 `./tools/unreal/win64.ps1 -Pass 0.2.4` 从已校验的原生包隔离构建 Windows 版本，`python -X utf8 tools/unreal/portable.py 0.2.4` 制作可解压的试玩包。重复打包时使用新的版本号。

演武模式可用 Show、Render、Benchmark。配乐与音色说明见 `SourceArt/Audio/CREDITS.txt`。游戏采用马善政和按固定字重生成的 Noto Sans SC 字体，许可见 `game/assets/fonts` 与试玩包的 Credits。
