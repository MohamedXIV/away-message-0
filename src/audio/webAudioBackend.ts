import type {
  AmbienceLayerSpec,
  AudioBackendAdapter,
  SpatialAudioBus,
  SpatialCueId,
} from "./spatialAudioEngine";

type BrowserAudioContextCtor = new () => AudioContext;

function getBrowserAudioContextCtor(): BrowserAudioContextCtor | null {
  if (typeof globalThis === "undefined") {
    return null;
  }
  const win = globalThis as unknown as {
    AudioContext?: BrowserAudioContextCtor;
    webkitAudioContext?: BrowserAudioContextCtor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

interface ActiveAmbienceNode {
  readonly stop: () => void;
}

/**
 * WebAudioSpatialBackend:
 * Real offline Web Audio API synthesizer implementing AudioBackendAdapter.
 * Provides immediate 2005 diegetic audio (56k dial-up handshake, OrionOS boot
 * chime, HDD seek click, cash register bell, spatial CRT hum & rain ambience)
 * with zero external audio files required, while keeping the exact adapter
 * seam ready for FMOD Studio HTML5/WASM drop-in.
 */
export class WebAudioSpatialBackend implements AudioBackendAdapter {
  public readonly backendId = "webaudio" as const;

  private ctx: AudioContext | null = null;
  private busGains: Partial<Record<SpatialAudioBus, GainNode>> = {};
  private busVolumes: Record<SpatialAudioBus, number> = {
    master: 0.8,
    sfx: 0.85,
    ambience: 0.55,
    music: 0.6,
    os_ui: 0.75,
  };
  private muted = false;
  private activeAmbienceNodes: ActiveAmbienceNode[] = [];
  private activeLayers: readonly AmbienceLayerSpec[] = [];
  private disposed = false;

  private ensureContext(): AudioContext | null {
    if (this.disposed) {
      return null;
    }
    if (this.ctx) {
      return this.ctx;
    }
    const Ctor = getBrowserAudioContextCtor();
    if (!Ctor) {
      return null;
    }
    try {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.busVolumes.master;
      master.connect(ctx.destination);

      const sfx = ctx.createGain();
      sfx.gain.value = this.busVolumes.sfx;
      sfx.connect(master);

      const ambience = ctx.createGain();
      ambience.gain.value = this.busVolumes.ambience;
      ambience.connect(master);

      const music = ctx.createGain();
      music.gain.value = this.busVolumes.music;
      music.connect(master);

      const osUi = ctx.createGain();
      osUi.gain.value = this.busVolumes.os_ui;
      osUi.connect(master);

      this.ctx = ctx;
      this.busGains = {
        master,
        sfx,
        ambience,
        music,
        os_ui: osUi,
      };
      return ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    if (this.activeLayers.length > 0 && this.activeAmbienceNodes.length === 0) {
      this.rebuildAmbienceNodes();
    }
  }

  public setBusVolume(bus: SpatialAudioBus, volume: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0));
    this.busVolumes[bus] = clamped;
    const node = this.busGains[bus];
    if (node && this.ctx) {
      const target = bus === "master" && this.muted ? 0 : clamped;
      node.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const master = this.busGains.master;
    if (master && this.ctx) {
      master.gain.setTargetAtTime(
        muted ? 0 : this.busVolumes.master,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public playCue(
    cueId: SpatialCueId,
    bus: SpatialAudioBus,
    stereoPan = 0,
  ): void {
    if (this.muted || this.disposed) {
      return;
    }
    const ctx = this.ensureContext();
    const targetBus = this.busGains[bus] ?? this.busGains.sfx;
    if (!ctx || !targetBus) {
      return;
    }
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const dest = this.createPanTarget(ctx, targetBus, stereoPan);

    switch (cueId) {
      case "cue_os_boot":
        this.scheduleTone(ctx, dest, 330, now, 0.18, "triangle", 0.14);
        this.scheduleTone(ctx, dest, 440, now + 0.14, 0.18, "triangle", 0.14);
        this.scheduleTone(ctx, dest, 554.37, now + 0.28, 0.22, "triangle", 0.14);
        this.scheduleTone(ctx, dest, 659.25, now + 0.44, 0.36, "sine", 0.16);
        break;
      case "cue_dialup_handshake":
        this.scheduleTone(ctx, dest, 1200, now, 0.12, "square", 0.06);
        this.scheduleTone(ctx, dest, 2100, now + 0.13, 0.18, "sawtooth", 0.05);
        this.scheduleTone(ctx, dest, 980, now + 0.32, 0.14, "square", 0.06);
        this.scheduleTone(ctx, dest, 1650, now + 0.47, 0.22, "sawtooth", 0.05);
        break;
      case "cue_cash_register":
        this.scheduleTone(ctx, dest, 1318.5, now, 0.09, "sine", 0.15);
        this.scheduleTone(ctx, dest, 1760, now + 0.08, 0.24, "sine", 0.16);
        break;
      case "cue_hdd_chirp":
        this.scheduleTone(ctx, dest, 260, now, 0.035, "square", 0.06);
        this.scheduleTone(ctx, dest, 190, now + 0.045, 0.03, "square", 0.05);
        break;
      case "cue_im_send":
        this.scheduleTone(ctx, dest, 520, now, 0.06, "sine", 0.12);
        this.scheduleTone(ctx, dest, 760, now + 0.05, 0.08, "sine", 0.11);
        break;
      case "cue_im_recv":
        this.scheduleTone(ctx, dest, 680, now, 0.07, "triangle", 0.12);
        this.scheduleTone(ctx, dest, 920, now + 0.07, 0.12, "triangle", 0.12);
        break;
      case "cue_os_error":
        this.scheduleTone(ctx, dest, 220, now, 0.14, "sawtooth", 0.11);
        this.scheduleTone(ctx, dest, 185, now + 0.14, 0.18, "sawtooth", 0.11);
        break;
      case "cue_window_open":
        this.scheduleTone(ctx, dest, 480, now, 0.06, "sine", 0.09);
        this.scheduleTone(ctx, dest, 640, now + 0.04, 0.07, "sine", 0.08);
        break;
      case "cue_door_open":
      case "cue_door_close":
        this.scheduleTone(ctx, dest, 160, now, 0.09, "triangle", 0.1);
        break;
      case "cue_hotspot_click":
      default:
        this.scheduleTone(ctx, dest, 620, now, 0.04, "sine", 0.08);
        break;
    }
  }

  public setAmbienceLayers(layers: readonly AmbienceLayerSpec[]): void {
    this.activeLayers = layers;
    if (this.ctx) {
      this.rebuildAmbienceNodes();
    }
  }

  private clearAmbienceNodes(): void {
    for (const node of this.activeAmbienceNodes) {
      node.stop();
    }
    this.activeAmbienceNodes = [];
  }

  private rebuildAmbienceNodes(): void {
    this.clearAmbienceNodes();
    const ctx = this.ctx;
    const ambBus = this.busGains.ambience;
    if (!ctx || !ambBus || this.disposed) {
      return;
    }

    for (const layer of this.activeLayers) {
      const dest = this.createPanTarget(ctx, ambBus, layer.stereoPan);
      const layerGain = ctx.createGain();
      // Keep procedural ambience subtle and atmospheric
      layerGain.gain.value = Math.max(0.005, Math.min(0.06, layer.gain * 0.08));
      layerGain.connect(dest);

      if (layer.layerId.includes("crt") || layer.layerId.includes("fluorescent") || layer.layerId.includes("cooler")) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = layer.layerId.includes("crt") ? 60 : 120;
        osc.connect(layerGain);
        osc.start();
        this.activeAmbienceNodes.push({
          stop: () => {
            try {
              osc.stop();
              osc.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore already-stopped nodes
            }
          },
        });
      } else if (layer.layerId.includes("rain")) {
        // Gentle filtered noise for rain outdoor vs muffled indoor rain
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = layer.layerId.includes("muffled") ? 480 : 1400;

        source.connect(filter);
        filter.connect(layerGain);
        source.start();

        this.activeAmbienceNodes.push({
          stop: () => {
            try {
              source.stop();
              source.disconnect();
              filter.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore already-stopped nodes
            }
          },
        });
      }
    }
  }

  private createPanTarget(
    ctx: AudioContext,
    destination: AudioNode,
    stereoPan: number,
  ): AudioNode {
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, stereoPan));
      panner.connect(destination);
      return panner;
    }
    return destination;
  }

  private scheduleTone(
    ctx: AudioContext,
    destination: AudioNode,
    frequencyHz: number,
    startTime: number,
    durationSec: number,
    wave: OscillatorType,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(frequencyHz, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(env);
    env.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  public dispose(): void {
    this.disposed = true;
    this.clearAmbienceNodes();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.busGains = {};
  }
}

export function createDefaultBrowserAudioBackend(): AudioBackendAdapter {
  return new WebAudioSpatialBackend();
}
