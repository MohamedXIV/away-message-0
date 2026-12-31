import type { ReactNode } from "react";
import { Power } from "lucide-react";

import type { MonitorSpec } from "../../computer/hardwareSystem";

export interface CrtDesktopModalProps {
  readonly modelLabel: string;
  readonly isPersonalDesk?: boolean;
  readonly monitorSpec?: MonitorSpec;
  readonly hddBusy?: boolean;
  readonly onStepAway: () => void;
  readonly children: ReactNode;
}

export function CrtDesktopModal({
  modelLabel,
  monitorSpec,
  hddBusy = false,
  onStepAway,
  children,
}: CrtDesktopModalProps) {
  const monitorKind = monitorSpec?.kind ?? "crt_curved_14";
  const isLcd = monitorKind === "lcd_early_15";
  const chassisClass = isLcd
    ? "crt-chassis crt-chassis--lcd"
    : monitorKind === "crt_flat_17"
      ? "crt-chassis crt-chassis--flat-crt"
      : monitorKind === "crt_standard_15"
        ? "crt-chassis crt-chassis--standard-crt"
        : "crt-chassis crt-chassis--curved";

  const scanlineOpacity = isLcd
    ? 0
    : monitorSpec
      ? Math.min(0.42, monitorSpec.scanlineIntensity * 0.48)
      : 0.26;
  const vignetteOpacity = isLcd
    ? 0.08
    : monitorSpec
      ? Math.min(0.68, 0.14 + monitorSpec.curvature * 0.56)
      : 0.45;
  const bloomOpacity = isLcd
    ? 0
    : monitorSpec
      ? Math.min(0.32, monitorSpec.bloomIntensity * 0.34)
      : 0.18;
  const hasFlicker = !isLcd && Boolean(monitorSpec?.flicker);

  return (
    <div
      className="crt-modal"
      role="dialog"
      aria-modal="true"
      aria-label="In-world Orion desktop computer"
    >
      <div className={chassisClass}>
        <div
          className={`crt-screen-frame${hasFlicker ? " crt-screen-frame--flicker" : ""}`}
        >
          <div className="crt-screen-content">{children}</div>
          {scanlineOpacity > 0 && (
            <div
              className="crt-scanlines"
              style={{ opacity: scanlineOpacity }}
              aria-hidden="true"
            />
          )}
          {!isLcd && (
            <div
              className="crt-aperture"
              style={{ opacity: Math.min(0.2, scanlineOpacity * 0.65) }}
              aria-hidden="true"
            />
          )}
          {bloomOpacity > 0 && (
            <div
              className="crt-bloom"
              style={{ opacity: bloomOpacity }}
              aria-hidden="true"
            />
          )}
          <div
            className="crt-vignette"
            style={{ opacity: vignetteOpacity }}
            aria-hidden="true"
          />
          {!isLcd && <div className="crt-glare" aria-hidden="true" />}
        </div>

        <div className="crt-chin">
          <span className="crt-brand">{modelLabel}</span>
          <span className="crt-orion-badge" aria-hidden="true">
            {isLcd ? "ORION LCD 15" : monitorKind === "crt_flat_17" ? "ORION FLATRON" : "ORION CRT"}
          </span>
          <div className="crt-chin__controls">
            <span className="crt-vent" aria-hidden="true" />
            <span
              className={hddBusy ? "crt-hdd-led crt-hdd-led--active" : "crt-hdd-led"}
              title={hddBusy ? "Hard Drive Busy / Reading Disk" : "Hard Drive Idle"}
              aria-label={hddBusy ? "Hard Drive Active" : "Hard Drive Idle"}
            />
            <span className="crt-led" title="Monitor Power On" aria-label="Power LED on" />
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
