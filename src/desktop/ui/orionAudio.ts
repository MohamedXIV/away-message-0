export type OrionSfxKind =
  | "boot"
  | "click"
  | "dialup"
  | "pulse_msg"
  | "pulse_online"
  | "error"
  | "download_done"
  | "cd_spin"
  | "cash"
  | "hdd_seek"
  | "ram_warn"
  | "confirm";

export interface RetroAmpTrack {
  readonly trackId: string;
  readonly title: string;
  readonly artist: string;
  readonly durationLabel: string;
  readonly bpm: number;
  readonly audioUrl: string;
  readonly notesHz: readonly number[];
  readonly waveform: OscillatorType;
}

export const RETROAMP_TRACKS: readonly RetroAmpTrack[] = [
  {
    trackId: "track_alderbrook_rain",
    title: "Alderbrook Rain (Lo-Fi Study)",
    artist: "Motel Tape Club",
    durationLabel: "03:00",
    bpm: 80,
    audioUrl: "/audio/music/bgm_room206.mp3",
    notesHz: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66],
    waveform: "triangle",
  },
  {
    trackId: "track_midnight_56k",
    title: "Midnight 56k Synth",
    artist: "Roxy FM Bootleg",
    durationLabel: "02:58",
    bpm: 105,
    audioUrl: "/audio/music/bgm_midnight_56k.mp3",
    notesHz: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 246.94],
    waveform: "square",
  },
  {
    trackId: "track_cedarway_neon",
    title: "Cedarway Neon Echo",
    artist: "Canal Bridge Trio",
    durationLabel: "02:02",
    bpm: 92,
    audioUrl: "/audio/music/bgm_cedarway_neon.mp3",
    notesHz: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
    waveform: "sine",
  },
  {
    trackId: "track_ridge_dusk",
    title: "Ridge Track at Dusk (Luca Demo)",
    artist: "Luca (4-Track Cassette)",
    durationLabel: "03:00",
    bpm: 95,
    audioUrl: "/audio/music/bgm_ridge_dusk.mp3",
    notesHz: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66, 246.94, 220.0],
    waveform: "triangle",
  },
];

let sharedCtx: AudioContext | null = null;
let globalMuted = false;
let globalOsUiScale = 0.6;

export function syncOrionAudioBusState(
  muted: boolean,
  masterVolume: number,
  osUiVolume: number,
): void {
  globalMuted = muted;
  globalOsUiScale = Math.max(0, Math.min(1, masterVolume * osUiVolume));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainValue = 0.055,
): void {
  const scaledGain = gainValue * globalOsUiScale;
  if (scaledGain <= 0.0005) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(
    scaledGain,
    ctx.currentTime + startOffset + 0.02,
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + startOffset + duration,
  );
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playOrionSfx(kind: OrionSfxKind, enabled = true): void {
  if (!enabled || globalMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (kind) {
    case "boot":
      playTone(ctx, 261.63, 0, 0.35, "triangle", 0.075);
      playTone(ctx, 329.63, 0.1, 0.35, "triangle", 0.075);
      playTone(ctx, 392.0, 0.2, 0.4, "sine", 0.08);
      playTone(ctx, 493.88, 0.32, 0.5, "sine", 0.075);
      playTone(ctx, 587.33, 0.44, 0.65, "sine", 0.085);
      break;
    case "click":
      playTone(ctx, 820, 0, 0.032, "square", 0.025);
      break;
    case "dialup":
      playTone(ctx, 697, 0, 0.08, "sine", 0.035);
      playTone(ctx, 1209, 0, 0.08, "sine", 0.035);
      playTone(ctx, 2100, 0.12, 0.2, "sine", 0.04);
      playTone(ctx, 1200, 0.34, 0.11, "square", 0.03);
      playTone(ctx, 1650, 0.46, 0.18, "sawtooth", 0.03);
      break;
    case "pulse_msg":
      playTone(ctx, 659.25, 0, 0.1, "sine", 0.08);
      playTone(ctx, 880.0, 0.09, 0.18, "sine", 0.075);
      break;
    case "pulse_online":
      playTone(ctx, 523.25, 0, 0.09, "triangle", 0.065);
      playTone(ctx, 659.25, 0.08, 0.14, "triangle", 0.065);
      break;
    case "error":
      playTone(ctx, 196.0, 0, 0.12, "sawtooth", 0.06);
      playTone(ctx, 155.56, 0.12, 0.2, "sawtooth", 0.06);
      break;
    case "download_done":
      playTone(ctx, 523.25, 0, 0.09, "sine", 0.065);
      playTone(ctx, 659.25, 0.09, 0.09, "sine", 0.065);
      playTone(ctx, 783.99, 0.18, 0.22, "sine", 0.075);
      break;
    case "cd_spin":
      playTone(ctx, 180, 0, 0.22, "triangle", 0.04);
      playTone(ctx, 260, 0.18, 0.26, "sine", 0.035);
      break;
    case "cash":
      playTone(ctx, 987.77, 0, 0.08, "triangle", 0.065);
      playTone(ctx, 1318.51, 0.08, 0.22, "triangle", 0.075);
      break;
    case "hdd_seek":
      playTone(ctx, 142, 0, 0.025, "square", 0.02);
      playTone(ctx, 195, 0.032, 0.02, "triangle", 0.018);
      playTone(ctx, 128, 0.068, 0.022, "square", 0.016);
      break;
    case "ram_warn":
      playTone(ctx, 311.13, 0, 0.11, "triangle", 0.06);
      playTone(ctx, 277.18, 0.12, 0.18, "triangle", 0.055);
      break;
    case "confirm":
      playTone(ctx, 587.33, 0, 0.075, "triangle", 0.045);
      playTone(ctx, 880.0, 0.07, 0.14, "sine", 0.048);
      break;
  }
}

export function playRetroAmpStep(
  track: RetroAmpTrack,
  stepIndex: number,
  enabled = true,
): void {
  if (!enabled || globalMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const note = track.notesHz[stepIndex % track.notesHz.length];
  playTone(ctx, note, 0, 0.28, track.waveform, 0.04);
  if (stepIndex % 2 === 0) {
    playTone(ctx, note * 0.5, 0, 0.32, "sine", 0.032);
  }
}
