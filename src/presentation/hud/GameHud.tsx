import {
  Cloud,
  CloudRain,
  Pause,
  Play,
  Sun,
} from "lucide-react";

import {
  CLOCK_SPEED_OPTIONS,
  type ClockSpeedMultiplier,
} from "../../simulation/clock/worldClock";
import type { MotelLeaseProjection } from "../../simulation/motelLease";
import { formatCurrencyCents } from "../../world/transit";
import type { WeatherCondition } from "../../world/weatherEngine";

export type HudDrawerKey =
  | "map"
  | "actions"
  | "bag"
  | "journal"
  | "character"
  | "settings";

export interface GameHudProps {
  readonly formattedDay: string;
  readonly formattedTime: string;
  readonly weatherCondition: WeatherCondition;
  readonly weatherLabel: string;
  readonly temperatureC: number;
  readonly paused: boolean;
  readonly speedMultiplier: ClockSpeedMultiplier;
  readonly primaryPlaceLabel: string;
  readonly secondaryPlaceLabel: string;
  readonly cashCents: number;
  readonly motelLease: MotelLeaseProjection;
  readonly energy: number;
  readonly hunger: number;
  readonly stress: number;
  readonly moodLabel: string;
  readonly studyEfficiencyPct: number;
  readonly examBadge: string;
  readonly activeObjectiveLabel: string | null;
  readonly completedObjectives: number;
  readonly totalObjectives: number;
  readonly innerThought: string | null;
  readonly showBottomHints: boolean;
  readonly activeDrawer: HudDrawerKey | null;
  readonly onTogglePause: () => void;
  readonly onSelectSpeed: (speed: ClockSpeedMultiplier) => void;
  readonly onToggleDrawer: (drawer: HudDrawerKey) => void;
  readonly onOpenPauseMenu: () => void;
}

function WeatherGlyph({ condition }: { readonly condition: WeatherCondition }) {
  if (condition === "light_rain") {
    return <CloudRain size={17} strokeWidth={1.65} aria-hidden="true" />;
  }
  if (condition === "overcast") {
    return <Cloud size={17} strokeWidth={1.65} aria-hidden="true" />;
  }
  return <Sun size={17} strokeWidth={1.65} aria-hidden="true" />;
}

