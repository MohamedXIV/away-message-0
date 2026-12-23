import type { PerformanceBudgetProfile } from "./assetPipeline";

export type AudioBus = "master" | "music" | "sfx" | "ui";

export interface AudioStateSnapshot {
  readonly muted: boolean;
  readonly volumes: Readonly<Record<AudioBus, number>>;
  readonly activeBgmId: string | null;
  readonly lastSfxId: string | null;
  readonly disposed: boolean;
}

export interface AudioAdapter {
  readonly kind: string;
  getSnapshot: () => AudioStateSnapshot;
  setMuted: (muted: boolean) => void;
  setVolume: (bus: AudioBus, value: number) => void;
  playBgm: (trackId: string) => void;
  stopBgm: () => void;
  playSfx: (cueId: string) => void;
  dispose: () => void;
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

export class SilentOfflineAudioAdapter implements AudioAdapter {
  public readonly kind = "silent_offline_adapter";
  private muted = false;
  private volumes: Record<AudioBus, number> = {
    master: 0.8,
    music: 0.65,
    sfx: 0.85,
    ui: 0.75,
  };
  private activeBgmId: string | null = null;
  private lastSfxId: string | null = null;
  private disposed = false;

  public getSnapshot(): AudioStateSnapshot {
    return {
      muted: this.muted,
      volumes: { ...this.volumes },
      activeBgmId: this.activeBgmId,
      lastSfxId: this.lastSfxId,
      disposed: this.disposed,
    };
  }

  public setMuted(muted: boolean): void {
    if (this.disposed) {
      return;
    }
    this.muted = muted;
  }

  public setVolume(bus: AudioBus, value: number): void {
    if (this.disposed) {
      return;
    }
    this.volumes = {
      ...this.volumes,
      [bus]: clampUnit(value),
    };
  }

  public playBgm(trackId: string): void {
    if (this.disposed || trackId.includes(":") || trackId.trim().length === 0) {
      return;
    }
    this.activeBgmId = trackId;
  }

  public stopBgm(): void {
    if (this.disposed) {
      return;
    }
    this.activeBgmId = null;
  }

  public playSfx(cueId: string): void {
    if (this.disposed || cueId.includes(":") || cueId.trim().length === 0) {
      return;
    }
    this.lastSfxId = cueId;
  }

  public dispose(): void {
    this.activeBgmId = null;
    this.lastSfxId = null;
    this.disposed = true;
  }
}

export type SupportedTextScale = 1 | 1.15 | 1.3;

export interface AccessibilityPreferences {
  readonly reducedMotion: boolean;
  readonly highContrastUi: boolean;
  readonly textScale: SupportedTextScale;
  readonly subtitlesEnabled: boolean;
  readonly lowEndMode: boolean;
}

export const DEFAULT_ACCESSIBILITY_PREFERENCES: AccessibilityPreferences = {
  reducedMotion: false,
  highContrastUi: false,
  textScale: 1,
  subtitlesEnabled: true,
  lowEndMode: false,
};

export function normalizeAccessibilityPreferences(
  partial: Partial<AccessibilityPreferences>,
): AccessibilityPreferences {
  const scale: SupportedTextScale =
    partial.textScale === 1.15 || partial.textScale === 1.3
      ? partial.textScale
      : 1;

  return {
    reducedMotion: Boolean(partial.reducedMotion),
    highContrastUi: Boolean(partial.highContrastUi),
    textScale: scale,
    subtitlesEnabled:
      partial.subtitlesEnabled !== undefined
        ? Boolean(partial.subtitlesEnabled)
        : true,
    lowEndMode: Boolean(partial.lowEndMode),
  };
}

export function selectPerformanceProfileForPreferences(
  prefs: AccessibilityPreferences,
): PerformanceBudgetProfile {
  return prefs.lowEndMode ? "low_end_mobile" : "standard_browser";
}
