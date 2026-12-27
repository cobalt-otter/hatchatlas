# HatchAtlas

**Turn a picture into a set of drawings for the pens you actually own.**

[Open the studio](https://cobalt-otter.github.io/hatchatlas/) · [Offline HTML](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas.html) · [Example plot kit](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/inlet-plot-kit.zip) · [简体中文](README.zh-CN.md)

HatchAtlas separates a local image into one to five inks, generates physical pen paths and previews the drawing order. Download individual SVGs, a vector proof and a calibration sheet in one ZIP. The browser app works offline. The same engine is available as a single Node.js command and a TypeScript library.

[![Inlet, Fern and Orbit generated with the contour, crosshatch and stipple engines](docs/prints.png)](https://cobalt-otter.github.io/hatchatlas/)

## Try a two-pen print

1. Open the [built-in Inlet drawing](https://cobalt-otter.github.io/hatchatlas/). Drag the **Compare** divider. The sample uses two 0.38 mm pens on A5 paper.
2. Choose **Contour** to trace tone boundaries or **Cross** to build shadows with intersecting strokes. Isolate **Fjord** or **Ember** to see what each pen will draw.
3. Turn on **Travel** and press Play. The dashed lines show where the raised pen moves. Toggle **Optimize route** to compare the original and reordered paths.
4. Choose **Export → Download plot kit**. Print the calibration PDF at actual size before preparing a plot. Check dimensions, orientation, registration and your machine's limits in the plotting software.

[![HatchAtlas with a two-color coastal print, pen controls, playback timeline and plot estimate](docs/studio.png)](https://cobalt-otter.github.io/hatchatlas/)

For the supplied Inlet PNG and [two-ink recipe](examples/two-ink.recipe.json) in v0.1.0, the planner produces 2,417 paths with about 25.97 m of drawing. Reordering and reversing whole paths reduces estimated pen-up travel from about 85.40 m to 4.06 m in this example. Run the commands below to reproduce the measurements. Savings depend on the image and recipe. Estimates omit acceleration, ink drying and machine setup.

## Pick a drawing style

| Style | Where to start |
| --- | --- |
| Hatch | Long, directional lines. Change the pen angle and spacing |
| Cross | Layer intersecting strokes to build contrast in shadows |
| Contour | Follow nested tone boundaries in broad shapes |
| Stipple | Short, rounded marks. Compare lift time with the other styles |

The preview is a guide to the paths. Real ink opacity, overprinting, paper absorbency and drying affect the print. The [calibration sheet](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/calibration.pdf) includes a ruler, alignment crosses, nib widths and adjacent spacing choices. No drawing commands are sent to hardware.

## What goes in the kit

| File | Purpose |
| --- | --- |
| `master.svg` | All pen groups with a common origin, physical dimensions and open paths |
| `pen-01-fjord.svg`, `pen-02-ember.svg` | Separate layers for the example pens. Load each using the same page size |
| `proof.pdf` | Composite vector proof followed by a page per pen |
| `calibration.pdf` | Actual-size samples for the current page and pens |
| `recipe.json` | Settings to reuse with another image |
| `plot.json` | Ordered path geometry. Reopen and export it without the original image |
| `README.txt` | Pen order, page size, distances, estimated time and print instructions |

**Keep the source image separately.** The app keeps its working state in memory. Saving a recipe preserves the settings. The finished plot stores the geometry and names of your pens. The image bytes, original filename and photo metadata stay out of the kit. The drawing itself may still identify a person or place. Inspect the results before sharing.

## From the command line

Get [hatchatlas.mjs](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas.mjs) and run it with Node.js 22.18 or newer. All command dependencies are bundled. Verify downloads using [SHA256SUMS.txt](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/SHA256SUMS.txt).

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

Every output path must be new. Choose `inlet`, `fern` or `orbit` for the original procedural samples. Render formats are `kit`, `plot`, `svg` and `proof`. With a saved plot, the original paths are fixed. Return to the original image and a recipe to change them.

### Use the library

Install the [bundled npm archive](https://github.com/cobalt-otter/hatchatlas/releases/latest/download/hatchatlas-0.1.0.tgz) with `npm install --offline --ignore-scripts ./hatchatlas-0.1.0.tgz`.

```js
import { writeFileSync } from "node:fs";
import { defaultRecipe, sampleImage, renderPlot, plotKit, metrics } from "hatchatlas";

const recipe = { ...defaultRecipe(), style: "stipple", spacing: 1.2 };
const drawing = renderPlot(sampleImage("orbit"), recipe);
console.log(metrics(drawing));
writeFileSync("orbit.zip", plotKit(drawing), { flag: "wx" });
```

## Working limits

- Browser input accepts static PNG, JPEG and WebP files up to 32 MiB. Images are bounded before decoding and reduced to at most 4,194,304 working pixels. The CLI takes non-interlaced PNGs up to that same pixel count. The CLI reads PNG pixels in stored order and ignores EXIF orientation. Bake any rotation into the image before using both interfaces, or set a rotation in the CLI recipe.
- Page dimensions range from 60 to 600 mm per side. Nonempty marked layers begin with identical registration paths. Check which layers you import to avoid plotting the same paths twice.
- A plan is limited to 120,000 strokes and 480,000 points. Dense stipple or fine contours can exceed the work budget. Increase spacing, simplify the image or use fewer pens. Use a desktop browser for large kits.
- Path ordering is a bounded heuristic. Different browser decoders or color profiles may change source pixels. Save `plot.json` to preserve the actual result.

[Studio controls](docs/studio.md) · [Rendering and routing](docs/engine.md) · [Export and calibration](docs/export.md) · [File contracts](docs/interface.md) · [Build and contribute](CONTRIBUTING.md) · [Notices](THIRD_PARTY_NOTICES.md) · [MIT](LICENSE)
