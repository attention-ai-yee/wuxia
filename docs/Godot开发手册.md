# 剑隐千山 · Godot 2.3.0 开发手册

以 `game/project.godot` 为正式开发入口。Godot 4.7.1 标准版、GDScript、Forward+、Blender 5.3.1，Windows x86-64。游戏支持离线启动。规则与实时渲染都在 Godot 内完成，不需要浏览器、Node.js、DeepSeek Harness 或 Blender 常驻。

## 打开与游玩

- 本机直接运行 `dist/godot/2.3.0-ink-win64/剑隐千山.exe`。发布给其他电脑时，把 `剑隐千山-Godot-2.3.0-ink-Windows-x64.zip` 整包解压再运行。
- [按键与玩法](游戏指南.txt)。默认从青溪镇出发，主菜单有「新建游戏」「读取存档」，有可用存档时还显示「继续游戏」。默认自动保存间隔约 5 秒。设置、键位和进度分开保存。
- Windows 存档位于 `%APPDATA%\JianYinQingXi\saves`。自动化验收用同一应用目录下的 `qa` 子目录。常规版沿用 2.0 和 2.1 的三个存档位置。`2.3.0-ink` 在 `%APPDATA%\JianYinInkStudy211\saves` 读写旧试色版行迹，首次运行默认青墨淡彩。1.1 使用独立目录，未实现跨引擎导入。
- 若拿到的是开发包，把它解压到可写路径，在 Godot 项目管理器选择 `game/project.godot`。首次导入时会在 `game/.godot` 生成本地缓存，等待导入完成后按 F5。

主菜单的「侠客鉴赏」提供沈行舟的面容、背纹和演武取景。进入江湖后按 Esc → 试剑，可用当前流派练习。按 Esc → 结束试剑，选择「回到江湖」返回出发前的位置。

## 常改的内容

| 修改目标 | 入口与约定 |
| --- | --- |
| 建筑与场景 | [完整地形](../game/world/valley.tscn) 实例化 [七个建筑区域](../game/world/regions/)。直接在各区域移动房屋实例，保留 signboard、storeys 元数据。位置、旋转与运行时碰撞相连，移动后重新做道路测试。 |
| 人物、地名、委托、交互、营地 | [catalog.tres](../game/data/catalog.tres) 是运行时唯一内容清单。[catalog.gd](../game/data/catalog.gd) 解析稳定 ID、提供地图与地表计算。区域内实际房屋位置以 tscn 为准，catalog 中的 houses 仅供重建布局草稿。 |
| 交互和进度 | [session.gd](../game/systems/session.gd)、[skills.gd](../game/systems/skills.gd)、[save_store.gd](../game/systems/save_store.gd)。会话持有动态状态，catalog 只读。新档自动另存，前三个位置用满后使用 journey_4 等编号，保留备份及异常文件。 |
| 移动和动作 | [agent.gd](../game/actors/agent.gd) 使用 CharacterBody3D 胶囊碰撞，地表高度另由地形与桥面统一采样。[外观场景](../game/actors/shen.tscn) 与 [外观控制器](../game/actors/appearance.gd) 管理角色骨骼、挂件、动作混合和材质。 |
| 实时战斗 | [encounter.gd](../game/combat/encounter.gd) 只根据物理帧结算，负责战斗状态、攻击阈值和敌人 AI。[effects.gd](../game/combat/effects.gd) 根据实际剑柄和剑尖轨迹画剑光，不重复结算伤害。 |
| 天光、植被与区域特色 | [valley.gd](../game/world/valley.gd)、[garden.gd](../game/world/garden.gd)、[wilds.gd](../game/world/wilds.gd)、[life.gd](../game/world/life.gd)。含天空、河流、地表、群落、粒子、鹿群行商、NPC 和垂钓。 |
| 界面与输入 | [main.gd](../game/app/main.gd) 管会话和镜头，[bindings.gd](../game/app/bindings.gd) 注册 InputMap，[interface.gd](../game/ui/interface.gd) 提供原生 Control 界面，[music.gd](../game/systems/music.gd) 混合环境和交战音轨。 |

