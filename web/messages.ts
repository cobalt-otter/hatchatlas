import type { Plot, Raster, Recipe } from "../src/types.js";

export type Output = "kit" | "master" | "pen" | "proof" | "calibration" | "recipe" | "plot";
export type Job =
  | { task: "render"; raster: Raster; recipe: Recipe }
  | { task: "parse"; bytes: ArrayBuffer }
  | { task: "export"; plot: Plot; output: Output; pen?: number };

export type Result =
  | { type: "progress"; fraction: number }
  | { type: "plot"; plot: Plot }
  | { type: "recipe"; recipe: Recipe }
  | { type: "raster"; raster: Raster; reduced: boolean }
  | { type: "download"; blob: Blob; name: string }
  | { type: "error"; message: string };
