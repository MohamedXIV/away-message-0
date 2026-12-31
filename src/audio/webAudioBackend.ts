import type {
  AmbienceLayerSpec,
  AudioBackendAdapter,
  MusicPlaybackOptions,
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

interface ActiveMusicChannel {
  readonly url: string;
  readonly audio: HTMLAudioElement;
  readonly gainNode: GainNode | null;
  readonly targetGain: number;
  fadeTimer: number | null;
}

/**
 * WebAudioSpatialBackend:
 * Rich Web Audio API synthesizer + adaptive MP3 soundtrack crossfader implementing
 * AudioBackendAdapter. Provides multi-layered 2005 diegetic SFX, full spatial
 * ambience synthesis (crickets, rain, wind, cafe steam/murmur, school murmur,
 * wall clock, CRT hum, library typing), and smooth crossfading OST playback
 * routed through dedicated mixer buses.
 */
export class WebAudioSpatialBackend implements AudioBackendAdapter {
  public readonly backendId = "webaudio" as const;

  private ctx: AudioContext | null = null;
  private busGains: Partial<Record<SpatialAudioBus, GainNode>> = {};
  private musicDuckGain: GainNode | null = null;
  private busVolumes: Record<SpatialAudioBus, number> = {
    master: 0.8,
    sfx: 0.85,
    ambience: 0.55,
    music: 0.6,
    os_ui: 0.75,
  };
  private muted = false;
  private musicDuckFactor = 1.0;
  private activeAmbienceNodes: ActiveAmbienceNode[] = [];
  private activeLayers: readonly AmbienceLayerSpec[] = [];
  private activeMusic: ActiveMusicChannel | null = null;
  private pendingMusic: {
    readonly url: string;
    readonly options: MusicPlaybackOptions;
  } | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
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

      const musicDuck = ctx.createGain();
      musicDuck.gain.value = this.musicDuckFactor;
      musicDuck.connect(music);

      const osUi = ctx.createGain();
      osUi.gain.value = this.busVolumes.os_ui;
      osUi.connect(master);

      this.ctx = ctx;
      this.musicDuckGain = musicDuck;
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

  private getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const size = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (
      this.pinkNoiseBuffer &&
      this.pinkNoiseBuffer.sampleRate === ctx.sampleRate
    ) {
      return this.pinkNoiseBuffer;
    }
    const size = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < size; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuffer = buffer;
    return buffer;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    if (this.activeLayers.length > 0 && this.activeAmbienceNodes.length === 0) {
      this.rebuildAmbienceNodes();
    }
    if (this.pendingMusic) {
      const pending = this.pendingMusic;
      this.pendingMusic = null;
      this.startMusicChannel(pending.url, pending.options);
    } else if (this.activeMusic && this.activeMusic.audio.paused) {
      void this.activeMusic.audio.play().catch(() => {});
    }
  }

  public setBusVolume(bus: SpatialAudioBus, volume: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0));
    this.busVolumes[bus] = clamped;
    const node = this.busGains[bus];
    if (node && this.ctx) {
      const target = bus === "master" && this.muted ? 0 : clamped;
      node.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
    }
    this.syncFallbackMusicElementVolume();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    const master = this.busGains.master;
    if (master && this.ctx) {
      master.gain.setTargetAtTime(
        muted ? 0 : this.busVolumes.master,
        this.ctx.currentTime,
        0.03,
      );
    }
    this.syncFallbackMusicElementVolume();
  }

  public setMusicTrack(
    url: string | null,
    options: MusicPlaybackOptions = {},
  ): void {
    if (this.disposed) {
      return;
    }
    if (!url) {
      this.pendingMusic = null;
      this.fadeOutAndStopChannel(this.activeMusic, options.crossfadeSec ?? 1.2);
      this.activeMusic = null;
      return;
    }
    if (this.activeMusic?.url === url) {
      return;
    }
    if (typeof Audio === "undefined") {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || ctx.state === "suspended") {
      this.pendingMusic = { url, options };
      return;
    }
    this.startMusicChannel(url, options);
  }

  public setMusicDuck(duckFactor: number): void {
    const clamped = Math.max(0.15, Math.min(1, duckFactor));
    this.musicDuckFactor = clamped;
    if (this.musicDuckGain && this.ctx) {
      this.musicDuckGain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.25);
    }
    this.syncFallbackMusicElementVolume();
  }

  private syncFallbackMusicElementVolume(): void {
    const ch = this.activeMusic;
    if (!ch || ch.gainNode) {
      return;
    }
    const vol = this.muted
      ? 0
      : Math.max(
          0,
          Math.min(
            1,
            this.busVolumes.master *
              this.busVolumes.music *
              this.musicDuckFactor *
              ch.targetGain,
          ),
        );
    ch.audio.volume = vol;
  }

  private startMusicChannel(url: string, options: MusicPlaybackOptions): void {
    const crossfadeSec = Math.max(0.2, options.crossfadeSec ?? 1.8);
    const targetGain = Math.max(0.05, Math.min(1, options.gain ?? 0.72));
    const loop = options.loop ?? true;

    const previous = this.activeMusic;
    if (previous) {
      this.fadeOutAndStopChannel(previous, crossfadeSec);
      this.activeMusic = null;
    }

    try {
      const audio = new Audio(url);
      audio.loop = loop;
      audio.preload = "auto";
      audio.crossOrigin = "anonymous";

      let gainNode: GainNode | null = null;
      const ctx = this.ctx;
      if (ctx && this.musicDuckGain) {
        try {
          const source = ctx.createMediaElementSource(audio);
          gainNode = ctx.createGain();
          gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
          source.connect(gainNode);
          gainNode.connect(this.musicDuckGain);
          gainNode.gain.linearRampToValueAtTime(
            targetGain,
            ctx.currentTime + crossfadeSec,
          );
        } catch {
          gainNode = null;
        }
      }

      const channel: ActiveMusicChannel = {
        url,
        audio,
        gainNode,
        targetGain,
        fadeTimer: null,
      };
      this.activeMusic = channel;

      if (!gainNode) {
        audio.volume = 0;
        const steps = 20;
        let step = 0;
        const stepMs = Math.max(25, Math.round((crossfadeSec * 1000) / steps));
        channel.fadeTimer = window.setInterval(() => {
          step += 1;
          const ratio = Math.min(1, step / steps);
          const effective = this.muted
            ? 0
            : this.busVolumes.master *
              this.busVolumes.music *
              this.musicDuckFactor *
              targetGain *
              ratio;
          audio.volume = Math.max(0, Math.min(1, effective));
          if (step >= steps && channel.fadeTimer !== null) {
            window.clearInterval(channel.fadeTimer);
            channel.fadeTimer = null;
          }
        }, stepMs);
      }

      audio.addEventListener("error", () => {
        if (this.activeMusic === channel) {
          this.activeMusic = null;
        }
        if (channel.fadeTimer !== null) {
          window.clearInterval(channel.fadeTimer);
          channel.fadeTimer = null;
        }
      });

      void audio.play().catch(() => {
        this.pendingMusic = { url, options };
      });
    } catch {
      // Ignore audio element initialization errors in non-browser runtimes
    }
  }

  private fadeOutAndStopChannel(
    channel: ActiveMusicChannel | null,
    fadeSec: number,
  ): void {
    if (!channel) {
      return;
    }
    if (channel.fadeTimer !== null && typeof window !== "undefined") {
      window.clearInterval(channel.fadeTimer);
      channel.fadeTimer = null;
    }

    const cleanup = () => {
      try {
        channel.audio.pause();
        channel.audio.src = "";
        channel.gainNode?.disconnect();
      } catch {
        // Ignore cleanup errors
      }
    };

    if (channel.gainNode && this.ctx) {
      const now = this.ctx.currentTime;
      channel.gainNode.gain.cancelScheduledValues(now);
      channel.gainNode.gain.setValueAtTime(
        Math.max(0.0001, channel.gainNode.gain.value),
        now,
      );
      channel.gainNode.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      if (typeof window !== "undefined") {
        window.setTimeout(cleanup, Math.round(fadeSec * 1000) + 80);
      } else {
        cleanup();
      }
      return;
    }

    cleanup();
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
        this.scheduleTone(ctx, dest, 261.63, now, 0.55, "triangle", 0.11);
        this.scheduleTone(ctx, dest, 329.63, now + 0.11, 0.5, "triangle", 0.11);
        this.scheduleTone(ctx, dest, 392.0, now + 0.22, 0.55, "sine", 0.12);
        this.scheduleTone(ctx, dest, 493.88, now + 0.34, 0.65, "sine", 0.11);
        this.scheduleTone(ctx, dest, 587.33, now + 0.46, 0.78, "sine", 0.13);
        this.scheduleTone(ctx, dest, 589.2, now + 0.46, 0.78, "triangle", 0.05);
        break;

      case "cue_dialup_handshake":
        this.scheduleTone(ctx, dest, 697, now, 0.08, "sine", 0.06);
        this.scheduleTone(ctx, dest, 1209, now, 0.08, "sine", 0.06);
        this.scheduleTone(ctx, dest, 770, now + 0.1, 0.08, "sine", 0.06);
        this.scheduleTone(ctx, dest, 1336, now + 0.1, 0.08, "sine", 0.06);
        this.scheduleTone(ctx, dest, 2100, now + 0.24, 0.24, "sine", 0.07);
        this.scheduleTone(ctx, dest, 1200, now + 0.5, 0.11, "square", 0.045);
        this.scheduleTone(ctx, dest, 2225, now + 0.61, 0.14, "sawtooth", 0.04);
        this.scheduleNoiseBurst(ctx, dest, now + 0.76, 0.32, 1850, 2.4, 0.075);
        break;

      case "cue_cash_register":
        this.scheduleNoiseBurst(ctx, dest, now, 0.04, 1400, 1.8, 0.09);
        this.scheduleTone(ctx, dest, 1318.5, now + 0.03, 0.22, "sine", 0.14);
        this.scheduleTone(ctx, dest, 2637.0, now + 0.03, 0.18, "sine", 0.06);
        this.scheduleTone(ctx, dest, 1760.0, now + 0.09, 0.38, "sine", 0.15);
        this.scheduleTone(ctx, dest, 3520.0, now + 0.09, 0.28, "triangle", 0.05);
        break;

      case "cue_payday_chime":
        this.scheduleTone(ctx, dest, 523.25, now, 0.25, "sine", 0.13);
        this.scheduleTone(ctx, dest, 659.25, now + 0.08, 0.28, "sine", 0.13);
        this.scheduleTone(ctx, dest, 783.99, now + 0.16, 0.32, "sine", 0.13);
        this.scheduleTone(ctx, dest, 987.77, now + 0.24, 0.42, "triangle", 0.12);
        this.scheduleTone(ctx, dest, 1046.5, now + 0.32, 0.55, "sine", 0.14);
        break;

      case "cue_hdd_chirp":
        this.scheduleNoiseBurst(ctx, dest, now, 0.018, 2200, 3.5, 0.06);
        this.scheduleTone(ctx, dest, 240, now + 0.005, 0.024, "square", 0.04);
        this.scheduleNoiseBurst(ctx, dest, now + 0.036, 0.016, 2600, 3.2, 0.055);
        this.scheduleTone(ctx, dest, 185, now + 0.04, 0.022, "triangle", 0.038);
        break;

      case "cue_im_send":
        this.scheduleTone(ctx, dest, 540, now, 0.055, "sine", 0.11);
        this.scheduleTone(ctx, dest, 810, now + 0.045, 0.085, "sine", 0.1);
        break;

      case "cue_im_recv":
        this.scheduleTone(ctx, dest, 698.46, now, 0.085, "triangle", 0.12);
        this.scheduleTone(ctx, dest, 932.33, now + 0.08, 0.16, "sine", 0.13);
        break;

      case "cue_os_error":
        this.scheduleTone(ctx, dest, 220, now, 0.14, "sawtooth", 0.09);
        this.scheduleTone(ctx, dest, 185, now + 0.13, 0.22, "sawtooth", 0.09);
        break;

      case "cue_window_open":
        this.scheduleTone(ctx, dest, 460, now, 0.055, "sine", 0.085);
        this.scheduleTone(ctx, dest, 650, now + 0.038, 0.075, "sine", 0.08);
        break;

      case "cue_door_open":
        this.scheduleNoiseBurst(ctx, dest, now, 0.025, 2400, 2.2, 0.11);
        this.scheduleTone(ctx, dest, 135, now + 0.03, 0.12, "triangle", 0.12);
        this.scheduleNoiseBurst(ctx, dest, now + 0.05, 0.14, 520, 1.4, 0.06);
        break;

      case "cue_door_close":
        this.scheduleTone(ctx, dest, 110, now, 0.11, "triangle", 0.14);
        this.scheduleNoiseBurst(ctx, dest, now + 0.02, 0.055, 680, 1.2, 0.11);
        break;

      case "cue_light_switch":
        this.scheduleNoiseBurst(ctx, dest, now, 0.012, 3400, 2.5, 0.13);
        this.scheduleTone(ctx, dest, 1120, now + 0.008, 0.018, "square", 0.045);
        this.scheduleNoiseBurst(ctx, dest, now + 0.026, 0.014, 2800, 2.8, 0.1);
        break;

      case "cue_kettle_boil":
        this.scheduleNoiseBurst(ctx, dest, now, 0.52, 2600, 1.1, 0.09);
        this.scheduleTone(ctx, dest, 420, now + 0.04, 0.35, "sine", 0.035);
        break;

      case "cue_blinds_toggle":
        this.scheduleNoiseBurst(ctx, dest, now, 0.028, 1900, 2.0, 0.09);
        this.scheduleNoiseBurst(ctx, dest, now + 0.055, 0.028, 2200, 2.1, 0.08);
        this.scheduleNoiseBurst(ctx, dest, now + 0.11, 0.034, 1750, 1.9, 0.075);
        break;

      case "cue_footstep_transition":
        this.scheduleNoiseBurst(ctx, dest, now, 0.06, 480, 1.1, 0.11);
        this.scheduleTone(ctx, dest, 95, now, 0.06, "sine", 0.09);
        this.scheduleNoiseBurst(ctx, dest, now + 0.24, 0.065, 520, 1.1, 0.1);
        this.scheduleTone(ctx, dest, 88, now + 0.24, 0.06, "sine", 0.08);
        break;

      case "cue_bus_chime":
        this.scheduleTone(ctx, dest, 659.25, now, 0.18, "sine", 0.13);
        this.scheduleTone(ctx, dest, 523.25, now + 0.17, 0.28, "sine", 0.13);
        this.scheduleNoiseBurst(ctx, dest, now + 0.28, 0.3, 1200, 1.0, 0.05);
        break;

      case "cue_dialogue_blip":
        this.scheduleTone(ctx, dest, 490, now, 0.032, "sine", 0.055);
        break;

      case "cue_wardrobe_rustle":
        this.scheduleNoiseBurst(ctx, dest, now, 0.18, 1300, 0.9, 0.075);
        this.scheduleNoiseBurst(ctx, dest, now + 0.12, 0.14, 1650, 1.0, 0.055);
        break;

      case "cue_hotspot_click":
      default:
        this.scheduleTone(ctx, dest, 640, now, 0.035, "sine", 0.075);
        this.scheduleNoiseBurst(ctx, dest, now, 0.01, 3200, 2.5, 0.04);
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
      layerGain.gain.value = Math.max(0.008, Math.min(0.085, layer.gain * 0.12));
      layerGain.connect(dest);

      if (
        layer.layerId.includes("crt") ||
        layer.layerId.includes("fluorescent") ||
        layer.layerId.includes("cooler")
      ) {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = layer.layerId.includes("crt") ? 60 : 120;
        const humGain = ctx.createGain();
        humGain.gain.value = 0.45;
        osc.connect(humGain);
        humGain.connect(layerGain);
        osc.start();
        this.activeAmbienceNodes.push({
          stop: () => {
            try {
              osc.stop();
              osc.disconnect();
              humGain.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore already-stopped nodes
            }
          },
        });
      } else if (layer.layerId.includes("rain")) {
        const source = ctx.createBufferSource();
        source.buffer = this.getPinkNoiseBuffer(ctx);
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = layer.layerId.includes("muffled") ? 520 : 1650;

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
      } else if (layer.layerId.includes("crickets")) {
        const carrier = ctx.createOscillator();
        carrier.type = "sine";
        carrier.frequency.value = 4150;

        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 3.2;

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.14;

        const amp = ctx.createGain();
        amp.gain.value = 0.14;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = layer.layerId.includes("muffled") ? 2200 : 5200;

        lfo.connect(lfoGain);
        lfoGain.connect(amp.gain);
        carrier.connect(amp);
        amp.connect(filter);
        filter.connect(layerGain);

        carrier.start();
        lfo.start();
        this.activeAmbienceNodes.push({
          stop: () => {
            try {
              carrier.stop();
              lfo.stop();
              carrier.disconnect();
              lfo.disconnect();
              lfoGain.disconnect();
              amp.disconnect();
              filter.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore already-stopped nodes
            }
          },
        });
      } else if (layer.layerId.includes("breeze")) {
        const source = ctx.createBufferSource();
        source.buffer = this.getPinkNoiseBuffer(ctx);
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = layer.layerId.includes("muffled") ? 320 : 540;
        filter.Q.value = 1.4;

        const lfo = ctx.createOscillator();
        lfo.type = "sine";
        lfo.frequency.value = 0.18;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 140;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);

        source.connect(filter);
        filter.connect(layerGain);
        source.start();
        lfo.start();

        this.activeAmbienceNodes.push({
          stop: () => {
            try {
              source.stop();
              lfo.stop();
              source.disconnect();
              lfo.disconnect();
              lfoGain.disconnect();
              filter.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore already-stopped nodes
            }
          },
        });
      } else if (layer.layerId.includes("clock_tick")) {
        const interval =
          typeof window !== "undefined"
            ? window.setInterval(() => {
                if (this.muted || this.disposed || ctx.state !== "running") {
                  return;
                }
                this.scheduleNoiseBurst(
                  ctx,
                  layerGain,
                  ctx.currentTime,
                  0.012,
                  2900,
                  3.5,
                  0.45,
                );
              }, 1000)
            : null;
        this.activeAmbienceNodes.push({
          stop: () => {
            if (interval !== null && typeof window !== "undefined") {
              window.clearInterval(interval);
            }
            try {
              layerGain.disconnect();
            } catch {
              // Ignore
            }
          },
        });
      } else if (layer.layerId.includes("keyboard_typing")) {
        const interval =
          typeof window !== "undefined"
            ? window.setInterval(() => {
                if (this.muted || this.disposed || ctx.state !== "running") {
                  return;
                }
                if (Math.random() < 0.55) {
                  this.scheduleNoiseBurst(
                    ctx,
                    layerGain,
                    ctx.currentTime,
                    0.014,
                    2200 + Math.random() * 900,
                    2.8,
                    0.35,
                  );
                }
              }, 340)
            : null;
        this.activeAmbienceNodes.push({
          stop: () => {
            if (interval !== null && typeof window !== "undefined") {
              window.clearInterval(interval);
            }
            try {
              layerGain.disconnect();
            } catch {
              // Ignore
            }
          },
        });
      } else {
        const source = ctx.createBufferSource();
        source.buffer = this.getPinkNoiseBuffer(ctx);
        source.loop = true;

        const filter = ctx.createBiquadFilter();
        if (layer.layerId.includes("steam")) {
          filter.type = "highpass";
          filter.frequency.value = 1800;
        } else if (layer.layerId.includes("traffic")) {
          filter.type = "lowpass";
          filter.frequency.value = 220;
        } else if (layer.layerId.includes("murmur")) {
          filter.type = "bandpass";
          filter.frequency.value = 620;
          filter.Q.value = 0.9;
        } else {
          filter.type = "lowpass";
          filter.frequency.value = 340;
        }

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

  private scheduleNoiseBurst(
    ctx: AudioContext,
    destination: AudioNode,
    startTime: number,
    durationSec: number,
    centerFreqHz: number,
    qFactor: number,
    peakGain: number,
  ): void {
    const source = ctx.createBufferSource();
    source.buffer = this.getWhiteNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(centerFreqHz, startTime);
    filter.Q.setValueAtTime(qFactor, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, peakGain),
      startTime + Math.min(0.012, durationSec * 0.25),
    );
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    source.connect(filter);
    filter.connect(env);
    env.connect(destination);
    source.start(startTime);
    source.stop(startTime + durationSec + 0.02);
  }

  public dispose(): void {
    this.disposed = true;
    this.pendingMusic = null;
    this.fadeOutAndStopChannel(this.activeMusic, 0.15);
    this.activeMusic = null;
    this.clearAmbienceNodes();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.musicDuckGain = null;
    this.busGains = {};
  }
}

export function createDefaultBrowserAudioBackend(): AudioBackendAdapter {
  return new WebAudioSpatialBackend();
}
