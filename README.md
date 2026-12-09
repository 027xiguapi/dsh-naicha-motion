# dsh-naicha-motion

DeepSeek Harness 插件：右侧栏的**手绘跟随动画工作台**，两步配置完直接生成。

1. **选风格** —— 三张带预览图的卡片：编辑式线稿 / 复古海报插画 / 3D 黏土风。
2. **口播 & 配置** —— 选 16:9 / 9:16、主角性别、人物参考图，上传配音或生成 SRT（内置「狼来了」示例），切分镜后点「⚡ 生成动画」，任务直接交给 `$hand-drawn-follow-animation` 完成绘画与出片。

不再有独立的提示词页：提示词在后台生成，界面只保留配置与生成。

分工不变：**ImageGen 只负责每镜一张原创静帧**，插件自带的 **Python 渲染器**负责路径规划、笔尖锁定的像素显色、手部运动、字幕带、音轨合入与质量验证（QA）。同一套确定性运动系统适配三种风格——风格只换颜料层，路径、时间与手不变。

## 组成

| 部分 | 位置 | 作用 |
|---|---|---|
| 右侧栏 tab + 开始页快捷卡片「手绘动画」 | `client.js` / `client-standalone.js` | 两步工作台：风格卡、画幅/主角/参考配置、配音字幕、一键生成 |
| 调试台 | `console.js` | 浏览器里的工程调试页：拖拽框选区域、调顺序与权重、流式日志、QA 诊断表、时间轴 |
| 风格定义 | `styles.js` | 媒介 / 配色 / 形状语言 / 构图 / 禁止项 + 预览图，界面与提示词共用 |
| 字幕时间轴 | `subtitles.js` | SRT 解析与序列化、短句/整句切分与配时、字幕合并成镜头 |
| 口播示例 | `examples.js` | 「狼来了」寓言，一键填入并生成 SRT |
| 提示词 | `prompt.js` | 逐镜静帧提示词、绘制要求、带画幅/主角/配音/参考图的 Agent 任务 |
| Agent 工具 | `index.js` | 工程读写、字幕生成、切分镜、提示词、渲染，共 7 个 |
| Python 渲染器 | `python/naicha_render.py` | `plan` / `preview` / `film` / `thumb`，支持 16:9 与 9:16，成片合入上传音轨 |
| 演示工程 | `demo/` | 三镜奶茶示例，含脚本生成的占位静帧 |

使用说明与限制见 [docs/DETAIL.md](docs/DETAIL.md)。

## 安装

在 `~/.dsh/profiles/<profile>/package.json` 里加依赖，并把包名加进 `dsh.profile.bundles`：

```json
{
  "dsh": { "profile": { "bundles": ["...", "dsh-naicha-motion"] } },
  "dependencies": { "dsh-naicha-motion": "link:D:/work/dsh-naicha-motion" }
}
```

然后在该 profile 目录运行 `pnpm install` 并**完全重启** DeepSeek Harness。插件的 `cordis.patch.yml` 会把它挂到宿主上；如未自动挂载，把下面几行加进 profile 的 `cordis.patch.yml`：

```yaml
- insert:
    - id: naicha-motion
      name: 'dsh-naicha-motion'
```

也可以直接用 **Plugins > Add plugin** 选择本目录。

## 环境

- Python 3 + NumPy + Pillow（路径由环境变量 `NAICHA_PYTHON` 指定，缺省用 PATH 上的 `python`）。
- 出片与音频时长需要 FFmpeg / ffprobe（环境变量 `FFMPEG` / `FFPROBE`，缺省用 PATH）。

## 自测与本地预览

```sh
npm run check                                    # 语法 + 宿主离线自测（真起 HTTP、真跑渲染器、真合音轨）+ 客户端/模块自测
npm run dev                                      # http://127.0.0.1:4599/naicha/ 不开 DSH 也能看界面
node scripts/demo-pipeline.mjs                   # 真实流水线跑一遍：音频 → SRT → 分镜 → 提示词 → 成片
python python/naicha_render.py plan demo/project.json
python python/naicha_render.py film demo/project.json
```

`demo-pipeline.mjs` 走真实 API：建工程 → 上传旁白音频 → 一句话生成 SRT（对齐音频时长）→ 切分镜 → 导入静帧 → 生成提示词/Agent 任务 → plan/preview/film，产出带音轨的 `demo/out/pipeline/naicha-film.mp4`。

`npm run check` 里的客户端自测只做注册与模块校验，不依赖 React；想连界面一起驱动：

```sh
NAICHA_TEST_DEPS=/path/to/node_modules node scripts/check-client.mjs
```

## 调试台

工作台右上角的 **⧉ 调试台** 会新开一页 `…/naicha/console?project=<工程 id>`，用来在画面上调镜头：

- 左边切镜头，中间是静帧画布 —— **在画面上拖一下就框出一个绘制区域**，右侧改名称、顺序（`order`）、权重（`weight`）后「保存区域」。
- 权重决定该区域分到多少绘制时间：`时长 ∝ 路径长度 × weight`，默认 1.0；调到 2 就是「这块慢慢画」。区域列表里直接显示每个区域分到的秒数（预检后）。
- 右侧日志按 NDJSON 流式追加（`start` / `scene` / `done` / `elapsed` / `end`），可以随时「中止」。
- 底部左边是 QA 诊断表（笔尖距离 / 安全区 / 定格 / 状态，点行跳镜头），右边是按镜头时长比例画的时间轴，每镜的条子按区域真实起止时间分段，一眼看出时间分配。

本地预览同样可用：`npm run dev` 后打开 `http://127.0.0.1:4599/naicha/console?project=<id>`。

## 参考与许可

MIT。结构参考 [dsh-drawai](https://github.com/fourzkw/dsh-drawai)；流程、提示词结构与 QA 指标参考 [hand-drawn-follow-animation](https://github.com/sunxiayi/hand-drawn-follow-animation)。随附的马克笔手部图片来自该项目（MIT），授权说明见 `assets/HAND-ASSET-LICENSE.txt`。
