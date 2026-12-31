import { INITIAL_LIVING_CHARACTERS } from "../characters/livingCharacterRoster";
import { getClockParts } from "../simulation/clock/worldClock";

export type PulsePresenceStatus = "online" | "away" | "busy" | "offline" | "invisible";

export interface PulseChoiceOption {
  readonly choiceId: string;
  readonly label: string;
  readonly playerText: string;
  readonly replyText: string;
  readonly replyLinkUrl?: string;
  readonly replyLinkLabel?: string;
  readonly nextStage: number;
  readonly unlocksBuddyHandle?: string;
}

export interface PulseMessageRecord {
  readonly messageId: string;
  readonly senderKind: "player" | "buddy" | "system";
  readonly senderHandle: string;
  readonly senderName: string;
  readonly text: string;
  readonly dayNumber: number;
  readonly timeLabel: string;
  readonly linkUrl?: string;
  readonly linkLabel?: string;
}

export interface PulsePendingReply {
  readonly buddyHandle: string;
  readonly choiceId: string;
  readonly replyText: string;
  readonly replyLinkUrl?: string;
  readonly replyLinkLabel?: string;
  readonly nextStage: number;
  readonly queuedAtGameMinute: number;
  readonly typingStartsAtGameMinute: number;
  readonly dueAtGameMinute: number;
  readonly unlocksBuddyHandle?: string;
}

export interface PulseBuddyProfile {
  readonly handle: string;
  readonly characterId: string;
  readonly displayName: string;
  readonly roleLabel: string;
  readonly avatarAccent: string;
  readonly avatarInitials: string;
  readonly replyDelayMinutes: number;
  readonly typingLeadMinutes: number;
  readonly bio: string;
  readonly myPlaceSlug?: string;
  readonly defaultAwayMessage: string;
  readonly starterBuddy: boolean;
}

export interface PulseConversationThread {
  readonly buddyHandle: string;
  readonly stage: number;
  readonly messages: readonly PulseMessageRecord[];
  readonly pendingReply: PulsePendingReply | null;
  readonly unreadCount: number;
  readonly lastOutreachDay: number;
}

export interface PulseChatRoom {
  readonly roomId: string;
  readonly roomName: string;
  readonly topic: string;
  readonly messages: readonly PulseMessageRecord[];
  readonly choices: readonly {
    readonly choiceId: string;
    readonly label: string;
    readonly playerText: string;
    readonly npcHandle: string;
    readonly npcName: string;
    readonly npcReply: string;
    readonly linkUrl?: string;
    readonly linkLabel?: string;
  }[];
}

export interface PulseAccountRecord {
  readonly registered: boolean;
  readonly handle: string;
  readonly displayName: string;
  readonly presence: Exclude<PulsePresenceStatus, "offline">;
  readonly awayMessage: string;
}

export interface PulseRuntimeState {
  readonly account: PulseAccountRecord;
  readonly signedInByTerminalId: Readonly<Record<string, boolean>>;
  readonly addedBuddyHandles: readonly string[];
  readonly activeThreadHandle: string | null;
  readonly threads: Readonly<Record<string, PulseConversationThread>>;
  readonly rooms: readonly PulseChatRoom[];
  readonly nextMsgSeq: number;
  readonly lastNotification: {
    readonly id: string;
    readonly title: string;
    readonly preview: string;
    readonly buddyHandle: string;
  } | null;
}

export const PULSE_AWAY_PRESETS: readonly string[] = [
  "Studying for Senior Year Midterms — brb!",
  "Grabbing spiced tea at Lantern & Steam",
  "Working a shift at Cedar Corner Market",
  "Downloading over 56k... send help",
  "Listening to RetroAmp · leave a message",
];

