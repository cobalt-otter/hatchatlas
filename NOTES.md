**Make a multi-pen print from a local image, then replay the route before using any ink.**

[Open the studio](https://cobalt-otter.github.io/hatchatlas/) · [简体中文](https://github.com/cobalt-otter/hatchatlas/blob/v0.1.0/README.zh-CN.md) · [Plot kit guide](https://github.com/cobalt-otter/hatchatlas/blob/v0.1.0/docs/export.md)

Start with the Inlet sample. Compare it with the crosshatched drawing, isolate the two inks and toggle **Travel** to see the pen-up moves. The example uses 2,417 paths. In this recipe, ordering and reversing whole paths brings estimated travel down from 85.40 m to 4.06 m. No device commands are sent.

| Asset | Purpose |
| --- | --- |
| `hatchatlas.html` | One-file browser studio with English and Simplified Chinese controls |
| `hatchatlas.mjs` | One-file CLI for Node.js 22.18+ |
| `inlet-plot-kit.zip` | The example master and per-pen SVGs, vector proof, calibration page, recipe, path data and guide |
| `calibration.pdf` | Print this sheet at actual size to test the pens and check scale |
| `hatchatlas-samples.zip` | Three original PNGs and the editable two-ink recipe |
| `hatchatlas-0.1.0-site.zip` | Static web build |
| `hatchatlas-0.1.0.tgz` | Offline npm archive with TypeScript declarations |

Try `node hatchatlas.mjs render --sample inlet --out my-print.zip`. The output path must be new. Keep the original image for future edits. A plot contains the path representation and pen names. Preview it before sharing.

Estimates exclude acceleration and drying. Check physical dimensions, clipped edges and the paper origin in your plotting software. Physical prints vary with ink and paper. Verify attachments with `SHA256SUMS.txt`.
