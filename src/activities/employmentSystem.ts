import {
  WEEKDAYS,
  getClockParts,
  type Weekday,
} from "../simulation/clock/worldClock";
import { formatMinuteOfDay } from "../world/schedule";
import { formatCurrencyCents } from "../world/transit";
import { buildJobDayKey } from "./activitySystem";
import type { ActivityCatalog, JobShiftDefinition } from "./contracts";
import { INITIAL_ACTIVITY_CATALOG } from "./initialActivityCatalog";

export type WorkplaceMiniGameKind =
  | "cafe_barista"
  | "market_register"
  | "library_dewey";

export type CareerTierLevel = 1 | 2 | 3;

export interface CareerTierSpec {
  readonly tier: CareerTierLevel;
  readonly title: string;
  readonly payMultiplier: number;
  readonly tipMultiplier: number;
  readonly requiredShifts: number;
  readonly requiredBossReputation: number;
  readonly quickShiftUnlocked: boolean;
}

export interface WorkplaceRoleMeta {
  readonly jobId: string;
  readonly placeId: string;
  readonly workplaceName: string;
  readonly roleTitle: string;
  readonly managerName: string;
  readonly managerNpcId: string | null;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly schoolHarmonyLabel: string;
  readonly perkSummary: string;
  readonly minWeeklyDays: number;
  readonly maxWeeklyDays: number;
  readonly defaultScheduledDays: readonly Weekday[];
  readonly baseStudyBonus: number;
  readonly tiers: readonly [CareerTierSpec, CareerTierSpec, CareerTierSpec];
}

export interface EmploymentRecord {
  readonly jobId: string;
  readonly hired: boolean;
  readonly hiredDay: number | null;
  readonly tier: CareerTierLevel;
  readonly bossReputation: number;
  readonly scheduledDays: readonly Weekday[];
  readonly shiftsCompleted: number;
  readonly onTimeStreak: number;
  readonly missedShiftsCount: number;
  readonly lastWorkedDay: number | null;
  readonly examPassDay: number | null;
}

export interface EmploymentState {
  readonly records: Readonly<Record<string, EmploymentRecord>>;
  readonly lastRolloverEvaluatedDay: number;
}

export const STARTING_BOSS_REPUTATION = 55;
export const MISSED_SHIFT_REP_PENALTY = 12;
export const TERMINATION_MISSED_LIMIT = 4;

