import type {
  BodyTypeDefinition,
  CharacterExpression,
  CharacterFacet,
  CharacterPhysicsChainDef,
  CharacterPose,
  CharacterVisualDna,
  LivingCharacterDefinition,
  ModularWardrobeLoadout,
  PoseBodyTransform,
  ResolvedCharacterVisualState,
  WardrobePartDefinition,
  WardrobeSlot,
} from "./contracts";
import {
  resolveBespokeSpriteSheet,
  resolveCharacterPhysicsBounds,
} from "./bespokeSpritesheetDefaults";
import { attachSemiStylizedRigBindings } from "./semiStylizedWardrobeDefaults";

const BASE_POSE_TRANSFORMS: Readonly<Record<CharacterPose, PoseBodyTransform>> =
  {
    relaxed: {
      headTiltRad: 0,
      headOffsetX: 0,
      headOffsetY: 0,
      torsoLeanRad: 0,
      shoulderOffsetY: 0,
      leftArmPose: "down",
      rightArmPose: "down",
    },
    hand_on_hip: {
      headTiltRad: 0.032,
      headOffsetX: 3,
      headOffsetY: -2,
      torsoLeanRad: -0.025,
      shoulderOffsetY: -2,
      leftArmPose: "hip",
      rightArmPose: "down",
    },
    arms_crossed: {
      headTiltRad: -0.02,
      headOffsetX: -2,
      headOffsetY: -1,
      torsoLeanRad: 0.015,
      shoulderOffsetY: 2,
      leftArmPose: "crossed",
      rightArmPose: "crossed",
    },
    reading_book: {
      headTiltRad: 0.045,
      headOffsetX: 1,
      headOffsetY: 5,
      torsoLeanRad: 0.02,
      shoulderOffsetY: 4,
      leftArmPose: "book",
      rightArmPose: "book",
    },
    wave_greeting: {
      headTiltRad: -0.042,
      headOffsetX: -3,
      headOffsetY: -4,
      torsoLeanRad: -0.022,
      shoulderOffsetY: -4,
      leftArmPose: "down",
      rightArmPose: "wave",
    },
    shy_fidget: {
      headTiltRad: -0.055,
      headOffsetX: -5,
      headOffsetY: 4,
      torsoLeanRad: 0.028,
      shoulderOffsetY: 3,
      leftArmPose: "fidget",
      rightArmPose: "fidget",
    },
  };