export const PULSE_BUDDY_DIRECTORY: readonly PulseBuddyProfile[] = [
  {
    handle: "rx_radio05",
    characterId: "npc_roxy",
    displayName: "Roxy",
    roleLabel: "Radio Club & Late-Night Regular",
    avatarAccent: "#c8527d",
    avatarInitials: "RX",
    replyDelayMinutes: 2,
    typingLeadMinutes: 1,
    bio: "Running Alderbrook Student FM playlists & living on Pulse after dusk.",
    myPlaceSlug: "roxy",
    defaultAwayMessage: "Swapping mixtapes at school archway ~ be back!",
    starterBuddy: true,
  },
  {
    handle: "mara_notes",
    characterId: "npc_classmate_a",
    displayName: "Mara",
    roleLabel: "Senior Classmate & Study Partner",
    avatarAccent: "#3b658f",
    avatarInitials: "MR",
    replyDelayMinutes: 4,
    typingLeadMinutes: 2,
    bio: "Color-coded midterm outlines. Do not ask to borrow notes 5 min before bell.",
    defaultAwayMessage: "In class / Ridge Library — reviewing chapter 4.",
    starterBuddy: true,
  },
  {
    handle: "rainy_sketch",
    characterId: "npc_lena",
    displayName: "Nora",
    roleLabel: "Art Student & Café Regular",
    avatarAccent: "#b57449",
    avatarInitials: "NR",
    replyDelayMinutes: 3,
    typingLeadMinutes: 1,
    bio: "Sketching wet glass reflections at Lantern & Steam Café.",
    myPlaceSlug: "nora",
    defaultAwayMessage: "Cardamom tea & sketchbook by the oak window.",
    starterBuddy: true,
  },
  {
    handle: "nightowl_t",
    characterId: "npc_tariq",
    displayName: "Tariq",
    roleLabel: "Orion BBS SysOp & Night-Owl Coder",
    avatarAccent: "#2f8f7d",
    avatarInitials: "TQ",
    replyDelayMinutes: 3,
    typingLeadMinutes: 1,
    bio: "Maintaining NightBoard & Alderbrook dial-up utilities since 2003.",
    myPlaceSlug: "tariq",
    defaultAwayMessage: "Patching Orion BBS relay — leave a ping.",
    starterBuddy: false,
  },
  {
    handle: "film35_211",
    characterId: "npc_amara",
    displayName: "Amara",
    roleLabel: "35mm Photographer · Motel Room 211",
    avatarAccent: "#c27d32",
    avatarInitials: "AM",
    replyDelayMinutes: 4,
    typingLeadMinutes: 2,
    bio: "Shooting October rain on 400-speed film. Cedarway Motel Room 211.",
    myPlaceSlug: "amara",
    defaultAwayMessage: "Out shooting Alder Ave. mist with my Pentax!",
    starterBuddy: false,
  },
  {
    handle: "vinyl_track",
    characterId: "npc_luca",
    displayName: "Luca",
    roleLabel: "Varsity Track & Vinyl Collector",
    avatarAccent: "#4d7d5e",
    avatarInitials: "LC",
    replyDelayMinutes: 5,
    typingLeadMinutes: 2,
    bio: "Burning acoustic study CD-Rs between track practice and homeroom.",
    myPlaceSlug: "luca",
    defaultAwayMessage: "At track practice — headphones on.",
    starterBuddy: false,
  },
  {
    handle: "stage_poise",
    characterId: "npc_priya",
    displayName: "Priya",
    roleLabel: "Debate Captain & Drama Lead",
    avatarAccent: "#8c4a6b",
    avatarInitials: "PR",
    replyDelayMinutes: 4,
    typingLeadMinutes: 2,
    bio: "Debate briefs by morning, autumn showcase scripts by evening.",
    myPlaceSlug: "priya",
    defaultAwayMessage: "Rehearsal — back after chai at Lantern & Steam.",
    starterBuddy: false,
  },
  {
    handle: "lantern_brew",
    characterId: "npc_kenji",
    displayName: "Kenji",
    roleLabel: "Lantern & Steam Barista & Lyricist",
    avatarAccent: "#567058",
    avatarInitials: "KJ",
    replyDelayMinutes: 4,
    typingLeadMinutes: 1,
    bio: "Steaming spiced milk and writing quiet choruses on receipt paper.",
    defaultAwayMessage: "Behind the espresso bar — come say hi in person!",
    starterBuddy: false,
  },
];

export function getPulseBuddyProfile(handle: string): PulseBuddyProfile | undefined {
  return PULSE_BUDDY_DIRECTORY.find(
    (b) => b.handle.toLowerCase() === handle.trim().toLowerCase(),
  );
}

/**
 * Reality Envelope: derives live buddy presence & away status directly from
 * Alderbrook's canonical living character schedule and player's current physical location!
 */
