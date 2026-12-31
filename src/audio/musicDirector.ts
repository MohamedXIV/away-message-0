import type { WeatherCondition } from "../world/weatherEngine";

export type MusicTrackId =
  | "bgm_room206"
  | "bgm_romance"
  | "bgm_payday"
  | "bgm_heavy_rain"
  | "bgm_late_night"
  | "bgm_solitude"
  | "bgm_cafe"
  | "bgm_midnight_56k"
  | "bgm_cedarway_neon"
  | "bgm_ridge_dusk";

export type AdaptiveMusicReason =
  | "retroamp_override"
  | "title_screen"
  | "cash_windfall"
  | "romance_dialogue"
  | "pc_or_hardware_shop"
  | "heavy_rain"
  | "solitude_moment"
  | "late_night"
  | "location_cafe"
  | "location_school"
  | "location_neighborhood"
  | "location_home";

export interface MusicTrackDefinition {
  readonly trackId: MusicTrackId;
  readonly title: string;
  readonly artist: string;
  readonly moodLabel: string;
  readonly url: string;
  readonly loop: boolean;
  readonly defaultGain: number;
}

export const MUSIC_TRACK_CATALOG: Readonly<
  Record<MusicTrackId, MusicTrackDefinition>
> = {
  bgm_room206: {
    trackId: "bgm_room206",
    title: "October Motel",
    artist: "Motel Tape Club",
    moodLabel: "Room 206 · Lo-Fi Indie",
    url: "/audio/music/bgm_room206.mp3",
    loop: true,
    defaultGain: 0.72,
  },
  bgm_romance: {
    trackId: "bgm_romance",
    title: "The Desk by the Window",
    artist: "Alderbrook Ensemble",
    moodLabel: "Warm Closeness · Romance",
    url: "/audio/music/bgm_romance.mp3",
    loop: true,
    defaultGain: 0.78,
  },
  bgm_payday: {
    trackId: "bgm_payday",
    title: "Monday Morning Jackpot",
    artist: "Sunny Side Estates",
    moodLabel: "Payday · Good Fortune",
    url: "/audio/music/bgm_payday.mp3",
    loop: true,
    defaultGain: 0.76,
  },
  bgm_heavy_rain: {
    trackId: "bgm_heavy_rain",
    title: "October's Gray Window",
    artist: "The Quiet Anthology",
    moodLabel: "Heavy Rain · Reflective",
    url: "/audio/music/bgm_heavy_rain.mp3",
    loop: true,
    defaultGain: 0.74,
  },
  bgm_late_night: {
    trackId: "bgm_late_night",
    title: "2 AM Window",
    artist: "Memory of a Room",
    moodLabel: "Late Night · CRT Glow",
    url: "/audio/music/bgm_late_night.mp3",
    loop: true,
    defaultGain: 0.7,
  },
  bgm_solitude: {
    trackId: "bgm_solitude",
    title: "Late October Light",
    artist: "Fading Seasons",
    moodLabel: "Solitude · Quiet Overlook",
    url: "/audio/music/bgm_solitude.mp3",
    loop: true,
    defaultGain: 0.72,
  },
  bgm_cafe: {
    trackId: "bgm_cafe",
    title: "Amber Light at the Steam",
    artist: "Late Afternoon Sessions",
    moodLabel: "Lantern & Steam Café",
    url: "/audio/music/bgm_cafe.mp3",
    loop: true,
    defaultGain: 0.74,
  },
  bgm_midnight_56k: {
    trackId: "bgm_midnight_56k",
    title: "Midnight 56k Synth",
    artist: "Roxy FM Bootleg",
    moodLabel: "Orion OS · 56k Synthwave",
    url: "/audio/music/bgm_midnight_56k.mp3",
    loop: true,
    defaultGain: 0.72,
  },
  bgm_cedarway_neon: {
    trackId: "bgm_cedarway_neon",
    title: "Cedarway Neon Echo",
    artist: "Canal Bridge Trio",
    moodLabel: "Alder Ave. · Twilight Jazz",
    url: "/audio/music/bgm_cedarway_neon.mp3",
    loop: true,
    defaultGain: 0.72,
  },
  bgm_ridge_dusk: {
    trackId: "bgm_ridge_dusk",
    title: "Ridge Track at Dusk (Luca Demo)",
    artist: "Luca (4-Track Cassette)",
    moodLabel: "Alderbrook High · 4-Track Indie",
    url: "/audio/music/bgm_ridge_dusk.mp3",
    loop: true,
    defaultGain: 0.72,
  },
};

