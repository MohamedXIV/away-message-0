import type { CharacterExpression } from "../characters/contracts";
import type { WorkplaceMiniGameKind } from "./employmentSystem";
import {
  INITIAL_SILHOUETTE_TOWNFOLK,
  type SilhouetteVisualPreset,
} from "./silhouetteTownfolk";

export type CafeBaseId = "espresso" | "cardamom_tea" | "matcha";
export type CafeMilkId = "steamed_milk" | "oat_milk" | "honey_water";
export type CafeFinishId = "cinnamon" | "vanilla" | "warm_cookie";

export interface CafeOrderChallenge {
  readonly kind: "cafe_barista";
  readonly targetBase: CafeBaseId;
  readonly targetMilk: CafeMilkId;
  readonly targetFinish: CafeFinishId;
  readonly orderHint: string;
}

export interface MarketBasketItem {
  readonly label: string;
  readonly priceCents: number;
}

export interface MarketRegisterChallenge {
  readonly kind: "market_register";
  readonly items: readonly [MarketBasketItem, MarketBasketItem, MarketBasketItem];
  readonly subtotalCents: number;
  readonly tenderedCents: number;
  readonly expectedChangeCents: number;
  readonly changeOptionsCents: readonly [number, number, number, number];
}

export type LibraryWingId =
  | "literature"
  | "science"
  | "local_history"
  | "reference";

export interface LibraryBookTask {
  readonly title: string;
  readonly callTag: string;
  readonly targetWing: LibraryWingId;
}

export interface LibraryDeweyChallenge {
  readonly kind: "library_dewey";
  readonly books: readonly [LibraryBookTask, LibraryBookTask, LibraryBookTask];
  readonly researchQuestion: string;
}

export type ShiftCustomerChallenge =
  | CafeOrderChallenge
  | MarketRegisterChallenge
  | LibraryDeweyChallenge;

export interface ShiftBanterChoice {
  readonly label: string;
  readonly response: string;
  readonly tipBonusCents: number;
  readonly affinityBonus: number;
  readonly studyBonus: number;
}

export interface ShiftCustomerEncounter {
  readonly slotIndex: 0 | 1 | 2;
  readonly actorKind: "main_cast" | "silhouette_regular";
  readonly actorId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly expression: CharacterExpression;
  readonly visualPreset?: SilhouetteVisualPreset;
  readonly rimAccentHex?: string;
  readonly openingLine: string;
  readonly challenge: ShiftCustomerChallenge;
  readonly banterChoices: readonly [ShiftBanterChoice, ShiftBanterChoice];
  readonly baseTipCents: number;
}

export interface ShiftEncounterPlan {
  readonly jobId: string;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly dayNumber: number;
  readonly shiftNumber: number;
  readonly encounters: readonly [
    ShiftCustomerEncounter,
    ShiftCustomerEncounter,
    ShiftCustomerEncounter,
  ];
  readonly mainCastVisitorId: string | null;
}

interface MainCastDropInTemplate {
  readonly npcId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly expression: CharacterExpression;
  readonly venues: readonly WorkplaceMiniGameKind[];
  readonly cafeLine: string;
  readonly cafeOrder: Omit<CafeOrderChallenge, "kind">;
  readonly marketLine: string;
  readonly libraryLine: string;
  readonly banter: readonly [ShiftBanterChoice, ShiftBanterChoice];
}

