import type {
  ContactShadowConfig,
  PhysicsMeshStripBinding,
  SpriteLayerBinding,
  WardrobePartDefinition,
} from "./contracts";

const NO_SHADOW: ContactShadowConfig = {
  enabled: false,
  offsetX: 0,
  offsetY: 0,
  blurPx: 0,
  opacity: 0,
  tintHex: "#241612",
};

const SOFT_BANGS_AO: ContactShadowConfig = {
  enabled: true,
  offsetX: 0,
  offsetY: 6,
  blurPx: 7,
  opacity: 0.28,
  tintHex: "#2c1812",
};

const SOFT_GARMENT_AO: ContactShadowConfig = {
  enabled: true,
  offsetX: 0,
  offsetY: 4,
  blurPx: 6,
  opacity: 0.22,
  tintHex: "#221512",
};

const SOFT_ACCESSORY_AO: ContactShadowConfig = {
  enabled: true,
  offsetX: 0,
  offsetY: 5,
  blurPx: 6,
  opacity: 0.26,
  tintHex: "#241614",
};

const SPRITE_BINDINGS_BY_PART_ID: Readonly<Record<string, SpriteLayerBinding>> = {
  // === HAIR BACK ===
  hair_back_wavy_long: {
    assetKey: "hair_back_wavy_long",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.012, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.008, scaleX: 0.94, scaleY: 0.95 },
      androgynous: { offsetX: 0, offsetY: 0.006, scaleX: 0.98, scaleY: 0.98 },
    },
  },
  hair_back_bob_neat: {
    assetKey: "hair_back_bob_neat",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.004, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.012, scaleX: 0.93, scaleY: 0.94 },
      androgynous: { offsetX: 0, offsetY: 0.0, scaleX: 0.97, scaleY: 0.97 },
    },
  },
  hair_back_high_ponytail: {
    assetKey: "hair_back_high_ponytail",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: -0.055, offsetY: -0.012, scaleX: 0.96, scaleY: 0.98 },
      masculine: { offsetX: -0.048, offsetY: -0.025, scaleX: 0.9, scaleY: 0.92 },
      androgynous: { offsetX: -0.052, offsetY: -0.016, scaleX: 0.94, scaleY: 0.95 },
    },
  },
  hair_back_twin_tails: {
    assetKey: "hair_back_bob_neat",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 0.92, scaleY: 0.88 },
      masculine: { offsetX: 0, offsetY: -0.014, scaleX: 0.86, scaleY: 0.84 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 0.9, scaleY: 0.86 },
    },
  },
  hair_back_short_taper: {
    assetKey: "hair_back_messy_shag",
    recolorMode: "gradient_map",
    recolorStrength: 0.9,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: -0.012, scaleX: 0.86, scaleY: 0.72 },
      masculine: { offsetX: 0, offsetY: -0.022, scaleX: 0.82, scaleY: 0.68 },
      androgynous: { offsetX: 0, offsetY: -0.015, scaleX: 0.84, scaleY: 0.7 },
    },
  },
  hair_back_messy_shag: {
    assetKey: "hair_back_messy_shag",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: NO_SHADOW,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.006, scaleX: 0.98, scaleY: 0.96 },
      masculine: { offsetX: 0, offsetY: -0.01, scaleX: 0.92, scaleY: 0.9 },
      androgynous: { offsetX: 0, offsetY: 0.0, scaleX: 0.96, scaleY: 0.94 },
    },
  },

  // === HAIR FRONT / BANGS ===
  hair_front_soft_part: {
    assetKey: "hair_front_soft_part",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.014, scaleX: 0.93, scaleY: 0.92 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 0.97, scaleY: 0.97 },
    },
  },
  hair_front_blunt_bangs: {
    assetKey: "hair_front_blunt_bangs",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.014, scaleX: 0.92, scaleY: 0.92 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 0.97, scaleY: 0.97 },
    },
  },
  hair_front_curtain_2005: {
    assetKey: "hair_front_curtain_2005",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.014, scaleX: 0.92, scaleY: 0.92 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 0.97, scaleY: 0.97 },
    },
  },
  hair_front_swept_side: {
    assetKey: "hair_front_soft_part",
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0.008, offsetY: 0.0, scaleX: -1.0, scaleY: 0.99 },
      masculine: { offsetX: 0.006, offsetY: -0.015, scaleX: -0.92, scaleY: 0.91 },
      androgynous: { offsetX: 0.007, offsetY: -0.004, scaleX: -0.97, scaleY: 0.96 },
    },
  },
  hair_front_spiky_fringe: {
    assetKey: "hair_front_curtain_2005",
    recolorMode: "gradient_map",
    recolorStrength: 0.9,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: -0.008, scaleX: 0.94, scaleY: 0.78 },
      masculine: { offsetX: 0, offsetY: -0.02, scaleX: 0.88, scaleY: 0.74 },
      androgynous: { offsetX: 0, offsetY: -0.012, scaleX: 0.92, scaleY: 0.76 },
    },
  },

  // === TOPS ===
  top_cream_turtleneck: {
    assetKey: "top_cream_turtleneck",
    recolorMode: "tint",
    recolorStrength: 0.25,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.0, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.022, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.008, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  top_school_shirt_tie: {
    assetKey: "top_school_shirt_tie",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.004, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.02, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.004, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  top_striped_tee_2005: {
    assetKey: "top_striped_tee_2005",
    recolorMode: "tint",
    recolorStrength: 0.22,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.012, scaleX: 0.98, scaleY: 0.98 },
      masculine: { offsetX: 0, offsetY: -0.018, scaleX: 1.05, scaleY: 1.02 },
      androgynous: { offsetX: 0, offsetY: 0.0, scaleX: 1.01, scaleY: 0.99 },
    },
  },
  top_henley_charcoal: {
    assetKey: "top_striped_tee_2005",
    recolorMode: "gradient_map",
    recolorStrength: 0.72,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.01, scaleX: 0.98, scaleY: 0.98 },
      masculine: { offsetX: 0, offsetY: -0.018, scaleX: 1.05, scaleY: 1.02 },
      androgynous: { offsetX: 0, offsetY: 0.0, scaleX: 1.01, scaleY: 0.99 },
    },
  },
  top_apron_barista: {
    assetKey: "top_apron_barista",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.008, scaleX: 0.98, scaleY: 0.99 },
      masculine: { offsetX: 0, offsetY: -0.018, scaleX: 1.05, scaleY: 1.02 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 1.01, scaleY: 1.0 },
    },
  },
  top_market_vest: {
    assetKey: "top_apron_barista",
    recolorMode: "tint",
    recolorStrength: 0.28,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.008, scaleX: 0.98, scaleY: 0.99 },
      masculine: { offsetX: 0, offsetY: -0.018, scaleX: 1.06, scaleY: 1.02 },
      androgynous: { offsetX: 0, offsetY: -0.002, scaleX: 1.01, scaleY: 1.0 },
    },
  },

  // === OUTERWEAR ===
  outer_zip_hoodie_2005: {
    assetKey: "outer_zip_hoodie_2005",
    recolorMode: "tint",
    recolorStrength: 0.22,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.022, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.008, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  outer_autumn_cardigan: {
    assetKey: "outer_autumn_cardigan",
    recolorMode: "tint",
    recolorStrength: 0.18,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.004, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.02, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.006, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  outer_varsity_jacket: {
    assetKey: "outer_varsity_jacket",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.022, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.008, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  outer_school_blazer: {
    assetKey: "outer_school_blazer",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.004, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.02, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.006, scaleX: 1.03, scaleY: 1.01 },
    },
  },
  outer_denim_jacket: {
    assetKey: "outer_varsity_jacket",
    recolorMode: "gradient_map",
    recolorStrength: 0.65,
    contactShadow: SOFT_GARMENT_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.022, scaleX: 1.06, scaleY: 1.03 },
      androgynous: { offsetX: 0, offsetY: -0.008, scaleX: 1.03, scaleY: 1.01 },
    },
  },

  // === ACCESSORIES: NECK ===
  acc_neck_plaid_scarf: {
    assetKey: "acc_neck_plaid_scarf_collar",
    recolorMode: "tint",
    recolorStrength: 0.16,
    contactShadow: SOFT_ACCESSORY_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.005, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: -0.01, scaleX: 1.1, scaleY: 1.04 },
      androgynous: { offsetX: 0, offsetY: 0.0, scaleX: 1.04, scaleY: 1.0 },
    },
  },
  acc_neck_headphones: {
    assetKey: "acc_neck_headphones",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_ACCESSORY_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.014, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: 0.0, scaleX: 1.08, scaleY: 1.04 },
      androgynous: { offsetX: 0, offsetY: 0.008, scaleX: 1.03, scaleY: 1.02 },
    },
  },
  acc_neck_lanyard: {
    assetKey: "acc_neck_pendant_necklace",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: SOFT_ACCESSORY_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.025, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: 0.012, scaleX: 1.08, scaleY: 1.04 },
      androgynous: { offsetX: 0, offsetY: 0.02, scaleX: 1.03, scaleY: 1.02 },
    },
  },

  // === ACCESSORIES: HEAD ===
  acc_head_brass_hairpin: {
    assetKey: "acc_head_ribbon_knot",
    recolorMode: "gradient_map",
    recolorStrength: 0.82,
    contactShadow: SOFT_ACCESSORY_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0.015, offsetY: 0.008, scaleX: 0.42, scaleY: 0.36, rotationDeg: -16 },
      masculine: { offsetX: 0.012, offsetY: 0.004, scaleX: 0.38, scaleY: 0.32, rotationDeg: -16 },
      androgynous: { offsetX: 0.014, offsetY: 0.006, scaleX: 0.4, scaleY: 0.34, rotationDeg: -16 },
    },
  },
  acc_head_ribbon_bow: {
    assetKey: "acc_head_ribbon_knot",
    recolorMode: "tint",
    recolorStrength: 0.25,
    contactShadow: SOFT_ACCESSORY_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0.005, offsetY: 0.012, scaleX: 0.68, scaleY: 0.68, rotationDeg: 10 },
      masculine: { offsetX: 0.005, offsetY: 0.004, scaleX: 0.62, scaleY: 0.62, rotationDeg: 10 },
      androgynous: { offsetX: 0.005, offsetY: 0.008, scaleX: 0.66, scaleY: 0.66, rotationDeg: 10 },
    },
  },
  acc_head_knit_beanie: {
    assetKey: "acc_head_knit_beanie",
    recolorMode: "tint",
    recolorStrength: 0.2,
    contactShadow: SOFT_BANGS_AO,
    archetypeTransforms: {
      feminine: { offsetX: 0.01, offsetY: -0.006, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0.01, offsetY: -0.018, scaleX: 0.94, scaleY: 0.94 },
      androgynous: { offsetX: 0.01, offsetY: -0.01, scaleX: 0.97, scaleY: 0.97 },
    },
  },

  // === ACCESSORIES: FACE ===
  acc_face_wire_glasses: {
    assetKey: "acc_face_wire_glasses",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: {
      enabled: true,
      offsetX: 0,
      offsetY: 3,
      blurPx: 3,
      opacity: 0.18,
      tintHex: "#261814",
    },
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: 0.002, scaleX: 0.9, scaleY: 0.9 },
      androgynous: { offsetX: 0, offsetY: 0.002, scaleX: 0.96, scaleY: 0.96 },
    },
  },
  acc_face_thick_frames: {
    assetKey: "acc_face_thick_frames",
    recolorMode: "none",
    recolorStrength: 0,
    contactShadow: {
      enabled: true,
      offsetX: 0,
      offsetY: 3,
      blurPx: 3,
      opacity: 0.22,
      tintHex: "#261814",
    },
    archetypeTransforms: {
      feminine: { offsetX: 0, offsetY: 0.002, scaleX: 1.0, scaleY: 1.0 },
      masculine: { offsetX: 0, offsetY: 0.002, scaleX: 0.9, scaleY: 0.9 },
      androgynous: { offsetX: 0, offsetY: 0.002, scaleX: 0.96, scaleY: 0.96 },
    },
  },
};

