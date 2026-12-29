import accFaceThickFramesPng from "../../assets/characters/semi_stylized/acc_face_thick_frames.png";
import accFaceWireGlassesPng from "../../assets/characters/semi_stylized/acc_face_wire_glasses.png";
import accHeadKnitBeaniePng from "../../assets/characters/semi_stylized/acc_head_knit_beanie.png";
import accHeadRibbonBowPng from "../../assets/characters/semi_stylized/acc_head_ribbon_bow.png";
import accHeadRibbonKnotPng from "../../assets/characters/semi_stylized/acc_head_ribbon_knot.png";
import accNeckHeadphonesPng from "../../assets/characters/semi_stylized/acc_neck_headphones.png";
import accNeckPendantNecklacePng from "../../assets/characters/semi_stylized/acc_neck_pendant_necklace.png";
import accNeckPlaidScarfCollarPng from "../../assets/characters/semi_stylized/acc_neck_plaid_scarf_collar.png";
import baseFemWaistupPng from "../../assets/characters/semi_stylized/base_fem_waistup.png";
import baseMascWaistupPng from "../../assets/characters/semi_stylized/base_masc_waistup.png";
import eyesBlinkPng from "../../assets/characters/semi_stylized/eyes_blink.png";
import eyesFocusedPng from "../../assets/characters/semi_stylized/eyes_focused.png";
import eyesHappyPng from "../../assets/characters/semi_stylized/eyes_happy.png";
import eyesShyPng from "../../assets/characters/semi_stylized/eyes_shy.png";
import eyesSmilePng from "../../assets/characters/semi_stylized/eyes_smile.png";
import eyesSmugPng from "../../assets/characters/semi_stylized/eyes_smug.png";
import eyesSurprisedPng from "../../assets/characters/semi_stylized/eyes_surprised.png";
import eyesTiredPng from "../../assets/characters/semi_stylized/eyes_tired.png";
import hairBackBobNeatPng from "../../assets/characters/semi_stylized/hair_back_bob_neat.png";
import hairBackHighPonytailPng from "../../assets/characters/semi_stylized/hair_back_high_ponytail.png";
import hairBackMessyShagPng from "../../assets/characters/semi_stylized/hair_back_messy_shag.png";
import hairBackWavyLongPng from "../../assets/characters/semi_stylized/hair_back_wavy_long.png";
import hairFrontBluntBangsPng from "../../assets/characters/semi_stylized/hair_front_blunt_bangs.png";
import hairFrontCurtain2005Png from "../../assets/characters/semi_stylized/hair_front_curtain_2005.png";
import hairFrontSoftPartPng from "../../assets/characters/semi_stylized/hair_front_soft_part.png";
import meshHairLockLeftPng from "../../assets/characters/semi_stylized/mesh_hair_lock_left.png";
import meshHairLockRightPng from "../../assets/characters/semi_stylized/mesh_hair_lock_right.png";
import meshPlaidScarfTailPng from "../../assets/characters/semi_stylized/mesh_plaid_scarf_tail.png";
import meshPonytailPlumePng from "../../assets/characters/semi_stylized/mesh_ponytail_plume.png";
import meshRibbonTailPng from "../../assets/characters/semi_stylized/mesh_ribbon_tail.png";
import mouthHappyOpenPng from "../../assets/characters/semi_stylized/mouth_happy_open.png";
import mouthSmilePng from "../../assets/characters/semi_stylized/mouth_smile.png";
import mouthSmugPng from "../../assets/characters/semi_stylized/mouth_smug.png";
import mouthSurprisedOPng from "../../assets/characters/semi_stylized/mouth_surprised_o.png";
import outerAutumnCardiganPng from "../../assets/characters/semi_stylized/outer_autumn_cardigan.png";
import outerSchoolBlazerPng from "../../assets/characters/semi_stylized/outer_school_blazer.png";
import outerVarsityJacketPng from "../../assets/characters/semi_stylized/outer_varsity_jacket.png";
import outerZipHoodie2005Png from "../../assets/characters/semi_stylized/outer_zip_hoodie_2005.png";
import topApronBaristaPng from "../../assets/characters/semi_stylized/top_apron_barista.png";
import topCreamTurtleneckPng from "../../assets/characters/semi_stylized/top_cream_turtleneck.png";
import topSchoolShirtTiePng from "../../assets/characters/semi_stylized/top_school_shirt_tie.png";
import topStripedTee2005Png from "../../assets/characters/semi_stylized/top_striped_tee_2005.png";