### 2.3 动作和交手

运行 `tools/blender/refresh_motion.py` 可在 `dist/work/motion` 生成动作母版副本并检查脚底和衣摆。保留人工编辑过的原件，核对动作后再导出。关节曲线与脚步目标见 [choreography.py](../tools/blender/choreography.py)。游戏端 [shen_motion.gd](../game/actors/shen_motion.gd) 衔接动作，[plant.gd](../game/actors/plant.gd) 限制支撑脚滑动，[recoil.gd](../game/actors/recoil.gd) 处理受力。[brushwork.gd](../game/combat/brushwork.gd) 和 [sword_fan.gd](../game/combat/sword_fan.gd) 只负责表现。蓄力、破势和扣血仍由战斗逻辑结算。

### 轻功和屋顶

[屋顶采样](../game/world/rooftops.gd) 对导入网格的第一层瓦面按局部坐标分格，在瓦面三角形内插值高度。复用同一个模型的房屋共用索引。更换建筑时保留 `GlazedRoof*`、`Canopy*`、`TiledRoof` 的节点名与主瓦面顺序。瓦尖、兽头和屋脊饰件不参与站立高度。登记时只允许绕竖直轴转动，屋身另有水平墙体碰撞。

起跳和借力在 [agent.gd](../game/actors/agent.gd) 处理。平地 60 Hz 实测首跳约 1.40 米，滞空 0.73 秒。第二次按键保留上升动能，并立即给予基础抬升。`sustain_lift` 在 0.07 秒至 0.50 秒之间逐帧追加上升动能，松开就停止追加并保留当前速度。短按、按到中线、按满的平地总高度约 2.45、5.02、9.26 米，实际高度随再次起跳的时机变化。借力的按住时间取自物理时钟，暂停时停止加力。滑翔只在下降且真气足够时开启。第一跳不耗真气，空中借力消耗 12 点真气。支撑面会随瓦坡和屋檐更新，离檐后仍可再借力。存档只在站稳时带 `roof_y`。读档时用位置和高度复核，屋面变动后会回到附近安全点。

### 配乐与音效

- [区域选曲](../game/systems/soundscape.gd) 根据坐标、时间、敌人切换五首曲目，河流、夜虫、风声跟随位置和高度。普通跨区有约一秒缓冲，交战会立即换曲。
- [声音控制](../game/systems/music.gd) 的三个分组汇入总线并限幅。兵刃破风会提前，接触声跟随命中帧。剑招预警有单独的播放通道，弹反、闪避与收招时短暂压低配乐。六种脚步各有三种变化。
- [配乐](../tools/audio/songbook.py)、[乐器合成](../tools/audio/voices.py)、[环境与动作](../tools/audio/foley.py) 共用 44.1 kHz 采样率。56 个有来源记录的乐器单音保存在 [art/audio](../art/audio/)。日常渲染从本地校验并读取 FLAC。合成器不会下载文件。仅重新制作音源库时使用 `python tools/audio/library.py <VSCO仓库目录>`。
- `python tools/score.py` 重做全部 73 个文件，也可传 `--track valley`、`--music-only`、`--foley-only` 或 `--duel-only`。修改资源后重新导入游戏。水墨滤镜与笔触素材在 [game/ink](../game/ink/)，纹理生成脚本在 [tools/ink](../tools/ink/)。

### 沈行舟鉴赏工程

打开 [单人展示工程](../art/showcase/shen_xingzhou_studio.blend)，在时间线按空格播放。全身、面容、背纹、演武四个相机从第 1、67、134、202 帧依次接管。项目内嵌全部 9 张材质图，采用同一套 37 骨角色和 12 个非线性动画片段。展示用布景、机位、灯光和材质调整独立保存。游戏仍从下方母版导出。

在工程根目录运行 `& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/showcase.py -- --render` 可从母版重建鉴赏工程和四张 2048 × 1536 的 Cycles 样张。想先检查取景可改为 `--test`，小图写入 dist/work，展示 .blend 也会重建。重建前请另存对布景做的手工修改。

