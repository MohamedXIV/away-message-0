import type { ReactNode } from "react";
import { Power } from "lucide-react";

export interface CrtDesktopModalProps {
  readonly modelLabel: string;
  readonly isPersonalDesk?: boolean;
  readonly onStepAway: () => void;
  readonly children: ReactNode;
}

export function CrtDesktopModal({
  modelLabel,
  onStepAway,
  children,
}: CrtDesktopModalProps) {
  return (
    <div
      className="crt-modal"
      role="dialog"
      aria-modal="true"
      aria-label="In-world Orion CRT desktop computer"
    >
      <div className="crt-chassis crt-chassis--curved">
        <div className="crt-screen-frame">
          <div className="crt-screen-content">{children}</div>
          <div className="crt-scanlines" aria-hidden="true" />
          <div className="crt-glare" aria-hidden="true" />
        </div>

        <div className="crt-chin">
          <span className="crt-brand">{modelLabel}</span>
          <span className="crt-orion-badge" aria-hidden="true">
            ORION
          </span>
          <div className="crt-chin__controls">
            <span className="crt-vent" aria-hidden="true" />
            <span className="crt-led" aria-label="Power LED on" />
            <button
              type="button"
              className="crt-power-btn"
              onClick={onStepAway}
            >
              <Power size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>Step Away</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
