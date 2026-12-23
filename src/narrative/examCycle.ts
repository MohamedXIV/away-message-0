export type ExamKind = "midterm" | "major";

export const MIDTERM_INTERVAL_DAYS = 14;
export const MAJOR_EXAM_INTERVAL_DAYS = 28;
export const CLASS_SIZE = 30;

export interface UpcomingExamInfo {
  readonly nextExamKind: ExamKind;
  readonly examDayNumber: number;
  readonly daysUntilExam: number;
}

export interface ExamEvaluationResult {
  readonly dayNumber: number;
  readonly kind: ExamKind;
  readonly score: number;
  readonly studentRank: number;
  readonly notice: string;
}

export function getUpcomingExamInfo(dayNumber: number): UpcomingExamInfo {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  const nextCycleIndex = Math.ceil(safeDay / MIDTERM_INTERVAL_DAYS);
  const examDayNumber = nextCycleIndex * MIDTERM_INTERVAL_DAYS;
  const nextExamKind: ExamKind =
    examDayNumber % MAJOR_EXAM_INTERVAL_DAYS === 0 ? "major" : "midterm";

  return {
    nextExamKind,
    examDayNumber,
    daysUntilExam: Math.max(0, examDayNumber - safeDay),
  };
}

export function evaluateSeniorExam(params: {
  readonly dayNumber: number;
  readonly studyScore: number;
  readonly intellect: number;
  readonly composure: number;
}): ExamEvaluationResult {
  const kind: ExamKind =
    params.dayNumber % MAJOR_EXAM_INTERVAL_DAYS === 0 ? "major" : "midterm";

  const rawScore =
    35 +
    Math.min(45, params.studyScore * 0.9) +
    params.intellect * 2.5 +
    params.composure * 1.0;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const normalized = (100 - score) / 100;
  const studentRank = Math.max(
    1,
    Math.min(CLASS_SIZE, Math.round(1 + normalized * (CLASS_SIZE - 1))),
  );

  const label = kind === "major" ? "Major Exam" : "Midterm Exam";
  return {
    dayNumber: params.dayNumber,
    kind,
    score,
    studentRank,
    notice: `${label} results posted: Score ${score}/100 — Ranked #${studentRank} of ${CLASS_SIZE}.`,
  };
}

export function findDueExamDay(
  currentDayNumber: number,
  completedExamDays: readonly number[],
): number | null {
  const safeDay = Math.max(1, Math.floor(currentDayNumber));
  const latestMilestone =
    Math.floor(safeDay / MIDTERM_INTERVAL_DAYS) * MIDTERM_INTERVAL_DAYS;

  if (latestMilestone <= 0) {
    return null;
  }

  if (completedExamDays.includes(latestMilestone)) {
    return null;
  }

  return latestMilestone;
}
