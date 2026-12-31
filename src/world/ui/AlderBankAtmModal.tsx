import { useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CreditCard,
  Delete,
  Landmark,
  Lock,
  ShieldCheck,
  X,
} from "lucide-react";

import {
  getTotalPendingCents,
  type AlderBankState,
} from "../../computer/alderBank2005";
import { playOrionSfx } from "../../desktop/ui/orionAudio";

export interface AlderBankAtmModalProps {
  readonly alderBank: AlderBankState;
  readonly pocketCashCents: number;
  readonly onWithdraw: (pin: string, amountCents: number) => {
    readonly ok: boolean;
    readonly message: string;
  };
  readonly onDeposit: (pin: string, amountCents: number) => {
    readonly ok: boolean;
    readonly message: string;
  };
  readonly onClose: () => void;
}

function fmt(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

const WITHDRAW_AMOUNTS = [1000, 2000, 4000, 6000];
const DEPOSIT_AMOUNTS = [1000, 2000, 4000];

export function AlderBankAtmModal({
  alderBank,
  pocketCashCents,
  onWithdraw,
  onDeposit,
  onClose,
}: AlderBankAtmModalProps) {
  const [pinEntry, setPinEntry] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [mode, setMode] = useState<"withdraw" | "deposit">("withdraw");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<"ok" | "error">("ok");

  const pendingCents = getTotalPendingCents(alderBank);

  const handleDigit = (digit: string) => {
    if (pinEntry.length >= 4) return;
    playOrionSfx("click");
    setPinEntry((prev) => prev + digit);
    setStatusMsg(null);
  };

  const handleBackspace = () => {
    playOrionSfx("click");
    setPinEntry((prev) => prev.slice(0, -1));
  };

  const handleUnlock = () => {
    if (alderBank.cardStatus !== "active") {
      playOrionSfx("error");
      setStatusTone("error");
      setStatusMsg("Your AlderBank card is not active yet.");
      return;
    }
    if (pinEntry !== alderBank.pinCode) {
      playOrionSfx("error");
      setStatusTone("error");
      setStatusMsg("Incorrect 4-digit PIN. Try the PIN you set at alderbank.local.");
      setPinEntry("");
      return;
    }
    playOrionSfx("confirm");
    setUnlocked(true);
    setStatusTone("ok");
    setStatusMsg("PIN verified. Select Withdraw or Deposit below.");
  };

  const runWithdraw = (cents: number) => {
    const res = onWithdraw(pinEntry, cents);
    playOrionSfx(res.ok ? "cash" : "error");
    setStatusTone(res.ok ? "ok" : "error");
    setStatusMsg(res.message);
  };

  const runDeposit = (cents: number) => {
    const res = onDeposit(pinEntry, cents);
    playOrionSfx(res.ok ? "cash" : "error");
    setStatusTone(res.ok ? "ok" : "error");
    setStatusMsg(res.message);
  };

  return (
    <div
      className="atm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="AlderBank First Savings ATM"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="atm-bezel">
        <header className="atm-head">
          <div className="atm-head__brand">
            <Landmark size={18} />
            <div>
              <h2>AlderBank First Savings — Alder Ave. ATM</h2>
              <span>24-Hour Cash Dispenser &amp; Deposit Terminal · No Student Fee</span>
            </div>
          </div>
          <button
            type="button"
            className="atm-close-btn"
            onClick={onClose}
            aria-label="Leave ATM"
          >
            <X size={16} />
            <span>Step Back</span>
          </button>
        </header>

        <div className="atm-screen">
          {alderBank.cardStatus !== "active" ? (
            <div className="atm-locked-notice">
              <div className="atm-locked-notice__icon">
                <CreditCard size={28} />
              </div>
              <h3>No Active AlderBank Card Inserted</h3>
              {alderBank.cardStatus === "none" && (
                <p>
                  Apply for a free Student Debit Card online at{" "}
                  <strong>alderbank.local</strong> from your Room 206 or Library PC.
                  Once mailed and activated, you can withdraw your online earnings here.
                </p>
              )}
              {alderBank.cardStatus === "mail_in_transit" && (
                <p>
                  Your AlderBank Debit Card envelope is currently in transit to{" "}
                  <strong>Cedarway Room 206&apos;s Upper Landing Mailbox</strong>. Check
                  your hallway mailbox shortly!
                </p>
              )}
              {alderBank.cardStatus === "in_mailbox" && (
                <p>
                  Your sealed AlderBank Debit Card has arrived in{" "}
                  <strong>Room 206&apos;s Upper Landing Mailbox</strong>! Collect it
                  from the hallway first, then activate it at <strong>alderbank.local</strong>.
                </p>
              )}
              {alderBank.cardStatus === "delivered_unactivated" && (
                <p>
                  You have your physical card in hand, but it isn&apos;t activated yet.
                  Visit <strong>alderbank.local</strong> on your PC and enter your 4-digit
                  PIN to activate it before using this ATM.
                </p>
              )}
              <div className="atm-locked-notice__wallet">
                <span>Current Pocket Cash:</span>
                <strong>{fmt(pocketCashCents)}</strong>
              </div>
            </div>
          ) : !unlocked ? (
            <div className="atm-pin-stage">
              <div className="atm-pin-info">
                <div className="atm-card-chip">
                  <CreditCard size={16} />
                  <span>Card Inserted · •••• {alderBank.cardLast4}</span>
                </div>
                <h3>Enter Your 4-Digit AlderBank PIN</h3>
                <p>
                  Use the keypad to unlock your Student Checking account and withdraw
                  cleared online earnings into pocket cash.
                </p>

                <div className="atm-pin-dots" aria-label="PIN entry progress">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={
                        idx < pinEntry.length
                          ? "atm-pin-dot atm-pin-dot--filled"
                          : "atm-pin-dot"
                      }
                    >
                      {idx < pinEntry.length ? "•" : ""}
                    </span>
                  ))}
                </div>

                {statusMsg && (
                  <div
                    className={`atm-msg ${
                      statusTone === "error" ? "atm-msg--error" : "atm-msg--ok"
                    }`}
                  >
                    {statusMsg}
                  </div>
                )}
              </div>

              <div className="atm-keypad" role="group" aria-label="ATM Numeric Keypad">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="atm-key"
                    onClick={() => handleDigit(d)}
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  className="atm-key atm-key--muted"
                  onClick={handleBackspace}
                  aria-label="Backspace"
                >
                  <Delete size={15} />
                </button>
                <button
                  type="button"
                  className="atm-key"
                  onClick={() => handleDigit("0")}
                >
                  0
                </button>
                <button
                  type="button"
                  className="atm-key atm-key--enter"
                  disabled={pinEntry.length !== 4}
                  onClick={handleUnlock}
                >
                  <Lock size={14} />
                  <span>OK</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="atm-account-stage">
              <div className="atm-balances-strip">
                <div className="atm-bal-cell">
                  <span>Cleared Bank Balance</span>
                  <strong>{fmt(alderBank.availableBalanceCents)}</strong>
                </div>
                <div className="atm-bal-cell">
                  <span>Pending Clearing</span>
                  <strong>{fmt(pendingCents)}</strong>
                </div>
                <div className="atm-bal-cell atm-bal-cell--pocket">
                  <span>Pocket Cash Wallet</span>
                  <strong>{fmt(pocketCashCents)}</strong>
                </div>
              </div>

              <div className="atm-mode-tabs">
                <button
                  type="button"
                  className={`atm-tab ${mode === "withdraw" ? "atm-tab--active" : ""}`}
                  onClick={() => {
                    playOrionSfx("click");
                    setMode("withdraw");
                    setStatusMsg(null);
                  }}
                >
                  <ArrowDownToLine size={15} />
                  <span>Withdraw Cash</span>
                </button>
                <button
                  type="button"
                  className={`atm-tab ${mode === "deposit" ? "atm-tab--active" : ""}`}
                  onClick={() => {
                    playOrionSfx("click");
                    setMode("deposit");
                    setStatusMsg(null);
                  }}
                >
                  <ArrowUpFromLine size={15} />
                  <span>Deposit Cash to Card</span>
                </button>
              </div>

              {statusMsg && (
                <div
                  className={`atm-msg ${
                    statusTone === "error" ? "atm-msg--error" : "atm-msg--ok"
                  }`}
                >
                  <ShieldCheck size={15} />
                  <span>{statusMsg}</span>
                </div>
              )}

              {mode === "withdraw" ? (
                <div className="atm-action-grid">
                  {WITHDRAW_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className="atm-amount-btn"
                      disabled={alderBank.availableBalanceCents < amt}
                      onClick={() => runWithdraw(amt)}
                    >
                      <strong>Withdraw {fmt(amt)}</strong>
                      <span>Dispense bills to wallet</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="atm-amount-btn atm-amount-btn--wide"
                    disabled={alderBank.availableBalanceCents <= 0}
                    onClick={() => runWithdraw(alderBank.availableBalanceCents)}
                  >
                    <strong>
                      Withdraw All Cleared ({fmt(alderBank.availableBalanceCents)})
                    </strong>
                    <span>Empty cleared checking balance into pocket cash</span>
                  </button>
                </div>
              ) : (
                <div className="atm-action-grid">
                  {DEPOSIT_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className="atm-amount-btn"
                      disabled={pocketCashCents < amt}
                      onClick={() => runDeposit(amt)}
                    >
                      <strong>Deposit {fmt(amt)}</strong>
                      <span>Fund AlderBank Card for online bids</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="atm-amount-btn atm-amount-btn--wide"
                    disabled={pocketCashCents <= 0}
                    onClick={() => runDeposit(pocketCashCents)}
                  >
                    <strong>Deposit All Pocket Cash ({fmt(pocketCashCents)})</strong>
                    <span>Move physical bills into your AlderBank account</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
