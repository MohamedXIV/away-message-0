export type WebPaletteId =
  | "amber_espresso"
  | "midnight_vinyl"
  | "sage_botanical"
  | "crimson_stage"
  | "cobalt_bbs";

export type WebLayoutId =
  | "two_column_classic"
  | "centered_poster"
  | "sidebar_profile";

export type WebWidgetId =
  | "music_box"
  | "top_friends"
  | "guestbook"
  | "menu_table"
  | "hours_box"
  | "show_flyer";

export interface WebCommissionBrief {
  readonly commissionId: string;
  readonly clientName: string;
  readonly projectTitle: string;
  readonly kindLabel: "MyPlace Theme" | "HTML Page";
  readonly briefSummary: string;
  readonly basePayCents: number;
  readonly minDay: number;
  readonly requiredPaletteId: WebPaletteId;
  readonly requiredLayoutId: WebLayoutId;
  readonly requiredWidgets: readonly [WebWidgetId, WebWidgetId];
  readonly codeLines: readonly string[];
  readonly bugLineIndex: number;
  readonly bugHint: string;
  readonly fixOptions: readonly [
    { readonly id: string; readonly label: string; readonly patchedLine: string; readonly isCorrect: boolean },
    { readonly id: string; readonly label: string; readonly patchedLine: string; readonly isCorrect: boolean },
    { readonly id: string; readonly label: string; readonly patchedLine: string; readonly isCorrect: boolean },
  ];
  readonly clientPraise: string;
}

export interface HelpDeskProcessRow {
  readonly pid: number;
  readonly processName: string;
  readonly publisher: string;
  readonly cpuPct: number;
  readonly ramMb: number;
  readonly clueNote: string;
  readonly isThreat: boolean;
}

export interface HelpDeskReceiptRow {
  readonly rowId: string;
  readonly itemLabel: string;
  readonly receiptQty: number;
  readonly receiptUnitCents: number;
  readonly draftQty: number;
  readonly draftUnitCents: number;
  readonly hasError: boolean;
  readonly fixOptions: readonly [
    { readonly id: string; readonly label: string; readonly qty: number; readonly unitCents: number; readonly isCorrect: boolean },
    { readonly id: string; readonly label: string; readonly qty: number; readonly unitCents: number; readonly isCorrect: boolean },
    { readonly id: string; readonly label: string; readonly qty: number; readonly unitCents: number; readonly isCorrect: boolean },
  ];
}

export interface HelpDeskTicket {
  readonly ticketId: string;
  readonly kind: "pc_repair" | "data_entry";
  readonly senderName: string;
  readonly subject: string;
  readonly body: string;
  readonly basePayCents: number;
  readonly bonusSoftwareId?: "soft_zipmate" | "soft_safesweep" | "soft_flashfetch";
  readonly softwareBonusCents: number;
  readonly processes?: readonly HelpDeskProcessRow[];
  readonly receiptStoreName?: string;
  readonly receiptRows?: readonly HelpDeskReceiptRow[];
  readonly resolutionPraise: string;
}

export type BidBayVisualKind =
  | "cd_case"
  | "camera_35mm"
  | "walkman_tape"
  | "retro_cartridge"
  | "pc_ram_stick";

export interface BidBayThriftListing {
  readonly listingId: string;
  readonly title: string;
  readonly category: "CD & Audio" | "35mm & Photo" | "PC & Hardware" | "Retro Games";
  readonly visualKind: BidBayVisualKind;
  readonly sellerLabel: string;
  readonly condition: "Rough" | "Good" | "Mint";
  readonly startingBidCents: number;
  readonly rivalHandle: string;
  readonly rivalMaxBidCents: number;
  readonly baseMarketValueCents: number;
  readonly demandLabel: "Cool" | "Steady" | "Hot";
  readonly notes: string;
}

export type BidBayFlipPhysicalStatus =
  | "in_transit"
  | "in_mailbox"
  | "on_desk_raw"
  | "restored_ready";

export interface OwnedBidBayFlipItem {
  readonly flipId: string;
  readonly listingId: string;
  readonly title: string;
  readonly category: BidBayThriftListing["category"];
  readonly visualKind: BidBayVisualKind;
  readonly sellerLabel: string;
  readonly boughtPriceCents: number;
  readonly baseMarketValueCents: number;
  readonly boughtDay: number;
  readonly status: BidBayFlipPhysicalStatus;
  readonly arrivesAtMinute: number;
  readonly cleaned: boolean;
  readonly restorationBonusPct: number;
}

export interface NightBoardModTicket {
  readonly modTicketId: string;
  readonly boardName: "Tech & Dial-Up" | "Alderbrook Talk" | "Music & Film";
  readonly authorHandle: string;
  readonly accountMeta: string;
  readonly threadTitle: string;
  readonly threadPosts: readonly { readonly handle: string; readonly text: string }[];
  readonly reportReason: string;
  readonly ruleRef: string;
  readonly correctAction: "approve" | "move_board" | "lock_spam";
  readonly rewardCents: number;
  readonly resolutionNote: string;
}

export interface MediaReviewPrompt {
  readonly reviewId: string;
  readonly title: string;
  readonly mediaKind: "PC / Console Game" | "Album / EP" | "Indie Film";
  readonly yearLabel: string;
  readonly synopsis: string;
  readonly pressNotes: readonly [string, string, string];
  readonly headlineHooks: readonly [string, string, string];
  readonly payCents: number;
  readonly readerHandle: string;
  readonly readerReply: string;
}

export interface PublishedMediaReview {
  readonly reviewId: string;
  readonly title: string;
  readonly mediaKind: string;
  readonly headline: string;
  readonly craftScore: number;
  readonly vibeScore: number;
  readonly replayScore: number;
  readonly ratingStars: number;
  readonly toneLabel: string;
  readonly highlightLabel: string;
  readonly verdictLine: string;
  readonly publishedDay: number;
  readonly readerHandle: string;
  readonly readerReply: string;
}

export interface OnlineWorkState {
  readonly completedCommissionIds: readonly string[];
  readonly completedHelpDeskIds: readonly string[];
  readonly resolvedModTicketIds: readonly string[];
  readonly publishedReviews: readonly PublishedMediaReview[];
  readonly purchasedBidBayKeys: readonly string[];
  readonly flipInventory: readonly OwnedBidBayFlipItem[];
  readonly nextFlipSeq: number;
  readonly webCraftReputation: number;
  readonly moderatorReputation: number;
  readonly totalOnlineEarningsCents: number;
}

export const BIDBAY_SHIPPING_MINUTES = 150; // 2.5 in-game hours courier to Upper Landing Mailbox

