# CLI 参考（WorkBuddy 环境）

脚本：`D:/work/dsh-naicha-motion/scripts/naicha-cli.mjs`。每个命令输出**一个 JSON 对象**，含 `ok`、`command` 和 `next`（下一步的建议命令与话术）。工具之间传 JSON，给用户看中文摘要。

工作目录固定用绝对路径，避免 Git Bash 与 Node 的 `/tmp` 解析差异。临时文件放工程内 `.chat-tmp/`。

## 调用格式

```sh
node D:/work/dsh-naicha-motion/scripts/naicha-cli.mjs <command> [--key value | --key=value]
```

先看有哪些命令：`... help`。所有命令失败时输出 `{"ok":false,"error":"..."}` 且退出码 1，不要忽略 `ok`。

## 环境与前置

默认用 **Remotion 渲染器**（React 逐帧合成 + 自带 H.264 编码），需要：

- Node 20+，且插件目录已 `npm install`（`remotion` / `@remotion/bundler` / `@remotion/renderer` + React）。
- Chrome/Chromium：自动探测常见路径，或用 `NAICHA_CHROME` 指定 `chrome.exe` 绝对路径。
- `FFMPEG` / `FFPROBE`：仅音频时长探测用，可选；出片不需系统 ffmpeg。

旧 numpy 引擎仍可作回退：`NAICHA_RENDERER=python`，此时才需要 Python 3 + NumPy + Pillow（`NAICHA_PYTHON` 指向带依赖的解释器）。

- `NAICHA_ROOT`：工程根目录，默认 `D:/work/dsh-naicha-motion/projects`。

首次跑 `plan`/`film` 若 Remotion 相关依赖缺失，先 `cd D:/work/dsh-naicha-motion && npm install`。若宿主切到 python 回退后报 `ModuleNotFoundError: No module named 'numpy'`，找一个有 numpy/pillow 的解释器用 `export NAICHA_PYTHON=...` 指向再重试。**不要**为了让检查通过去改渲染器或阈值。

## 逐步命令与返回要点

| 步骤 | 命令 | 返回里要回显给用户 |
|---|---|---|
| S0 建工程 | `init --title "标题" [--style poster] [--aspect 9:16]` | `id`（后续每步都要带）、`project.style` |
| S1 选风格 | `styles` / `set-style --id <id> --style <id>` | 三选一的中文名与气质 |
| S2 字幕 | `subtitles --id <id> --text "文案" [--duration N]` 或 `--srt-file <path>` | `cues` 条数、`srt` 文本；有音轨时说明已对齐 |
| S3 分镜 | `scenes --id <id> [--mode each] [--max-seconds 6]` | `scenes[]` 的序号、时长、旁白 |
| S4 提示词 | `prompt --id <id> [--write]` | `scenes[].imagePrompt`、`routeNotes`；`--write` 落盘到 `out/` |
| S4 生图 | 用 ImageGen 按 `imagePrompt` 生成，输出到 `assetsDir`（由 `path --id <id>` 查） | 先告知积分成本；逐镜回显进度 |
| S4 导入 | `image --id <id> --scene <1-based> --file <本地图片绝对路径>` | `project.withImage`/`project.scenes` |
| S5 预检 | `plan --id <id>` | `ok`、`failures[]`；失败翻成中文 |
| S5 预览 | `preview --id <id>` | `preview.frames`、预览路径 |
| S5 改镜头 | `set-scene --id <id> --scene <n> [--title] [--visual] [--duration] [--regions '[...]']` | 改动后的 scene 数据；regions 用相对坐标 |
| S6 出片 | `film --id <id>` | `video` 绝对路径、`report.frames`、QA 摘要 |
| 复查 | `status --id <id>` / `get --id <id>` / `list` | `stage`、`missing`、`hasFilm` |

## 生图（ImageGen）

用工具搜索找到图像生成工具，再执行。关键参数：

- `prompt`：该镜 `imagePrompt` **原文**，不删约束。
- `size`：横屏用 `1536x1024`，竖屏用 `1024x1536`。
- `output_dir`：设为 `path --id <id>` 返回的 `assetsDir`。
- 生成后文件名由工具决定，用 `image --file <返回的文件绝对路径>` 导入。

**成本提醒**：生成前必须告诉用户每张约 5–10 积分，逐镜生成 N 张约 5N–10N 积分，得到同意再动手。

## regions 怎么写

相对画布的 `[x0, y0, x1, y1]`，`order` 是绘制顺序，`weight` 是配时权重（默认 1，调大=画得慢）。没有 regions 时整张静帧一次画完。

```sh
node .../naicha-cli.mjs set-scene --id <id> --scene 2 --regions '[{"name":"杯子","order":0,"weight":1.4,"rect":[0.30,0.15,0.70,0.72]},{"name":"吸管","order":1,"rect":[0.55,0.05,0.70,0.30]}]'
```
