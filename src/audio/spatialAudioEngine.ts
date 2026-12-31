import type { OsSoundSchemeId } from "../computer/osGenerations";
import type { WeatherSnapshot } from "../world/weatherEngine";
import {
  resolveAdaptiveMusic,
  type MusicDirectorDecision,
  type MusicDirectorInput,
  type MusicTrackId,
} from "./musicDirector";

export type SpatialAudioBus = "master" | "sfx" | "ambience" | "music" | "os_ui";

export type SpatialCueId =
  | "cue_hotspot_click"
  | "cue_door_open"
  | "cue_door_close"
  | "cue_dialup_handshake"
  | "cue_hdd_chirp"
  | "cue_im_send"
  | "cue_im_recv"
  | "cue_os_boot"
  | "cue_os_error"
  | "cue_window_open"
  | "cue_cash_register"
  | "cue_light_switch"
  | "cue_kettle_boil"
  | "cue_blinds_toggle"
  | "cue_footstep_transition"
  | "cue_bus_chime"
  | "cue_dialogue_blip"
  | "cue_payday_chime"
  | "cue_wardrobe_rustle";

export interface AmbienceLayerSpec {
  readonly layerId: string;
  readonly gain: number;
  readonly stereoPan: number;
}

export interface MusicPlaybackOptions {
  readonly crossfadeSec?: number;
  readonly gain?: number;
  readonly loop?: boolean;
}

export interface AudioBackendAdapter {
  readonly backendId: "webaudio" | "fmod_wasm" | "headless_silent";
  unlock(): void;
  setBusVolume(bus: SpatialAudioBus, volume: number): void;
  setMuted(muted: boolean): void;
  playCue(cueId: SpatialCueId, bus: SpatialAudioBus, stereoPan?: number): void;
  setAmbienceLayers(layers: readonly AmbienceLayerSpec[]): void;
  setMusicTrack?(url: string | null, options?: MusicPlaybackOptions): void;
  setMusicDuck?(duckFactor: number): void;
  dispose(): void;
}

export interface SpatialAudioSnapshot {
  readonly backendId: AudioBackendAdapter["backendId"];
  readonly unlocked: boolean;
  readonly muted: boolean;
  readonly activeSoundScheme: OsSoundSchemeId;
  readonly activeAmbience: readonly AmbienceLayerSpec[];
  readonly activeMusicTrackId: MusicTrackId | null;
  readonly activeMusicTitle: string | null;
  readonly activeMusicMood: string | null;
  readonly lastCueId: SpatialCueId | null;
  readonly busVolumes: Readonly<Record<SpatialAudioBus, number>>;
}

export function resolveAmbienceForEnvironment(params: {
  readonly spaceId: string | null;
  readonly indoor: boolean;
  readonly hour: number;
  readonly weather?: WeatherSnapshot;
}): readonly AmbienceLayerSpec[] {
  const isNight = params.hour >= 20 || params.hour < 6;

  if (!params.spaceId) {
    return [];
  }

  const baseLayers: AmbienceLayerSpec[] = [];

  switch (params.spaceId) {
    case "space_home_bedroom":
      baseLayers.push(
        { layerId: "amb_crt_subtle_hum", gain: 0.22, stereoPan: -0.35 },
        {
          layerId: isNight
            ? "amb_night_crickets_muffled"
            : "amb_suburban_breeze_muffled",
          gain: 0.28,
          stereoPan: 0.2,
        },
      );
      break;
    case "space_starlight_cafe":
      baseLayers.push(
        { layerId: "amb_cafe_warm_murmur", gain: 0.34, stereoPan: -0.15 },
        { layerId: "amb_cafe_espresso_steam", gain: 0.24, stereoPan: 0.35 },
      );
      break;
    case "space_neighborhood_corner_mart":
      baseLayers.push(
        { layerId: "amb_fluorescent_buzz", gain: 0.24, stereoPan: 0 },
        { layerId: "amb_cooler_compressor", gain: 0.3, stereoPan: 0.45 },
      );
      break;
    case "space_neighborhood_internet_cafe":
      baseLayers.push(
        { layerId: "amb_crt_subtle_hum", gain: 0.26, stereoPan: 0.25 },
        { layerId: "amb_distant_keyboard_typing", gain: 0.28, stereoPan: -0.2 },
        { layerId: "amb_fluorescent_buzz", gain: 0.16, stereoPan: 0 },
      );
      break;
    case "space_school_library":
      baseLayers.push(
        { layerId: "amb_library_quiet_room", gain: 0.25, stereoPan: 0 },
        { layerId: "amb_distant_keyboard_typing", gain: 0.18, stereoPan: 0.35 },
      );
      break;
    case "space_school_hallway":
    case "space_school_classroom":
      baseLayers.push(
        { layerId: "amb_school_murmur", gain: 0.35, stereoPan: 0 },
        { layerId: "amb_clock_tick", gain: 0.16, stereoPan: -0.4 },
      );
      break;
    default:
      if (params.indoor) {
        baseLayers.push({
          layerId: "amb_indoor_room_tone",
          gain: 0.22,
          stereoPan: 0,
        });
      } else {
        baseLayers.push(
          {
            layerId: isNight ? "amb_night_crickets" : "amb_street_breeze",
            gain: 0.42,
            stereoPan: 0,
          },
          { layerId: "amb_distant_bus_traffic", gain: 0.2, stereoPan: 0.3 },
        );
      }
      break;
  }

  if (params.weather && params.weather.precipitationIntensity > 0) {
    baseLayers.push({
      layerId: params.indoor ? "amb_rain_window_muffled" : "amb_rain_outdoor",
      gain: params.indoor
        ? Math.min(0.32, params.weather.precipitationIntensity * 0.4)
        : Math.min(0.55, params.weather.precipitationIntensity * 0.7),
      stereoPan: params.indoor ? 0.25 : 0,
    });
  }

  return baseLayers;
}

