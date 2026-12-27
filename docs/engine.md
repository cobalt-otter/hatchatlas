# From pixels to pen paths

`renderPlot(image, recipe, progress?)` runs synchronously in Node or in a browser worker. It validates the image and recipe, computes all layers, measures travel and validates the complete plot before reporting progress of 1. Progress reports stages of the job. Terminating a worker cancels its render. The engine does no I/O.

## Choosing a starting point

For an A5 print, try 0.3–0.4 mm pens, 0.75–1.1 mm spacing and a minimum stroke of 0.35–0.6 mm. Use one dark ink for a value study or pair it with a contrasting accent. Check actual line width and dry ink on the intended paper with the calibration sheet.

| Goal | Settings to try |
| --- | --- |
| Keep the paper visible | Use hatch. Increase spacing or raise brightness a little. |
| Deepen the shadows | Use crosshatch. Start with contrast near 1.1 and vary the angle between pens. |
| Trace a silhouette or a broad tonal ramp | Use contour with a relatively smooth image. Increase spacing to reduce the number of nested lines. |
| Recover small features | Reduce spacing. For broken hatch strokes, also try a shorter minimum stroke. |
| Keep stipple dots compact | Use a minimum stroke near the nib width. Long minimum strokes give elongated dashes. |
| Reduce plotting time | Inspect lifts as well as ink distance. Increase spacing for stipple, or try hatch for long continuous strokes. |

## Ink and paper

Each swatch defines a direction and magnitude in display RGB, measured from the paper color. A source channel `v` in [0, 1] becomes `1 - v` when inverted. Contrast scales the difference from 0.5, then brightness shifts the result before clipping to [0, 1]. Apply these controls to the source only. At neutral settings an exact paper-colored pixel requires no ink.

A single ink gets the projection of the target color change onto its swatch vector, clipped to [0, 1]. With several pens, the solver starts with a close single swatch and refines the coefficients for at most eight passes. It penalizes poorly aligned color directions and fades residual amounts below 9% of the strongest ink at that pixel. Below 3.5% of the strongest ink they disappear. This keeps small tone corrections from introducing colored fringes. A pale single-ink tint remains eligible.

The engine multiplies each amount by source alpha and stores one byte per pixel per pen. It interpolates these coverage maps bilinearly at physical sample positions. Hidden RGB in transparent pixels contributes zero even after inversion. A fully transparent image produces empty layers with no registration marks.

Coverage drives the frequency or position of marks. It does **not** predict the reflectance of overlapping inks. Line width, pitch, drying, ink opacity, paper absorption and pen order affect the actual color. Closely related swatches can give ambiguous separations. A pen matching the paper contributes nothing. A light pen on dark paper can represent lighter features if the real ink is sufficiently opaque.

## Geometry and mark making

The source rotates clockwise by a quarter-turn multiple before a centered, uniform fit. Contain keeps the whole image. Cover crops the excess equally on opposite sides. The pen center stays at least half a nib inside the visible rectangle. Centers are rounded to 0.001 mm, and minimum length is measured on the rounded paths. Very thin fitted images may leave no room for the nib. A pen's angle is measured clockwise from horizontal on the page.

- **Hatch** clips parallel lines to the drawing. A low-discrepancy sequence assigns each row a tone threshold. Dark regions admit more rows, and the crossings are interpolated along each line. The row pitch is at least 1.05 nib widths.
- **Crosshatch** runs a primary family at the pen angle, a perpendicular family from 22% coverage and a more widely spaced diagonal family from 68%. Light tones retain space between lines.
- **Contour** samples a grid at 0.12–0.4 mm intervals. A pair of distance sweeps limits the coverage slope so sharp transitions produce nested lines on the ink side. Marching squares traces 3–32 possible levels, approximately 14 divided by spacing in mm. A bilinear saddle test resolves ambiguous cells. A zero border closes curves at the crop. Iterative Douglas–Peucker simplification removes redundant vertices with a tolerance of at most 0.18 mm. The pen angle and seed have no effect here.
- **Stipple** draws one short straight segment with round caps at each accepted site. Dash length is the greater of the minimum stroke and 55% of the nib width, with a 0.002 mm rounding allowance. A triangular grid uses the greatest of the requested spacing, 1.25 nib widths and 1.2 dash lengths. Jitter is bounded to 20% of pitch, leaving at least 60% between site centers before rounding. Dense marks can touch. Coverage gives the initial acceptance probability. A dash is skipped if the engine detects bare paper along it, sampled at intervals of at most 0.25 mm.

Each hatch or stipple layer has a deterministic random stream based on the seed and pen index. Changing the seed changes hatch thresholds or stipple placement. Fine detail below the sampling pitch can disappear or alias, especially on noisy images.

## Measuring and routing

Registration strokes precede the art on each nonempty marked layer and stay fixed. Each pen starts at the page origin. The planner records the complete original pen-up distance, including the approach to the marks, the moves between them and the move to the art. It adds no return to the origin.

With optimization enabled, a quadtree indexes both endpoints of every artwork path. The search visits nearby occupied regions first and skips regions farther than the best candidate. Each choice examines at most 128 occupied nodes and 128 endpoints, then removes both ends of the chosen path. The tree has at most nine splits from root to leaf. This greedy search may reverse a stroke. It never joins paths, moves vertices, rotates a loop's seam or changes the pen order. The engine keeps the candidate only when its measured travel is shorter. A global minimum is not guaranteed.

The time estimate adds drawing time, travel time, one lift per path and one swap between successive nonempty pens. It excludes acceleration, setup and drying. See [the file and coordinate contracts](interface.md) for units and the public API.

## Size limits and recovery

| Resource | Limit |
| --- | ---: |
| Input | 4,194,304 pixels |
| Whole plot including registration | 120,000 strokes and 480,000 points |
| Contour grid including border | 2,500,000 nodes per pen |
| One contour before simplification | 200,000 vertices |
| Sampling and tracing work budget | 64,000,000 units across pens |

The work budget charges hatch probes, candidate stipple sites, contour grid passes and simplification spans. It bounds work even when many short paths would later be discarded. An excessive job throws an error before returning any plot. Try a smaller drawing area, greater spacing or fewer active inks. For a busy contour image, smoothing the source can reduce path complexity. For a grid limit, reduce the physical area or increase spacing up to the grid's 0.4 mm step ceiling. Reducing only the source pixel count leaves that physical grid unchanged.

Plots contain recipe fields and path geometry. They omit input pixels, filenames and source metadata. The paths can still depict identifiable subjects, and pen names are retained.