export const INITIAL_BODY_TYPES: readonly BodyTypeDefinition[] = [
  {
    bodyTypeId: "body_fem_petite",
    displayName: "Petite Frame",
    archetype: "feminine",
    description:
      "Compact silhouette (152–164 cm) with delicate shoulders and expressive proportions.",
    defaultHeightCm: 158,
    minHeightCm: 150,
    maxHeightCm: 166,
    shoulderWidthRatio: 0.86,
    torsoWidthRatio: 0.84,
    waistWidthRatio: 0.78,
    hipWidthRatio: 0.9,
    headScale: 0.96,
    neckWidthRatio: 0.86,
    sockets: {
      head: { x: 0.5, y: 0.3 },
      left_eye: { x: 0.438, y: 0.294 },
      right_eye: { x: 0.562, y: 0.294 },
      mouth: { x: 0.5, y: 0.346 },
      cheeks: { x: 0.5, y: 0.328 },
      hair_crown: { x: 0.5, y: 0.215 },
      hair_back: { x: 0.5, y: 0.29 },
      hair_left_lock: { x: 0.388, y: 0.275 },
      hair_right_lock: { x: 0.612, y: 0.275 },
      neck: { x: 0.5, y: 0.405 },
      torso: { x: 0.5, y: 0.585 },
      left_shoulder: { x: 0.365, y: 0.455 },
      right_shoulder: { x: 0.635, y: 0.455 },
      waist: { x: 0.5, y: 0.725 },
      accessory_head: { x: 0.6, y: 0.228 },
    },
    poseTransforms: BASE_POSE_TRANSFORMS,
  },
  {
    bodyTypeId: "body_fem_avg",
    displayName: "Balanced Feminine",
    archetype: "feminine",
    description:
      "Classic VN senior silhouette (160–174 cm), compatible with all fitted and layered streetwear.",
    defaultHeightCm: 166,
    minHeightCm: 158,
    maxHeightCm: 176,
    shoulderWidthRatio: 0.94,
    torsoWidthRatio: 0.92,
    waistWidthRatio: 0.84,
    hipWidthRatio: 0.98,
    headScale: 1.0,
    neckWidthRatio: 0.9,
    sockets: {
      head: { x: 0.5, y: 0.285 },
      left_eye: { x: 0.435, y: 0.28 },
      right_eye: { x: 0.565, y: 0.28 },
      mouth: { x: 0.5, y: 0.335 },
      cheeks: { x: 0.5, y: 0.316 },
      hair_crown: { x: 0.5, y: 0.198 },
      hair_back: { x: 0.5, y: 0.278 },
      hair_left_lock: { x: 0.382, y: 0.262 },
      hair_right_lock: { x: 0.618, y: 0.262 },
      neck: { x: 0.5, y: 0.394 },
      torso: { x: 0.5, y: 0.58 },
      left_shoulder: { x: 0.348, y: 0.445 },
      right_shoulder: { x: 0.652, y: 0.445 },
      waist: { x: 0.5, y: 0.725 },
      accessory_head: { x: 0.61, y: 0.214 },
    },
    poseTransforms: BASE_POSE_TRANSFORMS,
  },
  {
    bodyTypeId: "body_andro_slim",
    displayName: "Androgynous Slim",
    archetype: "androgynous",
    description:
      "Tall, lithe frame (166–180 cm) designed for effortless cross-wardrobe layering.",
    defaultHeightCm: 172,
    minHeightCm: 162,
    maxHeightCm: 182,
    shoulderWidthRatio: 1.0,
    torsoWidthRatio: 0.94,
    waistWidthRatio: 0.88,
    hipWidthRatio: 0.93,
    headScale: 0.98,
    neckWidthRatio: 0.96,
    sockets: {
      head: { x: 0.5, y: 0.278 },
      left_eye: { x: 0.436, y: 0.274 },
      right_eye: { x: 0.564, y: 0.274 },
      mouth: { x: 0.5, y: 0.328 },
      cheeks: { x: 0.5, y: 0.31 },
      hair_crown: { x: 0.5, y: 0.192 },
      hair_back: { x: 0.5, y: 0.27 },
      hair_left_lock: { x: 0.384, y: 0.256 },
      hair_right_lock: { x: 0.616, y: 0.256 },
      neck: { x: 0.5, y: 0.388 },
      torso: { x: 0.5, y: 0.576 },
      left_shoulder: { x: 0.335, y: 0.438 },
      right_shoulder: { x: 0.665, y: 0.438 },
      waist: { x: 0.5, y: 0.728 },
      accessory_head: { x: 0.608, y: 0.208 },
    },
    poseTransforms: BASE_POSE_TRANSFORMS,
  },
  {
    bodyTypeId: "body_masc_lean",
    displayName: "Lean Masculine",
    archetype: "masculine",
    description:
      "Athletic senior build (172–188 cm) with defined shoulders and relaxed 2005 street fit.",
    defaultHeightCm: 179,
    minHeightCm: 170,
    maxHeightCm: 192,
    shoulderWidthRatio: 1.12,
    torsoWidthRatio: 1.04,
    waistWidthRatio: 0.96,
    hipWidthRatio: 0.96,
    headScale: 0.99,
    neckWidthRatio: 1.08,
    sockets: {
      head: { x: 0.5, y: 0.268 },
      left_eye: { x: 0.438, y: 0.264 },
      right_eye: { x: 0.562, y: 0.264 },
      mouth: { x: 0.5, y: 0.32 },
      cheeks: { x: 0.5, y: 0.302 },
      hair_crown: { x: 0.5, y: 0.184 },
      hair_back: { x: 0.5, y: 0.262 },
      hair_left_lock: { x: 0.385, y: 0.248 },
      hair_right_lock: { x: 0.615, y: 0.248 },
      neck: { x: 0.5, y: 0.382 },
      torso: { x: 0.5, y: 0.574 },
      left_shoulder: { x: 0.31, y: 0.432 },
      right_shoulder: { x: 0.69, y: 0.432 },
      waist: { x: 0.5, y: 0.73 },
      accessory_head: { x: 0.605, y: 0.2 },
    },
    poseTransforms: BASE_POSE_TRANSFORMS,
  },
  {
    bodyTypeId: "body_masc_broad",
    displayName: "Broad Masculine",
    archetype: "masculine",
    description:
      "Sturdy tall frame (178–194 cm) with broad shoulders suited for varsity jackets and heavy coats.",
    defaultHeightCm: 186,
    minHeightCm: 176,
    maxHeightCm: 196,
    shoulderWidthRatio: 1.24,
    torsoWidthRatio: 1.16,
    waistWidthRatio: 1.06,
    hipWidthRatio: 1.04,
    headScale: 1.01,
    neckWidthRatio: 1.18,
    sockets: {
      head: { x: 0.5, y: 0.26 },
      left_eye: { x: 0.438, y: 0.256 },
      right_eye: { x: 0.562, y: 0.256 },
      mouth: { x: 0.5, y: 0.314 },
      cheeks: { x: 0.5, y: 0.296 },
      hair_crown: { x: 0.5, y: 0.178 },
      hair_back: { x: 0.5, y: 0.254 },
      hair_left_lock: { x: 0.384, y: 0.242 },
      hair_right_lock: { x: 0.616, y: 0.242 },
      neck: { x: 0.5, y: 0.376 },
      torso: { x: 0.5, y: 0.572 },
      left_shoulder: { x: 0.285, y: 0.426 },
      right_shoulder: { x: 0.715, y: 0.426 },
      waist: { x: 0.5, y: 0.734 },
      accessory_head: { x: 0.606, y: 0.194 },
    },
    poseTransforms: BASE_POSE_TRANSFORMS,
  },
];