const MAIN_CAST_DROP_INS: readonly MainCastDropInTemplate[] = [
  {
    npcId: "npc_lena",
    displayName: "Nora",
    roleLabel: "Art Student & Café Regular",
    expression: "smile",
    venues: ["cafe_barista", "library_dewey", "market_register"],
    cafeLine: "Hey—didn't realize you had tonight's counter shift! Could I get cardamom tea with honey and a sprinkle of cinnamon?",
    cafeOrder: {
      targetBase: "cardamom_tea",
      targetMilk: "honey_water",
      targetFinish: "cinnamon",
      orderHint: "Cardamom Tea · Honey · Cinnamon",
    },
    marketLine: "Grabbing charcoal pencils and a late snack before the rain gets heavier—nice seeing you behind the register.",
    libraryLine: "I'm returning two art-history folios and hunting for Alderbrook bridge photos for my sketchbook.",
    banter: [
      {
        label: "Saved your favorite window booth—how's the sketchbook?",
        response: "Half ink smudges, half breakthroughs. Seeing a friendly face behind the counter definitely helps.",
        tipBonusCents: 250,
        affinityBonus: 5,
        studyBonus: 0,
      },
      {
        label: "Extra warm today—on the house spirit!",
        response: "You're way too thoughtful. Don't forget to take a breather after the rush.",
        tipBonusCents: 200,
        affinityBonus: 4,
        studyBonus: 1,
      },
    ],
  },
  {
    npcId: "npc_classmate_a",
    displayName: "Mara",
    roleLabel: "Senior Classmate & Study Partner",
    expression: "focused",
    venues: ["library_dewey", "cafe_barista", "market_register"],
    cafeLine: "Midterm flashcards are winning right now. Hit me with espresso, steamed milk, and vanilla before I fall asleep.",
    cafeOrder: {
      targetBase: "espresso",
      targetMilk: "steamed_milk",
      targetFinish: "vanilla",
      orderHint: "Espresso · Steamed Milk · Vanilla",
    },
    marketLine: "Emergency study run! Notebook, granola, and caffeine before tonight's cram session.",
    libraryLine: "Lifesaver! Can you check these returns in and point me toward the exam reference shelf?",
    banter: [
      {
        label: "Let's trade midterm notes after my shift ends.",
        response: "Deal! I already highlighted the hardest chapters—we're both making top ten.",
        tipBonusCents: 150,
        affinityBonus: 5,
        studyBonus: 3,
      },
      {
        label: "You're way ahead of the curve, Mara—breathe.",
        response: "Haha, okay, maybe I needed to hear that. Good luck with the rest of your shift!",
        tipBonusCents: 150,
        affinityBonus: 4,
        studyBonus: 2,
      },
    ],
  },
  {
    npcId: "npc_luca",
    displayName: "Luca",
    roleLabel: "Varsity Track Senior & Vinyl Collector",
    expression: "smile",
    venues: ["market_register", "cafe_barista"],
    cafeLine: "Just wrapped dusk laps! I'd love matcha with oat milk and a warm cookie on the side.",
    cafeOrder: {
      targetBase: "matcha",
      targetMilk: "oat_milk",
      targetFinish: "warm_cookie",
      orderHint: "Matcha · Oat Milk · Warm Cookie",
    },
    marketLine: "Yo! Coach ran us ragged today—ring up these recovery snacks before my legs turn to jelly.",
    libraryLine: "Quick stop to return a music history paperback before practice.",
    banter: [
      {
        label: "Heard you're smashing your autumn split times.",
        response: "Trying! Hey, I dropped a new study mixtape ZIP on my MyPlace page if you want tracks for late nights.",
        tipBonusCents: 225,
        affinityBonus: 5,
        studyBonus: 1,
      },
      {
        label: "Spotted any rare records around town lately?",
        response: "Check BidBay tonight—some collector on Alder Ave. is offloading classic nineties albums.",
        tipBonusCents: 175,
        affinityBonus: 4,
        studyBonus: 0,
      },
    ],
  },
  {
    npcId: "npc_roxy",
    displayName: "Roxy",
    roleLabel: "Radio Club & Late-Night IM Regular",
    expression: "smile",
    venues: ["cafe_barista", "market_register"],
    cafeLine: "Broadcasting a midnight vinyl hour tonight! I need espresso, oat milk, and cinnamon to survive.",
    cafeOrder: {
      targetBase: "espresso",
      targetMilk: "oat_milk",
      targetFinish: "cinnamon",
      orderHint: "Espresso · Oat Milk · Cinnamon",
    },
    marketLine: "Need blank CD-Rs and midnight snacks for the radio booth—you're a lifesaver!",
    libraryLine: "Digging up old Alderbrook festival flyers from the reference archive for tonight's radio segment.",
    banter: [
      {
        label: "Give my shift a shout-out on tonight's broadcast!",
        response: "Done! Going out to Alderbrook's hardest-working senior—catch me on Pulse IM later.",
        tipBonusCents: 225,
        affinityBonus: 5,
        studyBonus: 0,
      },
      {
        label: "If the Radio Club needs a fresh web page, ping me.",
        response: "Wait, really?! Check WebCraft Studio—our MyPlace layout is straight out of 1999.",
        tipBonusCents: 200,
        affinityBonus: 4,
        studyBonus: 0,
      },
    ],
  },
  {
    npcId: "npc_tariq",
    displayName: "Tariq",
    roleLabel: "Orion BBS Architect & Night-Owl Coder",
    expression: "thoughtful",
    venues: ["market_register", "library_dewey", "cafe_barista"],
    cafeLine: "Debugging a dial-up relay since noon. Matcha, honey, and vanilla—brain fuel.",
    cafeOrder: {
      targetBase: "matcha",
      targetMilk: "honey_water",
      targetFinish: "vanilla",
      orderHint: "Matcha · Honey · Vanilla",
    },
    marketLine: "Stocking up on late-night supplies while the modem backs up NightBoard.",
    libraryLine: "Returning two networking manuals—nice seeing a fellow night owl behind the desk.",
    banter: [
      {
        label: "Any new HelpDesk or NightBoard gigs going up?",
        response: "Always. Keep your Orion browser bookmarks fresh—good tech tickets pay fast.",
        tipBonusCents: 200,
        affinityBonus: 5,
        studyBonus: 1,
      },
      {
        label: "Don't forget actual sleep exists, Tariq.",
        response: "Sleep is just low-priority background maintenance. Appreciate the check-in though.",
        tipBonusCents: 175,
        affinityBonus: 4,
        studyBonus: 1,
      },
    ],
  },
  {
    npcId: "npc_amara",
    displayName: "Amara",
    roleLabel: "35mm Film Photographer & Motel Neighbor",
    expression: "smile",
    venues: ["cafe_barista", "market_register"],
    cafeLine: "Hey neighbor! Warm cardamom tea with steamed milk and a warm cookie while my prints dry?",
    cafeOrder: {
      targetBase: "cardamom_tea",
      targetMilk: "steamed_milk",
      targetFinish: "warm_cookie",
      orderHint: "Cardamom Tea · Steamed Milk · Warm Cookie",
    },
    marketLine: "Motel neighbor sighting! Grabbing batteries and tea bags before heading back to Cedarway.",
    libraryLine: "Checking out a landscape photography anthology for my autumn series.",
    banter: [
      {
        label: "Cedarway courtyard looked amazing in the mist today.",
        response: "Right?! I burned half a roll on the balcony railing before coming down here.",
        tipBonusCents: 225,
        affinityBonus: 5,
        studyBonus: 0,
      },
      {
        label: "We both survived another rent week at Cedarway.",
        response: "Room 206 and 208 holding it down. Keep up the hustle, neighbor!",
        tipBonusCents: 200,
        affinityBonus: 5,
        studyBonus: 0,
      },
    ],
  },
  {
    npcId: "npc_priya",
    displayName: "Priya",
    roleLabel: "Debate Captain & Senior Drama Lead",
    expression: "focused",
    venues: ["library_dewey", "cafe_barista"],
    cafeLine: "Rehearsal ran over again! Cardamom tea, oat milk, and cinnamon—saving my voice for Act III.",
    cafeOrder: {
      targetBase: "cardamom_tea",
      targetMilk: "oat_milk",
      targetFinish: "cinnamon",
      orderHint: "Cardamom Tea · Oat Milk · Cinnamon",
    },
    marketLine: "Picking up cough drops and highlighters for the drama club cast.",
    libraryLine: "Bless you for being on desk duty—returning our Shakespeare scripts and grabbing a rhetoric guide.",
    banter: [
      {
        label: "Break a leg at the Autumn Showcase, Priya!",
        response: "Thank you! And if you want extra cash, Drama Club posted a WebCraft flyer job online.",
        tipBonusCents: 225,
        affinityBonus: 5,
        studyBonus: 2,
      },
      {
        label: "Debating your own study outline still working?",
        response: "Like magic. Try it before the Midterm—your rank will jump.",
        tipBonusCents: 175,
        affinityBonus: 4,
        studyBonus: 3,
      },
    ],
  },
];

