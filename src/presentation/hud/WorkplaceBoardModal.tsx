import { useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
  GraduationCap,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";

import type { ProjectedEmploymentJob } from "../../activities/employmentSystem";
import { playOrionSfx } from "../../desktop/ui/orionAudio";
import { WEEKDAYS, type Weekday } from "../../simulation/clock/worldClock";
import { formatCurrencyCents } from "../../world/transit";

export interface WorkplaceBoardModalProps {
  readonly activePlaceId: string | null;
  readonly jobs: readonly ProjectedEmploymentJob[];
  readonly currentWeekday: Weekday;
  readonly daysUntilExam: number;
  readonly nextExamKind: "midterm" | "major";
  readonly energy: number;
  readonly lastNotice: string | null;
  readonly onApplyForJob: (jobId: string, scheduledDays: readonly Weekday[]) => void;
  readonly onRequestExamPass: (jobId: string) => void;
  readonly onStartInteractiveShift: (job: ProjectedEmploymentJob) => void;
  readonly onStartQuickShift: (job: ProjectedEmploymentJob) => void;
  readonly onClose: () => void;
}

function getWorkplaceIcon(kind: ProjectedEmploymentJob["miniGameKind"]) {
  if (kind === "cafe_barista") return Coffee;
  if (kind === "library_dewey") return BookOpen;
  return ShoppingBag;
}

export function WorkplaceBoardModal({
  activePlaceId,
  jobs,
  currentWeekday,
  daysUntilExam,
  nextExamKind,
  energy,
  lastNotice,
  onApplyForJob,
  onRequestExamPass,
  onStartInteractiveShift,
  onStartQuickShift,
  onClose,
}: WorkplaceBoardModalProps) {
  const initialJob = useMemo(
    () => jobs.find((j) => j.placeId === activePlaceId) ?? jobs[0] ?? null,
    [jobs, activePlaceId],
  );
  const [selectedJobId, setSelectedJobId] = useState<string>(
    initialJob?.jobId ?? "job_starlight_cafe_evening",
  );
  const [draftDaysByJob, setDraftDaysByJob] = useState<
    Record<string, readonly Weekday[]>
  >({});

  const selectedJob =
    jobs.find((j) => j.jobId === selectedJobId) ?? jobs[0] ?? null;
  if (!selectedJob) return null;

  const isPhysicallyHere = activePlaceId === selectedJob.placeId;
  const activeDraftDays =
    draftDaysByJob[selectedJob.jobId] ??
    (selectedJob.scheduledDays.length > 0
      ? selectedJob.scheduledDays
      : selectedJob.availableDays.slice(0, selectedJob.minWeeklyDays));

  const toggleDraftDay = (day: Weekday) => {
    playOrionSfx("click");
    const has = activeDraftDays.includes(day);
    let next: Weekday[];
    if (has) {
      next = activeDraftDays.filter((d) => d !== day);
    } else if (activeDraftDays.length >= selectedJob.maxWeeklyDays) {
      next = [...activeDraftDays.slice(1), day];
    } else {
      next = [...activeDraftDays, day];
    }
    const ordered = WEEKDAYS.filter((d) => next.includes(d));
    setDraftDaysByJob((prev) => ({
      ...prev,
      [selectedJob.jobId]: ordered,
    }));
  };

  const dayCountValid =
    activeDraftDays.length >= selectedJob.minWeeklyDays &&
    activeDraftDays.length <= selectedJob.maxWeeklyDays;

  const Icon = getWorkplaceIcon(selectedJob.miniGameKind);

  return (
    <div
      className="wb-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Alderbrook Part-Time Employment and Weekly Rota"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wb-shell">
        <header className="wb-header">
          <div className="wb-header__title">
            <div className="wb-header__icon">
              <Briefcase size={18} />
            </div>
            <div>
              <h2>Part-Time Work &amp; Weekly Rota</h2>
              <p>
                {currentWeekday} ·{" "}
                {nextExamKind === "major" ? "Major Exam" : "Midterm"} in{" "}
                {daysUntilExam}d · Energy {energy}/100
              </p>
            </div>
          </div>
          <button
            type="button"
            className="wb-close-btn"
            onClick={onClose}
            aria-label="Close employment board"
          >
            <X size={16} />
            <span>Close</span>
          </button>
        </header>

        <nav className="wb-tabs" aria-label="Alderbrook Workplaces">
          {jobs.map((job) => {
            const TabIcon = getWorkplaceIcon(job.miniGameKind);
            const isHere = activePlaceId === job.placeId;
            const isSelected = job.jobId === selectedJob.jobId;
            return (
              <button
                key={job.jobId}
                type="button"
                className={`wb-tab ${isSelected ? "wb-tab--active" : ""}`}
                onClick={() => {
                  playOrionSfx("click");
                  setSelectedJobId(job.jobId);
                }}
              >
                <div className="wb-tab__top">
                  <TabIcon size={15} />
                  <strong>{job.workplaceName}</strong>
                </div>
                <div className="wb-tab__meta">
                  <span>
                    {job.hired ? `Tier ${job.tier} · ${job.tierTitle}` : "Hiring"}
                  </span>
                  <span>·</span>
                  <span>{isHere ? "Here Now" : "Walk There"}</span>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="wb-body">
          {lastNotice && <div className="wb-notice">{lastNotice}</div>}

          <div className="wb-hero">
            <div className="wb-hero__info">
              <div className="wb-hero__heading">
                <Icon size={18} />
                <h3>{selectedJob.roleTitle}</h3>
              </div>
              <p className="wb-hero__meta">
                Supervisor: {selectedJob.managerName} · {selectedJob.schoolHarmonyLabel}
              </p>
              <p className="wb-hero__perk">
                <Sparkles size={13} />
                <span>{selectedJob.perkSummary}</span>
              </p>
            </div>
            <div className="wb-hero__pay orion-num">
              <small>SHIFT BASE PAY</small>
              <strong>{formatCurrencyCents(selectedJob.effectivePayCents)}</strong>
              <span>
                {selectedJob.durationMinutes}m · -{selectedJob.energyCost} Energy · +Tips
              </span>
            </div>
          </div>

          <div className="wb-stats-grid">
            <div className="wb-stat-box">
              <div className="wb-stat-box__label">
                <Award size={14} />
                <span>Career Tier</span>
              </div>
              <strong className="wb-stat-box__val">
                Tier {selectedJob.tier}/3 — {selectedJob.tierTitle}
              </strong>
              <small>
                {selectedJob.nextTierTitle
                  ? `Next: ${selectedJob.nextTierTitle} (${selectedJob.shiftsToNextTier} shifts · ${selectedJob.repToNextTier} Rep needed)`
                  : "Maximum senior pay & tip multiplier unlocked"}
              </small>
            </div>

            <div className="wb-stat-box">
              <div className="wb-stat-box__label">
                <ShieldCheck size={14} />
                <span>Boss Reputation ({selectedJob.managerName})</span>
              </div>
              <div className="wb-rep-row">
                <strong className="wb-stat-box__val orion-num">
                  {selectedJob.bossReputation}/100
                </strong>
                <span className="orion-num">
                  Streak {selectedJob.onTimeStreak} · {selectedJob.shiftsCompleted} shifts
                </span>
              </div>
              <div className="wb-progress-track">
                <div
                  className="wb-progress-fill"
                  style={{ width: `${selectedJob.bossReputation}%` }}
                />
              </div>
            </div>
          </div>

          <section className="wb-rota-box">
            <div className="wb-rota-box__head">
              <div>
                <h4>
                  <Calendar size={14} />
                  <span>
                    {selectedJob.hired
                      ? "Weekly Shift Schedule (Rota)"
                      : `Choose Your Weekly Shift Days (${selectedJob.minWeeklyDays}–${selectedJob.maxWeeklyDays} days)`}
                  </span>
                </h4>
                <p>
                  Shift Window: {selectedJob.shiftWindowLabel} · Schedule avoids school clashes.
                </p>
              </div>
              <span className="wb-status-note">{selectedJob.statusNote}</span>
            </div>

            <div className="wb-day-grid">
              {WEEKDAYS.map((day) => {
                const offered = selectedJob.availableDays.includes(day);
                const selected = activeDraftDays.includes(day);
                const isToday = day === currentWeekday;
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={!offered}
                    className={`wb-day-btn ${
                      !offered
                        ? "wb-day-btn--off"
                        : selected
                          ? "wb-day-btn--selected"
                          : ""
                    } ${isToday ? "wb-day-btn--today" : ""}`}
                    onClick={() => offered && toggleDraftDay(day)}
                  >
                    <strong>{day.slice(0, 3)}</strong>
                    <span>{!offered ? "Closed" : selected ? "Shift" : "Off"}</span>
                  </button>
                );
              })}
            </div>

            <div className="wb-exam-row">
              <div className="wb-exam-row__text">
                <GraduationCap size={16} />
                <div>
                  <strong>Exam Study Pass (School Harmony)</strong>
                  <span>
                    {daysUntilExam <= 2
                      ? `Exam is in ${daysUntilExam}d — request an excused shift pass with zero Boss Rep loss.`
                      : `Unlocks within 2 days of your upcoming ${nextExamKind} exam (currently ${daysUntilExam}d away).`}
                  </span>
                </div>
              </div>
              {selectedJob.isExamPassActiveToday ? (
                <span className="wb-pass-active">
                  <CheckCircle2 size={14} /> Excused Today
                </span>
              ) : (
                <button
                  type="button"
                  className="wb-btn wb-btn--subtle"
                  disabled={!selectedJob.canRequestExamPass}
                  onClick={() => {
                    playOrionSfx("confirm");
                    onRequestExamPass(selectedJob.jobId);
                  }}
                >
                  Request Exam Pass
                </button>
              )}
            </div>
          </section>

          <footer className="wb-footer">
            {!isPhysicallyHere ? (
              <div className="wb-proximity-lock">
                <MapPin size={16} />
                <span>
                  Physical Proximity Required — Visit{" "}
                  <strong>{selectedJob.workplaceName}</strong> in person to apply,
                  update your weekly rota, or clock in for a shift.
                </span>
              </div>
            ) : selectedJob.hired ? (
              <div className="wb-actions-row">
                <button
                  type="button"
                  className="wb-btn wb-btn--primary"
                  disabled={!selectedJob.canClockInNow}
                  onClick={() => {
                    playOrionSfx("confirm");
                    onStartInteractiveShift(selectedJob);
                  }}
                >
                  <Clock size={15} />
                  <span>
                    {selectedJob.canClockInNow
                      ? "Clock In — Interactive 3-Customer Shift"
                      : selectedJob.statusNote}
                  </span>
                </button>

                {selectedJob.quickShiftUnlocked && (
                  <button
                    type="button"
                    className="wb-btn wb-btn--subtle"
                    disabled={!selectedJob.canClockInNow}
                    onClick={() => {
                      playOrionSfx("click");
                      onStartQuickShift(selectedJob);
                    }}
                  >
                    <FastForward size={15} />
                    <span>Quick Auto-Shift (Tier {selectedJob.tier})</span>
                  </button>
                )}

                <button
                  type="button"
                  className="wb-btn wb-btn--ghost"
                  disabled={!dayCountValid}
                  onClick={() => {
                    playOrionSfx("click");
                    onApplyForJob(selectedJob.jobId, activeDraftDays);
                  }}
                >
                  Save Weekly Rota
                </button>
              </div>
            ) : (
              <div className="wb-actions-row">
                <button
                  type="button"
                  className="wb-btn wb-btn--primary"
                  disabled={!dayCountValid}
                  onClick={() => {
                    playOrionSfx("confirm");
                    onApplyForJob(selectedJob.jobId, activeDraftDays);
                  }}
                >
                  <Briefcase size={15} />
                  <span>
                    Apply In Person with {selectedJob.managerName} ({activeDraftDays.length}{" "}
                    days/wk)
                  </span>
                </button>
              </div>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
