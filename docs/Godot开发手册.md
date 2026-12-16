# 剑隐千山 · Godot 2.0 开发手册

以 `game/project.godot` 为正式开发入口。Godot 4.7.1 标准版、GDScript、Forward+、Blender 5.3.1，Windows x86-64。游戏支持离线启动。规则与实时渲染都在 Godot 内完成，不需要浏览器、Node.js、DeepSeek Harness 或 Blender 常驻。

## 打开与游玩

- 本机直接运行 `dist/godot/2.0.0-win64/剑隐千山.exe`。发布给其他电脑时，把 `剑隐千山-Godot-2.0.0-Windows-x64.zip` 整包解压再运行。
- [按键与玩法](游戏指南.txt)。默认从青溪镇出发，主菜单「江湖行迹」中有三个独立位置。默认自动保存间隔约 5 秒。设置、键位和进度分开保存。
- Windows 存档位于 `%APPDATA%\JianYinQingXi\saves`。自动化验收用同一应用目录下的 `qa` 子目录。按用户最新决定，本版独立开新档，未实现 1.1 导入。原有 1.1 不会被读写。
- 若拿到的是开发包，把它解压到可写路径，在 Godot 项目管理器选择 `game/project.godot`。首次导入时会在 `game/.godot` 生成本地缓存，等待导入完成后按 F5。

## 常改的内容

| 修改目标 | 入口与约定 |
| --- | --- |
| 建筑与场景 | [完整地形](../game/world/valley.tscn) 实例化 [七个建筑区域](../game/world/regions/)。直接在各区域移动房屋实例，保留 signboard、storeys 元数据。位置、旋转与运行时碰撞相连，移动后重新做道路测试。 |
| 人物、地名、委托、交互、营地 | [catalog.tres](../game/data/catalog.tres) 是运行时唯一内容清单。[catalog.gd](../game/data/catalog.gd) 解析稳定 ID、提供地图与地表计算。区域内实际房屋位置以 tscn 为准，catalog 中的 houses 仅供重建布局草稿。 |
| 交互和进度 | [session.gd](../game/systems/session.gd)、[skills.gd](../game/systems/skills.gd)、[save_store.gd](../game/systems/save_store.gd)。会话持有动态状态，catalog 只读。三槽、上一份备份、坏档隔离和新版本保护。 |
| 移动和动作 | [agent.gd](../game/actors/agent.gd) 使用 CharacterBody3D 胶囊碰撞，地表高度另由地形与桥面统一采样。[外观场景](../game/actors/shen.tscn) 与 [外观控制器](../game/actors/appearance.gd) 管理角色骨骼、挂件、动作混合和材质。 |
| 实时战斗 | [encounter.gd](../game/combat/encounter.gd) 只根据物理帧结算，负责战斗状态、攻击阈值和敌人 AI。[effects.gd](../game/combat/effects.gd) 根据实际剑柄和剑尖轨迹画剑光，不重复结算伤害。 |
| 天光、植被与区域特色 | [valley.gd](../game/world/valley.gd)、[garden.gd](../game/world/garden.gd)、[wilds.gd](../game/world/wilds.gd)、[life.gd](../game/world/life.gd)。含天空、河流、地表、群落、粒子、鹿群行商、NPC 和垂钓。 |
| 界面与输入 | [main.gd](../game/app/main.gd) 管会话和镜头，[bindings.gd](../game/app/bindings.gd) 注册 InputMap，[interface.gd](../game/ui/interface.gd) 提供原生 Control 界面，[music.gd](../game/systems/music.gd) 混合环境和交战音轨。 |

### 增加任务

分配未用过的永久 uid。新增人物填 `type=npc`、`uid`、`key`、`name`、`role`、`words`、`x`、`z`，可用 costume 指定造型。新增道具可使用 `type=collectible`，保留独立 key 与 uid。新增委托写 giver 人物短键、可选 end、requires 道具完整 uid、ask、done、money 和 xp。通用接取、追踪、交付、存读档的临时样板见 [run.gd](../game/tests/run.gd)。正式世界没有测试人物。