const CAFE_REGULAR_ORDERS: readonly {
  readonly line: string;
  readonly challenge: CafeOrderChallenge;
}[] = [
  {
    line: "Evening! Could you make me an espresso with steamed milk and a dust of cinnamon?",
    challenge: {
      kind: "cafe_barista",
      targetBase: "espresso",
      targetMilk: "steamed_milk",
      targetFinish: "cinnamon",
      orderHint: "Espresso · Steamed Milk · Cinnamon",
    },
  },
  {
    line: "Chilly mist outside—a mug of cardamom tea with honey and a warm cookie sounds heavenly.",
    challenge: {
      kind: "cafe_barista",
      targetBase: "cardamom_tea",
      targetMilk: "honey_water",
      targetFinish: "warm_cookie",
      orderHint: "Cardamom Tea · Honey · Warm Cookie",
    },
  },
  {
    line: "I'd love a smooth matcha with oat milk and a drop of vanilla, please.",
    challenge: {
      kind: "cafe_barista",
      targetBase: "matcha",
      targetMilk: "oat_milk",
      targetFinish: "vanilla",
      orderHint: "Matcha · Oat Milk · Vanilla",
    },
  },
  {
    line: "Quick pick-me-up—espresso, honey, and a warm cookie to go!",
    challenge: {
      kind: "cafe_barista",
      targetBase: "espresso",
      targetMilk: "honey_water",
      targetFinish: "warm_cookie",
      orderHint: "Espresso · Honey · Warm Cookie",
    },
  },
  {
    line: "Steamed milk cardamom tea with vanilla—just how I remember autumn here.",
    challenge: {
      kind: "cafe_barista",
      targetBase: "cardamom_tea",
      targetMilk: "steamed_milk",
      targetFinish: "vanilla",
      orderHint: "Cardamom Tea · Steamed Milk · Vanilla",
    },
  },
];

