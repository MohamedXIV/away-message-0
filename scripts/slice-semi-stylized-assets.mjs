import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const IMG_DIR = path.join(ROOT, "src", "assets", "images");
const OUT_DIR = path.join(ROOT, "src", "assets", "characters", "semi_stylized");

mkdirSync(OUT_DIR, { recursive: true });

const SOURCES = {
  fem: path.join(IMG_DIR, "mannequin_fem_waistup_1798559628672.jpg"),
  masc: path.join(IMG_DIR, "mannequin_masc_waistup_1798559627433.jpg"),
  hair: path.join(IMG_DIR, "atlas_hair_modular_1798559628754.jpg"),
  tops: path.join(IMG_DIR, "atlas_tops_modular_1798559630976.jpg"),
  face: path.join(IMG_DIR, "atlas_face_visemes_1798559631257.jpg"),
  acc: path.join(IMG_DIR, "atlas_accessories_modular_1798559631135.jpg"),
};

function runConvert(args) {
  execFileSync("convert", args, { stdio: "pipe" });
}

/**
 * Checks if a pixel at (x, y) in the cropped image is pure studio white (>= 244 on all RGB channels).
 * Prevents inner-hole floodfills from ever accidentally touching garment fabric or skin.
 */
function isNearWhitePixel(src, crop, flipVertical, rx, ry) {
  const args = [src];
  if (crop) args.push("-crop", crop, "+repage");
  if (flipVertical) args.push("-flip");
  const dims = execFileSync("convert", [...args, "-format", "%w %h", "info:"], {
    encoding: "utf8",
  })
    .trim()
    .split(/\s+/)
    .map(Number);
  const px = Math.max(0, Math.min(dims[0] - 1, Math.round(rx * dims[0])));
  const py = Math.max(0, Math.min(dims[1] - 1, Math.round(ry * dims[1])));
  const rgbStr = execFileSync(
    "convert",
    [...args, "-format", `%[pixel:p{${px},${py}}]`, "info:"],
    { encoding: "utf8" },
  ).trim();
  const match = rgbStr.match(/(\d+),(\d+),(\d+)/);
  if (!match) return false;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  return r >= 242 && g >= 242 && b >= 242;
}

/**
 * Crops a cell from a source atlas, removes pure-white studio background using
 * border-seeded floodfill (preserving interior white shirts/sclera/highlights!),
 * optionally removes enclosed pure-white pockets (ONLY for non-white items like
 * hair, glasses, scarf collar, necklace), cleans white JPEG edge halos, and trims.
 */
function extractPart({
  src,
  outName,
  crop,
  fuzz = "10%",
  innerHoles = [],
  clearInteriorWhiteFuzz = null, // e.g. "7%" ONLY for dark hair / glasses / scarf / necklace
  flipVertical = false,
  trim = true,
  featherPx = 0,
  erodeHalo = true,
}) {
  const outPath = path.join(OUT_DIR, outName);
  const args = [src];

  if (crop) {
    args.push("-crop", crop, "+repage");
  }
  if (flipVertical) {
    args.push("-flip");
  }

  // Add 3px pure white border so border-seeded floodfill reaches all sides cleanly
  args.push("-bordercolor", "white", "-border", "3");
  args.push("-alpha", "set");
  args.push("-fuzz", fuzz);
  args.push("-fill", "none", "-draw", "color 0,0 floodfill");

  if (innerHoles.length > 0) {
    let w = 896;
    let h = 1200;
    if (crop) {
      const m = crop.match(/^(\d+)x(\d+)/);
      if (m) {
        w = Number(m[1]);
        h = Number(m[2]);
      }
    }
    for (const hole of innerHoles) {
      if (!isNearWhitePixel(src, crop, flipVertical, hole[0], hole[1])) {
        continue;
      }
      const px = Math.round(hole[0] * w) + 3;
      const py = Math.round(hole[1] * h) + 3;
      const hFuzz = hole[2] ?? "6%";
      args.push("-fuzz", hFuzz, "-fill", "none", "-draw", `color ${px},${py} floodfill`);
    }
  }

  // For hair, glasses lenses, scarf loop, necklace: cleanly knock out enclosed pure white pockets
  if (clearInteriorWhiteFuzz) {
    args.push("-fuzz", clearInteriorWhiteFuzz, "-transparent", "white");
  }

  args.push("-shave", "3x3");

  if (erodeHalo) {
    args.push(
      "-channel",
      "A",
      "-morphology",
      "Erode",
      "Disk:0.9",
      "-blur",
      "0x0.45",
      "-level",
      "22%,92%",
      "+channel",
    );
  }

  if (featherPx > 0) {
    args.push(
      "-channel",
      "A",
      "-blur",
      `0x${featherPx}`,
      "-level",
      "28%,96%",
      "+channel",
    );
  }

  if (trim) {
    args.push("-trim", "+repage");
  }

  args.push(`PNG32:${outPath}`);
  runConvert(args);

  const dim = execFileSync("identify", ["-format", "%wx%h", outPath], {
    encoding: "utf8",
  }).trim();
  return { outName, dim };
}

