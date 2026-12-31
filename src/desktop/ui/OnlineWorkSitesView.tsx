import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Code2,
  CreditCard,
  FileSpreadsheet,
  Gavel,
  Headphones,
  Landmark,
  Package,
  PenTool,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Terminal,
  Truck,
} from "lucide-react";

import {
  formatClearEtaLabel,
  getTotalPendingCents,
  type AlderBankState,
} from "../../computer/alderBank2005";
import {
  HELPDESK_TICKETS,
  MEDIA_REVIEW_PROMPTS,
  NIGHTBOARD_MOD_TICKETS,
  WEB_COMMISSIONS,
  WEB_LAYOUT_OPTIONS,
  WEB_PALETTE_OPTIONS,
  WEB_WIDGET_OPTIONS,
  evaluateBidBayResaleValue,
  getDailyBidBayListings,
  resolveBidBayAuctionRound,
  type BidBayThriftListing,
  type OnlineWorkState,
  type WebLayoutId,
  type WebPaletteId,
  type WebWidgetId,
} from "../../computer/onlineWork2005";
import { playOrionSfx } from "./orionAudio";

function fmtDollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function fmtMinuteClock(minuteOfDay: number): string {
  const h = Math.floor(minuteOfDay / 60) % 24;
  const m = minuteOfDay % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/* ============================================================================
 * 0. ALDERBANK FIRST SAVINGS 2005 (alderbank.local) — Online Banking & Card
 * ========================================================================== */

export interface AlderBankSiteViewProps {
  readonly alderBank: AlderBankState;
  readonly currentGameMinute: number;
  readonly pocketCashCents: number;
  readonly onApplyCard: (pinCode: string) => { readonly ok: boolean; readonly message: string };
  readonly onActivateCard: (pinInput: string) => { readonly ok: boolean; readonly message: string };
  readonly onNavigate: (url: string) => void;
}

export function AlderBankSiteView({
  alderBank,
  currentGameMinute,
  pocketCashCents,
  onApplyCard,
  onActivateCard,
  onNavigate,
}: AlderBankSiteViewProps) {
  const [pinDraft, setPinDraft] = useState("2005");
  const [activatePin, setActivatePin] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState(false);

  const pendingTotal = getTotalPendingCents(alderBank);

  const statusMeta: Record<AlderBankState["cardStatus"], { label: string; tone: string }> = {
    none: { label: "No Card Issued", tone: "muted" },
    mail_in_transit: { label: "Card Mailed · In Transit", tone: "warn" },
    in_mailbox: { label: "Arrived in Room 206 Mailbox", tone: "warn" },
    delivered_unactivated: { label: "Ready to Activate Online", tone: "warn" },
    active: { label: "Active · Direct Deposit Ready", tone: "ok" },
  };

  const st = statusMeta[alderBank.cardStatus];

  return (
    <div className="ow-page ab-page">
      <header className="ab-header">
        <div className="ab-header__brand">
          <Landmark size={20} />
          <div>
            <h2>AlderBank First Savings — Online Banking 2005</h2>
            <span>Student Checking · Account {alderBank.accountNumberMasked}</span>
          </div>
        </div>
        <div className="ab-header__status">
          <span className={`ow-status-dot ow-status-dot--${st.tone}`}>{st.label}</span>
        </div>
      </header>

      {notice && (
        <div className={`ow-banner ${noticeError ? "ow-banner--err" : "ow-banner--ok"}`}>
          {noticeError ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
          <span>{notice}</span>
        </div>
      )}

      {/* Top Split: Debit Card Visual + Key Balances */}
      <div className="ab-top-grid">
        <div className={`ab-card-visual ab-card-visual--${alderBank.cardStatus}`}>
          <div className="ab-card-visual__top">
            <span className="ab-card-visual__bank">ALDERBANK FIRST SAVINGS</span>
            <CreditCard size={18} />
          </div>
          <div className="ab-card-visual__chip" aria-hidden="true" />
          <div className="ab-card-visual__number orion-num">
            {alderBank.cardStatus === "none"
              ? "XXXX  XXXX  XXXX  XXXX"
              : `4532  ••••  ••••  ${alderBank.cardLast4}`}
          </div>
          <div className="ab-card-visual__foot">
            <div>
              <small>CARDHOLDER</small>
              <strong>{alderBank.accountHolderName}</strong>
            </div>
            <div>
              <small>VALID THRU</small>
              <strong className="orion-num">10/09</strong>
            </div>
          </div>
        </div>

        <div className="ab-balances-panel">
          <div className="ab-balance-grid">
            <div className="ab-stat">
              <span>Available Bank Balance</span>
              <strong className="orion-num ab-stat--green">
                {fmtDollars(alderBank.availableBalanceCents)}
              </strong>
              <small>Spend online or withdraw at Alder Ave. ATM</small>
            </div>
            <div className="ab-stat">
              <span>Pending Transfers</span>
              <strong className="orion-num ab-stat--amber">
                {fmtDollars(pendingTotal)}
              </strong>
              <small>{alderBank.pendingTransfers.length} clearing in queue</small>
            </div>
            <div className="ab-stat">
              <span>Pocket Cash (Physical)</span>
              <strong className="orion-num">{fmtDollars(pocketCashCents)}</strong>
              <small>For motel rent, café &amp; shops</small>
            </div>
          </div>

          <div className="ab-howto-strip">
            <span>
              Online work payouts always clear through AlderBank (never instant cash). Visit the{" "}
              <strong>Alder Ave. ATM</strong> in town to withdraw cash bills or deposit shift earnings.
            </span>
          </div>
        </div>
      </div>

      {/* Card Lifecycle Action Box */}
      {alderBank.cardStatus === "none" && (
        <section className="ow-card ab-setup-card">
          <h3>Step 1 — Open Student Checking &amp; Issue Debit Card</h3>
          <p>
            Before online employers (WebCraft, HelpDesk, BidBay, NightBoard) can clear wire
            transfers into your account, apply for your free AlderBank Student Debit Card. We mail
            the sealed card envelope directly to{" "}
            <strong>Cedarway Motel Room 206&apos;s Upper Landing Mailbox</strong>.
          </p>
          <div className="ab-pin-form">
            <label htmlFor="ab-pin-setup">Choose a 4-digit ATM &amp; Activation PIN:</label>
            <input
              id="ab-pin-setup"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="ab-pin-input orion-num"
              placeholder="2005"
            />
            <button
              type="button"
              className="orion-btn orion-btn--primary"
              onClick={() => {
                const res = onApplyCard(pinDraft);
                playOrionSfx(res.ok ? "confirm" : "error");
                setNoticeError(!res.ok);
                setNotice(res.message);
              }}
            >
              Issue AlderBank Debit Card (Free)
            </button>
          </div>
        </section>
      )}

      {alderBank.cardStatus === "mail_in_transit" && (
        <section className="ow-card ab-setup-card">
          <h3>Step 2 — Card Envelope Mailed to Cedarway Room 206</h3>
          <p>
            Your sealed security envelope containing Card <strong>•••• {alderBank.cardLast4}</strong>{" "}
            is en route via Alderbrook Mail. It arrives in about 2 in-game hours at{" "}
            <strong>Cedarway Motel Upper Landing Mailbox</strong>. You can already complete online
            work—payouts will stay safely queued until activation!
          </p>
        </section>
      )}

      {alderBank.cardStatus === "in_mailbox" && (
        <section className="ow-card ab-setup-card ab-setup-card--highlight">
          <h3>Step 2 — Your Debit Card Arrived in the Upper Landing Mailbox!</h3>
          <p>
            Step away from your computer, walk out into{" "}
            <strong>Cedarway Room 206&apos;s Upper Landing Hallway</strong>, and open the physical
            Mailbox &amp; Parcel Rack to pick up your sealed AlderBank card envelope. Then return
            here to activate it with your PIN.
          </p>
        </section>
      )}

      {alderBank.cardStatus === "delivered_unactivated" && (
        <section className="ow-card ab-setup-card ab-setup-card--highlight">
          <h3>Step 3 — Activate Your Physical AlderBank Debit Card</h3>
          <p>
            Card <strong>•••• {alderBank.cardLast4}</strong> collected! Enter the 4-digit PIN you
            chose during application to enable online card payments, direct deposit clearing, and
            Alder Ave. ATM withdrawals.
          </p>
          <div className="ab-pin-form">
            <label htmlFor="ab-pin-activate">Confirm 4-digit PIN:</label>
            <input
              id="ab-pin-activate"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={activatePin}
              onChange={(e) => setActivatePin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              className="ab-pin-input orion-num"
              placeholder="••••"
            />
            <button
              type="button"
              className="orion-btn orion-btn--primary"
              onClick={() => {
                const res = onActivateCard(activatePin);
                playOrionSfx(res.ok ? "confirm" : "error");
                setNoticeError(!res.ok);
                setNotice(res.message);
              }}
            >
              Activate Card Now
            </button>
          </div>
        </section>
      )}

      {/* Pending Clearing Queue + Bank Statement Ledger */}
      <div className="ab-tables-grid">
        <section className="ow-card">
          <div className="ow-card__head">
            <h3>
              <Clock size={15} />
              <span>Pending Wire Transfers ({alderBank.pendingTransfers.length})</span>
            </h3>
            <button
              type="button"
              className="orion-btn"
              onClick={() => onNavigate("jobs.local")}
            >
              Browse Online Work
            </button>
          </div>
          {alderBank.pendingTransfers.length === 0 ? (
            <p className="ow-empty">
              No pending deposits right now. Complete projects on WebCraft, HelpDesk, BidBay, or
              NightBoard to receive direct deposits.
            </p>
          ) : (
            <div className="ab-list">
              {alderBank.pendingTransfers.map((tr) => (
                <div key={tr.transferId} className="ab-list-row">
                  <div>
                    <strong>{tr.label}</strong>
                    <small>
                      {alderBank.cardStatus !== "active"
                        ? "Held · Activate your AlderBank Card to clear"
                        : `Clears ${formatClearEtaLabel(tr.clearsAtMinute, currentGameMinute)}`}
                    </small>
                  </div>
                  <span className="orion-num ab-amt--pending">
                    +{fmtDollars(tr.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ow-card">
          <div className="ow-card__head">
            <h3>Account Statement Ledger</h3>
            <span className="ow-meta orion-num">{alderBank.ledger.length} entries</span>
          </div>
          {alderBank.ledger.length === 0 ? (
            <p className="ow-empty">
              Your cleared deposits, BidBay card purchases, and Alder Ave. ATM transactions will
              appear here.
            </p>
          ) : (
            <div className="ab-list">
              {alderBank.ledger.slice(0, 12).map((row) => (
                <div key={row.entryId} className="ab-list-row">
                  <div>
                    <strong>{row.label}</strong>
                    <small className="orion-num">
                      Day {row.dayNumber} · {fmtMinuteClock(row.minuteOfDay)} · Bal{" "}
                      {fmtDollars(row.balanceAfterCents)}
                    </small>
                  </div>
                  <span
                    className={`orion-num ${
                      row.deltaCents >= 0 ? "ab-amt--in" : "ab-amt--out"
                    }`}
                  >
                    {row.deltaCents >= 0 ? "+" : "-"}
                    {fmtDollars(Math.abs(row.deltaCents))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
 * 1. WEBCRAFT STUDIO 2005 (webcraft.local) — Live Builder & HTML Bug Hunter
 * ========================================================================== */

export interface WebCraftSiteViewProps {
  readonly currentDay: number;
  readonly onlineWork: OnlineWorkState;
  readonly cardActive: boolean;
  readonly onOpenBank: () => void;
  readonly onSubmitCommission: (params: {
    readonly commissionId: string;
    readonly paletteId: WebPaletteId;
    readonly layoutId: WebLayoutId;
    readonly selectedWidgets: readonly WebWidgetId[];
    readonly selectedBugLineIndex: number | null;
    readonly fixOptionId: string | null;
  }) => string;
}

export function WebCraftSiteView({
  currentDay,
  onlineWork,
  cardActive,
  onOpenBank,
  onSubmitCommission,
}: WebCraftSiteViewProps) {
  const available = WEB_COMMISSIONS.filter((c) => currentDay >= c.minDay);
  const [selectedId, setSelectedId] = useState<string>(
    available.find((c) => !onlineWork.completedCommissionIds.includes(c.commissionId))
      ?.commissionId ??
      available[0]?.commissionId ??
      "",
  );
  const [paletteId, setPaletteId] = useState<WebPaletteId>("midnight_vinyl");
  const [layoutId, setLayoutId] = useState<WebLayoutId>("sidebar_profile");
  const [selectedWidgets, setSelectedWidgets] = useState<WebWidgetId[]>([
    "music_box",
    "guestbook",
  ]);
  const [selectedBugLine, setSelectedBugLine] = useState<number | null>(null);
  const [fixOptionId, setFixOptionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const brief =
    available.find((c) => c.commissionId === selectedId) ?? available[0];
  if (!brief) return null;

  const isDone = onlineWork.completedCommissionIds.includes(brief.commissionId);
  const activePalette =
    WEB_PALETTE_OPTIONS.find((p) => p.id === paletteId) ?? WEB_PALETTE_OPTIONS[0];
  const chosenFix = brief.fixOptions.find((o) => o.id === fixOptionId) ?? null;

  const paletteOk = paletteId === brief.requiredPaletteId;
  const layoutOk = layoutId === brief.requiredLayoutId;
  const widgetsOk = brief.requiredWidgets.every((w) => selectedWidgets.includes(w));
  const bugFixed = selectedBugLine === brief.bugLineIndex && Boolean(chosenFix?.isCorrect);
  const specsMetCount =
    (paletteOk ? 1 : 0) + (layoutOk ? 1 : 0) + (widgetsOk ? 1 : 0) + (bugFixed ? 1 : 0);

  const toggleWidget = (wid: WebWidgetId) => {
    if (isDone) return;
    playOrionSfx("click");
    setSelectedWidgets((prev) => {
      if (prev.includes(wid)) {
        return prev.filter((id) => id !== wid);
      }
      if (prev.length >= 2) {
        return [prev[1]!, wid];
      }
      return [...prev, wid];
    });
  };

  return (
    <div className="ow-page">
      <header className="ow-header">
        <div>
          <h2 className="ow-title">
            <Code2 size={18} />
            <span>WebCraft Studio 2005 — Interactive HTML &amp; MyPlace Builder</span>
          </h2>
          <p className="ow-subtitle">
            Build each client&apos;s exact visual layout, toggle the required 2005 widgets, and
            click the broken HTML line to patch it before submitting.
          </p>
        </div>
        <div className="ow-header__meta orion-num">
          <span>WebCraft Rep: {onlineWork.webCraftReputation}/100</span>
          <span>·</span>
          <span>
            Delivered: {onlineWork.completedCommissionIds.length}/{WEB_COMMISSIONS.length}
          </span>
        </div>
      </header>

      {!cardActive && (
        <div className="ow-banner ow-banner--warn">
          <CreditCard size={15} />
          <span>
            No active AlderBank Card yet — payouts will wait in Pending until you issue &amp;
            activate your card.
          </span>
          <button type="button" className="orion-btn" onClick={onOpenBank}>
            Open alderbank.local
          </button>
        </div>
      )}

      {feedback && (
        <div className="ow-banner ow-banner--ok">
          <CheckCircle2 size={15} />
          <span>{feedback}</span>
        </div>
      )}

      <div className="ow-split">
        {/* Left: Client Briefs + Live Spec Checklist */}
        <aside className="ow-sidebar">
          <div className="ow-section-label">Client Commission Queue</div>
          <div className="ow-queue-list">
            {available.map((item) => {
              const done = onlineWork.completedCommissionIds.includes(item.commissionId);
              const active = item.commissionId === brief.commissionId;
              return (
                <button
                  key={item.commissionId}
                  type="button"
                  className={`ow-queue-item ${active ? "ow-queue-item--active" : ""} ${
                    done ? "ow-queue-item--done" : ""
                  }`}
                  onClick={() => {
                    playOrionSfx("click");
                    setSelectedId(item.commissionId);
                    setSelectedBugLine(null);
                    setFixOptionId(null);
                    setFeedback(null);
                  }}
                >
                  <div className="ow-queue-item__top">
                    <strong>{item.projectTitle}</strong>
                    <span className="orion-num ow-pay-text">
                      {fmtDollars(item.basePayCents)}
                    </span>
                  </div>
                  <div className="ow-queue-item__sub">
                    {item.clientName} · {item.kindLabel}
                    {done ? " · Delivered" : ""}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="ow-card ow-checklist-card">
            <div className="ow-section-label">
              Live Client Spec Check ({specsMetCount}/4)
            </div>
            <ul className="ow-checklist">
              <li className={paletteOk ? "ow-check--pass" : ""}>
                <span>{paletteOk ? "✓" : "○"}</span>
                <span>
                  Palette:{" "}
                  {WEB_PALETTE_OPTIONS.find((p) => p.id === brief.requiredPaletteId)?.label}
                </span>
              </li>
              <li className={layoutOk ? "ow-check--pass" : ""}>
                <span>{layoutOk ? "✓" : "○"}</span>
                <span>
                  Layout:{" "}
                  {WEB_LAYOUT_OPTIONS.find((l) => l.id === brief.requiredLayoutId)?.label}
                </span>
              </li>
              <li className={widgetsOk ? "ow-check--pass" : ""}>
                <span>{widgetsOk ? "✓" : "○"}</span>
                <span>
                  Widgets:{" "}
                  {brief.requiredWidgets
                    .map((w) => WEB_WIDGET_OPTIONS.find((o) => o.id === w)?.label)
                    .join(" + ")}
                </span>
              </li>
              <li className={bugFixed ? "ow-check--pass" : ""}>
                <span>{bugFixed ? "✓" : "○"}</span>
                <span>HTML Bug Hunt: Line {brief.bugLineIndex + 1} patched</span>
              </li>
            </ul>
          </div>
        </aside>

        {/* Right: Interactive Workbench */}
        <section className="ow-card ow-workbench">
          <div className="ow-workbench__head">
            <div>
              <h3>{brief.projectTitle}</h3>
              <p>{brief.briefSummary}</p>
            </div>
            <div className="ow-pay-box orion-num">
              <strong>{fmtDollars(brief.basePayCents)}</strong>
              <span>+25% for 4/4 specs</span>
            </div>
          </div>

          {/* Live 2005 Visual Webpage Preview */}
          <div
            className="wc-preview"
            style={{
              backgroundColor: activePalette.bgHex,
              color: activePalette.textHex,
              borderColor: activePalette.accentHex,
            }}
          >
            <div
              className="wc-preview__bar"
              style={{
                borderBottomColor: `${activePalette.accentHex}66`,
                color: activePalette.accentHex,
              }}
            >
              <span>
                VOYAGER PREVIEW — {brief.clientName} ({layoutId.replace(/_/g, " ")})
              </span>
              <span className="orion-num">
                {bugFixed ? "0 HTML Errors" : "1 Syntax Error Detected"}
              </span>
            </div>
            <div className={`wc-preview__body wc-preview__body--${layoutId}`}>
              {selectedWidgets.map((wid) => {
                const label = WEB_WIDGET_OPTIONS.find((w) => w.id === wid)?.label ?? wid;
                return (
                  <div
                    key={wid}
                    className="wc-preview__widget"
                    style={{ borderColor: `${activePalette.accentHex}66` }}
                  >
                    <strong>{label}</strong>
                    <small>
                      {wid === "music_box" && "▶ Track 03: Route 1 Rain.mp3"}
                      {wid === "top_friends" && "Nora · Luca · Mara · Tariq"}
                      {wid === "guestbook" && "14 local signatures · Sign now"}
                      {wid === "menu_table" && "Cardamom Chai $3.25 · Honey Latte $3.75"}
                      {wid === "hours_box" && "Open Mon–Sat · Alderbrook Local"}
                      {wid === "show_flyer" && "Thursday 15:30 · High School Stage"}
                    </small>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 1: Palette */}
          <div className="ow-step-block">
            <div className="ow-step-title">1. Choose Color Palette</div>
            <div className="ow-btn-row">
              {WEB_PALETTE_OPTIONS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={isDone}
                  className={`ow-choice-btn ${
                    paletteId === p.id ? "ow-choice-btn--active" : ""
                  }`}
                  onClick={() => {
                    playOrionSfx("click");
                    setPaletteId(p.id);
                  }}
                >
                  <span
                    className="ow-swatch"
                    style={{ backgroundColor: p.accentHex }}
                  />
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Layout */}
          <div className="ow-step-block">
            <div className="ow-step-title">2. Choose Table Layout</div>
            <div className="ow-grid-3">
              {WEB_LAYOUT_OPTIONS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  disabled={isDone}
                  className={`ow-tile-btn ${
                    layoutId === l.id ? "ow-tile-btn--active" : ""
                  }`}
                  onClick={() => {
                    playOrionSfx("click");
                    setLayoutId(l.id);
                  }}
                >
                  <strong>{l.label}</strong>
                  <span>{l.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Widgets */}
          <div className="ow-step-block">
            <div className="ow-step-title">
              3. Embed 2 Page Widgets (Selected: {selectedWidgets.length}/2)
            </div>
            <div className="ow-btn-row">
              {WEB_WIDGET_OPTIONS.map((w) => {
                const on = selectedWidgets.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    disabled={isDone}
                    className={`ow-choice-btn ${on ? "ow-choice-btn--active" : ""}`}
                    onClick={() => toggleWidget(w.id)}
                  >
                    <span>{on ? "✓" : "+"}</span>
                    <span>{w.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Interactive HTML Bug Hunt */}
          <div className="ow-step-block">
            <div className="ow-step-title">
              4. HTML Bug Hunt — Click the Broken Line in the Source Code, Then Apply Patch
            </div>
            <div className="wc-code-editor" role="group" aria-label="Client HTML Source Code">
              {brief.codeLines.map((line, idx) => {
                const isSelected = selectedBugLine === idx;
                const displayLine =
                  isSelected && chosenFix ? chosenFix.patchedLine : line;
                const isPatchedGood = isSelected && idx === brief.bugLineIndex && chosenFix?.isCorrect;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isDone}
                    className={`wc-code-line ${
                      isPatchedGood
                        ? "wc-code-line--fixed"
                        : isSelected
                          ? "wc-code-line--selected"
                          : ""
                    }`}
                    onClick={() => {
                      playOrionSfx("click");
                      setSelectedBugLine(idx);
                      setFixOptionId(null);
                    }}
                  >
                    <span className="wc-line-num orion-num">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <code className="wc-line-text">{displayLine}</code>
                  </button>
                );
              })}
            </div>

            {selectedBugLine !== null ? (
              <div className="wc-patch-tray">
                <div className="wc-patch-tray__head">
                  <strong>
                    Inspecting Line {selectedBugLine + 1}:
                  </strong>
                  <span>
                    {selectedBugLine === brief.bugLineIndex
                      ? `Bug located! ${brief.bugHint}`
                      : "This line looks syntactically valid—try inspecting another line or pick a patch carefully."}
                  </span>
                </div>
                <div className="ow-stack">
                  {brief.fixOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isDone}
                      className={`ow-radio-row ${
                        fixOptionId === opt.id ? "ow-radio-row--active" : ""
                      }`}
                      onClick={() => {
                        playOrionSfx("click");
                        setFixOptionId(opt.id);
                      }}
                    >
                      <span>{fixOptionId === opt.id ? "●" : "○"}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="ow-hint-note">
                Click any line above to inspect it for syntax errors.
              </p>
            )}
          </div>

          <div className="ow-submit-bar">
            <span className="ow-meta">
              Payout settles via AlderBank Pending Wire ({specsMetCount}/4 specs ready)
            </span>
            {isDone ? (
              <span className="ow-paid-tag">
                <CheckCircle2 size={14} /> Delivered &amp; Wire Sent
              </span>
            ) : (
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                onClick={() => {
                  const msg = onSubmitCommission({
                    commissionId: brief.commissionId,
                    paletteId,
                    layoutId,
                    selectedWidgets,
                    selectedBugLineIndex: selectedBugLine,
                    fixOptionId,
                  });
                  playOrionSfx("confirm");
                  setFeedback(msg);
                }}
              >
                Deliver Files &amp; Invoice Client
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ALDERBROOK HELPDESK (helpdesk.local) — Process Scanner & Receipt Audit
 * ========================================================================== */

export interface HelpDeskSiteViewProps {
  readonly onlineWork: OnlineWorkState;
  readonly installedSoftwareIds: readonly string[];
  readonly cardActive: boolean;
  readonly onOpenBank: () => void;
  readonly onVerifyProcessRepair: (
    ticketId: string,
    quarantinedPids: readonly number[],
  ) => { readonly ok: boolean; readonly feedback: string };
  readonly onVerifyDataAudit: (
    ticketId: string,
    rowFixByRowId: Readonly<Record<string, string>>,
  ) => { readonly ok: boolean; readonly feedback: string };
}

export function HelpDeskSiteView({
  onlineWork,
  installedSoftwareIds,
  cardActive,
  onOpenBank,
  onVerifyProcessRepair,
  onVerifyDataAudit,
}: HelpDeskSiteViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    HELPDESK_TICKETS.find((t) => !onlineWork.completedHelpDeskIds.includes(t.ticketId))
      ?.ticketId ?? HELPDESK_TICKETS[0]!.ticketId,
  );
  const [quarantinedPids, setQuarantinedPids] = useState<number[]>([]);
  const [rowFixes, setRowFixes] = useState<Record<string, string>>({});
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [feedbackErr, setFeedbackErr] = useState(false);

  const ticket =
    HELPDESK_TICKETS.find((t) => t.ticketId === selectedId) ?? HELPDESK_TICKETS[0]!;
  const isDone = onlineWork.completedHelpDeskIds.includes(ticket.ticketId);
  const hasBonusSoft =
    ticket.bonusSoftwareId !== undefined &&
    installedSoftwareIds.includes(ticket.bonusSoftwareId);

  const togglePid = (pid: number) => {
    if (isDone) return;
    playOrionSfx("click");
    setQuarantinedPids((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid],
    );
  };

  // Compute live receipt vs spreadsheet totals for data_entry tickets
  const receiptTotalCents = (ticket.receiptRows ?? []).reduce(
    (sum, r) => sum + r.receiptQty * r.receiptUnitCents,
    0,
  );
  const draftTotalCents = (ticket.receiptRows ?? []).reduce((sum, r) => {
    const chosen = r.fixOptions.find((f) => f.id === rowFixes[r.rowId]);
    const qty = chosen ? chosen.qty : r.draftQty;
    const unit = chosen ? chosen.unitCents : r.draftUnitCents;
    return sum + qty * unit;
  }, 0);
  const diffCents = draftTotalCents - receiptTotalCents;

  return (
    <div className="ow-page">
      <header className="ow-header">
        <div>
          <h2 className="ow-title">
            <Headphones size={18} />
            <span>Alderbrook Remote HelpDesk — Spyware Scanner &amp; Ledger Audits</span>
          </h2>
          <p className="ow-subtitle">
            Quarantine rogue 2005 processes on clients&apos; PCs or reconcile mistyped shop
            spreadsheets against scanned supplier receipts.
          </p>
        </div>
        <div className="ow-header__meta orion-num">
          <span>
            Closed Tickets: {onlineWork.completedHelpDeskIds.length}/{HELPDESK_TICKETS.length}
          </span>
        </div>
      </header>

      {!cardActive && (
        <div className="ow-banner ow-banner--warn">
          <CreditCard size={15} />
          <span>Activate your AlderBank Card so HelpDesk direct deposits clear to your account.</span>
          <button type="button" className="orion-btn" onClick={onOpenBank}>
            Open alderbank.local
          </button>
        </div>
      )}

      {feedback && (
        <div className={`ow-banner ${feedbackErr ? "ow-banner--err" : "ow-banner--ok"}`}>
          {feedbackErr ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
          <span>{feedback}</span>
        </div>
      )}

      <div className="ow-split">
        <aside className="ow-sidebar">
          <div className="ow-section-label">Open Support Queue</div>
          <div className="ow-queue-list">
            {HELPDESK_TICKETS.map((t) => {
              const done = onlineWork.completedHelpDeskIds.includes(t.ticketId);
              const active = t.ticketId === ticket.ticketId;
              return (
                <button
                  key={t.ticketId}
                  type="button"
                  className={`ow-queue-item ${active ? "ow-queue-item--active" : ""} ${
                    done ? "ow-queue-item--done" : ""
                  }`}
                  onClick={() => {
                    playOrionSfx("click");
                    setSelectedId(t.ticketId);
                    setQuarantinedPids([]);
                    setRowFixes({});
                    setEditingRowId(null);
                    setFeedback(null);
                    setFeedbackErr(false);
                  }}
                >
                  <div className="ow-queue-item__top">
                    <strong>{t.subject}</strong>
                    <span className="orion-num ow-pay-text">
                      {fmtDollars(t.basePayCents)}
                    </span>
                  </div>
                  <div className="ow-queue-item__sub">
                    {t.kind === "pc_repair" ? "Spyware Scan" : "Receipt Audit"} · {t.senderName}
                    {done ? " · Closed" : ""}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="ow-card ow-workbench">
          <div className="ow-workbench__head">
            <div>
              <h3>{ticket.subject}</h3>
              <p>
                From {ticket.senderName} — {ticket.body}
              </p>
            </div>
            <div className="ow-pay-box orion-num">
              <strong>{fmtDollars(ticket.basePayCents)}</strong>
              {ticket.bonusSoftwareId && (
                <span>
                  {hasBonusSoft
                    ? `+${fmtDollars(ticket.softwareBonusCents)} tool active`
                    : `+${fmtDollars(ticket.softwareBonusCents)} w/ ${ticket.bonusSoftwareId.replace("soft_", "")}`}
                </span>
              )}
            </div>
          </div>

          {ticket.kind === "pc_repair" && ticket.processes && (
            <div className="hd-scanner">
              <div className="hd-scanner__bar">
                <span>
                  <Terminal size={14} /> Remote Task Manager — Flag ONLY Rogue Threats
                </span>
                <span className="orion-num">
                  Flagged: {quarantinedPids.length} process(es)
                </span>
              </div>
              <table className="hd-proc-table">
                <thead>
                  <tr>
                    <th>PID</th>
                    <th>Process</th>
                    <th>Publisher</th>
                    <th>CPU</th>
                    <th>RAM</th>
                    <th>Diagnostic Note</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {ticket.processes.map((proc) => {
                    const flagged = quarantinedPids.includes(proc.pid);
                    return (
                      <tr
                        key={proc.pid}
                        className={flagged ? "hd-proc-row--flagged" : ""}
                      >
                        <td className="orion-num">{proc.pid}</td>
                        <td>
                          <code>{proc.processName}</code>
                          {hasBonusSoft && proc.isThreat && (
                            <span className="hd-hint-tag">SafeSweep Alert</span>
                          )}
                        </td>
                        <td>{proc.publisher}</td>
                        <td className="orion-num">{proc.cpuPct}%</td>
                        <td className="orion-num">{proc.ramMb} MB</td>
                        <td className="hd-clue-cell">{proc.clueNote}</td>
                        <td>
                          <button
                            type="button"
                            disabled={isDone}
                            className={`hd-flag-btn ${
                              flagged ? "hd-flag-btn--active" : ""
                            }`}
                            onClick={() => togglePid(proc.pid)}
                          >
                            {flagged ? "Quarantined" : "Quarantine"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="ow-submit-bar">
                <span className="ow-meta">
                  Ending core Orion OS services fails verification. Check publishers &amp; CPU.
                </span>
                {isDone ? (
                  <span className="ow-paid-tag">
                    <CheckCircle2 size={14} /> Ticket Closed · Wire Queued
                  </span>
                ) : (
                  <button
                    type="button"
                    className="orion-btn orion-btn--primary"
                    onClick={() => {
                      const res = onVerifyProcessRepair(ticket.ticketId, quarantinedPids);
                      playOrionSfx(res.ok ? "confirm" : "error");
                      setFeedbackErr(!res.ok);
                      setFeedback(res.feedback);
                    }}
                  >
                    Run Clean Verification &amp; Close Ticket
                  </button>
                )}
              </div>
            </div>
          )}

          {ticket.kind === "data_entry" && ticket.receiptRows && (
            <div className="hd-audit">
              <div className="hd-audit-split">
                {/* Left: Scanned Paper Receipt */}
                <div className="hd-paper-receipt">
                  <div className="hd-paper-receipt__head">
                    <strong>SCANNED PAPER RECEIPT</strong>
                    <span>{ticket.receiptStoreName}</span>
                  </div>
                  <div className="hd-receipt-lines">
                    {ticket.receiptRows.map((row) => (
                      <div key={row.rowId} className="hd-receipt-line orion-num">
                        <span>{row.itemLabel}</span>
                        <span>
                          {row.receiptQty} × {fmtDollars(row.receiptUnitCents)} ={" "}
                          <strong>{fmtDollars(row.receiptQty * row.receiptUnitCents)}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="hd-receipt-total orion-num">
                    <span>VERIFIED RECEIPT TOTAL</span>
                    <strong>{fmtDollars(receiptTotalCents)}</strong>
                  </div>
                </div>

                {/* Right: Editable 2005 Spreadsheet */}
                <div className="hd-sheet-box">
                  <div className="hd-sheet-box__head">
                    <span>
                      <FileSpreadsheet size={14} /> Draft Ledger (Click Any Mistyped Row)
                    </span>
                    <span
                      className={`orion-num ${
                        diffCents === 0 ? "hd-diff--ok" : "hd-diff--bad"
                      }`}
                    >
                      {diffCents === 0
                        ? "Reconciled ($0.00 diff)"
                        : `Discrepancy: ${diffCents > 0 ? "+" : "-"}${fmtDollars(Math.abs(diffCents))}`}
                    </span>
                  </div>

                  <div className="hd-sheet-rows">
                    {ticket.receiptRows.map((row) => {
                      const chosen = row.fixOptions.find((f) => f.id === rowFixes[row.rowId]);
                      const curQty = chosen ? chosen.qty : row.draftQty;
                      const curUnit = chosen ? chosen.unitCents : row.draftUnitCents;
                      const curTotal = curQty * curUnit;
                      const matchesReceipt =
                        curQty === row.receiptQty && curUnit === row.receiptUnitCents;
                      const isEditing = editingRowId === row.rowId;

                      return (
                        <div key={row.rowId} className="hd-sheet-row-wrap">
                          <button
                            type="button"
                            disabled={isDone}
                            className={`hd-sheet-row ${
                              matchesReceipt
                                ? "hd-sheet-row--match"
                                : "hd-sheet-row--mismatch"
                            }`}
                            onClick={() => {
                              playOrionSfx("click");
                              setEditingRowId(isEditing ? null : row.rowId);
                            }}
                          >
                            <strong>{row.itemLabel}</strong>
                            <span className="orion-num">
                              {curQty} × {fmtDollars(curUnit)} = {fmtDollars(curTotal)}
                            </span>
                            <small>{matchesReceipt ? "Matches" : "Fix Row ▾"}</small>
                          </button>

                          {isEditing && !isDone && (
                            <div className="hd-fix-popover">
                              <span>Select verified entry from paper receipt:</span>
                              <div className="ow-btn-row">
                                {row.fixOptions.map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className={`ow-choice-btn ${
                                      rowFixes[row.rowId] === opt.id
                                        ? "ow-choice-btn--active"
                                        : ""
                                    }`}
                                    onClick={() => {
                                      playOrionSfx("click");
                                      setRowFixes((prev) => ({
                                        ...prev,
                                        [row.rowId]: opt.id,
                                      }));
                                      setEditingRowId(null);
                                    }}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="hd-sheet-total orion-num">
                    <span>SPREADSHEET TOTAL</span>
                    <strong>{fmtDollars(draftTotalCents)}</strong>
                  </div>
                </div>
              </div>

              <div className="ow-submit-bar">
                <span className="ow-meta">
                  Correct all mistyped rows so Spreadsheet Total matches Paper Receipt exactly.
                </span>
                {isDone ? (
                  <span className="ow-paid-tag">
                    <CheckCircle2 size={14} /> Audit Approved · Wire Queued
                  </span>
                ) : (
                  <button
                    type="button"
                    className="orion-btn orion-btn--primary"
                    onClick={() => {
                      const res = onVerifyDataAudit(ticket.ticketId, rowFixes);
                      playOrionSfx(res.ok ? "confirm" : "error");
                      setFeedbackErr(!res.ok);
                      setFeedback(res.feedback);
                    }}
                  >
                    Submit Reconciled Spreadsheet
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. BIDBAY 2005 LIVE AUCTIONS & PHYSICAL FLIP SHELF (embedded in bidbay.local)
 * ========================================================================== */

export interface BidBayThriftPanelProps {
  readonly currentDay: number;
  readonly alderBank: AlderBankState;
  readonly onlineWork: OnlineWorkState;
  readonly onOpenBank: () => void;
  readonly onWinAuction: (
    listing: BidBayThriftListing,
    winningBidCents: number,
  ) => { readonly ok: boolean; readonly message: string };
  readonly onSellItem: (flipId: string) => { readonly ok: boolean; readonly message: string };
}

export function BidBayThriftPanel({
  currentDay,
  alderBank,
  onlineWork,
  onOpenBank,
  onWinAuction,
  onSellItem,
}: BidBayThriftPanelProps) {
  const listings = getDailyBidBayListings(currentDay);
  const [activeAuction, setActiveAuction] = useState<{
    listing: BidBayThriftListing;
    round: number;
    currentBidCents: number;
    leader: "player" | "rival";
    ended: boolean;
    playerWon: boolean;
    log: readonly string[];
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeErr, setNoticeErr] = useState(false);

  const cardReady = alderBank.cardStatus === "active";

  const startAuction = (listing: BidBayThriftListing) => {
    playOrionSfx("click");
    setNotice(null);
    setActiveAuction({
      listing,
      round: 0,
      currentBidCents: listing.startingBidCents,
      leader: "rival",
      ended: false,
      playerWon: false,
      log: [
        `Auction opened at ${fmtDollars(listing.startingBidCents)}. Rival bidder @${listing.rivalHandle} is watching.`,
      ],
    });
  };

  const placeBid = (incrementCents: number) => {
    if (!activeAuction || activeAuction.ended) return;
    const proposed = activeAuction.currentBidCents + incrementCents;
    if (!cardReady) {
      playOrionSfx("error");
      setNoticeErr(true);
      setNotice("Activate your AlderBank Debit Card at alderbank.local before bidding.");
      return;
    }
    if (alderBank.availableBalanceCents < proposed) {
      playOrionSfx("error");
      setNoticeErr(true);
      setNotice(
        `Insufficient AlderBank balance (${fmtDollars(alderBank.availableBalanceCents)} cleared, bid requires ${fmtDollars(proposed)}). Deposit cash at the Alder Ave. ATM or wait for pending transfers.`,
      );
      return;
    }

    const step = resolveBidBayAuctionRound({
      listing: activeAuction.listing,
      currentRound: activeAuction.round,
      proposedBidCents: proposed,
    });
    playOrionSfx(step.playerWon ? "cash" : step.ended ? "error" : "click");

    setActiveAuction({
      listing: activeAuction.listing,
      round: step.round,
      currentBidCents: step.currentBidCents,
      leader: step.leader,
      ended: step.ended,
      playerWon: step.playerWon,
      log: [
        `You bid ${fmtDollars(proposed)}.`,
        step.logLine,
        ...activeAuction.log,
      ].slice(0, 5),
    });

    if (step.ended && step.playerWon) {
      const res = onWinAuction(activeAuction.listing, step.currentBidCents);
      setNoticeErr(!res.ok);
      setNotice(res.message);
    }
  };

  return (
    <section className="bb-thrift-panel">
      <div className="bb-thrift-head">
        <div>
          <h3>
            <Tag size={15} />
            <span>BidBay Live Secondhand Auctions &amp; Physical Reseller Desk</span>
          </h3>
          <p>
            Outbid rivals with your AlderBank Card → wait for courier drop-off at Cedarway Room
            206 Mailbox → clean &amp; photo physically at your Room 206 Desk Mat → resell for
            profit!
          </p>
        </div>
        <div className="bb-thrift-bank orion-num">
          <span>
            AlderBank Cleared:{" "}
            <strong>{fmtDollars(alderBank.availableBalanceCents)}</strong>
          </span>
          {!cardReady && (
            <button type="button" className="orion-btn" onClick={onOpenBank}>
              Issue / Activate Card
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className={`ow-banner ${noticeErr ? "ow-banner--err" : "ow-banner--ok"}`}>
          {noticeErr ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
          <span>{notice}</span>
        </div>
      )}

      {/* Active 3-Round Bidding War Box */}
      {activeAuction && (
        <div className="bb-auction-room">
          <div className="bb-auction-room__top">
            <div>
              <span className="bb-live-tag">
                LIVE AUCTION · ROUND {Math.min(3, activeAuction.round + 1)}/3
              </span>
              <h4>{activeAuction.listing.title}</h4>
              <small>
                Est. Restored Value: ~
                {fmtDollars(Math.round(activeAuction.listing.baseMarketValueCents * 1.26))} ·
                Rival: @{activeAuction.listing.rivalHandle}
              </small>
            </div>
            <div className="bb-current-bid orion-num">
              <small>CURRENT BID</small>
              <strong>{fmtDollars(activeAuction.currentBidCents)}</strong>
            </div>
          </div>

          <div className="bb-auction-log">
            {activeAuction.log.map((line, i) => (
              <div key={i} className="bb-auction-log__line">
                {line}
              </div>
            ))}
          </div>

          <div className="bb-auction-actions">
            {!activeAuction.ended ? (
              <>
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => placeBid(200)}
                >
                  Bid +$2.00 ({fmtDollars(activeAuction.currentBidCents + 200)})
                </button>
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => placeBid(500)}
                >
                  Snipe +$5.00 ({fmtDollars(activeAuction.currentBidCents + 500)})
                </button>
                <button
                  type="button"
                  className="orion-btn"
                  onClick={() => setActiveAuction(null)}
                >
                  Walk Away
                </button>
              </>
            ) : (
              <button
                type="button"
                className="orion-btn orion-btn--primary"
                onClick={() => setActiveAuction(null)}
              >
                Close Auction Window
              </button>
            )}
          </div>
        </div>
      )}

      {/* Daily Rotating Listings */}
      <div className="bb-listings-grid">
        {listings.map((item) => {
          const buyKey = `day_${currentDay}_${item.listingId}`;
          const alreadyWon = onlineWork.purchasedBidBayKeys.includes(buyKey);
          return (
            <div key={item.listingId} className="bb-listing-card">
              <div className="bb-listing-card__top">
                <strong>{item.title}</strong>
                <span className="orion-num bb-start-price">
                  Start {fmtDollars(item.startingBidCents)}
                </span>
              </div>
              <div className="bb-listing-card__meta">
                {item.category} · {item.condition} · Demand: {item.demandLabel}
              </div>
              <p className="bb-listing-card__notes">{item.notes}</p>
              <div className="bb-listing-card__foot">
                <span className="orion-num">
                  Est. Restored: ~{fmtDollars(Math.round(item.baseMarketValueCents * 1.26))}
                </span>
                {alreadyWon ? (
                  <span className="ow-paid-tag">Won Today</span>
                ) : (
                  <button
                    type="button"
                    className="orion-btn orion-btn--primary"
                    onClick={() => startAuction(item)}
                  >
                    <Gavel size={12} /> Enter Live Auction
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Physical Inventory & Delivery Status (Zero Magical PC Cleaning!) */}
      <div className="bb-shelf">
        <div className="ow-section-label">
          Your BidBay Reseller Shelf ({onlineWork.flipInventory.length} item(s))
        </div>
        {onlineWork.flipInventory.length === 0 ? (
          <p className="ow-empty">
            No won auctions in transit or on your desk yet. Win a live listing above to start
            flipping!
          </p>
        ) : (
          <div className="bb-shelf-list">
            {onlineWork.flipInventory.map((owned) => {
              const estSale = evaluateBidBayResaleValue(owned, currentDay);
              const estProfit = estSale - owned.boughtPriceCents;
              return (
                <div key={owned.flipId} className="bb-shelf-row">
                  <div>
                    <strong>{owned.title}</strong>
                    <div className="bb-shelf-row__meta orion-num">
                      <span>Paid {fmtDollars(owned.boughtPriceCents)}</span>
                      <span>·</span>
                      {owned.status === "in_transit" && (
                        <span className="bb-state--transit">
                          <Truck size={12} /> Courier in transit → Room 206 Mailbox
                        </span>
                      )}
                      {owned.status === "in_mailbox" && (
                        <span className="bb-state--mailbox">
                          <Package size={12} /> Delivered! Walk to Upper Landing Mailbox to collect
                        </span>
                      )}
                      {owned.status === "on_desk_raw" && (
                        <span className="bb-state--desk">
                          On Room 206 Desk (Uncleaned — use Desk Restoration Mat for +26%!)
                        </span>
                      )}
                      {owned.status === "restored_ready" && (
                        <span className="bb-state--ready">
                          <Sparkles size={12} /> Restored &amp; Photographed (+
                          {owned.restorationBonusPct}% Mint Bonus)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="bb-shelf-row__actions">
                    {(owned.status === "on_desk_raw" ||
                      owned.status === "restored_ready") && (
                      <button
                        type="button"
                        className="orion-btn orion-btn--primary"
                        onClick={() => {
                          const res = onSellItem(owned.flipId);
                          playOrionSfx(res.ok ? "cash" : "error");
                          setNoticeErr(!res.ok);
                          setNotice(res.message);
                        }}
                      >
                        List &amp; Sell ({fmtDollars(estSale)} /{" "}
                        {estProfit >= 0 ? "+" : ""}
                        {fmtDollars(estProfit)})
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. NIGHTBOARD MOD TRIAGE & ZINE REVIEW DESK (embedded in nightboard.local)
 * ========================================================================== */

export interface NightBoardWorkPanelProps {
  readonly onlineWork: OnlineWorkState;
  readonly cardActive: boolean;
  readonly onOpenBank: () => void;
  readonly onResolveModTicket: (
    modTicketId: string,
    action: "approve" | "move_board" | "lock_spam",
  ) => string;
  readonly onPublishReview: (params: {
    readonly reviewId: string;
    readonly headline: string;
    readonly craftScore: number;
    readonly vibeScore: number;
    readonly replayScore: number;
    readonly toneLabel: string;
    readonly highlightLabel: string;
  }) => string;
}

export function NightBoardWorkPanel({
  onlineWork,
  cardActive,
  onOpenBank,
  onResolveModTicket,
  onPublishReview,
}: NightBoardWorkPanelProps) {
  const [tab, setTab] = useState<"mod" | "reviews">("mod");
  const [selectedReviewId, setSelectedReviewId] = useState<string>(
    MEDIA_REVIEW_PROMPTS[0]!.reviewId,
  );
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [craftScore, setCraftScore] = useState(5);
  const [vibeScore, setVibeScore] = useState(4);
  const [replayScore, setReplayScore] = useState(4);
  const [toneLabel, setToneLabel] = useState("Rave");
  const [highlightLabel, setHighlightLabel] = useState("Atmospheric 2005 craft");
  const [notice, setNotice] = useState<string | null>(null);

  const openModTickets = NIGHTBOARD_MOD_TICKETS.filter(
    (t) => !onlineWork.resolvedModTicketIds.includes(t.modTicketId),
  );
  const activeReview =
    MEDIA_REVIEW_PROMPTS.find((r) => r.reviewId === selectedReviewId) ??
    MEDIA_REVIEW_PROMPTS[0]!;
  const reviewPublished = onlineWork.publishedReviews.some(
    (r) => r.reviewId === activeReview.reviewId,
  );
  const avgStars = Math.round((craftScore + vibeScore + replayScore) / 3);

  return (
    <section className="nb-work-panel">
      <div className="nb-work-head">
        <div>
          <h3>
            <ShieldCheck size={15} />
            <span>NightBoard Volunteer Mod Console &amp; Paid Zine Desk</span>
          </h3>
          <span className="ow-meta orion-num">
            Mod Rep: {onlineWork.moderatorReputation}/100 · Reviews Published:{" "}
            {onlineWork.publishedReviews.length}/{MEDIA_REVIEW_PROMPTS.length}
          </span>
        </div>
        <div className="nb-work-tabs">
          <button
            type="button"
            className={`ow-choice-btn ${tab === "mod" ? "ow-choice-btn--active" : ""}`}
            onClick={() => {
              playOrionSfx("click");
              setTab("mod");
            }}
          >
            Mod Queue ({openModTickets.length})
          </button>
          <button
            type="button"
            className={`ow-choice-btn ${tab === "reviews" ? "ow-choice-btn--active" : ""}`}
            onClick={() => {
              playOrionSfx("click");
              setTab("reviews");
            }}
          >
            <PenTool size={12} /> Zine Review Desk
          </button>
        </div>
      </div>

      {!cardActive && (
        <div className="ow-banner ow-banner--warn">
          <CreditCard size={14} />
          <span>Mod stipends &amp; Zine checks clear to your AlderBank Card once activated.</span>
          <button type="button" className="orion-btn" onClick={onOpenBank}>
            Open alderbank.local
          </button>
        </div>
      )}

      {notice && (
        <div className="ow-banner ow-banner--ok">
          <CheckCircle2 size={14} />
          <span>{notice}</span>
        </div>
      )}

      {tab === "mod" ? (
        openModTickets.length === 0 ? (
          <p className="ow-empty">
            All reported NightBoard threads have been triaged. Check back or switch to the Zine
            Review Desk!
          </p>
        ) : (
          <div className="nb-mod-list">
            {openModTickets.map((ticket) => (
              <article key={ticket.modTicketId} className="nb-mod-card">
                <div className="nb-mod-card__head">
                  <div>
                    <strong>{ticket.threadTitle}</strong>
                    <div className="ow-meta">
                      Board: {ticket.boardName} · @{ticket.authorHandle} · {ticket.accountMeta}
                    </div>
                  </div>
                  <span className="orion-num ow-pay-text">
                    Stipend {fmtDollars(ticket.rewardCents)}
                  </span>
                </div>

                <div className="nb-thread-posts">
                  {ticket.threadPosts.map((p, idx) => (
                    <div key={idx} className="nb-thread-post">
                      <strong>@{p.handle}:</strong> <span>{p.text}</span>
                    </div>
                  ))}
                </div>

                <div className="nb-rule-box">
                  <ShieldAlert size={13} />
                  <span>
                    <strong>Report:</strong> {ticket.reportReason} · <em>{ticket.ruleRef}</em>
                  </span>
                </div>

                <div className="ow-btn-row">
                  <button
                    type="button"
                    className="orion-btn"
                    onClick={() => {
                      playOrionSfx("confirm");
                      setNotice(onResolveModTicket(ticket.modTicketId, "approve"));
                    }}
                  >
                    Approve &amp; Dismiss Report
                  </button>
                  <button
                    type="button"
                    className="orion-btn"
                    onClick={() => {
                      playOrionSfx("confirm");
                      setNotice(onResolveModTicket(ticket.modTicketId, "move_board"));
                    }}
                  >
                    Move to Correct Sub-Board
                  </button>
                  <button
                    type="button"
                    className="orion-btn orion-btn--danger"
                    onClick={() => {
                      playOrionSfx("confirm");
                      setNotice(onResolveModTicket(ticket.modTicketId, "lock_spam"));
                    }}
                  >
                    Lock Spam &amp; Ban Bot
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="nb-review-grid">
          <aside className="nb-review-sidebar">
            {MEDIA_REVIEW_PROMPTS.map((prompt) => {
              const done = onlineWork.publishedReviews.some(
                (r) => r.reviewId === prompt.reviewId,
              );
              return (
                <button
                  key={prompt.reviewId}
                  type="button"
                  className={`ow-queue-item ${
                    activeReview.reviewId === prompt.reviewId ? "ow-queue-item--active" : ""
                  }`}
                  onClick={() => {
                    playOrionSfx("click");
                    setSelectedReviewId(prompt.reviewId);
                    setHeadlineIndex(0);
                  }}
                >
                  <div className="ow-queue-item__top">
                    <strong>{prompt.title}</strong>
                    <span className="orion-num ow-pay-text">
                      {fmtDollars(prompt.payCents)}
                    </span>
                  </div>
                  <div className="ow-queue-item__sub">
                    {prompt.mediaKind} · {prompt.yearLabel}
                    {done ? " · Published" : ""}
                  </div>
                </button>
              );
            })}
          </aside>

          <div className="nb-review-editor">
            <div className="nb-press-kit">
              <strong>Press-Kit Fact Sheet — {activeReview.title}</strong>
              <p>{activeReview.synopsis}</p>
              <ul>
                {activeReview.pressNotes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>

            <div className="ow-step-block">
              <div className="ow-step-title">1. Pick Zine Headline Hook</div>
              <div className="ow-stack">
                {activeReview.headlineHooks.map((hook, idx) => (
                  <button
                    key={hook}
                    type="button"
                    disabled={reviewPublished}
                    className={`ow-radio-row ${
                      headlineIndex === idx ? "ow-radio-row--active" : ""
                    }`}
                    onClick={() => {
                      playOrionSfx("click");
                      setHeadlineIndex(idx);
                    }}
                  >
                    <span>{headlineIndex === idx ? "●" : "○"}</span>
                    <span>&ldquo;{hook}&rdquo;</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="ow-step-block">
              <div className="ow-step-title">
                2. Score 3 Zine Axes (Composite: {avgStars}/5 Stars)
              </div>
              <div className="nb-score-sliders">
                {[
                  { label: "Craft / Sound", val: craftScore, set: setCraftScore },
                  { label: "Atmosphere", val: vibeScore, set: setVibeScore },
                  { label: "Replay Value", val: replayScore, set: setReplayScore },
                ].map((axis) => (
                  <div key={axis.label} className="nb-score-row">
                    <span>{axis.label}</span>
                    <div className="nb-star-btns">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={reviewPublished}
                          className={`nb-star-btn ${axis.val >= n ? "nb-star-btn--on" : ""}`}
                          onClick={() => {
                            playOrionSfx("click");
                            axis.set(n);
                          }}
                        >
                          <Star size={12} />
                        </button>
                      ))}
                    </div>
                    <strong className="orion-num">{axis.val}/5</strong>
                  </div>
                ))}
              </div>
            </div>

            <div className="nb-select-row">
              <label>
                Editorial Tone
                <select
                  value={toneLabel}
                  disabled={reviewPublished}
                  onChange={(e) => setToneLabel(e.target.value)}
                >
                  <option value="Rave">Rave</option>
                  <option value="Thoughtful">Thoughtful</option>
                  <option value="Critical">Critical</option>
                </select>
              </label>
              <label>
                Standout Element
                <select
                  value={highlightLabel}
                  disabled={reviewPublished}
                  onChange={(e) => setHighlightLabel(e.target.value)}
                >
                  <option value="Atmospheric 2005 craft">Atmospheric 2005 craft</option>
                  <option value="Unforgettable soundtrack">Unforgettable soundtrack</option>
                  <option value="Sharp small-town writing">Sharp small-town writing</option>
                </select>
              </label>
            </div>

            <div className="ow-submit-bar">
              <span className="ow-meta orion-num">
                Zine Check: {fmtDollars(activeReview.payCents)} → Pending AlderBank Deposit
              </span>
              {reviewPublished ? (
                <span className="ow-paid-tag">
                  <CheckCircle2 size={14} /> Published on NightBoard
                </span>
              ) : (
                <button
                  type="button"
                  className="orion-btn orion-btn--primary"
                  onClick={() => {
                    playOrionSfx("confirm");
                    const msg = onPublishReview({
                      reviewId: activeReview.reviewId,
                      headline: activeReview.headlineHooks[headlineIndex]!,
                      craftScore,
                      vibeScore,
                      replayScore,
                      toneLabel,
                      highlightLabel,
                    });
                    setNotice(msg);
                  }}
                >
                  Publish Review ({fmtDollars(activeReview.payCents)})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
