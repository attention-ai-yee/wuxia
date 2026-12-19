# 青溪江湖 · 原生开发日志

## 2.3.0 · 新建行迹与战斗动作试玩

[新建游戏](../tests/visual/new_game_menu.jpg) 会独立保存。前三个位置用满后继续增加，在[读档页](../tests/visual/save_pages.jpg)翻页切换。水墨版新档测试使用隔离目录，不操作个人存档。

重新烘焙战斗、架势和步法，增加分方向闪避。E 或 3 轻点重击、按住蓄力，蓄力中可以用 C 闪避。剑刃接触、格挡、弹反、破势与万剑归宗使用不同效果。[弹反](../tests/visual/deflect.jpg) · [收招](../tests/visual/finisher.jpg)

从 [Windows 水墨包](evidence/ink-release.json) 解压运行 [35 项新档与读档检查](evidence/ink-native-new-game.txt) 和 [12 项问雪峰实战检查](evidence/ink-native-combat-film.txt)，包含截图写入。实战回放以按键击败谢孤鸿。未做本版长时间性能测试。

## 2.2.2 · 按住借力，松开收力

首次起跳仍是 1.40 米。第二次按空格时立即借力，短按留在低处，按到借力条中线可登百草堂，按满可以上两层客栈。继续按住会在下降时滑翔，关掉按键提示就不会显示借力条。

| 第二次按键 | 平地实测总高度 | 画面 |
| --- | --- | --- |
| 轻点约 0.07 秒 | 2.45 米 | [小幅借力](../tests/visual/air_tap.jpg) |
| 约 0.25 秒 | 5.02 米 | [半格](../tests/visual/air_half.jpg) |
| 约 0.50 秒 | 9.26 米 | [满格](../tests/visual/air_full.jpg) |

按键时间连续控制第二跳高度，表中是三次实机输入回放。起跳时机、地形与当前垂直速度会影响实际落点。松开后不再追加上升动能，未学第三跳时再按不能重复借力。

- [屋面与轻功 149 项检查](evidence/roofs.txt) 覆盖 13 种按住时长、上升和下落中借力、松手、再次按下、半秒上限、落地重置和屋顶间通行。
- [水墨版独立包](evidence/ink-release.json) 的 [控高](evidence/ink-native-roof.txt)、[屋顶读档](evidence/ink-native-roof-read.txt)、[连续跨街](evidence/ink-native-roof-film.txt)、[风声和滑翔](evidence/ink-native-soundcheck.txt)、[野外三段跳](evidence/ink-native-field.txt) 共 5 组 90 项包含截图的窗口检查。声音检查逐帧对齐滑翔状态与风噪。
- 构建使用 Godot 主程序和独立日志。无窗口回放固定 60 Hz，匹配物理步长。战斗策略检查曾在写完结果后出现进程退出异常，固定帧率后连续五次正常退出并得到一致的 16 组结果。

## 2.2.1 · 轻跳与借力

水墨版将平地单跳的高度从 4.91 米降到 1.40 米，滞空从 1.38 秒缩短到 0.73 秒。单按不消耗真气，持续按住也只跳一次。镜头上移约 0.66 米，第一跳的风声减轻，脚下气环保留给二段借力。朝百草堂和青溪客栈均可双按空格上房，第二次按住继续滑翔。[街面单跳](../tests/visual/low_jump.jpg)

- [105 项屋面与轻功检查](evidence/roofs.txt) 覆盖首跳高度、滞空、真气消耗、双跳间隔、山墙斜坡与落点。分别在首跳后第 2、12、22、32 个物理帧触发二跳，最高处距起跳点约 9.26 至 9.60 米。
- 从 [水墨版独立包](evidence/ink-release.json) 解压运行 5 组共 78 项窗口回放，包括截图保存。[街面单跳和上房](evidence/ink-native-roof.txt)、[屋顶重启](evidence/ink-native-roof-read.txt)、[连续跨街](evidence/ink-native-roof-film.txt)、[声音和滑翔](evidence/ink-native-soundcheck.txt)、[野外及三段跳](evidence/ink-native-field.txt) 均通过。测试使用独立存档。

## 2.2.0 · 飞檐与剑声

