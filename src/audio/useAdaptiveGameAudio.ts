import { useCallback, useEffect, useRef, useState } from "react";

import { syncOrionAudioBusState } from "../desktop/ui/orionAudio";
import type { WeatherSnapshot } from "../world/weatherEngine";
import type {
  SpatialAudioBus,
  SpatialAudioEngine,
  SpatialCueId,
} from "./spatialAudioEngine";

export interface UseAdaptiveGameAudioParams {
  readonly audioRef: React.RefObject<SpatialAudioEngine | null>;
  readonly screen: "title" | "playing" | "paused";
  readonly placeId: string | null;
  readonly spaceId: string | null;
  readonly viewId: string | null;
  readonly hour: number;
  readonly weather: WeatherSnapshot;
  readonly cashCents: number | null;
  readonly isDialogueOpen: boolean;
  readonly isRomanceDialogue: boolean;
  readonly isSolitudeMoment: boolean;
  readonly isDesktopVisible: boolean;
  readonly isByteShopOpen: boolean;
  readonly audioMuted: boolean;
}

export interface AdaptiveNowPlaying {
  readonly title: string;
  readonly mood: string;
}

export function resolvePropToggleCue(propId: string): SpatialCueId {
  if (propId.includes("lamp") || propId.includes("light")) {
    return "cue_light_switch";
  }
  if (propId.includes("blinds")) {
    return "cue_blinds_toggle";
  }
  if (propId.includes("kettle")) {
    return "cue_kettle_boil";
  }
  if (propId.includes("door")) {
    return "cue_door_open";
  }
  if (propId.includes("jacket")) {
    return "cue_wardrobe_rustle";
  }
  return "cue_hotspot_click";
}

export function useAdaptiveGameAudio(params: UseAdaptiveGameAudioParams) {
  const [busVolumes, setBusVolumes] = useState<Record<SpatialAudioBus, number>>(
    {
      master: 0.8,
      music: 0.6,
      ambience: 0.55,
      sfx: 0.85,
      os_ui: 0.75,
    },
  );
  const [retroAmpTrackId, setRetroAmpTrackId] = useState<string | null>(null);
  const [paydayBoostActive, setPaydayBoostActive] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<AdaptiveNowPlaying | null>(null);
  const prevCashCentsRef = useRef<number | null>(null);
  const paydayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    syncOrionAudioBusState(
      params.audioMuted,
      busVolumes.master,
      busVolumes.os_ui,
    );
  }, [params.audioMuted, busVolumes.master, busVolumes.os_ui]);

  useEffect(() => {
    if (params.cashCents === null) return;
    const prev = prevCashCentsRef.current;
    prevCashCentsRef.current = params.cashCents;
    if (prev !== null && params.cashCents - prev >= 2500) {
      params.audioRef.current?.playCue("cue_payday_chime", "sfx");
      setPaydayBoostActive(true);
      if (paydayTimerRef.current !== null) {
        window.clearTimeout(paydayTimerRef.current);
      }
      paydayTimerRef.current = window.setTimeout(() => {
        setPaydayBoostActive(false);
        paydayTimerRef.current = null;
      }, 60_000);
    }
  }, [params.audioRef, params.cashCents]);

  useEffect(() => {
    return () => {
      if (paydayTimerRef.current !== null) {
        window.clearTimeout(paydayTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const engine = params.audioRef.current;
    if (!engine) return;
    const decision = engine.syncAdaptiveMusic({
      screen: params.screen,
      placeId: params.placeId,
      spaceId: params.spaceId,
      viewId: params.viewId,
      hour: params.screen === "title" ? 19 : params.hour,
      weatherCondition:
        params.screen === "title" ? "light_rain" : params.weather.condition,
      precipitationIntensity:
        params.screen === "title" ? 0.35 : params.weather.precipitationIntensity,
      isDialogueOpen: params.isDialogueOpen,
      isRomanceDialogue: params.isRomanceDialogue,
      isPaydayBoostActive: paydayBoostActive,
      isSolitudeMoment: params.isSolitudeMoment,
      isDesktopOpen: params.isDesktopVisible,
      isByteShopOpen: params.isByteShopOpen,
      retroAmpTrackId: params.isDesktopVisible ? retroAmpTrackId : null,
    });
    setNowPlaying({
      title: decision.track.title,
      mood: decision.track.moodLabel,
    });
  }, [
    params.audioRef,
    params.screen,
    params.placeId,
    params.spaceId,
    params.viewId,
    params.hour,
    params.weather.condition,
    params.weather.precipitationIntensity,
    params.isDialogueOpen,
    params.isRomanceDialogue,
    params.isSolitudeMoment,
    params.isDesktopVisible,
    params.isByteShopOpen,
    paydayBoostActive,
    retroAmpTrackId,
  ]);

  const handleBusVolumeChange = useCallback(
    (bus: SpatialAudioBus, value: number): void => {
      const clamped = Math.max(0, Math.min(1, value));
      setBusVolumes((prev) => ({ ...prev, [bus]: clamped }));
      params.audioRef.current?.setBusVolume(bus, clamped);
    },
    [params.audioRef],
  );

  return {
    busVolumes,
    nowPlaying,
    retroAmpTrackId,
    setRetroAmpTrackId,
    handleBusVolumeChange,
  };
}
