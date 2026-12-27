import { renderPlot } from "../src/engine.js";
import { calibrationPDF, plotKit, proofPDF, renderSVG } from "../src/export.js";
import { parseDocument } from "./intake.js";
import type { Job, Result } from "./messages.js";

function send(reply: Result) {
  self.postMessage(reply, { transfer: reply.type === "raster" ? [reply.raster.data.buffer] : [] });
}

function download({ plot, output, pen }: Extract<Job, { task: "export" }>): Result {
  function file(name: string, type: string, data: string | Uint8Array): Result {
    const part = typeof data === "string" ? data : new Uint8Array(data);
    return { type: "download", name, blob: new Blob([part], { type }) };
  }
  switch (output) {
    case "kit": return file("hatchatlas.zip", "application/zip", plotKit(plot));
    case "master": return file("master.svg", "image/svg+xml", renderSVG(plot));
    case "pen": {
      if (pen === undefined || !plot.recipe.pens[pen]) throw Error("Choose a pen.");
      const name = `pen-${String(pen + 1).padStart(2, "0")}-${plot.recipe.pens[pen].id}.svg`;
      return file(name, "image/svg+xml", renderSVG(plot, pen));
    }
    case "proof": return file("proof.pdf", "application/pdf", proofPDF(plot));
    case "calibration": return file("calibration.pdf", "application/pdf", calibrationPDF(plot.recipe));
    case "recipe": return file("recipe.json", "application/json", JSON.stringify(plot.recipe, null, 2));
    case "plot": return file("plot.json", "application/json", JSON.stringify(plot));
  }
}

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    if (data.task === "parse") send(parseDocument(data.bytes));
    else if (data.task === "export") send(download(data));
    else {
      let last = -1;
      const plot = renderPlot(data.raster, data.recipe, fraction => {
        const progress = Math.floor(fraction * 100);
        if (progress > last) send({ type: "progress", fraction: (last = progress) / 100 });
      });
      send({ type: "plot", plot });
    }
  } catch (error) {
    send({ type: "error", message: error instanceof Error ? error.message : String(error) });
  }
};
