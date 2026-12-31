import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coffee,
  Receipt,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";

import type { ProjectedEmploymentJob } from "../../activities/employmentSystem";
import {
  generateShiftEncounterPlan,
  type CafeBaseId,
  type CafeFinishId,
  type CafeMilkId,
  type LibraryWingId,
  type ShiftBanterChoice,
  type ShiftCustomerEncounter,
} from "../../activities/shiftEncounterEngine";
import { playOrionSfx } from "../../desktop/ui/orionAudio";
import type { GameStudioBundle } from "../../studio/studioStore";
import { formatCurrencyCents } from "../../world/transit";
import { LayeredCharacterPuppet } from "../characters/LayeredCharacterPuppet";
import { SilhouetteCharacterArt } from "../characters/SilhouetteCharacterArt";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";

export interface InteractiveShiftCompletionPayload {
  readonly jobId: string;
  readonly accuracyPercent: number;
  readonly rawTipsCents: number;
  readonly extraStudyScore: number;
  readonly mainCastVisitorId: string | null;
  readonly mainCastAffinityDelta: number;
  readonly silhouetteIdsMet: readonly string[];
}

export interface InteractiveShiftStageProps {
  readonly job: ProjectedEmploymentJob;
  readonly dayNumber: number;
  readonly scenePhase: TimeOfDayPhase;
  readonly enableSpringBones: boolean;
  readonly reducedMotion: boolean;
  readonly studioBundle?: GameStudioBundle;
  readonly onCompleteShift: (payload: InteractiveShiftCompletionPayload) => void;
  readonly onCancelShift: () => void;
}

type ShiftStagePhase = "briefing" | "task" | "banter" | "reaction" | "summary";

interface CustomerOutcomeLog {
  readonly name: string;
  readonly actorKind: "main_cast" | "silhouette_regular";
  readonly perfect: boolean;
  readonly tipsCents: number;
  readonly studyBonus: number;
  readonly affinityBonus: number;
}

const CAFE_BASES: readonly { readonly id: CafeBaseId; readonly label: string }[] = [
  { id: "espresso", label: "Espresso" },
  { id: "cardamom_tea", label: "Cardamom Tea" },
  { id: "matcha", label: "Matcha" },
];

const CAFE_MILKS: readonly { readonly id: CafeMilkId; readonly label: string }[] = [
  { id: "steamed_milk", label: "Steamed Milk" },
  { id: "oat_milk", label: "Oat Milk" },
  { id: "honey_water", label: "Warm Honey" },
];

const CAFE_FINISHES: readonly { readonly id: CafeFinishId; readonly label: string }[] = [
  { id: "cinnamon", label: "Cinnamon Dust" },
  { id: "vanilla", label: "Vanilla Syrup" },
  { id: "warm_cookie", label: "Warm Cookie" },
];

const LIBRARY_WINGS: readonly { readonly id: LibraryWingId; readonly label: string }[] = [
  { id: "literature", label: "Literature (800s)" },
  { id: "science", label: "Science (500–600s)" },
  { id: "local_history", label: "Local History (979)" },
  { id: "reference", label: "Reference (REF)" },
];

