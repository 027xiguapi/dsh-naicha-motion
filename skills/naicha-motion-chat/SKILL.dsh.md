---
name: naicha-motion-chat
description: 在 DeepSeek Harness 的聊天框里一步步做完一条手绘跟随动画（口播→风格→字幕/分镜→静帧→预检调整→出片）。用户说「做动画/手绘动画/奶茶动画/把这段话做成动画/继续上次的动画/改第几镜」时使用。复用插件注册的 naicha_* 工具，不依赖侧边栏。
user-invocable: true
---

# 奶茶手绘动画 · DSH 聊天工作流

在 DSH 聊天框里把用户的一句话口播做成一条**带音轨的手绘跟随动画**。所有工程能力来自插件注册的 `naicha_*` 工具；侧边栏和聊天读写同一个 `projects/<id>/project.json`。

## 先读两份参考

1. [`references/workflow.md`](references/workflow.md) —— 七步状态机与硬规则（**必读**）。
2. [`references/tools-dsh.md`](references/tools-dsh.md) —— 每个 `naicha_*` 工具的参数、返回与新建工程结构（**执行前必读**）。

## 工作原则（违反即失败）

- **每步先说再做什么、做完回显中文摘要、进下一步前确认**。用户给过的信息不重复问。
- **不倒 JSON**：工具结果只在内部流转，给用户看人话和路径。
- **出图前提醒积分**：用环境里的生图能力逐镜生成时，先说清成本、得到同意。
- **QA 不放水**：`naicha_render` 的 `plan` 失败就修静帧/区域，不改阈值。
- **同一份工程**：`naicha_get_project` 可随时复查；回到任一步改完只重跑受影响的下游。

## 入口分流

- 用户给了新文案/标题 → 从 S0 开始：用 `naicha_list_projects` 看有没有可复用工程，按 `tools-dsh.md` 的说明建工程或沿用，把 `id` 记在会话里。
- 用户说「继续上次 / 改第 N 镜 / 重新出片」→ 先 `naicha_list_projects` 定位工程，`naicha_get_project` 看阶段，跳到对应步骤。
- 用户没说风格 → 展示三种中文名让他挑；说「你定」默认 `line-art` 并说明。

## 渲染与失败

`naicha_render` 一定先 `plan`，通过后再 `film`。渲染默认走 Remotion（需宿主已装 npm 依赖 + Chrome）；仅 `NAICHA_RENDERER=python` 回退时才依赖宿主 Python + NumPy + Pillow。报错时提示用户检查对应渲染器环境，**不要**放宽阈值或伪造通过。

## 交付

成片是 `film` 返回的 `report.output` 绝对路径。在文字里给出：风格、镜头数、时长、QA 结论、音轨是否已合入，并说明可用 `naicha_get_project` 复查或回到任一步调整。