export const WEB_PALETTE_OPTIONS: readonly {
  readonly id: WebPaletteId;
  readonly label: string;
  readonly bgHex: string;
  readonly accentHex: string;
  readonly textHex: string;
}[] = [
  {
    id: "amber_espresso",
    label: "Espresso & Amber",
    bgHex: "#241914",
    accentHex: "#d99245",
    textHex: "#f7efe4",
  },
  {
    id: "midnight_vinyl",
    label: "Midnight Indigo",
    bgHex: "#15192b",
    accentHex: "#6ba4e8",
    textHex: "#eef3ff",
  },
  {
    id: "sage_botanical",
    label: "Botanical Sage",
    bgHex: "#17241d",
    accentHex: "#6eb88d",
    textHex: "#eff7f1",
  },
  {
    id: "crimson_stage",
    label: "Velvet Crimson",
    bgHex: "#29141a",
    accentHex: "#e36978",
    textHex: "#fff0f2",
  },
  {
    id: "cobalt_bbs",
    label: "Classic Cobalt",
    bgHex: "#122138",
    accentHex: "#55a8f0",
    textHex: "#edf5ff",
  },
];

export const WEB_LAYOUT_OPTIONS: readonly {
  readonly id: WebLayoutId;
  readonly label: string;
  readonly desc: string;
}[] = [
  {
    id: "sidebar_profile",
    label: "MyPlace Sidebar",
    desc: "Left profile + music box, right wall",
  },
  {
    id: "centered_poster",
    label: "Centered Flyer",
    desc: "Print-ready showcase banner",
  },
  {
    id: "two_column_classic",
    label: "2-Column Portal",
    desc: "Clean 56k nav + content table",
  },
];

export const WEB_WIDGET_OPTIONS: readonly {
  readonly id: WebWidgetId;
  readonly label: string;
}[] = [
  { id: "music_box", label: "MP3 Player Box" },
  { id: "top_friends", label: "Top 8 Friends" },
  { id: "guestbook", label: "Guestbook Wall" },
  { id: "menu_table", label: "Price / Menu Table" },
  { id: "hours_box", label: "Shop Hours Box" },
  { id: "show_flyer", label: "Audition / Show Dates" },
];

export const WEB_COMMISSIONS: readonly WebCommissionBrief[] = [
  {
    commissionId: "wc_roxy_myplace",
    clientName: "Roxy (Campus Radio)",
    projectTitle: "Roxy FM Midnight MyPlace Theme",
    kindLabel: "MyPlace Theme",
    briefSummary:
      "Needs Midnight Indigo palette, MyPlace Sidebar layout, MP3 Player + Top 8 Friends widgets, and fix the broken audio embed tag.",
    basePayCents: 4200,
    minDay: 1,
    requiredPaletteId: "midnight_vinyl",
    requiredLayoutId: "sidebar_profile",
    requiredWidgets: ["music_box", "top_friends"],
    codeLines: [
      "<html>",
      "  <body bgcolor=\"#15192b\" text=\"#eef3ff\">",
      "    <h1>Roxy FM — Late Night Tape Set</h1>",
      "    <table width=\"640\" cellpadding=\"6\">",
      "      <tr><td><embed src=\"bootleg.mp3\" autostart=true</td></tr>",
      "      <tr><td><a href=\"guestbook.html\">Sign Guestbook</a></td></tr>",
      "    </table>",
      "  </body>",
    ],
    bugLineIndex: 4,
    bugHint: "Look for an unclosed <embed> tag with unquoted attributes on line 5.",
    fixOptions: [
      {
        id: "fix_a",
        label: "Close <embed> and quote autostart=\"false\"",
        patchedLine: "      <tr><td><embed src=\"bootleg.mp3\" autostart=\"false\" /></td></tr>",
        isCorrect: true,
      },
      {
        id: "fix_b",
        label: "Delete the closing </table> tag",
        patchedLine: "      <tr><td><embed src=\"bootleg.mp3\">",
        isCorrect: false,
      },
      {
        id: "fix_c",
        label: "Wrap the body inside <marquee>",
        patchedLine: "      <tr><td><marquee src=\"bootleg.mp3\"></td></tr>",
        isCorrect: false,
      },
    ],
    clientPraise:
      "Roxy: 'Clean code and zero browser freeze on 56k! Sending your WebCraft wire transfer now.'",
  },
  {
    commissionId: "wc_kenji_cafe_menu",
    clientName: "Kenji (Lantern & Steam)",
    projectTitle: "Lantern & Steam Autumn Menu Page",
    kindLabel: "HTML Page",
    briefSummary:
      "Warm Espresso & Amber palette, 2-Column Portal layout, Menu Table + Shop Hours widgets, and fix the broken table closing tag.",
    basePayCents: 4600,
    minDay: 1,
    requiredPaletteId: "amber_espresso",
    requiredLayoutId: "two_column_classic",
    requiredWidgets: ["menu_table", "hours_box"],
    codeLines: [
      "<html>",
      "  <body bgcolor=\"#241914\" text=\"#f7efe4\">",
      "    <h2>Lantern &amp; Steam — October Tea List</h2>",
      "    <table border=\"1\" width=\"100%\">",
      "      <tr><td>Cardamom Chai</td><td>$3.25</td></tr>",
      "      <tr><td>Cedar Honey Latte</td><td>$3.75</td></tr>",
      "    </tble>",
      "  </body>",
    ],
    bugLineIndex: 6,
    bugHint: "Line 7 has a misspelled table closing tag breaking Voyager's layout.",
    fixOptions: [
      {
        id: "fix_a",
        label: "Add an extra <tr> before </body>",
        patchedLine: "    <tr></tble>",
        isCorrect: false,
      },
      {
        id: "fix_b",
        label: "Correct misspelled </tble> to </table>",
        patchedLine: "    </table>",
        isCorrect: true,
      },
      {
        id: "fix_c",
        label: "Replace with </div>",
        patchedLine: "    </div>",
        isCorrect: false,
      },
    ],
    clientPraise:
      "Kenji: 'Prints cleanly on one sheet for the counter! Wire transfer submitted to AlderBank.'",
  },
  {
    commissionId: "wc_priya_drama_flyer",
    clientName: "Priya (Drama Club)",
    projectTitle: "Autumn Showcase Audition Flyer",
    kindLabel: "HTML Page",
    briefSummary:
      "Velvet Crimson palette, Centered Flyer layout, Audition Dates + Guestbook widgets, and fix the broken poster image tag.",
    basePayCents: 5200,
    minDay: 2,
    requiredPaletteId: "crimson_stage",
    requiredLayoutId: "centered_poster",
    requiredWidgets: ["show_flyer", "guestbook"],
    codeLines: [
      "<html>",
      "  <body bgcolor=\"#29141a\" text=\"#fff0f2\">",
      "    <center>",
      "      <h1>Alderbrook Autumn Showcase</h1>",
      "      <img href=\"poster_2005.jpg\" width=\"420\">",
      "      <p>Auditions: Thursday 15:30 — Auditorium</p>",
      "    </center>",
      "  </body>",
    ],
    bugLineIndex: 4,
    bugHint: "Images in HTML use src=..., not href=...!",
    fixOptions: [
      {
        id: "fix_a",
        label: "Change href= to src= and add alt text",
        patchedLine: "      <img src=\"poster_2005.jpg\" alt=\"Showcase Poster\" width=\"420\" />",
        isCorrect: true,
      },
      {
        id: "fix_b",
        label: "Remove the <center> tag",
        patchedLine: "      <img href=\"poster_2005.jpg\">",
        isCorrect: false,
      },
      {
        id: "fix_c",
        label: "Rename <img> to <picturelink>",
        patchedLine: "      <picturelink href=\"poster_2005.jpg\" />",
        isCorrect: false,
      },
    ],
    clientPraise:
      "Priya: 'The stage poster finally loads on the library PCs! Sent your payment to AlderBank.'",
  },
  {
    commissionId: "wc_tariq_bbs_mirror",
    clientName: "Tariq (Ridge BBS)",
    projectTitle: "Alderbrook Ridge BBS Index Portal",
    kindLabel: "HTML Page",
    briefSummary:
      "Classic Cobalt palette, 2-Column Portal layout, Hours Box + Guestbook widgets, and repair the broken mailto anchor tag.",
    basePayCents: 5800,
    minDay: 2,
    requiredPaletteId: "cobalt_bbs",
    requiredLayoutId: "two_column_classic",
    requiredWidgets: ["hours_box", "guestbook"],
    codeLines: [
      "<html>",
      "  <body bgcolor=\"#122138\" text=\"#edf5ff\">",
      "    <h2>Alderbrook Ridge BBS Archive</h2>",
      "    <p>Dial-up mirror nodes online 18:00–02:00</p>",
      "    <p>Contact sysop: <a link=\"tariq@aldernet.local\">Email Tariq</a></p>",
      "    <hr />",
      "  </body>",
      "</html>",
    ],
    bugLineIndex: 4,
    bugHint: "Line 5 uses an invalid 'link' attribute instead of 'href' on the <a> tag.",
    fixOptions: [
      {
        id: "fix_a",
        label: "Replace link= with href=\"mailto:tariq@aldernet.local\"",
        patchedLine: "    <p>Contact sysop: <a href=\"mailto:tariq@aldernet.local\">Email Tariq</a></p>",
        isCorrect: true,
      },
      {
        id: "fix_b",
        label: "Delete the closing </a> tag",
        patchedLine: "    <p>Contact sysop: <a link=\"tariq@aldernet.local\">Email Tariq</p>",
        isCorrect: false,
      },
      {
        id: "fix_c",
        label: "Turn the anchor into <blink>",
        patchedLine: "    <p>Contact sysop: <blink>Email Tariq</blink></p>",
        isCorrect: false,
      },
    ],
    clientPraise:
      "Tariq: 'Sharp markup and sub-2KB page weight. Direct deposit queued for you.'",
  },
];