export type SemiStylizedAssetCategory =
  | "mannequin"
  | "hair_back"
  | "hair_front"
  | "mesh_strip"
  | "top"
  | "outerwear"
  | "face_eyes"
  | "face_mouth"
  | "accessory";

export interface SemiStylizedAssetEntry {
  readonly assetKey: string;
  readonly label: string;
  readonly category: SemiStylizedAssetCategory;
  readonly url: string;
}

export const SEMI_STYLIZED_ASSET_CATALOG: readonly SemiStylizedAssetEntry[] = [
  // Master Base Mannequins (Waist-Up)
  { assetKey: "base_fem_waistup", label: "Fem Waist-Up Mannequin", category: "mannequin", url: baseFemWaistupPng },
  { assetKey: "base_masc_waistup", label: "Masc Waist-Up Mannequin", category: "mannequin", url: baseMascWaistupPng },

  // Back Hair
  { assetKey: "hair_back_wavy_long", label: "Long Wavy Back Hair", category: "hair_back", url: hairBackWavyLongPng },
  { assetKey: "hair_back_bob_neat", label: "Chin-Length Bob Back", category: "hair_back", url: hairBackBobNeatPng },
  { assetKey: "hair_back_high_ponytail", label: "High Ponytail Crown", category: "hair_back", url: hairBackHighPonytailPng },
  { assetKey: "hair_back_messy_shag", label: "2005 Indie Shag Back", category: "hair_back", url: hairBackMessyShagPng },

  // Front Hair / Bangs
  { assetKey: "hair_front_soft_part", label: "Soft Side-Part Bangs", category: "hair_front", url: hairFrontSoftPartPng },
  { assetKey: "hair_front_blunt_bangs", label: "Blunt Hime Bangs", category: "hair_front", url: hairFrontBluntBangsPng },
  { assetKey: "hair_front_curtain_2005", label: "2005 Curtain Fringe", category: "hair_front", url: hairFrontCurtain2005Png },

  // Physics-Deformable 2D Mesh Strips
  { assetKey: "mesh_hair_lock_left", label: "Left Wavy Hair Lock Strip", category: "mesh_strip", url: meshHairLockLeftPng },
  { assetKey: "mesh_hair_lock_right", label: "Right Wavy Hair Lock Strip", category: "mesh_strip", url: meshHairLockRightPng },
  { assetKey: "mesh_ponytail_plume", label: "High Ponytail Plume Strip", category: "mesh_strip", url: meshPonytailPlumePng },
  { assetKey: "mesh_plaid_scarf_tail", label: "Plaid Scarf Tail Strip", category: "mesh_strip", url: meshPlaidScarfTailPng },
  { assetKey: "mesh_ribbon_tail", label: "Velvet Ribbon Tail Strip", category: "mesh_strip", url: meshRibbonTailPng },

  // Inner Tops
  { assetKey: "top_cream_turtleneck", label: "Ribbed Cream Turtleneck", category: "top", url: topCreamTurtleneckPng },
  { assetKey: "top_school_shirt_tie", label: "Prep Shirt & Tie", category: "top", url: topSchoolShirtTiePng },
  { assetKey: "top_striped_tee_2005", label: "2005 Striped Raglan", category: "top", url: topStripedTee2005Png },
  { assetKey: "top_apron_barista", label: "Lantern Café Barista Apron", category: "top", url: topApronBaristaPng },

  // Outerwear
  { assetKey: "outer_zip_hoodie_2005", label: "2005 Striped Zip Hoodie", category: "outerwear", url: outerZipHoodie2005Png },
  { assetKey: "outer_autumn_cardigan", label: "Oversized Knit Cardigan", category: "outerwear", url: outerAutumnCardiganPng },
  { assetKey: "outer_varsity_jacket", label: "Alderbrook Varsity Jacket", category: "outerwear", url: outerVarsityJacketPng },
  { assetKey: "outer_school_blazer", label: "Tailored Navy Blazer", category: "outerwear", url: outerSchoolBlazerPng },

  // Accessories
  { assetKey: "acc_neck_plaid_scarf_collar", label: "Chunky Plaid Scarf Collar", category: "accessory", url: accNeckPlaidScarfCollarPng },
  { assetKey: "acc_neck_headphones", label: "2005 Silver Neck Headphones", category: "accessory", url: accNeckHeadphonesPng },
  { assetKey: "acc_neck_pendant_necklace", label: "Layered Star & Pearl Pendant", category: "accessory", url: accNeckPendantNecklacePng },
  { assetKey: "acc_face_wire_glasses", label: "Gold Wire-Rim Glasses", category: "accessory", url: accFaceWireGlassesPng },
  { assetKey: "acc_face_thick_frames", label: "2005 Tortoise Frames", category: "accessory", url: accFaceThickFramesPng },
  { assetKey: "acc_head_ribbon_bow", label: "Velvet Ribbon Bow (Full)", category: "accessory", url: accHeadRibbonBowPng },
  { assetKey: "acc_head_ribbon_knot", label: "Velvet Ribbon Knot", category: "accessory", url: accHeadRibbonKnotPng },
  { assetKey: "acc_head_knit_beanie", label: "Slouchy Autumn Knit Beanie", category: "accessory", url: accHeadKnitBeaniePng },

  // Facial Expressions (Eyes)
  { assetKey: "eyes_smile", label: "Warm Smiling Eyes", category: "face_eyes", url: eyesSmilePng },
  { assetKey: "eyes_happy", label: "Happy Laughing Crescent Eyes", category: "face_eyes", url: eyesHappyPng },
  { assetKey: "eyes_focused", label: "Focused Sharp Eyes", category: "face_eyes", url: eyesFocusedPng },
  { assetKey: "eyes_surprised", label: "Wide Surprised Eyes", category: "face_eyes", url: eyesSurprisedPng },
  { assetKey: "eyes_tired", label: "Tired Half-Lidded Eyes", category: "face_eyes", url: eyesTiredPng },
  { assetKey: "eyes_shy", label: "Shy Averted Eyes", category: "face_eyes", url: eyesShyPng },
  { assetKey: "eyes_blink", label: "Closed Blinking Lashes", category: "face_eyes", url: eyesBlinkPng },
  { assetKey: "eyes_smug", label: "Smug Tilted Eyes", category: "face_eyes", url: eyesSmugPng },

  // Facial Expressions (Mouth Visemes)
  { assetKey: "mouth_smile", label: "Warm Smile Lips", category: "face_mouth", url: mouthSmilePng },
  { assetKey: "mouth_happy_open", label: "Happy Open Laughing Mouth", category: "face_mouth", url: mouthHappyOpenPng },
  { assetKey: "mouth_surprised_o", label: "Surprised / Talk O Mouth", category: "face_mouth", url: mouthSurprisedOPng },
  { assetKey: "mouth_smug", label: "Wry Smirk Lips", category: "face_mouth", url: mouthSmugPng },
];

const ASSET_BY_KEY = new Map<string, SemiStylizedAssetEntry>(
  SEMI_STYLIZED_ASSET_CATALOG.map((entry) => [entry.assetKey, entry]),
);

export function resolveSemiStylizedAssetUrl(
  assetKey: string | null | undefined,
): string | null {
  if (!assetKey) return null;
  return ASSET_BY_KEY.get(assetKey)?.url ?? null;
}

export function listSemiStylizedAssetsByCategory(
  categories: readonly SemiStylizedAssetCategory[],
): readonly SemiStylizedAssetEntry[] {
  const set = new Set(categories);
  return SEMI_STYLIZED_ASSET_CATALOG.filter((e) => set.has(e.category));
}
