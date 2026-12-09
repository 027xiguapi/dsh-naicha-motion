![手绘动画工作台：选风格 → 音轨 & 字幕 → 提示词](preview.svg)

# 手绘动画

DeepSeek Harness 插件：右侧栏的三步式手绘跟随动画工作台，加给 Agent 用的 7 个工具。

- **第一步 选风格**：编辑式线稿 / 复古海报插画 / 3D 黏土风，风格只换颜料层。
- **第二步 音轨 & 字幕**：上传自己的音频 + SRT；没有 SRT 时用一句话生成时间轴，再切成分镜。
- **第三步 提示词**：生成每镜的静帧提示词、绘制要求和一段可直接交给 Agent 的 skill 任务，由 `$hand-drawn-follow-animation` 完成绘画与出片。

渲染仍然是确定性的：**ImageGen 只负责每镜一张原创静帧**，Python 渲染器负责路径规划、笔尖锁定的像素显色、手部运动、字幕带与 QA。

## 打开

右侧栏的开始页有「手绘动画」卡片，点一下打开；也可以在 tab 条的 + 里选它。
没有 DSH 时用本地预览：`node scripts/dev-server.mjs` → `http://127.0.0.1:4599/naicha/`。

## 三步流程

### ① 选风格

三张卡片，点一下即保存并进入第二步。三种风格共用同一套运动系统：

| 风格 | id | 媒介 | 配色 |
|---|---|---|---|
| 编辑式线稿 | `line-art` | 单色墨线 + 纸纹 | 墨黑 / 纸色 / 一层灰 |
| 复古海报插画 | `poster` | 四色丝网套印 + 网点 | 米黄 / 砖红 / 藏蓝 / 芥黄 / 松绿 |
| 3D 黏土风 | `clay` | 软陶定格 + 柔和体积光 | 奶油 / 陶土 / 抹茶 / 暖白 |

风格定义在 `styles.js`，同时供提示词生成与界面卡片使用，改一处即可。

### ② 音轨 & 字幕

- **音轨**：mp3 / wav / m4a / aac / ogg / flac，≤64 MiB。上传后用 `ffprobe` 读真实时长（没有 ffprobe 时回退解析 WAV 头），时长会用来对齐字幕时间轴，出片时也会把这条音轨合进 MP4。
- **字幕**：
  - **上传 SRT**：解析后逐条可改文字。
  - **一句话生成**：按标点和字数切句、按 4.6 字/秒估算时长；有音轨时按音轨总长等比分配，保证末条正好落在音频结束处。每条至少 1.4 秒，过短会先合并。
- **切分镜**：字幕是时间轴，镜头才是画面单位。
  - `合并`（默认）：按「单镜上限」（默认 6 秒）和 42 字上限合并相邻字幕。
  - `每条一镜`：一条字幕一个镜头。
  - 应用时按序号保留已导入的静帧。

### ③ 提示词

三个页签：

1. **静帧提示词**：每镜一段，结构是「风格 → 配色 → 形状语言 → 画面内容 → 构图 → 硬约束 → 禁止」，可直接复制给任意生图工具。
2. **Agent 任务**：一整段带工程绝对路径、音轨/字幕信息、逐镜提示词和 5 步执行清单，点「发送给 Agent」填进输入框。
3. **风格锚点**：只有风格部分，用于批量统一调性。

硬约束来自 `styles.js` 的 `GLOBAL_RULES`，和渲染器的验收条件一一对应：16:9 单幅、主体落在上方 76%、无文字/手/水印、物体间留清晰间隙。

下方还有镜头列表（导入静帧、改时长）、QA 报告和渲染按钮（预检 / 预览 / 导出 H.264）。

## Agent 侧

| 工具 | 作用 |
|---|---|
| `naicha_list_projects` | 列出工程 |
| `naicha_get_project` | 读工程（风格、镜头、音轨、字幕、静帧） |
| `naicha_update_project` | 写回工程 JSON |
| `naicha_build_prompt` | 取第三步的提示词与 Agent 任务 |
| `naicha_generate_subtitles` | 由 `text` 生成时间轴，或导入 `srt` |
| `naicha_apply_subtitles` | 字幕切分镜（`each` / `auto`） |
| `naicha_render` | `plan` 预检 / `preview` 预览 / `film` 出片 |

