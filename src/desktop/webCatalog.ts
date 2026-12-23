export interface InWorldWebLink {
  readonly linkId: string;
  readonly label: string;
  readonly targetUrl: string;
}

export interface InWorldWebPage {
  readonly pageId: string;
  readonly url: string;
  readonly title: string;
  readonly categoryLabel: string;
  readonly bodyLines: readonly string[];
  readonly links: readonly InWorldWebLink[];
}

export const DEFAULT_BROWSER_HOME_URL = "home.local/portal";

export const INITIAL_WEB_PAGES: readonly InWorldWebPage[] = [
  {
    pageId: "page_portal_home",
    url: DEFAULT_BROWSER_HOME_URL,
    title: "Hometown Dial-Up Portal (2005)",
    categoryLabel: "Start Page",
    bodyLines: [
      "Welcome to the local 2005 directory.",
      "Single-click any link below to browse authored in-world pages.",
      "External internet links are isolated and never leave this simulated browser.",
    ],
    links: [
      {
        linkId: "link_school_exams",
        label: "Senior Year Exam Noticeboard",
        targetUrl: "school.local/exams",
      },
      {
        linkId: "link_bus_schedule",
        label: "Route 1 Bus Timetable",
        targetUrl: "town.local/bus-schedule",
      },
      {
        linkId: "link_corner_mart",
        label: "Corner Mart Weekly Flyer",
        targetUrl: "shop.local/corner-mart",
      },
    ],
  },
  {
    pageId: "page_school_exams",
    url: "school.local/exams",
    title: "Senior Year Noticeboard",
    categoryLabel: "School",
    bodyLines: [
      "Recurring Senior Year Exam Cycle:",
      "- Midterm evaluations take place every 14 days.",
      "- Major Exams take place every 28 days and update Student Ranking.",
      "- Use Bedroom Desk study sessions or School Library Aide shifts to stay prepared.",
    ],
    links: [
      {
        linkId: "link_back_portal",
        label: "Back to Hometown Portal",
        targetUrl: DEFAULT_BROWSER_HOME_URL,
      },
      {
        linkId: "link_bus_from_school",
        label: "Check Bus Schedule",
        targetUrl: "town.local/bus-schedule",
      },
    ],
  },
  {
    pageId: "page_bus_schedule",
    url: "town.local/bus-schedule",
    title: "Route 1 - School Loop",
    categoryLabel: "Transit",
    bodyLines: [
      "Stops: Home -> Neighborhood -> School",
      "Standard Fare: $1.50 per ride.",
      "Service runs every 30 minutes from early morning through evening.",
    ],
    links: [
      {
        linkId: "link_back_portal_bus",
        label: "Back to Hometown Portal",
        targetUrl: DEFAULT_BROWSER_HOME_URL,
      },
      {
        linkId: "link_mart_from_bus",
        label: "Corner Mart Weekly Flyer",
        targetUrl: "shop.local/corner-mart",
      },
    ],
  },
  {
    pageId: "page_corner_mart",
    url: "shop.local/corner-mart",
    title: "Corner Mart Weekly Flyer",
    categoryLabel: "Local Shop",
    bodyLines: [
      "Open daily in the Neighborhood district.",
      "Stocked with snacks, drinks, and school supplies.",
      "Part-time student shifts available during afternoon and evening hours.",
    ],
    links: [
      {
        linkId: "link_back_portal_mart",
        label: "Back to Hometown Portal",
        targetUrl: DEFAULT_BROWSER_HOME_URL,
      },
    ],
  },
];

export interface ResolvedWebResult {
  readonly ok: boolean;
  readonly normalizedUrl: string;
  readonly page: InWorldWebPage;
  readonly blockedExternal: boolean;
}

export function resolveInWorldUrl(
  rawUrl: string,
  pages: readonly InWorldWebPage[] = INITIAL_WEB_PAGES,
): ResolvedWebResult {
  const trimmed = rawUrl.trim().toLowerCase();

  // Strictly block any external scheme or colon-based protocol so host browser is never touched.
  if (trimmed.includes(":")) {
    return {
      ok: false,
      normalizedUrl: trimmed,
      blockedExternal: true,
      page: {
        pageId: "page_blocked_external",
        url: "browser.local/blocked",
        title: "External Address Blocked",
        categoryLabel: "Offline Sandbox",
        bodyLines: [
          "This simulated 2005 browser only opens authored in-world pages.",
          "Try one of the local portal links below.",
        ],
        links: [
          {
            linkId: "link_recover_portal",
            label: "Return to Hometown Portal",
            targetUrl: DEFAULT_BROWSER_HOME_URL,
          },
        ],
      },
    };
  }

  const normalized = trimmed.replace(/^\/+|\/+$/g, "");
  const matched = pages.find((page) => page.url === normalized);
  if (matched) {
    return {
      ok: true,
      normalizedUrl: matched.url,
      blockedExternal: false,
      page: matched,
    };
  }

  return {
    ok: false,
    normalizedUrl: normalized || DEFAULT_BROWSER_HOME_URL,
    blockedExternal: false,
    page: {
      pageId: "page_not_found",
      url: "browser.local/not-found",
      title: "Page Not Found (404)",
      categoryLabel: "Offline Sandbox",
      bodyLines: [
        `No authored in-world page exists at "${normalized || "(empty)"}".`,
      ],
      links: [
        {
          linkId: "link_404_portal",
          label: "Return to Hometown Portal",
          targetUrl: DEFAULT_BROWSER_HOME_URL,
        },
      ],
    },
  };
}