const MARKET_BASKETS: readonly MarketRegisterChallenge[] = [
  {
    kind: "market_register",
    items: [
      { label: "Granola Bar", priceCents: 250 },
      { label: "Bottled Oolong Tea", priceCents: 200 },
      { label: "Pocket Tissues", priceCents: 150 },
    ],
    subtotalCents: 600,
    tenderedCents: 1000,
    expectedChangeCents: 400,
    changeOptionsCents: [300, 400, 450, 500],
  },
  {
    kind: "market_register",
    items: [
      { label: "Spiral Notebook", priceCents: 450 },
      { label: "Blue Gel Pens", priceCents: 225 },
      { label: "Canned Coffee", priceCents: 175 },
    ],
    subtotalCents: 850,
    tenderedCents: 1000,
    expectedChangeCents: 150,
    changeOptionsCents: [100, 150, 200, 250],
  },
  {
    kind: "market_register",
    items: [
      { label: "Blank CD-R 5-Pack", priceCents: 550 },
      { label: "AA Batteries", priceCents: 350 },
      { label: "Apple Juice", priceCents: 200 },
    ],
    subtotalCents: 1100,
    tenderedCents: 2000,
    expectedChangeCents: 900,
    changeOptionsCents: [800, 850, 900, 950],
  },
  {
    kind: "market_register",
    items: [
      { label: "Cup Noodles", priceCents: 175 },
      { label: "Hot Cocoa Pack", priceCents: 225 },
      { label: "Local Gazette", priceCents: 100 },
    ],
    subtotalCents: 500,
    tenderedCents: 500,
    expectedChangeCents: 0,
    changeOptionsCents: [0, 50, 100, 150],
  },
  {
    kind: "market_register",
    items: [
      { label: "35mm Color Film", priceCents: 650 },
      { label: "Mint Gum", priceCents: 125 },
      { label: "Granola Bar", priceCents: 225 },
    ],
    subtotalCents: 1000,
    tenderedCents: 2000,
    expectedChangeCents: 1000,
    changeOptionsCents: [900, 1000, 1050, 1100],
  },
];

const LIBRARY_SETS: readonly LibraryDeweyChallenge[] = [
  {
    kind: "library_dewey",
    books: [
      { title: "Autumn Sonnets & Verse", callTag: "811.5", targetWing: "literature" },
      { title: "Pacific Northwest Flora", callTag: "581.9", targetWing: "science" },
      { title: "Alderbrook Rail & Mill 1948", callTag: "979.5", targetWing: "local_history" },
    ],
    researchQuestion: "Could you point me toward the shelf for coastal botany?",
  },
  {
    kind: "library_dewey",
    books: [
      { title: "Concise World Atlas 2005", callTag: "REF-04", targetWing: "reference" },
      { title: "Principles of Optics", callTag: "535.2", targetWing: "science" },
      { title: "Collected Short Fiction", callTag: "823.9", targetWing: "literature" },
    ],
    researchQuestion: "Where do returned senior reference atlases get shelved?",
  },
  {
    kind: "library_dewey",
    books: [
      { title: "Cedar Valley Oral Histories", callTag: "979.2", targetWing: "local_history" },
      { title: "SAT & Senior Exam Handbook", callTag: "REF-12", targetWing: "reference" },
      { title: "Modern American Plays", callTag: "812.5", targetWing: "literature" },
    ],
    researchQuestion: "I'm looking for past exam prep guides—thanks for sorting these!",
  },
  {
    kind: "library_dewey",
    books: [
      { title: "Intro to Digital Circuits", callTag: "621.3", targetWing: "science" },
      { title: "Canal Bridge Blueprints", callTag: "979.8", targetWing: "local_history" },
      { title: "Dictionary of Literary Terms", callTag: "REF-08", targetWing: "reference" },
    ],
    researchQuestion: "Returning these before fifth period—hope the cart isn't too heavy!",
  },
];