export function resolveBuddyLivePresence(
  buddyHandle: string,
  currentGameMinute: number,
  playerPlaceId: string,
): {
  readonly status: Exclude<PulsePresenceStatus, "invisible">;
  readonly awayText: string;
  readonly canReplyNow: boolean;
  readonly unavailabilityNote: string | null;
} {
  const profile = getPulseBuddyProfile(buddyHandle);
  if (!profile) {
    return {
      status: "offline",
      awayText: "Offline",
      canReplyNow: false,
      unavailabilityNote: "User is offline.",
    };
  }

  const clock = getClockParts(currentGameMinute);
  const npc = INITIAL_LIVING_CHARACTERS.find((c) => c.characterId === profile.characterId);
  if (!npc) {
    return {
      status: "online",
      awayText: "Online",
      canReplyNow: true,
      unavailabilityNote: null,
    };
  }

  // Late-night sleep window (01:30 - 06:30): only Tariq and Roxy are up past 01:00!
  if (clock.minuteOfDay >= 90 && clock.minuteOfDay < 390) {
    if (buddyHandle === "nightowl_t" && clock.minuteOfDay < 180) {
      return {
        status: "online",
        awayText: "Late-night BBS maintenance",
        canReplyNow: true,
        unavailabilityNote: null,
      };
    }
    return {
      status: "offline",
      awayText: "Signed off for the night",
      canReplyNow: false,
      unavailabilityNote: `${profile.displayName} is asleep right now (offline until morning).`,
    };
  }

  const activeBlock = npc.routine.find(
    (block) =>
      block.days.includes(clock.weekday) &&
      clock.minuteOfDay >= block.startMinuteOfDay &&
      clock.minuteOfDay < block.endMinuteOfDay,
  );

  // If the NPC is physically in the SAME place as the player (e.g., Ridge Library PC while Mara is right next to you)
  if (activeBlock && activeBlock.placeId === playerPlaceId && playerPlaceId !== "place_home") {
    return {
      status: "away",
      awayText: `Right here at ${activeBlock.label}`,
      canReplyNow: true,
      unavailabilityNote: null,
    };
  }

  if (!activeBlock) {
    // Evening / home desk hours -> most students are online on Pulse!
    if (clock.minuteOfDay >= 1020 || clock.minuteOfDay < 90) {
      return {
        status: "online",
        awayText: "Online at home desk",
        canReplyNow: true,
        unavailabilityNote: null,
      };
    }
    return {
      status: "away",
      awayText: profile.defaultAwayMessage,
      canReplyNow: true,
      unavailabilityNote: null,
    };
  }

  const imWillingness = activeBlock.channelWillingness.im;
  if (imWillingness <= 15) {
    return {
      status: "offline",
      awayText: activeBlock.activityLabel,
      canReplyNow: false,
      unavailabilityNote: `${profile.displayName} is busy (${activeBlock.label}) and not at a computer.`,
    };
  }
  if (imWillingness < 55) {
    return {
      status: "busy",
      awayText: `Busy: ${activeBlock.label}`,
      canReplyNow: true,
      unavailabilityNote: null,
    };
  }
  if (imWillingness < 78) {
    return {
      status: "away",
      awayText: activeBlock.activityLabel,
      canReplyNow: true,
      unavailabilityNote: null,
    };
  }

  return {
    status: "online",
    awayText: activeBlock.activityLabel,
    canReplyNow: true,
    unavailabilityNote: null,
  };
}

const DIALOGUE_CHOICES_BY_BUDDY: Readonly<
  Record<string, readonly (readonly PulseChoiceOption[])[]>
