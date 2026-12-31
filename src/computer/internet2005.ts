import {
  createInitialAlderBankState,
  type AlderBankState,
} from "./alderBank2005";
import {
  createInitialOnlineWorkState,
  type OnlineWorkState,
} from "./onlineWork2005";

export interface FindItSearchEntry {
  readonly entryId: string;
  readonly url: string;
  readonly title: string;
  readonly siteLabel: string;
  readonly dateLabel: string;
  readonly snippet: string;
  readonly keywords: readonly string[];
  readonly minDay?: number;
}

export interface NightBoardPost {
  readonly postId: string;
  readonly handle: string;
  readonly roleBadge: string;
  readonly dateLabel: string;
  readonly body: string;
  readonly signature: string;
  readonly linkUrl?: string;
  readonly linkLabel?: string;
}

export interface NightBoardThread {
  readonly threadId: string;
  readonly board: "Tech & Dial-Up" | "Alderbrook Talk" | "Music & Film";
  readonly title: string;
  readonly authorHandle: string;
  readonly createdDate: string;
  readonly posts: readonly NightBoardPost[];
  readonly replyChoices: readonly {
    readonly choiceId: string;
    readonly label: string;
    readonly postBody: string;
    readonly followUpPost?: NightBoardPost;
  }[];
}

export interface MyPlaceProfile {
  readonly slug: string;
  readonly characterId: string;
  readonly displayName: string;
  readonly pulseHandle: string;
  readonly themeBg: string;
  readonly themeAccent: string;
  readonly themeText: string;
  readonly moodText: string;
  readonly listeningTo: string;
  readonly bio: string;
  readonly aboutBullets: readonly string[];
  readonly topFriends: readonly { readonly name: string; readonly slug: string }[];
  readonly downloadableZip?: {
    readonly fileName: string;
    readonly label: string;
    readonly sizeBytes: number;
    readonly payload: readonly {
      readonly name: string;
      readonly kind: "image" | "audio" | "text";
      readonly sizeBytes: number;
      readonly content?: string;
      readonly imageId?: string;
      readonly trackId?: string;
    }[];
  };
  readonly initialComments: readonly {
    readonly commentId: string;
    readonly author: string;
    readonly dateLabel: string;
    readonly text: string;
  }[];
  readonly guestbookChoices: readonly {
    readonly choiceId: string;
    readonly label: string;
    readonly text: string;
  }[];
}

export interface FreelanceGig {
  readonly gigId: string;
  readonly clientName: string;
  readonly title: string;
  readonly payCents: number;
  readonly summary: string;
  readonly requiredSoftwareId?: string;
  readonly minDay: number;
}

export interface GoldNetState {
  readonly gramsOwned: number; // stored as integer hundredths of a gram (e.g. 100 = 1.00g)
  readonly ledger: readonly {
    readonly entryId: string;
    readonly day: number;
    readonly action: "buy" | "sell";
    readonly gramsHundredths: number;
    readonly rateCentsPerGram: number;
    readonly totalCents: number;
  }[];
}

export interface InternetWorldState {
  readonly nightBoardPostsByThread: Readonly<Record<string, readonly NightBoardPost[]>>;
  readonly myPlaceCommentsBySlug: Readonly<
    Record<
      string,
      readonly {
        readonly commentId: string;
        readonly author: string;
        readonly dateLabel: string;
        readonly text: string;
      }[]
    >
  >;
  readonly completedGigIds: readonly string[];
  readonly goldNet: GoldNetState;
  readonly onlineWork: OnlineWorkState;
  readonly alderBank: AlderBankState;
  readonly discoveredHandles: readonly string[];
  readonly visitedUrls: readonly string[];
}

export interface PhotoGalleryItem {
  readonly imageId: string;
  readonly title: string;
  readonly caption: string;
  readonly cameraSpec: string;
  readonly dateLabel: string;
  readonly palette: readonly [string, string, string];
  readonly motif: "motel_window" | "lantern_cafe" | "cedar_mist" | "route1_bus" | "neon_rain";
  readonly requiresExtraction?: boolean;
}