export const HELPDESK_TICKETS: readonly HelpDeskTicket[] = [
  {
    ticketId: "hd_spyware_scan_01",
    kind: "pc_repair",
    senderName: "Mrs. Halvorsen (Cedar Ave.)",
    subject: "Voyager opens casino popups & 56k modem freezes",
    body: "Inspect Mrs. Halvorsen's running processes below. Terminate ONLY the 2 rogue adware/dialer processes without killing Orion OS core services.",
    basePayCents: 3200,
    bonusSoftwareId: "soft_safesweep",
    softwareBonusCents: 700,
    processes: [
      {
        pid: 104,
        processName: "orion_kern.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 2,
        ramMb: 18,
        clueNote: "Core OS kernel — DO NOT END",
        isThreat: false,
      },
      {
        pid: 218,
        processName: "smiley_toolbar_32.exe",
        publisher: "Unknown (FreeCursors)",
        cpuPct: 39,
        ramMb: 52,
        clueNote: "Injecting homepage hijack & casino popups",
        isThreat: true,
      },
      {
        pid: 240,
        processName: "voyager.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 8,
        ramMb: 28,
        clueNote: "User web browser",
        isThreat: false,
      },
      {
        pid: 311,
        processName: "tcpip_dial.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 1,
        ramMb: 6,
        clueNote: "Legitimate 56k PPP dialer",
        isThreat: false,
      },
      {
        pid: 409,
        processName: "dialer_900_silent.exe",
        publisher: "Unverified Temp Folder",
        cpuPct: 28,
        ramMb: 34,
        clueNote: "Rogue modem hijacker running from C:/Temp",
        isThreat: true,
      },
      {
        pid: 452,
        processName: "print_spool.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 0,
        ramMb: 5,
        clueNote: "Standard desk printer service",
        isThreat: false,
      },
    ],
    resolutionPraise:
      "Both rogue spyware processes quarantined! Mrs. Halvorsen's modem is steady again—payment sent to AlderBank.",
  },
  {
    ticketId: "hd_data_market_ledger",
    kind: "data_entry",
    senderName: "Sam (Cedar Corner Market)",
    subject: "Audit Tuesday Night Supplier Receipt vs. Spreadsheet",
    body: "Compare Sam's scanned supplier receipt against the draft spreadsheet. Click the 2 mistyped rows and correct them so the totals reconcile to the exact cent.",
    basePayCents: 3000,
    softwareBonusCents: 0,
    receiptStoreName: "Cascade Valley Wholesale — Invoice #4082",
    receiptRows: [
      {
        rowId: "r1",
        itemLabel: "Oat Granola Bars (Box)",
        receiptQty: 4,
        receiptUnitCents: 650,
        draftQty: 4,
        draftUnitCents: 650,
        hasError: false,
        fixOptions: [
          { id: "ok", label: "4 × $6.50 ($26.00)", qty: 4, unitCents: 650, isCorrect: true },
          { id: "b1", label: "6 × $6.50 ($39.00)", qty: 6, unitCents: 650, isCorrect: false },
          { id: "b2", label: "4 × $5.60 ($22.40)", qty: 4, unitCents: 560, isCorrect: false },
        ],
      },
      {
        rowId: "r2",
        itemLabel: "Blank CD-R 10-Pack",
        receiptQty: 3,
        receiptUnitCents: 890,
        draftQty: 3,
        draftUnitCents: 980,
        hasError: true,
        fixOptions: [
          { id: "f1", label: "3 × $8.90 ($26.70)", qty: 3, unitCents: 890, isCorrect: true },
          { id: "f2", label: "3 × $9.80 ($29.40)", qty: 3, unitCents: 980, isCorrect: false },
          { id: "f3", label: "2 × $8.90 ($17.80)", qty: 2, unitCents: 890, isCorrect: false },
        ],
      },
      {
        rowId: "r3",
        itemLabel: "AA Alkaline Battery Pack",
        receiptQty: 5,
        receiptUnitCents: 420,
        draftQty: 2,
        draftUnitCents: 420,
        hasError: true,
        fixOptions: [
          { id: "f1", label: "2 × $4.20 ($8.40)", qty: 2, unitCents: 420, isCorrect: false },
          { id: "f2", label: "5 × $4.20 ($21.00)", qty: 5, unitCents: 420, isCorrect: true },
          { id: "f3", label: "5 × $2.40 ($12.00)", qty: 5, unitCents: 240, isCorrect: false },
        ],
      },
      {
        rowId: "r4",
        itemLabel: "Citrus Soda 12-Can Case",
        receiptQty: 2,
        receiptUnitCents: 750,
        draftQty: 2,
        draftUnitCents: 750,
        hasError: false,
        fixOptions: [
          { id: "ok", label: "2 × $7.50 ($15.00)", qty: 2, unitCents: 750, isCorrect: true },
          { id: "b1", label: "2 × $5.70 ($11.40)", qty: 2, unitCents: 570, isCorrect: false },
          { id: "b2", label: "3 × $7.50 ($22.50)", qty: 3, unitCents: 750, isCorrect: false },
        ],
      },
    ],
    resolutionPraise:
      "Invoice #4082 reconciles to $88.70 to the penny! Sam sent your HelpDesk wire transfer.",
  },
  {
    ticketId: "hd_ram_hog_02",
    kind: "pc_repair",
    senderName: "Coach Hal (Alderbrook Athletics)",
    subject: "Office PC hits 98% RAM opening team spreadsheets",
    body: "Identify and end the 2 runaway background memory-leak / adware processes clogging Coach Hal's 128MB Orion PC without terminating Orion OS services.",
    basePayCents: 3500,
    bonusSoftwareId: "soft_zipmate",
    softwareBonusCents: 600,
    processes: [
      {
        pid: 102,
        processName: "orion_kern.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 3,
        ramMb: 16,
        clueNote: "Core OS kernel — DO NOT END",
        isThreat: false,
      },
      {
        pid: 188,
        processName: "desktop_shell.exe",
        publisher: "Orion Systems Corp.",
        cpuPct: 2,
        ramMb: 14,
        clueNote: "Taskbar & window manager",
        isThreat: false,
      },
      {
        pid: 277,
        processName: "bonzi_helper_ad.exe",
        publisher: "PromoWare 2004",
        cpuPct: 31,
        ramMb: 46,
        clueNote: "Unrequested animated adware leaking RAM",
        isThreat: true,
      },
      {
        pid: 304,
        processName: "roster_calc.exe",
        publisher: "Orion Office Suite",
        cpuPct: 5,
        ramMb: 12,
        clueNote: "Coach Hal's open team spreadsheet",
        isThreat: false,
      },
      {
        pid: 391,
        processName: "weather_ticker_dup.exe",
        publisher: "Unknown Bundle",
        cpuPct: 24,
        ramMb: 38,
        clueNote: "Duplicate ad-bar polling every 2 seconds",
        isThreat: true,
      },
    ],
    resolutionPraise:
      "Freed 84MB of RAM cleanly! Coach Hal's roster sheet opens smoothly now—wire transfer queued.",
  },
  {
    ticketId: "hd_data_byte_skus",
    kind: "data_entry",
    senderName: "Byte & Circuit Parts Desk",
    subject: "Reconcile October IDE & SDRAM Shelf Sheet",
    body: "Spot the 2 miskeyed entries between Byte & Circuit's printed parts sheet and the digital catalog table before tonight's storefront upload.",
    basePayCents: 3800,
    bonusSoftwareId: "soft_flashfetch",
    softwareBonusCents: 600,
    receiptStoreName: "Byte & Circuit — Stock Batch #19B",
    receiptRows: [
      {
        rowId: "b1",
        itemLabel: "128MB PC133 SDRAM Stick",
        receiptQty: 3,
        receiptUnitCents: 2400,
        draftQty: 3,
        draftUnitCents: 4200,
        hasError: true,
        fixOptions: [
          { id: "f1", label: "3 × $24.00 ($72.00)", qty: 3, unitCents: 2400, isCorrect: true },
          { id: "f2", label: "3 × $42.00 ($126.00)", qty: 3, unitCents: 4200, isCorrect: false },
          { id: "f3", label: "2 × $24.00 ($48.00)", qty: 2, unitCents: 2400, isCorrect: false },
        ],
      },
      {
        rowId: "b2",
        itemLabel: "40GB 7200RPM IDE Drive",
        receiptQty: 2,
        receiptUnitCents: 3900,
        draftQty: 2,
        draftUnitCents: 3900,
        hasError: false,
        fixOptions: [
          { id: "ok", label: "2 × $39.00 ($78.00)", qty: 2, unitCents: 3900, isCorrect: true },
          { id: "x1", label: "2 × $93.00 ($186.00)", qty: 2, unitCents: 9300, isCorrect: false },
          { id: "x2", label: "3 × $39.00 ($117.00)", qty: 3, unitCents: 3900, isCorrect: false },
        ],
      },
      {
        rowId: "b3",
        itemLabel: "56k V.92 PCI Modem Card",
        receiptQty: 4,
        receiptUnitCents: 1450,
        draftQty: 1,
        draftUnitCents: 1450,
        hasError: true,
        fixOptions: [
          { id: "f1", label: "1 × $14.50 ($14.50)", qty: 1, unitCents: 1450, isCorrect: false },
          { id: "f2", label: "4 × $14.50 ($58.00)", qty: 4, unitCents: 1450, isCorrect: true },
          { id: "f3", label: "4 × $15.40 ($61.60)", qty: 4, unitCents: 1540, isCorrect: false },
        ],
      },
    ],
    resolutionPraise:
      "Byte & Circuit catalog sheet matches $208.00 exactly! Payout sent to your AlderBank account.",
  },
];