> = {
  rx_radio05: [
    [
      {
        choiceId: "rx_s0_setup",
        label: "Just installed Pulse on my Room 206 PC!",
        playerText: "Finally got Pulse 5.2 downloaded and installed on the Room 206 machine :)",
        replyText: "YES!! Welcome to the 56k club! Did you see my disaster thread on NightBoard about WeatherBuddy hijacking Voyager?? Tariq (@nightowl_t) literally saved my browser.",
        replyLinkUrl: "nightboard.local",
        replyLinkLabel: "Check NightBoard",
        nextStage: 1,
        unlocksBuddyHandle: "nightowl_t",
      },
      {
        choiceId: "rx_s0_music",
        label: "What's playing on Student FM this week?",
        playerText: "What's on the Friday Student FM playlist? Need study background noise.",
        replyText: "Synth-rock + Luca's acoustic demos! Grab RetroAmp from DownloadHub and check my MyPlace page—I linked Luca's mixtape ZIP there too :P",
        replyLinkUrl: "myplace.local/roxy",
        replyLinkLabel: "Open Roxy's MyPlace",
        nextStage: 1,
        unlocksBuddyHandle: "vinyl_track",
      },
    ],
    [
      {
        choiceId: "rx_s1_away",
        label: "Ask how she picks her Away Messages",
        playerText: "Be honest, how long do you spend writing cryptic Away Messages?",
        replyText: "Haha exposed!! Rule #1 of 2005: your Away Message has to sound effortless even if you edited it four times. Yours looks great btw ;)",
        nextStage: 2,
      },
      {
        choiceId: "rx_s1_amara",
        label: "Ask about our motel neighbor Amara",
        playerText: "Have you seen Amara's 35mm motel shots yet?",
        replyText: "OMG yes!! Her handle is @film35_211—she uploaded Roll #14 on MyPlace, though PhotoBox 3.0 refuses to install unless you upgrade RAM and Orion 6.0!",
        replyLinkUrl: "myplace.local/amara",
        replyLinkLabel: "Amara's MyPlace",
        nextStage: 2,
        unlocksBuddyHandle: "film35_211",
      },
    ],
    [
      {
        choiceId: "rx_s2_hang",
        label: "Catch up about Alderbrook High rumors",
        playerText: "Anything wild happening around Alderbrook High today?",
        replyText: "Only that Priya is running debate club like a courtroom drama and Kenji brought out cinnamon syrup at Lantern & Steam. Survive midterms and we're celebrating!",
        nextStage: 1,
        unlocksBuddyHandle: "stage_poise",
      },
    ],
  ],
  mara_notes: [
    [
      {
        choiceId: "mr_s0_midterm",
        label: "Ask about the Day 14 Midterm outline",
        playerText: "Hey Mara—am I already behind on the Day 14 Midterm outline?",
        replyText: "Not yet, assuming you don't pull a night-before panic. Check your C:/Documents/exam_checklist.txt and meet me at Ridge Library after class if you want my chapter 4 summary.",
        nextStage: 1,
      },
      {
        choiceId: "mr_s0_librarypc",
        label: "Mention the Ridge Library T1 terminal",
        playerText: "Did you know the Ridge Library PC has T1 speed compared to my motel 56k?",
        replyText: "Of course—just NEVER forget to sign out of Pulse and Mailbox on the Library terminal! Someone left their session open last week.",
        nextStage: 1,
      },
    ],
    [
      {
        choiceId: "mr_s1_rank",
        label: "Ask how Student Ranking works",
        playerText: "Does the Midterm ranking actually change how people treat us?",
        replyText: "Totally. Top-tier rankings boost confidence and open up honors perks. Keep steady study sessions at your desk and take breaks so you don't burn out.",
        nextStage: 2,
      },
      {
        choiceId: "mr_s1_rent",
        label: "Mention balancing senior year with motel rent",
        playerText: "Trying to juggle $140 weekly Cedarway rent with senior year exams is wild.",
        replyText: "Seriously impressive that you're handling Room 206 on your own. Check jobs.local (GigBoard)—doing an online flyer brief between study blocks beats missing class.",
        replyLinkUrl: "jobs.local",
        replyLinkLabel: "Open Jobs & GigBoard",
        nextStage: 2,
      },
    ],
    [
      {
        choiceId: "mr_s2_study",
        label: "Promise to compare flashcards before exams",
        playerText: "Deal—I'll bring coffee from Cedar Market next time we review at the library.",
        replyText: "Now you're speaking my language. Stay sharp and don't let Pulse eat your entire evening :)",
        nextStage: 1,
      },
    ],
  ],
  rainy_sketch: [
    [
      {
        choiceId: "nr_s0_cafe",
        label: "Say hi from Room 206's desk",
        playerText: "Hey Nora! Just got Pulse running—still sketching by the Lantern & Steam window?",
        replyText: "Always :) The rain makes the cedar bridge lamps smear into warm gold streaks. If you ever need a break from the CRT hum, pull up a chair across from me.",
        replyLinkUrl: "myplace.local/nora",
        replyLinkLabel: "Nora's Sketchbook Page",
        nextStage: 1,
      },
      {
        choiceId: "nr_s0_2003",
        label: "Ask about her old 2003 NightBoard post",
        playerText: "I stumbled across your 2003 NightBoard post about the ridge ice storm!",
        replyText: "Whoa, you dug all the way into the 2003 archive?! That night was surreal—candles all over the café and Tariq (@nightowl_t) keeping the whole town's dial-up alive on car batteries.",
        replyLinkUrl: "nightboard.local",
        replyLinkLabel: "NightBoard Archive",
        nextStage: 1,
        unlocksBuddyHandle: "nightowl_t",
      },
    ],
    [
      {
        choiceId: "nr_s1_mailbox",
        label: "Mention checking the Room 206 hallway mailbox",
        playerText: "I love that Cedarway still has physical mailboxes on the Upper Landing.",
        replyText: "Handwritten notes feel so much warmer than email, don't they? Check Box 206 every couple days... you never know who might leave a sketch or a secret note :)",
        nextStage: 2,
      },
      {
        choiceId: "nr_s1_kenji",
        label: "Ask about Kenji's spiced tea at the café",
        playerText: "What's the secret in Kenji's cardamom tea anyway?",
        replyText: "Fresh crushed pods and way too much patience! His handle is @lantern_brew when he's off-shift, though he's shy on IM compared to behind the espresso bar.",
        nextStage: 2,
        unlocksBuddyHandle: "lantern_brew",
      },
    ],
    [
      {
        choiceId: "nr_s2_tea",
        label: "Tell her you'll drop by Lantern & Steam soon",
        playerText: "Saving my next afternoon break for the oak window table.",
        replyText: "I'll keep the seat warm and clear the charcoal smudges off the table <3",
        nextStage: 1,
      },
    ],
  ],
  nightowl_t: [
    [
      {
        choiceId: "tq_s0_upgrade",
        label: "Ask for the smartest PC upgrade path",
        playerText: "Hey Tariq—what should I upgrade first on Room 206's Orion 5.0 tower?",
        replyText: "First: grab FlashFetch 3.1 from DownloadHub (free). Second: buy a 256k/512k DSL PCI card + a 512 MB DDR RAM stick. Walk into Alderbrook Byte & Circuit on Alder Ave. if it's Mon–Sat 10–20, or order from TechMart/BidBay and grab the parcel from your hallway mailbox. Remember to SHUT DOWN before opening the PC tower!",
        replyLinkUrl: "techmart.local",
        replyLinkLabel: "Open TechMart",
        nextStage: 1,
      },
      {
        choiceId: "tq_s0_terminal",
        label: "Ask about Orion Terminal tricks",
        playerText: "Is Orion Terminal actually useful or just for showing off?",
        replyText: "Try 'sysinfo', 'ipconfig', 'tracert nightboard.local', and 'unzip' inside C:/Downloads. Real sysops don't panic when a GUI freezes ;)",
        nextStage: 1,
      },
    ],
    [
      {
        choiceId: "tq_s1_orion6",
        label: "Ask how Orion OS 6.0 CD upgrades work",
        playerText: "Once I have 512+ MB RAM and the Orion 6.0 CD, how do I install it?",
        replyText: "Insert the Orion 6.0 Retail CD in the Tower Workbench CD tray, boot up, and launch OS Setup from the desktop or Start Menu. Unlocks Voyager 3, Pulse 6, and (with 768 MB RAM) PhotoBox 3.0.",
        nextStage: 2,
      },
      {
        choiceId: "tq_s1_safesweep",
        label: "Ask about WeatherBuddy & SearchMate",
        playerText: "Why does everyone complain about WeatherBuddy on NightBoard?",
        replyText: "Its Recommended installer silently hooks SearchMate Toolbar into Voyager and eats 28 MB RAM. Pick Custom install—or run SafeSweep 2.1 to nuke it.",
        nextStage: 2,
      },
    ],
    [
      {
        choiceId: "tq_s2_bbs",
        label: "Thank him for the sysop wisdom",
        playerText: "Appreciate the hardware briefing—catch you at Ridge Library or late night.",
        replyText: "Anytime. Keep your temps cool and your pagefile low.",
        nextStage: 1,
      },
    ],
  ],
  film35_211: [
    [
      {
        choiceId: "am_s0_neighbor",
        label: "Say hi from two doors down in Room 206!",
        playerText: "Hey neighbor! Finally added you on Pulse from Room 206 :)",
        replyText: "Room 206!! I keep hearing your 56k modem singing through the hallway wall haha. Did you grab my Roll #14 ZIP off my MyPlace page yet?",
        replyLinkUrl: "myplace.local/amara",
        replyLinkLabel: "Open Amara's MyPlace",
        nextStage: 1,
      },
    ],
    [
      {
        choiceId: "am_s1_photobox",
        label: "Talk about unlocking PhotoBox 3.0 for her scans",
        playerText: "Working on upgrading my RAM to 768 MB + Orion 6.0 so I can open Roll #14 in PhotoBox!",
        replyText: "No way, you're actually building a darkroom workstation in Cedarway Motel?! Once you see the neon puddle shot on a flat CRT or LCD, let me know what you think!",
        nextStage: 2,
      },
    ],
    [
      {
        choiceId: "am_s2_shoot",
        label: "Offer to walk Alder Ave. during golden hour",
        playerText: "Next clear afternoon let's grab cider after your Alder Ave. street shoot.",
        replyText: "You're on!! Keep an eye on your hallway mailbox too—I drop prints in Box 206 when the darkroom batch turns out good.",
        nextStage: 1,
      },
    ],
  ],
  vinyl_track: [
    [
      {
        choiceId: "lc_s0_mixtape",
        label: "Ask about his burned acoustic CD-Rs",
        playerText: "Heard you're the guy to talk to for late-night study mixtapes!",
        replyText: "Haha guilty. Grab the ZIP off my MyPlace page, extract it with ZipMate into C:/Music, and play it in RetroAmp. Way better than silence during algebra drills.",
        replyLinkUrl: "myplace.local/luca",
        replyLinkLabel: "Luca's Mixtape Page",
        nextStage: 1,
      },
    ],
    [
      {
        choiceId: "lc_s1_sound",
        label: "Ask if upgrading the PC sound card helps",
        playerText: "Sam mentioned AcousticLive 24-bit sound cards—worth it for RetroAmp?",
        replyText: "Totally if you listen late at night. Byte & Circuit usually keeps one on the shelf.",
        nextStage: 1,
      },
    ],
  ],
  stage_poise: [
    [
      {
        choiceId: "pr_s0_showcase",
        label: "Ask how Autumn Showcase rehearsals are going",
        playerText: "Hey Priya—how's the Autumn Showcase coming together?",
        replyText: "Controlled chaos, mostly! I actually posted an audition poster brief on jobs.local if you want to earn extra cash from your desk PC.",
        replyLinkUrl: "jobs.local",
        replyLinkLabel: "Check Jobs & GigBoard",
        nextStage: 1,
      },
    ],
    [
      {
        choiceId: "pr_s1_chai",
        label: "Tell her not to skip her Lantern & Steam chai break",
        playerText: "Make sure you actually take a chai breather after rehearsal!",
        replyText: "Careful—sounding that thoughtful is how you end up invited to sit at my table after 4 PM ;)",
        nextStage: 1,
      },
    ],
  ],
  lantern_brew: [
    [
      {
        choiceId: "kj_s0_gig",
        label: "Say hi and mention the Café menu flyer gig",
        playerText: "Hey Kenji! Saw your autumn menu flyer listing on GigBoard.",
        replyText: "Oh hey! Thank you—printing readable menus is way harder than steaming oat milk. Drop by the counter anytime for a warm cup.",
        nextStage: 1,
      },
    ],
  ],
};