function seededInt(seed: string, mod: number): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) % Math.max(1, mod);
}

function buildSilhouetteEncounter(params: {
  readonly slotIndex: 0 | 1 | 2;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly seedPrefix: string;
  readonly silhouetteIndex: number;
}): ShiftCustomerEncounter {
  const def =
    INITIAL_SILHOUETTE_TOWNFOLK[
      params.silhouetteIndex % INITIAL_SILHOUETTE_TOWNFOLK.length
    ]!;

  if (params.miniGameKind === "cafe_barista") {
    const pick =
      CAFE_REGULAR_ORDERS[
        seededInt(`${params.seedPrefix}_cafe_${params.slotIndex}`, CAFE_REGULAR_ORDERS.length)
      ]!;
    return {
      slotIndex: params.slotIndex,
      actorKind: "silhouette_regular",
      actorId: def.silhouetteId,
      displayName: def.displayName,
      roleLabel: def.roleLabel,
      expression: "neutral",
      visualPreset: def.visualPreset,
      rimAccentHex: def.rimAccentHex,
      openingLine: pick.line,
      challenge: pick.challenge,
      banterChoices: [
        {
          label: "Nice seeing you again—stay warm out there.",
          response: `Appreciate that! By the way: ${def.signatureRumor}`,
          tipBonusCents: 150,
          affinityBonus: 0,
          studyBonus: 0,
        },
        {
          label: "Coming right up—freshly brewed.",
          response: "Smells incredible already. You've got real counter speed.",
          tipBonusCents: 125,
          affinityBonus: 0,
          studyBonus: 0,
        },
      ],
      baseTipCents: 225,
    };
  }

  if (params.miniGameKind === "market_register") {
    const basket =
      MARKET_BASKETS[
        seededInt(`${params.seedPrefix}_mkt_${params.slotIndex}`, MARKET_BASKETS.length)
      ]!;
    return {
      slotIndex: params.slotIndex,
      actorKind: "silhouette_regular",
      actorId: def.silhouetteId,
      displayName: def.displayName,
      roleLabel: def.roleLabel,
      expression: "neutral",
      visualPreset: def.visualPreset,
      rimAccentHex: def.rimAccentHex,
      openingLine: `Afternoon! Just these three items—here's $${(basket.tenderedCents / 100).toFixed(2)}.`,
      challenge: basket,
      banterChoices: [
        {
          label: "Need a paper bag for the walk home?",
          response: `Yes please! Oh—word around Alder Ave.: ${def.signatureRumor}`,
          tipBonusCents: 150,
          affinityBonus: 0,
          studyBonus: 0,
        },
        {
          label: "All set—have a smooth evening!",
          response: "Thanks, kid. Keep up the great work!",
          tipBonusCents: 100,
          affinityBonus: 0,
          studyBonus: 0,
        },
      ],
      baseTipCents: 175,
    };
  }

  const set =
    LIBRARY_SETS[
      seededInt(`${params.seedPrefix}_lib_${params.slotIndex}`, LIBRARY_SETS.length)
    ]!;
  return {
    slotIndex: params.slotIndex,
    actorKind: "silhouette_regular",
    actorId: def.silhouetteId,
    displayName: def.displayName,
    roleLabel: def.roleLabel,
    expression: "neutral",
    visualPreset: def.visualPreset,
    rimAccentHex: def.rimAccentHex,
    openingLine: set.researchQuestion,
    challenge: set,
    banterChoices: [
      {
        label: "I'll log those straight back to their shelves.",
        response: `Much appreciated! Also: ${def.signatureRumor}`,
        tipBonusCents: 100,
        affinityBonus: 0,
        studyBonus: 2,
      },
      {
        label: "Let me know if you need the archive index too.",
        response: "Ms. Holloway wasn't exaggerating—best student aide this semester.",
        tipBonusCents: 75,
        affinityBonus: 0,
        studyBonus: 3,
      },
    ],
    baseTipCents: 125,
  };
}

