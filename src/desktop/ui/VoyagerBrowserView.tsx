import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Home,
  Mail,
  Music,
  Newspaper,
  Package,
  Play,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  Wifi,
} from "lucide-react";

import {
  computeBusinessDayCourierEta,
  type CourierSellerKind,
  type HallwayMailboxState,
} from "../../computer/courierAndMailbox";
import {
  HARDWARE_CATALOG,
  type HardwareCatalogPart,
  type HardwareSlotKind,
} from "../../computer/hardwareSystem";
import {
  INITIAL_NIGHTBOARD_THREADS,
  MYPLACE_PROFILES,
  computeGoldNetRateCentsPerGram,
  searchFindIt,
  type InternetWorldState,
} from "../../computer/internet2005";
import {
  ORION_SOFTWARE_CATALOG,
  checkOrionSoftwareCompatibility,
  type OrionOsState,
  type OrionPerformanceProfile,
  type OrionSoftwareId,
} from "../../computer/orionSoftwareSuite";
import { CONNECTION_TIERS } from "../../computer/progressiveInternet";
import {
  getTotalPendingCents,
} from "../../computer/alderBank2005";
import {
  BIDBAY_THRIFT_POOL,
  HELPDESK_TICKETS,
  MEDIA_REVIEW_PROMPTS,
  NIGHTBOARD_MOD_TICKETS,
  WEB_COMMISSIONS,
  type BidBayThriftListing,
  type WebLayoutId,
  type WebPaletteId,
  type WebWidgetId,
} from "../../computer/onlineWork2005";
import type { EmailClientState } from "../comms";
import { resolveInWorldUrl } from "../webCatalog";
import {
  AlderBankSiteView,
  BidBayThriftPanel,
  HelpDeskSiteView,
  NightBoardWorkPanel,
  WebCraftSiteView,
} from "./OnlineWorkSitesView";

export interface OnlineWorkHandlers {
  readonly onApplyBankCard: (pinCode: string) => {
    readonly ok: boolean;
    readonly message: string;
  };
  readonly onActivateBankCard: (pinInput: string) => {
    readonly ok: boolean;
    readonly message: string;
  };
  readonly onSubmitWebCommission: (params: {
    readonly commissionId: string;
    readonly paletteId: WebPaletteId;
    readonly layoutId: WebLayoutId;
    readonly selectedWidgets: readonly WebWidgetId[];
    readonly selectedBugLineIndex: number | null;
    readonly fixOptionId: string | null;
  }) => string;
  readonly onVerifyHelpDeskProcess: (
    ticketId: string,
    quarantinedPids: readonly number[],
  ) => { readonly ok: boolean; readonly feedback: string };
  readonly onVerifyHelpDeskData: (
    ticketId: string,
    rowFixByRowId: Readonly<Record<string, string>>,
  ) => { readonly ok: boolean; readonly feedback: string };
  readonly onWinBidBayAuction: (
    listing: BidBayThriftListing,
    winningBidCents: number,
  ) => { readonly ok: boolean; readonly message: string };
  readonly onSellBidBayFlip: (flipId: string) => {
    readonly ok: boolean;
    readonly message: string;
  };
  readonly onResolveNightBoardMod: (
    modTicketId: string,
    action: "approve" | "move_board" | "lock_spam",
  ) => string;
  readonly onPublishNightBoardReview: (params: {
    readonly reviewId: string;
    readonly headline: string;
    readonly craftScore: number;
    readonly vibeScore: number;
    readonly replayScore: number;
    readonly toneLabel: string;
    readonly highlightLabel: string;
  }) => string;
}

export interface VoyagerBrowserViewProps {
  readonly os: OrionOsState;
  readonly performanceProfile: OrionPerformanceProfile;
  readonly currentUrl: string;
  readonly history: readonly string[];
  readonly historyIndex: number;
  readonly currentDay: number;
  readonly currentGameMinute: number;
  readonly cashCents: number;
  readonly internetState: InternetWorldState;
  readonly mailboxState: HallwayMailboxState;
  readonly emailState: EmailClientState;
  readonly onNavigate: (url: string) => void;
  readonly onBack: () => void;
  readonly onForward: () => void;
  readonly onToggleNetwork: () => void;
  readonly onMarkUrlCached: (url: string) => void;
  readonly onSavePageToDocs: (fileName: string, content: string) => void;
  readonly onLoadingActivityChange?: (busy: boolean) => void;
  readonly onDownloadSoftware: (softwareId: OrionSoftwareId, portable?: boolean) => void;
  readonly onDownloadCustomZip: (params: {
    readonly fileName: string;
    readonly sizeBytes: number;
    readonly payload: readonly {
      readonly name: string;
      readonly kind: "image" | "audio" | "text";
      readonly sizeBytes: number;
      readonly content?: string;
      readonly imageId?: string;
      readonly trackId?: string;
    }[];
  }) => void;
  readonly onLaunchDownloadedSoftware: (softwareId: OrionSoftwareId) => void;
  readonly onOrderHardwareOnline: (
    seller: CourierSellerKind,
    part: HardwareCatalogPart,
    priceCents: number,
  ) => void;
  readonly onReplyNightBoard: (threadId: string, choiceId: string) => void;
  readonly onSignMyPlaceGuestbook: (slug: string, choiceId: string) => void;
  readonly onCompleteFreelanceGig?: (gigId: string) => void;
  readonly onGoldNetBuy: (gramsHundredths: number) => void;
  readonly onGoldNetSell: (gramsHundredths: number) => void;
  readonly onOpenApp: (
    appId: "app_flashfetch" | "app_safesweep" | "app_mailbox" | "app_pulse" | "app_explorer",
  ) => void;
  readonly onAddPulseBuddy: (handle: string) => void;
  readonly onSelectEmail: (emailId: string) => void;
  readonly onlineWorkHandlers?: OnlineWorkHandlers;
}

type FindItCategory = "all" | "software" | "forums" | "shops" | "profiles";
type DownloadHubFilter = "all" | "internet_chat" | "media" | "utility" | "security";
type NightBoardFilter = "all" | "Tech & Dial-Up" | "Alderbrook Talk" | "Music & Film";
type ShopCategoryFilter = "all" | "ram" | "cpu_board" | "storage" | "network" | "monitors" | "discs";

const SOFTWARE_STAR_RATINGS: Readonly<Record<string, number>> = {
  soft_pulse_5: 5,
  soft_pulse_6: 5,
  soft_flashfetch: 5,
  soft_retroamp: 5,
  soft_zipmate: 4,
  soft_photobox: 5,
  soft_safesweep: 5,
  soft_voyager_3: 4,
  soft_weatherbuddy: 3,
};

function formatDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function matchesShopCategory(slotKind: HardwareSlotKind, filter: ShopCategoryFilter): boolean {
  if (filter === "all") return true;
  if (filter === "ram") return slotKind === "ram";
  if (filter === "cpu_board") return slotKind === "cpu" || slotKind === "motherboard" || slotKind === "sound";
  if (filter === "storage") return slotKind === "storage" || slotKind === "optical";
  if (filter === "network") return slotKind === "network";
  if (filter === "monitors") return slotKind === "monitor";
  if (filter === "discs") return slotKind === "os_disc" || slotKind === "media_disc";
  return true;
}

function matchesFindItCategory(url: string, cat: FindItCategory): boolean {
  if (cat === "all") return true;
  if (cat === "software") return url.includes("downloadhub") || url.includes("pulsechat");
  if (cat === "forums") return url.includes("nightboard") || url.includes("citywire");
  if (cat === "shops") return url.includes("techmart") || url.includes("bidbay") || url.includes("goldnet") || url.includes("jobs");
  if (cat === "profiles") return url.includes("myplace");
  return true;
}