export const RETROAMP_TO_BGM_TRACK_MAP: Readonly<Record<string, MusicTrackId>> =
  {
    track_alderbrook_rain: "bgm_room206",
    track_midnight_56k: "bgm_midnight_56k",
    track_cedarway_neon: "bgm_cedarway_neon",
    track_ridge_dusk: "bgm_ridge_dusk",
  };

export interface MusicDirectorInput {
  readonly screen: "title" | "playing" | "paused";
  readonly placeId: string | null;
  readonly spaceId: string | null;
  readonly viewId: string | null;
  readonly hour: number;
  readonly weatherCondition: WeatherCondition;
  readonly precipitationIntensity: number;
  readonly isDialogueOpen: boolean;
  readonly isRomanceDialogue: boolean;
  readonly isPaydayBoostActive: boolean;
  readonly isSolitudeMoment: boolean;
  readonly isDesktopOpen: boolean;
  readonly isByteShopOpen: boolean;
  readonly retroAmpTrackId: string | null;
}

export interface MusicDirectorDecision {
  readonly trackId: MusicTrackId;
  readonly track: MusicTrackDefinition;
  readonly reason: AdaptiveMusicReason;
  readonly duckFactor: number;
  readonly crossfadeSec: number;
}

/**
 * Pure, deterministic priority-based adaptive soundtrack resolver.
 * Priority order:
 * 1. In-world RetroAmp playback
 * 2. Title screen theme
 * 3. Notable cash windfall / payday boost
 * 4. Romance dialogue moments
 * 5. Byte & Circuit PC shop or late Orion OS browsing
 * 6. Heavy rain atmosphere
 * 7. Quiet solitude / window contemplation
 * 8. Late night hours (22:00–04:59)
 * 9. Location base themes (Café, School, Neighborhood, Home)
 */
export function resolveAdaptiveMusic(
  input: MusicDirectorInput,
): MusicDirectorDecision {
  const makeDecision = (
    trackId: MusicTrackId,
    reason: AdaptiveMusicReason,
    crossfadeSec = 1.8,
  ): MusicDirectorDecision => {
    const track = MUSIC_TRACK_CATALOG[trackId];
    let duckFactor = 1.0;
    if (input.screen === "paused") {
      duckFactor = 0.45;
    } else if (input.isRomanceDialogue) {
      duckFactor = 0.85;
    } else if (input.isDialogueOpen) {
      duckFactor = 0.62;
    }
    return {
      trackId,
      track,
      reason,
      duckFactor,
      crossfadeSec,
    };
  };

  if (input.retroAmpTrackId) {
    const mapped =
      RETROAMP_TO_BGM_TRACK_MAP[input.retroAmpTrackId] ?? "bgm_room206";
    return makeDecision(mapped, "retroamp_override", 0.8);
  }

  if (input.screen === "title") {
    return makeDecision("bgm_room206", "title_screen", 1.5);
  }

  if (input.isPaydayBoostActive) {
    return makeDecision("bgm_payday", "cash_windfall", 1.1);
  }

  if (input.isRomanceDialogue) {
    return makeDecision("bgm_romance", "romance_dialogue", 1.6);
  }

  const isLateNight = input.hour >= 22 || input.hour < 5;
  const isInternetCafe =
    input.viewId === "view_neighborhood_internet_cafe" ||
    input.viewId === "focus_internet_cafe_pc";
  if (input.isByteShopOpen || isInternetCafe || (input.isDesktopOpen && isLateNight)) {
    return makeDecision("bgm_midnight_56k", "pc_or_hardware_shop", 1.5);
  }

  const isHeavyRain =
    input.weatherCondition === "light_rain" &&
    input.precipitationIntensity >= 0.6;
  if (isHeavyRain && input.placeId !== "place_starlight_cafe") {
    return makeDecision("bgm_heavy_rain", "heavy_rain", 2.4);
  }

  if (input.isSolitudeMoment) {
    return makeDecision("bgm_solitude", "solitude_moment", 2.2);
  }

  if (isLateNight) {
    return makeDecision("bgm_late_night", "late_night", 2.4);
  }

  if (
    input.placeId === "place_starlight_cafe" ||
    input.viewId === "view_starlight_cafe"
  ) {
    return makeDecision("bgm_cafe", "location_cafe", 1.8);
  }

  if (input.placeId === "place_school") {
    return makeDecision("bgm_ridge_dusk", "location_school", 1.8);
  }

  if (input.placeId === "place_neighborhood") {
    return makeDecision("bgm_cedarway_neon", "location_neighborhood", 1.8);
  }

  return makeDecision("bgm_room206", "location_home", 2.0);
}