米为单位，X 向东、−Z 向北。修改地形公式或道路后运行 `res://world/terrain_builder.gd` 刷新 `qingxi.res`，该操作会重写地形网格。运行 `layout_builder.gd` 只向 `user://layout_preview` 输出区域草稿。不要直接覆盖手工调好的区域。旧数据转换工具 [catalog.py](../tools/migration/catalog.py) 只输出到 `dist/work/`，日常开发无须执行。

## 资产制作

1. [清单](../art/manifest.json) 中每个 ID 对应一个 .blend 母版和一个游戏 GLB。[检查记录](evidence/assets.json) 包含各资产散列、三角面和动画数。原生包不需要 1.1 的 models 文件夹。
2. 在 `art/blender/` 下打开对应文件，修改 EXPORT 集合中的对象并保存。保留角色骨骼名、动作名、斗笠、剑、Grip、BladeTip，居民装饰物按同一静止空间挂接。纹理已打包进母版。
3. 在根目录用 PowerShell 执行以下命令。把 hero 换成 lantern、pavilion、boat、deer、inn 等 ID。全量导出可传 all。

```powershell
$blender = 'G:\soft\blender\blender.exe'
$godot = 'G:\godot\Godot_v4.7.1-stable_win64_console.exe'
& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/export.py -- --id hero
python -X utf8 tools/check_assets.py
& $godot --headless --path game --import
```

只有 export.py 用来导出现有母版。其余建模脚本用于从头生成资产，会覆盖同名 .blend，先备份手工修改。灯座另有 [Sculta-Pipe 原稿](../art/sculta/qingxi.sculta)，用 sculta-3d 0.4.7 的 `eval --strict --scene` 导出 `art/sculta/qingxi.glb` 后可通过 pedestal.py 转为 Blender 工程。Sculta 只是离线辅助工具。正式灯笼、船、亭、鹿和人物等保留在 Blender 工程。

`tools/weave.cjs` 与 `tools/garden.cjs` 为生成纹理的可选脚本，依赖 playwright-core 和 Chrome。游戏内现有贴图可直接使用。修改配乐生成程序 `tools/score.py` 时需要 Python 3、NumPy、SciPy 和 FFmpeg。其余打包与资源检查只需 Python 3.11 或以上版本的标准库。

## 测试和发布

先通过 Godot 编辑器安装与引擎版本相同的 Windows x86_64 导出模板。本机已安装。下面命令从项目根目录运行，使用 PowerShell 7。

```powershell
$godot = 'G:\godot\Godot_v4.7.1-stable_win64_console.exe'
& $godot --headless --path game --import
& $godot --headless --path game --script res://tests/run.gd
& $godot --headless --path game --script res://tests/duel.gd
& $godot --headless --path game --script res://tests/timing.gd
./tools/release.ps1 -Tag 2.0.0 -Godot $godot
python -X utf8 tools/distribute.py build --tag 2.0.0
./tools/verify_windows.ps1
python -X utf8 tools/distribute.py sources --tag 2.0.0
```

`release.ps1` 支持用 `-Project` 指定不含 .godot 缓存的工程副本。打包工具生成发行校验清单、单独解压的验收副本和临时路径记录。验收脚本会从该副本启动独立 EXE，在专用 QA 存档运行跨镇、重启、地图、野外、反复进出和菜单用例。性能测试需另传 `-Cases performance`，与固定帧率录像分开进行。

Godot 录制可用 `--write-movie` 配合 `--fixed-fps 30`，在引擎参数后添加 `-- --qa G:/repo/wuxia/tests/visual --film` 或 `--combat-film`。这两组自动化通过游戏输入驱动，切磋录像从预设雪峰位置开始。不要在日常游玩时传 QA 参数。

## 版本和授权

原生版 2.0 使用 Godot 4.7.1，授权及第三方清单见 [Godot 许可](../game/Godot-LICENSE.txt)、[Godot 组件](../game/Godot-COPYRIGHT.txt)。Ma Shan Zheng 和 Noto Sans SC 字体随包附带 OFL。游戏模型、贴图装饰与合成音乐在本项目制作。未绑定远程仓库，未做发行代码签名。保留源码、.uid、.import 配置、GLB 和 .blend，忽略 .godot 缓存及发行临时文件。