青溪镇的百草堂可以从街面一跃登檐。朝两层客栈连按两次空格，第二次按住可以滑翔。按住疾行从百草堂跨街落到客栈，再跳上墨香斋，离檐后会自然落回街道。脚下高度随瓦面变化，屋脊上可以存档。塔尖、摊棚没有登记为落脚面。[低屋落点](../tests/visual/roof_shop.jpg) · [客栈屋脊](../tests/visual/roof_inn.jpg) · [读档](../tests/visual/roof_return.jpg)

五首曲目由地带、时辰和战斗状态选择。风声、流水、虫鸣会随环境过渡，白云寺有钟声，风铃亭有风铃。六类脚步包含屋瓦、石地、木桥、泥土、浅水和雪地。挥剑破风先于接触，弹反、极限闪避和收招时配乐短暂降低。[音画设置](../tests/visual/hearing.jpg) · [音源记录](../art/audio/CREDITS.txt)

- [屋面高度与动作](evidence/roofs.txt) 共 74 项。42 块屋面共用 7 份瓦面索引，逐个检查高度，重点路线覆盖斜坡、贴墙、山墙、城门、凉亭、连跳与离檐。另有 [声音](evidence/audio.txt) 113 项、[按键](evidence/bindings.txt) 52 项和 [战斗流程](evidence/combat_flow.txt) 29 项。
- 从独立目录用本地音源重做 5 首配乐、5 条环境循环和 63 个短音效。WAV 文件与成品逐字节相同，OGG 解码到双声道 16 位 PCM 后与成品完全一致。
- 重新解压 [常规版](evidence/release.json) 和 [水墨版](evidence/ink-release.json)。各完成 15 组窗口输入回放，常规版 341 项，水墨版 340 项，计入截图写入。差异为常规版在原画起始状态多一次 F6 切换。下方旧版性能数字仍只用于相应版本。
- [街面上房](evidence/ink-native-roof.txt)、[重启读档](evidence/ink-native-roof-read.txt)、[连续跨街](evidence/ink-native-roof-film.txt)、[声音切换与音量控制](evidence/ink-native-soundcheck.txt)、[画风切换](evidence/ink-native-switch-check.txt)、[问雪峰实战](evidence/ink-native-combat-film.txt) 使用真实程序的按键或鼠标事件回放。另有 [2.1.1 旧档](evidence/upgrade-read.txt) 与 [水墨试色版旧档](evidence/ink-upgrade-read.txt) 的跨版本读取验证，全部使用独立测试档。

## 2.1.1 · 战斗键位

交手时左手可以留在 WASD 附近。左键或 1 连击，右键或 2 格挡，E 或 3 破势和收招，C 闪避，F 绝招，R 用药，Tab 换敌。探索中的 E 继续互动。战斗中可用鼠标侧键 4、5 闪避和重击，也可点击右下角的招式或标签。上版 J、K、L、Ctrl 仍是默认布局的备用键，自定义绑定优先。[实战](../tests/visual/shortcut_bar.jpg) · [暂停](../tests/visual/pause.jpg) · [改键](../tests/visual/controls.jpg)

- [50 项按键检查](evidence/bindings.txt) 覆盖切换主键、保留旧键、自定义冲突、保存后恢复和默认布局。按键设置采用原有存储格式，未修改行迹数据结构。
- [31 项独立程序输入回放](evidence/native-shortcuts.txt) 验证实际游戏内的键位分流、直接点击、拖出释放、暂停、改键和恢复。鼠标侧键使用合成事件。另在 [1280 × 720](evidence/shortcuts-720.txt) 和 [1920 × 810](evidence/shortcuts-uw.txt) 窗口运行同一组输入回放。
- [问雪峰切磋](evidence/native-combat-film.txt) 用 1、2、3、E、C、F 替代远端按键，按键回放触发弹反、极限闪避、追击和收招。独立 [鼠标与步法](evidence/native-steps.txt) 和 [菜单与键位检查](evidence/native-menus.txt) 通过。
- 从 Windows 压缩包重新解压，10 组 276 项检查通过，包含截图保存。校验脚本修复了上一版计数行的语法问题，并支持另存截图。下方 2.1.0 的帧率与性能数据保留为该版记录，当前的交互截图与验收日志随最新包更新。