class HeadlessAudioBackend implements AudioBackendAdapter {
  public readonly backendId = "headless_silent" as const;
  public unlock(): void {}
  public setBusVolume(): void {}
  public setMuted(): void {}
  public playCue(): void {}
  public setAmbienceLayers(): void {}
  public setMusicTrack(): void {}
  public setMusicDuck(): void {}
  public dispose(): void {}
}

/**
 * SpatialAudioEngine:
 * Renderer-neutral multi-bus audio orchestrator with OS sound schemes,
 * adaptive soundtrack director, and environment-reactive spatial ambience.
 * Designed around AudioBackendAdapter so Web Audio API works immediately
 * and FMOD Studio (HTML5/WASM) can drop in without modifying gameplay or UI code.
 */
export class SpatialAudioEngine {
  private readonly backend: AudioBackendAdapter;
  private unlocked = false;
  private muted = false;
  private activeSoundScheme: OsSoundSchemeId = "orion50";
  private activeAmbience: readonly AmbienceLayerSpec[] = [];
  private activeMusicDecision: MusicDirectorDecision | null = null;
  private lastCueId: SpatialCueId | null = null;
  private busVolumes: Record<SpatialAudioBus, number> = {
    master: 0.8,
    sfx: 0.85,
    ambience: 0.55,
    music: 0.6,
    os_ui: 0.75,
  };

  public constructor(backend: AudioBackendAdapter = new HeadlessAudioBackend()) {
    this.backend = backend;
  }

  public unlock(): void {
    this.unlocked = true;
    this.backend.unlock();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.backend.setMuted(muted);
  }

  public setBusVolume(bus: SpatialAudioBus, value: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
    this.busVolumes = { ...this.busVolumes, [bus]: clamped };
    this.backend.setBusVolume(bus, clamped);
  }

  public setOsSoundScheme(scheme: OsSoundSchemeId): void {
    this.activeSoundScheme = scheme;
  }

  public playCue(
    cueId: SpatialCueId,
    bus: SpatialAudioBus = "sfx",
    stereoPan = 0,
  ): void {
    this.lastCueId = cueId;
    if (!this.muted) {
      this.backend.playCue(cueId, bus, stereoPan);
    }
  }

  public syncEnvironmentAmbience(params: {
    readonly spaceId: string | null;
    readonly indoor: boolean;
    readonly hour: number;
    readonly weather?: WeatherSnapshot;
  }): readonly AmbienceLayerSpec[] {
    const layers = resolveAmbienceForEnvironment(params);
    this.activeAmbience = layers;
    this.backend.setAmbienceLayers(layers);
    return layers;
  }

  public syncAdaptiveMusic(input: MusicDirectorInput): MusicDirectorDecision {
    const decision = resolveAdaptiveMusic(input);
    const prevTrackId = this.activeMusicDecision?.trackId ?? null;
    const prevDuck = this.activeMusicDecision?.duckFactor ?? 1.0;
    this.activeMusicDecision = decision;

    if (prevTrackId !== decision.trackId) {
      this.backend.setMusicTrack?.(decision.track.url, {
        crossfadeSec: decision.crossfadeSec,
        gain: decision.track.defaultGain,
        loop: decision.track.loop,
      });
    }
    if (prevDuck !== decision.duckFactor || prevTrackId !== decision.trackId) {
      this.backend.setMusicDuck?.(decision.duckFactor);
    }

    return decision;
  }

  public getSnapshot(): SpatialAudioSnapshot {
    return {
      backendId: this.backend.backendId,
      unlocked: this.unlocked,
      muted: this.muted,
      activeSoundScheme: this.activeSoundScheme,
      activeAmbience: this.activeAmbience,
      activeMusicTrackId: this.activeMusicDecision?.trackId ?? null,
      activeMusicTitle: this.activeMusicDecision?.track.title ?? null,
      activeMusicMood: this.activeMusicDecision?.track.moodLabel ?? null,
      lastCueId: this.lastCueId,
      busVolumes: { ...this.busVolumes },
    };
  }

  public dispose(): void {
    this.backend.dispose();
  }
}