function getInitials(label: string): string {
  const clean = label.replace(/^@/, "").trim();
  const parts = clean.split(/[\s_.-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || "AL";
}

export function VoyagerBrowserView({
  os,
  performanceProfile,
  currentUrl,
  history,
  historyIndex,
  currentDay,
  currentGameMinute,
  cashCents,
  internetState,
  mailboxState,
  emailState,
  onNavigate,
  onBack,
  onForward,
  onToggleNetwork,
  onMarkUrlCached,
  onSavePageToDocs,
  onLoadingActivityChange,
  onDownloadSoftware,
  onDownloadCustomZip,
  onLaunchDownloadedSoftware,
  onOrderHardwareOnline,
  onReplyNightBoard,
  onSignMyPlaceGuestbook,
  onGoldNetBuy,
  onGoldNetSell,
  onOpenApp,
  onAddPulseBuddy,
  onSelectEmail,
  onlineWorkHandlers,
}: VoyagerBrowserViewProps) {
  const [editedAddress, setEditedAddress] = useState<{
    readonly url: string;
    readonly text: string;
  } | null>(null);
  const [findItQuery, setFindItQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [findItCategory, setFindItCategory] = useState<FindItCategory>("all");
  const [dlFilter, setDlFilter] = useState<DownloadHubFilter>("all");
  const [boardFilter, setBoardFilter] = useState<NightBoardFilter>("all");
  const [shopFilter, setShopFilter] = useState<ShopCategoryFilter>("all");
  const [activeBoardThreadId, setActiveBoardThreadId] = useState(
    INITIAL_NIGHTBOARD_THREADS[0].threadId,
  );
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [buddyFeedback, setBuddyFeedback] = useState<string | null>(null);
  const [loadNonce, setLoadNonce] = useState(0);
  const [loadState, setLoadState] = useState<{
    readonly stage: "idle" | "connecting" | "html" | "assets";
    readonly pct: number;
    readonly label: string;
    readonly fromCache: boolean;
  }>({ stage: "idle", pct: 100, label: "Done", fromCache: false });

  const addressValue =
    editedAddress && editedAddress.url === currentUrl ? editedAddress.text : currentUrl;

  const normalizedUrl = currentUrl.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  const tier = CONNECTION_TIERS[os.hardware.networkCard.connectionTierId];
  const isVoyager3 = Boolean(os.installed.soft_voyager_3);
  const activeDownloads = os.downloads.filter((d) => d.status === "downloading");
  const isUrlCached = os.cachedUrls.includes(normalizedUrl || "findit.local");
  const totalLoadMs = isUrlCached
    ? performanceProfile.pageLoadCachedMs
    : performanceProfile.pageLoadTotalMs;
  const isLoadingPage = loadState.stage !== "idle";

  // Hardware-accurate progressive 2005 web loading (dramatically slower on uncached 56k, instant on cached/DSL/T1)
  useEffect(() => {
    if (!os.networkConnected) {
      setLoadState({ stage: "idle", pct: 0, label: "Offline", fromCache: false });
      onLoadingActivityChange?.(false);
      return;
    }
    const targetHost = (normalizedUrl || "findit.local").split("/")[0];
    const cachedHit = isUrlCached;
    const total = Math.max(80, totalLoadMs);

    onLoadingActivityChange?.(true);

    if (cachedHit || total <= 280) {
      setLoadState({
        stage: "assets",
        pct: 72,
        label: cachedHit
          ? `Reading ${targetHost} from local disk cache...`
          : `Receiving ${targetHost} (${performanceProfile.effectiveKbps} KB/s)...`,
        fromCache: cachedHit,
      });
      const doneTimer = window.setTimeout(() => {
        setLoadState({
          stage: "idle",
          pct: 100,
          label: cachedHit ? "Loaded from cache" : "Done",
          fromCache: cachedHit,
        });
        onLoadingActivityChange?.(false);
        if (!cachedHit) {
          onMarkUrlCached(normalizedUrl || "findit.local");
        }
      }, total);
      return () => {
        window.clearTimeout(doneTimer);
        onLoadingActivityChange?.(false);
      };
    }

    // Full progressive 3-stage 56k / slow-DSL load: Connecting -> HTML text -> Styles & images
    setLoadState({
      stage: "connecting",
      pct: 16,
      label: `Connecting to ${targetHost} via ${tier?.displayName ?? "Modem"}...`,
      fromCache: false,
    });
    const tHtml = window.setTimeout(() => {
      setLoadState({
        stage: "html",
        pct: 54,
        label: `Receiving HTML from ${targetHost} (${performanceProfile.effectiveKbps} KB/s)...`,
        fromCache: false,
      });
    }, Math.round(total * 0.34));
    const tAssets = window.setTimeout(() => {
      setLoadState({
        stage: "assets",
        pct: 86,
        label:
          performanceProfile.activeDownloadCount > 0
            ? `Loading images & styles (bandwidth shared with ${performanceProfile.activeDownloadCount} download)...`
            : `Loading images & stylesheets from ${targetHost}...`,
        fromCache: false,
      });
    }, Math.round(total * 0.7));
    const tDone = window.setTimeout(() => {
      setLoadState({
        stage: "idle",
        pct: 100,
        label: "Done",
        fromCache: false,
      });
      onLoadingActivityChange?.(false);
      onMarkUrlCached(normalizedUrl || "findit.local");
    }, total);

    return () => {
      window.clearTimeout(tHtml);
      window.clearTimeout(tAssets);
      window.clearTimeout(tDone);
      onLoadingActivityChange?.(false);
    };
  }, [normalizedUrl, loadNonce, os.networkConnected, os.hardware.networkCard.connectionTierId]);

  const goTo = (url: string): void => {
    setEditedAddress(null);
    setOrderNotice(null);
    setBuddyFeedback(null);
    onNavigate(url);
  };

  const handleAddBuddyWithNote = (handle: string): void => {
    onAddPulseBuddy(handle);
    setBuddyFeedback(`@${handle} added to your Pulse Buddy List.`);
  };

  const handleOrder = (
    seller: CourierSellerKind,
    part: HardwareCatalogPart,
    priceCents: number,
  ): void => {
    if (cashCents < priceCents) {
      setOrderNotice(
        `Not enough cash (${formatDollars(cashCents)} available, need ${formatDollars(priceCents)}).`,
      );
      return;
    }
    const previewEta = computeBusinessDayCourierEta(
      currentGameMinute,
      seller,
      mailboxState.nextOrderSeq,
    );
    onOrderHardwareOnline(seller, part, priceCents);
    setOrderNotice(
      `Order confirmed for ${part.displayName}. Business-day courier ETA: ${previewEta.etaSummary} → Cedarway Room 206 Upper Landing Mailbox.`,
    );
  };

  const renderInTransitBanner = () => {
    const inTransit = mailboxState.orders.filter(
      (o) => o.status === "processing" || o.status === "out_for_delivery",
    );
    if (inTransit.length === 0) return null;
    return (
      <div className="site-shop__transit">
        <div className="site-shop__transit-head">
          <Package size={13} />
          <strong>In-Transit Courier Orders ({inTransit.length})</strong>
        </div>
        <div className="site-shop__transit-list">
          {inTransit.map((ord) => (
            <div key={ord.orderId} className="site-shop__transit-row">
              <span>{ord.partDisplayName}</span>
              <span className="orion-num">
                <Clock size={11} /> {ord.etaSummary}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderPage = () => {
    if (!os.networkConnected) {
      return (
        <div className="vb-offline">
          <div className="vb-offline__icon">
            <Wifi size={28} />
          </div>
          <h3>Unable to Connect — Network Offline</h3>
          <p>
            {tier?.requiresDialupHandshake
              ? `Your ${os.hardware.networkCard.name} has not dialed AlderNet yet.`
              : `Your ${os.hardware.networkCard.name} link is currently disconnected.`}
          </p>
          <button
            type="button"
            className="orion-btn orion-btn--primary"
            onClick={onToggleNetwork}
          >
            {tier?.requiresDialupHandshake ? "Dial Up 56k Modem Now" : "Connect Network Adapter"}
          </button>
        </div>
      );
    }

    if (normalizedUrl.includes(":")) {
      return (
        <div className="vb-offline">
          <div className="vb-offline__icon">
            <ShieldAlert size={28} />
          </div>
          <h3>External Address Blocked</h3>
          <p>
            Voyager Browser only accesses Alderbrook&apos;s local 2005 network and never leaves the
            game world.
          </p>
          <button type="button" className="orion-btn orion-btn--primary" onClick={() => goTo("findit.local")}>
            Return to FindIt Search
          </button>
        </div>
      );
    }

    // 1. FINDIT SEARCH ENGINE
    if (normalizedUrl === "findit.local" || normalizedUrl.startsWith("findit.local/")) {
      const isHijackPromo = normalizedUrl.includes("searchmate-promo");
      const allResults = searchFindIt(submittedQuery, currentDay);
      const results = allResults.filter((entry) => matchesFindItCategory(entry.url, findItCategory));

      return (
        <div className="site-findit">
          {isHijackPromo && (
            <div className="site-hijack-banner">
              <div>
                <strong>SearchMate Express Homepage!</strong> Your homepage was altered by
                WeatherBuddy&apos;s Recommended installer.
              </div>
              <button
                type="button"
                className="orion-btn orion-btn--compact"
                onClick={() => goTo("downloadhub.local")}
              >
                Get SafeSweep 2.1
              </button>
            </div>
          )}

          <div className="site-findit__hero">
            <h2 className="site-findit__logo">
              <span className="fi-c1">F</span>
              <span className="fi-c2">i</span>
              <span className="fi-c3">n</span>
              <span className="fi-c1">d</span>
              <span className="fi-c4">I</span>
              <span className="fi-c2">t</span>
              <small>2005</small>
            </h2>
            <p className="site-findit__sub">Alderbrook Regional Web Directory &amp; Index</p>

            <form
              className="site-findit__searchbar"
              onSubmit={(e) => {
                e.preventDefault();
                setSubmittedQuery(findItQuery);
              }}
            >
              <input
                type="text"
                value={findItQuery}
                onChange={(e) => setFindItQuery(e.target.value)}
                placeholder="Search software, handles, slow downloads, Orion 6 RAM, jobs..."
              />
              <button type="submit">
                <Search size={13} />
                <span>FindIt Search</span>
              </button>
            </form>

            <div className="site-findit__quick">
              {[
                { label: "Pulse Messenger", q: "pulse" },
                { label: "Slow downloads", q: "slow downloads" },
                { label: "Orion 6 RAM", q: "orion 6 ram" },
                { label: "2003 BBS storm", q: "2003 storm" },
                { label: "Earn rent cash", q: "jobs rent" },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setFindItQuery(chip.q);
                    setSubmittedQuery(chip.q);
                    setFindItCategory("all");
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="site-filter-tabs" role="tablist" aria-label="FindIt Categories">
            {(
              [
                ["all", "All Web"],
                ["software", "Software"],
                ["forums", "Forums & News"],
                ["shops", "Shops & Work"],
                ["profiles", "MyPlace Profiles"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={
                  findItCategory === id
                    ? "site-filter-tab site-filter-tab--active"
                    : "site-filter-tab"
                }
                onClick={() => setFindItCategory(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="site-findit__results">
            <div className="site-findit__count-row">
              <p className="site-findit__count">
                {submittedQuery
                  ? `Showing ${results.length} result(s) for "${submittedQuery}"`
                  : `Alderbrook 2005 Directory (${results.length} indexed sites)`}
              </p>
              {submittedQuery && (
                <button
                  type="button"
                  className="vb-inline-link"
                  onClick={() => {
                    setFindItQuery("");
                    setSubmittedQuery("");
                  }}
                >
                  Clear search
                </button>
              )}
            </div>

            {results.length === 0 ? (
              <p className="site-findit__empty">
                No indexed pages matched &quot;{submittedQuery}&quot; in this category. Try
                searching for pulse, flashfetch, nightboard, myplace, techmart, or bidbay.
              </p>
            ) : (
              results.map((entry) => (
                <article key={entry.entryId} className="site-findit__row">
                  <button
                    type="button"
                    className="site-findit__link"
                    onClick={() => goTo(entry.url)}
                  >
                    {entry.title}
                  </button>
                  <div className="site-findit__meta">
                    <span className="site-findit__url">{entry.siteLabel}</span>
                    <span>·</span>
                    <span>{entry.dateLabel}</span>
                  </div>
                  <p>{entry.snippet}</p>
                </article>
              ))
            )}
          </div>
        </div>
      );
    }

    // 2. DOWNLOADHUB SOFTWARE DIRECTORY
    if (normalizedUrl === "downloadhub.local") {
      const packages = ORION_SOFTWARE_CATALOG.filter(
        (pkg) => pkg.softwareId !== "soft_voyager_2" && pkg.softwareId !== "soft_mailbox",
      ).filter((pkg) => {
        if (dlFilter === "all") return true;
        if (dlFilter === "internet_chat") return pkg.category === "internet" || pkg.category === "chat";
        return pkg.category === dlFilter;
      });

      return (
        <div className="site-dlhub">
          <header className="site-dlhub__header">
            <div>
              <h2>DownloadHub</h2>
              <span>Verified Alderbrook Local Shareware Mirrors · Est. 2001</span>
            </div>
            <div className="site-dlhub__head-actions">
              {os.installed.soft_flashfetch && (
                <button
                  type="button"
                  className="orion-btn"
                  onClick={() => onOpenApp("app_flashfetch")}
                >
                  Open FlashFetch
                </button>
              )}
              <button
                type="button"
                className="orion-btn"
                onClick={() => onOpenApp("app_explorer")}
              >
                Open C:\Downloads
              </button>
            </div>
          </header>

          <p className="site-dlhub__tip">
            Downloads transfer over your real <strong>{tier?.displayName ?? "connection"}</strong> in
            game time and save to <code>C:\Downloads</code>. Once finished, click{" "}
            <strong>Run Installer</strong> right here or double-click the <code>.exe</code> in File
            Explorer.
          </p>

          <div className="site-filter-tabs">
            {(
              [
                ["all", "All Software"],
                ["internet_chat", "Internet & Chat"],
                ["media", "Media & Photo"],
                ["utility", "Utilities"],
                ["security", "Security"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={
                  dlFilter === id ? "site-filter-tab site-filter-tab--active" : "site-filter-tab"
                }
                onClick={() => setDlFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="site-dlhub__list">
            {packages.map((pkg) => {
              const isInstalled = Boolean(os.installed[pkg.softwareId]);
              const activeTask = os.downloads.find(
                (d) => d.softwareId === pkg.softwareId && d.status !== "completed",
              );
              const downloadedFile = os.vfs.find(
                (f) =>
                  f.softwareId === pkg.softwareId && !f.trashed && f.parentPath === "C:/Downloads",
              );
              const compatErrors = checkOrionSoftwareCompatibility(os, pkg.softwareId);
              const sizeMb = (pkg.downloadSizeBytes / 1_000_000).toFixed(1);
              const rating = SOFTWARE_STAR_RATINGS[pkg.softwareId] ?? 4;
              const pct = activeTask
                ? Math.min(
                    100,
                    Math.round((activeTask.downloadedBytes / Math.max(1, activeTask.totalBytes)) * 100),
                  )
                : 0;

              return (
                <div key={pkg.softwareId} className="site-dlhub__card">
                  <div className="site-dlhub__card-main">
                    <div className="site-dlhub__card-title">
                      <strong>
                        {pkg.name} <span className="site-dlhub__ver">v{pkg.version}</span>
                      </strong>
                      <span className="site-dlhub__stars" aria-label={`${rating} out of 5 stars`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            size={11}
                            className={n <= rating ? "dl-star dl-star--on" : "dl-star"}
                          />
                        ))}
                      </span>
                    </div>
                    <div className="site-dlhub__meta-line orion-num">
                      <span>{pkg.category.toUpperCase()}</span>
                      <span>·</span>
                      <span>{sizeMb} MB</span>
                      <span>·</span>
                      <span>
                        Requires Orion {pkg.minOsMajor}.0+ &amp; {pkg.minRamMb} MB RAM
                      </span>
                    </div>
                    <p>{pkg.description}</p>
                    {activeTask && (
                      <div className="site-dlhub__prog-wrap">
                        <div className="sys-meter">
                          <div className="sys-meter__fill" style={{ width: `${pct}%` }} />
                        </div>
                        <small className="orion-num">
                          {pct}% — {(activeTask.downloadedBytes / 1_000_000).toFixed(2)} /{" "}
                          {(activeTask.totalBytes / 1_000_000).toFixed(2)} MB ({activeTask.status})
                        </small>
                      </div>
                    )}
                    {compatErrors.length > 0 && !isInstalled && (
                      <p className="site-dlhub__warn">
                        Compatibility check: {compatErrors.join(" · ")}
                      </p>
                    )}
                  </div>

                  <div className="site-dlhub__actions">
                    {isInstalled ? (
                      <span className="site-dlhub__installed">
                        <CheckCircle2 size={12} /> Installed
                      </span>
                    ) : activeTask ? (
                      <button
                        type="button"
                        className="orion-btn"
                        onClick={() =>
                          onOpenApp(
                            os.installed.soft_flashfetch ? "app_flashfetch" : "app_explorer",
                          )
                        }
                      >
                        <span className="orion-num">{pct}%</span> · View
                      </button>
                    ) : downloadedFile ? (
                      <button
                        type="button"
                        className="orion-btn orion-btn--primary"
                        onClick={() => onLaunchDownloadedSoftware(pkg.softwareId)}
                      >
                        <Play size={11} />
                        <span>Run Installer</span>
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="orion-btn orion-btn--primary"
                          onClick={() => onDownloadSoftware(pkg.softwareId, false)}
                        >
                          <Download size={12} />
                          <span>Download .exe</span>
                        </button>
                        {pkg.portableZipName && (
                          <button
                            type="button"
                            className="orion-btn"
                            onClick={() => onDownloadSoftware(pkg.softwareId, true)}
                          >
                            Portable .zip
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    // 3. PULSEWEB OFFICIAL SITE
    if (normalizedUrl === "pulsechat.local") {
      const pulse5Installed = Boolean(os.installed.soft_pulse_5);
      const pulse6Installed = Boolean(os.installed.soft_pulse_6);
      const pulse5Downloaded = Boolean(
        os.vfs.find(
          (f) => f.softwareId === "soft_pulse_5" && !f.trashed && f.parentPath === "C:/Downloads",
        ),
      );
      const pulse6Downloaded = Boolean(
        os.vfs.find(
          (f) => f.softwareId === "soft_pulse_6" && !f.trashed && f.parentPath === "C:/Downloads",
        ),
      );
      const pulse5Active = os.downloads.find(
        (d) => d.softwareId === "soft_pulse_5" && d.status !== "completed",
      );
      const pulse6Active = os.downloads.find(
        (d) => d.softwareId === "soft_pulse_6" && d.status !== "completed",
      );

      return (
        <div className="site-pulseweb">
          <div className="site-pulseweb__banner">
            <div className="site-pulseweb__eyebrow">ALDERBROOK INSTANT MESSAGING NETWORK</div>
            <h2>Pulse Messenger</h2>
            <p>
              Stay connected with Alderbrook High &amp; Cedarway friends — set custom Away Messages
              and get real-time replies even while you&apos;re out in town.
            </p>
          </div>

          {buddyFeedback && <div className="site-shop__toast">{buddyFeedback}</div>}

          <div className="site-pulseweb__grid">
            <div className="site-pulseweb__box">
              <div className="site-pulseweb__box-head">
                <h3>Pulse Messenger 5.2</h3>
                <span className="site-pulseweb__edition">Classic Edition</span>
              </div>
              <p>
                Built for Orion OS 4.8 &amp; 5.0 (64 MB RAM). Full Buddy List, Away Message Editor,
                Emoticons, and Alderbrook Chat Rooms.
              </p>
              <ul className="site-pulseweb__specs">
                <li>Download: 2.5 MB · ~12 MB resident RAM</li>
                <li>Runs smoothly on starter Room 206 hardware</li>
              </ul>
              {pulse5Installed || pulse6Installed ? (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => onOpenApp("app_pulse")}
                >
                  Launch Pulse Messenger
                </button>
              ) : pulse5Active ? (
                <span className="site-dlhub__progress orion-num">
                  Downloading{" "}
                  {Math.round(
                    (pulse5Active.downloadedBytes / Math.max(1, pulse5Active.totalBytes)) * 100,
                  )}
                  %...
                </span>
              ) : pulse5Downloaded ? (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => onLaunchDownloadedSoftware("soft_pulse_5")}
                >
                  <Play size={11} />
                  <span>Run pulse_5_2_setup.exe</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => onDownloadSoftware("soft_pulse_5", false)}
                >
                  <Download size={12} />
                  <span>Download pulse_5_2_setup.exe (2.5 MB)</span>
                </button>
              )}
            </div>

            <div className="site-pulseweb__box">
              <div className="site-pulseweb__box-head">
                <h3>Pulse Messenger 6.2</h3>
                <span className="site-pulseweb__edition site-pulseweb__edition--pro">
                  Orion 6 Edition
                </span>
              </div>
              <p>
                Requires Orion OS 6.0 &amp; 512 MB RAM. Adds refreshed sapphire glass interface,
                richer buddy profile headers &amp; faster presence sync.
              </p>
              <ul className="site-pulseweb__specs">
                <li>Download: 6.8 MB · ~28 MB resident RAM</li>
                <li>Recommended with Broadband DSL or T1 LAN</li>
              </ul>
              {pulse6Installed ? (
                <span className="site-dlhub__installed">
                  <CheckCircle2 size={12} /> Installed
                </span>
              ) : pulse6Active ? (
                <span className="site-dlhub__progress orion-num">
                  Downloading{" "}
                  {Math.round(
                    (pulse6Active.downloadedBytes / Math.max(1, pulse6Active.totalBytes)) * 100,
                  )}
                  %...
                </span>
              ) : pulse6Downloaded ? (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => onLaunchDownloadedSoftware("soft_pulse_6")}
                >
                  <Play size={11} />
                  <span>Run pulse_6_2_setup.exe</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="orion-btn"
                  onClick={() => onDownloadSoftware("soft_pulse_6", false)}
                >
                  <Download size={12} />
                  <span>Download pulse_6_2_setup.exe (6.8 MB)</span>
                </button>
              )}
            </div>
          </div>

          <div className="site-pulseweb__tips">
            <strong>Starter Alderbrook Handles:</strong>
            <div className="site-pulseweb__handles">
              {["rx_radio05", "mara_notes", "rainy_sketch"].map((h) => (
                <button
                  key={h}
                  type="button"
                  className="orion-btn orion-btn--compact"
                  onClick={() => handleAddBuddyWithNote(h)}
                >
                  + @{h}
                </button>
              ))}
              <span className="site-pulseweb__hint">
                Discover hidden handles on NightBoard &amp; MyPlace!
              </span>
            </div>
          </div>
        </div>
      );
    }

    // 4. NIGHTBOARD 2002–2005 LOCAL FORUM
    if (normalizedUrl === "nightboard.local") {
      const visibleThreads = INITIAL_NIGHTBOARD_THREADS.filter(
        (t) => boardFilter === "all" || t.board === boardFilter,
      );
      const selectedThread =
        visibleThreads.find((t) => t.threadId === activeBoardThreadId) ??
        visibleThreads[0] ??
        INITIAL_NIGHTBOARD_THREADS[0];
      const livePosts =
        internetState.nightBoardPostsByThread[selectedThread.threadId] ?? selectedThread.posts;

      return (
        <div className="site-nightboard">
          <header className="site-nightboard__header">
            <div>
              <h2>NightBoard :: Alderbrook Community BBS</h2>
              <span>Running on Ridge Dial-Up Relay since 2002 · SysOp: @nightowl_t</span>
            </div>
            <button
              type="button"
              className="orion-btn"
              onClick={() => handleAddBuddyWithNote("nightowl_t")}
            >
              + Add @nightowl_t on Pulse
            </button>
          </header>

          {buddyFeedback && <div className="site-nb-toast">{buddyFeedback}</div>}

          <div className="site-nb-boards">
            {(["all", "Tech & Dial-Up", "Alderbrook Talk", "Music & Film"] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={
                  boardFilter === b ? "site-nb-board site-nb-board--active" : "site-nb-board"
                }
                onClick={() => {
                  setBoardFilter(b);
                  const first = INITIAL_NIGHTBOARD_THREADS.find(
                    (t) => b === "all" || t.board === b,
                  );
                  if (first) setActiveBoardThreadId(first.threadId);
                }}
              >
                {b === "all" ? "All Boards" : b}
              </button>
            ))}
          </div>

          <div className="site-nightboard__layout">
            <aside className="site-nightboard__threads">
              {visibleThreads.map((thread) => {
                const postCount = (
                  internetState.nightBoardPostsByThread[thread.threadId] ?? thread.posts
                ).length;
                return (
                  <button
                    key={thread.threadId}
                    type="button"
                    className={
                      thread.threadId === selectedThread.threadId
                        ? "site-nb-thread site-nb-thread--active"
                        : "site-nb-thread"
                    }
                    onClick={() => setActiveBoardThreadId(thread.threadId)}
                  >
                    <span className="site-nb-thread__board">{thread.board}</span>
                    <strong>{thread.title}</strong>
                    <small>
                      @{thread.authorHandle} · {postCount} posts
                    </small>
                  </button>
                );
              })}
            </aside>

            <div className="site-nightboard__posts">
              <div className="site-nb-thread-head">
                <span className="site-nb-thread__board">{selectedThread.board}</span>
                <h3>{selectedThread.title}</h3>
              </div>

              {livePosts.map((post, idx) => (
                <article key={post.postId} className="site-nb-post">
                  <div className="site-nb-post__author">
                    <span className="site-nb-avatar">{getInitials(post.handle)}</span>
                    <strong>@{post.handle}</strong>
                    <span className="site-nb-role">{post.roleBadge}</span>
                    {post.handle !== "you" && (
                      <button
                        type="button"
                        className="site-nb-addbtn"
                        onClick={() => handleAddBuddyWithNote(post.handle)}
                      >
                        + Pulse Buddy
                      </button>
                    )}
                  </div>
                  <div className="site-nb-post__content">
                    <div className="site-nb-post__topbar">
                      <span>Posted: {post.dateLabel}</span>
                      <span className="orion-num">#{idx + 1}</span>
                    </div>
                    <p>{post.body}</p>
                    {post.linkUrl && (
                      <button
                        type="button"
                        className="site-nb-link"
                        onClick={() => goTo(post.linkUrl!)}
                      >
                        <ExternalLink size={11} />
                        <span>{post.linkLabel ?? post.linkUrl}</span>
                      </button>
                    )}
                    <footer className="site-nb-post__sig">{post.signature}</footer>
                  </div>
                </article>
              ))}

              <div className="site-nb-replybar">
                {selectedThread.replyChoices.map((choice) => {
                  const alreadyPosted = livePosts.some(
                    (p) => p.postId === `user_${choice.choiceId}`,
                  );
                  return (
                    <button
                      key={choice.choiceId}
                      type="button"
                      className="orion-btn"
                      disabled={alreadyPosted}
                      onClick={() => onReplyNightBoard(selectedThread.threadId, choice.choiceId)}
                    >
                      {alreadyPosted ? "Posted in thread" : choice.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {onlineWorkHandlers && (
            <NightBoardWorkPanel
              onlineWork={internetState.onlineWork}
              cardActive={internetState.alderBank.cardStatus === "active"}
              onOpenBank={() => goTo("alderbank.local")}
              onResolveModTicket={onlineWorkHandlers.onResolveNightBoardMod}
              onPublishReview={onlineWorkHandlers.onPublishNightBoardReview}
            />
          )}
        </div>
      );
    }

    // 5. MYPLACE PERSONAL PAGES
    if (normalizedUrl === "myplace.local" || normalizedUrl.startsWith("myplace.local/")) {
      const slug = normalizedUrl.includes("/") ? normalizedUrl.split("/")[1] : "";
      const profile = MYPLACE_PROFILES.find((p) => p.slug === slug);

      if (!profile) {
        return (
          <div className="site-myplace-dir">
            <header className="site-myplace-dir__head">
              <div>
                <h2>MyPlace :: Alderbrook Profiles</h2>
                <p>Custom homepages, Top Friends, guestbooks, and shared 2005 media drops.</p>
              </div>
              <span className="site-myplace-dir__count">{MYPLACE_PROFILES.length} local pages</span>
            </header>
            <div className="site-myplace-dir__grid">
              {MYPLACE_PROFILES.map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  className="site-mp-card"
                  style={{ borderTopColor: p.themeAccent }}
                  onClick={() => goTo(`myplace.local/${p.slug}`)}
                >
                  <div className="site-mp-card__top">
                    <span
                      className="site-mp-card__avatar"
                      style={{ background: p.themeAccent }}
                    >
                      {getInitials(p.displayName)}
                    </span>
                    <div>
                      <strong>{p.displayName}</strong>
                      <span className="site-mp-card__handle">@{p.pulseHandle}</span>
                    </div>
                  </div>
                  <p className="site-mp-card__mood">&ldquo;{p.moodText}&rdquo;</p>
                  <div className="site-mp-card__music">
                    <Music size={11} />
                    <span>{p.listeningTo}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      }

      const comments =
        internetState.myPlaceCommentsBySlug[profile.slug] ?? profile.initialComments;
      return (
        <div
          className="site-myplace-page"
          style={{
            background: profile.themeBg,
            color: profile.themeText,
          }}
        >
          <div className="site-myplace-page__top">
            <div className="site-myplace-page__id">
              <span
                className="site-myplace-page__avatar"
                style={{ background: profile.themeAccent }}
              >
                {getInitials(profile.displayName)}
              </span>
              <div>
                <h2 style={{ color: profile.themeAccent }}>{profile.displayName}</h2>
                <p>
                  Mood: <em>{profile.moodText}</em>
                </p>
                <div className="site-myplace-page__playing">
                  <Music size={11} />
                  <span>Now Playing: {profile.listeningTo}</span>
                </div>
              </div>
            </div>
            <div className="site-myplace-page__btns">
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                onClick={() => handleAddBuddyWithNote(profile.pulseHandle)}
              >
                + Add @{profile.pulseHandle}
              </button>
              <button type="button" className="orion-btn" onClick={() => goTo("myplace.local")}>
                All Profiles
              </button>
            </div>
          </div>

          {buddyFeedback && <div className="site-nb-toast">{buddyFeedback}</div>}

          <div className="site-myplace-page__cols">
            <section className="site-mp-panel">
              <h3>About Me</h3>
              <p>{profile.bio}</p>
              <ul>
                {profile.aboutBullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>

              {profile.downloadableZip && (
                <div className="site-mp-download">
                  <div>
                    <strong>Shared File Drop</strong>
                    <small className="orion-num">
                      {profile.downloadableZip.fileName} (
                      {(profile.downloadableZip.sizeBytes / 1_000_000).toFixed(1)} MB)
                    </small>
                  </div>
                  <button
                    type="button"
                    className="orion-btn orion-btn--primary"
                    onClick={() => onDownloadCustomZip(profile.downloadableZip!)}
                  >
                    <Download size={12} />
                    <span>{profile.downloadableZip.label}</span>
                  </button>
                </div>
              )}

              <h4>Top Friends ({profile.topFriends.length})</h4>
              <div className="site-mp-friends">
                {profile.topFriends.map((f) => (
                  <button
                    key={f.slug}
                    type="button"
                    className="site-mp-friend-tile"
                    onClick={() => goTo(`myplace.local/${f.slug}`)}
                  >
                    <span className="site-mp-friend-tile__badge">{getInitials(f.name)}</span>
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="site-mp-panel">
              <h3>Guestbook Wall ({comments.length})</h3>
              <div className="site-mp-comments">
                {comments.length === 0 ? (
                  <p className="site-mp-empty">No guestbook notes yet. Be the first to sign!</p>
                ) : (
                  comments.map((c) => (
                    <div key={c.commentId} className="site-mp-comment">
                      <div className="site-mp-comment__head">
                        <strong>{c.author}</strong>
                        <small>{c.dateLabel}</small>
                      </div>
                      <p>{c.text}</p>
                    </div>
                  ))
                )}
              </div>
              <div className="site-mp-sign">
                {profile.guestbookChoices.map((ch) => {
                  const done = comments.some((c) => c.commentId === `user_${ch.choiceId}`);
                  return (
                    <button
                      key={ch.choiceId}
                      type="button"
                      className="orion-btn"
                      disabled={done}
                      onClick={() => onSignMyPlaceGuestbook(profile.slug, ch.choiceId)}
                    >
                      {done ? "Signed Guestbook" : ch.label}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      );
    }

    // 6. CITYWIRE ALDERBROOK LOCAL NEWS
    if (normalizedUrl === "citywire.local") {
      return (
        <div className="site-citywire">
          <header className="site-citywire__masthead">
            <div className="site-citywire__mast-top">
              <span>VOL. XLIV · NO. {10 + currentDay}</span>
              <span>ALDERBROOK, PACIFIC NORTHWEST</span>
              <span>PRICE: FREE LOCAL EDITION</span>
            </div>
            <div className="site-citywire__mast-title">
              <Newspaper size={22} />
              <h2>THE ALDERBROOK CITYWIRE</h2>
            </div>
            <div className="site-citywire__mast-sub">
              Day {currentDay} · October 2005 · Serving Cedarway, Canal Bridge &amp; North Ridge
            </div>
          </header>

          <div className="site-citywire__layout">
            <div className="site-citywire__grid">
              <article className="site-cw-story site-cw-story--lead">
                <span className="site-cw-kicker">LOCAL COMMERCE</span>
                <h3>Alderbrook Byte &amp; Circuit Opens Walk-In Parts Counter on Alder Ave.</h3>
                <p>
                  Local computer builder Marcus Vance opened a brick-and-mortar counter next to
                  Cedar Corner Market (Mon–Sat 10:00–20:00). Students upgrading starter Orion 5.0
                  rigs can walk in for DDR RAM sticks, broadband PCI adapters, flat CRTs, and
                  official Orion OS 6.0 CDs—no courier wait required.
                </p>
              </article>
              <article className="site-cw-story">
                <span className="site-cw-kicker">EDUCATION</span>
                <h3>Senior Year Midterms &amp; Rankings Set for Day 14</h3>
                <p>
                  Alderbrook High&apos;s first major midterm ranking posts on Day 14. Ridge Library
                  Terminal #2 remains open weekdays on Campus T1 LAN for student research.
                </p>
              </article>
              <article className="site-cw-story">
                <span className="site-cw-kicker">MUNICIPAL DISPATCH</span>
                <h3>October Mist &amp; Cedarway Courier Schedules</h3>
                <p>
                  Alderbrook local couriers run Monday through Saturday with a 16:00 same-day
                  dispatch cutoff. Evening and Sunday online orders hold for the next business
                  morning.
                </p>
              </article>
            </div>

            <aside className="site-citywire__bulletin">
              <h4>Alderbrook Bulletin</h4>
              <ul>
                <li>
                  <strong>Midterm Board</strong>
                  <span>Day 14 Rankings Posted at High School</span>
                </li>
                <li>
                  <strong>Byte &amp; Circuit</strong>
                  <span>Alder Ave. · Mon–Sat 10:00–20:00</span>
                </li>
                <li>
                  <strong>Courier Cutoff</strong>
                  <span>16:00 Mon–Sat · No Sunday Drops</span>
                </li>
                <li>
                  <strong>Ridge Library LAN</strong>
                  <span>Public Terminal #2 · Campus T1</span>
                </li>
              </ul>
            </aside>
          </div>
        </div>
      );
    }

    // 7. TECHMART ONLINE HARDWARE STORE
    if (normalizedUrl === "techmart.local") {
      const items = HARDWARE_CATALOG.filter(
        (p) => p.inTechMart && matchesShopCategory(p.slotKind, shopFilter),
      );
      const previewEta = computeBusinessDayCourierEta(
        currentGameMinute,
        "techmart",
        mailboxState.nextOrderSeq,
      );
      return (
        <div className="site-shop site-shop--techmart">
          <header className="site-shop__header">
            <div>
              <h2>TechMart Direct · New PC Hardware &amp; OS Media</h2>
              <span>
                Wallet: <strong className="orion-num">{formatDollars(cashCents)}</strong> · Next
                Courier ETA: <strong>{previewEta.etaSummary}</strong>
              </span>
            </div>
            <ShoppingBag size={20} />
          </header>

          <p className="site-shop__notice">
            Ordered components ship by local business-day courier to your Cedarway Room 206 Upper
            Landing Mailbox. Need a part immediately? Walk into{" "}
            <strong>Alderbrook Byte &amp; Circuit</strong> on Alder Ave. (Mon–Sat 10–20).
          </p>

          {orderNotice && <div className="site-shop__toast">{orderNotice}</div>}
          {renderInTransitBanner()}

          <div className="site-filter-tabs">
            {(
              [
                ["all", "All Parts"],
                ["ram", "RAM"],
                ["network", "Network"],
                ["storage", "Storage & CD"],
                ["cpu_board", "CPU & Board"],
                ["monitors", "Monitors"],
                ["discs", "OS Discs"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={
                  shopFilter === id ? "site-filter-tab site-filter-tab--active" : "site-filter-tab"
                }
                onClick={() => setShopFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="site-shop__grid">
            {items.map((part) => (
              <div key={part.partId} className="site-shop__card">
                <div className="site-shop__card-top">
                  <strong>{part.displayName}</strong>
                  <span className="site-shop__price orion-num">
                    {formatDollars(part.retailPriceCents)}
                  </span>
                </div>
                <small className="site-shop__spec">{part.shortSpec}</small>
                <p>{part.description}</p>
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  disabled={cashCents < part.retailPriceCents}
                  onClick={() => handleOrder("techmart", part, part.retailPriceCents)}
                >
                  Order Courier ({formatDollars(part.retailPriceCents)})
                </button>
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 8. BIDBAY USED CLASSIFIEDS & AUCTIONS
    if (normalizedUrl === "bidbay.local") {
      const items = HARDWARE_CATALOG.filter(
        (p) =>
          p.inBidBay &&
          p.usedPriceCents !== undefined &&
          matchesShopCategory(p.slotKind, shopFilter),
      );
      const previewEta = computeBusinessDayCourierEta(
        currentGameMinute,
        "bidbay",
        mailboxState.nextOrderSeq,
      );
      return (
        <div className="site-shop site-shop--bidbay">
          <header className="site-shop__header">
            <div>
              <h2>BidBay Alderbrook · Tested Used Parts &amp; Bargains</h2>
              <span>
                Wallet: <strong className="orion-num">{formatDollars(cashCents)}</strong> · Parcel
                Post ETA: <strong>{previewEta.etaSummary}</strong>
              </span>
            </div>
            <Sparkles size={20} />
          </header>

          <p className="site-shop__notice">
            Secondhand hardware from verified Alderbrook sellers costs less than retail, and ships
            via Parcel Post (+1 extra business day) to your Upper Landing Mailbox.
          </p>

          {orderNotice && <div className="site-shop__toast">{orderNotice}</div>}
          {renderInTransitBanner()}

          <div className="site-filter-tabs">
            {(
              [
                ["all", "All Listings"],
                ["ram", "RAM"],
                ["network", "Network"],
                ["storage", "Storage & CD"],
                ["cpu_board", "CPU & Board"],
                ["monitors", "Monitors"],
                ["discs", "OS Discs"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={
                  shopFilter === id ? "site-filter-tab site-filter-tab--active" : "site-filter-tab"
                }
                onClick={() => setShopFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="site-shop__grid">
            {items.map((part) => {
              const price = part.usedPriceCents ?? part.retailPriceCents;
              const savings = part.retailPriceCents - price;
              return (
                <div key={part.partId} className="site-shop__card">
                  <div className="site-shop__card-top">
                    <strong>{part.displayName}</strong>
                    <span className="site-shop__price orion-num">{formatDollars(price)}</span>
                  </div>
                  <div className="site-shop__bidbay-meta">
                    <span className="site-shop__save orion-num">Save {formatDollars(savings)}</span>
                    <span>99.4% positive · Local Seller</span>
                  </div>
                  <small className="site-shop__spec">{part.shortSpec}</small>
                  <p>{part.description}</p>
                  <button
                    type="button"
                    className="orion-btn"
                    disabled={cashCents < price}
                    onClick={() => handleOrder("bidbay", part, price)}
                  >
                    Buy Now via Parcel Post ({formatDollars(price)})
                  </button>
                </div>
              );
            })}
          </div>

          {onlineWorkHandlers && (
            <BidBayThriftPanel
              currentDay={currentDay}
              alderBank={internetState.alderBank}
              onlineWork={internetState.onlineWork}
              onOpenBank={() => goTo("alderbank.local")}
              onWinAuction={onlineWorkHandlers.onWinBidBayAuction}
              onSellItem={onlineWorkHandlers.onSellBidBayFlip}
            />
          )}
        </div>
      );
    }

    // 8a. ALDERBANK FIRST SAVINGS 2005 (ONLINE BANKING, CARD & PENDING TRANSFERS)
    if (normalizedUrl === "alderbank.local" && onlineWorkHandlers) {
      return (
        <AlderBankSiteView
          alderBank={internetState.alderBank}
          currentGameMinute={currentGameMinute}
          pocketCashCents={cashCents}
          onApplyCard={onlineWorkHandlers.onApplyBankCard}
          onActivateCard={onlineWorkHandlers.onActivateBankCard}
          onNavigate={goTo}
        />
      );
    }

    // 8b. WEBCRAFT STUDIO 2005 (INTERACTIVE HTML & MYPLACE BUILDER)
    if (normalizedUrl === "webcraft.local" && onlineWorkHandlers) {
      return (
        <WebCraftSiteView
          currentDay={currentDay}
          onlineWork={internetState.onlineWork}
          cardActive={internetState.alderBank.cardStatus === "active"}
          onOpenBank={() => goTo("alderbank.local")}
          onSubmitCommission={onlineWorkHandlers.onSubmitWebCommission}
        />
      );
    }

    // 8c. ALDERBROOK HELPDESK (SPYWARE PROCESS SCANNER & RECEIPT AUDIT)
    if (normalizedUrl === "helpdesk.local" && onlineWorkHandlers) {
      const installedSoftwareIds = Object.keys(os.installed).filter(
        (id) => Boolean(os.installed[id as OrionSoftwareId]),
      );
      return (
        <HelpDeskSiteView
          onlineWork={internetState.onlineWork}
          installedSoftwareIds={installedSoftwareIds}
          cardActive={internetState.alderBank.cardStatus === "active"}
          onOpenBank={() => goTo("alderbank.local")}
          onVerifyProcessRepair={onlineWorkHandlers.onVerifyHelpDeskProcess}
          onVerifyDataAudit={onlineWorkHandlers.onVerifyHelpDeskData}
        />
      );
    }

    // 9. ALDERBROOK WORK DIRECTORY & CLASSIFIEDS (ZERO ONE-CLICK CASH / ZERO REMOTE PHYSICAL SHIFTS)
    if (normalizedUrl === "jobs.local") {
      const bank = internetState.alderBank;
      const pendingCents = getTotalPendingCents(bank);
      const ow = internetState.onlineWork;

      return (
        <div className="ow-page jb-page">
          <header className="ow-header">
            <div>
              <h2 className="ow-title">Alderbrook Online Work Portal &amp; Town Classifieds</h2>
              <p className="ow-subtitle">
                Complete real 2005 online contracts paid via AlderBank Direct Deposit, or read local
                classifieds to apply in person around Alderbrook.
              </p>
            </div>
            <button
              type="button"
              className="orion-btn orion-btn--primary"
              onClick={() => goTo("alderbank.local")}
            >
              AlderBank ({formatDollars(bank.availableBalanceCents)} cleared)
            </button>
          </header>

          {/* AlderBank Direct Deposit Status Strip */}
          <div className="jb-bank-strip">
            <div className="jb-bank-strip__item">
              <span>AlderBank Card</span>
              <strong>
                {bank.cardStatus === "active"
                  ? `Active · •••• ${bank.cardLast4}`
                  : bank.cardStatus === "in_mailbox"
                    ? "Arrived in Room 206 Mailbox!"
                    : bank.cardStatus === "delivered_unactivated"
                      ? "Collected · Activate at alderbank.local"
                      : bank.cardStatus === "mail_in_transit"
                        ? "Mailed · En Route to Room 206"
                        : "Not Issued Yet — Apply at alderbank.local"}
              </strong>
            </div>
            <div className="jb-bank-strip__item orion-num">
              <span>Cleared Bank Funds</span>
              <strong>{formatDollars(bank.availableBalanceCents)}</strong>
            </div>
            <div className="jb-bank-strip__item orion-num">
              <span>Pending Transfers</span>
              <strong>{formatDollars(pendingCents)}</strong>
            </div>
            <div className="jb-bank-strip__item orion-num">
              <span>Pocket Cash</span>
              <strong>{formatDollars(cashCents)}</strong>
            </div>
          </div>

          {/* 4-Track Real Interactive Online Work Hub */}
          <section className="jb-section">
            <div className="ow-section-label">Online Work Tracks (Paid via AlderBank Wire)</div>
            <div className="jb-tracks-grid">
              <button
                type="button"
                className="jb-track-card"
                onClick={() => goTo("webcraft.local")}
              >
                <div className="jb-track-card__top">
                  <strong>WebCraft Studio 2005</strong>
                  <span className="orion-num">
                    {ow.completedCommissionIds.length}/{WEB_COMMISSIONS.length} done
                  </span>
                </div>
                <p>
                  Build live MyPlace themes &amp; local HTML pages, embed requested widgets, and
                  hunt broken source lines ($42–$58 +25% perfect bonus).
                </p>
                <span className="jb-track-card__url">Open webcraft.local →</span>
              </button>

              <button
                type="button"
                className="jb-track-card"
                onClick={() => goTo("helpdesk.local")}
              >
                <div className="jb-track-card__top">
                  <strong>Alderbrook Remote HelpDesk</strong>
                  <span className="orion-num">
                    {ow.completedHelpDeskIds.length}/{HELPDESK_TICKETS.length} closed
                  </span>
                </div>
                <p>
                  Inspect remote Task Manager tables to quarantine rogue spyware, or audit mistyped
                  shop spreadsheets against scanned paper receipts ($30–$38).
                </p>
                <span className="jb-track-card__url">Open helpdesk.local →</span>
              </button>

              <button
                type="button"
                className="jb-track-card jb-track-card--warm"
                onClick={() => goTo("bidbay.local")}
              >
                <div className="jb-track-card__top">
                  <strong>BidBay Live Auctions &amp; Reselling</strong>
                  <span className="orion-num">
                    {BIDBAY_THRIFT_POOL.length} thrift pool items
                  </span>
                </div>
                <p>
                  Win live 3-round secondhand auctions with your AlderBank Card, receive parcels at
                  Cedarway Mailbox, restore at your Room 206 Desk Mat, and resell.
                </p>
                <span className="jb-track-card__url">Open bidbay.local →</span>
              </button>

              <button
                type="button"
                className="jb-track-card"
                onClick={() => goTo("nightboard.local")}
              >
                <div className="jb-track-card__top">
                  <strong>NightBoard Mod &amp; Zine Desk</strong>
                  <span className="orion-num">
                    {ow.resolvedModTicketIds.length}/{NIGHTBOARD_MOD_TICKETS.length} mod ·{" "}
                    {ow.publishedReviews.length}/{MEDIA_REVIEW_PROMPTS.length} zine
                  </span>
                </div>
                <p>
                  Triage reported multi-post 2005 forum threads by rulebook and publish 3-axis
                  game, album, and film reviews for paid Zine stipends.
                </p>
                <span className="jb-track-card__url">Open nightboard.local →</span>
              </button>
            </div>
          </section>

          {/* Physical Town Part-Time Classifieds (Informational Only — Zero Remote Apply) */}
          <section className="jb-section">
            <div className="ow-section-label">
              Alderbrook Local Help Wanted — Walk-In Application Only (Pocket Cash Tips)
            </div>
            <div className="jb-classifieds-list">
              <div className="jb-classified-row">
                <div>
                  <strong>Lantern &amp; Steam Café — Evening Barista &amp; Counter Hand</strong>
                  <div className="ow-meta orion-num">
                    Manager: Kenji · Shifts 16:00–22:00 · Base $24/shift + tips + Career Tier raises
                  </div>
                  <p>
                    Serve 3-step espresso &amp; spiced tea pours to town regulars and visiting
                    classmates. Apply in person inside Lantern &amp; Steam Café.
                  </p>
                </div>
                <span className="jb-inperson-note">Apply In Person · Lantern &amp; Steam</span>
              </div>

              <div className="jb-classified-row">
                <div>
                  <strong>Cedar Corner Market — Register Clerk &amp; Stock Assistant</strong>
                  <div className="ow-meta orion-num">
                    Manager: Sam · Shifts 15:00–19:00 · Base $16/shift + exact-change tips
                  </div>
                  <p>
                    Ring up neighborhood baskets and count exact change at the front counter. Apply
                    in person inside Cedar Corner Market on Alder Ave.
                  </p>
                </div>
                <span className="jb-inperson-note">Apply In Person · Cedar Corner Market</span>
              </div>

              <div className="jb-classified-row">
                <div>
                  <strong>Alderbrook High Ridge Library — Student Library Aide</strong>
                  <div className="ow-meta orion-num">
                    Supervisor: Ms. Holloway · After school 13:00–15:00 · $14/shift + +10 Study Score
                  </div>
                  <p>
                    Sort Dewey Decimal returns and help classmates find exam sources. Apply in
                    person inside Ridge Library at Alderbrook High.
                  </p>
                </div>
                <span className="jb-inperson-note">Apply In Person · Ridge Library</span>
              </div>
            </div>
          </section>
        </div>
      );
    }

    // 10. GOLDNET DIGITAL BULLION
    if (normalizedUrl === "goldnet.local") {
      const rate = computeGoldNetRateCentsPerGram(currentDay);
      const holdingGrams = (internetState.goldNet.gramsOwned / 100).toFixed(2);
      const holdingValueCents = Math.round(
        (internetState.goldNet.gramsOwned / 100) * rate.rateCents,
      );

      // Deterministic 7-day price trend sparkline
      const historyDays = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
        const d = Math.max(1, currentDay + offset);
        return { day: d, cents: computeGoldNetRateCentsPerGram(d).rateCents };
      });
      const minRate = Math.min(...historyDays.map((p) => p.cents)) - 40;
      const maxRate = Math.max(...historyDays.map((p) => p.cents)) + 40;
      const sparkPoints = historyDays
        .map((p, idx) => {
          const x = 14 + (idx / Math.max(1, historyDays.length - 1)) * 272;
          const y = 54 - ((p.cents - minRate) / Math.max(1, maxRate - minRate)) * 44;
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

      return (
        <div className="site-goldnet">
          <header className="site-goldnet__header">
            <div>
              <h2>GoldNet Digital Bullion Desk</h2>
              <span>2005 Online E-Gold Clearinghouse · Day {currentDay} Spot Rate</span>
            </div>
            <div className="site-goldnet__spot orion-num">
              <strong>{formatDollars(rate.rateCents)} / g</strong>
              <span className={rate.deltaPercent >= 0 ? "gn-up" : "gn-down"}>
                {rate.deltaPercent >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {rate.deltaPercent >= 0 ? `+${rate.deltaPercent}%` : `${rate.deltaPercent}%`} today
              </span>
            </div>
          </header>

          <p className="site-goldnet__bulletin">Market Wire: {rate.headline}</p>

          <div className="site-goldnet__chart-card">
            <div className="site-goldnet__chart-head">
              <strong>7-Day Spot Trend (USD / gram)</strong>
              <span className="orion-num">
                Range: {formatDollars(minRate + 40)} – {formatDollars(maxRate - 40)}
              </span>
            </div>
            <svg viewBox="0 0 300 64" className="site-goldnet__svg" aria-label="7-day GoldNet spot chart">
              <line x1="14" y1="32" x2="286" y2="32" stroke="#e4dcc4" strokeDasharray="3 3" />
              <polyline
                fill="none"
                stroke="#9a6b11"
                strokeWidth="2.2"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={sparkPoints}
              />
              {historyDays.map((p, idx) => {
                const x = 14 + (idx / Math.max(1, historyDays.length - 1)) * 272;
                const y = 54 - ((p.cents - minRate) / Math.max(1, maxRate - minRate)) * 44;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r={idx === historyDays.length - 1 ? 3.5 : 2.2}
                    fill={idx === historyDays.length - 1 ? "#6b4704" : "#b8861c"}
                  />
                );
              })}
            </svg>
          </div>

          <div className="site-goldnet__balances orion-num">
            <div>
              <span>Cash Wallet</span>
              <strong>{formatDollars(cashCents)}</strong>
            </div>
            <div>
              <span>Vault Holdings</span>
              <strong>{holdingGrams} g</strong>
            </div>
            <div>
              <span>Current Value</span>
              <strong>{formatDollars(holdingValueCents)}</strong>
            </div>
          </div>

          <div className="site-goldnet__actions">
            <button
              type="button"
              className="orion-btn orion-btn--primary"
              disabled={cashCents < rate.rateCents}
              onClick={() => onGoldNetBuy(100)}
            >
              Buy 1.00 g ({formatDollars(rate.rateCents)})
            </button>
            <button
              type="button"
              className="orion-btn"
              disabled={cashCents < Math.round(rate.rateCents * 0.5)}
              onClick={() => onGoldNetBuy(50)}
            >
              Buy 0.50 g ({formatDollars(Math.round(rate.rateCents * 0.5))})
            </button>
            <button
              type="button"
              className="orion-btn"
              disabled={internetState.goldNet.gramsOwned < 100}
              onClick={() => onGoldNetSell(100)}
            >
              Sell 1.00 g (+{formatDollars(rate.rateCents)})
            </button>
            <button
              type="button"
              className="orion-btn"
              disabled={internetState.goldNet.gramsOwned <= 0}
              onClick={() => onGoldNetSell(internetState.goldNet.gramsOwned)}
            >
              Cash Out All ({formatDollars(holdingValueCents)})
            </button>
          </div>

          {internetState.goldNet.ledger.length > 0 && (
            <div className="site-goldnet__ledger">
              <strong>Recent Settlements</strong>
              {internetState.goldNet.ledger.slice(0, 6).map((row) => (
                <div key={row.entryId} className="site-goldnet__row orion-num">
                  <span>
                    Day {row.day} · {row.action.toUpperCase()} {(row.gramsHundredths / 100).toFixed(2)}g
                  </span>
                  <span>{formatDollars(row.totalCents)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 11. MAILBOX WEBMAIL
    if (normalizedUrl === "mailbox.local") {
      const selected = emailState.messages.find((m) => m.emailId === emailState.selectedEmailId);
      const unreadCount = emailState.messages.filter((m) => !m.read).length;
      return (
        <div className="site-webmail">
          <header className="site-webmail__header">
            <div className="site-webmail__brand">
              <Mail size={16} />
              <strong>Alderbrook Webmail</strong>
              {unreadCount > 0 && <span className="site-wm-unread">{unreadCount} unread</span>}
            </div>
            <button type="button" className="orion-btn" onClick={() => onOpenApp("app_mailbox")}>
              Open Desktop Mailbox Client
            </button>
          </header>
          <div className="site-webmail__body">
            <div className="site-webmail__list">
              {emailState.messages.map((msg) => (
                <button
                  key={msg.emailId}
                  type="button"
                  className={
                    msg.emailId === emailState.selectedEmailId
                      ? "site-wm-row site-wm-row--active"
                      : !msg.read
                        ? "site-wm-row site-wm-row--unread"
                        : "site-wm-row"
                  }
                  onClick={() => onSelectEmail(msg.emailId)}
                >
                  <strong>{msg.read ? msg.subject : `● ${msg.subject}`}</strong>
                  <small>
                    {msg.fromLabel} · Day {msg.dayNumber}
                  </small>
                </button>
              ))}
            </div>
            <div className="site-webmail__reader">
              {selected ? (
                <>
                  <h3>{selected.subject}</h3>
                  <p className="site-wm-meta">
                    From: {selected.fromLabel} · Day {selected.dayNumber}
                  </p>
                  <p className="site-wm-text">{selected.body}</p>
                </>
              ) : (
                <p>Select a message to read.</p>
              )}
            </div>
          </div>
        </div>
      );
    }

    // Fallback to authored local pages (home.local/portal, school.local/exams, etc.)
    const legacy = resolveInWorldUrl(normalizedUrl);
    return (
      <div className="site-legacy">
        <span className="site-legacy__cat">{legacy.page.categoryLabel}</span>
        <h2>{legacy.page.title}</h2>
        {legacy.page.bodyLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <div className="site-legacy__links">
          {legacy.page.links.map((link) => (
            <button
              key={link.linkId}
              type="button"
              className="orion-btn"
              onClick={() => goTo(link.targetUrl)}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            className="orion-btn orion-btn--primary"
            onClick={() => goTo("findit.local")}
          >
            Go to FindIt 2005 Search
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="voyager-shell">
      <div className="voyager-toolbar">
        <button
          type="button"
          className="orion-btn"
          disabled={historyIndex <= 0}
          onClick={() => {
            setEditedAddress(null);
            onBack();
          }}
          title="Back"
        >
          <ArrowLeft size={13} />
        </button>
        <button
          type="button"
          className="orion-btn"
          disabled={historyIndex >= history.length - 1}
          onClick={() => {
            setEditedAddress(null);
            onForward();
          }}
          title="Forward"
        >
          <ArrowRight size={13} />
        </button>
        <button
          type="button"
          className="orion-btn"
          onClick={() => setLoadNonce((n) => n + 1)}
          title="Reload page"
        >
          <RefreshCw size={12} className={isLoadingPage ? "voyager-spin" : undefined} />
        </button>
        <button
          type="button"
          className="orion-btn"
          onClick={() => goTo(os.browserHomepage)}
          title="Homepage"
        >
          <Home size={13} />
        </button>
        <form
          className="voyager-address-form"
          onSubmit={(e) => {
            e.preventDefault();
            goTo(addressValue);
          }}
        >
          <Globe size={13} className="voyager-globe-ico" />
          <input
            type="text"
            value={addressValue}
            onChange={(e) => setEditedAddress({ url: currentUrl, text: e.target.value })}
            aria-label="In-world browser address bar"
          />
          <button type="submit" className="orion-btn orion-btn--primary">
            Go
          </button>
        </form>
        <button
          type="button"
          className="orion-btn"
          disabled={!os.networkConnected}
          onClick={() => {
            const host = (normalizedUrl || "findit.local").replace(/[^a-z0-9]+/gi, "_");
            const fileName = `${host}_day${currentDay}.txt`;
            const snapshot = [
              `VOYAGER SAVED PAGE SNAPSHOT`,
              `URL: http://${normalizedUrl || "findit.local"}`,
              `Saved on Day ${currentDay} via ${tier?.displayName ?? os.hardware.networkCard.speedLabel}`,
              `Connection Speed: ${performanceProfile.effectiveKbps} KB/s`,
              `-----------------------------------------`,
              `Archived from AlderNet Local 2005 for offline reading in Orion Notepad.`,
            ].join("\n");
            onSavePageToDocs(fileName, snapshot);
          }}
          title="Save Page Snapshot to C:\Documents"
        >
          <Save size={12} />
        </button>
        <span className="voyager-ver">{isVoyager3 ? "Voyager 3.1" : "Voyager 2.4"}</span>
      </div>

      <div className="voyager-bookmarks">
        <Bookmark size={12} className="voyager-bm-ico" />
        {os.bookmarks.map((bm) => (
          <button
            key={bm.url}
            type="button"
            className={
              normalizedUrl === bm.url || normalizedUrl.startsWith(`${bm.url}/`)
                ? "voyager-bm voyager-bm--active"
                : "voyager-bm"
            }
            onClick={() => goTo(bm.url)}
          >
            {bm.title}
          </button>
        ))}
      </div>

      {os.searchMateToolbarInstalled && (
        <div className="voyager-searchmate-bar">
          <span>
            <strong>SearchMate Toolbar v1.0</strong> (Bundled Adware · using 28 MB RAM)
          </span>
          <button
            type="button"
            className="orion-btn orion-btn--compact"
            onClick={() =>
              os.installed.soft_safesweep
                ? onOpenApp("app_safesweep")
                : goTo("downloadhub.local")
            }
          >
            {os.installed.soft_safesweep ? "Clean with SafeSweep" : "Get SafeSweep"}
          </button>
        </div>
      )}

      <div
        className={isLoadingPage ? "voyager-loadbar voyager-loadbar--active" : "voyager-loadbar"}
        aria-hidden="true"
      >
        <div
          className="voyager-loadbar__fill"
          style={{ width: `${loadState.pct}%` }}
        />
      </div>

      <div
        className={`voyager-viewport${
          loadState.stage === "connecting"
            ? " voyager-viewport--connecting"
            : loadState.stage === "html"
              ? " voyager-viewport--streaming"
              : ""
        }`}
      >
        {loadState.stage === "connecting" && os.networkConnected ? (
          <div className="voyager-connecting-card" role="status" aria-live="polite">
            <strong>{loadState.label}</strong>
            <div className="sys-meter">
              <div className="sys-meter__fill" style={{ width: `${loadState.pct}%` }} />
            </div>
            <small className="orion-num">
              Line speed: {performanceProfile.effectiveKbps} KB/s ·{" "}
              {performanceProfile.activeDownloadCount > 0
                ? `Contended by ${performanceProfile.activeDownloadCount} active download(s)`
                : tier?.requiresDialupHandshake
                  ? "Upgrade to DSL/Cable at TechMart or Byte & Circuit for instant browsing"
                  : "Establishing TCP socket..."}
            </small>
          </div>
        ) : (
          <>
            {(loadState.stage === "html" || loadState.stage === "assets") && os.networkConnected && (
              <div className="voyager-stage-banner orion-num" role="status">
                <span>{loadState.label}</span>
                <strong>{loadState.pct}%</strong>
              </div>
            )}
            {renderPage()}
          </>
        )}
      </div>

      <footer className="voyager-statusbar">
        <span className="orion-num">
          {isLoadingPage
            ? `${loadState.label} (${loadState.pct}%)`
            : os.networkConnected
              ? `${tier?.displayName ?? os.hardware.networkCard.speedLabel} · ${performanceProfile.effectiveKbps} KB/s`
              : "Offline"}
        </span>
        <div className="voyager-statusbar__meta">
          {!isLoadingPage && os.networkConnected && loadState.fromCache && (
            <span className="voyager-cache-tag">Cached</span>
          )}
          {activeDownloads.length > 0 && (
            <button
              type="button"
              className="vb-inline-link orion-num"
              onClick={() =>
                onOpenApp(os.installed.soft_flashfetch ? "app_flashfetch" : "app_explorer")
              }
            >
              {activeDownloads.length} download(s) ·{" "}
              {Math.round(
                (activeDownloads[0].downloadedBytes / Math.max(1, activeDownloads[0].totalBytes)) *
                  100,
              )}
              %
            </button>
          )}
          <span>AlderNet Local 2005</span>
        </div>
      </footer>
    </div>
  );
}
