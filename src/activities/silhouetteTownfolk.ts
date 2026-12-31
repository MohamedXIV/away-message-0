import { getClockParts } from "../simulation/clock/worldClock";

export type SilhouetteVisualPreset =
  | "flat_cap_satchel"
  | "violin_case_coat"
  | "courier_cap_pack"
  | "camera_strap_scarf"
  | "headphones_beanie"
  | "sunhat_tote"
  | "windbreaker_whistle"
  | "newsboy_portfolio"
  | "baker_apron_thermos"
  | "glasses_longcoat";

export interface SilhouetteStageBeat {
  readonly stage: 0 | 1 | 2;
  readonly greeting: string;
  readonly choices: readonly [
    {
      readonly label: string;
      readonly reply: string;
      readonly perkNotice?: string;
      readonly studyDelta?: number;
      readonly tipHint?: string;
    },
    {
      readonly label: string;
      readonly reply: string;
      readonly perkNotice?: string;
      readonly studyDelta?: number;
      readonly tipHint?: string;
    },
  ];
}

export interface SilhouetteTownfolkDefinition {
  readonly silhouetteId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly visualPreset: SilhouetteVisualPreset;
  readonly rimAccentHex: string;
  readonly favoritePlaces: readonly string[];
  readonly activeStartMinute: number;
  readonly activeEndMinute: number;
  readonly stageOffsets: readonly { readonly leftPct: number; readonly scale: number }[];
  readonly signatureRumor: string;
  readonly stages: readonly [
    SilhouetteStageBeat,
    SilhouetteStageBeat,
    SilhouetteStageBeat,
  ];
}

export interface SilhouetteArcState {
  readonly silhouetteId: string;
  readonly stage: 0 | 1 | 2 | 3;
  readonly encounters: number;
  readonly lastSpokenDay: number | null;
}

export interface ProjectedAmbientSilhouette {
  readonly silhouetteId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly visualPreset: SilhouetteVisualPreset;
  readonly rimAccentHex: string;
  readonly stage: 0 | 1 | 2 | 3;
  readonly encounters: number;
  readonly spokeToday: boolean;
  readonly leftPct: number;
  readonly scale: number;
  readonly activeBeat: SilhouetteStageBeat;
  readonly completedEpilogueLine: string;
}