## 2.1.0 · 沈行舟与交手

主菜单打开「侠客鉴赏」，选择「面容」「背纹」「演武」。回到江湖后，非交手状态下按 Esc → 试剑。正式探索可继续使用 2.0 的行迹。

| 同一机位 | 2.0 | 2.1 |
| --- | --- | --- |
| 脸与发束 | [原近景](evidence/v20/portrait.jpg) | [新近景](../tests/visual/portrait.jpg) |
| 衣领、肩甲与披风 | [原织物](evidence/v20/stitch.jpg) | [新织物](../tests/visual/stitch.jpg) |
| 探索时的背影 | [原街景](evidence/v20/town_play.jpg) | [新街景](../tests/visual/town_play.jpg) |

- 沈行舟的 [Blender 母版](../art/blender/hero/shen_xingzhou.blend) 与运行时模型共用 37 根骨骼，34 个动作片段，5 个面部形态和 9 张内嵌材质贴图。GLB 高细节网格共 165,412 个三角面，包含斗笠与发髻等可切换部件，并非所有几何体都在同一帧可见。游戏额外计算视线、眨眼、凝神、受击以及披风、红绸、玉佩和发尾的惯性。[资产清单](evidence/assets.json)
- [步法](../tests/visual/motion_GuardLeft.jpg)、[疾行](../tests/visual/motion_Run.jpg)、[跳跃](../tests/visual/motion_Jump.jpg)、[三连末式](../tests/visual/motion_Light3.jpg)、[追击](../tests/visual/motion_Pursuit.jpg)、[收招](../tests/visual/motion_Finisher.jpg)。[脚底与衣摆](evidence/footwork.txt) 采样 Blender 中变形后的网格。走路、潜行、慢跑和疾行的支撑期片段也在 [Godot 导入后](evidence/timing.txt) 对照了移动距离。这些检查覆盖选定的平地动作，不能排除极端角度、坡面或混合动作中的短时穿插。
- 攻击命中后可以衔接下一式。按住防御不会刷新弹反时机。短按弹反、极限闪避、追击与破势收招都使用原键位。架势条、预警金圈、命中音效与镜头跟随同步调整。[防守时机](../tests/visual/window.jpg)、[踏影](../tests/visual/sidestep.jpg)、[破绽](../tests/visual/opening.jpg)、[收招](../tests/visual/finisher.jpg)
- 正式世界仍可自由游历。练习只在玩家主动打开时进行。原角色、时间、位置、任务与物品保留，胜负均不发放正式奖励。[试剑面板](../tests/visual/spar.jpg)、[结果](../tests/visual/spar_report.jpg)、[试剑隔离验证](evidence/native-spar.txt)
- 近景更新了宝箱、蒲团、碑刻、药草、木寨、岩层与植被。辅助制作由本机 dsh 在两个隔离目录编写宝箱与蒲团、剑碑与仙草的道具脚本。项目内已修正脚本接口和程序材质在 GLB 中的色彩丢失。游戏不依赖 dsh。[宝箱与蒲团](../tests/visual/craft.jpg)、[剑碑与药草](../tests/visual/wayside.jpg)

### 独立主角工程

[鉴赏工程](../art/showcase/shen_xingzhou_studio.blend) 包含完整的沈行舟一人。以下样张用 Blender 5.3.1、Cycles 和 RTX 4060 Ti 的 OptiX 渲染，布景、镜头与游戏实机不同。[全身](../art/showcase/shen_full.png) · [面容](../art/showcase/shen_portrait.png) · [背纹](../art/showcase/shen_mantle.png) · [演武](../art/showcase/shen_action.png) · [渲染记录](evidence/blender-studio.txt) · [重开文件检查](evidence/reopen-studio.txt)

### 2.1 验收