export const PHOTO_GALLERY_CATALOG: readonly PhotoGalleryItem[] = [
  {
    imageId: "photo_motel_window",
    title: "Room 206 — First Evening",
    caption: "October mist settling over Cedarway Motel's courtyard lamp. Taken with a cheap 1.3MP digicam.",
    cameraSpec: "Orion Digishot 1.3MP · 640x480 · Flash Off",
    dateLabel: "Oct 2005",
    palette: ["#1e2b3d", "#4c6a82", "#e8a85c"],
    motif: "motel_window",
  },
  {
    imageId: "photo_lantern_cafe",
    title: "Lantern & Steam Window Table",
    caption: "Spiced tea steam against the rain-streaked glass by Canal Bridge.",
    cameraSpec: "Olympus Stylus 35mm Scan · 800x600",
    dateLabel: "Oct 2005",
    palette: ["#2d1f18", "#7d4f32", "#f2c179"],
    motif: "lantern_cafe",
  },
  {
    imageId: "photo_amara_cedar_mist",
    title: "Alder Ave. 06:45 Mist (Roll #14)",
    caption: "Amara's 400-speed Kodak scan of Alder Ave. before the first Route 1 bus turns the ridge.",
    cameraSpec: "Pentax K1000 · 35mm 400 ISO · High-Res Scan",
    dateLabel: "Oct 2005",
    palette: ["#1a2e2c", "#4b756b", "#d9c29c"],
    motif: "cedar_mist",
    requiresExtraction: true,
  },
  {
    imageId: "photo_amara_neon_rain",
    title: "Cedarway Neon Puddle (Roll #14)",
    caption: "Amara caught the red-amber Cedarway Motel sign shimmering across wet asphalt outside Room 206.",
    cameraSpec: "Pentax K1000 · 35mm 400 ISO · High-Res Scan",
    dateLabel: "Oct 2005",
    palette: ["#1c192b", "#7a3347", "#f5a352"],
    motif: "neon_rain",
    requiresExtraction: true,
  },
];

