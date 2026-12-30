import {
  BESPOKE_SPRITESHEET_BY_CHARACTER_ID,
  PHYSICS_BOUNDS_BY_CHARACTER_ID,
  PROTAGONIST_FEM_SPRITESHEET,
} from "./bespokeSpritesheetDefaults";
import type {
  CharacterBibleProfile,
  CharacterExpression,
  CharacterOutfitPreset,
  CharacterPose,
  CharacterVisualDna,
  LivingCharacterDefinition,
  ModularWardrobeLoadout,
  ProtagonistBasePresetId,
} from "./contracts";
import { PROTAGONIST_CHARACTER_ID } from "./initialCharacterCatalog";

/**
 * Personality-First Canonical Character Bible for Alderbrook (October 2005).
 * Every character's clothing, color palette, posture, expressions, and art prompts
 * are anchored to their deep temperament and narrative role (D-001, D-005, D-018).
 */

export interface ProtagonistBasePreset {
  readonly presetId: ProtagonistBasePresetId;
  readonly label: string;
  readonly subtitle: string;
  readonly defaultPose: CharacterPose;
  readonly defaultExpression: CharacterExpression;
  readonly visualDna: CharacterVisualDna;
  readonly activeWardrobe: ModularWardrobeLoadout;
  readonly outfitPresets: readonly CharacterOutfitPreset[];
  readonly bible: CharacterBibleProfile;
}

export const PROTAGONIST_BASE_PRESETS: Readonly<
  Record<ProtagonistBasePresetId, ProtagonistBasePreset>