export const WORKPLACE_ROLES: Readonly<Record<string, WorkplaceRoleMeta>> = {
  job_starlight_cafe_evening: {
    jobId: "job_starlight_cafe_evening",
    placeId: "place_starlight_cafe",
    workplaceName: "Lantern & Steam Café",
    roleTitle: "Evening Barista & Counter Hand",
    managerName: "Kenji",
    managerNpcId: "npc_kenji",
    miniGameKind: "cafe_barista",
    schoolHarmonyLabel: "After school & weekends (16:00–22:00)",
    perkSummary: "Highest tips & frequent main-cast window-booth drop-ins.",
    minWeeklyDays: 2,
    maxWeeklyDays: 4,
    defaultScheduledDays: ["Tuesday", "Thursday", "Saturday"],
    baseStudyBonus: 2,
    tiers: [
      {
        tier: 1,
        title: "Counter Trainee",
        payMultiplier: 1.0,
        tipMultiplier: 1.0,
        requiredShifts: 0,
        requiredBossReputation: 0,
        quickShiftUnlocked: false,
      },
      {
        tier: 2,
        title: "Evening Barista",
        payMultiplier: 1.25,
        tipMultiplier: 1.25,
        requiredShifts: 3,
        requiredBossReputation: 68,
        quickShiftUnlocked: true,
      },
      {
        tier: 3,
        title: "Closing Shift Lead",
        payMultiplier: 1.55,
        tipMultiplier: 1.5,
        requiredShifts: 7,
        requiredBossReputation: 84,
        quickShiftUnlocked: true,
      },
    ],
  },
  job_corner_mart_clerk: {
    jobId: "job_corner_mart_clerk",
    placeId: "place_neighborhood",
    workplaceName: "Cedar Corner Market",
    roleTitle: "Register Clerk & Stock Assistant",
    managerName: "Sam",
    managerNpcId: "npc_clerk_a",
    miniGameKind: "market_register",
    schoolHarmonyLabel: "Late afternoon & Saturday (15:00–19:00)",
    perkSummary: "Steady neighborhood regulars, quick change tips & local rumors.",
    minWeeklyDays: 2,
    maxWeeklyDays: 4,
    defaultScheduledDays: ["Monday", "Wednesday", "Friday"],
    baseStudyBonus: 0,
    tiers: [
      {
        tier: 1,
        title: "Checkout Trainee",
        payMultiplier: 1.0,
        tipMultiplier: 1.0,
        requiredShifts: 0,
        requiredBossReputation: 0,
        quickShiftUnlocked: false,
      },
      {
        tier: 2,
        title: "Floor & Register Clerk",
        payMultiplier: 1.25,
        tipMultiplier: 1.25,
        requiredShifts: 3,
        requiredBossReputation: 66,
        quickShiftUnlocked: true,
      },
      {
        tier: 3,
        title: "Keyholder Associate",
        payMultiplier: 1.55,
        tipMultiplier: 1.45,
        requiredShifts: 7,
        requiredBossReputation: 82,
        quickShiftUnlocked: true,
      },
    ],
  },
  job_school_library_aide: {
    jobId: "job_school_library_aide",
    placeId: "place_school",
    workplaceName: "Alderbrook High — Ridge Library",
    roleTitle: "Student Library Aide",
    managerName: "Ms. Holloway",
    managerNpcId: null,
    miniGameKind: "library_dewey",
    schoolHarmonyLabel: "Right after senior classes (13:00–15:00)",
    perkSummary: "Quiet work with automatic +Study Score boost for Midterms & Major Exams.",
    minWeeklyDays: 2,
    maxWeeklyDays: 3,
    defaultScheduledDays: ["Monday", "Wednesday"],
    baseStudyBonus: 10,
    tiers: [
      {
        tier: 1,
        title: "Shelving Assistant",
        payMultiplier: 1.0,
        tipMultiplier: 1.0,
        requiredShifts: 0,
        requiredBossReputation: 0,
        quickShiftUnlocked: false,
      },
      {
        tier: 2,
        title: "Reference Desk Aide",
        payMultiplier: 1.25,
        tipMultiplier: 1.2,
        requiredShifts: 3,
        requiredBossReputation: 66,
        quickShiftUnlocked: true,
      },
      {
        tier: 3,
        title: "Head Student Archivist",
        payMultiplier: 1.55,
        tipMultiplier: 1.4,
        requiredShifts: 6,
        requiredBossReputation: 82,
        quickShiftUnlocked: true,
      },
    ],
  },
};

export function getWorkplaceRoleMeta(jobId: string): WorkplaceRoleMeta | null {
  return WORKPLACE_ROLES[jobId] ?? null;
}

export function getCareerTierSpec(
  jobId: string,
  tier: CareerTierLevel,
): CareerTierSpec | null {
  const meta = getWorkplaceRoleMeta(jobId);
  if (!meta) {
    return null;
  }
  return meta.tiers[tier - 1] ?? meta.tiers[0];
}