export function getChoicesForPulseBuddy(
  buddyHandle: string,
  stage: number,
): readonly PulseChoiceOption[] {
  const stages = DIALOGUE_CHOICES_BY_BUDDY[buddyHandle];
  if (!stages || stages.length === 0) return [];
  const clamped = Math.min(Math.max(0, stage), stages.length - 1);
  return stages[clamped];
}

export function createInitialPulseRuntimeState(): PulseRuntimeState {
  const starterHandles = PULSE_BUDDY_DIRECTORY.filter((b) => b.starterBuddy).map(
    (b) => b.handle,
  );

  const threads: Record<string, PulseConversationThread> = {};
  for (const buddy of PULSE_BUDDY_DIRECTORY) {
    const initialMessages: PulseMessageRecord[] =
      buddy.handle === "rx_radio05"
        ? [
            {
              messageId: "pmsg_seed_roxy_1",
              senderKind: "buddy",
              senderHandle: "rx_radio05",
              senderName: "Roxy",
              text: "Yo!! Once you sign into Pulse, ping me—I posted a warning on NightBoard about WeatherBuddy's sketchy toolbar lol",
              dayNumber: 1,
              timeLabel: "08:15",
              linkUrl: "nightboard.local",
              linkLabel: "nightboard.local",
            },
          ]
        : buddy.handle === "mara_notes"
          ? [
              {
                messageId: "pmsg_seed_mara_1",
                senderKind: "buddy",
                senderHandle: "mara_notes",
                senderName: "Mara",
                text: "Reminder: Day 14 Midterm sneaks up fast. Ping me whenever you want to compare outlines.",
                dayNumber: 1,
                timeLabel: "08:30",
              },
            ]
          : buddy.handle === "rainy_sketch"
            ? [
                {
                  messageId: "pmsg_seed_nora_1",
                  senderKind: "buddy",
                  senderHandle: "rainy_sketch",
                  senderName: "Nora",
                  text: "Hey! Glad you're settling into Room 206. Wave if you pass Lantern & Steam in the rain :)",
                  dayNumber: 1,
                  timeLabel: "09:05",
                },
              ]
            : [];

    threads[buddy.handle] = {
      buddyHandle: buddy.handle,
      stage: 0,
      messages: initialMessages,
      pendingReply: null,
      unreadCount: initialMessages.length > 0 ? 1 : 0,
      lastOutreachDay: 1,
    };
  }

  return {
    account: {
      registered: false,
      handle: "",
      displayName: "",
      presence: "online",
      awayMessage: PULSE_AWAY_PRESETS[0],
    },
    signedInByTerminalId: {
      terminal_home_desk: false,
      terminal_school_library: false,
      terminal_internet_cafe: false,
    },
    addedBuddyHandles: starterHandles,
    activeThreadHandle: "rx_radio05",
    threads,
    nextMsgSeq: 1,
    lastNotification: null,
    rooms: [
      {
        roomId: "room_alderbrook_high",
        roomName: "#alderbrook-high",
        topic: "Senior Year Midterms · Route 1 Bus Delays · Autumn Showcase",
        messages: [
          {
            messageId: "rm_seed_1",
            senderKind: "buddy",
            senderHandle: "rx_radio05",
            senderName: "Roxy",
            text: "Who else is surviving October solely on Cedar Market iced coffee?",
            dayNumber: 1,
            timeLabel: "08:40",
          },
          {
            messageId: "rm_seed_2",
            senderKind: "buddy",
            senderHandle: "mara_notes",
            senderName: "Mara",
            text: "Some of us are actually reading Chapter 4 before Day 14, Roxy.",
            dayNumber: 1,
            timeLabel: "08:42",
          },
        ],
        choices: [
          {
            choiceId: "rm_ah_1",
            label: "Say hi to #alderbrook-high from Room 206",
            playerText: "Checking in from Cedarway Room 206—trying to balance coffee and Chapter 4!",
            npcHandle: "rx_radio05",
            npcName: "Roxy",
            npcReply: "Room 206 is officially online!! Welcome to the chaos :)",
          },
          {
            choiceId: "rm_ah_2",
            label: "Ask where people buy cheap PC RAM in town",
            playerText: "Anyone know where to get a 256MB or 512MB RAM stick without getting ripped off?",
            npcHandle: "nightowl_t",
            npcName: "Tariq",
            npcReply: "Walk into Alderbrook Byte & Circuit on Alder Ave. (Mon–Sat 10–20) or check BidBay if you can wait on parcel post.",
            linkUrl: "bidbay.local",
            linkLabel: "bidbay.local",
          },
        ],
      },
      {
        roomId: "room_late_night_bbs",
        roomName: "#late-night-bbs",
        topic: "Orion OS 4.8–7.0 · 56k Tweaks · RetroAmp & PhotoBox",
        messages: [
          {
            messageId: "rm_bbs_1",
            senderKind: "buddy",
            senderHandle: "nightowl_t",
            senderName: "Tariq",
            text: "PSA: Orion 6.0 CDs require 512 MB RAM minimum. PhotoBox 3.0 needs Orion 6.0 + 768 MB RAM.",
            dayNumber: 1,
            timeLabel: "09:10",
            linkUrl: "downloadhub.local",
            linkLabel: "downloadhub.local",
          },
        ],
        choices: [
          {
            choiceId: "rm_bbs_c1",
            label: "Ask about speeding up 56k downloads",
            playerText: "Any quick fix for 56k downloads taking forever?",
            npcHandle: "nightowl_t",
            npcName: "Tariq",
            npcReply: "Install FlashFetch 3.1 from DownloadHub right away, and grab a DSL PCI card when you have $28.",
            linkUrl: "downloadhub.local",
            linkLabel: "downloadhub.local",
          },
        ],
      },
    ],
  };
}

