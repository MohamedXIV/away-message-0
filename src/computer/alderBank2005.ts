import { getClockParts } from "../simulation/clock/worldClock";

export type AlderBankCardStatus =
  | "none"
  | "mail_in_transit"
  | "in_mailbox"
  | "delivered_unactivated"
  | "active";

export type AlderBankLedgerKind =
  | "direct_deposit"
  | "card_purchase"
  | "atm_withdraw"
  | "atm_deposit";

export interface AlderBankPendingTransfer {
  readonly transferId: string;
  readonly sourceTrack: "webcraft" | "helpdesk" | "bidbay" | "nightboard";
  readonly label: string;
  readonly amountCents: number;
  readonly createdMinute: number;
  readonly clearsAtMinute: number;
}

export interface AlderBankLedgerEntry {
  readonly entryId: string;
  readonly dayNumber: number;
  readonly minuteOfDay: number;
  readonly kind: AlderBankLedgerKind;
  readonly label: string;
  readonly deltaCents: number;
  readonly balanceAfterCents: number;
}

export interface AlderBankState {
  readonly accountHolderName: string;
  readonly accountNumberMasked: string;
  readonly cardStatus: AlderBankCardStatus;
  readonly cardLast4: string;
  readonly pinCode: string | null;
  readonly appliedAtMinute: number | null;
  readonly cardArrivalMinute: number | null;
  readonly availableBalanceCents: number;
  readonly pendingTransfers: readonly AlderBankPendingTransfer[];
  readonly ledger: readonly AlderBankLedgerEntry[];
  readonly nextSeq: number;
}

export const CARD_MAIL_DELIVERY_MINUTES = 120; // 2 in-game hours to Upper Landing Mailbox
export const PAYOUT_CLEARING_MINUTES = 240; // 4 in-game hours (or next morning 08:00)

export function createInitialAlderBankState(
  accountHolderName = "Alderbrook Student",
): AlderBankState {
  return {
    accountHolderName,
    accountNumberMasked: "ABK-2005-8419",
    cardStatus: "none",
    cardLast4: "2005",
    pinCode: null,
    appliedAtMinute: null,
    cardArrivalMinute: null,
    availableBalanceCents: 0,
    pendingTransfers: [],
    ledger: [],
    nextSeq: 1,
  };
}