const MESH_STRIP_BY_CHAIN_ID: Readonly<Record<string, PhysicsMeshStripBinding>> = {
  wavy_back_left: {
    assetKey: "mesh_hair_lock_left",
    slices: 8,
    widthScale: 1.45,
    lengthScale: 1.12,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.08,
    zLayer: "behind_body",
  },
  wavy_back_right: {
    assetKey: "mesh_hair_lock_right",
    slices: 8,
    widthScale: 1.45,
    lengthScale: 1.12,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.08,
    zLayer: "behind_body",
  },
  ponytail_main: {
    assetKey: "mesh_ponytail_plume",
    slices: 10,
    widthScale: 1.45,
    lengthScale: 1.18,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.06,
    zLayer: "behind_body",
  },
  twintail_left: {
    assetKey: "mesh_ponytail_plume",
    slices: 8,
    widthScale: 1.25,
    lengthScale: 1.1,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.08,
    zLayer: "behind_body",
  },
  twintail_right: {
    assetKey: "mesh_ponytail_plume",
    slices: 8,
    widthScale: 1.25,
    lengthScale: 1.1,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.08,
    zLayer: "behind_body",
  },
  front_lock_left: {
    assetKey: "mesh_hair_lock_left",
    slices: 8,
    widthScale: 1.25,
    lengthScale: 1.12,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  front_lock_right: {
    assetKey: "mesh_hair_lock_right",
    slices: 8,
    widthScale: 1.25,
    lengthScale: 1.12,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  hime_left: {
    assetKey: "mesh_hair_lock_left",
    slices: 6,
    widthScale: 1.0,
    lengthScale: 1.02,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  hime_right: {
    assetKey: "mesh_hair_lock_right",
    slices: 6,
    widthScale: 1.0,
    lengthScale: 1.02,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  swept_strand: {
    assetKey: "mesh_hair_lock_right",
    slices: 7,
    widthScale: 1.0,
    lengthScale: 1.05,
    recolorMode: "gradient_map",
    recolorStrength: 0.88,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  plaid_scarf_tail: {
    assetKey: "mesh_plaid_scarf_tail",
    slices: 9,
    widthScale: 1.35,
    lengthScale: 1.25,
    recolorMode: "tint",
    recolorStrength: 0.16,
    pivotTopRatio: 0.1,
    zLayer: "front_layer",
  },
  ribbon_tail_left: {
    assetKey: "mesh_ribbon_tail",
    slices: 7,
    widthScale: 1.6,
    lengthScale: 1.25,
    recolorMode: "tint",
    recolorStrength: 0.25,
    pivotTopRatio: 0.08,
    zLayer: "front_layer",
  },
  ribbon_tail_right: {
    assetKey: "mesh_ribbon_tail",
    slices: 7,
    widthScale: 1.6,
    lengthScale: 1.25,
    recolorMode: "tint",
    recolorStrength: 0.25,
    pivotTopRatio: 0.08,
    zLayer: "front_layer",
  },
};

/**
 * Enriches base WardrobePartDefinitions with calibrated Semi-Stylized PNG layer bindings
 * and 2D Mesh Strip physics bindings (preserving any user overrides already saved in a bundle).
 */
export function attachSemiStylizedRigBindings(
  parts: readonly WardrobePartDefinition[],
): readonly WardrobePartDefinition[] {
  return parts.map((part) => {
    const defaultSprite = SPRITE_BINDINGS_BY_PART_ID[part.partId];
    const enrichedChains = part.physicsChains.map((chain) => {
      if (chain.meshStrip) return chain;
      const defaultMesh = MESH_STRIP_BY_CHAIN_ID[chain.chainId];
      return defaultMesh ? { ...chain, meshStrip: defaultMesh } : chain;
    });

    return {
      ...part,
      spriteLayer: part.spriteLayer ?? defaultSprite,
      physicsChains: enrichedChains,
    };
  });
}
