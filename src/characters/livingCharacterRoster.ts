import type { NpcDefinition } from "../narrative/npcSchedules";
import { getClockParts, type Weekday } from "../simulation/clock/worldClock";
import {
  getDefaultModularWardrobe,
  INITIAL_WARDROBE_PARTS,
} from "./bodyTypesAndWardrobe";
import type {
  CharacterChannel,
  CharacterExpression,
  CharacterNeedsSnapshot,
  CharacterPose,
  CharacterRoutineBlock,
  DerivedMindGoal,
  LivingCharacterDefinition,
  ModularWardrobeLoadout,
  ScopedCharacterMemory,
} from "./contracts";
import {
  BESPOKE_SPRITESHEET_BY_CHARACTER_ID,
  DEFAULT_CHARACTER_PHYSICS_BOUNDS,
  PHYSICS_BOUNDS_BY_CHARACTER_ID,
} from "./bespokeSpritesheetDefaults";
import { PROTAGONIST_CHARACTER_ID } from "./initialCharacterCatalog";

const WEEKDAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
];

const ALL_DAYS: readonly Weekday[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const INITIAL_LIVING_CHARACTERS: readonly LivingCharacterDefinition[] = [
  {
    characterId: PROTAGONIST_CHARACTER_ID,
    displayName: "Senior Protagonist",
    shortName: "You",
    role: "protagonist",
    roleLabel: "Alderbrook High Senior",
    reach: "local",
    voiceTag: "grounded-reflective",
    bio: "Living independently in Cedarway Motel Room 206 during senior year, balancing midterms, part-time counter shifts, and late-night dial-up chats.",
    visualDna: {
      bodyTypeId: "body_andro_slim",
      heightCm: 173,
      widthScale: 1.0,
      skinToneHex: "#eac2a2",
      eyeColorHex: "#49657d",
      hairColorHex: "#312622",
      hairHighlightHex: "#59453e",
      blushTintHex: "#de8a82",
      observableTraits: ["worn backpack", "2005 indie hoodie", "steady gaze"],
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
        label: "Everyday 2005",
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
    defaultPose: "relaxed",
    defaultExpression: "neutral",
    activeFacet: "calm",
    baseAttributes: {
      intellect: 3,
      charm: 3,
      appearance: 3,
      composure: 3,
      savvy: 3,
    },
    temperament: {
      shyness: 42,
      warmth: 64,
      discipline: 58,
      spontaneity: 52,
      loyalty: 74,
    },
    traitIds: [],
    perkIds: [],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [],
    relationships: [
      {
        targetCharacterId: "npc_lena",
        familiarity: 35,
        trust: 30,
        comfort: 42,
        respect: 36,
        affection: 28,
        attraction: 22,
        annoyance: 0,
        suspicion: 0,
        resentment: 0,
      },
      {
        targetCharacterId: "npc_classmate_a",
        familiarity: 48,
        trust: 45,
        comfort: 44,
        respect: 52,
        affection: 30,
        attraction: 10,
        annoyance: 4,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 78,
      hydration: 76,
      rest: 82,
      energy: 82,
      social: 68,
      curiosity: 74,
    },
    memories: [
      {
        memoryId: "mem_motel_movein",
        day: 1,
        minuteOfDay: 450,
        topic: "motel_lease",
        summary: "Moved into Cedarway Motel Room 206 with $140 weekly rent due every 7 days.",
        witnessIds: [PROTAGONIST_CHARACTER_ID],
        emotionalTag: "warm",
      },
    ],
    dialogueLines: {},
  },
  {
    characterId: "npc_lena",
    displayName: "Nora",
    shortName: "Nora",
    role: "main",
    roleLabel: "Art Student & Café Regular",
    reach: "local",
    voiceTag: "warm-observant",
    bio: "Sketches rainy reflections by the Lantern & Steam Café street window, always nursing cardamom tea and chasing soft afternoon light.",
    visualDna: {
      bodyTypeId: "body_fem_avg",
      heightCm: 165,
      widthScale: 0.98,
      skinToneHex: "#f0cbb2",
      eyeColorHex: "#6e4e35",
      hairColorHex: "#5b3526",
      hairHighlightHex: "#8d5840",
      blushTintHex: "#e38c84",
      observableTraits: ["wavy chestnut hair", "plaid scarf", "brass leaf hairpin"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID.npc_lena,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID.npc_lena,
      portraitPlateOverrides: {
        neutral: "plate_nora_neutral",
        smile: "plate_nora_smile",
        happy: "plate_nora_smile",
        shy: "plate_nora_shy",
      },
    },
    activeWardrobe: {
      hair_back: "hair_back_wavy_long",
      hair_front: "hair_front_soft_part",
      top: "top_cream_turtleneck",
      outerwear: "outer_autumn_cardigan",
      accessory_head: "acc_head_brass_hairpin",
      accessory_neck: "acc_neck_plaid_scarf",
      accessory_face: "acc_face_none",
      portrait_frame: "frame_amber_spotlight",
    },
    outfitPresets: [
      {
        presetId: "preset_cafe",
        label: "Café Sketching",
        wardrobe: {
          hair_back: "hair_back_wavy_long",
          hair_front: "hair_front_soft_part",
          top: "top_cream_turtleneck",
          outerwear: "outer_autumn_cardigan",
          accessory_head: "acc_head_brass_hairpin",
          accessory_neck: "acc_neck_plaid_scarf",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_amber_spotlight",
        },
      },
      {
        presetId: "preset_studio_rain",
        label: "Rainy Walk",
        wardrobe: {
          hair_back: "hair_back_high_ponytail",
          hair_front: "hair_front_soft_part",
          top: "top_cream_turtleneck",
          outerwear: "outer_denim_jacket",
          accessory_head: "acc_head_ribbon_bow",
          accessory_neck: "acc_neck_plaid_scarf",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_amber_spotlight",
        },
      },
    ],
    defaultPose: "reading_book",
    defaultExpression: "smile",
    activeFacet: "warm",
    baseAttributes: {
      intellect: 6,
      charm: 7,
      appearance: 7,
      composure: 6,
      savvy: 5,
    },
    temperament: {
      shyness: 58,
      warmth: 84,
      discipline: 62,
      spontaneity: 68,
      loyalty: 82,
    },
    traitIds: ["trait_photogenic"],
    perkIds: [],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [
      {
        blockId: "nora_cafe_sketch",
        label: "Café Window Sketching",
        days: ALL_DAYS,
        startMinuteOfDay: 480,
        endMinuteOfDay: 1410,
        placeId: "place_starlight_cafe",
        viewId: "view_starlight_cafe",
        activityLabel: "Sketching by the tall street window with spiced tea",
        outfitPresetId: "preset_cafe",
        pose: "reading_book",
        expression: "neutral",
        channelWillingness: { in_person: 85, sms: 70, im: 78 },
      },
    ],
    relationships: [
      {
        targetCharacterId: PROTAGONIST_CHARACTER_ID,
        familiarity: 35,
        trust: 32,
        comfort: 44,
        respect: 40,
        affection: 34,
        attraction: 26,
        annoyance: 0,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 66,
      hydration: 82,
      rest: 70,
      energy: 68,
      social: 52,
      curiosity: 88,
    },
    memories: [
      {
        memoryId: "mem_nora_tea",
        day: 1,
        minuteOfDay: 540,
        topic: "lantern_cafe",
        summary: "Saved the oak window booth at Lantern & Steam Café during the rain.",
        witnessIds: ["npc_lena", PROTAGONIST_CHARACTER_ID],
        emotionalTag: "warm",
      },
    ],
    dialogueLines: {
      greeting:
        "Oh—hey! I was just trying to catch how the streetlamps smear across the glass. Pull up a chair if you're escaping the mist.",
      study_notes:
        "If you're cramming for midterms, this corner table has the best warm lamp in town. I'll keep quiet while you read.",
      town_talk:
        "Alderbrook feels twice as small in October, doesn't it? Everybody's coat smells like pine rain and roasted cardamom.",
      exam_prep:
        "You've got that determined look already. Take a breather with some tea first—burning out before midterms never helps.",
    },
  },
  {
    characterId: "npc_classmate_a",
    displayName: "Mara",
    shortName: "Mara",
    role: "main",
    roleLabel: "Senior Classmate & Study Partner",
    reach: "local",
    voiceTag: "sharp-focused",
    bio: "Top-five senior at Alderbrook High who color-codes midterm outlines, never misses the 4:15 Route 1 bus, and secretly likes late-night indie radio.",
    visualDna: {
      bodyTypeId: "body_fem_petite",
      heightCm: 160,
      widthScale: 0.95,
      skinToneHex: "#e6be9d",
      eyeColorHex: "#36506b",
      hairColorHex: "#272433",
      hairHighlightHex: "#4b4563",
      blushTintHex: "#dc847f",
      observableTraits: ["neat dark bob", "wire-rim glasses", "navy school blazer"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID.npc_classmate_a,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID.npc_classmate_a,
      portraitPlateOverrides: {
        default: "plate_mara_default",
      },
    },
    activeWardrobe: {
      hair_back: "hair_back_bob_neat",
      hair_front: "hair_front_blunt_bangs",
      top: "top_school_shirt_tie",
      outerwear: "outer_school_blazer",
      accessory_head: "acc_head_none",
      accessory_neck: "acc_neck_lanyard",
      accessory_face: "acc_face_wire_glasses",
      portrait_frame: "frame_standard_polaroid",
    },
    outfitPresets: [
      {
        presetId: "preset_school",
        label: "Alderbrook Uniform",
        wardrobe: {
          hair_back: "hair_back_bob_neat",
          hair_front: "hair_front_blunt_bangs",
          top: "top_school_shirt_tie",
          outerwear: "outer_school_blazer",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_lanyard",
          accessory_face: "acc_face_wire_glasses",
          portrait_frame: "frame_standard_polaroid",
        },
      },
      {
        presetId: "preset_bus_home",
        label: "After-School Hoodie",
        wardrobe: {
          hair_back: "hair_back_bob_neat",
          hair_front: "hair_front_blunt_bangs",
          top: "top_cream_turtleneck",
          outerwear: "outer_zip_hoodie_2005",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_headphones",
          accessory_face: "acc_face_wire_glasses",
          portrait_frame: "frame_standard_polaroid",
        },
      },
    ],
    defaultPose: "arms_crossed",
    defaultExpression: "focused",
    activeFacet: "focused",
    baseAttributes: {
      intellect: 8,
      charm: 5,
      appearance: 6,
      composure: 7,
      savvy: 6,
    },
    temperament: {
      shyness: 34,
      warmth: 56,
      discipline: 90,
      spontaneity: 28,
      loyalty: 78,
    },
    traitIds: ["trait_quick_study", "trait_cool_headed"],
    perkIds: ["perk_honor_roll_habit"],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [
      {
        blockId: "mara_morning_class",
        label: "Senior Classroom Notes",
        days: WEEKDAYS,
        startMinuteOfDay: 450,
        endMinuteOfDay: 840,
        placeId: "place_school",
        viewId: "view_school_classroom",
        activityLabel: "Reviewing senior class notes",
        outfitPresetId: "preset_school",
        pose: "reading_book",
        expression: "focused",
        channelWillingness: { in_person: 72, sms: 45, im: 30 },
      },
      {
        blockId: "mara_library_study",
        label: "Ridge Library Study",
        days: WEEKDAYS,
        startMinuteOfDay: 840,
        endMinuteOfDay: 960,
        placeId: "place_school",
        viewId: "view_school_library",
        activityLabel: "Reading at the library table",
        outfitPresetId: "preset_school",
        pose: "hand_on_hip",
        expression: "smile",
        channelWillingness: { in_person: 84, sms: 65, im: 60 },
      },
      {
        blockId: "mara_bus_stop",
        label: "Route 1 Bus Wait",
        days: WEEKDAYS,
        startMinuteOfDay: 960,
        endMinuteOfDay: 1140,
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_bus_stop",
        activityLabel: "Waiting for Route 1 bus",
        outfitPresetId: "preset_bus_home",
        pose: "relaxed",
        expression: "smile",
        channelWillingness: { in_person: 88, sms: 80, im: 70 },
      },
    ],
    relationships: [
      {
        targetCharacterId: PROTAGONIST_CHARACTER_ID,
        familiarity: 48,
        trust: 45,
        comfort: 44,
        respect: 52,
        affection: 30,
        attraction: 10,
        annoyance: 4,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 58,
      hydration: 65,
      rest: 62,
      energy: 71,
      social: 48,
      curiosity: 82,
    },
    memories: [],
    dialogueLines: {
      greeting:
        "You made it before the late bell—barely. Did you finish the chapter four outline or are we improvising today?",
      study_notes:
        "Here, borrow my summary sheet. Just promise not to spill vending-machine coffee across the margin notes.",
      town_talk:
        "Route 1 has been running three minutes late whenever the ridge mist settles in. Keep an eye on the timetable.",
      exam_prep:
        "Two weeks until midterms sneak up on everyone. Keep your study score climbing and you'll hold the upper rank easily.",
    },
  },
  {
    characterId: "npc_clerk_a",
    displayName: "Sam",
    shortName: "Sam",
    role: "secondary",
    roleLabel: "Cedar Corner Market Clerk",
    reach: "local",
    voiceTag: "easygoing-dry",
    bio: "Runs the register at Cedar Corner Market with an unhurried grin, always willing to trade extra afternoon counter shifts for dependable help.",
    visualDna: {
      bodyTypeId: "body_masc_broad",
      heightCm: 184,
      widthScale: 1.04,
      skinToneHex: "#d7a47c",
      eyeColorHex: "#4f3e2d",
      hairColorHex: "#2a221d",
      hairHighlightHex: "#4d3e35",
      blushTintHex: "#cf7d72",
      observableTraits: ["broad shoulders", "market crew polo", "friendly grin"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID.npc_clerk_a,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID.npc_clerk_a,
      portraitPlateOverrides: {
        default: "plate_sam_default",
      },
    },
    activeWardrobe: {
      hair_back: "hair_back_short_taper",
      hair_front: "hair_front_spiky_fringe",
      top: "top_market_vest",
      outerwear: "outer_none",
      accessory_head: "acc_head_knit_beanie",
      accessory_neck: "acc_neck_lanyard",
      accessory_face: "acc_face_none",
      portrait_frame: "frame_standard_polaroid",
    },
    outfitPresets: [
      {
        presetId: "preset_shift",
        label: "Counter Shift",
        wardrobe: {
          hair_back: "hair_back_short_taper",
          hair_front: "hair_front_spiky_fringe",
          top: "top_market_vest",
          outerwear: "outer_none",
          accessory_head: "acc_head_knit_beanie",
          accessory_neck: "acc_neck_lanyard",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
      {
        presetId: "preset_off_duty",
        label: "Off-Duty Denim",
        wardrobe: {
          hair_back: "hair_back_short_taper",
          hair_front: "hair_front_spiky_fringe",
          top: "top_henley_charcoal",
          outerwear: "outer_denim_jacket",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_none",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
    ],
    defaultPose: "wave_greeting",
    defaultExpression: "smile",
    activeFacet: "warm",
    baseAttributes: {
      intellect: 4,
      charm: 6,
      appearance: 5,
      composure: 7,
      savvy: 7,
    },
    temperament: {
      shyness: 18,
      warmth: 78,
      discipline: 68,
      spontaneity: 54,
      loyalty: 80,
    },
    traitIds: ["trait_street_smart"],
    perkIds: [],
    supportedChannels: ["in_person", "sms"],
    routine: [
      {
        blockId: "sam_market_shift",
        label: "Corner Market Register",
        days: ALL_DAYS,
        startMinuteOfDay: 420,
        endMinuteOfDay: 1320,
        placeId: "place_neighborhood",
        viewId: "view_neighborhood_corner_mart",
        activityLabel: "Behind the checkout counter",
        outfitPresetId: "preset_shift",
        pose: "wave_greeting",
        expression: "neutral",
        channelWillingness: { in_person: 92, sms: 50, im: 0 },
      },
    ],
    relationships: [
      {
        targetCharacterId: PROTAGONIST_CHARACTER_ID,
        familiarity: 32,
        trust: 38,
        comfort: 55,
        respect: 42,
        affection: 22,
        attraction: 0,
        annoyance: 0,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 64,
      hydration: 72,
      rest: 60,
      energy: 66,
      social: 75,
      curiosity: 50,
    },
    memories: [],
    dialogueLines: {
      greeting:
        "Welcome in! Fresh pastries just hit the counter, and I've got an afternoon shift open if rent week is sneaking up.",
      study_notes:
        "Granola bars and canned iced coffee are aisle two—unofficial fuel of every Alderbrook senior.",
      town_talk:
        "Cedarway Motel's neon flickers every time a storm rolls off the ridge, doesn't it? Still beats a long commute.",
      exam_prep:
        "Don't stress too hard—half the town survived Mr. Mercer's history midterm on pure caffeine.",
    },
  },
  {
    characterId: "npc_luca",
    displayName: "Luca",
    shortName: "Luca",
    role: "main",
    roleLabel: "Varsity Track Senior & Vinyl Collector",
    reach: "local",
    voiceTag: "measured-steady",
    bio: "Tall, soft-spoken senior who trades burned CD-Rs in the hallway and hangs around Alderbrook High courtyard after practice.",
    visualDna: {
      bodyTypeId: "body_masc_lean",
      heightCm: 186,
      widthScale: 1.02,
      skinToneHex: "#e3b896",
      eyeColorHex: "#3e5947",
      hairColorHex: "#2d2521",
      hairHighlightHex: "#59483e",
      blushTintHex: "#db877e",
      observableTraits: ["tall lean build", "varsity jacket", "headphones around neck"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID.npc_luca,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID.npc_luca,
    },
    activeWardrobe: {
      hair_back: "hair_back_messy_shag",
      hair_front: "hair_front_swept_side",
      top: "top_henley_charcoal",
      outerwear: "outer_varsity_jacket",
      accessory_head: "acc_head_none",
      accessory_neck: "acc_neck_headphones",
      accessory_face: "acc_face_none",
      portrait_frame: "frame_standard_polaroid",
    },
    outfitPresets: [
      {
        presetId: "preset_varsity",
        label: "Varsity Autumn",
        wardrobe: {
          hair_back: "hair_back_messy_shag",
          hair_front: "hair_front_swept_side",
          top: "top_henley_charcoal",
          outerwear: "outer_varsity_jacket",
          accessory_head: "acc_head_none",
          accessory_neck: "acc_neck_headphones",
          accessory_face: "acc_face_none",
          portrait_frame: "frame_standard_polaroid",
        },
      },
    ],
    defaultPose: "hand_on_hip",
    defaultExpression: "thoughtful",
    activeFacet: "calm",
    baseAttributes: {
      intellect: 5,
      charm: 7,
      appearance: 7,
      composure: 8,
      savvy: 6,
    },
    temperament: {
      shyness: 38,
      warmth: 68,
      discipline: 74,
      spontaneity: 44,
      loyalty: 86,
    },
    traitIds: ["trait_cool_headed"],
    perkIds: ["perk_varsity_style"],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [
      {
        blockId: "luca_school_hallway",
        label: "Hallway Locker Chat",
        days: WEEKDAYS,
        startMinuteOfDay: 480,
        endMinuteOfDay: 900,
        placeId: "place_school",
        viewId: "view_school_hallway",
        activityLabel: "Leaning near the senior lockers with headphones",
        outfitPresetId: "preset_varsity",
        pose: "hand_on_hip",
        expression: "smile",
        channelWillingness: { in_person: 78, sms: 74, im: 82 },
      },
    ],
    relationships: [
      {
        targetCharacterId: PROTAGONIST_CHARACTER_ID,
        familiarity: 28,
        trust: 34,
        comfort: 40,
        respect: 44,
        affection: 24,
        attraction: 14,
        annoyance: 0,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 72,
      hydration: 74,
      rest: 78,
      energy: 80,
      social: 56,
      curiosity: 62,
    },
    memories: [],
    dialogueLines: {
      greeting:
        "Hey. Burned a new acoustic mix last night if you want a copy for the motel stereo.",
      study_notes:
        "Mara's outlines are undefeated—though I'm better at flashcards while walking the track.",
      town_talk:
        "Rain makes the walk along Alder Ave. quiet enough to hear your own thoughts.",
      exam_prep:
        "Steady pace beats an all-nighter. Same rule on the track, same rule for midterms.",
    },
  },
  {
    characterId: "npc_roxy",
    displayName: "Roxy",
    shortName: "Roxy",
    role: "main",
    roleLabel: "Radio Club & Late-Night IM Regular",
    reach: "local",
    voiceTag: "playful-quick",
    bio: "Runs the after-school student radio playlist and pops into Alderbrook High entrance or Away Messenger whenever she has a fresh rumor or song rec.",
    visualDna: {
      bodyTypeId: "body_fem_avg",
      heightCm: 170,
      widthScale: 0.98,
      skinToneHex: "#efc4a8",
      eyeColorHex: "#7c4768",
      hairColorHex: "#7a3038",
      hairHighlightHex: "#b8565f",
      blushTintHex: "#e6858a",
      observableTraits: ["high ponytail", "velvet ribbon", "denim jacket"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: BESPOKE_SPRITESHEET_BY_CHARACTER_ID.npc_roxy,
      physicsBounds: PHYSICS_BOUNDS_BY_CHARACTER_ID.npc_roxy,
    },
    activeWardrobe: {
      hair_back: "hair_back_high_ponytail",
      hair_front: "hair_front_swept_side",
      top: "top_striped_tee_2005",
      outerwear: "outer_denim_jacket",
      accessory_head: "acc_head_ribbon_bow",
      accessory_neck: "acc_neck_headphones",
      accessory_face: "acc_face_cheek_bandaid",
      portrait_frame: "frame_amber_spotlight",
    },
    outfitPresets: [
      {
        presetId: "preset_radio",
        label: "Radio Club Street",
        wardrobe: {
          hair_back: "hair_back_high_ponytail",
          hair_front: "hair_front_swept_side",
          top: "top_striped_tee_2005",
          outerwear: "outer_denim_jacket",
          accessory_head: "acc_head_ribbon_bow",
          accessory_neck: "acc_neck_headphones",
          accessory_face: "acc_face_cheek_bandaid",
          portrait_frame: "frame_amber_spotlight",
        },
      },
    ],
    defaultPose: "wave_greeting",
    defaultExpression: "smug",
    activeFacet: "spirited",
    baseAttributes: {
      intellect: 5,
      charm: 8,
      appearance: 7,
      composure: 5,
      savvy: 7,
    },
    temperament: {
      shyness: 16,
      warmth: 74,
      discipline: 44,
      spontaneity: 90,
      loyalty: 76,
    },
    traitIds: ["trait_silver_tongue"],
    perkIds: [],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [
      {
        blockId: "roxy_school_entrance",
        label: "Courtyard Playlist Prep",
        days: WEEKDAYS,
        startMinuteOfDay: 460,
        endMinuteOfDay: 990,
        placeId: "place_school",
        viewId: "view_school_entrance",
        activityLabel: "Swapping mixtapes by the school archway",
        outfitPresetId: "preset_radio",
        pose: "wave_greeting",
        expression: "happy",
        channelWillingness: { in_person: 90, sms: 85, im: 94 },
      },
    ],
    relationships: [
      {
        targetCharacterId: PROTAGONIST_CHARACTER_ID,
        familiarity: 40,
        trust: 36,
        comfort: 52,
        respect: 38,
        affection: 35,
        attraction: 20,
        annoyance: 0,
        suspicion: 0,
        resentment: 0,
      },
    ],
    needs: {
      hunger: 55,
      hydration: 68,
      rest: 64,
      energy: 86,
      social: 42,
      curiosity: 92,
    },
    memories: [],
    dialogueLines: {
      greeting:
        "There you are! Your Away Message status was way too cryptic last night—spill what's going on.",
      study_notes:
        "I turn history dates into terrible pop lyrics. Laugh all you want, it works.",
      town_talk:
        "Lantern & Steam Café got a new cinnamon syrup shipment this morning—word travels fast on 56k.",
      exam_prep:
        "If we both survive midterms, I'm dedicating Friday's entire radio block to celebratory synth rock.",
    },
  },
];

const NEED_GOAL_MAP: Readonly<
  Record<keyof CharacterNeedsSnapshot, { readonly id: string; readonly label: string }>
> = {
  hunger: { id: "eat", label: "Grab a warm meal" },
  hydration: { id: "drink", label: "Get tea or water" },
  rest: { id: "rest", label: "Take a quiet breather" },
  energy: { id: "recharge", label: "Rest and recover energy" },
  social: { id: "seek_company", label: "Catch up with a friend" },
  curiosity: { id: "explore", label: "Find something new to sketch or read" },
};

const NEED_URGENCY_THRESHOLD = 60;

/**
 * Pure mind-goal derivation adapted from mygal-better's character mind engine:
 * derives urgency-sorted goals from canonical needs without duplicating state.
 */
export function deriveCharacterMindGoals(
  needs: CharacterNeedsSnapshot,
): readonly DerivedMindGoal[] {
  const entries = Object.entries(NEED_GOAL_MAP) as [
    keyof CharacterNeedsSnapshot,
    { readonly id: string; readonly label: string },
  ][];
  return entries
    .filter(([need]) => Number.isFinite(needs[need]) && needs[need] < NEED_URGENCY_THRESHOLD)
    .map(([need, meta]) => ({
      goalId: meta.id,
      need,
      label: meta.label,
      urgency: Math.round(NEED_URGENCY_THRESHOLD - needs[need]),
    }))
    .sort((a, b) => b.urgency - a.urgency);
}

export interface ChannelAvailabilityEvaluation {
  readonly supported: boolean;
  readonly reachable: boolean;
  readonly willing: boolean;
  readonly willingnessScore: number;
  readonly reason: string;
}

/**
 * Separates channel capability, schedule reachability, and interpersonal willingness
 * (inspired by mygal-better N2/N3 communication-willingness & quiet-time boundaries).
 */
export function evaluateChannelAvailability(
  character: LivingCharacterDefinition,
  totalGameMinutes: number,
  channel: CharacterChannel,
  requesterCharacterId = PROTAGONIST_CHARACTER_ID,
): ChannelAvailabilityEvaluation {
  if (!character.supportedChannels.includes(channel)) {
    return {
      supported: false,
      reachable: false,
      willing: false,
      willingnessScore: 0,
      reason: `${character.shortName} does not use ${channel.toUpperCase()}.`,
    };
  }

  const rel = character.relationships.find(
    (edge) => edge.targetCharacterId === requesterCharacterId,
  );
  if (
    rel?.quietUntilMinute !== null &&
    rel?.quietUntilMinute !== undefined &&
    totalGameMinutes < rel.quietUntilMinute
  ) {
    return {
      supported: true,
      reachable: true,
      willing: false,
      willingnessScore: 10,
      reason: `${character.shortName} asked for quiet time right now.`,
    };
  }

  const activeBlock = findActiveRoutineBlock(character, totalGameMinutes);
  const blockWillingness = activeBlock?.channelWillingness[channel] ?? 45;
  const energyPenalty = character.needs.energy < 25 ? 25 : 0;
  const warmthBonus = Math.round((character.temperament.warmth - 50) * 0.25);
  const willingnessScore = Math.max(
    0,
    Math.min(100, blockWillingness + warmthBonus - energyPenalty),
  );
  const reachable = channel === "in_person" ? activeBlock !== null : true;
  const willing = reachable && willingnessScore >= 35;

  return {
    supported: true,
    reachable,
    willing,
    willingnessScore,
    reason: !reachable
      ? `${character.shortName} is currently off-screen.`
      : willing
        ? `${character.shortName} is open to chatting.`
        : `${character.shortName} is busy or low on energy right now.`,
  };
}

/**
 * Returns only memories witnessed by at least one actor in `viewerIds`
 * (scoped social memory — never leaks global un-witnessed facts).
 */
export function selectScopedMemories(
  character: LivingCharacterDefinition,
  viewerIds: readonly string[],
): readonly ScopedCharacterMemory[] {
  const viewerSet = new Set(viewerIds);
  return character.memories.filter((memory) =>
    memory.witnessIds.some((id) => viewerSet.has(id)),
  );
}

export function findActiveRoutineBlock(
  character: LivingCharacterDefinition,
  totalGameMinutes: number,
): CharacterRoutineBlock | null {
  const parts = getClockParts(totalGameMinutes);
  return (
    character.routine.find(
      (entry) =>
        entry.days.includes(parts.weekday) &&
        parts.minuteOfDay >= entry.startMinuteOfDay &&
        parts.minuteOfDay < entry.endMinuteOfDay,
    ) ?? null
  );
}

export interface ResolvedLivingCharacterPresence {
  readonly characterId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly placeId: string | null;
  readonly viewId: string | null;
  readonly activityLabel: string;
  readonly pose: CharacterPose;
  readonly expression: CharacterExpression;
  readonly wardrobe: ModularWardrobeLoadout;
}

export function resolveLivingCharacterSchedule(
  character: LivingCharacterDefinition,
  totalGameMinutes: number,
): ResolvedLivingCharacterPresence {
  const block = findActiveRoutineBlock(character, totalGameMinutes);
  const presetWardrobe = block
    ? character.outfitPresets.find((p) => p.presetId === block.outfitPresetId)
        ?.wardrobe
    : undefined;

  return {
    characterId: character.characterId,
    displayName: character.displayName,
    roleLabel: character.roleLabel,
    placeId: block?.placeId ?? null,
    viewId: block?.viewId ?? null,
    activityLabel: block?.activityLabel ?? "Off-screen routine",
    pose: block?.pose ?? character.defaultPose,
    expression: block?.expression ?? character.defaultExpression,
    wardrobe: presetWardrobe ?? character.activeWardrobe,
  };
}

/**
 * Bridges data-driven LivingCharacterDefinitions into legacy NpcDefinition records
 * consumed by SimulationEngine schedules and dialogue.
 */
export function toLegacyNpcDefinitions(
  characters: readonly LivingCharacterDefinition[],
): readonly NpcDefinition[] {
  return characters
    .filter((c) => c.role !== "protagonist")
    .map((c) => ({
      npcId: c.characterId,
      displayName: c.displayName,
      roleLabel: c.roleLabel,
      defaultExpression: c.defaultExpression,
      schedule: c.routine.map((block) => ({
        days: block.days,
        startMinuteOfDay: block.startMinuteOfDay,
        endMinuteOfDay: block.endMinuteOfDay,
        placeId: block.placeId,
        viewId: block.viewId,
        activityLabel: block.activityLabel,
        expression: block.expression,
      })),
    }));
}

export function createBlankLivingCharacter(
  characterId: string,
  displayName: string,
  bodyTypeId = "body_fem_avg",
): LivingCharacterDefinition {
  const defaultWardrobe = getDefaultModularWardrobe(
    INITIAL_WARDROBE_PARTS,
    bodyTypeId,
  );
  return {
    characterId,
    displayName,
    shortName: displayName.split(" ")[0] || displayName,
    role: "secondary",
    roleLabel: "Alderbrook Resident",
    reach: "local",
    voiceTag: "natural",
    bio: "New custom character authored in Game Studio.",
    visualDna: {
      bodyTypeId,
      heightCm: 168,
      widthScale: 1.0,
      skinToneHex: "#eac2a2",
      eyeColorHex: "#4b5c74",
      hairColorHex: "#3b2c25",
      hairHighlightHex: "#6a5146",
      blushTintHex: "#de8a82",
      observableTraits: ["custom style"],
      renderMode: "bespoke_spritesheet",
      spriteSheet: {
        sheetId: `sheet_${characterId}`,
        displayName: `${displayName} Spritesheet`,
        scale: 1.0,
        offsetY: 0,
        frameMap: {
          neutral: bodyTypeId.includes("masc") ? "luca_neutral" : "nora_neutral",
          smile: bodyTypeId.includes("masc") ? "luca_smile" : "nora_smile",
          happy: bodyTypeId.includes("masc") ? "luca_happy" : "nora_happy",
          thoughtful: bodyTypeId.includes("masc") ? "luca_thoughtful" : "nora_thoughtful",
          surprised: bodyTypeId.includes("masc") ? "luca_surprised" : "nora_surprised",
        },
      },
      physicsBounds: DEFAULT_CHARACTER_PHYSICS_BOUNDS,
    },
    activeWardrobe: defaultWardrobe,
    outfitPresets: [
      {
        presetId: "preset_default",
        label: "Default Outfit",
        wardrobe: defaultWardrobe,
      },
    ],
    defaultPose: "relaxed",
    defaultExpression: "smile",
    activeFacet: "calm",
    baseAttributes: {
      intellect: 4,
      charm: 4,
      appearance: 4,
      composure: 4,
      savvy: 4,
    },
    temperament: {
      shyness: 40,
      warmth: 65,
      discipline: 55,
      spontaneity: 55,
      loyalty: 65,
    },
    traitIds: [],
    perkIds: [],
    supportedChannels: ["in_person", "sms", "im"],
    routine: [
      {
        blockId: `${characterId}_cafe_hangout`,
        label: "Café Visit",
        days: ALL_DAYS,
        startMinuteOfDay: 540,
        endMinuteOfDay: 1200,
        placeId: "place_starlight_cafe",
        viewId: "view_starlight_cafe",
        activityLabel: "Relaxing at Lantern & Steam Café",
        outfitPresetId: "preset_default",
        pose: "relaxed",
        expression: "smile",
        channelWillingness: { in_person: 85, sms: 70, im: 75 },
      },
    ],
    relationships: [],
    needs: {
      hunger: 75,
      hydration: 75,
      rest: 75,
      energy: 75,
      social: 70,
      curiosity: 70,
    },
    memories: [],
    dialogueLines: {
      greeting: `Hey! Nice to run into you here in Alderbrook.`,
      study_notes: `Always happy to trade notes whenever midterms roll around.`,
      town_talk: `Autumn weather really makes this town feel cozy.`,
      exam_prep: `Good luck with exam prep—don't forget to take breaks!`,
    },
  };
}
