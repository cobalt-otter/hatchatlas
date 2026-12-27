# HatchAtlas

**用手边的几支笔，把照片做成一张能分色、能回放的线稿。**

[打开工作台](https://cobalt-otter.github.io/hatchatlas/) · [单文件离线版](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas.html) · [海湾绘图包](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/inlet-plot-kit.zip) · [English](README.md)

HatchAtlas 在本地把图像分成一至五种墨色，按笔宽与间距生成真实路径。可以查看每支笔的绘制顺序、抬笔移动距离和预计耗时，再导出 SVG 分色文件、PDF 校样和校准页。浏览器、命令行和 TypeScript 库共用同一套引擎。

[![轮廓、交叉排线和点描生成的灯塔、蕨叶与行星轨道](docs/prints.png)](https://cobalt-otter.github.io/hatchatlas/)

## 先画一张双色海湾

1. 打开[示例](https://cobalt-otter.github.io/hatchatlas/)，在右上角切换到 **中文**。默认使用 A5 纸和两支 0.38 mm 的笔。切到对比视图，拖动分隔线查看原图和绘图效果。
2. 用轮廓线追踪色调边界，或选择交叉排线加深阴影。分别单独显示 Fjord 和 Ember，观察两支笔各自负责的笔画。
3. 开启 **空移**，按播放键。蓝色虚线表示抬笔后经过的路径。开关路径优化，对照重新排序前后的空走距离。
4. 点击 **导出 → 下载完整绘图包**。先按 100% 比例打印校准页，核对刻度、纸张方向、套准十字和笔间距，再在绘图仪软件里确认设备边界。

[![中文版工作台展示双色海湾、画笔参数、回放和耗时估算](docs/studio.zh-CN.png)](https://cobalt-otter.github.io/hatchatlas/)

使用 v0.1.0 的海湾样图和[默认双色配方](examples/two-ink.recipe.json)，共生成 2,417 条路径，落笔距离约 25.97 米。通过重排笔画和调整绘制方向，预计抬笔移动从约 85.40 米降至 4.06 米。实际节省量取决于图像和配方。耗时估算不含加减速、墨水干燥和设备准备时间。

## 四种画法

| 画法 | 适用场景 |
| --- | --- |
| 排线 | 用长线表现方向，调整角度和间距 |
| 交叉排线 | 用两组相交的线在暗部叠加层次 |
| 轮廓 | 沿着大块明暗的边界生成多层轮廓 |
| 点描 | 用短而圆的线段形成点阵。注意频繁抬笔带来的时间开销 |

屏幕颜色只供参考，叠色、吸墨和干燥都会影响纸面效果。可先下载[默认校准页](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/calibration.pdf)，核对标尺和几种间距。应用不会向硬件发送控制指令。

## 绘图包

- `master.svg` 包含全部画笔图层。也可以使用编号开头的单笔 SVG。两种方式择一导入，避免重复绘制。
- `proof.pdf` 第一页为合成图，后面每支笔各占一页。`calibration.pdf` 包含标尺、对齐标记和线距样张。
- `recipe.json` 保存可编辑的参数，可用于下一张图片。`plot.json` 保存完整路径，缺少原图时仍能回放和导出。
- `README.txt` 列出换笔顺序、纸张尺寸、路径长度和预计耗时。

**请另存原图。** 会话保存在内存中，配方不包含图像。绘图包不附原始像素、文件名或照片元数据，但路径本身和自定义笔名仍可能透露内容。分享前请预览。

## 命令行

下载[单文件命令行工具](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas.mjs)，使用 Node.js 22.18 或更新版本，无需联网安装运行依赖。下载后可对照[校验值](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/SHA256SUMS.txt)。

```sh
node hatchatlas.mjs init --out pens.json
node hatchatlas.mjs sample --sample inlet --out coast.png
node hatchatlas.mjs render --png coast.png --recipe pens.json --out coast.zip
node hatchatlas.mjs render --sample inlet --format plot --out paths.json
node hatchatlas.mjs inspect --plot paths.json
node hatchatlas.mjs render --plot paths.json --format svg --pen ember --out ember.svg
node hatchatlas.mjs render --sample fern --style contour --format proof --out fern.pdf
node hatchatlas.mjs calibrate --recipe pens.json --out swatches.pdf
```

输出必须使用新文件名。样图可选 `inlet`、`fern`、`orbit`，画法可选 `hatch`、`crosshatch`、`contour`、`stipple`。绘图文件中的路径是固定的，如需重新调参，请使用原图与配方。开发者还可以下载[带类型声明的 npm 离线包](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas-0.1.0.tgz)。

## 使用边界

网页读取不超过 32 MiB 的静态 PNG、JPEG 和 WebP，解码前先检查尺寸，实际工作图像最多 4,194,304 像素。命令行使用同一像素上限，接受非交错 PNG。命令行按存储的像素方向读图，忽略 EXIF 方向信息。需要和网页保持一致时，请先把旋转应用到图像像素，或在命令行配方中指定旋转角度。每张纸的宽高均在 60–600 mm 之间。单次绘图最多包含 12 万条路径和 48 万个点。若提示过密，请增大间距、减少用笔数量或简化原图。

排序会尝试缩短空移，不能保证全局最短。不同图像解码器可能产生稍有差异的像素。需要精确保存本次结果时，请保存绘图文件。

[工作台使用说明](docs/studio.md) · [算法与限制](docs/engine.md) · [导出与校准](docs/export.md) · [数据格式](docs/interface.md) · [构建和测试](CONTRIBUTING.md) · [第三方声明](THIRD_PARTY_NOTICES.md) · [MIT 许可证](LICENSE)
