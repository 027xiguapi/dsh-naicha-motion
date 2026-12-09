# 工具适配（DSH 环境）

在 DeepSeek Harness 里，工程能力由插件注册的 `naicha_*` 工具提供（不需要命令行）。工具返回结构化对象，给用户看中文摘要，不要倒 JSON。

## 工具到步骤的映射

| 步骤 | 工具 | 参数与返回要点 |
|---|---|---|
| S0 建工程 | `naicha_list_projects` → `naicha_update_project` | DSH 没有独立 create 工具：读不到就自己按 `project.json` 结构造一个（见下），或直接沿用已有工程。工程目录由插件 `projects/` 管理。 |
| S1 风格 | `naicha_get_project` + `naicha_update_project` | 改 `project.style` 为 `line-art`/`poster`/`clay` 后写回。 |
| S2 字幕 | `naicha_generate_subtitles` | `{id, text}` 由一句话生成；或 `{id, srt}` 导入 SRT；有音轨传 `duration` 对齐。返回 `project`、`srt`。 |
| S2 音轨 | 上传走侧边栏，聊天侧用 `naicha_get_project` 核对 `audio.duration` | 音轨上传当前需侧栏；聊天里可提示用户上传后回来继续。 |
| S3 分镜 | `naicha_apply_subtitles` | `{id, mode:'auto'|'each', maxSeconds}`，返回 `scenes`。 |
| S4 提示词 | `naicha_build_prompt` | 返回 `bundle.scenes[].imagePrompt`、`routeNotes`、`agentTask`。 |
| S4 生图 | 用环境提供的生图能力（chatcut-image-gen 或宿主图像工具） | 按 `imagePrompt` 原文逐镜生成；**先告知积分成本**；图落到本地绝对路径。 |
| S4 导入 | `naicha_import_still` | `{id, scene:<1-based>, filePath:<绝对路径>}`，写回 `scenes[i].image`。 |
| S5 改镜头 | `naicha_get_project` + `naicha_update_project` | 改 `scenes[i]` 的 `title`/`visual`/`duration`/`regions` 后写回。 |
| S5 预检 | `naicha_render` | `{id, command:'plan'}`，返回 `report`、`failures`。 |
| S5 预览 | `naicha_render` | `{id, command:'preview'}`，返回 `preview`。 |
| S6 出片 | `naicha_render` | `{id, command:'film'}`，返回 `report.output`、`frames`。 |

## 新建工程的最小 project.json

DSH 侧没有独立 create 工具时，用 `naicha_update_project` 写入下面结构（id 用一个短随机串，插件会在 `projects/<id>/` 建目录）：

```json
{
  "version": 2, "title": "标题", "style": "line-art",
  "spec": { "width": 1920, "height": 1080, "fps": 24 },
  "caption_safe_ratio": 0.24, "final_hold_seconds": 0.9, "seed": 7,
  "audio": null, "subtitles": null, "scenes": []
}
```

若 `naicha_update_project` 对不存在的 id 报错，先让用户在侧栏点一下新建，再用 `naicha_list_projects` 取 id 继续——**不要声称已经建好**。

## 渲染环境与失败处理

`naicha_render` 默认走 Remotion。报 Remotion/Chrome 相关错误时，提示用户确认宿主已 `npm install` 且有 Chrome（可设 `NAICHA_CHROME`）；仅 `NAICHA_RENDERER=python` 回退时报 `No module named 'numpy'` 才是 Python 缺依赖，提示配置 Python + NumPy + Pillow。**不要**放宽 QA 阈值或伪造通过。

## 硬约束

- `naicha_render` 一定先 `plan`，通过再 `film`。
- `plan` 失败时修静帧/区域，不要改阈值。
- 每步执行前说明、执行后回显、进入下一步前确认。
- 工程与侧栏是同一份 `projects/<id>/project.json`，改完侧栏可见。