export const BIDBAY_THRIFT_POOL: readonly BidBayThriftListing[] = [
  {
    listingId: "bb_jazz_box_94",
    title: "Blue Note 1994 Jazz 3-CD Box Set",
    category: "CD & Audio",
    visualKind: "cd_case",
    sellerLabel: "cedar_attic_finds",
    condition: "Good",
    startingBidCents: 1200,
    rivalHandle: "vinyl_kat",
    rivalMaxBidCents: 1700,
    baseMarketValueCents: 2650,
    demandLabel: "Hot",
    notes: "Dusty jewel cases, intact liner notes. Restoring the cases at your desk boosts resale sharply.",
  },
  {
    listingId: "bb_olympus_35mm",
    title: "1998 Compact 35mm Film Camera",
    category: "35mm & Photo",
    visualKind: "camera_35mm",
    sellerLabel: "north_ridge_estate",
    condition: "Rough",
    startingBidCents: 1800,
    rivalHandle: "film_nora99",
    rivalMaxBidCents: 2400,
    baseMarketValueCents: 3800,
    demandLabel: "Hot",
    notes: "Smudged lens glass & dusty viewfinder. Needs physical cleaning & shutter test at your desk.",
  },
  {
    listingId: "bb_walkman_wm",
    title: "Silver Cassette Walkman (WM-FX)",
    category: "CD & Audio",
    visualKind: "walkman_tape",
    sellerLabel: "canal_thrift",
    condition: "Good",
    startingBidCents: 1500,
    rivalHandle: "tape_head_04",
    rivalMaxBidCents: 2100,
    baseMarketValueCents: 3200,
    demandLabel: "Steady",
    notes: "Battery lid intact, belt hums cleanly after a quick physical wipe and head check.",
  },
  {
    listingId: "bb_chrono_cart",
    title: "1996 JRPG Cartridge (Manual Included)",
    category: "Retro Games",
    visualKind: "retro_cartridge",
    sellerLabel: "toby_doubles",
    condition: "Good",
    startingBidCents: 2200,
    rivalHandle: "retro_pete98",
    rivalMaxBidCents: 2900,
    baseMarketValueCents: 4400,
    demandLabel: "Hot",
    notes: "Label clean; brass pins need a careful desk swab and crisp listing photo.",
  },
  {
    listingId: "bb_sdram_256",
    title: "Pulled 256MB PC133 SDRAM Stick",
    category: "PC & Hardware",
    visualKind: "pc_ram_stick",
    sellerLabel: "school_surplus",
    condition: "Mint",
    startingBidCents: 1400,
    rivalHandle: "alder_flipper",
    rivalMaxBidCents: 1900,
    baseMarketValueCents: 2950,
    demandLabel: "Steady",
    notes: "Tested pull from a retired lab machine; gold contacts shine after cleaning.",
  },
  {
    listingId: "bb_indie_cd_lot",
    title: "Pacific NW 2001 Indie Rock CD Lot (5 Discs)",
    category: "CD & Audio",
    visualKind: "cd_case",
    sellerLabel: "roxy_shelf_clear",
    condition: "Good",
    startingBidCents: 1100,
    rivalHandle: "vinyl_kat",
    rivalMaxBidCents: 1600,
    baseMarketValueCents: 2500,
    demandLabel: "Steady",
    notes: "Out-of-print college radio pressings with light jewel-case scuffs.",
  },
];

