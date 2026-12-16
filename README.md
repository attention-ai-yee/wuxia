# 剑隐千山 · 青溪江湖

> **新版本开发入口**　已确定使用 Godot + Blender。请先阅读 [DeepSeek 执行方案](DeepSeek-执行方案.md) 和 [迁移与验收手册](docs/migration/迁移与验收.md)。下面记录的是现有 1.1 版的玩法、源码和构建方式，供运行旧版与迁移对照。

在同一张三维地图中走访村镇、寻访剑碑、帮助行人、下水垂钓或与剑客切磋。地图开放顺序由玩家决定。地方、敌人和委托没有关卡依赖。

## 直接游玩

- 本机双击根目录的 `启动剑隐千山.lnk`，或运行 `dist/JianYin/剑隐千山.exe`。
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
