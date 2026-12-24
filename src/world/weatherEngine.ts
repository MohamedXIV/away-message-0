export type WeatherCondition =
  | "clear"
  | "partly_cloudy"
  | "overcast"
  | "light_rain"
  | "autumn_breeze";

export interface WeatherSnapshot {
  readonly condition: WeatherCondition;
  readonly label: string;
  readonly icon: string;
  readonly temperatureC: number;
  readonly precipitationIntensity: number;
  readonly windIntensity: number;
  readonly outdoorEnergyPenalty: number;
}

const WEATHER_SLOTS: readonly {
  readonly condition: WeatherCondition;
  readonly label: string;
  readonly icon: string;
  readonly precipitationIntensity: number;
  readonly windIntensity: number;
  readonly outdoorEnergyPenalty: number;
  readonly tempOffsetC: number;
}[] = [
  {
    condition: "clear",
    label: "Crisp & Clear",
    icon: "☀",
    precipitationIntensity: 0,
    windIntensity: 0.15,
    outdoorEnergyPenalty: 0,
    tempOffsetC: 2,
  },
  {
    condition: "partly_cloudy",
    label: "Partly Cloudy",
    icon: "⛅",
    precipitationIntensity: 0,
    windIntensity: 0.28,
    outdoorEnergyPenalty: 0,
    tempOffsetC: 0,
  },
  {
    condition: "autumn_breeze",
    label: "Autumn Breeze",
    icon: "🍃",
    precipitationIntensity: 0,
    windIntensity: 0.55,
    outdoorEnergyPenalty: 0,
    tempOffsetC: -1,
  },
  {
    condition: "overcast",
    label: "Overcast",
    icon: "☁",
    precipitationIntensity: 0,
    windIntensity: 0.35,
    outdoorEnergyPenalty: 0,
    tempOffsetC: -2,
  },
  {
    condition: "light_rain",
    label: "Light Rain",
    icon: "🌧",
    precipitationIntensity: 0.65,
    windIntensity: 0.45,
    outdoorEnergyPenalty: 2,
    tempOffsetC: -3,
  },
];

/**
 * Deterministic Autumn 2005 weather cycle advancing smoothly in 6-hour blocks.
 */
export function resolveWeatherForTime(totalGameMinutes: number): WeatherSnapshot {
  const safeMinutes = Math.max(0, Math.floor(totalGameMinutes));
  const blockIndex = Math.floor(safeMinutes / 360);
  const minuteOfDay = safeMinutes % 1440;
  const hour = Math.floor(minuteOfDay / 60);

  // Day 1 morning (block 1) starts crisp & clear; later blocks cycle through clouds, breeze, and rain
  const pattern = [0, 0, 1, 2, 4, 1, 3, 2, 4, 0];
  const slotIndex = pattern[blockIndex % pattern.length] ?? 0;
  const slot = WEATHER_SLOTS[slotIndex] ?? WEATHER_SLOTS[0];

  // Realistic October diurnal curve (cool morning/night ~12C, mild afternoon ~19C)
  const diurnalBase =
    hour >= 12 && hour < 17
      ? 19
      : hour >= 8 && hour < 12
        ? 15
        : hour >= 17 && hour < 21
          ? 16
          : 12;

  return {
    condition: slot.condition,
    label: slot.label,
    icon: slot.icon,
    temperatureC: diurnalBase + slot.tempOffsetC,
    precipitationIntensity: slot.precipitationIntensity,
    windIntensity: slot.windIntensity,
    outdoorEnergyPenalty: slot.outdoorEnergyPenalty,
  };
}
