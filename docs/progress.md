# 青溪江湖 · 原生开发日志

## P0 · 原生启动与 Blender 往返

Godot 4.7.1.stable、Forward+、Blender 5.3.1，Windows x64。导出使用本机缓存的 4.7.1.stable 模板。1.1 基线源码和 Windows 包保留在原目录。

- 工程根为 `game/`，独立测试场景 `res://tests/p0_lantern.tscn`，按 E 转动。中文字体、地面、灯光、碰撞和输入已接入。
- `art/blender/props/lantern.blend` 中按集合导出纸面、框架、流苏。首次导出的流苏局部高度 0.498595 米，变更后 0.725181 米。
- [修改前](../tests/visual/p0_before.png)、[重导后](../tests/visual/p0_after.png)、[独立 EXE](../tests/visual/p0_exe.png)。后两图哈希完全一致。实机为 Vulkan 1.4.351，RTX 4060 Ti，1280×720。
- [散列](evidence/p0_sha256.txt) 和 [导出记录](evidence/p0_export.txt)。旧数据映射位于 [迁移快照](migration/v1.1-baseline.json)。
- 首次导入时尚未写入 main.gd，报缺少脚本。补上入口再次导入、测试、导出并运行通过。P0 目录 `dist/godot/p0-win64/` 仅用于验证，不是探索试玩。

