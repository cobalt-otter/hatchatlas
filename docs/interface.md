# Coordinates and file contracts

HatchAtlas takes an RGBA image, creates pen layers, and exports open paths in physical millimetres. The same TypeScript modules run in a web worker, in a browser or from Node.js. The source of truth for all object fields is [types.ts](../src/types.ts).

## Modules

Use relative imports with a `.js` suffix for TypeScript NodeNext compilation.

```ts
// src/model.ts
const MAX_PATHS = 120000, MAX_POINTS = 480000, MAX_PIXELS = 4194304
function defaultRecipe(): Recipe
function validateRecipe(input: unknown): Recipe
function validateRaster(input: unknown): Raster
function validatePlot(input: unknown): Plot
function parseRecipe(text: string): Recipe
function parsePlot(text: string): Plot
function drawingArea(recipe: Recipe): Rect
function registration(recipe: Recipe): Stroke[]
function distances(strokes: Stroke[]): { inkMm: number; travelMm: number }
function metrics(plot: Plot, layer?: number): Metrics
// src/samples.ts
function sampleImage(sample: Sample, width?: number): Raster
// src/engine.ts
function renderPlot(image: Raster, recipe: Recipe, progress?: Progress): Plot
// src/export.ts
function renderSVG(plot: Plot, layer?: number): string
function proofPDF(plot: Plot): Uint8Array
function calibrationPDF(recipe: Recipe): Uint8Array
function plotKit(plot: Plot): Uint8Array
```

Validators throw Error on invalid input and never modify their arguments. Layer indices are zero-based. All methods are synchronous. A render worker can report progress from 0 to 1 and must be safe to cancel by terminating it. The package entry re-exports these public functions and types.

## Geometry

All coordinates are measured from the upper left in mm. Paper width and height are independently 60–600. Margin is 4–80 with at least 20 mm of width and height remaining, or at least 12 mm margin when marks are enabled. The drawing area is the paper inset by the margin. Keep entire strokes, including round caps, within it. Inset a centerline by at least half the nib width, then quantize all path coordinates to 0.001 mm and remove consecutive repeated points. Registering a nonempty layer prepends the exact paths returned by `registration(recipe)` outside the artwork. A blank layer has no paths including no marks. Do not route the marks. Do not draw any pen-up moves. A completely blank image is a legitimate empty plan.

Pens have unique ASCII IDs matching `[a-z][a-z0-9-]{0,23}`, trimmed names of 1–40 Unicode characters, a six-digit hex color with leading #, nib widths 0.05–3 mm and hatch angles from −180 to 180 degrees clockwise. Horizontal is zero. Paper also has a six-digit hex color. Transform settings use `spacing` from 0.25 to 12 mm, `minStroke` from 0.1 to 20 mm, `contrast` from 0.25 to 3, `brightness` from −0.75 to 0.75, `seed` from 0 to 2³²−1 as an integer. Rotate clockwise before fitting to the page. Contain preserves every image corner. Cover crops centrally. Transparent pixels show the paper regardless of inversion. The renderer may impose stricter safe working limits for particularly dense output, but must fail clearly without returning a silently truncated plot.

All strokes have at least two distinct points. Every layer corresponds to one pen. A route may reorder and reverse paths but may not change the drawn geometry. Each layer starts at (0,0), carries its pen to the first point and ends at the last point without a return trip. `distances` measures the pen-down and pen-up distances. `beforeMm` records the original pen-up distance including any fixed marks. The optimized route may not increase it. Record current travel as the baseline when optimization is off. Statistics count one lift per stroke, one swap per transition between nonempty pens and none before the first. Draw and travel speeds are 1–500 mm/s, lift time 0–10 seconds, swap time 0–600 seconds. Estimated time excludes acceleration and drying.

## Artwork and samples

The initial recipe is A5 portrait (148 × 210 mm), 14 mm margin, four registration crosses enabled, warm ivory paper, deep blue-green and vermilion inks, 0.38 mm tips, 0.85 mm spacing, 0.45 mm minimum strokes, crosshatch, contrast 1.1, brightness 0, fit contain, no inversion or rotation, fixed seed, routing on. The sample IDs are `inlet` (a coastal poster), `fern` (a botanical print) and `orbit` (an abstract print). All are original procedural rasters generated locally. Default sample width is 720 pixels.

## Outputs

The master SVG uses physical dimensions, a matching viewBox and named pen groups containing only path geometry, no raster or colored paper background. One SVG per layer uses exactly the same page dimensions. A vector proof PDF shows the composite and each pen separately. A separate calibration PDF has a measured ruler, pen widths and spacing samples. Print at actual size. The ZIP contains `master.svg`, one `pen-01-ID.svg` per pen, `proof.pdf`, `calibration.pdf`, `recipe.json`, `plot.json` and `README.txt`. JSON is UTF-8. These files never contain source photo bytes or metadata. Plots include the path representation of the image and custom pen labels, which can still be identifying. Inspect machine limits and pen order in your plotting software. The app sends no device commands.
