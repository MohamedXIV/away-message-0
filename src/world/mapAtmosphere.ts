import {
  evaluateDayPhaseLighting,
  type DayPhaseLightingState,
} from "./sceneAnchors";
import type { WeatherCondition } from "./weatherEngine";

export interface TownMapAtmosphere {
  readonly phase: DayPhaseLightingState["phase"];
  readonly phaseLabel: string;
  readonly plateFilter: string;
  readonly tintOverlay: string;
  readonly vignetteOverlay: string;
  readonly lanternOpacity: number;
  readonly moonShimmerOpacity: number;
  readonly isRaining: boolean;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

/**
 * Pure deterministic time-of-day + weather lighting model for the illustrated
 * Alderbrook town map. Smoothly transitions the town plate across dawn, morning,
 * afternoon, sunset, and night while driving warm town streetlamps, motel neon,
 * café lanterns, and river moonlight.
 */
export function computeTownMapAtmosphere(
  minuteOfDay: number,
  weather: WeatherCondition,
): TownMapAtmosphere {
  const normalizedMinutes = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = normalizedMinutes / 60;
  const dayPhase = evaluateDayPhaseLighting(normalizedMinutes, weather, false);

  let brightness: number;
  let contrast: number;
  let saturate: number;
  let sepia = 0;
  let hueRotateDeg = 0;
  let tintOverlay: string;
  let vignetteOverlay: string;
  let lanternOpacity: number;
  let moonShimmerOpacity: number;

  if (hour >= 5 && hour < 7.5) {
    // Dawn -> Early Morning
    const t = (hour - 5) / 2.5;
    brightness = lerp(0.68, 0.98, t);
    contrast = lerp(1.07, 1.02, t);
    saturate = lerp(0.92, 1.04, t);
    sepia = lerp(0.14, 0.04, t);
    hueRotateDeg = lerp(-8, 0, t);
    tintOverlay = `linear-gradient(180deg, rgba(52, 68, 118, ${lerp(0.36, 0.08, t).toFixed(2)}) 0%, rgba(242, 158, 108, ${lerp(0.24, 0.08, t).toFixed(2)}) 100%)`;
    vignetteOverlay = `radial-gradient(ellipse at center, transparent 48%, rgba(16, 18, 34, ${lerp(0.54, 0.28, t).toFixed(2)}) 100%)`;
    lanternOpacity = lerp(0.76, 0.06, t);
    moonShimmerOpacity = lerp(0.32, 0, t);
  } else if (hour >= 7.5 && hour < 12) {
    // Morning
    const t = (hour - 7.5) / 4.5;
    brightness = lerp(0.98, 1.04, t);
    contrast = 1.02;
    saturate = lerp(1.03, 1.06, t);
    tintOverlay =
      "linear-gradient(180deg, rgba(164, 210, 255, 0.11) 0%, rgba(255, 236, 198, 0.06) 100%)";
    vignetteOverlay =
      "radial-gradient(ellipse at center, transparent 56%, rgba(20, 18, 20, 0.24) 100%)";
    lanternOpacity = 0;
    moonShimmerOpacity = 0;
  } else if (hour >= 12 && hour < 16.5) {
    // Crisp Afternoon
    const t = (hour - 12) / 4.5;
    brightness = lerp(1.04, 1.01, t);
    contrast = 1.03;
    saturate = lerp(1.05, 1.1, t);
    sepia = lerp(0.02, 0.08, t);
    tintOverlay = `linear-gradient(160deg, rgba(255, 232, 178, ${lerp(0.06, 0.14, t).toFixed(2)}) 0%, rgba(226, 162, 104, ${lerp(0.04, 0.11, t).toFixed(2)}) 100%)`;
    vignetteOverlay =
      "radial-gradient(ellipse at center, transparent 54%, rgba(22, 16, 14, 0.28) 100%)";
    lanternOpacity = lerp(0, 0.14, t);
    moonShimmerOpacity = 0;
  } else if (hour >= 16.5 && hour < 20) {
    // Sunset / Golden Hour -> Deep Dusk
    const t = (hour - 16.5) / 3.5;
    brightness = lerp(0.96, 0.54, t);
    contrast = lerp(1.06, 1.12, t);
    saturate = lerp(1.16, 0.84, t);
    sepia = lerp(0.18, 0.04, t);
    hueRotateDeg = lerp(-12, 10, t);
    tintOverlay = `linear-gradient(180deg, rgba(${Math.round(lerp(132, 18, t))}, ${Math.round(lerp(56, 30, t))}, ${Math.round(lerp(88, 72, t))}, ${lerp(0.24, 0.46, t).toFixed(2)}) 0%, rgba(${Math.round(lerp(245, 28, t))}, ${Math.round(lerp(144, 38, t))}, ${Math.round(lerp(66, 78, t))}, ${lerp(0.24, 0.34, t).toFixed(2)}) 100%)`;
    vignetteOverlay = `radial-gradient(ellipse at center, transparent 42%, rgba(10, 12, 26, ${lerp(0.42, 0.68, t).toFixed(2)}) 100%)`;
    lanternOpacity = lerp(0.32, 0.96, t);
    moonShimmerOpacity = lerp(0.05, 0.62, t);
  } else {
    // Night (20:00 -> 05:00)
    brightness = 0.48;
    contrast = 1.13;
    saturate = 0.76;
    sepia = 0.02;
    hueRotateDeg = 14;
    tintOverlay =
      "linear-gradient(180deg, rgba(10, 18, 46, 0.52) 0%, rgba(16, 24, 54, 0.36) 55%, rgba(12, 16, 36, 0.44) 100%)";
    vignetteOverlay =
      "radial-gradient(ellipse at center, transparent 36%, rgba(5, 8, 20, 0.74) 100%)";
    lanternOpacity = 1.0;
    moonShimmerOpacity = 0.72;
  }

  if (weather === "overcast") {
    brightness *= 0.92;
    saturate *= 0.84;
    lanternOpacity = Math.min(1, lanternOpacity + 0.14);
  } else if (weather === "light_rain") {
    brightness *= 0.85;
    saturate *= 0.78;
    contrast *= 1.04;
    lanternOpacity = Math.min(1, lanternOpacity + 0.28);
    moonShimmerOpacity *= 0.55;
  }

  const phaseLabels: Readonly<Record<DayPhaseLightingState["phase"], string>> = {
    dawn: "Dawn",
    morning: "Morning",
    afternoon: "Afternoon",
    sunset: "Sunset",
    night: "Night",
  };

  return {
    phase: dayPhase.phase,
    phaseLabel: phaseLabels[dayPhase.phase],
    plateFilter: `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) sepia(${sepia.toFixed(2)}) hue-rotate(${hueRotateDeg.toFixed(1)}deg)`,
    tintOverlay,
    vignetteOverlay,
    lanternOpacity: clamp01(lanternOpacity),
    moonShimmerOpacity: clamp01(moonShimmerOpacity),
    isRaining: weather === "light_rain",
  };
}
