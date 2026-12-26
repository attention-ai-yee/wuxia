# 给编码代理的说明

这是武侠游戏仓库。**当前只开发 `jianyin-2.5d/`**，其余目录（`qingxi-live`、`jianghu`、`game`、`unreal`、`src`、`art`、`models` 等）是旧版本或素材来源，只读，不要改动、移动或删除。

要做的事在 [jianyin-2.5d/docs/Gemini任务.md](jianyin-2.5d/docs/Gemini任务.md)，按顺序做。上一轮的 [Codex任务.md](jianyin-2.5d/docs/Codex任务.md) 已经做完。动手前再读 [制作规范](jianyin-2.5d/docs/规范.md) 和 [开发日志](jianyin-2.5d/DEVLOG.md) 最近三节。

## 项目要求

- 电脑端 2.5D 即时战斗武侠，直接在地图上按键放武学。核心是武学、兵器、内功三者的搭配。
- 不新增地图。现有七张可以扩大、加内容，由 Claude 负责改 `maps.js`。
- 重视手感和流畅度，难度稍偏难。
- 画面和声音要统一，按规范做，用自动检查把关。
- 与仓库主人交流、文档、界面文字、提交说明一律用简体中文，写短句，不用网络腔。

## 命令

都在 `jianyin-2.5d/` 里运行，需要 Node.js 22.12 以上。

```
npm ci
npx playwright install chromium   # 只需一次，Linux 缺系统库时加 --with-deps
npm start                         # 试玩 http://127.0.0.1:5180
npm run build && npm test         # 提交前必跑，约一分钟
npm test 悬赏                     # 只跑名字含“悬赏”的检查
npm run package                   # 生成 Windows 版，在 dist/desktop
```

- `npm test` 检查的是 `dist/web` 里的成品，改完源码要先 `npm run build`。
- 构建会清空 `dist/web`，不要和测试或打包同时进行。
- 没装 playwright 时浏览器检查会被跳过，只剩两项。看到“跳过浏览器检查”不算通过。

## 代码结构

| 位置 | 内容 |
| --- | --- |
| `src/data/arts.js` | 武学、内功、共鸣、兵器、玉佩 |
| `src/data/story.js` | 人物、主线、对话、首领奖励、商品 |
| `src/data/foes.js`、`maps.js` | 敌人与招式表、地图布置 |
| `src/data/rules.js`、`sounds.js` | 全局规范数值、声音总表，游戏和检查共用 |
| `src/game/game.js` | 存档、换图、操作、成长、悬赏、护镖、论剑台、每帧更新 |
| `src/game/archery.js` | 弓的普攻、箭术与绝技 |
| `src/game/skills.js` | `CAST` 里一个函数就是一门武学，参数 `r` 有值表示触发了共鸣 |
| `src/game/combat.js`、`foe.js`、`actor.js` | 命中与受伤、敌人行为、人物动作 |
| `src/engine/` | 地形、立绘、特效、镜头、音频 |
| `src/ui/hud.js`、`panels.js` | 画布战斗界面、网页窗口（行囊、武学、舆图、商店、设置） |
| `tests/systems.js` | 浏览器里的检查，每个函数返回问题列表，空列表即通过 |

浏览器控制台里 `window.__jy` 有 `game`、`ui`、`view`、`tick`、`makeFoe` 等。网址加 `#manual` 后不自动走帧，由测试调用 `game.update(1/60)` 或 `tick(1/60)` 推进。

## 写代码

- 原生 ES 模块，不加框架、不改 TypeScript、不加运行时依赖。
- 现有代码一行很长，**不要全文件格式化**，那会让别人的改动全部冲突。要改某个长函数时可以只把它拆开。新代码写进新文件，按正常格式换行。
- 注释只写原因和约束，用中文。
- 数值放 `src/data/`，不散落在逻辑里。
- 随战斗推进的延时用 `game.after(秒, fn)`，不用 `setTimeout`，否则暂停和测试时会错乱。

## 容易踩的坑

- **存档**：不兼容旧版本。改了存档格式，把 `src/game/game.js` 的 `SAVE` 加一，旧行迹直接作废，不写迁移代码。新增字段放在第一层，在 `NEW()` 给默认值。
- **测试存档**：`tests/systems.js` 的 `full()` 不经过 `NEW()`。加了存档字段，那里也要加。
- **对话**：`talk()` 里主线对话优先于平时对话。支线选项加在平时对话里，不能挡住主线、商店和“告辞”。
- **护镖和论剑台**进行时不存档，也不该触发其它任务。
- **字体**：字体按用到的字裁剪。加了新字，“字库”检查会提示，运行 `python tools/fonts.py`（需要 `fonttools brotli`）后把字体和 `tools/glyphs.txt` 一起提交。
- **声音**：只能播放 `sounds.js` 里登记过的用途名，优先复用现有的。
- **界面**：窗口打开时 `game.paused` 为真；文字大小用 `em`，战斗界面用传入的比例 `u`。最小窗口 1024×600 也要放得下。

## 提交

- 不直接推送 `main`，不强推，不自己合并。分支与 PR 的做法见任务文档。
- 提交说明写做了什么，例如“新增支线任务与任务簿”。
- 每完成一项任务：`npm run build && npm test` 全过，写明改动、检查结果和仍有的不足（写在哪里见任务文档）。
- 不许为了通过而放宽 `rules.js` 的数值、删减或跳过检查。确实需要改标准时，在 PR 里写明理由，交给仓库主人决定。
- 没做到、没测到的直接写出来，不要写成已完成。