### 主角与动作

- [沈行舟母版](../art/blender/hero/shen_xingzhou.blend) 是可编辑的角色源文件。游戏通过 [场景](../game/actors/shen.tscn) 引用 [GLB](../game/assets/characters/shen_xingzhou.glb)。面部有 Blink、GlanceL、GlanceR、Resolve 和 Wince 五个形态键。手工改头模时保留形态键与顶点对应关系。
- 身体与动作源脚本分在 [hero.py](../tools/blender/hero.py)、[portrait.py](../tools/blender/portrait.py)、[tailor.py](../tools/blender/tailor.py)、[travel.py](../tools/blender/travel.py) 和 [choreography.py](../tools/blender/choreography.py)。[footwork.py](../tools/blender/footwork.py) 在 Blender 创作阶段采样变形网格并校正接地，直接运行时只检查已保存的母版。脚底高度检查使用局部水平面，山坡上没有运行时足底 IK。
- 每秒 30 个源关键帧，动作从第 0 帧开始。平地移动由 Walk、Jog 和 Run 以移动速度混合。锁定时用 Step、Guard 与方位名组成八个片段，保持换向时的迈步相位。发尾、红绸、玉佩和披风的附加摆动由 [shen_motion.gd](../game/actors/shen_motion.gd) 计算。它在下一次采样前还原上一帧偏移。衣片依靠骨骼和额外摆动，极端近景或陡坡仍可能出现局部重叠。
- [embroidered.gdshader](../game/actors/embroidered.gdshader) 按织物贴图生成绣线起伏与高光。手工制作材质时保留导入名。石碑与仙草使用 Blender 程序节点，在导出副本中取色阶中点写入 GLB，完整节点仍在母版。

### 战斗

- 2.2.0 的键位定义见 [bindings.gd](../game/app/bindings.gd)。1、2、3、C 依次对应连击、格挡、重击、闪避。原 J、K、L、Ctrl 在动作仍使用默认主键且旧键未被其他动作占用时有效。E 只在交手时替代重击，并要求互动和重击仍为默认主键。恢复默认会重置所有自定义键位。
- [main.gd](../game/app/main.gd) 记录鼠标按下时瞄准的动作，松开或切换界面时清空。右下角同一套逻辑坐标负责绘制和命中测试，隐藏按键提示后标签不再接收输入。侧键 4、5 仅在战斗时生效。
- [按键检查](../game/tests/bindings.gd) 覆盖主键、旧键、冲突与恢复。运行 `./tools/verify_windows.ps1 -Cases shortcuts,combat-film,steps,menus` 即可在独立 QA 会话回放。用 `-SnapshotPath` 指定其他截图保存目录。

- 物理时钟为每秒 60 帧。常规招式在 40.5% 结算，重击与收招在 51% 结算。敌人起势和结算共享 [impact_in](../game/actors/agent.gd) 倒计时，[预警材质](../game/combat/threat.gdshader) 的角度、半径、金色时机来自同一次判定。输入缓存在命中顿帧时暂停走时。
- 疾势命中后才会进入下一式。右键或防御键短按保留一次弹反时机，持续按住不会反复刷新。常规弹反 217 毫秒，听雨剑法 350 毫秒。闪避起步后 161 毫秒内，若原落点确实会被命中，则取得追击机会。弹反和极限闪避后的追击机会保留约 0.96 秒。对手破势后，重击键可触发一次免费收招。
- [试剑](../game/combat/practice.gd) 以单独的会话、角色和遭遇运行。旧角色暂时隐藏，当前行迹不写盘。主动结束、胜利和失败均恢复原会话。试剑地形与大世界共用，不增加探索路线的解锁条件。
- [战斗事件测试](../game/tests/combat_flow.gd) 处理输入、顿帧、追击、收招、资源与时序。[动作检查](../game/tests/timing.gd) 检查实际导入的骨骼。[流派回放](../game/tests/duel.gd) 覆盖三门内功、三门剑法和三类敌人。[输入策略对比](../game/tests/matchups.gd) 在简化场地运行固定策略，供数值调整参考。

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

