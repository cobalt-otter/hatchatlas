# Using a HatchAtlas plot kit

Start with `README.txt`. It matches each numbered pen to its full name, color, nib width, SVG and proof page. It also lists path counts, drawing distance, travel and estimated time. The estimates include lifts and pen changes but exclude drying and acceleration.

## Check the sheet and the ink

1. Print `calibration.pdf` at **100% / actual size** on the selected paper size. Turn off automatic fitting. Measure between two numbered ticks with a physical ruler. Short ticks are 1 mm apart. Check both directions by comparing the distances between the four cross centers with the page width and height minus 12 mm.
2. Overlay successive sheets and match all four crosses. Each center is 6 mm from the two nearest edges. Calibration always includes these targets. The plotted artwork includes them only when registration is enabled and the pen has strokes. A printer with wide unprintable margins can clip them.
3. Match P01, P02 and subsequent pens to the guide. The horizontal sample shows the configured nib width. The three vertical samples show **center-to-center spacing**. The bold value is the recipe setting. Light inks get a dark backing for visibility.
4. On taller samples, use a straightedge and your pen to connect a few adjacent pairs of matching ticks across the blank strip. For compact samples, try the printed spacings separately on the same stock. Let the ink dry. Choose the closest lines that still look distinct, or go wider if the paper absorbs ink unevenly. If you change spacing or width, render again from the source image.

The comparisons normally use 75%, 100% and 125% of the configured spacing. Near the 0.25 or 12 mm limit, both alternatives fall on the available side. If all three would touch or overlap with the broadest nib, the widest comparison uses 125% of that nib width. Labels round to 0.001 mm. Small pages may split the pens over several sheets.

## Check the drawing

- **Proof** — Page 1 of `proof.pdf` shows the composite. Page 2 shows the first pen, page 3 the second, and so on. Each page has the same physical size, origin and simulated paper color. Empty pens get a paper-only page. The proof uses opaque RGB strokes. Real ink transparency, bleed and overprinting can change the result.
- **Plot** — Import `master.svg` as layers or load the numbered `pen-01-ID.svg` files in order, skipping empty pens. Keep the original page bounds. Disable automatic centering, cropping, scaling and outline expansion. Check travel, pen order, tip clearance and machine limits in your plotting software. HatchAtlas sends no device commands.
- **Reuse** — `recipe.json` contains settings for another rendering. `plot.json` includes those settings and every ordered path, so the existing drawing can be exported again without an image. The kit excludes source pixels, input filenames and photo metadata. Pen labels and paths can still identify people or places.

## Export API and verification

All four functions are synchronous and work in Node and browser workers. Inputs follow the [geometry and validation contract](interface.md). Invalid inputs throw before a file is returned. Large kits hold several in-memory copies of the geometry. Use a worker for interactive applications.

| Function | Result |
| --- | --- |
| `renderSVG(plot, layer?)` | SVG text. Omit the index for all pens or pass a zero-based index. |
| `proofPDF(plot)` | Vector PDF bytes as a `Uint8Array`. |
| `calibrationPDF(recipe)` | Printable calibration PDF bytes as a `Uint8Array`. |
| `plotKit(plot)` | ZIP bytes as a `Uint8Array` with all of the files above. |

Each SVG uses millimetres and a matching viewBox. Each stroke becomes one open path with round caps and joins. Travel and the paper background are absent. Inkscape layer labels retain escaped Unicode names. File names use validated ASCII pen IDs. PDFs use pen numbers so custom names never need font substitution.

The PDF writer maps the top-left origin to the page height and scales millimetres by 72/25.4 points, reversing the vertical axis. The composite and isolated pages reference the same compressed ink streams. ZIP entries use a fixed order and a fixed local calendar timestamp. Re-exporting the same serialized plot with the same build produces the same bytes.

Run `npm run build:core` and `node --test tests/export.test.mjs` to check geometry, PDF page boxes and stream lengths, archive contents and repeatability. For an independent check, compare the open paths in each isolated SVG with the corresponding group in the master. In a PDF inspector, divide each MediaBox dimension by 72/25.4 to recover millimetres.