export function registerAndSignInPulseAccount(
  state: PulseRuntimeState,
  terminalId: string,
  rawHandle: string,
  rawDisplayName: string,
): PulseRuntimeState {
  const cleanHandle =
    rawHandle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "")
      .slice(0, 18) || "room206_senior";
  const cleanName = rawDisplayName.trim().slice(0, 24) || cleanHandle;

  return {
    ...state,
    account: {
      ...state.account,
      registered: true,
      handle: state.account.registered ? state.account.handle : cleanHandle,
      displayName: state.account.registered ? state.account.displayName : cleanName,
    },
    signedInByTerminalId: {
      ...state.signedInByTerminalId,
      [terminalId]: true,
    },
  };
}

export function signOutPulseTerminal(
  state: PulseRuntimeState,
  terminalId: string,
): PulseRuntimeState {
  return {
    ...state,
    signedInByTerminalId: {
      ...state.signedInByTerminalId,
      [terminalId]: false,
    },
  };
}

export function addPulseBuddyByHandle(
  state: PulseRuntimeState,
  rawHandle: string,
): { readonly ok: boolean; readonly state: PulseRuntimeState; readonly message: string } {
  const clean = rawHandle.trim().replace(/^@/, "").toLowerCase();
  const profile = getPulseBuddyProfile(clean);
  if (!profile) {
    return {
      ok: false,
      state,
      message: `No Pulse user found with handle "${rawHandle.trim()}". Try discovering handles on NightBoard or MyPlace.`,
    };
  }
  if (state.addedBuddyHandles.includes(profile.handle)) {
    return {
      ok: false,
      state,
      message: `${profile.displayName} (@${profile.handle}) is already on your Buddy List.`,
    };
  }
  return {
    ok: true,
    message: `Added ${profile.displayName} (@${profile.handle}) to your Buddy List!`,
    state: {
      ...state,
      addedBuddyHandles: [...state.addedBuddyHandles, profile.handle],
      activeThreadHandle: profile.handle,
    },
  };
}