export function clampReputation(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createInitialEmploymentState(
  catalog: ActivityCatalog = INITIAL_ACTIVITY_CATALOG,
): EmploymentState {
  const records: Record<string, EmploymentRecord> = {};
  for (const job of catalog.jobs) {
    records[job.jobId] = {
      jobId: job.jobId,
      hired: false,
      hiredDay: null,
      tier: 1,
      bossReputation: STARTING_BOSS_REPUTATION,
      scheduledDays: [],
      shiftsCompleted: 0,
      onTimeStreak: 0,
      missedShiftsCount: 0,
      lastWorkedDay: null,
      examPassDay: null,
    };
  }
  return {
    records,
    lastRolloverEvaluatedDay: 1,
  };
}

function windowsOverlap(a: JobShiftDefinition, b: JobShiftDefinition): boolean {
  const aEnd = a.latestStartMinute + a.durationMinutes;
  const bEnd = b.latestStartMinute + b.durationMinutes;
  return a.earliestStartMinute < bEnd && b.earliestStartMinute < aEnd;
}

export function findScheduleConflicts(params: {
  readonly targetJobId: string;
  readonly proposedDays: readonly Weekday[];
  readonly employment: EmploymentState;
  readonly catalog: ActivityCatalog;
}): readonly string[] {
  const targetJob = params.catalog.jobs.find(
    (j) => j.jobId === params.targetJobId,
  );
  if (!targetJob) {
    return ["Unknown job."];
  }

  const conflicts: string[] = [];
  for (const otherJob of params.catalog.jobs) {
    if (otherJob.jobId === targetJob.jobId) {
      continue;
    }
    const otherRecord = params.employment.records[otherJob.jobId];
    if (!otherRecord?.hired) {
      continue;
    }
    if (!windowsOverlap(targetJob, otherJob)) {
      continue;
    }
    for (const day of params.proposedDays) {
      if (otherRecord.scheduledDays.includes(day)) {
        conflicts.push(
          `${day} overlaps with your ${otherJob.displayName} hours.`,
        );
      }
    }
  }
  return conflicts;
}

export interface EmploymentMutationResult {
  readonly ok: boolean;
  readonly reason?: string;
  readonly notice?: string;
  readonly employment: EmploymentState;
}

export function applyForPartTimeJob(params: {
  readonly jobId: string;
  readonly scheduledDays: readonly Weekday[];
  readonly activePlaceId: string | null;
  readonly dayNumber: number;
  readonly employment: EmploymentState;
  readonly catalog?: ActivityCatalog;
}): EmploymentMutationResult {
  const catalog = params.catalog ?? INITIAL_ACTIVITY_CATALOG;
  const job = catalog.jobs.find((candidate) => candidate.jobId === params.jobId);
  const meta = getWorkplaceRoleMeta(params.jobId);
  if (!job || !meta) {
    return { ok: false, reason: "Job position not found.", employment: params.employment };
  }

  if (params.activePlaceId !== job.placeId) {
    return {
      ok: false,
      reason: `Visit ${meta.workplaceName} in person to apply for this shift.`,
      employment: params.employment,
    };
  }

  const dedupedDays = WEEKDAYS.filter((day) =>
    params.scheduledDays.includes(day),
  );
  if (
    dedupedDays.length < meta.minWeeklyDays ||
    dedupedDays.length > meta.maxWeeklyDays
  ) {
    return {
      ok: false,
      reason: `Select between ${meta.minWeeklyDays} and ${meta.maxWeeklyDays} weekly shift days.`,
      employment: params.employment,
    };
  }

  const invalidDay = dedupedDays.find((day) => !job.days.includes(day));
  if (invalidDay) {
    return {
      ok: false,
      reason: `${meta.workplaceName} does not run student shifts on ${invalidDay}.`,
      employment: params.employment,
    };
  }

  const conflicts = findScheduleConflicts({
    targetJobId: job.jobId,
    proposedDays: dedupedDays,
    employment: params.employment,
    catalog,
  });
  if (conflicts.length > 0) {
    return {
      ok: false,
      reason: conflicts[0],
      employment: params.employment,
    };
  }

  const existing = params.employment.records[job.jobId];
  const nextRecord: EmploymentRecord = {
    jobId: job.jobId,
    hired: true,
    hiredDay: existing?.hiredDay ?? params.dayNumber,
    tier: existing?.tier ?? 1,
    bossReputation: existing?.hired
      ? existing.bossReputation
      : Math.max(STARTING_BOSS_REPUTATION, existing?.bossReputation ?? STARTING_BOSS_REPUTATION),
    scheduledDays: dedupedDays,
    shiftsCompleted: existing?.shiftsCompleted ?? 0,
    onTimeStreak: existing?.onTimeStreak ?? 0,
    missedShiftsCount: existing?.hired ? existing.missedShiftsCount : 0,
    lastWorkedDay: existing?.lastWorkedDay ?? null,
    examPassDay: existing?.examPassDay ?? null,
  };

  const dayList = dedupedDays.map((d) => d.slice(0, 3)).join(", ");
  return {
    ok: true,
    notice: existing?.hired
      ? `Updated ${meta.workplaceName} weekly rota to ${dayList}.`
      : `Hired at ${meta.workplaceName} by ${meta.managerName}! Weekly shifts: ${dayList}.`,
    employment: {
      ...params.employment,
      records: {
        ...params.employment.records,
        [job.jobId]: nextRecord,
      },
    },
  };
}

export function requestExamShiftPass(params: {
  readonly jobId: string;
  readonly dayNumber: number;
  readonly weekday: Weekday;
  readonly daysUntilExam: number;
  readonly employment: EmploymentState;
}): EmploymentMutationResult {
  const record = params.employment.records[params.jobId];
  const meta = getWorkplaceRoleMeta(params.jobId);
  if (!record || !record.hired || !meta) {
    return {
      ok: false,
      reason: "You are not currently employed at this workplace.",
      employment: params.employment,
    };
  }

  if (params.daysUntilExam > 2) {
    return {
      ok: false,
      reason: "Exam Study Passes are available within 2 days of a Midterm or Major Exam.",
      employment: params.employment,
    };
  }

  if (!record.scheduledDays.includes(params.weekday)) {
    return {
      ok: false,
      reason: `You do not have a scheduled shift at ${meta.workplaceName} today.`,
      employment: params.employment,
    };
  }

  if (record.examPassDay === params.dayNumber) {
    return {
      ok: false,
      reason: "Today's shift is already covered by your Exam Study Pass.",
      employment: params.employment,
    };
  }

  return {
    ok: true,
    notice: `${meta.managerName} approved your Exam Study Pass for today—focus on your exams with zero penalty.`,
    employment: {
      ...params.employment,
      records: {
        ...params.employment.records,
        [params.jobId]: {
          ...record,
          examPassDay: params.dayNumber,
        },
      },
    },
  };
}

export interface CompletedShiftSettlement {
  readonly employment: EmploymentState;
  readonly basePayCents: number;
  readonly tipsCents: number;
  readonly streakBonusCents: number;
  readonly totalPayCents: number;
  readonly studyScoreDelta: number;
  readonly bossRepDelta: number;
  readonly promotedToTier: CareerTierLevel | null;
  readonly tierTitle: string;
  readonly notice: string;
}

export function settleCompletedShift(params: {
  readonly job: JobShiftDefinition;
  readonly employment: EmploymentState;
  readonly dayNumber: number;
  readonly accuracyPercent: number;
  readonly rawTipsCents: number;
  readonly extraStudyScore: number;
  readonly quickShift: boolean;
}): CompletedShiftSettlement {
  const meta = getWorkplaceRoleMeta(params.job.jobId);
  const existing = params.employment.records[params.job.jobId] ?? {
    jobId: params.job.jobId,
    hired: true,
    hiredDay: params.dayNumber,
    tier: 1 as CareerTierLevel,
    bossReputation: STARTING_BOSS_REPUTATION,
    scheduledDays: meta?.defaultScheduledDays ?? [],
    shiftsCompleted: 0,
    onTimeStreak: 0,
    missedShiftsCount: 0,
    lastWorkedDay: null,
    examPassDay: null,
  };

  const tierSpec = getCareerTierSpec(params.job.jobId, existing.tier);
  const clampedAccuracy = Math.max(0, Math.min(100, Math.round(params.accuracyPercent)));

  const basePayCents = Math.round(
    params.job.payCents * (tierSpec?.payMultiplier ?? 1),
  );
  const tipsMultiplier = tierSpec?.tipMultiplier ?? 1;
  const tipsCents = params.quickShift
    ? Math.round(250 * tipsMultiplier)
    : Math.max(0, Math.round(params.rawTipsCents * tipsMultiplier));

  const nextStreak = existing.onTimeStreak + 1;
  const streakBonusCents = nextStreak >= 3 ? 350 : nextStreak === 2 ? 150 : 0;
  const totalPayCents = basePayCents + tipsCents + streakBonusCents;

  const repDelta = params.quickShift
    ? 5
    : clampedAccuracy >= 90
      ? 12
      : clampedAccuracy >= 65
        ? 8
        : 4;
  const nextRep = clampReputation(existing.bossReputation + repDelta);
  const nextShifts = existing.shiftsCompleted + 1;

  let nextTier: CareerTierLevel = existing.tier;
  let promotedToTier: CareerTierLevel | null = null;
  if (meta) {
    for (const candidateTier of meta.tiers) {
      if (
        candidateTier.tier > nextTier &&
        nextShifts >= candidateTier.requiredShifts &&
        nextRep >= candidateTier.requiredBossReputation
      ) {
        nextTier = candidateTier.tier;
        promotedToTier = candidateTier.tier;
      }
    }
  }

  const nextTierSpec = getCareerTierSpec(params.job.jobId, nextTier);
  const studyScoreDelta =
    (meta?.baseStudyBonus ?? 0) + Math.max(0, Math.round(params.extraStudyScore));

  const nextRecord: EmploymentRecord = {
    ...existing,
    hired: true,
    hiredDay: existing.hiredDay ?? params.dayNumber,
    tier: nextTier,
    bossReputation: nextRep,
    shiftsCompleted: nextShifts,
    onTimeStreak: nextStreak,
    lastWorkedDay: params.dayNumber,
  };

  const parts: string[] = [
    `Finished ${params.job.displayName}: earned ${formatCurrencyCents(totalPayCents)}`,
  ];
  if (tipsCents > 0) {
    parts.push(`(incl. ${formatCurrencyCents(tipsCents)} tips)`);
  }
  if (studyScoreDelta > 0) {
    parts.push(`+${studyScoreDelta} Study`);
  }
  if (promotedToTier && nextTierSpec) {
    parts.push(`Promoted to ${nextTierSpec.title}!`);
  }

  return {
    employment: {
      ...params.employment,
      records: {
        ...params.employment.records,
        [params.job.jobId]: nextRecord,
      },
    },
    basePayCents,
    tipsCents,
    streakBonusCents,
    totalPayCents,
    studyScoreDelta,
    bossRepDelta: repDelta,
    promotedToTier,
    tierTitle: nextTierSpec?.title ?? "Trainee",
    notice: parts.join(" · "),
  };
}

export function evaluateMissedShiftsOnRollover(params: {
  readonly employment: EmploymentState;
  readonly currentDayNumber: number;
  readonly workedJobKeys: readonly string[];
}): { readonly employment: EmploymentState; readonly notices: readonly string[] } {
  if (params.currentDayNumber <= params.employment.lastRolloverEvaluatedDay) {
    return { employment: params.employment, notices: [] };
  }

  const nextRecords: Record<string, EmploymentRecord> = {
    ...params.employment.records,
  };
  const notices: string[] = [];

  for (
    let checkDay = params.employment.lastRolloverEvaluatedDay;
    checkDay < params.currentDayNumber;
    checkDay += 1
  ) {
    const checkWeekday = WEEKDAYS[(checkDay - 1) % WEEKDAYS.length]!;
    for (const [jobId, record] of Object.entries(nextRecords)) {
      if (!record.hired) {
        continue;
      }
      // Do not penalize the day the player was just hired if they signed up late.
      if (record.hiredDay !== null && checkDay <= record.hiredDay) {
        continue;
      }
      if (!record.scheduledDays.includes(checkWeekday)) {
        continue;
      }
      const workedKey = buildJobDayKey(checkDay, jobId);
      const worked = params.workedJobKeys.includes(workedKey);
      const excused = record.examPassDay === checkDay;
      if (worked || excused) {
        continue;
      }

      const meta = getWorkplaceRoleMeta(jobId);
      const nextRep = clampReputation(
        record.bossReputation - MISSED_SHIFT_REP_PENALTY,
      );
      const nextMissed = record.missedShiftsCount + 1;
      const shouldRelease = nextRep <= 0 && nextMissed >= TERMINATION_MISSED_LIMIT;

      nextRecords[jobId] = {
        ...record,
        hired: !shouldRelease,
        bossReputation: nextRep,
        onTimeStreak: 0,
        missedShiftsCount: nextMissed,
      };

      if (meta) {
        if (shouldRelease) {
          notices.push(
            `${meta.managerName} let you go from ${meta.workplaceName} after repeated missed shifts. You can reapply in person anytime.`,
          );
        } else {
          notices.push(
            `Missed scheduled ${checkWeekday} shift at ${meta.workplaceName} (-${MISSED_SHIFT_REP_PENALTY} Boss Rep).`,
          );
        }
      }
    }
  }

  return {
    employment: {
      records: nextRecords,
      lastRolloverEvaluatedDay: params.currentDayNumber,
    },
    notices,
  };
}

export interface ProjectedEmploymentJob {
  readonly jobId: string;
  readonly placeId: string;
  readonly displayName: string;
  readonly workplaceName: string;
  readonly roleTitle: string;
  readonly managerName: string;
  readonly miniGameKind: WorkplaceMiniGameKind;
  readonly schoolHarmonyLabel: string;
  readonly perkSummary: string;
  readonly availableDays: readonly Weekday[];
  readonly shiftWindowLabel: string;
  readonly durationMinutes: number;
  readonly basePayCents: number;
  readonly effectivePayCents: number;
  readonly energyCost: number;
  readonly hired: boolean;
  readonly tier: CareerTierLevel;
  readonly tierTitle: string;
  readonly nextTierTitle: string | null;
  readonly shiftsToNextTier: number;
  readonly repToNextTier: number;
  readonly quickShiftUnlocked: boolean;
  readonly bossReputation: number;
  readonly scheduledDays: readonly Weekday[];
  readonly shiftsCompleted: number;
  readonly onTimeStreak: number;
  readonly isScheduledToday: boolean;
  readonly isExamPassActiveToday: boolean;
  readonly canRequestExamPass: boolean;
  readonly workedToday: boolean;
  readonly inShiftWindowNow: boolean;
  readonly canClockInNow: boolean;
  readonly statusNote: string;
  readonly minWeeklyDays: number;
  readonly maxWeeklyDays: number;
}

export function buildEmploymentProjections(params: {
  readonly employment: EmploymentState;
  readonly totalGameMinutes: number;
  readonly energy: number;
  readonly workedJobKeys: readonly string[];
  readonly daysUntilExam: number;
  readonly catalog?: ActivityCatalog;
}): readonly ProjectedEmploymentJob[] {
  const catalog = params.catalog ?? INITIAL_ACTIVITY_CATALOG;
  const parts = getClockParts(params.totalGameMinutes);

  return catalog.jobs.map((job) => {
    const meta = getWorkplaceRoleMeta(job.jobId);
    const record = params.employment.records[job.jobId] ?? {
      jobId: job.jobId,
      hired: false,
      hiredDay: null,
      tier: 1 as CareerTierLevel,
      bossReputation: STARTING_BOSS_REPUTATION,
      scheduledDays: [],
      shiftsCompleted: 0,
      onTimeStreak: 0,
      missedShiftsCount: 0,
      lastWorkedDay: null,
      examPassDay: null,
    };

    const tierSpec = getCareerTierSpec(job.jobId, record.tier);
    const nextTierSpec =
      record.tier < 3
        ? getCareerTierSpec(job.jobId, (record.tier + 1) as CareerTierLevel)
        : null;

    const effectivePayCents = Math.round(
      job.payCents * (tierSpec?.payMultiplier ?? 1),
    );
    const dayKey = buildJobDayKey(parts.dayNumber, job.jobId);
    const workedToday = params.workedJobKeys.includes(dayKey);
    const isScheduledToday =
      record.hired && record.scheduledDays.includes(parts.weekday);
    const isExamPassActiveToday = record.examPassDay === parts.dayNumber;
    const inDay = job.days.includes(parts.weekday);
    const inHours =
      parts.minuteOfDay >= job.earliestStartMinute &&
      parts.minuteOfDay <= job.latestStartMinute;
    const inShiftWindowNow = inDay && inHours;
    const hasEnergy = params.energy >= job.energyCost;

    // Hired players can work on their scheduled day OR cover an open extra shift during valid hours
    const canClockInNow =
      record.hired &&
      !workedToday &&
      !isExamPassActiveToday &&
      inShiftWindowNow &&
      hasEnergy;

    const canRequestExamPass =
      record.hired &&
      isScheduledToday &&
      !workedToday &&
      !isExamPassActiveToday &&
      params.daysUntilExam <= 2;

    let statusNote: string;
    if (!record.hired) {
      statusNote = `Hiring now · ${formatMinuteOfDay(job.earliestStartMinute)}–${formatMinuteOfDay(job.latestStartMinute)}`;
    } else if (workedToday) {
      statusNote = "Shift completed today";
    } else if (isExamPassActiveToday) {
      statusNote = "Excused on Exam Study Pass today";
    } else if (!inShiftWindowNow) {
      statusNote = isScheduledToday
        ? `Scheduled today · Clock in ${formatMinuteOfDay(job.earliestStartMinute)}–${formatMinuteOfDay(job.latestStartMinute)}`
        : `Shift hours ${formatMinuteOfDay(job.earliestStartMinute)}–${formatMinuteOfDay(job.latestStartMinute)}`;
    } else if (!hasEnergy) {
      statusNote = `Needs ${job.energyCost} energy`;
    } else if (isScheduledToday) {
      statusNote = "Scheduled shift ready — clock in now";
    } else {
      statusNote = "Open extra shift available now";
    }

    return {
      jobId: job.jobId,
      placeId: job.placeId,
      displayName: job.displayName,
      workplaceName: meta?.workplaceName ?? job.displayName,
      roleTitle: meta?.roleTitle ?? job.displayName,
      managerName: meta?.managerName ?? "Supervisor",
      miniGameKind: meta?.miniGameKind ?? "market_register",
      schoolHarmonyLabel: meta?.schoolHarmonyLabel ?? "",
      perkSummary: meta?.perkSummary ?? "",
      availableDays: job.days,
      shiftWindowLabel: `${formatMinuteOfDay(job.earliestStartMinute)}–${formatMinuteOfDay(job.latestStartMinute)}`,
      durationMinutes: job.durationMinutes,
      basePayCents: job.payCents,
      effectivePayCents,
      energyCost: job.energyCost,
      hired: record.hired,
      tier: record.tier,
      tierTitle: tierSpec?.title ?? "Trainee",
      nextTierTitle: nextTierSpec?.title ?? null,
      shiftsToNextTier: nextTierSpec
        ? Math.max(0, nextTierSpec.requiredShifts - record.shiftsCompleted)
        : 0,
      repToNextTier: nextTierSpec
        ? Math.max(0, nextTierSpec.requiredBossReputation - record.bossReputation)
        : 0,
      quickShiftUnlocked: tierSpec?.quickShiftUnlocked ?? false,
      bossReputation: record.bossReputation,
      scheduledDays: record.scheduledDays,
      shiftsCompleted: record.shiftsCompleted,
      onTimeStreak: record.onTimeStreak,
      isScheduledToday,
      isExamPassActiveToday,
      canRequestExamPass,
      workedToday,
      inShiftWindowNow,
      canClockInNow,
      statusNote,
      minWeeklyDays: meta?.minWeeklyDays ?? 2,
      maxWeeklyDays: meta?.maxWeeklyDays ?? 4,
    };
  });
}
