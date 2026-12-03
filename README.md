# HoopCut

**AI 篮球视频自动剪辑系统**

## 演示视频

https://github.com/user-attachments/assets/8723aabc-38b1-4c8e-90a3-13d688a820bf

仓库保留了 2025 年录制的[球场演示](assets/run-demo.mp4)和[初版运行记录](assets/result-demo.mp4)。

HoopCut 从训练或比赛录像中识别进球，按设定的前后时长截取片段，并合并为一段 MP4 集锦。使用命令行即可运行完整流程，也可以在本地工作台导入视频、查看处理进度和跳转到各个进球片段。

## 项目时间线

| 时间 | 里程碑 |
| --- | --- |
| 2025 年 10 月 | 上传首版检测与剪辑代码、YOLOv8 权重和演示视频。[初始提交](https://github.com/RuiYang0122/HoopCut/commit/4d1297c) |
| 2025 年 12 月 | 加入篮球轨迹追踪与首版操作界面。[轨迹追踪](https://github.com/RuiYang0122/HoopCut/commit/427ab1f) · [操作界面](https://github.com/RuiYang0122/HoopCut/commit/c101d9c) |
| 2026 年 5 月 | 项目从 TikTok-Player 更名为 HoopCut。[更名提交](https://github.com/RuiYang0122/HoopCut/commit/10cf93d) |
| 2026 年 12 月 | 重组检测和剪辑模块，加入独立命令行入口，重做可选工作台与文档。 |

YOLOv8 权重来自 **2025 年 10 月的初版**，距本次整理已超过一年。这次沿用原始权重，并以它验证现有的进球识别和集锦导出流程。

## 算法流程

```mermaid
flowchart LR
    A["OpenCV 读取视频帧"] --> B["YOLOv8 检测篮球与篮筐"]
    B --> C["筛选检测点并建立短时轨迹"]
    C --> D["球从篮圈上方移动至下方"]
    D --> E["估算球穿过篮圈高度时的横坐标"]
    E --> F["与篮圈横向范围比较，记录命中时间"]
    F --> G["按时间窗口截取进球片段"]
    G --> H["FFmpeg 编码并合并为 MP4"]
```

YOLOv8 提供篮球和篮筐的边框，进球判定由轨迹规则完成。当球从篮圈上方移动到下方时，HoopCut 在相邻检测点之间插值，估算它穿过篮圈高度时的横坐标，并与篮圈范围（含容差）比较。集锦按命中时间排序，默认每球保留前 3 秒、后 1 秒。输出支持保留检测框和球的轨迹，并在源视频包含音轨时保留原声。

适合篮球和篮筐清晰可见的固定机位录像。遮挡、画面切换和同时出现多个球或篮筐可能影响判定。统计中的投篮次数与命中率来自检测结果。

## 运行剪辑

需要 Python 3.10–3.13，以及 PATH 中支持 H.264（libx264）的 FFmpeg。建议使用 Python 3.12。

```bash
git clone https://github.com/RuiYang0122/HoopCut.git
cd HoopCut
python -m venv .venv
source .venv/bin/activate
python -m pip install -e ./src/vendor/ultralytics -e .
hoopcut clip game.mp4 -o highlights.mp4
```

Windows PowerShell 使用 `.\.venv\Scripts\Activate.ps1` 激活环境。模型随仓库提供。命令优先选用 CUDA 或 Apple MPS，其他环境使用 CPU，也可以用 `--device cpu` 指定。未检测到进球时，命令打印统计，输出路径为 `null`。

```bash
# 调整片段长度，导出无轨迹标注的集锦
hoopcut clip game.mp4 -o highlights.mp4 --before 5 --after 2 --clean

# 查看其他参数
hoopcut clip --help
```

## 可视化工作台

另外需要 Node.js 20.19+（20.x）或 22.12+。在已经激活虚拟环境的终端里运行：

```bash
python -m pip install -e ./src/vendor/ultralytics -e ".[studio]"
hoopcut studio
```

打开第二个终端，从仓库根目录运行：

```bash
npm --prefix studio ci
npm --prefix studio run dev
```

在浏览器打开 [http://localhost:5173](http://localhost:5173)，导入视频并设置剪辑时长。任务进度、统计和导出的集锦保存在本地 `.hoopcut/` 目录，可通过 `hoopcut studio --data-dir` 更换位置。

![HoopCut 剪辑工作台，左侧为篮球穿过篮圈时的蓝色轨迹与红色检测框](docs/screenshots/workbench.png)

| 处理进度 | 集锦和进球时间点 |
| --- | --- |
| ![处理进度页面，展示当前状态和任务参数](docs/screenshots/progress.png) | ![集锦结果页面，展示视频播放器和进球片段跳转](docs/screenshots/result.png) |

## 目录导航

```text
src/hoopcut/
  detection/    YOLOv8 视频推理与篮球轨迹判定
  editing.py    FFmpeg 片段导出与拼接
  pipeline.py   检测、统计与导出流程
  cli.py        命令行入口
  models/       2025 年初版 best.pt 权重
  studio/       可视化工作台的本地任务适配
src/vendor/ultralytics/  Ultralytics YOLO 官方源码
studio/         可视化工作台界面
assets/         原始演示视频
docs/           新版工作台截图
tests/          轨迹判定与剪辑参数回归测试
```

[Ultralytics v8.4.226](https://github.com/ultralytics/ultralytics/releases/tag/v8.4.226) 的官方源码位于 `src/vendor/ultralytics/`，对应提交 [`af210dc`](https://github.com/ultralytics/ultralytics/commit/af210dc17b1dc2cc2238611c56b4029d5e3ce3e3)。快速开始使用这份源码，加载 2025 年初版的 YOLOv8 权重。

## 许可与致谢

HoopCut 自有代码采用 [MIT 许可证](LICENSE)。随附的 Ultralytics 源码保留其 [AGPL-3.0 许可证](src/vendor/ultralytics/LICENSE)。进球轨迹判定的初版思路参考了 [AI-Basketball-Shot-Detection-Tracker](https://github.com/avishah3/AI-Basketball-Shot-Detection-Tracker)。