export function sendAuthoredPulseChoice(
  state: PulseRuntimeState,
  buddyHandle: string,
  choice: PulseChoiceOption,
  currentGameMinute: number,
  playerPlaceId: string,
): { readonly ok: boolean; readonly state: PulseRuntimeState; readonly reason?: string } {
  const thread = state.threads[buddyHandle];
  const profile = getPulseBuddyProfile(buddyHandle);
  if (!thread || !profile) {
    return { ok: false, state, reason: "Buddy thread not found." };
  }
  if (thread.pendingReply) {
    return {
      ok: false,
      state,
      reason: `Wait for ${profile.displayName} to reply before sending another turn.`,
    };
  }

  const live = resolveBuddyLivePresence(buddyHandle, currentGameMinute, playerPlaceId);
  const clock = getClockParts(currentGameMinute);
  const seq = state.nextMsgSeq;

  const playerMsg: PulseMessageRecord = {
    messageId: `pmsg_p_${seq}`,
    senderKind: "player",
    senderHandle: state.account.handle || "you",
    senderName: state.account.displayName || "You",
    text: choice.playerText,
    dayNumber: clock.dayNumber,
    timeLabel: clock.formattedTime,
  };

  // If buddy is offline/unavailable right now, queue reply for when they next wake/check (or +20 min)
  const delayMin = live.canReplyNow ? profile.replyDelayMinutes : 18;
  const dueAt = currentGameMinute + delayMin;
  const typingStart = Math.max(currentGameMinute + 1, dueAt - profile.typingLeadMinutes);

  const pending: PulsePendingReply = {
    buddyHandle,
    choiceId: choice.choiceId,
    replyText: choice.replyText,
    replyLinkUrl: choice.replyLinkUrl,
    replyLinkLabel: choice.replyLinkLabel,
    nextStage: choice.nextStage,
    queuedAtGameMinute: currentGameMinute,
    typingStartsAtGameMinute: typingStart,
    dueAtGameMinute: dueAt,
    unlocksBuddyHandle: choice.unlocksBuddyHandle,
  };

  return {
    ok: true,
    state: {
      ...state,
      nextMsgSeq: seq + 1,
      threads: {
        ...state.threads,
        [buddyHandle]: {
          ...thread,
          messages: [...thread.messages, playerMsg],
          pendingReply: pending,
          unreadCount: 0,
        },
      },
    },
  };
}