export const INITIAL_SILHOUETTE_TOWNFOLK: readonly SilhouetteTownfolkDefinition[] = [
  {
    silhouetteId: "sil_postal_arthur",
    displayName: "Arthur",
    roleLabel: "Retired Postal Carrier",
    visualPreset: "flat_cap_satchel",
    rimAccentHex: "#d9a05b",
    favoritePlaces: ["place_neighborhood", "place_starlight_cafe"],
    activeStartMinute: 450,
    activeEndMinute: 1080,
    stageOffsets: [
      { leftPct: 22, scale: 0.96 },
      { leftPct: 76, scale: 0.92 },
    ],
    signatureRumor: "Someone from Cedar Ave. just listed mint 1990s jazz CDs on BidBay.",
    stages: [
      {
        stage: 0,
        greeting: "Morning, kid. Thirty years walking Alderbrook routes and my boots still wake me at six.",
        choices: [
          {
            label: "Still collecting old mailroom stamps?",
            reply: "Ha! Vinyl sleeves and jazz CDs now. If you spot a blue case on BidBay, grab it fast.",
            tipHint: "BidBay hint: vintage jazz CDs resell well this week.",
          },
          {
            label: "Any quiet corners left on your old route?",
            reply: "Lantern & Steam before the evening rush. Best cardamom tea in the county.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Hey, familiar face! I sorted my attic crates last night—found two mint Walkman cases.",
        choices: [
          {
            label: "People online pay real money for those.",
            reply: "That's what the kids at Byte & Circuit told me. Maybe I'll put one on BidBay tonight.",
            tipHint: "Arthur may list vintage audio gear on BidBay.",
          },
          {
            label: "Sounds like a museum up there.",
            reply: "Half museum, half radio shack. Keep your eyes sharp—good finds hide in plain sight.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "You've got real hustle balancing senior year and shifts. Here—an old route tip for you.",
        choices: [
          {
            label: "Always appreciate your advice, Arthur.",
            reply: "On exam weeks, ask your manager for an Exam Study Pass. Good bosses respect honest notice.",
            perkNotice: "Arthur shared his small-town survival wisdom (+2 Study Focus).",
            studyDelta: 2,
          },
          {
            label: "I'll save you the corner stool next shift.",
            reply: "Deal. Cardamom tea, splash of honey—you already know my order by heart.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_violin_mei",
    displayName: "Mei",
    roleLabel: "Conservatory Violinist",
    visualPreset: "violin_case_coat",
    rimAccentHex: "#c98bb9",
    favoritePlaces: ["place_starlight_cafe", "place_neighborhood"],
    activeStartMinute: 840,
    activeEndMinute: 1350,
    stageOffsets: [
      { leftPct: 74, scale: 0.94 },
      { leftPct: 26, scale: 0.95 },
    ],
    signatureRumor: "NightBoard's Music & Film board is paying for thoughtful autumn concert reviews.",
    stages: [
      {
        stage: 0,
        greeting: "Sorry—am I blocking the doorway with this violin case? My autumn jury is in two weeks.",
        choices: [
          {
            label: "Not at all. What piece are you preparing?",
            reply: "A late-romantic sonata. My bow hand shakes whenever I skip afternoon tea.",
          },
          {
            label: "Good luck—Midterms have all of us stressed.",
            reply: "Solidarity in October panic. At least the rain sounds nice against the glass.",
            studyDelta: 1,
          },
        ],
      },
      {
        stage: 1,
        greeting: "Oh, it's you again! I finally nailed the third movement transition without stopping.",
        choices: [
          {
            label: "That calls for a celebration pastry.",
            reply: "Only if it's warm cinnamon. Maybe I'll put a little acoustic clip on MyPlace later.",
          },
          {
            label: "You should post your recital flyer on NightBoard.",
            reply: "Good idea! Half the town reads NightBoard's Music & Film threads after dinner.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "My jury audition went better than I dreamed! Thank you for always cheering me on.",
        choices: [
          {
            label: "You earned every bit of applause, Mei.",
            reply: "I scribbled a memory-chunking trick musicians use for long scores—works great for exams too.",
            perkNotice: "Mei taught you her recital memorization method (+3 Study Score).",
            studyDelta: 3,
          },
          {
            label: "Next round of honey tea is on the house.",
            reply: "You're officially my favorite person behind the counter in Alderbrook.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_bike_devon",
    displayName: "Devon",
    roleLabel: "Alderbrook Bike Courier",
    visualPreset: "courier_cap_pack",
    rimAccentHex: "#66b2a0",
    favoritePlaces: ["place_neighborhood", "place_starlight_cafe"],
    activeStartMinute: 540,
    activeEndMinute: 1200,
    stageOffsets: [
      { leftPct: 30, scale: 0.96 },
      { leftPct: 69, scale: 0.93 },
    ],
    signatureRumor: "Byte & Circuit always posts urgent SKU data-entry gigs on HelpDesk mid-week.",
    stages: [
      {
        stage: 0,
        greeting: "Whew—pedaled up Ridge Hill in six minutes flat. Got a stack of TechMart parcels on my back.",
        choices: [
          {
            label: "Busy delivery week?",
            reply: "Everyone's upgrading RAM and burning CDs before winter. Good time to flip parts on BidBay.",
          },
          {
            label: "Respect. That hill destroys my calves.",
            reply: "Low gear and loud MP3s—that's the secret. Catch you on the next run!",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Yo! Delivered a padded envelope to Cedarway Motel earlier—that your hallway mailbox?",
        choices: [
          {
            label: "Room 206! Thanks for keeping parcels dry.",
            reply: "Always tuck them under the awning when mist rolls in. Keep that Orion rig humming.",
          },
          {
            label: "Did someone order vintage hardware again?",
            reply: "Yep—half the motel trades discs and IDE cables now.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "Hey legend—my messenger collective needs a clean HTML flyer next week. You do WebCraft?",
        choices: [
          {
            label: "Check WebCraft Studio—I'm taking commissions.",
            reply: "Sick! I'll tell the shop owners on Alder Ave. to send their MyPlace pages your way.",
            perkNotice: "Devon spread word of your 2005 web design hustle around Alder Ave.",
          },
          {
            label: "Whenever I'm not buried in class notes.",
            reply: "Senior year grind is real. Grab an extra granola bar before your next shift.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_night_photo_elena",
    displayName: "Elena",
    roleLabel: "35mm Film Lab Tech",
    visualPreset: "camera_strap_scarf",
    rimAccentHex: "#8aa7d6",
    favoritePlaces: ["place_starlight_cafe", "place_neighborhood"],
    activeStartMinute: 960,
    activeEndMinute: 1390,
    stageOffsets: [
      { leftPct: 24, scale: 0.94 },
      { leftPct: 78, scale: 0.92 },
    ],
    signatureRumor: "Amara drops off stunning monochrome rolls—film cameras fetch top bids on BidBay.",
    stages: [
      {
        stage: 0,
        greeting: "My fingers still smell like stop-bath chemical. Nothing resets the senses like dusk air.",
        choices: [
          {
            label: "Developing a lot of autumn rolls?",
            reply: "Tons. Amber streetlights on wet pavement look unreal on 400-speed film.",
          },
          {
            label: "Do you know Amara from Cedarway Motel?",
            reply: "Best eye in town. She comes in with three rolls every Tuesday.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Evening! I printed a test contact sheet of Canal Bridge—caught the café lanterns glowing.",
        choices: [
          {
            label: "You should share scans on NightBoard.",
            reply: "Once my dial-up stops timing out! Maybe I need someone from HelpDesk to check my modem.",
          },
          {
            label: "Must feel magic watching photos appear.",
            reply: "Every single time. Slow things are worth doing carefully.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "You've got a calm rhythm even during the dinner rush. I saved a spare darkroom tip for you.",
        choices: [
          {
            label: "Tell me—I'm all ears.",
            reply: "If a 35mm rangefinder pops up under $28 on BidBay, clean the lens notes and relist it. Collectors love it.",
            tipHint: "BidBay tip: 35mm film cameras carry high collector margins.",
          },
          {
            label: "Hope the night shift stays mellow, Elena.",
            reply: "You too. Keep that steady pace.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_arcade_toby",
    displayName: "Toby",
    roleLabel: "Handheld & PC Tinkerer",
    visualPreset: "headphones_beanie",
    rimAccentHex: "#69b7e8",
    favoritePlaces: ["place_neighborhood", "place_school"],
    activeStartMinute: 780,
    activeEndMinute: 1260,
    stageOffsets: [
      { leftPct: 72, scale: 0.95 },
      { leftPct: 28, scale: 0.92 },
    ],
    signatureRumor: "Retro game cartridges and spare SDRAM sticks spike in BidBay value on weekends.",
    stages: [
      {
        stage: 0,
        greeting: "Wait—don't tell me. You're running an Orion desktop with a CRT monitor, right? Respect.",
        choices: [
          {
            label: "Trying to upgrade it one paycheck at a time.",
            reply: "Smart move. Install ZipMate and SafeSweep early—online HelpDesk gigs pay way better once you have them.",
          },
          {
            label: "How could you possibly tell?",
            reply: "Total dial-up posture. Takes one to know one.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Yo! Did you see the flame war on NightBoard over RPG soundtracks? Mods had to lock three threads.",
        choices: [
          {
            label: "I've been helping moderate the boards actually.",
            reply: "Hero work! Keep the spam bots out and people actually read the game reviews.",
          },
          {
            label: "Classic 2005 forum energy.",
            reply: "Pure chaos. Still better than homework.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "Found an old IRQ troubleshooting cheat sheet in my backpack—figured you'd use it on HelpDesk.",
        choices: [
          {
            label: "Clutch! That'll save me on tech tickets.",
            reply: "Remember: 56k drops are usually line noise or IRQ conflicts, slow boots are low RAM or spyware!",
            perkNotice: "Toby shared his 2005 PC repair cheat sheet (+2 Study Score).",
            studyDelta: 2,
          },
          {
            label: "Let's trade mixtapes sometime, Toby.",
            reply: "Bet. I'll burn you a chiptune CD-R next week.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_botanist_clara",
    displayName: "Clara",
    roleLabel: "Greenhouse Florist",
    visualPreset: "sunhat_tote",
    rimAccentHex: "#87bd7d",
    favoritePlaces: ["place_school", "place_starlight_cafe"],
    activeStartMinute: 600,
    activeEndMinute: 1140,
    stageOffsets: [
      { leftPct: 24, scale: 0.94 },
      { leftPct: 76, scale: 0.91 },
    ],
    signatureRumor: "Pressed cedar leaves and local botany guides belong in the Natural Science wing at Ridge Library.",
    stages: [
      {
        stage: 0,
        greeting: "Oh, pardon the soil on my tote! I'm returning two botanical field guides before they're overdue.",
        choices: [
          {
            label: "Those go straight to Natural Science.",
            reply: "You really know the shelves! Most folks drop them in Local History by mistake.",
          },
          {
            label: "Are those fresh cedar clippings?",
            reply: "Yes—nothing clears a stuffy study room like crushed cedar needles.",
            studyDelta: 1,
          },
        ],
      },
      {
        stage: 1,
        greeting: "Hello again! I brought Lantern & Steam fresh rosemary sprigs for their counter vase.",
        choices: [
          {
            label: "That's why the café smells so cozy today.",
            reply: "Kenji trades me oat-milk matcha whenever I drop off herbs. Fair small-town barter!",
          },
          {
            label: "Do you sell dried bouquets online?",
            reply: "I've been thinking about commissioning a tiny WebCraft page for my greenhouse.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "You always bring such gentle energy to your shifts. Take a sprig of rosemary for your motel desk!",
        choices: [
          {
            label: "Thank you, Clara—it smells wonderful.",
            reply: "Old herbalist lore says rosemary sharpens exam recall. Good luck on your next ranking!",
            perkNotice: "Clara gifted fresh study rosemary (+3 Study Score).",
            studyDelta: 3,
          },
          {
            label: "I'll put it right beside my Orion CRT.",
            reply: "A little green beside the glowing glass—perfect balance.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_coach_hal",
    displayName: "Coach Hal",
    roleLabel: "Track Assistant Coach",
    visualPreset: "windbreaker_whistle",
    rimAccentHex: "#d67a5c",
    favoritePlaces: ["place_neighborhood", "place_school"],
    activeStartMinute: 450,
    activeEndMinute: 960,
    stageOffsets: [
      { leftPct: 68, scale: 0.98 },
      { leftPct: 26, scale: 0.95 },
    ],
    signatureRumor: "Luca runs extra dusk laps before stopping by Cedar Market for snacks.",
    stages: [
      {
        stage: 0,
        greeting: "Keep those shoulders loose! Working part-time and carrying a senior schedule takes real stamina.",
        choices: [
          {
            label: "Trying not to burn out before Midterms.",
            reply: "Pacing wins the mile, kid. Rest at Room 206 before your energy tanks.",
          },
          {
            label: "How's Luca looking for the autumn meet?",
            reply: "Fastest split times in three years—if he doesn't stay up all night spinning vinyl.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Hey! Saw you handling the counter rush without blinking. Good composure under the clock.",
        choices: [
          {
            label: "Three customers at a time—just like intervals.",
            reply: "Ha! Now you're talking my language. Streak bonuses stack up just like training days.",
          },
          {
            label: "Grabbing your usual granola bar, Coach?",
            reply: "Two of them! Exact change in my windbreaker pocket.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "Your work ethic hasn't gone unnoticed around town. Managers talk to each other in Alderbrook.",
        choices: [
          {
            label: "Appreciate that, Coach Hal.",
            reply: "Stay consistent and you'll hit Shift Lead in no time. Proud of you, senior.",
            perkNotice: "Coach Hal's encouragement boosted your focus (+2 Study Score).",
            studyDelta: 2,
          },
          {
            label: "See you after fifth period!",
            reply: "Keep that head up!",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_zine_jules",
    displayName: "Jules",
    roleLabel: "Indie Zine Editor",
    visualPreset: "newsboy_portfolio",
    rimAccentHex: "#d9926c",
    favoritePlaces: ["place_school", "place_starlight_cafe"],
    activeStartMinute: 810,
    activeEndMinute: 1320,
    stageOffsets: [
      { leftPct: 75, scale: 0.94 },
      { leftPct: 24, scale: 0.94 },
    ],
    signatureRumor: "Well-written reviews on NightBoard earn instant freelance zine payouts.",
    stages: [
      {
        stage: 0,
        greeting: "Got a photocopier jam at the library twice today. Printing an indie zine in 2005 is pure warfare.",
        choices: [
          {
            label: "What's in this month's issue?",
            reply: "Local band reviews, movie essays, and haunted dial-up stories. Pitch me a review on NightBoard!",
          },
          {
            label: "I can help unjam tray two if you need.",
            reply: "You're a lifesaver. Librarians look scary when the toner squeaks.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Hey! Read your takes online—you've got an actual voice, not just recycled press blurbs.",
        choices: [
          {
            label: "Writing reviews beats staring at empty walls.",
            reply: "Keep publishing on NightBoard—our readers love honest 2005 movie and game verdicts.",
          },
          {
            label: "Need a matching MyPlace page for the zine?",
            reply: "Oh, definitely! Keep an eye on WebCraft Studio for my layout brief.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "Issue #14 sold out at Lantern & Steam! Couldn't have pulled the autumn print together without you.",
        choices: [
          {
            label: "Here's to Issue #15, Jules.",
            reply: "I tucked an annotated essay guide in the back—helps with Senior English midterms too!",
            perkNotice: "Jules gifted an essay craft zine (+3 Study Score).",
            studyDelta: 3,
          },
          {
            label: "Save me a stapled copy for Room 206.",
            reply: "Signed and numbered #01 just for you.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_baker_nadia",
    displayName: "Nadia",
    roleLabel: "Dawn Shift Baker",
    visualPreset: "baker_apron_thermos",
    rimAccentHex: "#e3b76d",
    favoritePlaces: ["place_neighborhood", "place_starlight_cafe"],
    activeStartMinute: 420,
    activeEndMinute: 900,
    stageOffsets: [
      { leftPct: 26, scale: 0.95 },
      { leftPct: 72, scale: 0.93 },
    ],
    signatureRumor: "Lantern & Steam cookies come fresh from Nadia's ovens every morning.",
    stages: [
      {
        stage: 0,
        greeting: "Flour on my sleeves before sunrise—that's how you know the cardamom buns rose right.",
        choices: [
          {
            label: "So you're the genius behind the café cookies!",
            reply: "Guilty! Pair one with warm espresso and watch any grumpy customer smile.",
          },
          {
            label: "Early mornings must be brutal.",
            reply: "Quiet streets make it worth it. Just me, the mist, and the bakery radio.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Hi there! Dropping off a fresh crate for Kenji before heading home to nap.",
        choices: [
          {
            label: "Customers always ask for the warm cookies.",
            reply: "Tell them to grab two before eight—once Nora and Mara show up, the tray vanishes.",
          },
          {
            label: "Get some good rest, Nadia.",
            reply: "You too—don't let late-night dial-up steal all your sleep!",
          },
        ],
      },
      {
        stage: 2,
        greeting: "I set aside a warm cinnamon twist wrapped in wax paper for your break!",
        choices: [
          {
            label: "You're the best, Nadia—thank you!",
            reply: "Us part-timers and night bakers have to look out for each other in this town.",
            perkNotice: "Nadia's cinnamon twist lifted your spirits (+2 Study Focus).",
            studyDelta: 2,
          },
          {
            label: "I'll share a slice during study hour.",
            reply: "Best fuel for senior year.",
          },
        ],
      },
    ],
  },
  {
    silhouetteId: "sil_watchmaker_omar",
    displayName: "Omar",
    roleLabel: "Old-Town Watchmaker",
    visualPreset: "glasses_longcoat",
    rimAccentHex: "#b8a07a",
    favoritePlaces: ["place_starlight_cafe", "place_school"],
    activeStartMinute: 870,
    activeEndMinute: 1360,
    stageOffsets: [
      { leftPct: 77, scale: 0.94 },
      { leftPct: 22, scale: 0.93 },
    ],
    signatureRumor: "Time management is everything—balancing 2-3 scheduled shifts leaves room for top student rank.",
    stages: [
      {
        stage: 0,
        greeting: "A good mechanical watch and a busy student share one secret: neither should run too fast.",
        choices: [
          {
            label: "Words to live by in October.",
            reply: "Indeed. Listen to the rhythm of the day—classes, a shift, then a quiet lamp at night.",
          },
          {
            label: "Still repairing vintage wristwatches downtown?",
            reply: "Every day. People think digital clocks killed gears, yet my workbench stays full.",
          },
        ],
      },
      {
        stage: 1,
        greeting: "Good evening. I noticed how neatly you balance work and study—not an easy gear ratio.",
        choices: [
          {
            label: "Trying to keep rent paid and grades up.",
            reply: "And doing it with grace. Take pride in every shift you finish cleanly.",
          },
          {
            label: "Spiced tea with honey again tonight?",
            reply: "My word—you remembered. A true craftsman's attention to detail.",
          },
        ],
      },
      {
        stage: 2,
        greeting: "I brought an old brass bookmark from my shop—for a student who respects time.",
        choices: [
          {
            label: "I'll keep it in my study notebook, Mr. Omar.",
            reply: "May every hour you invest return to you tenfold.",
            perkNotice: "Omar gifted an heirloom brass bookmark (+3 Study Score).",
            studyDelta: 3,
          },
          {
            label: "Thank you for always visiting our counter.",
            reply: "Alderbrook feels warmer with folks like you keeping the lights on.",
          },
        ],
      },
    ],
  },
];

export function createInitialSilhouetteProgress(): readonly SilhouetteArcState[] {
  return INITIAL_SILHOUETTE_TOWNFOLK.map((def) => ({
    silhouetteId: def.silhouetteId,
    stage: 0,
    encounters: 0,
    lastSpokenDay: null,
  }));
}

export function findSilhouetteDefinition(
  silhouetteId: string,
): SilhouetteTownfolkDefinition | null {
  return (
    INITIAL_SILHOUETTE_TOWNFOLK.find((s) => s.silhouetteId === silhouetteId) ??
    null
  );
}

function deterministicHash(seedText: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function listAmbientSilhouettesAtPlace(params: {
  readonly placeId: string | null;
  readonly totalGameMinutes: number;
  readonly progress: readonly SilhouetteArcState[];
}): readonly ProjectedAmbientSilhouette[] {
  if (!params.placeId || params.placeId === "place_home") {
    return [];
  }

  const parts = getClockParts(params.totalGameMinutes);
  const eligible = INITIAL_SILHOUETTE_TOWNFOLK.filter(
    (def) =>
      def.favoritePlaces.includes(params.placeId!) &&
      parts.minuteOfDay >= def.activeStartMinute &&
      parts.minuteOfDay <= def.activeEndMinute,
  );

  if (eligible.length === 0) {
    return [];
  }

  // Rotate deterministically by day & 3-hour block so the town feels alive without flickering every minute
  const timeBlock = Math.floor(parts.minuteOfDay / 180);
  const sorted = [...eligible].sort((a, b) => {
    const scoreA = deterministicHash(`${parts.dayNumber}_${timeBlock}_${params.placeId}_${a.silhouetteId}`);
    const scoreB = deterministicHash(`${parts.dayNumber}_${timeBlock}_${params.placeId}_${b.silhouetteId}`);
    return scoreA - scoreB;
  });

  const selected = sorted.slice(0, 2);

  return selected.map((def, idx) => {
    const arc = params.progress.find(
      (entry) => entry.silhouetteId === def.silhouetteId,
    ) ?? {
      silhouetteId: def.silhouetteId,
      stage: 0 as const,
      encounters: 0,
      lastSpokenDay: null,
    };

    const beatIndex = Math.min(2, arc.stage) as 0 | 1 | 2;
    const offset = def.stageOffsets[idx] ?? { leftPct: idx === 0 ? 22 : 76, scale: 0.94 };

    return {
      silhouetteId: def.silhouetteId,
      displayName: def.displayName,
      roleLabel: def.roleLabel,
      visualPreset: def.visualPreset,
      rimAccentHex: def.rimAccentHex,
      stage: arc.stage,
      encounters: arc.encounters,
      spokeToday: arc.lastSpokenDay === parts.dayNumber,
      leftPct: offset.leftPct,
      scale: offset.scale,
      activeBeat: def.stages[beatIndex],
      completedEpilogueLine: `${def.displayName} waves warmly from across the room. "${def.signatureRumor}"`,
    };
  });
}

export interface SilhouetteInteractionOutcome {
  readonly ok: boolean;
  readonly replyText: string;
  readonly notice: string;
  readonly studyDelta: number;
  readonly progress: readonly SilhouetteArcState[];
  readonly newStage: 0 | 1 | 2 | 3;
}

export function resolveSilhouetteInteraction(params: {
  readonly silhouetteId: string;
  readonly choiceIndex: 0 | 1;
  readonly dayNumber: number;
  readonly progress: readonly SilhouetteArcState[];
}): SilhouetteInteractionOutcome {
  const def = findSilhouetteDefinition(params.silhouetteId);
  if (!def) {
    return {
      ok: false,
      replyText: "",
      notice: "Townfolk regular not found.",
      studyDelta: 0,
      progress: params.progress,
      newStage: 0,
    };
  }

  const existing = params.progress.find(
    (entry) => entry.silhouetteId === def.silhouetteId,
  ) ?? {
    silhouetteId: def.silhouetteId,
    stage: 0 as const,
    encounters: 0,
    lastSpokenDay: null,
  };

  if (existing.stage >= 3) {
    const updated = upsertSilhouetteProgress(params.progress, {
      ...existing,
      encounters: existing.encounters + 1,
      lastSpokenDay: params.dayNumber,
    });
    return {
      ok: true,
      replyText: def.signatureRumor,
      notice: `Chatted with ${def.displayName} (Regular).`,
      studyDelta: 0,
      progress: updated,
      newStage: 3,
    };
  }

  const stageIndex: 0 | 1 | 2 = existing.stage === 2 ? 2 : existing.stage === 1 ? 1 : 0;
  const beat = def.stages[stageIndex];
  const choice = beat.choices[params.choiceIndex] ?? beat.choices[0];
  const alreadySpokeToday = existing.lastSpokenDay === params.dayNumber;
  const nextStage = (
    alreadySpokeToday ? existing.stage : Math.min(3, existing.stage + 1)
  ) as 0 | 1 | 2 | 3;
  const studyDelta = alreadySpokeToday ? 0 : (choice.studyDelta ?? 0);

  const updated = upsertSilhouetteProgress(params.progress, {
    silhouetteId: def.silhouetteId,
    stage: nextStage,
    encounters: existing.encounters + 1,
    lastSpokenDay: params.dayNumber,
  });

  const notice =
    choice.perkNotice ??
    choice.tipHint ??
    `Chatted with ${def.displayName} (${def.roleLabel} · Story ${nextStage}/3).`;

  return {
    ok: true,
    replyText: choice.reply,
    notice,
    studyDelta,
    progress: updated,
    newStage: nextStage,
  };
}

export function advanceSilhouetteFromShiftEncounter(params: {
  readonly silhouetteIds: readonly string[];
  readonly dayNumber: number;
  readonly progress: readonly SilhouetteArcState[];
}): readonly SilhouetteArcState[] {
  let next = params.progress;
  for (const id of params.silhouetteIds) {
    const def = findSilhouetteDefinition(id);
    if (!def) {
      continue;
    }
    const existing = next.find((entry) => entry.silhouetteId === id) ?? {
      silhouetteId: id,
      stage: 0 as const,
      encounters: 0,
      lastSpokenDay: null,
    };
    const nextStage = (
      existing.lastSpokenDay === params.dayNumber
        ? existing.stage
        : Math.min(3, existing.stage + 1)
    ) as 0 | 1 | 2 | 3;
    next = upsertSilhouetteProgress(next, {
      silhouetteId: id,
      stage: nextStage,
      encounters: existing.encounters + 1,
      lastSpokenDay: params.dayNumber,
    });
  }
  return next;
}

function upsertSilhouetteProgress(
  list: readonly SilhouetteArcState[],
  updated: SilhouetteArcState,
): readonly SilhouetteArcState[] {
  const exists = list.some((e) => e.silhouetteId === updated.silhouetteId);
  if (exists) {
    return list.map((e) =>
      e.silhouetteId === updated.silhouetteId ? updated : e,
    );
  }
  return [...list, updated];
}
