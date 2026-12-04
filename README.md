# 🏀 HoopCut

**English** · [简体中文](README.zh-CN.md)

<div align="center">

![Python](https://img.shields.io/badge/Python-3.10%E2%80%933.13-blue?style=for-the-badge&logo=python)
![YOLOv8](https://img.shields.io/badge/YOLOv8-Object%20Detection-green?style=for-the-badge)
![FFmpeg](https://img.shields.io/badge/FFmpeg-Video%20Editing-2b8540?style=for-the-badge&logo=ffmpeg)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

**🎯 AI-powered basketball highlight editor**

HoopCut finds made shots in basketball footage and turns them into an MP4 highlight reel.

</div>

## 🎞️ Workbench

![HoopCut’s English workbench showing the ball trajectory, video upload, and clip settings](docs/screenshots/workbench-en.png)

## 🎬 Demo

https://github.com/user-attachments/assets/8723aabc-38b1-4c8e-90a3-13d688a820bf

[Original practice footage](assets/run-demo.mp4) · [Recording of the original run](assets/result-demo.mp4)

## 🧩 Pipeline

![Original pipeline diagram showing video frames, ball and hoop detection, shot tracking, and highlight export](https://github.com/user-attachments/assets/6b113e21-f470-477b-b85f-d6520e7dd992)

## ✨ Features

- 🎯 **Shot detection** uses YOLOv8 to locate the basketball and hoop. A trajectory rule determines whether the shot went in.
- ✂️ **Automatic editing** cuts around made shots and combines the clips into an MP4. You can set how much footage to keep before and after each basket.
- 📊 **Shot statistics** show the detected attempts, makes, and shooting percentage. The workbench also lets you jump to individual clips.
- 🌐 **Bilingual workbench** follows the browser’s language on first visit. The language button lets you switch and remembers your choice.

The bundled YOLOv8 checkpoint dates to HoopCut’s first version in October 2025. The source includes the tested [Ultralytics v8.4.226 release](https://github.com/ultralytics/ultralytics/releases/tag/v8.4.226).

## 📋 Requirements

- Python 3.10–3.13 and FFmpeg with `libx264` available on your PATH.
- Node.js 20.19+ on the 20.x line, or 22.12+, for the optional workbench.
- The workbench accepts MP4, MOV, MKV, AVI, WEBM, WMV, and FLV files up to 2 GB. Video decoding depends on the available codecs.

## 🚀 Quick start

```bash
git clone https://github.com/RuiYang0122/HoopCut.git
cd HoopCut
python -m venv .venv
source .venv/bin/activate
python -m pip install -e ./src/vendor/ultralytics -e .
hoopcut clip game.mp4 -o highlights.mp4
```

On Windows, activate the environment with `.\.venv\Scripts\Activate.ps1` in PowerShell. The default cut keeps three seconds before and one second after each detected basket. Use `--before` and `--after` to adjust those windows, or `--clean` to export without the tracking overlay.

### Optional visual workbench

From the repository root, run the first two commands in your activated Python environment.

```bash
python -m pip install -e ./src/vendor/ultralytics -e ".[studio]"
hoopcut studio
```

In a second terminal, run the workbench and open it in your browser. [Open the local workbench](http://localhost:5173)

```bash
npm --prefix studio ci
npm --prefix studio run dev
```

![English results screen with the generated reel, shot statistics, and clip navigation](docs/screenshots/result-en.png)

## 🏀 How HoopCut detects a basket

The green line represents the height of the rim. The blue line joins the last observed ball position above that height to the next position below it. HoopCut estimates where the ball crosses the green line and checks whether the crossing falls within the rim’s horizontal scoring area.

![Made shot with the trajectory crossing the rim height inside the scoring area](https://github.com/user-attachments/assets/4c312c84-b87f-477f-afb8-52021b03ec8e)

![Missed shot with the trajectory crossing the rim height outside the scoring area](https://github.com/user-attachments/assets/982d31da-49cf-4e1f-bf6c-be8c6e9cce69)

## 📁 Project layout

```text
src/hoopcut/
  detection/     YOLOv8 inference and trajectory-based shot detection
  editing.py     FFmpeg clip export and assembly
  pipeline.py    Detection and editing pipeline
  cli.py         Command-line entry point
  models/        Original basketball checkpoint
  studio/        Local workbench service
src/vendor/ultralytics/  Official Ultralytics source
studio/                  Bilingual visual workbench
assets/                  Original demos
docs/screenshots/        Workbench screenshots
```

## 📄 License

HoopCut’s own code is available under the [MIT License](LICENSE). The bundled Ultralytics source retains its [AGPL-3.0 license](src/vendor/ultralytics/LICENSE).

## 🙏 Acknowledgments

This project was inspired by [AI-Basketball-Shot-Detection-Tracker](https://github.com/avishah3/AI-Basketball-Shot-Detection-Tracker). Thanks to the author for sharing the idea and contributing it as open source.
