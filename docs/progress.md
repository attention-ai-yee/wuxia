# 青溪江湖 · 原生开发日志

## P0 · 原生启动与 Blender 往返

Godot 4.7.1.stable、Forward+、Blender 5.3.1，Windows x64。导出使用本机缓存的 4.7.1.stable 模板。1.1 基线源码和 Windows 包保留在原目录。

- 工程根为 `game/`，独立测试场景 `res://tests/p0_lantern.tscn`，按 E 转动。中文字体、地面、灯光、碰撞和输入已接入。
- `art/blender/props/lantern.blend` 中按集合导出纸面、框架、流苏。首次导出的流苏局部高度 0.498595 米，变更后 0.725181 米。
- [修改前](../tests/visual/p0_before.png)、[重导后](../tests/visual/p0_after.png)、[独立 EXE](../tests/visual/p0_exe.png)。后两图哈希完全一致。实机为 Vulkan 1.4.351，RTX 4060 Ti，1280×720。
- [散列](evidence/p0_sha256.txt) 和 [导出记录](evidence/p0_export.txt)。旧数据映射位于 [迁移快照](migration/v1.1-baseline.json)。
- 首次导入时尚未写入 main.gd，报缺少脚本。补上入口再次导入、测试、导出并运行通过。P0 目录 `dist/godot/p0-win64/` 仅用于验证，不是探索试玩。


## P1 · 首条连续路线

- 在用户要求下，原生版使用独立新档，取消 1.1 存档导入与兼容验收。旧游戏、旧存档不动。对照数值仍取自冻结的 1.1 内容，游戏运行仅读取 Godot 工程内的资源。
- Blender 新主角有 36 根骨骼与 19 段动作。修复了肩部开口和跑步后摆穿腿，优化到 78472 个三角面。[骨骼检查](evidence/rig.txt)、[跑动取样](../tests/visual/Run.png)。建筑源文件在 art/blender/qingxi。
- [青溪镇](../tests/visual/arrival.jpg) → 买药 → 接家书 → 标记 → [上桥](../tests/visual/on_bridge.jpg) → 到达长乐集 → 装配凌虚经 → 回到菜单保存。[连续输入日志](evidence/p1_route.txt)。首次模拟鼠标事件使用了物理像素坐标，未选中正确按钮。改为按视口逻辑坐标派发后通过。
- 用独立 Windows 版读取上述隔离测试档，家书、位置、银钱、药品和功法均恢复。[Windows 读回](evidence/p1_readback.txt)。437 项数据检查通过。P1 单独构建在 dist/godot/p1-win64/，人物配色、野外地标、声音和剑招特效将在后续阶段继续优化。