export function GameHud({
  formattedDay,
  formattedTime,
  weatherCondition,
  weatherLabel,
  temperatureC,
  paused,
  speedMultiplier,
  primaryPlaceLabel,
  secondaryPlaceLabel,
  cashCents,
  motelLease,
  energy,
  hunger,
  stress,
  moodLabel,
  studyEfficiencyPct,
  examBadge,
  activeObjectiveLabel,
  completedObjectives,
  totalObjectives,
  innerThought,
  showBottomHints,
  activeDrawer,
  onTogglePause,
  onSelectSpeed,
  onToggleDrawer,
  onOpenPauseMenu,
}: GameHudProps) {
  const clampedEnergy = Math.max(0, Math.min(100, Math.round(energy)));
  const energyToneClass =
    clampedEnergy <= 25
      ? "hud-meter__fill hud-meter__fill--low"
      : clampedEnergy <= 55
        ? "hud-meter__fill hud-meter__fill--mid"
        : "hud-meter__fill";

  const rentToneClass =
    motelLease.status === "overdue"
      ? "hud-rent hud-rent--overdue"
      : motelLease.status === "due_soon"
        ? "hud-rent hud-rent--due"
        : "hud-rent";

  const rentStatusLabel =
    motelLease.status === "overdue"
      ? "Overdue"
      : motelLease.status === "due_soon"
        ? `Due in ${Math.max(0, motelLease.daysUntilDue)}d`
        : `Paid · Next due Day ${motelLease.nextDueDay}`;

  const rentShortLabel =
    motelLease.status === "overdue"
      ? `Rent Overdue ${formatCurrencyCents(motelLease.weeklyRentCents)}`
      : motelLease.status === "due_soon"
        ? `Rent Due ${Math.max(0, motelLease.daysUntilDue)}d · ${formatCurrencyCents(motelLease.weeklyRentCents)}`
        : `Rent ${formatCurrencyCents(motelLease.weeklyRentCents)} · ${Math.max(0, motelLease.daysUntilDue)}d`;

  return (
    <>
      <header className="game-hud" aria-label="Game status HUD">
        <div className="game-hud__left">
          <div className="hud-editorial-clock">
            <div className="hud-date-block">
              <span className="hud-calendar__day">{formattedDay}</span>
              <strong className="hud-calendar__time">{formattedTime}</strong>
            </div>

            <div
              className="hud-weather-block"
              title={`${weatherLabel} · ${temperatureC}°C`}
            >
              <WeatherGlyph condition={weatherCondition} />
              <div className="hud-weather-block__copy">
                <span>{weatherLabel}</span>
                <small>{`${temperatureC}°C`}</small>
              </div>
            </div>
          </div>

          <div className="hud-place-block">
            <strong className="hud-place-primary">{primaryPlaceLabel}</strong>
            {secondaryPlaceLabel && (
              <span className="hud-place-secondary">{secondaryPlaceLabel}</span>
            )}
          </div>

          <button
            type="button"
            className="hud-objective"
            onClick={() => onToggleDrawer("journal")}
            title="Open Journal & Daily Goals (Tab)"
          >
            <span>
              {activeObjectiveLabel
                ? `${activeObjectiveLabel} (${completedObjectives}/${totalObjectives})`
                : `All goals complete (${completedObjectives}/${totalObjectives})`}
            </span>
          </button>
        </div>

        <div className="game-hud__right">
          <div className="hud-stats-row">
            <span className="hud-cash">{formatCurrencyCents(cashCents)}</span>
            <span className="hud-sep" aria-hidden="true">·</span>
            <span
              className={rentToneClass}
              title={`${motelLease.motelName} ${motelLease.roomLabel} — ${rentStatusLabel}`}
            >
              {rentShortLabel}
            </span>
            <span className="hud-sep" aria-hidden="true">·</span>
            <div
              className="hud-meter"
              title={`Energy ${clampedEnergy}% · Hunger ${Math.round(hunger)}% · Stress ${Math.round(stress)}%`}
            >
              <span className="hud-meter__label">EN</span>
              <div className="hud-meter__track">
                <div
                  className={energyToneClass}
                  style={{ width: `${clampedEnergy}%` }}
                />
              </div>
            </div>
            <span className="hud-sep" aria-hidden="true">·</span>
            <span
              className="hud-stat-text"
              title={`Study efficiency ${studyEfficiencyPct}%`}
            >
              {moodLabel}
            </span>
            <span className="hud-sep" aria-hidden="true">·</span>
            <span className="hud-stat-text hud-stat-text--accent">
              {examBadge}
            </span>
          </div>

          <div className="hud-controls-row">
            <div className="hud-speed" role="group" aria-label="Simulation speed">
              <button
                type="button"
                className={
                  paused
                    ? "hud-speed__btn hud-speed__btn--active"
                    : "hud-speed__btn"
                }
                onClick={onTogglePause}
                aria-label={paused ? "Resume clock" : "Pause clock"}
              >
                {paused ? (
                  <Play size={11} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Pause size={11} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
              {CLOCK_SPEED_OPTIONS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  className={
                    !paused && speedMultiplier === speed
                      ? "hud-speed__btn hud-speed__btn--active"
                      : "hud-speed__btn"
                  }
                  onClick={() => onSelectSpeed(speed)}
                >
                  {`${speed}x`}
                </button>
              ))}
            </div>
          </div>

          <nav className="hud-nav" aria-label="Game menus">
            {(
              [
                ["map", "Map"],
                ["actions", "Actions"],
                ["bag", "Bag"],
                ["journal", "Journal"],
                ["character", "Profile"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={
                  activeDrawer === key
                    ? "hud-nav__btn hud-nav__btn--active"
                    : "hud-nav__btn"
                }
                onClick={() => onToggleDrawer(key)}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              className="hud-nav__btn hud-nav__btn--menu"
              onClick={onOpenPauseMenu}
              aria-label="Open pause menu"
            >
              Menu
            </button>
          </nav>
        </div>
      </header>

      {showBottomHints && (
        <>
          {innerThought && (
            <p className="hud-inner-thought" aria-live="polite">
              {innerThought}
            </p>
          )}

          <div className="hud-keyhints" aria-label="Keyboard shortcuts">
            <button
              type="button"
              className="hud-keyhint-btn"
              onClick={() => onToggleDrawer("journal")}
            >
              <kbd>Tab</kbd>
              <span>Journal</span>
            </button>
            <button
              type="button"
              className="hud-keyhint-btn"
              onClick={() => onToggleDrawer("map")}
            >
              <kbd>M</kbd>
              <span>Map</span>
            </button>
            <button
              type="button"
              className="hud-keyhint-btn"
              onClick={() => onToggleDrawer("bag")}
            >
              <kbd>I</kbd>
              <span>Inventory</span>
            </button>
            <button
              type="button"
              className="hud-keyhint-btn"
              onClick={onOpenPauseMenu}
            >
              <kbd>Esc</kbd>
              <span>Menu</span>
            </button>
          </div>
        </>
      )}
    </>
  );
}