`tools/threads.cjs`、`tools/weave.cjs` 与 `tools/garden.cjs` 为生成纹理的可选脚本，依赖 playwright-core 和 Chrome。游戏内现有贴图可直接使用。修改配乐生成程序 `tools/score.py` 时需要 Python 3、NumPy、SciPy 和 FFmpeg。只重做战斗音效时执行 `python tools/score.py --duel-only`。其余打包与资源检查只需 Python 3.11 或以上版本的标准库。

## 测试和发布

先通过 Godot 编辑器安装与引擎版本相同的 Windows x86_64 导出模板。本机已安装。下面命令从项目根目录运行，使用 PowerShell 7。

```powershell
$godot = 'G:\godot\Godot_v4.7.1-stable_win64_console.exe'
& $godot --headless --path game --import
& $godot --headless --path game --script res://tests/run.gd
& $godot --headless --path game --script res://tests/bindings.gd
& $godot --headless --path game --script res://tests/duel.gd
& $godot --headless --path game --script res://tests/timing.gd
& $godot --headless --path game --script res://tests/combat_flow.gd
& $godot --headless --path game --script res://tests/matchups.gd
& $godot --headless --path game --script res://tests/roofs.gd
& $godot --headless --path game --script res://tests/audio.gd
& $blender --background --factory-startup --python-exit-code 1 --python tools/blender/footwork.py
./tools/release.ps1 -Ink -Tag 2.3.0 -Godot 'G:\godot\Godot_v4.7.1-stable_win64.exe'
python -X utf8 tools/distribute.py build --tag 2.3.0-ink
./tools/verify_windows.ps1 -Ink
python -X utf8 tools/distribute.py sources --tag 2.3.0
```

`release.ps1` 默认以无窗口方式启动 Godot 主程序并读取引擎日志。支持用 `-Project` 指定不含 .godot 缓存的工程副本。打包工具生成发行校验清单、单独解压的验收副本和临时路径记录。验收脚本会从该副本启动独立 EXE，在专用 QA 存档运行跨镇、重启、地图、野外、反复进出、菜单、试剑、交手和移动防守用例。保留了 2.0 可执行程序时，运行 `./tools/verify_upgrade.ps1` 可通过两个版本的隔离测试档验证读回。性能测试需另传 `-Cases performance`，与固定帧率录像分开进行。

在有 FFmpeg 和 FFprobe 的本机，可运行 `./tools/preview.ps1 -Shot hero` 重录主角展示，`-Shot duel` 录制从雪峰起步的实战，`-Shot lift` 录制带时间和刻度的控高演示，`-Shot flying` 录制百草堂至青溪客栈再到墨香斋，`-Shot ink` 录制多地游历。脚本会先检查游戏日志和音视频流，再写入发行目录。

Godot 录制可用 `--write-movie` 配合 `--fixed-fps 30`，在引擎参数后添加 `-- --qa G:/repo/wuxia/tests/visual --film` 、`--combat-film` 或 `--hero-film`。切磋录像从预设雪峰位置开始，通过游戏按键触发双方交手。单人录像只对沈行舟取景。不要在日常游玩时传 QA 参数。

## 版本和授权

原生版 2.2 使用 Godot 4.7.1，授权及第三方清单见 [Godot 许可](../game/Godot-LICENSE.txt)、[Godot 组件](../game/Godot-COPYRIGHT.txt)。Ma Shan Zheng 和 Noto Sans SC 字体随包附带 OFL。游戏模型、贴图装饰、旋律及配器在本项目制作。部分乐器单音取自 [VSCO 2 CE](https://github.com/sgossner/VSCO-2-CE)，按 [CC0 1.0](../art/audio/VSCO-LICENSE.txt) 使用。详见 [音源说明](../art/audio/CREDITS.txt)。未绑定远程仓库，未做发行代码签名。保留源码、.uid、.import 配置、GLB 和 .blend，忽略 .godot 缓存及发行临时文件。