export const NIGHTBOARD_MOD_TICKETS: readonly NightBoardModTicket[] = [
  {
    modTicketId: "mod_casino_bot",
    boardName: "Tech & Dial-Up",
    authorHandle: "xX_fast_win_99",
    accountMeta: "Joined Today · 1 Post · Flagged by 3 users",
    threadTitle: "FREE 56K ACCELERATOR + $500 PRIZE CLICK NOW!!!",
    threadPosts: [
      {
        handle: "xX_fast_win_99",
        text: "DOWNLOAD FREE_SPEED_EXE NOW FOR INSTANT BROADBAND + WIN FREE RING-TONES!!! http://prize-pop.invalid",
      },
      {
        handle: "tariq_bbs",
        text: "Classic adware dropper—mods please lock and scrub the link before someone downloads it.",
      },
    ],
    reportReason: "Suspected malware/spam bot posting deceptive download links.",
    ruleRef: "Rule #1: Zero Tolerance for Spam Bots & Malware Dropper Links",
    correctAction: "lock_spam",
    rewardCents: 1600,
    resolutionNote: "Thread locked & spam account banned cleanly (+10 Mod Rep).",
  },
  {
    modTicketId: "mod_wrong_board_ram",
    boardName: "Music & Film",
    authorHandle: "alder_tinker",
    accountMeta: "Joined Mar 2004 · 42 Posts · Good Standing",
    threadTitle: "Best BIOS jumper settings for 256MB PC133 on Orion 5?",
    threadPosts: [
      {
        handle: "alder_tinker",
        text: "Sorry, accidentally clicked Music & Film while half asleep! Does anyone know if Orion 5 sees 256MB sticks without flashing BIOS?",
      },
      {
        handle: "roxy_fm",
        text: "Good question, just needs a quick move over to Tech & Dial-Up!",
      },
    ],
    reportReason: "Helpful hardware question posted in Music & Film by mistake.",
    ruleRef: "Rule #2: Move Honest Off-Topic Threads to the Proper Sub-Board",
    correctAction: "move_board",
    rewardCents: 1500,
    resolutionNote: "Moved cleanly to Tech & Dial-Up with a polite mod note (+10 Mod Rep).",
  },
  {
    modTicketId: "mod_false_flag_album",
    boardName: "Music & Film",
    authorHandle: "vinyl_kat",
    accountMeta: "Joined Oct 2003 · 118 Posts · Regular Contributor",
    threadTitle: "Why 2005 Autumn Acoustic EPs Hit Harder in Rainy Towns",
    threadPosts: [
      {
        handle: "vinyl_kat",
        text: "Put together a 6-track listening guide for rainy bus rides down Route 1. No piracy links, just album liner notes and local CD shop picks.",
      },
      {
        handle: "grumpy_anon",
        text: "Reported because I don't like acoustic guitars.",
      },
    ],
    reportReason: "User reported a valid music essay simply because they dislike the genre.",
    ruleRef: "Rule #3: Protect On-Topic Community Posts from Disagreement Reports",
    correctAction: "approve",
    rewardCents: 1500,
    resolutionNote: "False report dismissed and Vinyl_Kat's thread kept live (+10 Mod Rep).",
  },
  {
    modTicketId: "mod_scam_ringtone",
    boardName: "Alderbrook Talk",
    authorHandle: "free_polyphonic05",
    accountMeta: "Joined Today · 2 Posts · Flagged by 4 users",
    threadTitle: "TEXT YOUR BANK PIN FOR FREE POLYPHONIC RINGTONES",
    threadPosts: [
      {
        handle: "free_polyphonic05",
        text: "Reply with your AlderBank card digits and PIN to unlock unlimited 2005 flip-phone ringtones!",
      },
    ],
    reportReason: "Phishing attempt targeting local students' bank PINs.",
    ruleRef: "Rule #1: Immediately Lock & Ban Phishing / Account-Theft Scams",
    correctAction: "lock_spam",
    rewardCents: 1800,
    resolutionNote: "Phishing post wiped and warning pinned for Alderbrook Talk (+10 Mod Rep).",
  },
];

export const MEDIA_REVIEW_PROMPTS: readonly MediaReviewPrompt[] = [
  {
    reviewId: "rev_chrono_drifter",
    title: "Chrono Drifter: Echoes of 1999",
    mediaKind: "PC / Console Game",
    yearLabel: "2005 Cult RPG",
    synopsis:
      "A 40-hour time-looping RPG set inside a coastal railway town with a beloved synth-piano soundtrack.",
    pressNotes: [
      "Hand-painted 2D backgrounds with reactive rain and lantern lighting",
      "Turn-based combo combat with zero random encounter bloat",
      "Runs smoothly even on mid-tier 2004/2005 PC hardware",
    ],
    headlineHooks: [
      "A Quiet Autumn Masterpiece That Respects Your Time",
      "Slow Start, Unforgettable Finale — Worth Every Hour",
      "Nostalgic Pixel Craft Meets Modern Storytelling",
    ],
    payCents: 2600,
    readerHandle: "toby_arcade",
    readerReply: "Finally someone praised the rainy train-station theme! Buying this weekend.",
  },
  {
    reviewId: "rev_lantern_tapes",
    title: "Motel Tape Club — Static Over Cedar",
    mediaKind: "Album / EP",
    yearLabel: "Oct 2005 Indie EP",
    synopsis:
      "Six bedroom-recorded lo-fi guitar and Rhodes tracks taped onto 4-track cassette in the Pacific Northwest.",
    pressNotes: [
      "Warm analog tape hiss recorded live in one rainy weekend",
      "Track 3 ('Route 1 Dusk') already spinning nightly on Roxy FM",
      "Includes hand-numbered foldout lyric zine in the CD jewel case",
    ],
    headlineHooks: [
      "Six Lo-Fi Tracks Made for Rainy Bus Rides Home",
      "Analog Warmth You Can Practically Feel Through Headphones",
      "Small-Town Bedroom Pop at Its Most Honest",
    ],
    payCents: 2400,
    readerHandle: "roxy_fm",
    readerReply: "Spot-on review—putting Track 3 right back into Friday night's rotation!",
  },
  {
    reviewId: "rev_fog_harbor",
    title: "Last Ferry to Fog Harbor",
    mediaKind: "Indie Film",
    yearLabel: "2005 Festival Cut",
    synopsis:
      "An understated 35mm coming-of-age drama following two teenagers working the late shift at a coastal ferry diner.",
    pressNotes: [
      "Shot entirely on grainy 35mm film during Pacific autumn twilight",
      "Naturalistic improvised diner banter between the two leads",
      "Minimalist cello and electric-piano score with long quiet pauses",
    ],
    headlineHooks: [
      "Grainy 35mm Poetry About Growing Up Between Shifts",
      "Quiet, Unhurried, and Impossible to Shake Off",
      "The Best Late-Night Cinema Surprise of October 2005",
    ],
    payCents: 2800,
    readerHandle: "nora_sketch",
    readerReply: "Your lighting notes made me want to sketch the ferry dock scene tonight.",
  },
];