典型 Agent 循环：`naicha_build_prompt` → 逐镜生图 → 把图片落到 `assets/` 并 `naicha_update_project` 写回 `scenes[i].image` → `naicha_render plan` → 修到 `ok:true` → `naicha_render film`。

## 项目文件

工程保存在 `projects/<工程 id>/`：

| 路径 | 内容 |
|---|---|
| `project.json` | 标题、风格、画幅、音轨、字幕、镜头（旁白、画面描述、静帧、时长、可选 regions） |
| `assets/` | 场景静帧 |
| `audio/` | 上传的音轨与 `subtitles.srt` |
| `out/plan.json`、`out/render-report.json` | QA 报告 |
| `out/preview/` | 预览帧序列与 `index.json` |
| `out/naicha-film.mp4` | 成片（有音轨时已合入） |

命令行同样可用（在插件目录）：

```powershell
python python\naicha_render.py plan    <工程>\project.json
python python\naicha_render.py preview <工程>\project.json
python python\naicha_render.py film    <工程>\project.json
```

## 本地接口

| 方法与路径 | 说明 |
|---|---|
| `GET /naicha/api/styles` | 三张风格卡的数据 |
| `POST /naicha/api/projects/:id/audio?name=` | 上传音轨（原始字节），返回时长 |
| `POST /naicha/api/projects/:id/subtitles` | `{srt}` / `{cues}` / `{text, duration}` |
| `POST /naicha/api/projects/:id/subtitles/apply` | `{cues, mode, maxSeconds}` → 镜头 |
| `POST /naicha/api/projects/:id/prompt` | 提示词与 Agent 任务 |
| `POST /naicha/api/projects/:id/render` | `{command}` |

## 环境

- Python 3 + NumPy + Pillow。查找顺序：环境变量 `NAICHA_PYTHON`，否则 PATH 上的 `python`。
- FFmpeg / ffprobe（成片与音频时长）：环境变量 `FFMPEG` / `FFPROBE`，否则 PATH。

## 物体顺序

默认整张静帧一次画完：先扫边界（轮廓）再填内部。需要「先画人物再画道具」时，在镜头里加有序区域：

```json
"regions": [
  {"name": "杯子", "order": 0, "rect": [0.30, 0.15, 0.70, 0.72]},
  {"name": "吸管", "order": 1, "rect": [0.55, 0.05, 0.70, 0.30]}
]
```

`rect` 是相对画布的 `[x0, y0, x1, y1]`，每个区域画完才进入下一个。声明了 regions 的镜头，提示词里也会带「按顺序组织可分离物体」。

## QA 报告怎么读

`out/render-report.json`（`plan` 写 `out/plan.json`）逐场给出：

- `revealSync.maxSeedDistancePx <= limitPx`：每个像素出现时笔尖就在附近。
- `captionSafeArea.unsafePixels == 0`：底部 24% 字幕带干净。
- `orderedCompletion`：区域按顺序画完。
- `handFreeHoldFrames`：结尾无手定格至少 0.8 秒。
- `audio.muxed`：成片是否合入了上传音轨。

`ok:false` 时先修静帧或区域，不要靠放宽阈值通过。

## 限制

- 这是本地运行的原型。工程存在插件目录（或 `NAICHA_ROOT`），未同步到会话工作区；渲染结果需人工看画面。
- 字幕按镜头整段渲染，不是逐词字幕；TTS 配音暂未接入，音轨来自上传。
- 一句话生成的时长是估算值，只用于无音轨时；有音轨时按音轨总长等比分配。
- 像素级观感需打开成片/预览核对；QA 只验收渲染器能确定测量的条件。

## 参考与许可

结构参考 [dsh-drawai](https://github.com/fourzkw/dsh-drawai)；流程、提示词结构与 QA 指标参考 [hand-drawn-follow-animation](https://github.com/sunxiayi/hand-drawn-follow-animation)。随附马克笔手部图片来自该项目（MIT），见 `assets/HAND-ASSET-LICENSE.txt`。