> = {
  protagonist_masc: {
    presetId: "protagonist_masc",
    label: "Male Senior",
    subtitle: "Room 206 · Layered 2005 Indie Hoodie",
    defaultPose: "relaxed",
    defaultExpression: "neutral",
    visualDna: {
      bodyTypeId: "body_masc_lean",
      heightCm: 178,
      widthScale: 1.0,
      skinToneHex: "#eac2a2",
      eyeColorHex: "#49657d",
      hairColorHex: "#312622",
      hairHighlightHex: "#59453e",
      blushTintHex: "#de8a82",
      observableTraits: [
        "tousled dark 2005 curtain shag",
        "layered charcoal zip hoodie over striped tee",
        "silver studio headphones around neck",
      ],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID[PROTAGONIST_CHARACTER_ID],
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID[PROTAGONIST_CHARACTER_ID],
    },
    activeWardrobe: {
      hair_back: "hair_back_messy_shag",
      hair_front: "hair_front_curtain_2005",
      top: "top_striped_tee_2005",
      outerwear: "outer_zip_hoodie_2005",
      accessory_head: "acc_head_none",
      accessory_neck: "acc_neck_headphones",
      accessory_face: "acc_face_none",
      portrait_frame: "frame_standard_polaroid",
    },
    outfitPresets: [
      {
        presetId: "preset_casual",
        label: "Everyday 2005 Hoodie",
        wardrobe: {
          hair_back: "hair_back_messy_shag",
          hair_front: "hair_front_curtain_2005",
          top: "top_striped_tee_2005",
          outerwear: "outer_zip_hoodie_2005",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_headphones",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
      {
        presetId: "preset_school",
        label: "Alderbrook Prep",
        wardrobe: {
          hair_back: "hair_back_messy_shag",
          hair_front: "hair_front_curtain_2005",
          top: "top_school_shirt_tie",
          outerwear: "outer_school_blazer",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_lanyard",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
    ],
    bible: {
      heritage: "Cross-cultural small-town American senior",
      archetype: "Independent Room 206 Senior (Male)",
      townPillar: "neighborhood",
      romanceable: false,
      romanceVibe: "Grounded listener who earns trust across every circle in Alderbrook",
      personalityCore:
        "Self-reliant, observant, quietly resilient high-school senior living solo in Cedarway Motel Room 206 while juggling exams, counter shifts, and late-night dial-up friendships.",
      postureAndBodyLanguage:
        "Relaxed open shoulders, steady attentive eye contact, hands casually resting at pockets or adjusting headphone cord.",
      signatureStyle2005:
        "Charcoal-olive 2005 indie zip hoodie layered over vintage striped tee, silver neck headphones, worn backpack.",
      keyExpressions: ["neutral", "smile", "thoughtful", "focused", "surprised", "tired"],
      speechCadence: "Warm, reflective, unhurried in person; wry and honest on late-night IM.",
      imHandle: "room206_senior",
      recommendedChromaKeyHex: "#FF00FF",
      chromaKeyReason: "Neon Magenta avoids any edge spill against muted olive-charcoal hoodies.",
    },
  },
  protagonist_fem: {
    presetId: "protagonist_fem",
    label: "Female Senior",
    subtitle: "Room 206 · 2005 Olive-Grey Hoodie & Bootcut Jeans",
    defaultPose: "relaxed",
    defaultExpression: "smile",
    visualDna: {
      bodyTypeId: "body_fem_avg",
      heightCm: 166,
      widthScale: 0.98,
      skinToneHex: "#efc8ad",
      eyeColorHex: "#5b7783",
      hairColorHex: "#c29b59",
      hairHighlightHex: "#e2c483",
      blushTintHex: "#e38c84",
      observableTraits: [
        "layered choppy 2005 honey-blonde shag with antique-silver butterfly clips",
        "faded olive-grey cotton zip hoodie over dark moss-green tank top",
        "delicate silver star pendant necklace and vintage bootcut jeans with studded leather belt",
      ],
      renderMode: "bespoke_spritesheet",
      spriteSheet: PROTAGONIST_FEM_SPRITESHEET,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID[PROTAGONIST_CHARACTER_ID],
    },
    activeWardrobe: {
      hair_back: "hair_back_wavy_long",
      hair_front: "hair_front_soft_part",
      top: "top_cream_turtleneck",
      outerwear: "outer_zip_hoodie_2005",
      accessory_head: "acc_head_brass_hairpin",
      accessory_neck: "acc_neck_none",
      accessory_face: "acc_face_none",
      portrait_frame: "frame_standard_polaroid",
    },
    outfitPresets: [
      {
        presetId: "preset_casual",
        label: "Room 206 Indie Hoodie",
        wardrobe: {
          hair_back: "hair_back_wavy_long",
          hair_front: "hair_front_soft_part",
          top: "top_cream_turtleneck",
          outerwear: "outer_zip_hoodie_2005",
          accessory_head: "acc_head_brass_hairpin",
          accessory_neck: "acc_neck_none",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
      {
        presetId: "preset_school",
        label: "Alderbrook Prep",
        wardrobe: {
          hair_back: "hair_back_wavy_long",
          hair_front: "hair_front_soft_part",
          top: "top_school_shirt_tie",
          outerwear: "outer_school_blazer",
          accessory_head: "acc_head_brass_hairpin",
          accessory_neck: "acc_neck_lanyard",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
    ],
    bible: {
      heritage: "Cross-cultural small-town American senior",
      archetype: "Independent Room 206 Senior (Female)",
      townPillar: "neighborhood",
      romanceable: false,
      romanceVibe: "Approachable, radiant listener who draws out everyone's real self",
      personalityCore:
        "Warm-hearted, resourceful, quietly determined high-school senior making Cedarway Motel Room 206 feel like home while balancing midterms, shifts, and midnight Away Messenger talks.",
      postureAndBodyLanguage:
        "Natural gentle shoulder lean, expressive soft blue-hazel eyes, relaxed idle stance with one thumb casually resting near her jeans pocket.",
      signatureStyle2005:
        "Open faded olive-grey cotton zip-up hoodie layered over a fitted dark moss-green tank top and sage-grey undershirt neckline, delicate silver star pendant necklace, beaded wrist bracelet, vintage 2005 medium-wash low-rise bootcut blue jeans with worn studded leather belt, worn off-white and grey skate sneakers, and tiny antique-silver butterfly hair clips in layered honey-blonde hair.",
      keyExpressions: ["neutral", "smile", "happy", "shy", "thoughtful", "surprised"],
      speechCadence: "Sincere, observant, softly witty in person and affectionate on late-night IM.",
      imHandle: "room206_senior",
      recommendedChromaKeyHex: "#FF00FF",
      chromaKeyReason: "Neon Magenta keeps olive-grey hoodie and moss-green tank crisp with zero green spill.",
    },
  },
};

export const CHARACTER_BIBLE_BY_ID: Readonly<Record<string, CharacterBibleProfile>> = {
  [PROTAGONIST_CHARACTER_ID]: PROTAGONIST_BASE_PRESETS.protagonist_masc.bible,
  npc_lena: {
    heritage: "Mediterranean & European-mixed",
    archetype: "The Warm Window-Seat Painter",
    townPillar: "cafe",
    romanceable: true,
    romanceVibe:
      "Slow-burn cozy intimacy — falls for someone who slows down, shares quiet tea, and truly notices her sketches.",
    personalityCore:
      "Deeply observant, tender, slightly shy when singled out, romantic about small autumn details like rain smears on warm café glass.",
    postureAndBodyLanguage:
      "Soft head tilt, worn brown leather sketchbook held close to her chest, gentle relaxed shoulders that invite quiet conversation.",
    signatureStyle2005:
      "Oversized cinnamon-rust cable-knit cardigan layered over a cream ribbed turtleneck, woven plaid autumn scarf, dark brown corduroy skirt, charcoal tights, cognac lace-up boots, brass leaf hairpin in wavy chestnut hair.",
    keyExpressions: ["neutral", "smile", "happy", "shy", "thoughtful", "surprised", "tired"],
    speechCadence: "Soft, sensory, unhurried sentences full of color and weather imagery.",
    imHandle: "sketchbook_nora",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Warm rust, cream, and chestnut tones separate cleanly from pure chroma green.",
  },
  npc_classmate_a: {
    heritage: "East Asian (Korean-American)",
    archetype: "The Sharp Honor-Roll Strategist",
    townPillar: "school",
    romanceable: true,
    romanceVibe:
      "Academic rival-to-confidante — earns closeness through late library sessions, shared bus waits, and disarming genuine praise.",
    personalityCore:
      "Hyper-disciplined, secretly perfectionist, dryly witty, fiercely loyal once respect is earned; hides a quiet love for midnight indie radio.",
    postureAndBodyLanguage:
      "Composed upright posture, arms lightly folded or adjusting thin wire-rim glasses while appraising your study notes.",
    signatureStyle2005:
      "Tailored navy Alderbrook High blazer over crisp white shirt, striped tie, pleated dark skirt, opaque tights, and polished leather loafers by day; sleek dark zip hoodie at the 4:15 bus stop.",
    keyExpressions: ["focused", "neutral", "smile", "shy", "annoyed", "surprised", "smug"],
    speechCadence: "Crisp, precise, lightly teasing when she secretly wants you to succeed.",
    imHandle: "mara_outline",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Navy blazer, charcoal bob, and cool slate palette key cleanly against chroma green.",
  },
  npc_clerk_a: {
    heritage: "Afro-Latino / Caribbean-mixed",
    archetype: "The Easygoing Neighborhood Anchor",
    townPillar: "neighborhood",
    romanceable: true,
    romanceVibe:
      "Safe-harbor banter — effortless counter chemistry that deepens into surprisingly tender late-evening sincerity.",
    personalityCore:
      "Grounded, dry-humored, dependable 19-year-old community college sound-engineering student running Cedar Corner Market shifts with zero pretension.",
    postureAndBodyLanguage:
      "Open relaxed shoulders, grounded natural idle stance with thumb lightly hooked at pocket, warm dimpled half-smile that puts tired neighbors instantly at ease.",
    signatureStyle2005:
      "Olive-slate canvas market utility vest over fitted charcoal waffle-knit henley, soft charcoal knit beanie, relaxed dark jeans, and worn dark work sneakers on shift; vintage washed denim jacket off-duty.",
    keyExpressions: ["smile", "happy", "neutral", "focused", "surprised", "tired"],
    speechCadence: "Unrushed, warm, playfully dry with practical small-town wisdom.",
    imHandle: "sam_counter",
    recommendedChromaKeyHex: "#FF00FF",
    chromaKeyReason: "Neon Magenta avoids any edge spill with Sam's olive-green market vest.",
  },
  npc_luca: {
    heritage: "Italian-American",
    archetype: "The Quiet Varsity Vinyl Collector",
    townPillar: "school",
    romanceable: true,
    romanceVibe:
      "Quiet devotion & shared playlists — expresses deep affection through hand-burned CD-Rs and comfortable rainy walks.",
    personalityCore:
      "Measured, steady, protective senior track runner who speaks only when it counts and remembers every song you mention liking.",
    postureAndBodyLanguage:
      "Tall relaxed lean with one hand tucked casually inside his varsity jacket pocket, calm steady hazel-green gaze.",
    signatureStyle2005:
      "Classic burgundy-and-cream 2005 wool-and-leather varsity jacket with track patch over clean off-white crewneck tee, neatly swept wavy dark-brown Italian hair, black digital sports watch, dark charcoal jeans, vintage 2005 running sneakers.",
    keyExpressions: ["thoughtful", "neutral", "smile", "happy", "focused", "annoyed", "surprised"],
    speechCadence: "Sparse, sincere, rhythmic — short lines carrying unexpected warmth.",
    imHandle: "luca_bside",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Burgundy wool, cream sleeves, and warm espresso tones separate sharply from chroma green.",
  },
  npc_roxy: {
    heritage: "Latina (Mexican-American)",
    archetype: "The Electric Student-Radio Spark",
    townPillar: "school",
    romanceable: true,
    romanceVibe:
      "Chaotic best-friend chemistry turning electric — high-voltage teasing giving way to sudden vulnerable midnight honesty.",
    personalityCore:
      "High-energy, impulsive, razor-witty student radio DJ who turns awkward silences into adventures to outrun her fear of everyone drifting apart after graduation.",
    postureAndBodyLanguage:
      "Relaxed confident hip-shifted idle stance with one hand resting lightly on her hip, buoyant high ponytail, playful cheeky half-smile.",
    signatureStyle2005:
      "2005 horizontal-striped ringer tee under cropped vintage faded denim jacket decorated with cassette and radio enamel pins, chestnut-burgundy high ponytail tied with dark velvet scrunchie, silver star necklace, woven 2005 wrist bracelets, dark olive cargo pants, worn black-and-white canvas high-tops.",
    keyExpressions: ["smug", "happy", "smile", "surprised", "shy", "tired", "neutral"],
    speechCadence: "Fast, witty, musical slang and playful ellipses on Away Messenger.",
    imHandle: "dj_roxy05",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Denim blue, burgundy hair, and striped cotton separate crisply from chroma green.",
  },
  npc_tariq: {
    heritage: "Lebanese-Caucasian",
    archetype: "The Nocturnal Orion BBS Architect",
    townPillar: "online",
    romanceable: true,
    romanceVibe:
      "2 AM dial-up confessional turning thrillingly real — sharp banter online that melts into intense quiet chemistry face-to-face.",
    personalityCore:
      "Brilliant, sardonic, quietly idealistic night-owl coder who runs Alderbrook's student forum and Orion BBS tools; shields a fiercely loyal heart behind dry humor.",
    postureAndBodyLanguage:
      "Relaxed angled shoulder turn, poised hands-in-pockets calm, observant dark amber gaze with a subtle knowing half-smile.",
    signatureStyle2005:
      "Open charcoal-slate collared overshirt layered over a muted olive-grey tee, minimalist silver wristwatch, slightly tousled wavy jet-black hair, dark slim-straight 2005 jeans, understated dark sneakers.",
    keyExpressions: ["neutral", "smug", "thoughtful", "focused", "smile", "shy", "tired"],
    speechCadence: "Clever, deadpan, lowercase late-night IM precision with sudden disarming sincerity.",
    imHandle: "sysop_tariq",
    recommendedChromaKeyHex: "#FF00FF",
    chromaKeyReason: "Neon Magenta avoids any color clash with Tariq's olive-grey undershirt and slate overshirt.",
  },
  npc_amara: {
    heritage: "East African (Ethiopian-Eritrean American)",
    archetype: "The Golden-Hour Film Photographer",
    townPillar: "neighborhood",
    romanceable: true,
    romanceVibe:
      "Sunlit charisma & motel-balcony confidante — effortless warmth and creative daring right down the Cedarway hall.",
    personalityCore:
      "Confident, artistically fearless, deeply empathetic senior shooting 35mm fog-and-neon rolls around Alderbrook while staying at Cedarway Motel during her family's renovation.",
    postureAndBodyLanguage:
      "Serene effortless standing idle with one hand lightly resting near her camera strap at her hip, warm soulful eye contact, quiet editorial grace.",
    signatureStyle2005:
      "Cropped deep terracotta-crimson 2005 suede autumn jacket over a soft cream-ivory ribbed knit top, dark indigo bootcut jeans with braided brown leather belt, warm tan suede ankle boots, center-parted dark wavy-curly hair in a high loose bun with framing tendrils, gold hoop earrings, vintage silver-and-black 35mm film camera on leather strap.",
    keyExpressions: ["smile", "happy", "neutral", "thoughtful", "smug", "surprised"],
    speechCadence: "Confident, warm, vivid — speaks like she's framing a photograph of the exact moment.",
    imHandle: "amara_35mm",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Terracotta-crimson suede, cream knit, indigo denim, and warm golden-bronze tones separate cleanly from chroma green.",
  },
  npc_kenji: {
    heritage: "Japanese-American",
    archetype: "The Gentle Tea-Counter Poet",
    townPillar: "cafe",
    romanceable: true,
    romanceVibe:
      "Tender attentive devotion — quiet acts of care, secret lyrics scribbled on café receipts, and unexpectedly charming gentle teasing.",
    personalityCore:
      "Soft-spoken, poetic, acutely tuned to everyone's mood behind the Lantern & Steam espresso bar; turns ordinary afternoons into calm sanctuary.",
    postureAndBodyLanguage:
      "Calm attentive slight lean forward, hands gently folded at the apron waist, serene welcoming smile.",
    signatureStyle2005:
      "Crisp off-white rolled-sleeve Oxford shirt under a sage-forest café apron pinned with a tiny brass crescent moon, dark tailored chinos, dark brown leather lace-up shoes; soft cream cable-knit sweater off-duty.",
    keyExpressions: ["smile", "shy", "neutral", "thoughtful", "happy", "surprised"],
    speechCadence: "Gentle, lyrical, thoughtful pauses with quiet dry warmth.",
    imHandle: "kenji_steam",
    recommendedChromaKeyHex: "#FF00FF",
    chromaKeyReason: "Neon Magenta prevents any green-key erosion of Kenji's sage-forest café apron.",
  },
  npc_priya: {
    heritage: "South Asian (Indian-American)",
    archetype: "The Velvet-Glove Debate Captain",
    townPillar: "school",
    romanceable: true,
    romanceVibe:
      "Poised dramatic tension softening into deep tenderness — craves one person she never has to perform perfection for.",
    personalityCore:
      "Ambitious, charismatic, razor-articulate debate captain and drama lead carrying steep family expectations with theatrical wit and a secretly tender heart.",
    postureAndBodyLanguage:
      "Lifted chin, gracefully folded arms, mesmerizing luminous sea-green almond eyes that command attention yet soften completely in private.",
    signatureStyle2005:
      "Rich burgundy cable-knit sweater vest over crisp white collared blouse, soft plum 2005 scarf, delicate silver studs, thick glossy jet-black waves with warm chestnut highlights, tailored dark charcoal pleated skirt, dark opaque tights, polished dark brown leather loafers.",
    keyExpressions: ["smug", "smile", "focused", "thoughtful", "shy", "annoyed", "surprised"],
    speechCadence: "Eloquent, poised, playfully theatrical when sparring; disarmingly soft when honest.",
    imHandle: "priya_stage",
    recommendedChromaKeyHex: "#00FF00",
    chromaKeyReason: "Burgundy knit, plum scarf, and warm honey tones key crisply against chroma green.",
  },
};

export function resolveCharacterBible(
  character: Pick<LivingCharacterDefinition, "characterId" | "protagonistPresetId" | "bible">,
): CharacterBibleProfile | null {
  if (character.characterId === PROTAGONIST_CHARACTER_ID) {
    const presetId = character.protagonistPresetId ?? "protagonist_masc";
    return PROTAGONIST_BASE_PRESETS[presetId].bible;
  }
  return character.bible ?? CHARACTER_BIBLE_BY_ID[character.characterId] ?? null;
}

/**
 * Switches the Protagonist between the two locked base presets (Male Senior / Female Senior)
 * while preserving the player's custom display name, stats, traits, perks, and social state.
 */
export function applyProtagonistPreset(
  protagonist: LivingCharacterDefinition,
  presetId: ProtagonistBasePresetId,
): LivingCharacterDefinition {
  const preset = PROTAGONIST_BASE_PRESETS[presetId];
  return {
    ...protagonist,
    identityLocked: true,
    protagonistPresetId: presetId,
    bible: preset.bible,
    defaultPose: preset.defaultPose,
    defaultExpression: preset.defaultExpression,
    visualDna: {
      ...preset.visualDna,
      spriteSheet: preset.visualDna.spriteSheet
        ? {
            ...preset.visualDna.spriteSheet,
            frameMap: { ...preset.visualDna.spriteSheet.frameMap },
          }
        : undefined,
      physicsBounds:
        protagonist.visualDna.physicsBounds ?? preset.visualDna.physicsBounds,
      animatedMedia: protagonist.visualDna.animatedMedia,
    },
    activeWardrobe: { ...preset.activeWardrobe },
    outfitPresets: preset.outfitPresets.map((entry) => ({
      ...entry,
      wardrobe: { ...entry.wardrobe },
    })),
  };
}

/**
 * Identity Lock Guard:
 * When `previous.identityLocked === true`, core physical identity & heritage DNA
 * (bodyTypeId, heightCm, widthScale, skin/eye/hair/highlight/blush palette, bible)
 * remain strictly immutable — while displayName, outfits/wardrobe, expressions/spritesheets,
 * chroma-key videos, bounded physics, routines, and dialogue remain fully editable.
 */
export function enforceIdentityLock(
  previous: LivingCharacterDefinition,
  proposed: LivingCharacterDefinition,
): LivingCharacterDefinition {
  if (!previous.identityLocked) {
    return proposed;
  }

  // Allow official Protagonist preset switching only when protagonistPresetId intentionally changed
  if (
    previous.characterId === PROTAGONIST_CHARACTER_ID &&
    proposed.protagonistPresetId &&
    proposed.protagonistPresetId !== (previous.protagonistPresetId ?? "protagonist_masc")
  ) {
    const switched = applyProtagonistPreset(previous, proposed.protagonistPresetId);
    return {
      ...switched,
      displayName: proposed.displayName,
      shortName: proposed.shortName,
      roleLabel: proposed.roleLabel,
      bio: proposed.bio,
      baseAttributes: proposed.baseAttributes,
      traitIds: proposed.traitIds,
      perkIds: proposed.perkIds,
    };
  }

  return {
    ...proposed,
    identityLocked: true,
    protagonistPresetId: previous.protagonistPresetId,
    bible: previous.bible ?? CHARACTER_BIBLE_BY_ID[previous.characterId],
    visualDna: {
      ...proposed.visualDna,
      // Strictly locked core physical identity fields
      bodyTypeId: previous.visualDna.bodyTypeId,
      heightCm: previous.visualDna.heightCm,
      widthScale: previous.visualDna.widthScale,
      skinToneHex: previous.visualDna.skinToneHex,
      eyeColorHex: previous.visualDna.eyeColorHex,
      hairColorHex: previous.visualDna.hairColorHex,
      hairHighlightHex: previous.visualDna.hairHighlightHex,
      blushTintHex: previous.visualDna.blushTintHex,
      observableTraits: previous.visualDna.observableTraits,
    },
  };
}

export interface GeminiPromptOptions {
  readonly expression?: CharacterExpression;
  readonly outfitLabel?: string;
  readonly sheetMode?: "single_portrait" | "expression_grid";
}

/**
 * Generates a copy-ready Gemini Web prompt for True-Alpha Transparent PNG character art
 * anchored directly to the character's locked Personality-First Character Bible,
 * using Full-Body Realistic-Stylized Painterly rendering with PBR-ready neutral diffused lighting.
 */
export function buildGeminiTransparentSheetPrompt(
  character: LivingCharacterDefinition,
  options: GeminiPromptOptions = {},
): string {
  const bible = resolveCharacterBible(character);
  const expression = options.expression ?? character.defaultExpression;
  const sheetMode = options.sheetMode ?? "single_portrait";
  const outfitText =
    options.outfitLabel && options.outfitLabel !== "Signature Default"
      ? `${options.outfitLabel} (${bible?.signatureStyle2005 ?? character.bio})`
      : bible?.signatureStyle2005 ?? character.visualDna.observableTraits.join(", ");

  const framing =
    sheetMode === "expression_grid"
      ? `2x3 clean visual novel expression spritesheet (6 consistent poses: ${(bible?.keyExpressions ?? ["neutral", "smile", "happy", "shy", "thoughtful", "surprised"]).slice(0, 6).join(", ")}) with identical head scale, hair silhouette, and lighting across every cell`
      : `Single full-body head-to-toe 2D visual novel character portrait with "${expression}" expression, centered with generous empty margin above head and below shoes for flexible cropping`;

  const identityLines = [
    `Subject: ${character.displayName} — ${bible?.archetype ?? character.roleLabel} (${bible?.heritage ?? "Alderbrook 2005 senior"}, 18-19 years old senior age, ${character.visualDna.heightCm} cm build, natural 7.5-head adult human proportions).`,
    `Personality & Vibe: ${bible?.personalityCore ?? character.bio}`,
    `Posture & Body Language: ${bible?.postureAndBodyLanguage ?? `Natural ${character.defaultPose.replace(/_/g, " ")} posture reflecting their personality.`} Grounded natural idle stance (no waving or exaggerated gestures).`,
    `2005 Outfit & Styling: ${outfitText}.`,
    `Locked Visual Traits: ${character.visualDna.observableTraits.join(", ")}.`,
    `Art Direction: Lush realistic-stylized painterly digital painting, beautified lifelike features, soft natural skin texture, fine hair strands, rich woven fabric micro-detail, zero ink outlines, zero anime proportions, zero cel-shading.`,
    `PBR-Ready Lighting: Soft, neutral, even, diffused white studio lighting (no baked warm golden color cast, no directional rim-light, no harsh cast shadows) preserving clean albedo color and crisp surface detail for normal, AO, and height map extraction.`,
    `Output Requirements: ${framing}. Render on a TRUE TRANSPARENT PNG ALPHA BACKGROUND (0% opacity outside silhouette — no white backdrop, no checkerboard pattern, no floor shadow, no borders, no text).`,
  ];

  return identityLines.join("\n");
}

/**
 * Generates a copy-ready 3-4 second seamless looping Chroma-Key Video prompt
 * with automatically selected non-colliding key color (#FF00FF vs #00FF00)
 * for direct import into the Studio Video & Chroma-Key Lab.
 */
export function buildGeminiChromaVideoPrompt(
  character: LivingCharacterDefinition,
  options: GeminiPromptOptions = {},
): string {
  const bible = resolveCharacterBible(character);
  const expression = options.expression ?? character.defaultExpression;
  const keyHex = bible?.recommendedChromaKeyHex ?? "#00FF00";
  const keyName =
    keyHex === "#FF00FF" ? "PURE FLAT NEON MAGENTA (#FF00FF)" : "PURE FLAT CHROMA GREEN (#00FF00)";
  const outfitText =
    options.outfitLabel && options.outfitLabel !== "Signature Default"
      ? `${options.outfitLabel} (${bible?.signatureStyle2005 ?? character.bio})`
      : bible?.signatureStyle2005 ?? character.visualDna.observableTraits.join(", ");

  const lines = [
    `4-second seamless looping 2D visual novel idle character animation of ${character.displayName} (${bible?.heritage ?? "Alderbrook 2005 senior"}, 18-19 years old, ${bible?.archetype ?? character.roleLabel}).`,
    `Framing & Camera: Completely locked-off static camera, full-body head-to-toe portrait centered with margin, zero camera pan, zero zoom, zero cut.`,
    `Personality & Motion: ${bible?.postureAndBodyLanguage ?? character.defaultPose.replace(/_/g, " ")}. Grounded natural idle stance (no waving or exaggerated gestures), holding a natural "${expression}" expression with gentle subtle breathing, one relaxed natural blink, and very soft hair/collar sway (first frame seamlessly matches last frame).`,
    `2005 Outfit: ${outfitText}.`,
    `Art Style & PBR Lighting: Realistic-stylized painterly digital painting with natural adult proportions, zero ink outlines, zero anime proportions, and soft neutral diffused studio lighting with consistent shading (no flicker, no color cast).`,
    `Chroma-Key Backdrop: Isolated completely on a solid, evenly lit ${keyName} screen with zero floor shadows, zero gradients, and zero colored rim light spill on the character's edges.`,
  ];

  return lines.join("\n");
}
