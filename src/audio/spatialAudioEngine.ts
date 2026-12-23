import type { OsSoundSchemeId } from "../computer/osGenerations";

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
  | "cue_cash_register";

export interface AmbienceLayerSpec {
  readonly layerId: string;
  readonly gain: number;
  readonly stereoPan: number;
}

export interface AudioBackendAdapter {
  readonly backendId: "webaudio" | "fmod_wasm" | "headless_silent";
  unlock(): void;
  setBusVolume(bus: SpatialAudioBus, volume: number): void;
  setMuted(muted: boolean): void;
  playCue(cueId: SpatialCueId, bus: SpatialAudioBus, stereoPan?: number): void;
  setAmbienceLayers(layers: readonly AmbienceLayerSpec[]): void;
  dispose(): void;
}

export interface SpatialAudioSnapshot {
  readonly backendId: AudioBackendAdapter["backendId"];
  readonly unlocked: boolean;
  readonly muted: boolean;
  readonly activeSoundScheme: OsSoundSchemeId;
  readonly activeAmbience: readonly AmbienceLayerSpec[];
  readonly lastCueId: SpatialCueId | null;
  readonly busVolumes: Readonly<Record<SpatialAudioBus, number>>;
}

export function resolveAmbienceForEnvironment(params: {
  readonly spaceId: string | null;
  readonly indoor: boolean;
  readonly hour: number;
}): readonly AmbienceLayerSpec[] {
  const isNight = params.hour >= 20 || params.hour < 6;

  if (!params.spaceId) {
    return [];
  }

  switch (params.spaceId) {
    case "space_home_bedroom":
      return [
        { layerId: "amb_crt_subtle_hum", gain: 0.22, stereoPan: -0.35 },
        {
          layerId: isNight ? "amb_night_crickets_muffled" : "amb_suburban_breeze_muffled",
          gain: 0.28,
          stereoPan: 0.2,
        },
      ];
    case "space_neighborhood_corner_mart":
      return [
        { layerId: "amb_fluorescent_buzz", gain: 0.24, stereoPan: 0 },
        { layerId: "amb_cooler_compressor", gain: 0.3, stereoPan: 0.45 },
      ];
    case "space_school_library":
      return [
        { layerId: "amb_library_quiet_room", gain: 0.25, stereoPan: 0 },
        { layerId: "amb_distant_keyboard_typing", gain: 0.18, stereoPan: 0.35 },
      ];
    case "space_school_hallway":
    case "space_school_classroom":
      return [
        { layerId: "amb_school_murmur", gain: 0.35, stereoPan: 0 },
        { layerId: "amb_clock_tick", gain: 0.16, stereoPan: -0.4 },
      ];
    default:
      return params.indoor
        ? [{ layerId: "amb_indoor_room_tone", gain: 0.22, stereoPan: 0 }]
        : [
            {
              layerId: isNight ? "amb_night_crickets" : "amb_street_breeze",
              gain: 0.42,
              stereoPan: 0,
            },
            { layerId: "amb_distant_bus_traffic", gain: 0.2, stereoPan: 0.3 },
          ];
  }
}

class HeadlessAudioBackend implements AudioBackendAdapter {
  public readonly backendId = "headless_silent" as const;
  public unlock(): void {}
  public setBusVolume(_bus: SpatialAudioBus, _volume: number): void {}
  public setMuted(_muted: boolean): void {}
  public playCue(
    _cueId: SpatialCueId,
    _bus: SpatialAudioBus,
    _stereoPan?: number,
  ): void {}
  public setAmbienceLayers(_layers: readonly AmbienceLayerSpec[]): void {}
  public dispose(): void {}
}

/**
 * SpatialAudioEngine:
 * Renderer-neutral multi-bus audio orchestrator with OS sound schemes and
 * environment-reactive spatial ambience. Designed around AudioBackendAdapter
 * so Web Audio API works immediately and FMOD Studio (HTML5/WASM) can drop in
 * without modifying gameplay or UI code.
 */
export class SpatialAudioEngine {
  private readonly backend: AudioBackendAdapter;
  private unlocked = false;
  private muted = false;
  private activeSoundScheme: OsSoundSchemeId = "orion50";
  private activeAmbience: readonly AmbienceLayerSpec[] = [];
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
  }): readonly AmbienceLayerSpec[] {
    const layers = resolveAmbienceForEnvironment(params);
    this.activeAmbience = layers;
    this.backend.setAmbienceLayers(layers);
    return layers;
  }

  public getSnapshot(): SpatialAudioSnapshot {
    return {
      backendId: this.backend.backendId,
      unlocked: this.unlocked,
      muted: this.muted,
      activeSoundScheme: this.activeSoundScheme,
      activeAmbience: this.activeAmbience,
      lastCueId: this.lastCueId,
      busVolumes: { ...this.busVolumes },
    };
  }

  public dispose(): void {
    this.backend.dispose();
  }
}
