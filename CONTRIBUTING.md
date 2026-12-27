# Contributing to HatchAtlas

Artwork, geometry and compatibility fixes are welcome. Please include a small reproducible example made with material you can share. Replace personal photographs with synthetic shapes when possible. Keep local paths and image metadata out of bug reports.

## Build

Use Node.js 22.18+ and npm. The locked development dependencies include the compiler, browser test tools and the libraries bundled into the downloads.

```sh
npm ci --ignore-scripts
./node_modules/.bin/playwright install chromium --only-shell
npm run verify
```

The first dependency and browser installations need network access. The tests run against synthetic inputs and local files. For the additional browser checks, install Playwright's WebKit and Firefox builds, then run `npm run test:webkit` and `npm run test:firefox`. Linux CI uses `playwright install --with-deps` to provide system libraries.

## Test a change

- Add a focused failing case for the issue. Include a small raster, an explicit recipe or a sequence of actions using the bundled samples.
- Run `npm run build` before the individual test commands. `npm test` exercises the model, rendering, routing, SVG and PDF structure, ZIP contents, CLI and portable bundle. `npm run test:browser` exercises the studio, keyboard, touch-sized layouts, exports and file loading. The package test installs a tarball into a clean directory with an empty npm cache.
- Reordering must preserve every path. Compare geometry allowing path reversal and preserve the registration prefix exactly. Check extremely light input, a fully transparent image, a single color and mixed ink.
- Keep both interface languages usable. Try 320 px and 1280 px widths. Check cancellation by starting a dense render and switching styles before it finishes.
- For a PDF change, check the physical page box and stroke positions in a viewer, then compare the exported files with the ordered plan. State whether you tested on paper or in software.

## Files

| Area | Entry point |
| --- | --- |
| Physical units, validation and timing | [Model](src/model.ts) and [contracts](docs/interface.md) |
| Ink separation, drawing methods and routing | [Engine](src/engine.ts) and [technical guide](docs/engine.md) |
| SVG, PDF and kits | [Export module](src/export.ts) and [kit guide](docs/export.md) |
| Offline interface and worker | [Application](web/app.ts), [worker](web/worker.ts) and [usage](docs/studio.md) |
| Terminal and embedded art | [Command](src/cli.ts) and [samples](src/samples.ts) |

The portable build uses a content policy tied to its embedded script and stylesheet. The single-file CLI and the ES module contain their runtime libraries. Keep builds free of external service calls. If you change a bundled library, review the licenses and update `THIRD_PARTY_NOTICES.md` with `node scripts/notices.mjs --write`.

## Reproduce a release

After a clean verification, use `npm pack --offline --ignore-scripts`. The static edition is in `site/` and the portable files are in `portable/`. The archive includes the TypeScript API and standalone CLI. Rebuild the example kit with `node portable/hatchatlas.mjs render --sample inlet --out inlet-plot-kit.zip`. Generate the calibration asset with `node portable/hatchatlas.mjs calibrate --out calibration.pdf`.

Use the [manual distribution guide](.github/RELEASING.md) after review. Do not publish from a pull request. Check all release files against the tested build and keep test artifacts, source photographs and personal machine settings out of the repository.
