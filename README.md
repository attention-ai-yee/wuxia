# 剑隐千山 · 青溪江湖

## 2.5D 即时战斗版 0.21.11

当前主力版本，在 [jianyin-2.5d](jianyin-2.5d/README.md)。进入该目录后运行 `npm ci` 和 `npm start` 即可试玩。运行 `npm run package` 生成 Windows 版。见 [开发日志](jianyin-2.5d/DEVLOG.md) 和 [真机记录](jianyin-2.5d/docs/真机记录.md)。

## UE 5.9 · 青溪试剑 0.2.4

本机双击 `启动剑隐千山 · UE5.lnk` 或 [Qingxi.exe](dist/unreal/Win64-0.2.4/Qingxi.exe) 进入长街。外带时用 [Windows 完整包](dist/unreal/Jianyin-UE5-0.2.4-Win64.zip)，保留随附的 Engine 和 Qingxi 文件夹。

[两人站姿](dist/unreal/Unreal/Qingxi-Standing.png) · [角色 Blender 文件](dist/unreal/Blender/Qingxi-Swordsmen.blend)

[动作衔接对比录像](dist/unreal/Unreal/Qingxi-Flow-Compare.mp4) 使用相同的按键时序。试试缓步转身、冲刺反向、松开方向键收步，再在跑动中轻点左键。站立和缓步时以正手持剑，剑尖斜向前下方。

**按 T 邀谢孤鸿切磋，按 X 收剑离开。** 看见金圈时轻点右键弹反，接左键追击，破势后按 E 终结。左键持续轻剑，按住 E 蓄力，C 闪避，F 绝招，R 回春。战前用 1、2、3 分别切换内功、剑法、难度。按 Tab 看招式说明。

WASD 移动，鼠标转向，左 Shift 疾跑，Z 切换缓步，Q 回正或切换锁定。空格轻跳，第二跳按得越久升得越高。V 回长街，B 去月下渡口。F6 看演武，F7 和 F8 自由看景。[详细操作](unreal/Qingxi/试玩说明.txt) · [实机走跑与交手录像](dist/unreal/Unreal/Qingxi-Sparring.mp4)

UE 版已接入单人切磋、内功和剑法搭配，冒险养成、多人围攻、委托和存档仍在 Godot 版。后续开发请看 [UE 工程入口](unreal/Qingxi/README.md)、[原生项目](unreal/Qingxi/Qingxi.uproject) 和 [原生工程包](dist/unreal/Qingxi-Native.zip)。美术母版沿用 `art/blender`。

## Godot 2.3.0 · 水墨版

**Godot 原生 Windows 版**。主菜单点「新建游戏」自动另存，点「继续游戏」返回上次游玩的行迹。「读取存档」里可以翻页切换。进入江湖后按 Esc → 试剑，轻点 E 或 3 重击，按住蓄力，方向键位 WASD 配合 C 闪避。

单按空格轻跳，平地约 1.4 米。空中第二次按空格时，轻点小幅借力，按到左下角中线约 0.25 秒可跃上百草堂，按满约 0.5 秒可跃上两层客栈。继续按住会在下降时滑翔。落在屋顶后能走、停、存档。F6 切换三种画风，F7 隐藏探索界面。系统设置中可调总音量、配乐、环境声和动作音效。

主菜单进入「侠客鉴赏」可以近看沈行舟的面容与白鹤披风，切到「演武」看慢放。江湖仍可自由探索。进入游戏后，非交手状态下按 Esc，选择「试剑」即可练习弹反、闪避、追击与收招。

- 双击 `启动剑隐千山 · 水墨版.lnk` 或运行 [水墨版](dist/godot/2.3.0-ink-win64/剑隐千山.exe)，保留同目录的 .pck 文件。水墨版存档目录为 `%APPDATA%/JianYinInkStudy211/saves`。
- [Windows x64 完整包](dist/godot/剑隐千山-Godot-2.3.0-ink-Windows-x64.zip) · [二跳控高演示](dist/godot/qinggong-2.2.2.mp4) · [青溪游历](dist/godot/qingxi-ink-2.2.mp4) · [独立试听](dist/godot/听剑-2.2/)
- [玩法与按键](docs/游戏指南.txt) · [Godot 开发手册](docs/Godot开发手册.md) · [开发及验收日志](docs/progress.md)
- [游戏工程](game/project.godot) · [世界场景](game/world/valley.tscn) · [沈行舟 Blender 母版](art/blender/hero/shen_xingzhou.blend) · [单人鉴赏工程](art/showcase/shen_xingzhou_studio.blend)
- [沈行舟单人展示](dist/godot/shen-xingzhou-2.1.mp4) · [问雪峰实战 · 2.3.0 录像](dist/godot/sword-2.3.0.mp4) · [角色背纹](tests/visual/inspect_cape.jpg) · [主角动作](tests/visual/motion_Light1.jpg)

交手时左键或 1 连击，右键或 2 格挡，E 或 3 重击、收招，C 闪避，F 绝招，R 用药。也可直接点右下角技能和键位标签。探索时 E 继续互动。[实战键位](tests/visual/shortcut_bar.jpg)

常规版存档在 `%APPDATA%/JianYinQingXi/saves`。2.2.0 沿用 2.1 和 2.0 的三个行迹。试剑只使用临时副本。项目根目录另有旧版入口，1.1 继续使用原有存档。