| 范围 | 结果 |
| --- | --- |
| 数据、存档与关键资源 | [464 项通过](evidence/data-tests.txt) |
| 输入、顿帧、追击、闪避、收招与资源 | [27 项通过](evidence/combat_flow.txt) |
| 内功与剑法组合 | [27 场回放均能取胜](evidence/duel.txt)，268 次出招计时偏差均在一个物理帧内 |
| 四种输入策略 | [16 次模拟](evidence/matchups.txt)。固定输入只按普攻能通过初级遭遇，对谢孤鸿落败。加入重击与绝招后能取胜。该结果用于对照策略，不能代表真人胜率。 |
| 压缩包解压运行 | 9 组、245 项通过，计入截图保存检查。含 [连续路线 18](evidence/native-route.txt)、[重启 5](evidence/native-read.txt)、[野外 24](evidence/native-field.txt)、[全图 104](evidence/native-world.txt)、[进出 8](evidence/native-cycles.txt)、[菜单 22](evidence/native-menus.txt)、[试剑 41](evidence/native-spar.txt)、[按键切磋 11](evidence/native-combat-film.txt)、[鼠标与移动 12](evidence/native-steps.txt)。按 QA 行末的 true 计数，排除整行存档内容。 |
| 跨版本读取 | 在独立 QA 路径用 [2.0 建档](evidence/upgrade-route.txt)，用 [2.1 解压版读取](evidence/upgrade-read.txt)，家书、区域、银钱与内功正确。未在玩家实际行迹上做测试。 |
| 大世界通行与稳定性 | 5,464 个胶囊采样未发现阻断道路的碰撞。6 次进入和离开江湖后主菜单均为 255 个节点、0 个孤立节点。 |
| 包体 | [Windows 可执行文件、资源、字体和许可的 SHA-256](evidence/release.json)。本地离线包，未做发行签名。 |

### 2.1 解压版性能

设备为 NVIDIA GeForce RTX 4060 Ti，Vulkan Forward+，物理窗口 1920 × 1080，精细画质，3D 渲染比例 1，关闭垂直同步。每个场景预热 10 秒后采样 60 秒。街道和桥面来回移动取景，交手测例保持三名对手在场，测试角色与对手的气血持续复位。

| 场景 | 平均 FPS | 帧时间中位数 | P95 | P99 | 最慢帧 | 引擎报告显存峰值 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 青溪镇街道 | 111.0 | 8.89 ms | 10.30 ms | 11.64 ms | 18.00 ms | 599.5 MiB |
| 桥面 | 129.7 | 7.60 ms | 8.84 ms | 10.10 ms | 21.76 ms | 599.5 MiB |
| 三人交手 | 102.7 | 9.26 ms | 15.95 ms | 18.53 ms | 25.12 ms | 611.7 MiB |

[完整数据](evidence/performance.json) 和 [原生日志](evidence/native-performance.txt)。以上为本机自动化采样的平均表现，具体帧率会受镜头、显卡负载和其他应用影响。脚本运行时使用独立测试路径。

---

## 2.0.0 及更早的开发记录

以下为当时的验收记录，涉及的计数和旧版限制仅对应当时的构建。2.0 的原始文本记录和部分同机位图片保存在 [历史目录](evidence/v20/)。其余截图路径随当前版本更新。

## P0 · 原生启动与 Blender 往返

Godot 4.7.1.stable、Forward+、Blender 5.3.1，Windows x64。导出使用本机缓存的 4.7.1.stable 模板。1.1 基线源码和 Windows 包保留在原目录。

- 工程根为 `game/`，独立测试场景 `res://tests/p0_lantern.tscn`，按 E 转动。中文字体、地面、灯光、碰撞和输入已接入。
- `art/blender/props/lantern.blend` 中按集合导出纸面、框架、流苏。首次导出的流苏局部高度 0.498595 米，变更后 0.725181 米。
- [修改前](../tests/visual/p0_before.png)、[重导后](../tests/visual/p0_after.png)、[独立 EXE](../tests/visual/p0_exe.png)。后两图哈希完全一致。实机为 Vulkan 1.4.351，RTX 4060 Ti，1280×720。
- [散列](evidence/v20/p0_sha256.txt) 和 [导出记录](evidence/v20/p0_export.txt)。旧数据映射位于 [迁移快照](migration/v1.1-baseline.json)。
- 首次导入时尚未写入 main.gd，报缺少脚本。补上入口再次导入、测试、导出并运行通过。P0 目录 `dist/godot/p0-win64/` 仅用于验证，不是探索试玩。


## P1 · 首条连续路线

