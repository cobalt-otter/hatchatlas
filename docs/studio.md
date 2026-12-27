# HatchAtlas studio

Open `portable/hatchatlas.html` directly in a recent Chromium browser, or open `site/index.html` with its sibling files intact. The single-file edition contains the same controls, local rendering worker and exporters. Neither edition needs a connection to run. Use **中文** or **EN** to switch languages and **?** for the shortcut guide. The interface starts in English on each visit.

## First print

1. Start with **Inlet**. It uses an A5 portrait sheet, Fjord and Ember pens, and crosshatching. Choose **Compare** and drag the divider to see the original on the left and the plot on the right.
2. Select **Hatch**, **Cross**, **Contour** or **Stipple**. **Presets** replaces the whole recipe, including paper and pens. Undo brings the previous settings back. For the effects of spacing, minimum stroke and tone, see [From pixels to pen paths](engine.md).
3. Open **Paper** to set a standard sheet or enter dimensions in millimetres. The arrows exchange width and height. Rotation turns the source clockwise before fitting. **Contain** retains the entire image. **Cover** crops centrally. Registration marks require a margin of at least 12 mm.
4. Click a pen swatch or name to edit it. The top pen runs first. Use the arrows to change the order. The identifier must be unique, start with a lowercase ASCII letter and contain only lowercase letters, digits or hyphens. A human-readable name can include Chinese characters. **S** isolates a layer and restores the prior visibility on the next click. The eye hides or shows a single layer.
5. Inspect the time estimate, open **Speeds & timing** to enter your own speeds and delays, and play or scrub the path sequence. **Travel** draws dashed blue pen-up moves on screen. These moves are never plotted. One lift is counted per path. The time estimate omits acceleration, setup and drying.
6. Use **Export → Download plot kit**. Print the calibration PDF at actual size, measure the ruler and test a pen on the intended paper. Compare the proof with the actual inks. Before plotting, check page dimensions, origin, clearance, pen order and machine limits in your plotting software. HatchAtlas sends no device commands.

The estimate, route, proof and exports always cover the complete plot, even when a pen is hidden, playback is paused halfway through a path or the preview is zoomed. Preview colors simulate opaque strokes on the chosen paper. Actual inks, optical mixing, bleed and overprinting can differ. See [Export formats](export.md).

## Open, save and recover

**Open** accepts an image, recipe JSON or plot JSON. You can also drop one local file into the studio. **Import image** selects only images. On a narrow screen use **Recipe** for the image and drawing controls, **Pens & stats** for layers and timing, and **Preview** for the full playback strip.

| File | What happens |
| --- | --- |
| Static PNG, JPEG or WebP | Replaces the current source while retaining the recipe. Use the original again for future edits. |
| `recipe.json` | Applies editable settings to the current source. The image is separate. |
| `plot.json` | Validates and reopens the exact ordered paths and recipe for read-only preview, playback and export. Choose a new image or sample to start drawing with this recipe. |
| ZIP | Extract the kit first, then open either JSON file. |

Image files are limited to 32 MiB, 33,554,432 decoded pixels and 16,384 pixels on either side. The studio asks the browser to honor image orientation. The Node PNG reader uses stored pixels, so bake rotation into pixels for parity. The studio reads the selected file in its own tab and checks the raster header before decoding. Workers validate large JSON files, generate paths and prepare downloads. Canceling an import leaves the current page intact, even if the browser is still finishing a decode. Above 4,194,304 pixels, the working image is reduced proportionally. A down arrow beside its dimensions indicates this reduction. URLs, SVG and animated image files are unsupported. Recipes are limited to 64 KiB and plot JSON to 24 MiB.

Keep the original separately. The studio does not persist source pixels, history or preferences. Plots contain the drawing itself and pen names, which may identify the subject. Inspect files before sharing them.

Undo and redo cover up to 80 recipe changes in the current session. Consecutive edits to one field may be grouped. Changing samples or source files does not put an image in undo history. Opening a plot starts a new history and prompts before replacing edited settings. The studio also requests a browser warning on leaving with edited settings. Browsers can suppress this warning. A recipe, plot or kit download marks the current settings as saved when the download starts. Verify that your browser actually saved the file before closing.

Edits cancel earlier rendering work. During an update the last preview may remain on screen with a notice. Playback and export wait for the new plot. Choose **Cancel** to stop the job, **Retry** to run it again or undo an edit. If a plot exceeds the engine's limits, try a smaller page, wider spacing or fewer pens. A completely transparent image produces a valid empty plot.

## Moving around

| Action | Pointer or keyboard |
| --- | --- |
| Open / export / guide | O / E / ? |
| Undo / redo | Ctrl or ⌘ Z / Ctrl or ⌘ Shift Z |
| Fit sheet | 0, double-click the paper or click the percentage. 100% means fit to the window. |
| Zoom | Wheel over the canvas, pinch or use + and − |
| Pan | Drag the paper or focus it and use the arrow keys |
| Compare | C. Left and right arrows move the divider on the focused canvas. Shift plus arrows pans. |
| Hide desktop side panels | F |
| Play / pause | Space with focus on the canvas |
| Scrub | Focus the timeline and use arrows for 1% steps, Shift plus arrows for one second, or Home and End |
| Toggle travel | T |

The timeline bands follow pen colors and duration. Gaps between bands are pen changes. Each active pen starts at the upper-left paper origin. Travel, drawing and lift times use the recipe values. The playback multiplier changes only the screen animation.