export function InteractiveShiftStage({
  job,
  dayNumber,
  scenePhase,
  enableSpringBones,
  reducedMotion,
  studioBundle,
  onCompleteShift,
  onCancelShift,
}: InteractiveShiftStageProps) {
  const plan = useMemo(
    () =>
      generateShiftEncounterPlan({
        jobId: job.jobId,
        miniGameKind: job.miniGameKind,
        dayNumber,
        shiftNumber: job.shiftsCompleted + 1,
      }),
    [job.jobId, job.miniGameKind, dayNumber, job.shiftsCompleted],
  );

  const [phase, setPhase] = useState<ShiftStagePhase>("briefing");
  const [customerIdx, setCustomerIdx] = useState<0 | 1 | 2>(0);
  const [logs, setLogs] = useState<readonly CustomerOutcomeLog[]>([]);

  // Café state
  const [cafeBase, setCafeBase] = useState<CafeBaseId>("espresso");
  const [cafeMilk, setCafeMilk] = useState<CafeMilkId>("steamed_milk");
  const [cafeFinish, setCafeFinish] = useState<CafeFinishId>("cinnamon");

  // Market state
  const [selectedChangeCents, setSelectedChangeCents] = useState<number | null>(null);

  // Library state
  const [bookAssignments, setBookAssignments] = useState<
    readonly [LibraryWingId | null, LibraryWingId | null, LibraryWingId | null]
  >([null, null, null]);

  // Step feedback
  const [lastTaskCorrect, setLastTaskCorrect] = useState<boolean>(true);
  const [lastTaskNote, setLastTaskNote] = useState<string>("");
  const [lastReactionLine, setLastReactionLine] = useState<string>("");
  const [pendingCustomerTip, setPendingCustomerTip] = useState<number>(0);

  const currentEncounter: ShiftCustomerEncounter = plan.encounters[customerIdx];

  const resetInputsForCustomer = () => {
    setCafeBase("espresso");
    setCafeMilk("steamed_milk");
    setCafeFinish("cinnamon");
    setSelectedChangeCents(null);
    setBookAssignments([null, null, null]);
  };

  const handleSubmitTask = () => {
    const ch = currentEncounter.challenge;
    let isPerfect: boolean;
    let note: string;

    if (ch.kind === "cafe_barista") {
      const matches =
        (cafeBase === ch.targetBase ? 1 : 0) +
        (cafeMilk === ch.targetMilk ? 1 : 0) +
        (cafeFinish === ch.targetFinish ? 1 : 0);
      isPerfect = matches === 3;
      note = isPerfect
        ? "Perfect pour! Exactly what they ordered."
        : `Close pour (${matches}/3 matched — wanted ${ch.orderHint}).`;
    } else if (ch.kind === "market_register") {
      if (selectedChangeCents === null) {
        return;
      }
      isPerfect = selectedChangeCents === ch.expectedChangeCents;
      note = isPerfect
        ? `Exact change (${formatCurrencyCents(ch.expectedChangeCents)}) counted cleanly!`
        : `Register check: exact change was ${formatCurrencyCents(ch.expectedChangeCents)}.`;
    } else {
      if (bookAssignments.some((b) => b === null)) {
        return;
      }
      const correctCount = ch.books.filter(
        (b, i) => bookAssignments[i] === b.targetWing,
      ).length;
      isPerfect = correctCount === 3;
      note = isPerfect
        ? "All 3 books shelved in exact Dewey wings (+2 Study bonus!)."
        : `Shelved ${correctCount}/3 accurately — Ms. Holloway tidied the rest.`;
    }

    playOrionSfx(isPerfect ? "confirm" : "click");
    setLastTaskCorrect(isPerfect);
    setLastTaskNote(note);
    setPendingCustomerTip(
      isPerfect
        ? currentEncounter.baseTipCents
        : Math.round(currentEncounter.baseTipCents * 0.4),
    );
    setPhase("banter");
  };

  const handlePickBanter = (choice: ShiftBanterChoice) => {
    playOrionSfx("confirm");
    const extraTaskStudy =
      currentEncounter.challenge.kind === "library_dewey" && lastTaskCorrect
        ? 2
        : 0;
    const entry: CustomerOutcomeLog = {
      name: currentEncounter.displayName,
      actorKind: currentEncounter.actorKind,
      perfect: lastTaskCorrect,
      tipsCents: pendingCustomerTip + choice.tipBonusCents,
      studyBonus: choice.studyBonus + extraTaskStudy,
      affinityBonus:
        currentEncounter.actorKind === "main_cast"
          ? choice.affinityBonus + (lastTaskCorrect ? 2 : 0)
          : 0,
    };

    setLogs((prev) => [...prev, entry]);
    setLastReactionLine(choice.response);
    setPhase("reaction");
  };

  const handleNextCustomer = () => {
    playOrionSfx("click");
    if (customerIdx < 2) {
      setCustomerIdx((customerIdx + 1) as 0 | 1 | 2);
      resetInputsForCustomer();
      setPhase("task");
    } else {
      setPhase("summary");
    }
  };

  const totalPerfect = logs.filter((l) => l.perfect).length;
  const accuracyPercent = Math.round((totalPerfect / 3) * 100);
  const totalRawTips = logs.reduce((acc, l) => acc + l.tipsCents, 0);
  const totalStudyBonus = logs.reduce((acc, l) => acc + l.studyBonus, 0);
  const mainCastAffinity = logs.reduce((acc, l) => acc + l.affinityBonus, 0);
  const silhouetteIdsMet = plan.encounters
    .filter((e) => e.actorKind === "silhouette_regular")
    .map((e) => e.actorId);

  const WorkplaceIcon =
    job.miniGameKind === "cafe_barista"
      ? Coffee
      : job.miniGameKind === "market_register"
        ? ShoppingBag
        : BookOpen;

  return (
    <div
      className="shift-stage"
      role="dialog"
      aria-modal="true"
      aria-label={`${job.workplaceName} interactive shift`}
    >
      {/* Top unobtrusive shift HUD */}
      <header className="shift-topbar">
        <div className="shift-topbar-left">
          <span className="shift-topbar-icon">
            <WorkplaceIcon size={18} aria-hidden="true" />
          </span>
          <span className="shift-topbar-title">{job.workplaceName}</span>
          <span className="shift-topbar-sub">
            · Tier {job.tier} {job.tierTitle}
          </span>
        </div>

        <div className="shift-topbar-metrics">
          <span>
            Customer {phase === "summary" ? "3/3" : `${customerIdx + 1}/3`}
          </span>
          <span className="shift-sep" aria-hidden="true">·</span>
          <span>Tips {formatCurrencyCents(totalRawTips)}</span>
          <span className="shift-sep" aria-hidden="true">·</span>
          <span>Base {formatCurrencyCents(job.effectivePayCents)}</span>
        </div>

        {phase !== "summary" && (
          <button
            type="button"
            onClick={onCancelShift}
            className="shift-close-btn"
            aria-label="Leave shift early"
          >
            <X size={16} />
          </button>
        )}
      </header>

      {/* Center Stage: Briefing / Counter Character / Paystub Summary */}
      <main className="shift-main">
        {phase === "briefing" && (
          <div className="shift-briefing-card">
            <div className="shift-briefing-kicker">
              Supervisor {job.managerName} · {job.durationMinutes}m Shift
            </div>
            <h2 className="shift-briefing-title">Ready Behind the Counter?</h2>
            <p className="shift-briefing-copy">
              Serve 3 Alderbrook customers cleanly to maximize your tips, Boss
              Reputation, and promotion progress. Keep an eye out — friends from
              town often drop by mid-shift.
            </p>
            <div className="shift-briefing-foot">
              <span className="shift-briefing-stats">
                Shift Pay: <strong>{formatCurrencyCents(job.effectivePayCents)}</strong>{" "}
                · Cost: <strong>{job.energyCost} Energy</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  playOrionSfx("confirm");
                  setPhase("task");
                }}
                className="shift-primary-btn"
              >
                <span>Open Counter</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>
        )}

        {(phase === "task" || phase === "banter" || phase === "reaction") && (
          <div className="shift-counter-grid">
            {/* Left: Expressive Character across the counter */}
            <div className="shift-actor-col">
              <div className="shift-actor-stage">
                {currentEncounter.actorKind === "main_cast" ? (
                  <div className="shift-actor-puppet">
                    <LayeredCharacterPuppet
                      npcId={currentEncounter.actorId}
                      displayName={currentEncounter.displayName}
                      expression={currentEncounter.expression}
                      speaking={phase === "task" || phase === "reaction"}
                      active={true}
                      scenePhase={scenePhase}
                      springBonesEnabled={enableSpringBones}
                      reducedMotion={reducedMotion}
                      studioBundle={studioBundle}
                    />
                  </div>
                ) : (
                  <SilhouetteCharacterArt
                    preset={currentEncounter.visualPreset ?? "flat_cap_satchel"}
                    rimAccentHex={currentEncounter.rimAccentHex ?? "#d99a54"}
                    scenePhase={scenePhase}
                    size="counter"
                    className="shift-actor-silhouette"
                  />
                )}
              </div>

              {/* VN Speech Plate */}
              <div className="shift-speech-plate">
                <div className="shift-speech-head">
                  <span className="shift-speech-name">
                    {currentEncounter.displayName}
                  </span>
                  <span className="shift-speech-role">
                    {currentEncounter.actorKind === "main_cast"
                      ? `Friend Drop-In · ${currentEncounter.roleLabel}`
                      : currentEncounter.roleLabel}
                  </span>
                </div>
                <p className="shift-speech-line">
                  &ldquo;
                  {phase === "reaction"
                    ? lastReactionLine
                    : currentEncounter.openingLine}
                  &rdquo;
                </p>
              </div>
            </div>

            {/* Right: Tactile Mini-Game / Banter Panel */}
            <div className="shift-task-panel">
              {phase === "task" && currentEncounter.challenge.kind === "cafe_barista" && (
                <div className="shift-task-body">
                  <div className="shift-task-head">
                    <h3>Build Counter Drink</h3>
                    <span>Match the spoken order</span>
                  </div>

                  <div className="shift-option-group">
                    <div className="shift-option-label">1. Base</div>
                    <div className="shift-option-grid shift-option-grid--3">
                      {CAFE_BASES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playOrionSfx("click");
                            setCafeBase(opt.id);
                          }}
                          className={`shift-choice-tile${
                            cafeBase === opt.id ? " is-selected" : ""
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="shift-option-group">
                    <div className="shift-option-label">2. Pour / Steamer</div>
                    <div className="shift-option-grid shift-option-grid--3">
                      {CAFE_MILKS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playOrionSfx("click");
                            setCafeMilk(opt.id);
                          }}
                          className={`shift-choice-tile${
                            cafeMilk === opt.id ? " is-selected" : ""
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="shift-option-group">
                    <div className="shift-option-label">3. Finish / Side</div>
                    <div className="shift-option-grid shift-option-grid--3">
                      {CAFE_FINISHES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playOrionSfx("click");
                            setCafeFinish(opt.id);
                          }}
                          className={`shift-choice-tile${
                            cafeFinish === opt.id ? " is-selected" : ""
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmitTask}
                    className="shift-primary-btn shift-primary-btn--full"
                  >
                    <Coffee size={15} />
                    <span>Serve Drink Across Counter</span>
                  </button>
                </div>
              )}

              {phase === "task" && currentEncounter.challenge.kind === "market_register" && (
                <div className="shift-task-body">
                  <div className="shift-task-head">
                    <h3>Cedar Market Cash Register</h3>
                    <span className="shift-num">
                      Tendered {formatCurrencyCents(currentEncounter.challenge.tenderedCents)}
                    </span>
                  </div>

                  <div className="shift-receipt-box">
                    {currentEncounter.challenge.items.map((item) => (
                      <div key={item.label} className="shift-receipt-row">
                        <span>{item.label}</span>
                        <span>{formatCurrencyCents(item.priceCents)}</span>
                      </div>
                    ))}
                    <div className="shift-receipt-row shift-receipt-row--total">
                      <span>Basket Subtotal</span>
                      <span>
                        {formatCurrencyCents(currentEncounter.challenge.subtotalCents)}
                      </span>
                    </div>
                    <div className="shift-receipt-row shift-receipt-row--tendered">
                      <span>Customer Handed</span>
                      <span>
                        {formatCurrencyCents(currentEncounter.challenge.tenderedCents)}
                      </span>
                    </div>
                  </div>

                  <div className="shift-option-group">
                    <div className="shift-option-label">
                      Select Exact Change to Return
                    </div>
                    <div className="shift-option-grid shift-option-grid--4">
                      {currentEncounter.challenge.changeOptionsCents.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            playOrionSfx("click");
                            setSelectedChangeCents(amt);
                          }}
                          className={`shift-choice-tile shift-choice-tile--num${
                            selectedChangeCents === amt ? " is-selected" : ""
                          }`}
                        >
                          {formatCurrencyCents(amt)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={selectedChangeCents === null}
                    onClick={handleSubmitTask}
                    className="shift-primary-btn shift-primary-btn--full"
                  >
                    <Receipt size={15} />
                    <span>Ring Up &amp; Hand Change</span>
                  </button>
                </div>
              )}

              {phase === "task" && currentEncounter.challenge.kind === "library_dewey" && (
                <div className="shift-task-body">
                  <div className="shift-task-head">
                    <h3>Ridge Library Book Return Cart</h3>
                    <span>Assign each book to its shelf wing</span>
                  </div>

                  <div className="shift-book-list">
                    {currentEncounter.challenge.books.map((book, idx) => (
                      <div key={book.title} className="shift-book-card">
                        <div className="shift-book-head">
                          <span className="shift-book-title">{book.title}</span>
                          <span className="shift-book-call">{book.callTag}</span>
                        </div>
                        <div className="shift-option-grid shift-option-grid--4">
                          {LIBRARY_WINGS.map((wing) => {
                            const selected = bookAssignments[idx] === wing.id;
                            return (
                              <button
                                key={wing.id}
                                type="button"
                                onClick={() => {
                                  playOrionSfx("click");
                                  setBookAssignments((prev) => {
                                    const next = [...prev] as [
                                      LibraryWingId | null,
                                      LibraryWingId | null,
                                      LibraryWingId | null,
                                    ];
                                    next[idx] = wing.id;
                                    return next;
                                  });
                                }}
                                className={`shift-choice-tile shift-choice-tile--sm${
                                  selected ? " is-selected" : ""
                                }`}
                              >
                                {wing.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={bookAssignments.some((b) => b === null)}
                    onClick={handleSubmitTask}
                    className="shift-primary-btn shift-primary-btn--full"
                  >
                    <BookOpen size={15} />
                    <span>Shelve Returned Books</span>
                  </button>
                </div>
              )}

              {phase === "banter" && (
                <div className="shift-task-body">
                  <div
                    className={`shift-task-feedback${
                      lastTaskCorrect ? " is-good" : " is-warn"
                    }`}
                  >
                    <CheckCircle2 size={16} />
                    <span>{lastTaskNote}</span>
                  </div>
                  <p className="shift-banter-prompt">
                    Say something before {currentEncounter.displayName} heads out:
                  </p>
                  <div className="shift-banter-list">
                    {currentEncounter.banterChoices.map((choice) => (
                      <button
                        key={choice.label}
                        type="button"
                        onClick={() => handlePickBanter(choice)}
                        className="shift-banter-btn"
                      >
                        <span>&ldquo;{choice.label}&rdquo;</span>
                        <ArrowRight size={15} className="shift-banter-arrow" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {phase === "reaction" && (
                <div className="shift-task-body">
                  <div className="shift-reaction-strip">
                    <Sparkles size={15} />
                    <span>
                      Customer {customerIdx + 1} complete · Tip earned:{" "}
                      <strong>
                        {formatCurrencyCents(logs[logs.length - 1]?.tipsCents ?? 0)}
                      </strong>
                      {(logs[logs.length - 1]?.affinityBonus ?? 0) > 0
                        ? ` · +${logs[logs.length - 1]!.affinityBonus} Affinity`
                        : ""}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleNextCustomer}
                    className="shift-primary-btn shift-primary-btn--full"
                  >
                    <span>
                      {customerIdx < 2
                        ? `Call Next Customer (${customerIdx + 2}/3)`
                        : "Review Shift Paystub"}
                    </span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {phase === "summary" && (
          <div className="shift-paystub-card">
            <div className="shift-paystub-head">
              <div>
                <div className="shift-paystub-kicker">ALDERBROOK PAYSTUB · 2005</div>
                <h2 className="shift-paystub-title">{job.workplaceName}</h2>
              </div>
              <Receipt size={24} className="shift-paystub-icon" />
            </div>

            <div className="shift-paystub-rows">
              <div className="shift-paystub-row">
                <span>Counter Accuracy</span>
                <strong>
                  {totalPerfect}/3 ({accuracyPercent}%)
                </strong>
              </div>
              <div className="shift-paystub-row">
                <span>Base Shift Wage (Tier {job.tier})</span>
                <span>{formatCurrencyCents(job.effectivePayCents)}</span>
              </div>
              <div className="shift-paystub-row shift-paystub-row--tips">
                <span>Customer Tips Earned</span>
                <span>+{formatCurrencyCents(totalRawTips)}</span>
              </div>
              {totalStudyBonus > 0 && (
                <div className="shift-paystub-row shift-paystub-row--study">
                  <span>Academic Study Gain</span>
                  <span>+{totalStudyBonus} Study Score</span>
                </div>
              )}
              {mainCastAffinity > 0 && (
                <div className="shift-paystub-row shift-paystub-row--bond">
                  <span>Friend Drop-In Bond</span>
                  <span>+{mainCastAffinity} Affinity</span>
                </div>
              )}
            </div>

            <div className="shift-paystub-log">
              {logs.map((entry, i) => (
                <div key={`${entry.name}_${i}`} className="shift-paystub-log-row">
                  <span>
                    {i + 1}. {entry.name}{" "}
                    {entry.actorKind === "main_cast" ? "(Friend)" : "(Regular)"}
                  </span>
                  <span>
                    {entry.perfect ? "Spot-on" : "Completed"} ·{" "}
                    {formatCurrencyCents(entry.tipsCents)}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                playOrionSfx("confirm");
                onCompleteShift({
                  jobId: job.jobId,
                  accuracyPercent,
                  rawTipsCents: totalRawTips,
                  extraStudyScore: totalStudyBonus,
                  mainCastVisitorId: plan.mainCastVisitorId,
                  mainCastAffinityDelta: mainCastAffinity,
                  silhouetteIdsMet,
                });
              }}
              className="shift-primary-btn shift-primary-btn--full"
            >
              <CheckCircle2 size={16} />
              <span>Collect Pay &amp; Clock Out</span>
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