/**
 * World-Time Pulse Engine Tick (inspired by mygal-better DIGITAL_COMMUNICATION_RUNTIME.md):
 * Advances all pending NPC replies in canonical world time, even when Pulse is minimized,
 * closed, or the player stepped away from the computer!
 */
export function advancePulseWorldClock(
  state: PulseRuntimeState,
  currentGameMinute: number,
  activeWindowIsPulse: boolean,
): {
  readonly state: PulseRuntimeState;
  readonly deliveredCount: number;
} {
  let deliveredCount = 0;
  let nextSeq = state.nextMsgSeq;
  let nextNotification = state.lastNotification;
  let nextAddedBuddies = [...state.addedBuddyHandles];
  const nextThreads: Record<string, PulseConversationThread> = { ...state.threads };

  for (const [handle, thread] of Object.entries(state.threads)) {
    const pending = thread.pendingReply;
    if (!pending) continue;
    if (currentGameMinute < pending.dueAtGameMinute) continue;

    const profile = getPulseBuddyProfile(handle);
    const deliverClock = getClockParts(pending.dueAtGameMinute);
    const msg: PulseMessageRecord = {
      messageId: `pmsg_b_${nextSeq}`,
      senderKind: "buddy",
      senderHandle: handle,
      senderName: profile?.displayName ?? handle,
      text: pending.replyText,
      dayNumber: deliverClock.dayNumber,
      timeLabel: deliverClock.formattedTime,
      linkUrl: pending.replyLinkUrl,
      linkLabel: pending.replyLinkLabel,
    };
    nextSeq += 1;
    deliveredCount += 1;

    const isFocused = activeWindowIsPulse && state.activeThreadHandle === handle;
    nextThreads[handle] = {
      ...thread,
      stage: pending.nextStage,
      messages: [...thread.messages, msg],
      pendingReply: null,
      unreadCount: isFocused ? 0 : thread.unreadCount + 1,
    };

    if (
      pending.unlocksBuddyHandle &&
      !nextAddedBuddies.includes(pending.unlocksBuddyHandle)
    ) {
      nextAddedBuddies = [...nextAddedBuddies, pending.unlocksBuddyHandle];
    }

    nextNotification = {
      id: msg.messageId,
      title: `Pulse · ${profile?.displayName ?? handle}`,
      preview: msg.text.slice(0, 72),
      buddyHandle: handle,
    };
  }

  if (deliveredCount === 0) {
    return { state, deliveredCount: 0 };
  }

  return {
    deliveredCount,
    state: {
      ...state,
      nextMsgSeq: nextSeq,
      addedBuddyHandles: nextAddedBuddies,
      threads: nextThreads,
      lastNotification: nextNotification,
    },
  };
}

export function isBuddyCurrentlyTyping(
  thread: PulseConversationThread | undefined,
  currentGameMinute: number,
): boolean {
  if (!thread?.pendingReply) return false;
  return (
    currentGameMinute >= thread.pendingReply.typingStartsAtGameMinute &&
    currentGameMinute < thread.pendingReply.dueAtGameMinute
  );
}

export function postPulseRoomChoice(
  state: PulseRuntimeState,
  roomId: string,
  choiceId: string,
  currentGameMinute: number,
): PulseRuntimeState {
  const clock = getClockParts(currentGameMinute);
  let nextSeq = state.nextMsgSeq;
  const nextRooms = state.rooms.map((room) => {
    if (room.roomId !== roomId) return room;
    const choice = room.choices.find((c) => c.choiceId === choiceId);
    if (!choice) return room;

    const pMsg: PulseMessageRecord = {
      messageId: `rm_p_${nextSeq++}`,
      senderKind: "player",
      senderHandle: state.account.handle || "you",
      senderName: state.account.displayName || "You",
      text: choice.playerText,
      dayNumber: clock.dayNumber,
      timeLabel: clock.formattedTime,
    };
    const rMsg: PulseMessageRecord = {
      messageId: `rm_n_${nextSeq++}`,
      senderKind: "buddy",
      senderHandle: choice.npcHandle,
      senderName: choice.npcName,
      text: choice.npcReply,
      dayNumber: clock.dayNumber,
      timeLabel: clock.formattedTime,
      linkUrl: choice.linkUrl,
      linkLabel: choice.linkLabel,
    };

    return {
      ...room,
      messages: [...room.messages, pMsg, rMsg],
    };
  });

  return {
    ...state,
    rooms: nextRooms,
    nextMsgSeq: nextSeq,
  };
}

export function getTotalPulseUnreadCount(state: PulseRuntimeState): number {
  return Object.values(state.threads).reduce((sum, t) => sum + t.unreadCount, 0);
}