- 在用户要求下，原生版使用独立新档，取消 1.1 存档导入与兼容验收。旧游戏、旧存档不动。对照数值仍取自冻结的 1.1 内容，游戏运行仅读取 Godot 工程内的资源。
- Blender 新主角有 36 根骨骼与 19 段动作。修复了肩部开口和跑步后摆穿腿，优化到 78472 个三角面。[骨骼检查](evidence/v20/rig.txt)、[跑动取样](../tests/visual/Run.png)。建筑源文件在 art/blender/qingxi。
- [青溪镇](../tests/visual/arrival.jpg) → 买药 → 接家书 → 标记 → [上桥](../tests/visual/on_bridge.jpg) → 到达长乐集 → 装配凌虚经 → 回到菜单保存。[连续输入日志](evidence/v20/p1_route.txt)。首次模拟鼠标事件使用了物理像素坐标，未选中正确按钮。改为按视口逻辑坐标派发后通过。
- 用独立 Windows 版读取上述隔离测试档，家书、位置、银钱、药品和功法均恢复。[Windows 读回](evidence/v20/p1_readback.txt)。437 项数据检查通过。P1 单独构建在 dist/godot/p1-win64/，人物配色、野外地标、声音和剑招特效将在后续阶段继续优化。


## P2 · 主角、青溪镇、镜头和交手

- 飞鹤披风、衣摆、金线、剑穗和斗笠保留在可编辑工程。游戏内 AnimationTree 混合地面移动，招式由物理帧决定，以归一化时间驱动 AnimationPlayer。剑光跟随 Grip、BladeTip。街面、草叶、天空与河流使用原生着色器。音乐、操作声和不同路面的脚步声随包提供。
- 左右换向、低矮障碍、斗笠开关、三档画质、键位调整以及菜单操作已接入。低灯座曾把镜头压到玩家背上，现分开相机和角色碰撞，视线内的亭柱等近景会淡出。[修正前](evidence/near_post_before.jpg) 和 [同位置复测](../tests/visual/pedestal.jpg)。
- [动作检查](evidence/v20/timing.txt) 在 Godot 读取骨骼姿态。招式判定与控制器分离的数值测试见 [三类对手与九种搭配](evidence/v20/duel.txt)。这项测试记录越过判定时间阈值的首个物理帧，不能保证所有镜头下剑尖都碰到敌人网格。远距离命中由剑气表现。
- 本阶段按新要求仅支持原生档。三槽位独立保存，损坏时读上一份备份。命令行复核提出的真气回满、药草采尽后失去指路已修正，拒写零血量档。保留垂钓的咬钩时机限制，未另加每日上限。

## P3 · 连续世界

- 青溪等七个建筑区拆成独立 tscn。其余地点共用地形、出生点、场景装饰和交互资源。保留 12 地点、11 具名人物、47 件交互对象、5 个委托、3 个奇遇、7 个营地。其余人物共用主角骨架，另用衣着、挂件、身形和动作区分。房屋仍以外景为主。
- DeepSeek Harness 桌面会话制作乌篷船和风铃亭脚本，dsh headless 制作梅花鹿、Sculta 台座脚本并静态复核玩法。主工程完成材质名修正、座椅让道、模型导出、接入和动态行为。Sculta 用于台座，绘制的灯笼和正式场景仍用 Blender、Godot。18 部件台座的 GLB 已在 Blender 回读量出 0.86 米并另存 .blend。详见 [导出记录](evidence/v20/sculta.txt)。
- 烟雾、飞鸟、桃花、雪、鹿群、结伴商旅、野外宝箱、瀑布、亭台、林野和河面浮标已接入。角色站立高度由游戏统一计算，近地移动由胶囊体与场景阻挡。南街至东桥路线用连续输入验证，其余区域覆盖以固定点取景、胶囊采样和交互测试为主。
- 道路测试首次在风铃亭发现一条斜向通路被靠椅碰撞挡住，缩短椅子后 5464 个采样点通过。另实走穿亭两条路线。[地点与碰撞复测](evidence/v20/world.txt)。


## P4 · 原生 Windows 发行

