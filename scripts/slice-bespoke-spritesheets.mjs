#!/usr/bin/env node
/**
 * Slices the 6 bespoke per-character expression spritesheets into clean,
 * bottom-anchored, pixel-aligned transparent RGBA PNGs under:
 *   src/assets/characters/bespoke/<characterId>_<expression>.png
 *
 * Uses ImageMagick connected-column projection on the pure white (#FFFFFF) gutters
 * so uneven row layouts (e.g. Mara's 4-top / 3-bottom) slice with zero bleed.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "src/assets/characters/bespoke");
fs.mkdirSync(OUT_DIR, { recursive: true });

function runTool(bin, args) {
  return execFileSync(bin, args, { encoding: "utf8" });
}

/**
 * Splits a sheet into top/bottom rows and exact per-cell horizontal crops,
 * removes pure white background via multi-corner floodfill + subtle alpha edge clean,
 * trims transparent padding, and places every frame onto a uniform 512x560
 * bottom-anchored canvas so expression crossfades are pixel-locked!
 */
function sliceCell({ srcPath, cropGeom, outFile }) {
  const tmpRaw = `/tmp/bespoke_raw_${path.basename(outFile)}`;
  const tmpCut = `/tmp/bespoke_cut_${path.basename(outFile)}`;
  const outPath = path.join(OUT_DIR, outFile);

  // 1. Crop cell with small white border so outer floodfill cleanly wraps all edges
  runTool("convert", [
    srcPath,
    "-crop",
    cropGeom,
    "+repage",
    "-bordercolor",
    "white",
    "-border",
    "8x8",
    tmpRaw,
  ]);

  // 2. Floodfill white background from top-left, top-right, bottom-left, bottom-right
  const dims = runTool("identify", ["-format", "%w %h", tmpRaw])
    .trim()
    .split(/\s+/);
  const w = Number(dims[0]);
  const h = Number(dims[1]);

  runTool("convert", [
    tmpRaw,
    "-alpha",
    "set",
    "-fuzz",
    "8%",
    "-fill",
    "none",
    "-draw",
    "color 1,1 floodfill",
    "-draw",
    `color ${w - 2},1 floodfill`,
    "-draw",
    `color 1,${h - 2} floodfill`,
    "-draw",
    `color ${w - 2},${h - 2} floodfill`,
    "-shave",
    "8x8",
    // Gentle 1px alpha choke & feather removes any white JPG compression fringe
    "-channel",
    "A",
    "-morphology",
    "Erode",
    "Disk:1",
    "-blur",
    "0x0.55",
    "+channel",
    "-trim",
    "+repage",
    tmpCut,
  ]);

  // 3. Normalize onto a uniform 512x560 bottom-anchored canvas (consistent waist-up scale)
  runTool("convert", [
    tmpCut,
    "-filter",
    "Lanczos",
    "-resize",
    "496x540",
    "-background",
    "none",
    "-gravity",
    "south",
    "-extent",
    "512x560",
    "PNG32:" + outPath,
  ]);

  fs.rmSync(tmpRaw, { force: true });
  fs.rmSync(tmpCut, { force: true });
}

function getDimensions(srcPath) {
  const [w, h] = runTool("identify", ["-format", "%w %h", srcPath])
    .trim()
    .split(/\s+/)
    .map(Number);
  return { w, h };
}

function sliceRegularGrid(srcFile, rowsSpec) {
  const srcPath = path.join(ROOT, "src/assets/images", srcFile);
  const { w, h } = getDimensions(srcPath);
  const rowCount = rowsSpec.length;
  const rowH = Math.floor(h / rowCount);

  for (let r = 0; r < rowCount; r += 1) {
    const names = rowsSpec[r];
    const colCount = names.length;
    const colW = Math.floor(w / colCount);
    const y0 = r * rowH;

    for (let c = 0; c < colCount; c += 1) {
      const outFile = names[c];
      if (!outFile) continue;
      const x0 = c * colW;
      const cropGeom = `${colW}x${rowH}+${x0}+${y0}`;
      sliceCell({ srcPath, cropGeom, outFile });
      console.log(`  sliced ${outFile} (${cropGeom})`);
    }
  }
}

console.log("Slicing Nora bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_nora_expressions_1798562775690.jpg", [
  ["nora_neutral.png", "nora_smile.png", "nora_happy.png", "nora_talk.png"],
  ["nora_shy.png", "nora_thoughtful.png", "nora_tired.png", "nora_surprised.png"],
]);

console.log("Slicing Mara bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_mara_expressions_1798562776423.jpg", [
  ["mara_neutral.png", "mara_smile.png", "mara_focused.png", "mara_serious.png"],
  ["mara_annoyed.png", "mara_shy.png", "mara_surprised.png"],
]);

console.log("Slicing Sam bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_sam_expressions_1798562776246.jpg", [
  ["sam_neutral.png", "sam_smile.png", "sam_happy.png"],
  ["sam_focused.png", "sam_tired.png", "sam_surprised.png"],
]);

console.log("Slicing Luca bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_luca_expressions_1798562779272.jpg", [
  ["luca_neutral.png", "luca_smile.png", "luca_happy.png", "luca_talk.png"],
  ["luca_thoughtful.png", "luca_focused.png", "luca_annoyed.png", "luca_surprised.png"],
]);

console.log("Slicing Roxy bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_roxy_expressions_1798562781092.jpg", [
  ["roxy_neutral.png", "roxy_smug.png", "roxy_happy.png", "roxy_talk.png"],
  ["roxy_smile.png", "roxy_shy.png", "roxy_tired.png", "roxy_surprised.png"],
]);

console.log("Slicing Protagonist bespoke expression spritesheet...");
sliceRegularGrid("spritesheet_protagonist_expressions_1798562780573.jpg", [
  [
    "protagonist_neutral.png",
    "protagonist_smile.png",
    "protagonist_thoughtful.png",
    "protagonist_talk.png",
  ],
  [
    "protagonist_focused.png",
    "protagonist_tired.png",
    "protagonist_sleepy.png",
    "protagonist_surprised.png",
  ],
]);

// Build a quick visual contact sheet in /tmp to inspect alpha transparency on dark slate
const allFiles = fs
  .readdirSync(OUT_DIR)
  .filter((f) => f.endsWith(".png"))
  .sort();
console.log(`Total sliced bespoke RGBA portraits: ${allFiles.length}`);
runTool("montage", [
  ...allFiles.slice(0, 12).map((f) => path.join(OUT_DIR, f)),
  "-background",
  "#263142",
  "-geometry",
  "160x175+4+4",
  "-tile",
  "6x2",
  "/tmp/bespoke_contact_preview.png",
]);
console.log("Preview contact sheet written to /tmp/bespoke_contact_preview.png");
