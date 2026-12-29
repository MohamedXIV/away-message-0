import {
  ArrowRight,
  Bus,
  Cloud,
  CloudRain,
  DoorOpen,
  Footprints,
  Sun,
} from "lucide-react";

import { formatMinuteOfDay } from "../../world/schedule";
import { formatCurrencyCents } from "../../world/transit";
import type { RouteEstimate } from "../../world/travelRoutes";
import type { WeatherCondition } from "../../world/weatherEngine";

export type TravelOverlayPhase = "entering" | "active" | "exiting";

export interface TravelLoadingOverlayProps {
  readonly route: RouteEstimate;
  readonly phase: TravelOverlayPhase;
  readonly progress: number;
  readonly startTotalMinutes: number;
  readonly weatherCondition: WeatherCondition;
  readonly weatherLabel: string;
  readonly temperatureC: number;
  readonly sceneReady: boolean;
  readonly reducedMotion: boolean;
}

function WeatherGlyph({ condition }: { readonly condition: WeatherCondition }) {
  if (condition === "light_rain") {
    return <CloudRain size={14} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (condition === "overcast") {
    return <Cloud size={14} strokeWidth={1.7} aria-hidden="true" />;
  }
  return <Sun size={14} strokeWidth={1.7} aria-hidden="true" />;
}

/**
 * Tiered preload-gated travel loading curtain.
 * - `room_fade`: brisk twilight veil for same-building room steps (never flashes white).
 * - `cinematic_transit`: full-screen atmospheric transit plate with distance, mode,
 *   weather, and a live-ticking in-game clock advancing to real arrival time.
 */
export function TravelLoadingOverlay({
  route,
  phase,
  progress,
  startTotalMinutes,
  weatherCondition,
  weatherLabel,
  temperatureC,
  sceneReady,
  reducedMotion,
}: TravelLoadingOverlayProps) {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const phaseClass =
    phase === "exiting"
      ? "travel-overlay--exiting"
      : phase === "active"
        ? "travel-overlay--active"
        : "travel-overlay--entering";

  if (route.transitionKind === "room_fade") {
    return (
      <div
        className={`travel-veil ${phaseClass} ${reducedMotion ? "travel-overlay--reduced" : ""}`}
        role="status"
        aria-live="polite"
        aria-label={`Moving to ${route.toLabel}`}
      >
        <div className="travel-veil__caption">
          <DoorOpen size={15} strokeWidth={1.6} aria-hidden="true" />
          <span className="travel-veil__dest">{route.toLabel}</span>
          <span className="travel-veil__sep" aria-hidden="true">
            ·
          </span>
          <span className="travel-veil__meta">
            {sceneReady
              ? `${route.formattedDistance} · ${route.travelMinutes} min`
              : "Preparing scene..."}
          </span>
        </div>
      </div>
    );
  }

  const liveTotalMinutes =
    startTotalMinutes + route.travelMinutes * clampedProgress;
  const liveClockText = formatMinuteOfDay(Math.floor(liveTotalMinutes) % 1440);

  const ModeIcon =
    route.mode === "bus"
      ? Bus
      : route.mode === "indoor"
        ? DoorOpen
        : Footprints;

  const modeHeading =
    route.mode === "bus"
      ? "Alderbrook Municipal Transit"
      : "Walking Through Alderbrook";

  const durationDetail =
    route.mode === "bus"
      ? route.waitMinutes > 0
        ? `${route.waitMinutes}m wait + ${route.rideMinutes}m ride`
        : `${route.rideMinutes} min ride`
      : `${route.travelMinutes} min walk`;

  const metaParts: string[] = [route.formattedDistance, durationDetail];
  if (route.fareCents !== undefined && route.fareCents > 0) {
    metaParts.push(formatCurrencyCents(route.fareCents));
  }
  if (route.weatherAdjusted) {
    metaParts.push("Rain pace");
  }
  metaParts.push(`Arrives ${route.arrivalFormatted}`);

  return (
    <div
      className={`travel-curtain travel-curtain--${weatherCondition} ${phaseClass} ${reducedMotion ? "travel-overlay--reduced" : ""}`}
      role="status"
      aria-live="polite"
      aria-label={`Traveling from ${route.fromLabel} to ${route.toLabel}`}
    >
      <div className="travel-card">
        <div className="travel-card__top">
          <span className="travel-card__eyebrow">
            <ModeIcon size={15} strokeWidth={1.7} aria-hidden="true" />
            <span>{modeHeading}</span>
          </span>
          <span className="travel-card__weather">
            <WeatherGlyph condition={weatherCondition} />
            <span>{`${weatherLabel} · ${temperatureC}°C`}</span>
          </span>
        </div>

        <div className="travel-card__route">
          <span className="travel-card__origin">{route.fromLabel}</span>
          <ArrowRight
            size={16}
            strokeWidth={1.6}
            className="travel-card__arrow"
            aria-hidden="true"
          />
          <strong className="travel-card__destination">{route.toLabel}</strong>
        </div>

        <p className="travel-card__meta">{metaParts.join(" · ")}</p>

        <div className="travel-card__progress-block">
          <div className="travel-card__clock-row">
            <span className="travel-card__clock-edge">
              {route.startFormatted}
            </span>
            <span className="travel-card__clock-live">{liveClockText}</span>
            <span className="travel-card__clock-edge">
              {route.arrivalFormatted}
            </span>
          </div>
          <div className="travel-card__track" aria-hidden="true">
            <div
              className="travel-card__fill"
              style={{ transform: `scaleX(${clampedProgress})` }}
            />
          </div>
        </div>

        <p className="travel-card__flavor">
          {sceneReady
            ? `Arriving at ${route.toLabel}...`
            : clampedProgress >= 0.88
              ? `Preparing ${route.toLabel}...`
              : route.transitFlavorLine}
        </p>
      </div>
    </div>
  );
}