const RAW_INITIAL_WARDROBE_PARTS: readonly WardrobePartDefinition[] = [
  // === HAIR BACK (All body types supported!) ===
  {
    partId: "hair_back_wavy_long",
    slot: "hair_back",
    displayName: "Long Autumn Waves",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#5a3426", secondary: "#7c4c38", accent: "#a86b4f" },
    zOrder: 10,
    renderStyleKey: "wavy_long",
    isDefault: true,
    tags: ["long", "wavy", "rapier"],
    physicsChains: [
      {
        chainId: "wavy_back_left",
        label: "Left Back Wave",
        engine: "rapier2d",
        socketId: "hair_left_lock",
        localOffsetX: -18,
        localOffsetY: 36,
        segments: 4,
        segmentLengthPx: 30,
        stiffness: 34,
        damping: 3.4,
        gravityScale: 1.0,
        windSensitivity: 1.15,
        maxAngleRad: 0.52,
        widthPx: 34,
        taper: 0.55,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "wavy_back_right",
        label: "Right Back Wave",
        engine: "rapier2d",
        socketId: "hair_right_lock",
        localOffsetX: 18,
        localOffsetY: 36,
        segments: 4,
        segmentLengthPx: 30,
        stiffness: 34,
        damping: 3.4,
        gravityScale: 1.0,
        windSensitivity: 1.15,
        maxAngleRad: 0.52,
        widthPx: 34,
        taper: 0.55,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_back_bob_neat",
    slot: "hair_back",
    displayName: "Chin-Length Bob",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#2e2a34", secondary: "#484052", accent: "#716680" },
    zOrder: 10,
    renderStyleKey: "bob_neat",
    tags: ["short", "classic"],
    physicsChains: [
      {
        chainId: "bob_back_left",
        label: "Left Bob Sway",
        engine: "spring_bone",
        socketId: "hair_left_lock",
        localOffsetX: -10,
        localOffsetY: 22,
        segments: 2,
        segmentLengthPx: 22,
        stiffness: 52,
        damping: 5.0,
        gravityScale: 0.8,
        windSensitivity: 0.7,
        maxAngleRad: 0.3,
        widthPx: 26,
        taper: 0.7,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "bob_back_right",
        label: "Right Bob Sway",
        engine: "spring_bone",
        socketId: "hair_right_lock",
        localOffsetX: 10,
        localOffsetY: 22,
        segments: 2,
        segmentLengthPx: 22,
        stiffness: 52,
        damping: 5.0,
        gravityScale: 0.8,
        windSensitivity: 0.7,
        maxAngleRad: 0.3,
        widthPx: 26,
        taper: 0.7,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_back_high_ponytail",
    slot: "hair_back",
    displayName: "High Ponytail",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#3d281f", secondary: "#5e3d2f", accent: "#9e4444" },
    zOrder: 10,
    renderStyleKey: "high_ponytail",
    tags: ["ponytail", "rapier", "active"],
    physicsChains: [
      {
        chainId: "ponytail_main",
        label: "Ponytail Plume",
        engine: "rapier2d",
        socketId: "hair_crown",
        localOffsetX: 34,
        localOffsetY: 16,
        segments: 5,
        segmentLengthPx: 28,
        stiffness: 26,
        damping: 2.8,
        gravityScale: 1.05,
        windSensitivity: 1.45,
        maxAngleRad: 0.72,
        widthPx: 42,
        taper: 0.42,
        colorChannel: "hair",
        renderStyle: "ponytail",
      },
    ],
  },
  {
    partId: "hair_back_twin_tails",
    slot: "hair_back",
    displayName: "Soft Twin Tails",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#4c322b", secondary: "#704a3f", accent: "#d99252" },
    zOrder: 10,
    renderStyleKey: "twin_tails",
    tags: ["twintails", "rapier"],
    physicsChains: [
      {
        chainId: "twintail_left",
        label: "Left Twin Tail",
        engine: "rapier2d",
        socketId: "hair_left_lock",
        localOffsetX: -28,
        localOffsetY: 14,
        segments: 4,
        segmentLengthPx: 30,
        stiffness: 28,
        damping: 2.9,
        gravityScale: 1.0,
        windSensitivity: 1.35,
        maxAngleRad: 0.68,
        widthPx: 30,
        taper: 0.45,
        colorChannel: "hair",
        renderStyle: "ponytail",
      },
      {
        chainId: "twintail_right",
        label: "Right Twin Tail",
        engine: "rapier2d",
        socketId: "hair_right_lock",
        localOffsetX: 28,
        localOffsetY: 14,
        segments: 4,
        segmentLengthPx: 30,
        stiffness: 28,
        damping: 2.9,
        gravityScale: 1.0,
        windSensitivity: 1.35,
        maxAngleRad: 0.68,
        widthPx: 30,
        taper: 0.45,
        colorChannel: "hair",
        renderStyle: "ponytail",
      },
    ],
  },
  {
    partId: "hair_back_short_taper",
    slot: "hair_back",
    displayName: "Short Tapered Crop",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#2c2421", secondary: "#463a35", accent: "#6b5951" },
    zOrder: 10,
    renderStyleKey: "short_taper",
    tags: ["short", "unisex"],
    physicsChains: [],
  },
  {
    partId: "hair_back_messy_shag",
    slot: "hair_back",
    displayName: "2005 Indie Shag",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#332a27", secondary: "#52433e", accent: "#78625b" },
    zOrder: 10,
    renderStyleKey: "messy_shag",
    tags: ["medium", "indie", "unisex"],
    physicsChains: [
      {
        chainId: "shag_nape_left",
        label: "Left Shag Tuft",
        engine: "spring_bone",
        socketId: "hair_left_lock",
        localOffsetX: -12,
        localOffsetY: 28,
        segments: 2,
        segmentLengthPx: 18,
        stiffness: 46,
        damping: 4.5,
        gravityScale: 0.8,
        windSensitivity: 0.9,
        maxAngleRad: 0.36,
        widthPx: 20,
        taper: 0.4,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "shag_nape_right",
        label: "Right Shag Tuft",
        engine: "spring_bone",
        socketId: "hair_right_lock",
        localOffsetX: 12,
        localOffsetY: 28,
        segments: 2,
        segmentLengthPx: 18,
        stiffness: 46,
        damping: 4.5,
        gravityScale: 0.8,
        windSensitivity: 0.9,
        maxAngleRad: 0.36,
        widthPx: 20,
        taper: 0.4,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },

  // === HAIR FRONT (Mix-and-Match bangs + Rapier2D side locks!) ===
  {
    partId: "hair_front_soft_part",
    slot: "hair_front",
    displayName: "Soft Side Part & Locks",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#5a3426", secondary: "#7c4c38", accent: "#b67e5e" },
    zOrder: 70,
    renderStyleKey: "soft_part",
    isDefault: true,
    tags: ["natural", "rapier"],
    physicsChains: [
      {
        chainId: "front_lock_left",
        label: "Left Cheek Lock",
        engine: "rapier2d",
        socketId: "hair_left_lock",
        localOffsetX: -6,
        localOffsetY: 10,
        segments: 3,
        segmentLengthPx: 24,
        stiffness: 40,
        damping: 4.2,
        gravityScale: 0.95,
        windSensitivity: 1.0,
        maxAngleRad: 0.42,
        widthPx: 15,
        taper: 0.35,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "front_lock_right",
        label: "Right Cheek Lock",
        engine: "rapier2d",
        socketId: "hair_right_lock",
        localOffsetX: 6,
        localOffsetY: 10,
        segments: 3,
        segmentLengthPx: 24,
        stiffness: 40,
        damping: 4.2,
        gravityScale: 0.95,
        windSensitivity: 1.0,
        maxAngleRad: 0.42,
        widthPx: 15,
        taper: 0.35,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_front_blunt_bangs",
    slot: "hair_front",
    displayName: "Straight Hime Bangs",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#2e2a34", secondary: "#484052", accent: "#716680" },
    zOrder: 70,
    renderStyleKey: "blunt_bangs",
    tags: ["neat", "classic"],
    physicsChains: [
      {
        chainId: "hime_left",
        label: "Left Hime Side",
        engine: "rapier2d",
        socketId: "hair_left_lock",
        localOffsetX: -4,
        localOffsetY: 8,
        segments: 3,
        segmentLengthPx: 26,
        stiffness: 44,
        damping: 4.6,
        gravityScale: 0.9,
        windSensitivity: 0.85,
        maxAngleRad: 0.38,
        widthPx: 16,
        taper: 0.5,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "hime_right",
        label: "Right Hime Side",
        engine: "rapier2d",
        socketId: "hair_right_lock",
        localOffsetX: 4,
        localOffsetY: 8,
        segments: 3,
        segmentLengthPx: 26,
        stiffness: 44,
        damping: 4.6,
        gravityScale: 0.9,
        windSensitivity: 0.85,
        maxAngleRad: 0.38,
        widthPx: 16,
        taper: 0.5,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_front_curtain_2005",
    slot: "hair_front",
    displayName: "2005 Curtain Fringe",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#332a27", secondary: "#52433e", accent: "#7a665f" },
    zOrder: 70,
    renderStyleKey: "curtain_2005",
    tags: ["2005", "unisex"],
    physicsChains: [
      {
        chainId: "curtain_left",
        label: "Left Curtain Lock",
        engine: "spring_bone",
        socketId: "hair_left_lock",
        localOffsetX: 4,
        localOffsetY: 2,
        segments: 2,
        segmentLengthPx: 18,
        stiffness: 50,
        damping: 4.8,
        gravityScale: 0.8,
        windSensitivity: 0.9,
        maxAngleRad: 0.34,
        widthPx: 14,
        taper: 0.35,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
      {
        chainId: "curtain_right",
        label: "Right Curtain Lock",
        engine: "spring_bone",
        socketId: "hair_right_lock",
        localOffsetX: -4,
        localOffsetY: 2,
        segments: 2,
        segmentLengthPx: 18,
        stiffness: 50,
        damping: 4.8,
        gravityScale: 0.8,
        windSensitivity: 0.9,
        maxAngleRad: 0.34,
        widthPx: 14,
        taper: 0.35,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_front_swept_side",
    slot: "hair_front",
    displayName: "Swept Asymmetrical Fringe",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#433028", secondary: "#664a3e", accent: "#9c7360" },
    zOrder: 70,
    renderStyleKey: "swept_side",
    unlockRule: { kind: "min_stat", stat: "appearance", min: 5 },
    tags: ["stylish", "unlockable"],
    physicsChains: [
      {
        chainId: "swept_strand",
        label: "Swept Accent Strand",
        engine: "rapier2d",
        socketId: "hair_right_lock",
        localOffsetX: 4,
        localOffsetY: 6,
        segments: 3,
        segmentLengthPx: 22,
        stiffness: 38,
        damping: 3.8,
        gravityScale: 0.9,
        windSensitivity: 1.15,
        maxAngleRad: 0.45,
        widthPx: 14,
        taper: 0.3,
        colorChannel: "hair",
        renderStyle: "hair_lock",
      },
    ],
  },
  {
    partId: "hair_front_spiky_fringe",
    slot: "hair_front",
    displayName: "Textured Short Fringe",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#292320", secondary: "#423834", accent: "#665852" },
    zOrder: 70,
    renderStyleKey: "spiky_fringe",
    tags: ["short", "energetic"],
    physicsChains: [],
  },

  // === TOPS (Shared across body types!) ===
  {
    partId: "top_cream_turtleneck",
    slot: "top",
    displayName: "Ribbed Cream Turtleneck",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#efe5d5", secondary: "#d7c7ae", accent: "#9c7c5c" },
    zOrder: 30,
    renderStyleKey: "turtleneck",
    isDefault: true,
    tags: ["cozy", "autumn", "unisex"],
    physicsChains: [],
  },
  {
    partId: "top_school_shirt_tie",
    slot: "top",
    displayName: "Alderbrook Prep Shirt & Tie",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#f2f4f8", secondary: "#29415c", accent: "#9c3b3b" },
    zOrder: 30,
    renderStyleKey: "school_shirt_tie",
    tags: ["school", "formal"],
    physicsChains: [],
  },
  {
    partId: "top_striped_tee_2005",
    slot: "top",
    displayName: "2005 Long-Sleeve Raglan",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#e5e2dc", secondary: "#395261", accent: "#c76840" },
    zOrder: 30,
    renderStyleKey: "striped_raglan",
    tags: ["casual", "2005"],
    physicsChains: [],
  },
  {
    partId: "top_henley_charcoal",
    slot: "top",
    displayName: "Waffle Henley Shirt",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#3d444e", secondary: "#2b3038", accent: "#b89f82" },
    zOrder: 30,
    renderStyleKey: "waffle_henley",
    tags: ["casual", "autumn"],
    physicsChains: [],
  },
  {
    partId: "top_apron_barista",
    slot: "top",
    displayName: "Lantern Café Apron & Shirt",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#e8dfd1", secondary: "#3b5244", accent: "#c79a52" },
    zOrder: 30,
    renderStyleKey: "barista_apron",
    tags: ["work", "cafe"],
    physicsChains: [],
  },
  {
    partId: "top_market_vest",
    slot: "top",
    displayName: "Cedar Market Crew Polo",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#2e5c4c", secondary: "#214237", accent: "#e8b44c" },
    zOrder: 30,
    renderStyleKey: "market_polo",
    tags: ["work", "market"],
    physicsChains: [],
  },

  // === OUTERWEAR (Mix-and-Match layers over any Top!) ===
  {
    partId: "outer_none",
    slot: "outerwear",
    displayName: "No Outerwear",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#000000", secondary: "#000000", accent: "#000000" },
    zOrder: 40,
    renderStyleKey: "none",
    tags: ["minimal"],
    physicsChains: [],
  },
  {
    partId: "outer_zip_hoodie_2005",
    slot: "outerwear",
    displayName: "2005 Zip Hoodie",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#33475b", secondary: "#243444", accent: "#e2d8c8" },
    zOrder: 40,
    renderStyleKey: "zip_hoodie",
    isDefault: true,
    tags: ["casual", "2005", "rapier"],
    physicsChains: [
      {
        chainId: "hoodie_drawstring_left",
        label: "Left Drawstring",
        engine: "rapier2d",
        socketId: "neck",
        localOffsetX: -14,
        localOffsetY: 20,
        segments: 3,
        segmentLengthPx: 14,
        stiffness: 26,
        damping: 3.2,
        gravityScale: 1.0,
        windSensitivity: 0.9,
        maxAngleRad: 0.55,
        widthPx: 4,
        taper: 1.0,
        colorChannel: "accent",
        renderStyle: "lanyard_charm",
      },
      {
        chainId: "hoodie_drawstring_right",
        label: "Right Drawstring",
        engine: "rapier2d",
        socketId: "neck",
        localOffsetX: 14,
        localOffsetY: 20,
        segments: 3,
        segmentLengthPx: 14,
        stiffness: 26,
        damping: 3.2,
        gravityScale: 1.0,
        windSensitivity: 0.9,
        maxAngleRad: 0.55,
        widthPx: 4,
        taper: 1.0,
        colorChannel: "accent",
        renderStyle: "lanyard_charm",
      },
    ],
  },
  {
    partId: "outer_autumn_cardigan",
    slot: "outerwear",
    displayName: "Oversized Knit Cardigan",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#7a4d3b", secondary: "#59372a", accent: "#d1a878" },
    zOrder: 40,
    renderStyleKey: "knit_cardigan",
    tags: ["cozy", "autumn"],
    physicsChains: [],
  },
  {
    partId: "outer_varsity_jacket",
    slot: "outerwear",
    displayName: "Alderbrook Varsity Jacket",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#6e2934", secondary: "#ece4d4", accent: "#d9a23b" },
    zOrder: 40,
    renderStyleKey: "varsity_jacket",
    unlockRule: {
      kind: "any",
      conditions: [
        { kind: "min_stat", stat: "appearance", min: 6 },
        { kind: "has_perk", perkId: "perk_varsity_style" },
      ],
    },
    tags: ["school", "athletic", "unlockable"],
    physicsChains: [],
  },
  {
    partId: "outer_school_blazer",
    slot: "outerwear",
    displayName: "Tailored Navy Blazer",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#233047", secondary: "#182133", accent: "#c99b44" },
    zOrder: 40,
    renderStyleKey: "school_blazer",
    tags: ["school", "formal"],
    physicsChains: [],
  },
  {
    partId: "outer_denim_jacket",
    slot: "outerwear",
    displayName: "Washed Denim Jacket",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#43607d", secondary: "#2f465c", accent: "#d49c59" },
    zOrder: 40,
    renderStyleKey: "denim_jacket",
    tags: ["street", "2005"],
    physicsChains: [],
  },

  // === ACCESSORIES: NECK (Universal with Rapier2D physics!) ===
  {
    partId: "acc_neck_none",
    slot: "accessory_neck",
    displayName: "None",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#000000", secondary: "#000000", accent: "#000000" },
    zOrder: 48,
    renderStyleKey: "none",
    isDefault: true,
    tags: [],
    physicsChains: [],
  },
  {
    partId: "acc_neck_plaid_scarf",
    slot: "accessory_neck",
    displayName: "Woven Plaid Scarf",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#8f3434", secondary: "#2f4b44", accent: "#e3c58b" },
    zOrder: 48,
    renderStyleKey: "plaid_scarf",
    tags: ["autumn", "rapier"],
    physicsChains: [
      {
        chainId: "plaid_scarf_tail",
        label: "Scarf Draping Tail",
        engine: "rapier2d",
        socketId: "neck",
        localOffsetX: 28,
        localOffsetY: 22,
        segments: 4,
        segmentLengthPx: 26,
        stiffness: 22,
        damping: 3.1,
        gravityScale: 1.1,
        windSensitivity: 1.35,
        maxAngleRad: 0.62,
        widthPx: 30,
        taper: 0.85,
        colorChannel: "primary",
        renderStyle: "scarf_tail",
      },
    ],
  },
  {
    partId: "acc_neck_headphones",
    slot: "accessory_neck",
    displayName: "2005 Silver Neck Headphones",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#c8ced6", secondary: "#2a2e36", accent: "#e88b3a" },
    zOrder: 48,
    renderStyleKey: "neck_headphones",
    tags: ["2005", "music"],
    physicsChains: [],
  },
  {
    partId: "acc_neck_lanyard",
    slot: "accessory_neck",
    displayName: "Student ID Lanyard",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#29466e", secondary: "#f0ece1", accent: "#d99838" },
    zOrder: 48,
    renderStyleKey: "student_lanyard",
    tags: ["school", "rapier"],
    physicsChains: [
      {
        chainId: "lanyard_badge",
        label: "Swinging ID Badge",
        engine: "rapier2d",
        socketId: "neck",
        localOffsetX: 0,
        localOffsetY: 56,
        segments: 3,
        segmentLengthPx: 18,
        stiffness: 30,
        damping: 2.6,
        gravityScale: 1.2,
        windSensitivity: 0.95,
        maxAngleRad: 0.55,
        widthPx: 22,
        taper: 1.0,
        colorChannel: "secondary",
        renderStyle: "lanyard_charm",
      },
    ],
  },

  // === ACCESSORIES: HEAD (Universal with Rapier2D physics!) ===
  {
    partId: "acc_head_none",
    slot: "accessory_head",
    displayName: "None",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#000000", secondary: "#000000", accent: "#000000" },
    zOrder: 80,
    renderStyleKey: "none",
    isDefault: true,
    tags: [],
    physicsChains: [],
  },
  {
    partId: "acc_head_brass_hairpin",
    slot: "accessory_head",
    displayName: "Brass Leaf Hairpin",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#d9a94e", secondary: "#f6df98", accent: "#8c6123" },
    zOrder: 80,
    renderStyleKey: "brass_hairpin",
    tags: ["delicate", "spring"],
    physicsChains: [
      {
        chainId: "hairpin_glint_chain",
        label: "Brass Pin Glint",
        engine: "spring_bone",
        socketId: "accessory_head",
        localOffsetX: 0,
        localOffsetY: 0,
        segments: 2,
        segmentLengthPx: 8,
        stiffness: 64,
        damping: 3.4,
        gravityScale: 0.5,
        windSensitivity: 0.5,
        maxAngleRad: 0.25,
        widthPx: 12,
        taper: 0.6,
        colorChannel: "accent",
        renderStyle: "hairpin_glint",
      },
    ],
  },
  {
    partId: "acc_head_ribbon_bow",
    slot: "accessory_head",
    displayName: "Velvet Ribbon Bow",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#9c3543", secondary: "#6b202b", accent: "#f0d2b8" },
    zOrder: 80,
    renderStyleKey: "ribbon_bow",
    tags: ["ribbon", "rapier"],
    physicsChains: [
      {
        chainId: "ribbon_tail_left",
        label: "Left Ribbon Tail",
        engine: "rapier2d",
        socketId: "accessory_head",
        localOffsetX: -4,
        localOffsetY: 8,
        segments: 3,
        segmentLengthPx: 18,
        stiffness: 20,
        damping: 2.5,
        gravityScale: 0.9,
        windSensitivity: 1.5,
        maxAngleRad: 0.78,
        widthPx: 10,
        taper: 0.85,
        colorChannel: "primary",
        renderStyle: "ribbon_tail",
      },
      {
        chainId: "ribbon_tail_right",
        label: "Right Ribbon Tail",
        engine: "rapier2d",
        socketId: "accessory_head",
        localOffsetX: 8,
        localOffsetY: 8,
        segments: 3,
        segmentLengthPx: 18,
        stiffness: 20,
        damping: 2.5,
        gravityScale: 0.9,
        windSensitivity: 1.5,
        maxAngleRad: 0.78,
        widthPx: 10,
        taper: 0.85,
        colorChannel: "primary",
        renderStyle: "ribbon_tail",
      },
    ],
  },
  {
    partId: "acc_head_knit_beanie",
    slot: "accessory_head",
    displayName: "Slouchy Autumn Beanie",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#495446", secondary: "#353d33", accent: "#c79e65" },
    zOrder: 80,
    renderStyleKey: "knit_beanie",
    tags: ["autumn", "cozy", "unisex"],
    physicsChains: [],
  },

  // === ACCESSORIES: FACE ===
  {
    partId: "acc_face_none",
    slot: "accessory_face",
    displayName: "None",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#000000", secondary: "#000000", accent: "#000000" },
    zOrder: 76,
    renderStyleKey: "none",
    isDefault: true,
    tags: [],
    physicsChains: [],
  },
  {
    partId: "acc_face_wire_glasses",
    slot: "accessory_face",
    displayName: "Wire-Rim Glasses",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#b59d74", secondary: "#d8eef8", accent: "#4d4336" },
    zOrder: 76,
    renderStyleKey: "wire_glasses",
    unlockRule: { kind: "min_stat", stat: "intellect", min: 5 },
    tags: ["study", "unlockable"],
    physicsChains: [],
  },
  {
    partId: "acc_face_thick_frames",
    slot: "accessory_face",
    displayName: "2005 Tortoise Frames",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#3a2920", secondary: "#e4f2f8", accent: "#8c613e" },
    zOrder: 76,
    renderStyleKey: "thick_frames",
    tags: ["2005", "indie"],
    physicsChains: [],
  },
  {
    partId: "acc_face_cheek_bandaid",
    slot: "accessory_face",
    displayName: "Cheek Bandage",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#eedac2", secondary: "#d4b796", accent: "#fff5e8" },
    zOrder: 76,
    renderStyleKey: "cheek_bandaid",
    tags: ["casual", "spirited"],
    physicsChains: [],
  },

  // === PORTRAIT FRAMES ===
  {
    partId: "frame_standard_polaroid",
    slot: "portrait_frame",
    displayName: "Standard Polaroid",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#f2ece1", secondary: "#2a2320", accent: "#d99848" },
    zOrder: 95,
    renderStyleKey: "standard",
    isDefault: true,
    tags: [],
    physicsChains: [],
  },
  {
    partId: "frame_amber_spotlight",
    slot: "portrait_frame",
    displayName: "Lantern Amber Frame",
    compatibleBodyTypes: ["all"],
    defaultColors: { primary: "#f5e3c4", secondary: "#472c1e", accent: "#f2a649" },
    zOrder: 95,
    renderStyleKey: "spotlight",
    unlockRule: { kind: "min_stat", stat: "charm", min: 6 },
    tags: ["unlockable"],
    physicsChains: [],
  },
];

export const INITIAL_WARDROBE_PARTS: readonly WardrobePartDefinition[] =
  attachSemiStylizedRigBindings(RAW_INITIAL_WARDROBE_PARTS);

export function isPartCompatibleWithBodyType(
  part: WardrobePartDefinition,
  bodyTypeId: string,
): boolean {
  return (
    part.compatibleBodyTypes.includes("all") ||
    part.compatibleBodyTypes.includes(bodyTypeId)
  );
}

export function listCompatiblePartsForSlot(
  parts: readonly WardrobePartDefinition[],
  slot: WardrobeSlot,
  bodyTypeId: string,
): readonly WardrobePartDefinition[] {
  return parts.filter(
    (part) => part.slot === slot && isPartCompatibleWithBodyType(part, bodyTypeId),
  );
}

export function getDefaultModularWardrobe(
  parts: readonly WardrobePartDefinition[] = INITIAL_WARDROBE_PARTS,
  bodyTypeId = "body_andro_slim",
): ModularWardrobeLoadout {
  const pick = (slot: WardrobeSlot): string => {
    const candidates = listCompatiblePartsForSlot(parts, slot, bodyTypeId);
    return (
      candidates.find((c) => c.isDefault)?.partId ?? candidates[0]?.partId ?? ""
    );
  };
  return {
    hair_back: pick("hair_back"),
    hair_front: pick("hair_front"),
    top: pick("top"),
    outerwear: pick("outerwear"),
    accessory_head: pick("accessory_head"),
    accessory_neck: pick("accessory_neck"),
    accessory_face: pick("accessory_face"),
    portrait_frame: pick("portrait_frame"),
  };
}

/**
 * Computes proportional visual height scale relative to a 170 cm VN camera baseline
 * (inspired by mygal-better's real heightCm staging ratio).
 */
export function computeHeightScaleRatio(heightCm: number): number {
  const clamped = Math.max(145, Math.min(200, heightCm));
  return Number((0.86 + ((clamped - 145) / 55) * 0.24).toFixed(4));
}

export function resolveCharacterVisualState(params: {
  readonly character: LivingCharacterDefinition;
  readonly bodyTypes: readonly BodyTypeDefinition[];
  readonly wardrobeParts: readonly WardrobePartDefinition[];
  readonly poseOverride?: CharacterPose;
  readonly expressionOverride?: CharacterExpression;
  readonly facetOverride?: CharacterFacet;
  readonly wardrobeOverride?: ModularWardrobeLoadout;
  readonly visualDnaOverride?: CharacterVisualDna;
}): ResolvedCharacterVisualState {
  const dna = params.visualDnaOverride ?? params.character.visualDna;
  const bodyType =
    params.bodyTypes.find((b) => b.bodyTypeId === dna.bodyTypeId) ??
    params.bodyTypes[0] ??
    INITIAL_BODY_TYPES[0];

  const wardrobe = params.wardrobeOverride ?? params.character.activeWardrobe;
  const partMap = new Map(params.wardrobeParts.map((p) => [p.partId, p]));

  const requestedSlotIds: readonly [WardrobeSlot, string][] = [
    ["hair_back", wardrobe.hair_back],
    ["hair_front", wardrobe.hair_front],
    ["top", wardrobe.top],
    ["outerwear", wardrobe.outerwear],
    ["accessory_neck", wardrobe.accessory_neck],
    ["accessory_face", wardrobe.accessory_face],
    ["accessory_head", wardrobe.accessory_head],
    ["portrait_frame", wardrobe.portrait_frame],
  ];

  const resolvedParts: WardrobePartDefinition[] = [];
  const activePhysicsChains: CharacterPhysicsChainDef[] = [];
  const wardrobeDescription: string[] = [];

  for (const [slot, partId] of requestedSlotIds) {
    let candidate = partMap.get(partId);
    if (!candidate || !isPartCompatibleWithBodyType(candidate, bodyType.bodyTypeId)) {
      const fallback = listCompatiblePartsForSlot(
        params.wardrobeParts,
        slot,
        bodyType.bodyTypeId,
      );
      candidate = fallback.find((p) => p.isDefault) ?? fallback[0];
    }
    if (!candidate) continue;
    resolvedParts.push(candidate);
    if (candidate.renderStyleKey !== "none" && slot !== "portrait_frame") {
      wardrobeDescription.push(candidate.displayName);
    }
    if (candidate.physicsChains.length > 0) {
      activePhysicsChains.push(...candidate.physicsChains);
    }
  }

  resolvedParts.sort((a, b) => a.zOrder - b.zOrder);

  const pose = params.poseOverride ?? params.character.defaultPose;
  const expression = params.expressionOverride ?? params.character.defaultExpression;
  const facet = params.facetOverride ?? params.character.activeFacet;
  const plateOverrideKey = `${pose}_${expression}`;
  const plateOverrideUrl =
    dna.portraitPlateOverrides?.[plateOverrideKey] ??
    dna.portraitPlateOverrides?.[expression] ??
    dna.portraitPlateOverrides?.["default"] ??
    null;

  const spriteSheet = resolveBespokeSpriteSheet(
    params.character.characterId,
    dna.spriteSheet,
  );
  const physicsBounds = resolveCharacterPhysicsBounds(
    params.character.characterId,
    dna.physicsBounds,
  );

  return {
    characterId: params.character.characterId,
    displayName: params.character.displayName,
    bodyType,
    visualDna: dna,
    wardrobe,
    resolvedParts,
    activePhysicsChains,
    pose,
    expression,
    facet,
    heightScale: computeHeightScaleRatio(dna.heightCm),
    wardrobeDescription,
    plateOverrideKey,
    plateOverrideUrl,
    spriteSheet,
    animatedMedia: dna.animatedMedia ?? null,
    physicsBounds,
  };
}

/**
 * Maps legacy 4-slot CharacterAppearance into a compatible ModularWardrobeLoadout
 * so existing saves and tests interoperate smoothly.
 */
export function mapLegacyAppearanceToModular(
  legacy: {
    readonly hairstyle: string;
    readonly outfit: string;
    readonly accessory: string;
    readonly portrait_frame: string;
  },
  base: ModularWardrobeLoadout = getDefaultModularWardrobe(),
): ModularWardrobeLoadout {
  const hairBack =
    legacy.hairstyle === "opt_hair_styled_waves"
      ? "hair_back_wavy_long"
      : base.hair_back || "hair_back_messy_shag";
  const hairFront =
    legacy.hairstyle === "opt_hair_styled_waves"
      ? "hair_front_swept_side"
      : base.hair_front || "hair_front_curtain_2005";
  const outerwear =
    legacy.outfit === "opt_outfit_varsity_jacket"
      ? "outer_varsity_jacket"
      : legacy.outfit === "opt_outfit_hoodie_2005"
        ? "outer_zip_hoodie_2005"
        : base.outerwear;
  const accNeck =
    legacy.accessory === "opt_acc_headphones_neck"
      ? "acc_neck_headphones"
      : base.accessory_neck;
  const accFace =
    legacy.accessory === "opt_acc_retro_glasses"
      ? "acc_face_wire_glasses"
      : base.accessory_face;
  const frame =
    legacy.portrait_frame === "opt_frame_spotlight"
      ? "frame_amber_spotlight"
      : "frame_standard_polaroid";

  return {
    ...base,
    hair_back: hairBack,
    hair_front: hairFront,
    outerwear,
    accessory_neck: accNeck,
    accessory_face: accFace,
    portrait_frame: frame,
  };
}