export const FINDIT_SEARCH_INDEX: readonly FindItSearchEntry[] = [
  {
    entryId: "idx_pulseweb",
    url: "pulsechat.local",
    title: "Pulse Messenger 5.2 & 6.2 — Official Download & Away Messages",
    siteLabel: "pulsechat.local",
    dateLabel: "Updated Oct 2005",
    snippet: "Chat with classmates and friends across Alderbrook. Set custom Away Messages, share emoticons, and see who's online right now.",
    keywords: ["pulse", "messenger", "chat", "im", "away message", "download", "friends", "buddy"],
  },
  {
    entryId: "idx_downloadhub",
    url: "downloadhub.local",
    title: "DownloadHub — Freeware & Shareware Software Directory",
    siteLabel: "downloadhub.local",
    dateLabel: "Daily Mirror 2005",
    snippet: "Verified local mirrors for Pulse Messenger, FlashFetch 3.1, RetroAmp 2.3, ZipMate 4.0, PhotoBox 3.0, WeatherBuddy, and SafeSweep.",
    keywords: ["download", "software", "freeware", "flashfetch", "retroamp", "zipmate", "photobox", "safesweep", "weatherbuddy", "voyager", "pulse"],
  },
  {
    entryId: "idx_nightboard_slow",
    url: "nightboard.local",
    title: "NightBoard Forums — Why are 56k downloads dying at 80%? [SOLVED]",
    siteLabel: "nightboard.local · Tech & Dial-Up",
    dateLabel: "Sep 2005",
    snippet: "nightowl_t: Stop using raw browser downloads on motel dial-up! Grab FlashFetch 3.1 from DownloadHub, and watch out for WeatherBuddy's toolbar...",
    keywords: ["slow", "downloads", "56k", "dialup", "flashfetch", "toolbar", "safesweep", "weatherbuddy", "nightboard", "forum", "tariq", "nightowl_t"],
  },
  {
    entryId: "idx_nightboard_orion6",
    url: "nightboard.local",
    title: "NightBoard — Orion OS 6.0 & PhotoBox 3.0 Hardware Requirements",
    siteLabel: "nightboard.local · Tech & Dial-Up",
    dateLabel: "Oct 2005",
    snippet: "Orion 6.0 requires at least 512 MB RAM and an official install CD. PhotoBox 3.0 needs Orion 6.0 + 768 MB RAM. Buy sticks at Byte & Circuit or TechMart.",
    keywords: ["orion", "orion 6", "ram", "upgrade", "requirements", "photobox", "cd", "hardware", "memory", "768"],
  },
  {
    entryId: "idx_techmart",
    url: "techmart.local",
    title: "TechMart Direct — RAM, IDE Drives, DSL Cards, CRT/LCD & Orion CDs",
    siteLabel: "techmart.local",
    dateLabel: "Oct 2005",
    snippet: "Order genuine PC components online with Mon–Sat Alderbrook courier delivery straight to your doorstep or motel parcel rack.",
    keywords: ["techmart", "buy", "ram", "hdd", "cpu", "dsl", "modem", "monitor", "lcd", "crt", "orion", "shop", "hardware", "upgrade"],
  },
  {
    entryId: "idx_bidbay",
    url: "bidbay.local",
    title: "BidBay Alderbrook — Used PC Parts, Thrift CDs & Local Auctions",
    siteLabel: "bidbay.local",
    dateLabel: "Live Listings",
    snippet: "Buy & flip secondhand jazz CDs, 35mm cameras, classic PS1 games, Walkman players, and tested PC parts across Alderbrook.",
    keywords: ["bidbay", "used", "cheap", "ram", "classifieds", "auction", "hardware", "secondhand", "bargain", "cd", "flip", "thrift"],
  },
  {
    entryId: "idx_alderbank",
    url: "alderbank.local",
    title: "AlderBank First Savings 2005 — Student Checking, Debit Card & Wire Transfers",
    siteLabel: "alderbank.local",
    dateLabel: "Online Banking",
    snippet: "Apply for your AlderBank Student Debit Card, activate by PIN, track pending direct deposits from online work, and manage ATM access.",
    keywords: ["bank", "alderbank", "card", "debit", "atm", "money", "transfer", "payout", "checking", "pin"],
  },
  {
    entryId: "idx_webcraft",
    url: "webcraft.local",
    title: "WebCraft Studio 2005 — MyPlace Themes & HTML Client Commissions",
    siteLabel: "webcraft.local",
    dateLabel: "Hiring Freelancers",
    snippet: "Design custom MyPlace profiles and clean HTML pages for Alderbrook clubs, cafés, and local shops right from your Orion desktop.",
    keywords: ["webcraft", "html", "myplace", "theme", "design", "freelance", "work", "online", "money", "jobs"],
  },
  {
    entryId: "idx_helpdesk",
    url: "helpdesk.local",
    title: "Alderbrook HelpDesk — Remote PC Repair & Data Entry Tickets",
    siteLabel: "helpdesk.local",
    dateLabel: "Daily Tickets",
    snippet: "Earn cash troubleshooting 56k modems, clearing browser hijackers, and auditing local shop inventory sheets.",
    keywords: ["helpdesk", "repair", "tech", "support", "data", "entry", "freelance", "work", "online", "jobs"],
  },
  {
    entryId: "idx_myplace_hub",
    url: "myplace.local",
    title: "MyPlace — Alderbrook Student Profiles & Music Pages",
    siteLabel: "myplace.local",
    dateLabel: "Active 2005",
    snippet: "Browse personal pages for Roxy (Radio Club), Amara (35mm Film), Luca (Vinyl & Track), Tariq (BBS Sysop), Nora (Sketchbook), and Priya.",
    keywords: ["myplace", "profile", "roxy", "amara", "luca", "tariq", "nora", "priya", "music", "photos", "film", "mixtape", "radio"],
  },
  {
    entryId: "idx_citywire",
    url: "citywire.local",
    title: "CityWire Alderbrook — Local News, Weather & Senior Rankings",
    siteLabel: "citywire.local",
    dateLabel: "Oct 2005 Edition",
    snippet: "Alderbrook Byte & Circuit opens walk-in hardware counter on Alder Ave. Plus midterm dates, Route 1 mist delays, and Cedarway Motel updates.",
    keywords: ["citywire", "news", "alderbrook", "byte", "circuit", "shop", "exams", "midterm", "bus", "weather", "motel"],
  },
  {
    entryId: "idx_jobs",
    url: "jobs.local",
    title: "Alderbrook Jobs & GigBoard — Student Shifts & Online Freelance",
    siteLabel: "jobs.local",
    dateLabel: "Hiring Now",
    snippet: "Need rent money for Cedarway Motel? Take remote layout & BBS cleanup briefs right from your PC or pick up shifts at Cedar Corner Market.",
    keywords: ["jobs", "gigboard", "work", "money", "rent", "freelance", "cash", "shift", "earn"],
  },
  {
    entryId: "idx_goldnet",
    url: "goldnet.local",
    title: "GoldNet — Digital Bullion Accounts & Daily Spot Rate",
    siteLabel: "goldnet.local",
    dateLabel: "Market Feed 2005",
    snippet: "Convert spare dollars into fractional digital gold grams. Daily Alderbrook exchange rates fluctuate on market bulletins.",
    keywords: ["goldnet", "gold", "bullion", "money", "invest", "finance", "rate", "trade"],
  },
  {
    entryId: "idx_mailbox",
    url: "mailbox.local",
    title: "Alderbrook Webmail — Check Your Student Inbox Online",
    siteLabel: "mailbox.local",
    dateLabel: "Webmail 2005",
    snippet: "Read school exam notices, TechMart/BidBay courier confirmations, freelance briefs, and messages from classmates.",
    keywords: ["mail", "mailbox", "email", "inbox", "webmail", "orders"],
  },
  {
    entryId: "idx_old_2003_bbs",
    url: "nightboard.local",
    title: "[Archive 2003] Ridge Storm Outage & Who Built Alderbrook's BBS?",
    siteLabel: "nightboard.local · Archive",
    dateLabel: "Nov 2003",
    snippet: "An archived 2003 NightBoard post mentioning a freshman handle 'nightowl_t' wiring a basement dial-up relay during the Cedar Ridge ice storm...",
    keywords: ["2003", "2004", "storm", "bbs", "archive", "secret", "nightowl_t", "tariq", "history", "ridge"],
  },
];