const results = [];

// 1. Base Mannequins (Full 896x1200 framing untouched so coordinates stay pixel-locked!)
results.push(
  extractPart({
    src: SOURCES.fem,
    outName: "base_fem_waistup.png",
    crop: null,
    fuzz: "7%",
    // Verified pure-white triangular gaps between inner arms and waist
    innerHoles: [
      [0.245, 0.94, "6%"],
      [0.755, 0.94, "6%"],
      [0.255, 0.88, "6%"],
      [0.745, 0.88, "6%"],
    ],
    trim: false,
    erodeHalo: true,
  }),
);

results.push(
  extractPart({
    src: SOURCES.masc,
    outName: "base_masc_waistup.png",
    crop: null,
    fuzz: "7%",
    innerHoles: [
      [0.23, 0.94, "6%"],
      [0.77, 0.94, "6%"],
      [0.225, 0.86, "6%"],
      [0.775, 0.86, "6%"],
    ],
    trim: false,
    erodeHalo: true,
  }),
);

// 2. Modular Hair Atlas (1200x896, strictly y <= 785 to exclude bottom color bar)
results.push(
  extractPart({
    src: SOURCES.hair,
    outName: "hair_back_wavy_long.png",
    crop: "312x436+0+0",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_back_bob_neat.png",
    crop: "300x410+312+0",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_back_high_ponytail.png",
    crop: "290x448+612+0",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  // Isolated vertical ponytail plume tail for Rapier2D 2D Mesh Strip Deformation!
  extractPart({
    src: SOURCES.hair,
    outName: "mesh_ponytail_plume.png",
    crop: "124x436+612+12",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_back_messy_shag.png",
    crop: "298x430+902+0",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_front_soft_part.png",
    crop: "312x340+0+446",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_front_blunt_bangs.png",
    crop: "300x340+312+446",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "hair_front_curtain_2005.png",
    crop: "292x340+612+446",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  // Two isolated vertical loose hair locks for Rapier2D / Spring-Bone 2D Mesh Deformation!
  extractPart({
    src: SOURCES.hair,
    outName: "mesh_hair_lock_left.png",
    crop: "152x340+906+446",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.hair,
    outName: "mesh_hair_lock_right.png",
    crop: "138x340+1060+446",
    fuzz: "11%",
    clearInteriorWhiteFuzz: "8%",
  }),
);

// 3. Modular Tops & Outerwear Atlas (1200x896) — NO risky innerHoles on white/cream garments!
results.push(
  extractPart({
    src: SOURCES.tops,
    outName: "top_cream_turtleneck.png",
    crop: "308x444+0+0",
    fuzz: "7%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "top_school_shirt_tie.png",
    crop: "302x444+308+0",
    fuzz: "5%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "top_striped_tee_2005.png",
    crop: "290x444+610+0",
    fuzz: "8%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "top_apron_barista.png",
    crop: "300x444+900+0",
    fuzz: "8%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "outer_zip_hoodie_2005.png",
    crop: "308x448+0+448",
    fuzz: "8%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "outer_autumn_cardigan.png",
    crop: "304x448+308+448",
    fuzz: "8%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "outer_varsity_jacket.png",
    crop: "296x448+612+448",
    fuzz: "8%",
  }),
  extractPart({
    src: SOURCES.tops,
    outName: "outer_school_blazer.png",
    crop: "292x448+908+448",
    fuzz: "8%",
  }),
);

// 4. Modular Face Expressions & Visemes Atlas (1200x896)
results.push(
  extractPart({
    src: SOURCES.face,
    outName: "eyes_smile.png",
    crop: "302x295+0+0",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_happy.png",
    crop: "302x295+302+0",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_focused.png",
    crop: "302x295+604+0",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_surprised.png",
    crop: "294x295+906+0",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_tired.png",
    crop: "302x295+0+305",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_shy.png",
    crop: "302x295+302+305",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_blink.png",
    crop: "302x295+604+305",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "eyes_smug.png",
    crop: "294x295+906+305",
    fuzz: "9%",
    featherPx: 1.6,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "mouth_smile.png",
    crop: "302x260+0+620",
    fuzz: "10%",
    featherPx: 0.7,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "mouth_happy_open.png",
    crop: "302x260+302+620",
    fuzz: "10%",
    featherPx: 0.7,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "mouth_surprised_o.png",
    crop: "302x260+604+620",
    fuzz: "10%",
    featherPx: 0.7,
  }),
  extractPart({
    src: SOURCES.face,
    outName: "mouth_smug.png",
    crop: "294x260+906+620",
    fuzz: "10%",
    featherPx: 0.7,
  }),
);

// 5. Modular Accessories & Dangling Physics Props Atlas (1200x896)
results.push(
  extractPart({
    src: SOURCES.acc,
    outName: "acc_neck_plaid_scarf_collar.png",
    crop: "345x470+0+0",
    fuzz: "10%",
    clearInteriorWhiteFuzz: "9%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "mesh_plaid_scarf_tail.png",
    crop: "255x535+345+0",
    fuzz: "10%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_neck_headphones.png",
    crop: "308x450+600+0",
    fuzz: "10%",
    flipVertical: true,
    clearInteriorWhiteFuzz: "6%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_neck_pendant_necklace.png",
    crop: "292x450+908+0",
    fuzz: "10%",
    clearInteriorWhiteFuzz: "9%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_face_wire_glasses.png",
    crop: "312x340+0+540",
    fuzz: "10%",
    clearInteriorWhiteFuzz: "10%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_face_thick_frames.png",
    crop: "305x340+312+540",
    fuzz: "10%",
    clearInteriorWhiteFuzz: "10%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_head_ribbon_bow.png",
    crop: "265x395+617+500",
    fuzz: "10%",
    clearInteriorWhiteFuzz: "8%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_head_ribbon_knot.png",
    crop: "235x115+630+512",
    fuzz: "10%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "mesh_ribbon_tail.png",
    crop: "74x250+752+620",
    fuzz: "10%",
  }),
  extractPart({
    src: SOURCES.acc,
    outName: "acc_head_knit_beanie.png",
    crop: "315x395+885+500",
    fuzz: "10%",
  }),
);

// Generate updated contact-sheet preview over dark slate
const previewDir = path.join(ROOT, ".playwright-cli");
mkdirSync(previewDir, { recursive: true });
const pngPaths = results.map((r) => path.join(OUT_DIR, r.outName));
if (existsSync("/usr/bin/montage")) {
  execFileSync(
    "montage",
    [
      ...pngPaths,
      "-tile",
      "7x6",
      "-geometry",
      "160x180+6+6",
      "-background",
      "#242830",
      path.join(previewDir, "sliced_parts_contact_sheet_v2.png"),
    ],
    { stdio: "pipe" },
  );
}

console.log(`Re-sliced ${results.length} transparent RGBA PNG assets cleanly.`);
for (const r of results) {
  console.log(`  - ${r.outName} (${r.dim})`);
}
