# 剑隐千山　Godot 原生版 2.3.0

用 Godot 4.7.1 标准版导入 [game/project.godot](game/project.godot)，等待第一次资源导入完成，按 F5 运行。独立运行不依赖 Node、浏览器或 Blender。本包包含完整开发工程和可编辑母版，直接游玩可以使用另附的 Windows x64 压缩包。

水墨版与常规版共用代码和素材。F6 切换画风，F7 隐藏或恢复探索界面。单按空格轻跳。第二次按空格时，按得越久跳得越高。半格约 0.25 秒可上矮屋，满格约 0.5 秒可上客栈，继续按住会滑翔。系统设置有总音量、配乐、环境声和动作音效四项。

主菜单「新建游戏」自动另存，已有行迹可在「读取存档」中切换。打开「侠客鉴赏」即可查看沈行舟，面容、背纹、演武分别提供近景和动作预览。进入江湖后按 Esc → 试剑，可练习左键或 1 追击、右键或 2 弹反、C 闪避、E 或 3 收招。试剑不会改变探索进度。

- [街面轻跳](tests/visual/low_jump.jpg) · [半格借力](tests/visual/air_half.jpg) · [满格借力](tests/visual/air_full.jpg) · [青溪客栈屋脊](tests/visual/roof_inn.jpg) · [音画设置](tests/visual/hearing.jpg) · [配乐源文件](tools/audio/songbook.py)
- [沈行舟面容](tests/visual/inspect_face.jpg) · [披风刺绣](tests/visual/inspect_cape.jpg) · [收招](tests/visual/finisher.jpg)
- [玩法、操作和存档说明](docs/游戏指南.txt)
- [开发、资产导出与测试](docs/Godot开发手册.md)
- [进度记录与实机证据](docs/progress.md)
- [连续世界](game/world/valley.tscn)
- [沈行舟 · Blender 鉴赏工程](art/showcase/shen_xingzhou_studio.blend) · [全身](art/showcase/shen_full.png) · [面容](art/showcase/shen_portrait.png) · [背纹](art/showcase/shen_mantle.png) · [演武](art/showcase/shen_action.png)
- [沈行舟 · 游戏母版](art/blender/hero/shen_xingzhou.blend)
- [建筑、动物和场景母版](art/blender/qingxi/)
- [内容资源](game/data/catalog.tres)

源码中包含资产创作脚本和复现测试。重新制作场景时先从母版另存副本，完成手工编辑后用 tools/blender/export.py 导出。旧版 1.1 源码和本机登录资料均不在本开发包中。