export function isValidBankPin(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export function computeNextPayoutClearMinute(currentGameMinute: number): number {
  const parts = getClockParts(currentGameMinute);
  // If late evening (after 20:00), clear in next morning's 08:00 bank batch
  if (parts.minuteOfDay >= 20 * 60) {
    const minutesUntilMidnight = 24 * 60 - parts.minuteOfDay;
    return currentGameMinute + minutesUntilMidnight + 8 * 60;
  }
  return currentGameMinute + PAYOUT_CLEARING_MINUTES;
}

export function formatClearEtaLabel(
  clearsAtMinute: number,
  currentGameMinute: number,
): string {
  const delta = Math.max(0, clearsAtMinute - currentGameMinute);
  if (delta <= 0) {
    return "Clearing now";
  }
  const clearParts = getClockParts(clearsAtMinute);
  const nowParts = getClockParts(currentGameMinute);
  const hh = String(clearParts.hour).padStart(2, "0");
  const mm = String(clearParts.minute).padStart(2, "0");
  if (clearParts.dayNumber > nowParts.dayNumber) {
    return `Tomorrow ${hh}:${mm}`;
  }
  const hrs = Math.floor(delta / 60);
  const mins = delta % 60;
  return hrs > 0
    ? `Today ${hh}:${mm} (~${hrs}h ${mins}m)`
    : `Today ${hh}:${mm} (~${mins}m)`;
}

export function applyForAlderBankCard(params: {
  readonly state: AlderBankState;
  readonly pinCode: string;
  readonly currentGameMinute: number;
  readonly accountHolderName?: string;
}): {
  readonly ok: boolean;
  readonly message: string;
  readonly nextState: AlderBankState;
} {
  if (params.state.cardStatus !== "none") {
    return {
      ok: false,
      message: "An AlderBank Debit Card application is already on file.",
      nextState: params.state,
    };
  }
  const trimmedPin = params.pinCode.trim();
  if (!isValidBankPin(trimmedPin)) {
    return {
      ok: false,
      message: "Choose a valid 4-digit numeric PIN (for example: 2005).",
      nextState: params.state,
    };
  }

  const arrivalMinute = params.currentGameMinute + CARD_MAIL_DELIVERY_MINUTES;
  const arrivalParts = getClockParts(arrivalMinute);
  const hh = String(arrivalParts.hour).padStart(2, "0");
  const mm = String(arrivalParts.minute).padStart(2, "0");

  return {
    ok: true,
    message: `Card approved! Your AlderBank Debit Card (•••• 2005) will arrive in Room 206's Upper Landing Mailbox around ${hh}:${mm}.`,
    nextState: {
      ...params.state,
      accountHolderName:
        params.accountHolderName?.trim() || params.state.accountHolderName,
      cardStatus: "mail_in_transit",
      pinCode: trimmedPin,
      appliedAtMinute: params.currentGameMinute,
      cardArrivalMinute: arrivalMinute,
    },
  };
}

export function collectAlderBankCardFromMailbox(state: AlderBankState): {
  readonly ok: boolean;
  readonly message: string;
  readonly nextState: AlderBankState;
} {
  if (state.cardStatus !== "in_mailbox") {
    return {
      ok: false,
      message: "No AlderBank card envelope is waiting in the mailbox right now.",
      nextState: state,
    };
  }
  return {
    ok: true,
    message:
      "Picked up your sealed AlderBank Debit Card (•••• 2005)! Open alderbank.local on your PC to activate it with your PIN.",
    nextState: {
      ...state,
      cardStatus: "delivered_unactivated",
    },
  };
}

export function activateAlderBankCard(params: {
  readonly state: AlderBankState;
  readonly pinInput: string;
  readonly currentGameMinute: number;
}): {
  readonly ok: boolean;
  readonly message: string;
  readonly nextState: AlderBankState;
} {
  if (params.state.cardStatus !== "delivered_unactivated") {
    return {
      ok: false,
      message:
        params.state.cardStatus === "active"
          ? "Your AlderBank Debit Card is already active."
          : "Collect your physical card envelope from the Upper Landing Mailbox first.",
      nextState: params.state,
    };
  }
  if (params.pinInput.trim() !== params.state.pinCode) {
    return {
      ok: false,
      message: "Incorrect 4-digit PIN. Enter the PIN you chose during application.",
      nextState: params.state,
    };
  }

  // Any pending payouts earned before card activation now receive a scheduled clear timestamp
  const scheduledPending = params.state.pendingTransfers.map((tr) => ({
    ...tr,
    clearsAtMinute: Math.min(
      tr.clearsAtMinute,
      computeNextPayoutClearMinute(params.currentGameMinute),
    ),
  }));

  return {
    ok: true,
    message:
      "AlderBank Debit Card (•••• 2005) activated! Online direct deposits will now clear into your account, and you can withdraw cash at the Alder Ave. ATM.",
    nextState: {
      ...params.state,
      cardStatus: "active",
      pendingTransfers: scheduledPending,
    },
  };
}

export function enqueueOnlineWorkPayout(params: {
  readonly state: AlderBankState;
  readonly sourceTrack: AlderBankPendingTransfer["sourceTrack"];
  readonly label: string;
  readonly amountCents: number;
  readonly currentGameMinute: number;
}): {
  readonly transfer: AlderBankPendingTransfer;
  readonly requiresCardActivation: boolean;
  readonly etaLabel: string;
  readonly nextState: AlderBankState;
} {
  const safeAmount = Math.max(0, Math.round(params.amountCents));
  const clearsAtMinute = computeNextPayoutClearMinute(params.currentGameMinute);
  const transfer: AlderBankPendingTransfer = {
    transferId: `abk_tr_${params.state.nextSeq}`,
    sourceTrack: params.sourceTrack,
    label: params.label,
    amountCents: safeAmount,
    createdMinute: params.currentGameMinute,
    clearsAtMinute,
  };
  const requiresCardActivation = params.state.cardStatus !== "active";
  const etaLabel = requiresCardActivation
    ? "Held until AlderBank Card is activated"
    : formatClearEtaLabel(clearsAtMinute, params.currentGameMinute);

  return {
    transfer,
    requiresCardActivation,
    etaLabel,
    nextState: {
      ...params.state,
      pendingTransfers: [transfer, ...params.state.pendingTransfers],
      nextSeq: params.state.nextSeq + 1,
    },
  };
}

export function advanceAlderBankClock(
  state: AlderBankState,
  currentGameMinute: number,
): {
  readonly nextState: AlderBankState;
  readonly cardArrivedInMailbox: boolean;
  readonly clearedTransfers: readonly AlderBankPendingTransfer[];
} {
  let nextCardStatus = state.cardStatus;
  let cardArrivedInMailbox = false;

  if (
    state.cardStatus === "mail_in_transit" &&
    state.cardArrivalMinute !== null &&
    currentGameMinute >= state.cardArrivalMinute
  ) {
    nextCardStatus = "in_mailbox";
    cardArrivedInMailbox = true;
  }

  if (nextCardStatus !== "active" || state.pendingTransfers.length === 0) {
    if (!cardArrivedInMailbox) {
      return { nextState: state, cardArrivedInMailbox: false, clearedTransfers: [] };
    }
    return {
      nextState: { ...state, cardStatus: nextCardStatus },
      cardArrivedInMailbox: true,
      clearedTransfers: [],
    };
  }

  const cleared: AlderBankPendingTransfer[] = [];
  const stillPending: AlderBankPendingTransfer[] = [];
  for (const tr of state.pendingTransfers) {
    if (currentGameMinute >= tr.clearsAtMinute) {
      cleared.push(tr);
    } else {
      stillPending.push(tr);
    }
  }

  if (cleared.length === 0 && !cardArrivedInMailbox) {
    return { nextState: state, cardArrivedInMailbox: false, clearedTransfers: [] };
  }

  let runningBalance = state.availableBalanceCents;
  let nextSeq = state.nextSeq;
  const parts = getClockParts(currentGameMinute);
  const newLedgerEntries: AlderBankLedgerEntry[] = [];

  for (const tr of cleared) {
    runningBalance += tr.amountCents;
    newLedgerEntries.push({
      entryId: `abk_led_${nextSeq}`,
      dayNumber: parts.dayNumber,
      minuteOfDay: parts.minuteOfDay,
      kind: "direct_deposit",
      label: tr.label,
      deltaCents: tr.amountCents,
      balanceAfterCents: runningBalance,
    });
    nextSeq += 1;
  }

  return {
    nextState: {
      ...state,
      cardStatus: nextCardStatus,
      availableBalanceCents: runningBalance,
      pendingTransfers: stillPending,
      ledger: [...newLedgerEntries, ...state.ledger].slice(0, 40),
      nextSeq,
    },
    cardArrivedInMailbox,
    clearedTransfers: cleared,
  };
}

export function chargeAlderBankCard(params: {
  readonly state: AlderBankState;
  readonly label: string;
  readonly amountCents: number;
  readonly currentGameMinute: number;
}): {
  readonly ok: boolean;
  readonly message: string;
  readonly nextState: AlderBankState;
} {
  if (params.state.cardStatus !== "active") {
    return {
      ok: false,
      message:
        "Activate your AlderBank Debit Card at alderbank.local before making online card purchases.",
      nextState: params.state,
    };
  }
  const safeCost = Math.max(0, Math.round(params.amountCents));
  if (params.state.availableBalanceCents < safeCost) {
    return {
      ok: false,
      message: `Insufficient AlderBank balance ($${(params.state.availableBalanceCents / 100).toFixed(2)} available, need $${(safeCost / 100).toFixed(2)}). Deposit cash at the Alder Ave. ATM or wait for pending transfers to clear.`,
      nextState: params.state,
    };
  }

  const nextBalance = params.state.availableBalanceCents - safeCost;
  const parts = getClockParts(params.currentGameMinute);
  const entry: AlderBankLedgerEntry = {
    entryId: `abk_led_${params.state.nextSeq}`,
    dayNumber: parts.dayNumber,
    minuteOfDay: parts.minuteOfDay,
    kind: "card_purchase",
    label: params.label,
    deltaCents: -safeCost,
    balanceAfterCents: nextBalance,
  };

  return {
    ok: true,
    message: `Charged $${(safeCost / 100).toFixed(2)} to AlderBank Card •••• ${params.state.cardLast4}.`,
    nextState: {
      ...params.state,
      availableBalanceCents: nextBalance,
      ledger: [entry, ...params.state.ledger].slice(0, 40),
      nextSeq: params.state.nextSeq + 1,
    },
  };
}

export function withdrawCashAtAtm(params: {
  readonly state: AlderBankState;
  readonly pinInput: string;
  readonly amountCents: number;
  readonly currentGameMinute: number;
}): {
  readonly ok: boolean;
  readonly message: string;
  readonly withdrawnCents: number;
  readonly nextState: AlderBankState;
} {
  if (params.state.cardStatus !== "active") {
    return {
      ok: false,
      message: "Insert an active AlderBank Debit Card to use this ATM.",
      withdrawnCents: 0,
      nextState: params.state,
    };
  }
  if (params.pinInput.trim() !== params.state.pinCode) {
    return {
      ok: false,
      message: "Invalid 4-digit PIN. Please try again.",
      withdrawnCents: 0,
      nextState: params.state,
    };
  }
  const safeAmount = Math.max(0, Math.round(params.amountCents));
  if (safeAmount <= 0) {
    return {
      ok: false,
      message: "Choose a withdrawal amount greater than $0.",
      withdrawnCents: 0,
      nextState: params.state,
    };
  }
  if (params.state.availableBalanceCents < safeAmount) {
    return {
      ok: false,
      message: `Not enough cleared bank funds ($${(params.state.availableBalanceCents / 100).toFixed(2)} available).`,
      withdrawnCents: 0,
      nextState: params.state,
    };
  }

  const nextBalance = params.state.availableBalanceCents - safeAmount;
  const parts = getClockParts(params.currentGameMinute);
  const entry: AlderBankLedgerEntry = {
    entryId: `abk_led_${params.state.nextSeq}`,
    dayNumber: parts.dayNumber,
    minuteOfDay: parts.minuteOfDay,
    kind: "atm_withdraw",
    label: "Alder Ave. ATM Cash Withdrawal",
    deltaCents: -safeAmount,
    balanceAfterCents: nextBalance,
  };

  return {
    ok: true,
    message: `Dispensed $${(safeAmount / 100).toFixed(2)} in cash bills at Alder Ave. ATM.`,
    withdrawnCents: safeAmount,
    nextState: {
      ...params.state,
      availableBalanceCents: nextBalance,
      ledger: [entry, ...params.state.ledger].slice(0, 40),
      nextSeq: params.state.nextSeq + 1,
    },
  };
}

export function depositCashAtAtm(params: {
  readonly state: AlderBankState;
  readonly pinInput: string;
  readonly amountCents: number;
  readonly pocketCashCents: number;
  readonly currentGameMinute: number;
}): {
  readonly ok: boolean;
  readonly message: string;
  readonly depositedCents: number;
  readonly nextState: AlderBankState;
} {
  if (params.state.cardStatus !== "active") {
    return {
      ok: false,
      message: "Activate your AlderBank Debit Card before depositing cash.",
      depositedCents: 0,
      nextState: params.state,
    };
  }
  if (params.pinInput.trim() !== params.state.pinCode) {
    return {
      ok: false,
      message: "Invalid 4-digit PIN. Please try again.",
      depositedCents: 0,
      nextState: params.state,
    };
  }
  const safeAmount = Math.max(0, Math.round(params.amountCents));
  if (safeAmount <= 0 || params.pocketCashCents < safeAmount) {
    return {
      ok: false,
      message: "You do not have enough pocket cash bills for that deposit.",
      depositedCents: 0,
      nextState: params.state,
    };
  }

  const nextBalance = params.state.availableBalanceCents + safeAmount;
  const parts = getClockParts(params.currentGameMinute);
  const entry: AlderBankLedgerEntry = {
    entryId: `abk_led_${params.state.nextSeq}`,
    dayNumber: parts.dayNumber,
    minuteOfDay: parts.minuteOfDay,
    kind: "atm_deposit",
    label: "Alder Ave. ATM Cash Deposit",
    deltaCents: safeAmount,
    balanceAfterCents: nextBalance,
  };

  return {
    ok: true,
    message: `Deposited $${(safeAmount / 100).toFixed(2)} into your AlderBank Card account.`,
    depositedCents: safeAmount,
    nextState: {
      ...params.state,
      availableBalanceCents: nextBalance,
      ledger: [entry, ...params.state.ledger].slice(0, 40),
      nextSeq: params.state.nextSeq + 1,
    },
  };
}

export function getTotalPendingCents(state: AlderBankState): number {
  return state.pendingTransfers.reduce((sum, tr) => sum + tr.amountCents, 0);
}