function buildMainCastEncounter(params: {
  readonly slotIndex: 0 | 1 | 2;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly seedPrefix: string;
  readonly template: MainCastDropInTemplate;
}): ShiftCustomerEncounter {
  const { template, miniGameKind } = params;
  if (miniGameKind === "cafe_barista") {
    return {
      slotIndex: params.slotIndex,
      actorKind: "main_cast",
      actorId: template.npcId,
      displayName: template.displayName,
      roleLabel: template.roleLabel,
      expression: template.expression,
      openingLine: template.cafeLine,
      challenge: {
        kind: "cafe_barista",
        ...template.cafeOrder,
      },
      banterChoices: template.banter,
      baseTipCents: 300,
    };
  }

  if (miniGameKind === "market_register") {
    const basket =
      MARKET_BASKETS[
        seededInt(`${params.seedPrefix}_cast_mkt`, MARKET_BASKETS.length)
      ]!;
    return {
      slotIndex: params.slotIndex,
      actorKind: "main_cast",
      actorId: template.npcId,
      displayName: template.displayName,
      roleLabel: template.roleLabel,
      expression: template.expression,
      openingLine: `${template.marketLine} Here's $${(basket.tenderedCents / 100).toFixed(2)}.`,
      challenge: basket,
      banterChoices: template.banter,
      baseTipCents: 250,
    };
  }

  const set =
    LIBRARY_SETS[
      seededInt(`${params.seedPrefix}_cast_lib`, LIBRARY_SETS.length)
    ]!;
  return {
    slotIndex: params.slotIndex,
    actorKind: "main_cast",
    actorId: template.npcId,
    displayName: template.displayName,
    roleLabel: template.roleLabel,
    expression: template.expression,
    openingLine: template.libraryLine,
    challenge: set,
    banterChoices: template.banter,
    baseTipCents: 200,
  };
}

export function generateShiftEncounterPlan(params: {
  readonly jobId: string;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly dayNumber: number;
  readonly shiftNumber: number;
}): ShiftEncounterPlan {
  const seedPrefix = `shift_${params.dayNumber}_${params.jobId}_${params.shiftNumber}`;
  const eligibleCast = MAIN_CAST_DROP_INS.filter((c) =>
    c.venues.includes(params.miniGameKind),
  );

  // 80% chance of a main-cast visit so the player reliably enjoys seeing friends at work
  const hasMainCastVisit =
    eligibleCast.length > 0 && seededInt(`${seedPrefix}_visit_roll`, 10) < 8;
  const mainCastSlot: 1 | 2 = seededInt(`${seedPrefix}_slot`, 2) === 0 ? 1 : 2;
  const chosenCast = hasMainCastVisit
    ? eligibleCast[seededInt(`${seedPrefix}_cast`, eligibleCast.length)]!
    : null;

  const baseSilIdx = seededInt(
    `${seedPrefix}_sil_base`,
    INITIAL_SILHOUETTE_TOWNFOLK.length,
  );

  const slot0 = buildSilhouetteEncounter({
    slotIndex: 0,
    miniGameKind: params.miniGameKind,
    seedPrefix,
    silhouetteIndex: baseSilIdx,
  });

  const slot1 =
    chosenCast && mainCastSlot === 1
      ? buildMainCastEncounter({
          slotIndex: 1,
          miniGameKind: params.miniGameKind,
          seedPrefix,
          template: chosenCast,
        })
      : buildSilhouetteEncounter({
          slotIndex: 1,
          miniGameKind: params.miniGameKind,
          seedPrefix,
          silhouetteIndex: baseSilIdx + 3,
        });

  const slot2 =
    chosenCast && mainCastSlot === 2
      ? buildMainCastEncounter({
          slotIndex: 2,
          miniGameKind: params.miniGameKind,
          seedPrefix,
          template: chosenCast,
        })
      : buildSilhouetteEncounter({
          slotIndex: 2,
          miniGameKind: params.miniGameKind,
          seedPrefix,
          silhouetteIndex: baseSilIdx + 6,
        });

  return {
    jobId: params.jobId,
    miniGameKind: params.miniGameKind,
    dayNumber: params.dayNumber,
    shiftNumber: params.shiftNumber,
    encounters: [slot0, slot1, slot2],
    mainCastVisitorId: chosenCast?.npcId ?? null,
  };
}