---

## 旧版 1.1 参考

下文记录原有网页和 Electron 版本。维护新版请使用上方 Godot 开发手册。迁移前的 [执行计划](DeepSeek-执行方案.md) 和 [验收计划](docs/migration/迁移与验收.md) 保留作为历史参考，涉及 1.1 档案迁移的条款已按用户要求取消。

在同一张三维地图中走访村镇、寻访剑碑、帮助行人、下水垂钓或与剑客切磋。地图开放顺序由玩家决定。地方、敌人和委托没有关卡依赖。

## 直接游玩

- 本机双击根目录的 `启动剑隐千山 · 1.1 旧版.lnk`，或运行 `dist/JianYin/剑隐千山.exe`。
- 换电脑时，复制 `dist/剑隐千山-Windows-x64.zip` 并解压完整文件夹。游戏尚未做发行签名。
- 浏览器离线试玩可打开 `剑隐千山.html`。浏览器版和桌面版各自维护本地存档。
- 键位和游玩说明见 [玩法说明](玩法说明.txt)。在游戏里按 Esc 也可查看键位。

## 1.1 版开发环境与构建

程序使用 Three.js、原生 JavaScript、Web Audio 与 Electron。角色和地形在启动时由代码创建，游戏内字体、音效和模型均可离线使用。开发环境使用 Node.js 24，测试还用到本机 Chrome。Windows 打包脚本使用 Python 3.11 或更高版本。

```powershell
npm ci
npm run build
npm test
npm run models
npm run package
npm run desktop
npm run verify
```

`npm run build` 同步更新单文件试玩版和桌面资源。修改源文件后重新构建，再重开游戏。现有工作区已带有 Windows 运行时。若在全新的目录重建桌面版，需将 `electron-v40.9.3-win32-x64.zip` 放在项目根目录，或使用本机 Electron 缓存。打包脚本会校验指定版本的压缩包摘要。

| 希望改动 | 对应文件 |
| --- | --- |
| 地名、道路、房屋坐标、村民、对话、物件、委托与营地 | [atlas.js](src/atlas.js) |
| 行走、驻足、发现、任务、奇遇、轻功、遭遇与脱身 | [journey.js](src/journey.js) |
| 地形、河流、桥、建筑、植被、场景遮挡与碰撞 | [land.js](src/land.js) |
| 角色结构、服饰、造型、实时动作 | [actor.js](src/actor.js) 和 [residents.js](src/residents.js) |
| 行商、飞鸟、鹿、花瓣和垂钓 | [travel.js](src/travel.js) |
| 内功、剑法、升级数值与存档字段 | [progression.js](src/progression.js) |
| 交手判定、姿态、敌方行为、特效和音乐 | [combat.js](src/combat.js)、[fx.js](src/fx.js)、[audio.js](src/audio.js) |
| 输入、镜头、存档时机和界面切换 | [main.js](src/main.js) |
| 舆图、见闻、背包、提示、各类界面 | [ui.js](src/ui.js)、[style.css](src/style.css) |
| 开始画面、古建筑生成函数、底层几何 | [world.js](src/world.js)、[art.js](src/art.js)、[foliage.js](src/foliage.js) |

### 地图与进度

使用米为单位，X 轴正向为东，Z 轴负向为北。现有可行走边界为中心向四边各 182 米。地表高度和站立高度分别由 `terrain` 和 `floorAt` 决定。新增道路时，同时跑 `node tests/terrain.cjs` 检查道路中心、物件和快行落点是否被建筑或树木挡住。

存档键为 `jianyin-save-v1`。地点、营地、采集点和部分人物外观按数组位置编号。为兼容现有存档，可优先追加新记录。需要重新排序时先做编号迁移。存档保存英雄状态、已探索地点、时辰、背包、委托、已拾取物、声望和已清理的营地。交手过程中的敌人状态与即时动作不保存。

### 模型资产

[models](models) 含 14 个角色和一把青锋剑的二进制 glTF 导出件。角色保留分层关节节点和 11 段节点动画，可以导入 Blender 查看。衣摆变形、风吹飘带、运行时投影和特效由游戏代码实时计算，没有烘焙进 GLB。游戏采用分段关节模型。导出件没有传统的整身权重蒙皮。

`npm run models` 根据当前代码重新生成并回读检查导出件。直接编辑 GLB 后，如果要让修改出现在游戏内，需要增加模型加载与动作映射，或将造型改动移入生成代码。请把手工修改的版本另存，以免重复导出时覆盖。

### 测试

- `npm test` 依次覆盖成长与探索、战斗组合、地图可达性、键鼠操作与重开存档、野外交互和救援。
- `npm run desktop` 在隔离的临时存档下启动 Windows 程序，以离屏渲染方式跑一条真实键盘路线。
- `npm run verify` 临时解压发行包，验证从压缩包内的可执行文件进入地图。
- `node tests/places.cjs` 和 `node tests/explore.cjs` 分别输出地点与交互截图。分地点检查采用预置起点，跨镇检查实际步行过桥。

当前版本聚焦青溪一带的户外探索。屋舍主要是外景，买药和休息通过街上的人物或歇脚点完成。
