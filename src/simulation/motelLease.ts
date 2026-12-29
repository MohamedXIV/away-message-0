export type MotelLeaseStatus = "paid" | "due_soon" | "overdue";

export interface MotelLeaseState {
  readonly motelName: string;
  readonly roomLabel: string;
  readonly weeklyRentCents: number;
  readonly nextDueDay: number;
  readonly weeksPaidCount: number;
  readonly lastPaidDay: number | null;
}

export interface MotelLeaseProjection {
  readonly motelName: string;
  readonly roomLabel: string;
  readonly weeklyRentCents: number;
  readonly nextDueDay: number;
  readonly daysUntilDue: number;
  readonly weeksPaidCount: number;
  readonly lastPaidDay: number | null;
  readonly status: MotelLeaseStatus;
}

export const DEFAULT_WEEKLY_MOTEL_RENT_CENTS = 14000;
export const MOTEL_BILLING_CYCLE_DAYS = 7;

export function createInitialMotelLease(): MotelLeaseState {
  return {
    motelName: "Cedarway Motel",
    roomLabel: "Room 206",
    weeklyRentCents: DEFAULT_WEEKLY_MOTEL_RENT_CENTS,
    nextDueDay: MOTEL_BILLING_CYCLE_DAYS,
    weeksPaidCount: 0,
    lastPaidDay: null,
  };
}

export function evaluateMotelLeaseStatus(
  lease: MotelLeaseState,
  currentDayNumber: number,
): MotelLeaseStatus {
  const daysRemaining = lease.nextDueDay - currentDayNumber;
  if (daysRemaining < 0) {
    return "overdue";
  }
  if (daysRemaining <= 2) {
    return "due_soon";
  }
  return "paid";
}

export function buildMotelLeaseProjection(
  lease: MotelLeaseState,
  currentDayNumber: number,
): MotelLeaseProjection {
  return {
    motelName: lease.motelName,
    roomLabel: lease.roomLabel,
    weeklyRentCents: lease.weeklyRentCents,
    nextDueDay: lease.nextDueDay,
    daysUntilDue: lease.nextDueDay - currentDayNumber,
    weeksPaidCount: lease.weeksPaidCount,
    lastPaidDay: lease.lastPaidDay,
    status: evaluateMotelLeaseStatus(lease, currentDayNumber),
  };
}

export function payWeeklyMotelRent(params: {
  readonly lease: MotelLeaseState;
  readonly cashCents: number;
  readonly currentDayNumber: number;
}):
  | {
      readonly ok: true;
      readonly lease: MotelLeaseState;
      readonly cashCents: number;
      readonly notice: string;
    }
  | {
      readonly ok: false;
      readonly reason: string;
    } {
  if (params.cashCents < params.lease.weeklyRentCents) {
    const dollars = (params.lease.weeklyRentCents / 100).toFixed(2);
    return {
      ok: false,
      reason: `Need $${dollars} to pay weekly rent for ${params.lease.roomLabel}.`,
    };
  }

  const nextDueDay =
    Math.max(params.lease.nextDueDay, params.currentDayNumber) +
    MOTEL_BILLING_CYCLE_DAYS;

  const updatedLease: MotelLeaseState = {
    ...params.lease,
    nextDueDay,
    weeksPaidCount: params.lease.weeksPaidCount + 1,
    lastPaidDay: params.currentDayNumber,
  };

  return {
    ok: true,
    lease: updatedLease,
    cashCents: params.cashCents - params.lease.weeklyRentCents,
    notice: `Paid weekly rent ($${(params.lease.weeklyRentCents / 100).toFixed(2)}) for ${params.lease.motelName} ${params.lease.roomLabel}. Next due Day ${nextDueDay}.`,
  };
}