- 版本 2.0.0。以独立工程副本构建，复制时排除 .godot 缓存，先执行导入，再跑测试并用 Windows Desktop x86_64 预设导出。新包与 1.1 完全分离。[发行内容 SHA-256](evidence/v20/release.json)。[资产清单与散列](evidence/v20/assets.json) 覆盖 14 个 .blend 母版和 14 个对应的 GLB，角色是共享骨架加分件服饰。旧版的 15 个 GLB 不参与新游戏启动。
- [数据、重生、任务、存档与扩展测试](evidence/v20/data-tests.txt) 共 445 项通过。测试在隔离的 user://qa 下运行，覆盖真气为零、空值与坏档回退。临时 NPC、信物与委托使用独立目录和资源实例。
- [探索录像](evidence/v20/qingxi-journey.txt) 用模拟移动、点击和动作键，连续从青溪镇步行过东桥到长乐集，约 28 秒。[雪峰录像](evidence/v20/sword-duel.txt) 从预置对手附近开始，3 次弹反、25 次进攻、切磋获胜，约 18 秒。均为 Godot 电影模式固定 30 fps，转码为 H.264/AAC，验证音轨、时长并抽帧检查。这些录像不用于测性能。

### 正式版性能

在 RTX 4060 Ti 上用独立 Windows EXE、Vulkan、Forward+、精细档、物理窗口 1920×1080、3D 缩放 1.0 测试。界面设计尺寸 1600×900。垂直同步关闭，测试窗口在屏幕外，未同时录制。每段预热 10 秒再采集 60 秒。镇街和桥头用重复位移和镜头扫动，三人交手为维持负载持续补足双方气血。指标是本机该条件下的帧间隔，有后台负载影响，不能代表其他电脑或所有场景。

| 片段 | 平均 FPS | 中位帧时间 | P95 | P99 | 最长一帧 | Godot 报告峰值显存 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 镇街 | 62.8 | 16.03 ms | 19.29 ms | 19.99 ms | 34.90 ms | 528.9 MiB |
| 东桥 | 75.7 | 13.82 ms | 19.43 ms | 29.57 ms | 39.22 ms | 528.9 MiB |
| 三名对手 | 109.4 | 8.08 ms | 16.89 ms | 26.86 ms | 34.29 ms | 533.8 MiB |

[原始指标](evidence/v20/performance.json) 含绘制次数、图元数与最慢位置。[独立程序日志](evidence/v20/native-performance.txt)。P95 和 P99 符合预设目标，仍出现过 34–39 ms 单帧。跑动录像首次在固定帧率下因按键释放与视角更新不同步而偏离路线。录制测试已等待释放生效并按移动轴判断终点，重新跑通。


### 全新解压目录验收

对每个文件重新计算 SHA-256 确认与发布清单一致，然后从临时目录（包含中文和空格）启动独立程序。全部使用游戏内建的隔离测试存档，未打开玩家实际存档。

- [跨镇路线](evidence/v20/native-route.txt) 19 项和 [独立进程读回](evidence/v20/native-read.txt) 5 项通过。确认家书仍在追踪、银钱与药量、所处区域、内功装配均正确。
- [野外互动](evidence/v20/native-field.txt) 24 项通过。含潜行取盒、搭船、交信、钓鱼、夜镜、琴音、第三段跳、脱身、野战取胜与切磋救援。为加快救援流程，测试会降低测试角色气血。常规切磋胜利另有录像。
- [全图检查](evidence/v20/native-world.txt) 104 项通过，含 5464 个道路采样、物件可接近、12 处站立与发现、东西和南北实走风铃亭、快行。全图截图使用固定起点。
- [往返检查](evidence/v20/native-cycles.txt) 8 项通过，6 次回到主菜单时均为 252 个节点、0 个孤立节点、Godot 报告显存约 430.07 MiB。[菜单与键位](evidence/v20/native-menus.txt) 12 项通过。
- 以上检查数包括截图保存断言。原生窗口由程序自动输入、无手动游玩结论。未做发行签名。常规体验仍可能有衣摆在大幅动作时短时穿插、近距离镜头与建筑出现遮挡，其他居民复用主骨架，楼宇以外景为主。下轮建议重点做独立角色体型、自然对话和可进入的室内。
- 另外解压开发包，重新导入 Godot 后 445 项检查与 27 组对战模拟再次通过。用独立副本逐个重导全部 14 个 Blender 源文件，GLB 散列与资源清单完全匹配。