export function createInitialOnlineWorkState(): OnlineWorkState {
  return {
    completedCommissionIds: [],
    completedHelpDeskIds: [],
    resolvedModTicketIds: [],
    publishedReviews: [],
    purchasedBidBayKeys: [],
    flipInventory: [],
    nextFlipSeq: 1,
    webCraftReputation: 20,
    moderatorReputation: 15,
    totalOnlineEarningsCents: 0,
  };
}

export function getDailyBidBayListings(dayNumber: number): readonly BidBayThriftListing[] {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const rotated: BidBayThriftListing[] = [];
  const start = (safeDay * 2) % BIDBAY_THRIFT_POOL.length;
  for (let i = 0; i < 4; i += 1) {
    rotated.push(BIDBAY_THRIFT_POOL[(start + i) % BIDBAY_THRIFT_POOL.length]!);
  }
  return rotated;
}

export function computeBidBayMarketMultiplier(dayNumber: number, listingId: string): number {
  let hash = 17;
  const seed = `${dayNumber}_${listingId}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  }
  return Number((0.94 + (hash / 1000) * 0.34).toFixed(2));
}

export function evaluateBidBayResaleValue(
  item: OwnedBidBayFlipItem,
  dayNumber: number,
): number {
  const dayMult = computeBidBayMarketMultiplier(dayNumber, item.listingId);
  const restoreMult = item.cleaned
    ? 1 + Math.max(0.22, item.restorationBonusPct / 100)
    : 0.92;
  return Math.round(item.baseMarketValueCents * dayMult * restoreMult);
}

export function evaluateWebCommission(params: {
  readonly commissionId: string;
  readonly paletteId: WebPaletteId;
  readonly layoutId: WebLayoutId;
  readonly selectedWidgets: readonly WebWidgetId[];
  readonly selectedBugLineIndex: number | null;
  readonly fixOptionId: string | null;
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly scorePercent: number;
  readonly payoutCents: number;
  readonly feedback: string;
  readonly nextState: OnlineWorkState;
} {
  const brief = WEB_COMMISSIONS.find((c) => c.commissionId === params.commissionId);
  if (!brief) {
    return {
      ok: false,
      scorePercent: 0,
      payoutCents: 0,
      feedback: "Commission not found.",
      nextState: params.state,
    };
  }
  if (params.state.completedCommissionIds.includes(brief.commissionId)) {
    return {
      ok: false,
      scorePercent: 0,
      payoutCents: 0,
      feedback: "Already delivered to client.",
      nextState: params.state,
    };
  }

  let points = 0;
  if (params.paletteId === brief.requiredPaletteId) points += 1;
  if (params.layoutId === brief.requiredLayoutId) points += 1;
  const hasAllRequiredWidgets = brief.requiredWidgets.every((w) =>
    params.selectedWidgets.includes(w),
  );
  if (hasAllRequiredWidgets) points += 1;
  const chosenFix = brief.fixOptions.find((o) => o.id === params.fixOptionId);
  if (
    params.selectedBugLineIndex === brief.bugLineIndex &&
    chosenFix?.isCorrect
  ) {
    points += 1;
  }

  const scorePercent = Math.round((points / 4) * 100);
  const qualityMultiplier =
    points === 4 ? 1.25 : points === 3 ? 1.0 : points === 2 ? 0.72 : 0.45;
  const payoutCents = Math.round(brief.basePayCents * qualityMultiplier);
  const repGain = points === 4 ? 16 : points === 3 ? 10 : 4;

  return {
    ok: true,
    scorePercent,
    payoutCents,
    feedback:
      points === 4
        ? `100% Spec Match! ${brief.clientPraise}`
        : `Delivered (${scorePercent}% spec match). Pending wire: $${(payoutCents / 100).toFixed(2)}.`,
    nextState: {
      ...params.state,
      completedCommissionIds: [
        ...params.state.completedCommissionIds,
        brief.commissionId,
      ],
      webCraftReputation: Math.min(100, params.state.webCraftReputation + repGain),
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + payoutCents,
    },
  };
}

export function resolveHelpDeskProcessRepair(params: {
  readonly ticketId: string;
  readonly quarantinedPids: readonly number[];
  readonly installedSoftwareIds: readonly string[];
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly perfect: boolean;
  readonly payoutCents: number;
  readonly feedback: string;
  readonly nextState: OnlineWorkState;
} {
  const ticket = HELPDESK_TICKETS.find(
    (t) => t.ticketId === params.ticketId && t.kind === "pc_repair",
  );
  if (!ticket || !ticket.processes) {
    return {
      ok: false,
      perfect: false,
      payoutCents: 0,
      feedback: "Repair ticket not found.",
      nextState: params.state,
    };
  }
  if (params.state.completedHelpDeskIds.includes(ticket.ticketId)) {
    return {
      ok: false,
      perfect: false,
      payoutCents: 0,
      feedback: "Ticket already closed.",
      nextState: params.state,
    };
  }

  const threatPids = ticket.processes.filter((p) => p.isThreat).map((p) => p.pid);
  const safeKilled = params.quarantinedPids.filter((pid) => !threatPids.includes(pid));
  const threatsMissed = threatPids.filter((pid) => !params.quarantinedPids.includes(pid));

  if (safeKilled.length > 0) {
    return {
      ok: false,
      perfect: false,
      payoutCents: 0,
      feedback:
        "Warning: You flagged a core Orion OS system process! Uncheck safe OS services before verifying.",
      nextState: params.state,
    };
  }
  if (threatsMissed.length > 0) {
    return {
      ok: false,
      perfect: false,
      payoutCents: 0,
      feedback: `${threatsMissed.length} rogue process still active in memory. Inspect high-CPU unknown publishers!`,
      nextState: params.state,
    };
  }

  const hasBonusSoft =
    ticket.bonusSoftwareId !== undefined &&
    params.installedSoftwareIds.includes(ticket.bonusSoftwareId);
  const payoutCents =
    ticket.basePayCents + (hasBonusSoft ? ticket.softwareBonusCents : 0);

  return {
    ok: true,
    perfect: true,
    payoutCents,
    feedback: hasBonusSoft
      ? `${ticket.resolutionPraise} (+$${(ticket.softwareBonusCents / 100).toFixed(2)} tool bonus!)`
      : ticket.resolutionPraise,
    nextState: {
      ...params.state,
      completedHelpDeskIds: [
        ...params.state.completedHelpDeskIds,
        ticket.ticketId,
      ],
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + payoutCents,
    },
  };
}

export function resolveHelpDeskDataAudit(params: {
  readonly ticketId: string;
  readonly rowFixByRowId: Readonly<Record<string, string>>;
  readonly installedSoftwareIds: readonly string[];
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly payoutCents: number;
  readonly feedback: string;
  readonly nextState: OnlineWorkState;
} {
  const ticket = HELPDESK_TICKETS.find(
    (t) => t.ticketId === params.ticketId && t.kind === "data_entry",
  );
  if (!ticket || !ticket.receiptRows) {
    return {
      ok: false,
      payoutCents: 0,
      feedback: "Audit ticket not found.",
      nextState: params.state,
    };
  }
  if (params.state.completedHelpDeskIds.includes(ticket.ticketId)) {
    return {
      ok: false,
      payoutCents: 0,
      feedback: "Audit ticket already closed.",
      nextState: params.state,
    };
  }

  let mismatches = 0;
  for (const row of ticket.receiptRows) {
    const selectedFixId = params.rowFixByRowId[row.rowId];
    if (row.hasError) {
      const fix = row.fixOptions.find((f) => f.id === selectedFixId);
      if (!fix?.isCorrect) {
        mismatches += 1;
      }
    } else if (selectedFixId) {
      const fix = row.fixOptions.find((f) => f.id === selectedFixId);
      if (fix && !fix.isCorrect) {
        mismatches += 1;
      }
    }
  }

  if (mismatches > 0) {
    return {
      ok: false,
      payoutCents: 0,
      feedback: `Ledger mismatch: ${mismatches} row(s) still disagree with the scanned paper receipt.`,
      nextState: params.state,
    };
  }

  const hasBonusSoft =
    ticket.bonusSoftwareId !== undefined &&
    params.installedSoftwareIds.includes(ticket.bonusSoftwareId);
  const payoutCents =
    ticket.basePayCents + (hasBonusSoft ? ticket.softwareBonusCents : 0);

  return {
    ok: true,
    payoutCents,
    feedback: hasBonusSoft
      ? `${ticket.resolutionPraise} (+$${(ticket.softwareBonusCents / 100).toFixed(2)} tool bonus!)`
      : ticket.resolutionPraise,
    nextState: {
      ...params.state,
      completedHelpDeskIds: [
        ...params.state.completedHelpDeskIds,
        ticket.ticketId,
      ],
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + payoutCents,
    },
  };
}

export interface BidBayAuctionStepResult {
  readonly round: number;
  readonly currentBidCents: number;
  readonly leader: "player" | "rival";
  readonly ended: boolean;
  readonly playerWon: boolean;
  readonly logLine: string;
}

export function resolveBidBayAuctionRound(params: {
  readonly listing: BidBayThriftListing;
  readonly currentRound: number;
  readonly proposedBidCents: number;
}): BidBayAuctionStepResult {
  const { listing, currentRound, proposedBidCents } = params;
  const nextRound = currentRound + 1;

  if (proposedBidCents < listing.rivalMaxBidCents && nextRound < 3) {
    const rivalBump = Math.min(
      listing.rivalMaxBidCents,
      proposedBidCents + (nextRound === 1 ? 200 : 150),
    );
    return {
      round: nextRound,
      currentBidCents: rivalBump,
      leader: "rival",
      ended: false,
      playerWon: false,
      logLine: `${listing.rivalHandle} countered immediately at $${(rivalBump / 100).toFixed(2)}!`,
    };
  }

  if (proposedBidCents >= listing.rivalMaxBidCents) {
    return {
      round: nextRound,
      currentBidCents: proposedBidCents,
      leader: "player",
      ended: true,
      playerWon: true,
      logLine: `Hammer down! ${listing.rivalHandle} folded — you won at $${(proposedBidCents / 100).toFixed(2)}!`,
    };
  }

  // Round 3 final snipe check: if within $2 of rival ceiling on final round, player snipes it!
  if (proposedBidCents >= listing.rivalMaxBidCents - 150) {
    return {
      round: 3,
      currentBidCents: proposedBidCents,
      leader: "player",
      ended: true,
      playerWon: true,
      logLine: `Last-second snipe! Auction closed in your favor at $${(proposedBidCents / 100).toFixed(2)}!`,
    };
  }

  return {
    round: 3,
    currentBidCents: listing.rivalMaxBidCents,
    leader: "rival",
    ended: true,
    playerWon: false,
    logLine: `${listing.rivalHandle} outbid you at the buzzer ($${(listing.rivalMaxBidCents / 100).toFixed(2)}).`,
  };
}

export function recordWonBidBayAuction(params: {
  readonly listing: BidBayThriftListing;
  readonly winningBidCents: number;
  readonly dayNumber: number;
  readonly currentGameMinute: number;
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly reason?: string;
  readonly item: OwnedBidBayFlipItem | null;
  readonly nextState: OnlineWorkState;
} {
  const buyKey = `day_${params.dayNumber}_${params.listing.listingId}`;
  if (params.state.purchasedBidBayKeys.includes(buyKey)) {
    return {
      ok: false,
      reason: "You already won today's listing.",
      item: null,
      nextState: params.state,
    };
  }

  const item: OwnedBidBayFlipItem = {
    flipId: `flip_${params.state.nextFlipSeq}`,
    listingId: params.listing.listingId,
    title: params.listing.title,
    category: params.listing.category,
    visualKind: params.listing.visualKind,
    sellerLabel: params.listing.sellerLabel,
    boughtPriceCents: params.winningBidCents,
    baseMarketValueCents: params.listing.baseMarketValueCents,
    boughtDay: params.dayNumber,
    status: "in_transit",
    arrivesAtMinute: params.currentGameMinute + BIDBAY_SHIPPING_MINUTES,
    cleaned: false,
    restorationBonusPct: 0,
  };

  return {
    ok: true,
    item,
    nextState: {
      ...params.state,
      purchasedBidBayKeys: [...params.state.purchasedBidBayKeys, buyKey],
      flipInventory: [item, ...params.state.flipInventory],
      nextFlipSeq: params.state.nextFlipSeq + 1,
    },
  };
}

export function advanceBidBayDeliveryClock(
  state: OnlineWorkState,
  currentGameMinute: number,
): {
  readonly nextState: OnlineWorkState;
  readonly newlyDelivered: readonly OwnedBidBayFlipItem[];
} {
  const newlyDelivered: OwnedBidBayFlipItem[] = [];
  let changed = false;

  const nextInventory = state.flipInventory.map((item) => {
    if (item.status === "in_transit" && currentGameMinute >= item.arrivesAtMinute) {
      changed = true;
      const updated: OwnedBidBayFlipItem = { ...item, status: "in_mailbox" };
      newlyDelivered.push(updated);
      return updated;
    }
    return item;
  });

  if (!changed) {
    return { nextState: state, newlyDelivered: [] };
  }

  return {
    nextState: {
      ...state,
      flipInventory: nextInventory,
    },
    newlyDelivered,
  };
}

export function collectBidBayParcelFromMailbox(
  state: OnlineWorkState,
  flipId: string,
): {
  readonly ok: boolean;
  readonly item: OwnedBidBayFlipItem | null;
  readonly nextState: OnlineWorkState;
} {
  const target = state.flipInventory.find(
    (item) => item.flipId === flipId && item.status === "in_mailbox",
  );
  if (!target) {
    return { ok: false, item: null, nextState: state };
  }
  const updated: OwnedBidBayFlipItem = { ...target, status: "on_desk_raw" };
  return {
    ok: true,
    item: updated,
    nextState: {
      ...state,
      flipInventory: state.flipInventory.map((item) =>
        item.flipId === flipId ? updated : item,
      ),
    },
  };
}

export function completePhysicalDeskRestoration(params: {
  readonly state: OnlineWorkState;
  readonly flipId: string;
  readonly qualityBonusPct: number;
}): {
  readonly ok: boolean;
  readonly item: OwnedBidBayFlipItem | null;
  readonly nextState: OnlineWorkState;
} {
  const target = params.state.flipInventory.find(
    (item) => item.flipId === params.flipId && item.status === "on_desk_raw",
  );
  if (!target) {
    return { ok: false, item: null, nextState: params.state };
  }
  const safeBonus = Math.max(22, Math.min(30, Math.round(params.qualityBonusPct)));
  const updated: OwnedBidBayFlipItem = {
    ...target,
    status: "restored_ready",
    cleaned: true,
    restorationBonusPct: safeBonus,
  };
  return {
    ok: true,
    item: updated,
    nextState: {
      ...params.state,
      flipInventory: params.state.flipInventory.map((item) =>
        item.flipId === params.flipId ? updated : item,
      ),
    },
  };
}

export function sellBidBayFlipItem(params: {
  readonly flipId: string;
  readonly dayNumber: number;
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly reason?: string;
  readonly proceedsCents: number;
  readonly profitCents: number;
  readonly title: string;
  readonly nextState: OnlineWorkState;
} {
  const item = params.state.flipInventory.find((i) => i.flipId === params.flipId);
  if (!item) {
    return {
      ok: false,
      reason: "Item not found.",
      proceedsCents: 0,
      profitCents: 0,
      title: "",
      nextState: params.state,
    };
  }
  if (item.status === "in_transit" || item.status === "in_mailbox") {
    return {
      ok: false,
      reason:
        "You must physically collect this parcel from Room 206's Upper Landing Mailbox before listing it for sale.",
      proceedsCents: 0,
      profitCents: 0,
      title: item.title,
      nextState: params.state,
    };
  }

  const proceedsCents = evaluateBidBayResaleValue(item, params.dayNumber);
  const profitCents = proceedsCents - item.boughtPriceCents;
  return {
    ok: true,
    proceedsCents,
    profitCents,
    title: item.title,
    nextState: {
      ...params.state,
      flipInventory: params.state.flipInventory.filter(
        (i) => i.flipId !== item.flipId,
      ),
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + Math.max(0, proceedsCents),
    },
  };
}

export function resolveNightBoardModTicket(params: {
  readonly modTicketId: string;
  readonly action: "approve" | "move_board" | "lock_spam";
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly correct: boolean;
  readonly payoutCents: number;
  readonly feedback: string;
  readonly nextState: OnlineWorkState;
} {
  const ticket = NIGHTBOARD_MOD_TICKETS.find(
    (t) => t.modTicketId === params.modTicketId,
  );
  if (!ticket || params.state.resolvedModTicketIds.includes(ticket.modTicketId)) {
    return {
      ok: false,
      correct: false,
      payoutCents: 0,
      feedback: "Report already resolved.",
      nextState: params.state,
    };
  }

  const correct = ticket.correctAction === params.action;
  const payoutCents = correct ? ticket.rewardCents : 250;
  const repGain = correct ? 10 : 2;

  return {
    ok: true,
    correct,
    payoutCents,
    feedback: correct
      ? ticket.resolutionNote
      : `Mod log note: recommended action was "${ticket.correctAction.replace("_", " ")}". Partial stipend queued.`,
    nextState: {
      ...params.state,
      resolvedModTicketIds: [
        ...params.state.resolvedModTicketIds,
        ticket.modTicketId,
      ],
      moderatorReputation: Math.min(
        100,
        params.state.moderatorReputation + repGain,
      ),
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + payoutCents,
    },
  };
}

export function publishNightBoardReview(params: {
  readonly reviewId: string;
  readonly headline: string;
  readonly craftScore: number;
  readonly vibeScore: number;
  readonly replayScore: number;
  readonly toneLabel: string;
  readonly highlightLabel: string;
  readonly dayNumber: number;
  readonly state: OnlineWorkState;
}): {
  readonly ok: boolean;
  readonly payoutCents: number;
  readonly review: PublishedMediaReview | null;
  readonly nextState: OnlineWorkState;
} {
  const prompt = MEDIA_REVIEW_PROMPTS.find((r) => r.reviewId === params.reviewId);
  if (
    !prompt ||
    params.state.publishedReviews.some((r) => r.reviewId === params.reviewId)
  ) {
    return {
      ok: false,
      payoutCents: 0,
      review: null,
      nextState: params.state,
    };
  }

  const craft = Math.max(1, Math.min(5, Math.round(params.craftScore)));
  const vibe = Math.max(1, Math.min(5, Math.round(params.vibeScore)));
  const replay = Math.max(1, Math.min(5, Math.round(params.replayScore)));
  const ratingStars = Math.max(1, Math.min(5, Math.round((craft + vibe + replay) / 3)));
  const verdictLine = `${params.toneLabel} verdict (${ratingStars}/5 · Craft ${craft}, Vibe ${vibe}, Replay ${replay}): ${params.highlightLabel} makes "${prompt.title}" an October 2005 NightBoard Zine pick.`;

  const published: PublishedMediaReview = {
    reviewId: prompt.reviewId,
    title: prompt.title,
    mediaKind: prompt.mediaKind,
    headline: params.headline,
    craftScore: craft,
    vibeScore: vibe,
    replayScore: replay,
    ratingStars,
    toneLabel: params.toneLabel,
    highlightLabel: params.highlightLabel,
    verdictLine,
    publishedDay: params.dayNumber,
    readerHandle: prompt.readerHandle,
    readerReply: prompt.readerReply,
  };

  return {
    ok: true,
    payoutCents: prompt.payCents,
    review: published,
    nextState: {
      ...params.state,
      publishedReviews: [published, ...params.state.publishedReviews],
      moderatorReputation: Math.min(100, params.state.moderatorReputation + 8),
      totalOnlineEarningsCents:
        params.state.totalOnlineEarningsCents + prompt.payCents,
    },
  };
}