export function searchFindIt(query: string, currentDay: number): readonly FindItSearchEntry[] {
  const clean = query.trim().toLowerCase();
  if (!clean) {
    return FINDIT_SEARCH_INDEX.slice(0, 8);
  }
  const tokens = clean.split(/\s+/).filter(Boolean);
  const scored = FINDIT_SEARCH_INDEX.filter(
    (entry) => (entry.minDay ?? 1) <= currentDay,
  )
    .map((entry) => {
      const hay = `${entry.title} ${entry.snippet} ${entry.url} ${entry.keywords.join(" ")}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (entry.keywords.some((k) => k === token || k.includes(token))) score += 5;
        if (entry.title.toLowerCase().includes(token)) score += 3;
        if (hay.includes(token)) score += 1;
      }
      return { entry, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => s.entry);
}

export const INITIAL_NIGHTBOARD_THREADS: readonly NightBoardThread[] = [
  {
    threadId: "nb_slow_downloads",
    board: "Tech & Dial-Up",
    title: "Motel 56k downloads crawling + weird SearchMate bar??",
    authorHandle: "rx_radio05",
    createdDate: "Sep 28, 2005",
    posts: [
      {
        postId: "nbp_1",
        handle: "rx_radio05",
        roleBadge: "Radio Club",
        dateLabel: "Sep 28, 2005 · 22:14",
        body: "Trying to pull down RetroAmp and Pulse updates over 56k is pain. Also I installed WeatherBuddy with Recommended settings and now there is a giant SearchMate bar stuck on my Voyager browser lol help??",
        signature: "~ spinning indie rock on Alderbrook Student FM ~",
      },
      {
        postId: "nbp_2",
        handle: "nightowl_t",
        roleBadge: "SysOp",
        dateLabel: "Sep 28, 2005 · 22:39",
        body: "Classic trap. 1) Grab FlashFetch 3.1 from DownloadHub—it queues & resumes downloads and squeezes way steadier speed out of 56k. 2) Always pick CUSTOM install on WeatherBuddy and uncheck the toolbar. 3) If you already got hijacked, download SafeSweep 2.1 to scrub SearchMate cleanly. Add me on Pulse (@nightowl_t) if you're troubleshooting late.",
        signature: "Tariq · Orion 6.0 / 1GB RAM · ping ridge-bbs-relay",
        linkUrl: "downloadhub.local",
        linkLabel: "Open DownloadHub Mirror",
      },
    ],
    replyChoices: [
      {
        choiceId: "nb_reply_thanks_flashfetch",
        label: "Post: 'Grabbing FlashFetch right now—any DSL card tips?'",
        postBody: "Thanks for the heads-up! Downloading FlashFetch now. Is the 256k DSL PCI card worth it for Room 206?",
        followUpPost: {
          postId: "nbp_followup_dsl",
          handle: "nightowl_t",
          roleBadge: "SysOp",
          dateLabel: "Oct 2005 · Reply",
          body: "100% worth it. Check Alderbrook Byte & Circuit on Alder Ave. if you want to walk home with a DSL card today, or grab a cheap used one on BidBay if you don't mind waiting on Alderbrook Post. Just power down your PC before opening the tower!",
          signature: "Tariq · Orion 6.0 / 1GB RAM",
          linkUrl: "bidbay.local",
          linkLabel: "Browse BidBay Used Parts",
        },
      },
    ],
  },
  {
    threadId: "nb_orion6_photobox",
    board: "Tech & Dial-Up",
    title: "PSA: PhotoBox 3.0 will NOT install on starter Orion 5.0!",
    authorHandle: "film35_211",
    createdDate: "Oct 01, 2005",
    posts: [
      {
        postId: "nbp_pb_1",
        handle: "film35_211",
        roleBadge: "Photographer",
        dateLabel: "Oct 01, 2005 · 19:05",
        body: "Just uploaded my October 35mm roll as a ZIP on my MyPlace page! Heads up: you'll need ZipMate to unpack the archive and PhotoBox 3.0 to view the full darkroom scans—and PhotoBox requires Orion OS 6.0 + at least 768 MB RAM.",
        signature: "Amara · Cedarway Room 211 · Pentax K1000",
        linkUrl: "myplace.local/amara",
        linkLabel: "Visit Amara's MyPlace Page",
      },
      {
        postId: "nbp_pb_2",
        handle: "nightowl_t",
        roleBadge: "SysOp",
        dateLabel: "Oct 01, 2005 · 19:22",
        body: "Easy upgrade path for a 2-slot starter board (which comes with 1x 256 MB stick): buy a 512 MB DDR stick to reach 768 MB total + pick up an Orion OS 6.0 Install CD from Byte & Circuit or TechMart. Put the CD in, reboot, and run OS Setup.",
        signature: "Tariq · Orion 6.0 / 1GB RAM",
        linkUrl: "techmart.local",
        linkLabel: "Check TechMart RAM & OS CDs",
      },
    ],
    replyChoices: [
      {
        choiceId: "nb_reply_amara_roll",
        label: "Post: 'Saving up for 512 MB RAM + Orion 6 CD to see the roll!'",
        postBody: "Can't wait to see those 35mm scans—going to pick up a 512 MB stick and Orion 6.0 CD as soon as rent is covered!",
        followUpPost: {
          postId: "nbp_followup_amara",
          handle: "film35_211",
          roleBadge: "Photographer",
          dateLabel: "Oct 2005 · Reply",
          body: "No rush neighbor!! And if you need extra cash fast, check jobs.local—Lantern & Steam just posted a menu flyer gig!",
          signature: "Amara · Cedarway Room 211",
          linkUrl: "jobs.local",
          linkLabel: "Open Jobs & GigBoard",
        },
      },
    ],
  },
  {
    threadId: "nb_2003_cedar_storm",
    board: "Alderbrook Talk",
    title: "[2003 Archive] Who kept the ridge dial-up relay alive during the storm?",
    authorHandle: "rainy_sketch",
    createdDate: "Nov 14, 2003",
    posts: [
      {
        postId: "nbp_old_1",
        handle: "rainy_sketch",
        roleBadge: "Member since 2003",
        dateLabel: "Nov 14, 2003 · 23:41",
        body: "Half the streetlights by Canal Bridge are out, Lantern & Steam is running on candles, and somehow NightBoard is STILL online?? Whoever is running the battery backup on the ridge relay deserves free cardamom tea for life.",
        signature: "nora · sketching in the margins",
        linkUrl: "myplace.local/nora",
        linkLabel: "Nora's MyPlace",
      },
      {
        postId: "nbp_old_2",
        handle: "nightowl_t",
        roleBadge: "SysOp",
        dateLabel: "Nov 15, 2003 · 01:12",
        body: "Two car batteries and an old 486 box in a dry closet. Never let a town go silent during an October/November storm. I'll collect that cardamom tea someday.",
        signature: "Tariq · keeping the lights blinking since 2003",
      },
    ],
    replyChoices: [
      {
        choiceId: "nb_reply_bump_2003",
        label: "Post: 'Just found this 2003 thread—Alderbrook internet has real lore!'",
        postBody: "Reading this two years later in October 2005—had no idea Tariq ran the town relay on car batteries!",
      },
    ],
  },
  {
    threadId: "nb_late_night_music",
    board: "Music & Film",
    title: "Best late-night study tracks for RetroAmp? (2005 exchange)",
    authorHandle: "vinyl_track",
    createdDate: "Oct 02, 2005",
    posts: [
      {
        postId: "nbp_mus_1",
        handle: "vinyl_track",
        roleBadge: "Track Team",
        dateLabel: "Oct 02, 2005 · 21:50",
        body: "Drop your study playlists here. I put a 3-track acoustic ZIP up on my MyPlace page—grab RetroAmp 2.3 and ZipMate from DownloadHub to play them while cramming for midterms.",
        signature: "Luca · burned CD-Rs in locker 114",
        linkUrl: "myplace.local/luca",
        linkLabel: "Luca's MyPlace & Mixtape ZIP",
      },
    ],
    replyChoices: [
      {
        choiceId: "nb_reply_luca_mix",
        label: "Post: 'Grabbing the mixtape ZIP for RetroAmp tonight!'",
        postBody: "Grabbing your acoustic ZIP right now—perfect for late-night motel desk study sessions.",
      },
    ],
  },
];

export const MYPLACE_PROFILES: readonly MyPlaceProfile[] = [
  {
    slug: "roxy",
    characterId: "npc_roxy",
    displayName: "Roxy ★ Radio Club",
    pulseHandle: "rx_radio05",
    themeBg: "#1b1429",
    themeAccent: "#e05a88",
    themeText: "#f7eef5",
    moodText: "caffeinated & queuing Friday's synth block",
    listeningTo: "Midnight 56k Synth — Alderbrook FM Bootleg",
    bio: "Student radio host, mixtape dealer, and permanent resident of Pulse Messenger after 8 PM. Leave a comment or ping me if your Away Message is actually interesting.",
    aboutBullets: [
      "Pulse Handle: rx_radio05 (add me!!)",
      "Favorite hangout: Alderbrook High front courtyard",
      "Current enemy: SearchMate Browser Toolbar",
    ],
    topFriends: [
      { name: "Amara", slug: "amara" },
      { name: "Tariq", slug: "tariq" },
      { name: "Luca", slug: "luca" },
      { name: "Nora", slug: "nora" },
    ],
    initialComments: [
      {
        commentId: "mpc_roxy_1",
        author: "vinyl_track (Luca)",
        dateLabel: "Oct 02, 2005",
        text: "Still waiting on you to play Track 3 from my CD-R on Friday's show.",
      },
    ],
    guestbookChoices: [
      {
        choiceId: "gb_roxy_1",
        label: "Sign guestbook: 'Love the radio block—catch you on Pulse!'",
        text: "Your late-night playlist is saving my senior year. Catch you on Pulse!",
      },
    ],
  },
  {
    slug: "amara",
    characterId: "npc_amara",
    displayName: "Amara // 35mm Alderbrook",
    pulseHandle: "film35_211",
    themeBg: "#241d18",
    themeAccent: "#d99241",
    themeText: "#f7efe4",
    moodText: "sorting contact sheets under amber lamps",
    listeningTo: "Cedarway Neon Echo (Vinyl Rip)",
    bio: "Shooting October rain, wet cedar streets, and motel neon on 400-speed film. Temporarily camped out in Cedarway Motel Room 211.",
    aboutBullets: [
      "Pulse Handle: film35_211",
      "Camera: Pentax K1000 · 50mm f/1.7",
      "Unpack my Roll #14 ZIP with ZipMate & open in PhotoBox 3.0!",
    ],
    topFriends: [
      { name: "Nora", slug: "nora" },
      { name: "Roxy", slug: "roxy" },
      { name: "Priya", slug: "priya" },
    ],
    downloadableZip: {
      fileName: "amara_roll14_35mm.zip",
      label: "Download Roll #14 35mm Scans ZIP (1.9 MB)",
      sizeBytes: 1_920_000,
      payload: [
        {
          name: "amara_cedar_mist_01.jpg",
          kind: "image",
          sizeBytes: 910_000,
          imageId: "photo_amara_cedar_mist",
        },
        {
          name: "amara_neon_puddle_02.jpg",
          kind: "image",
          sizeBytes: 980_000,
          imageId: "photo_amara_neon_rain",
        },
        {
          name: "roll14_darkroom_notes.txt",
          kind: "text",
          sizeBytes: 360,
          content:
            "ROLL #14 NOTES — AMARA (ROOM 211)\nShot on 400 ISO film after the Tuesday drizzle.\nIf you actually upgraded to Orion 6.0 + 768MB RAM just to open these in PhotoBox, you officially win Neighbor of the Year. Ping @film35_211 on Pulse!",
        },
      ],
    },
    initialComments: [
      {
        commentId: "mpc_amara_1",
        author: "rainy_sketch (Nora)",
        dateLabel: "Oct 01, 2005",
        text: "The reflection in the motel puddle shot looks like oil paint!!",
      },
    ],
    guestbookChoices: [
      {
        choiceId: "gb_amara_1",
        label: "Sign guestbook: 'Grabbing Roll #14—Room 206 says hi!'",
        text: "Grabbing Roll #14 right now! Room 206 neighbor checking in.",
      },
    ],
  },
  {
    slug: "tariq",
    characterId: "npc_tariq",
    displayName: "nightowl_t :: orion sysop",
    pulseHandle: "nightowl_t",
    themeBg: "#0d161b",
    themeAccent: "#44b39d",
    themeText: "#d9ece8",
    moodText: "patching packet logs at 01:00",
    listeningTo: "Server Fan Hum & Rain",
    bio: "Running Alderbrook's NightBoard relay since 2003. If your Orion PC is swapping to pagefile or your 56k drops mid-download, you're probably ignoring RAM limits.",
    aboutBullets: [
      "Pulse Handle: nightowl_t",
      "Terminal tip: try 'tracert nightboard.local' and 'sysinfo'",
      "Usually at Ridge Library afternoon or Lantern & Steam late evening",
    ],
    topFriends: [
      { name: "Roxy", slug: "roxy" },
      { name: "Nora", slug: "nora" },
      { name: "Luca", slug: "luca" },
    ],
    initialComments: [
      {
        commentId: "mpc_tariq_1",
        author: "rx_radio05 (Roxy)",
        dateLabel: "Sep 29, 2005",
        text: "SafeSweep saved my browser, you owe yourself a coffee.",
      },
    ],
    guestbookChoices: [
      {
        choiceId: "gb_tariq_1",
        label: "Sign guestbook: 'Read the 2003 storm archive—legendary relay.'",
        text: "Found the 2003 storm thread on NightBoard. Respect for keeping the town online.",
      },
    ],
  },
  {
    slug: "nora",
    characterId: "npc_lena",
    displayName: "Nora's Margin Sketchbook",
    pulseHandle: "rainy_sketch",
    themeBg: "#26201c",
    themeAccent: "#c98b5b",
    themeText: "#f2e8dc",
    moodText: "watching rain streaks from the oak booth",
    listeningTo: "Alderbrook Rain Lo-Fi",
    bio: "Watercolors, ink pens, spiced cardamom tea, and trying not to get charcoal on my cardigan sleeves.",
    aboutBullets: [
      "Pulse Handle: rainy_sketch",
      "Usual spot: Lantern & Steam Café window table",
      "Always happy to trade study breaks for tea",
    ],
    topFriends: [
      { name: "Amara", slug: "amara" },
      { name: "Priya", slug: "priya" },
      { name: "Tariq", slug: "tariq" },
    ],
    initialComments: [
      {
        commentId: "mpc_nora_1",
        author: "lantern_brew (Kenji)",
        dateLabel: "Oct 02, 2005",
        text: "Saved your usual corner mug by the warm lamp.",
      },
    ],
    guestbookChoices: [
      {
        choiceId: "gb_nora_1",
        label: "Sign guestbook: 'See you by the café window soon!'",
        text: "Love the sketchbook page—see you at Lantern & Steam soon!",
      },
    ],
  },
  {
    slug: "luca",
    characterId: "npc_luca",
    displayName: "Luca // Track & Vinyl",
    pulseHandle: "vinyl_track",
    themeBg: "#18211d",
    themeAccent: "#77a885",
    themeText: "#e6efe8",
    moodText: "cooling down after 800m repeats",
    listeningTo: "Autumn Track Acoustic Demo",
    bio: "Varsity track senior, secondhand vinyl hunter, and proud burner of 700MB CD-Rs.",
    aboutBullets: [
      "Pulse Handle: vinyl_track",
      "Grab my study mixtape ZIP below and unzip into C:/Music for RetroAmp!",
    ],
    topFriends: [
      { name: "Roxy", slug: "roxy" },
      { name: "Tariq", slug: "tariq" },
      { name: "Priya", slug: "priya" },
    ],
    downloadableZip: {
      fileName: "luca_autumn_mixtape.zip",
      label: "Download Luca's Study Mixtape ZIP (1.4 MB)",
      sizeBytes: 1_440_000,
      payload: [
        {
          name: "ridge_track_dusk.mp3",
          kind: "audio",
          sizeBytes: 1_400_000,
          trackId: "track_ridge_dusk",
        },
        {
          name: "liner_notes.txt",
          kind: "text",
          sizeBytes: 240,
          content: "Recorded on a 4-track cassette deck in my garage. Play in RetroAmp while studying for midterms! — Luca",
        },
      ],
    },
    initialComments: [],
    guestbookChoices: [
      {
        choiceId: "gb_luca_1",
        label: "Sign guestbook: 'Downloading the mixtape ZIP—thanks Luca!'",
        text: "Grabbing the acoustic ZIP for late-night studying. Appreciate it!",
      },
    ],
  },
  {
    slug: "priya",
    characterId: "npc_priya",
    displayName: "Priya — Stage & Rhetoric",
    pulseHandle: "stage_poise",
    themeBg: "#261621",
    themeAccent: "#b85c8a",
    themeText: "#f6eaf0",
    moodText: "annotating Act III with chai",
    listeningTo: "Acoustic Cello & Rain",
    bio: "Alderbrook High Debate Captain & Autumn Showcase lead. Yes, I actually do relax occasionally—usually at Lantern & Steam after 4 PM.",
    aboutBullets: [
      "Pulse Handle: stage_poise",
      "Midterm tip: debate your own study outline out loud",
    ],
    topFriends: [
      { name: "Nora", slug: "nora" },
      { name: "Amara", slug: "amara" },
    ],
    initialComments: [],
    guestbookChoices: [
      {
        choiceId: "gb_priya_1",
        label: "Sign guestbook: 'Break a leg at showcase rehearsal!'",
        text: "Good luck with the autumn showcase—don't forget to grab chai after!",
      },
    ],
  },
];

export const INITIAL_FREELANCE_GIGS: readonly FreelanceGig[] = [
  {
    gigId: "gig_cafe_menu_flyer",
    clientName: "Lantern & Steam Café",
    title: "Autumn Spiced Tea Menu Flyer Layout",
    payCents: 3800,
    summary: "Format the October seasonal drink list and warm typography notes for Kenji's counter printout.",
    minDay: 1,
  },
  {
    gigId: "gig_bbs_log_cleanup",
    clientName: "Alderbrook Ridge BBS (Tariq)",
    title: "Clean Up 2004 NightBoard Archive Index",
    payCents: 4400,
    summary: "Verify broken local mirrors and organize old dial-up FAQ tags for Tariq's weekend relay backup.",
    minDay: 1,
  },
  {
    gigId: "gig_drama_poster",
    clientName: "Alderbrook High Drama Club (Priya)",
    title: "Autumn Showcase Audition Callboard Sheet",
    payCents: 5200,
    summary: "Compile audition time slots and print-ready flyers for the main hallway bulletin board.",
    requiredSoftwareId: "soft_zipmate",
    minDay: 2,
  },
  {
    gigId: "gig_byte_circuit_catalog",
    clientName: "Alderbrook Byte & Circuit",
    title: "Digitize October RAM & IDE Price Sheet",
    payCents: 6500,
    summary: "Transcribe shelf inventory SKUs and compatibility notes for the Alder Ave. hardware shop.",
    requiredSoftwareId: "soft_flashfetch",
    minDay: 2,
  },
];

export function computeGoldNetRateCentsPerGram(dayNumber: number): {
  readonly rateCents: number;
  readonly deltaPercent: number;
  readonly headline: string;
} {
  const wave = Math.sin(dayNumber * 1.35) * 260 + Math.cos(dayNumber * 0.7) * 140;
  const rateCents = Math.round(1520 + wave); // ~$11.20 to ~$19.20 per gram
  const prevWave = Math.sin((dayNumber - 1) * 1.35) * 260 + Math.cos((dayNumber - 1) * 0.7) * 140;
  const prevRate = Math.round(1520 + prevWave);
  const deltaPercent = Number((((rateCents - prevRate) / Math.max(1, prevRate)) * 100).toFixed(1));
  const headlines = [
    "Regional bullion vaults steady ahead of autumn bond auctions.",
    "Small-investor online gold demand ticks higher across Pacific exchanges.",
    "Currency desks report mild profit-taking after yesterday's rally.",
    "Analysts expect choppy October trading in fractional e-gold desks.",
  ];
  return {
    rateCents,
    deltaPercent,
    headline: headlines[Math.abs(dayNumber) % headlines.length],
  };
}

export function createInitialInternetWorldState(): InternetWorldState {
  const nightBoardPostsByThread: Record<string, readonly NightBoardPost[]> = {};
  for (const t of INITIAL_NIGHTBOARD_THREADS) {
    nightBoardPostsByThread[t.threadId] = t.posts;
  }
  const myPlaceCommentsBySlug: Record<
    string,
    readonly {
      readonly commentId: string;
      readonly author: string;
      readonly dateLabel: string;
      readonly text: string;
    }[]
  > = {};
  for (const p of MYPLACE_PROFILES) {
    myPlaceCommentsBySlug[p.slug] = p.initialComments;
  }

  return {
    nightBoardPostsByThread,
    myPlaceCommentsBySlug,
    completedGigIds: [],
    goldNet: {
      gramsOwned: 0,
      ledger: [],
    },
    onlineWork: createInitialOnlineWorkState(),
    alderBank: createInitialAlderBankState(),
    discoveredHandles: ["rx_radio05", "mara_notes", "rainy_sketch"],
    visitedUrls: ["findit.local"],
  };
}

export function buyGoldNetGrams(
  state: GoldNetState,
  gramsHundredths: number,
  dayNumber: number,
): { readonly next: GoldNetState; readonly costCents: number } {
  const { rateCents } = computeGoldNetRateCentsPerGram(dayNumber);
  const costCents = Math.round((gramsHundredths / 100) * rateCents);
  return {
    costCents,
    next: {
      gramsOwned: state.gramsOwned + gramsHundredths,
      ledger: [
        {
          entryId: `gn_${state.ledger.length + 1}`,
          day: dayNumber,
          action: "buy",
          gramsHundredths,
          rateCentsPerGram: rateCents,
          totalCents: costCents,
        },
        ...state.ledger.slice(0, 14),
      ],
    },
  };
}

export function sellGoldNetGrams(
  state: GoldNetState,
  gramsHundredths: number,
  dayNumber: number,
): { readonly next: GoldNetState; readonly proceedsCents: number } {
  const actual = Math.min(state.gramsOwned, gramsHundredths);
  if (actual <= 0) {
    return { next: state, proceedsCents: 0 };
  }
  const { rateCents } = computeGoldNetRateCentsPerGram(dayNumber);
  const proceedsCents = Math.round((actual / 100) * rateCents);
  return {
    proceedsCents,
    next: {
      gramsOwned: state.gramsOwned - actual,
      ledger: [
        {
          entryId: `gn_${state.ledger.length + 1}`,
          day: dayNumber,
          action: "sell",
          gramsHundredths: actual,
          rateCentsPerGram: rateCents,
          totalCents: proceedsCents,
        },
        ...state.ledger.slice(0, 14),
      ],
    },
  };
}
