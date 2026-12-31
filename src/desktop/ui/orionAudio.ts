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
  readonly notesHz: readonly number[];
  readonly waveform: OscillatorType;
}

export const RETROAMP_TRACKS: readonly RetroAmpTrack[] = [
  {
    trackId: "track_alderbrook_rain",
    title: "Alderbrook Rain (Lo-Fi Study)",
    artist: "Motel Tape Club",
    durationLabel: "03:18",
    bpm: 84,
    notesHz: [261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66],
    waveform: "triangle",
  },
  {
    trackId: "track_midnight_56k",
    title: "Midnight 56k Synth",
    artist: "Roxy FM Bootleg",
    durationLabel: "02:54",
    bpm: 108,
    notesHz: [220.0, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 246.94],
    waveform: "square",
  },
  {
    trackId: "track_cedarway_neon",
    title: "Cedarway Neon Echo",
    artist: "Canal Bridge Trio",
    durationLabel: "03:42",
    bpm: 92,
    notesHz: [293.66, 349.23, 440.0, 523.25, 440.0, 392.0, 349.23, 329.63],
    waveform: "sine",
  },
  {
    trackId: "track_ridge_dusk",
    title: "Ridge Track at Dusk (Luca Demo)",
    artist: "Luca (4-Track Cassette)",
    durationLabel: "02:46",
    bpm: 96,
    notesHz: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66, 246.94, 220.0],
    waveform: "triangle",
  },
];

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playOrionSfx(kind: OrionSfxKind, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  switch (kind) {
    case "boot":
      playTone(ctx, 293.66, 0, 0.18, "triangle", 0.06);
      playTone(ctx, 369.99, 0.14, 0.2, "triangle", 0.06);
      playTone(ctx, 440.0, 0.28, 0.28, "triangle", 0.065);
      playTone(ctx, 587.33, 0.42, 0.45, "sine", 0.06);
      break;
    case "click":
      playTone(ctx, 820, 0, 0.035, "square", 0.018);
      break;
    case "dialup":
      playTone(ctx, 1200, 0, 0.09, "square", 0.025);
      playTone(ctx, 1650, 0.1, 0.09, "square", 0.025);
      playTone(ctx, 980, 0.21, 0.12, "sawtooth", 0.022);
      playTone(ctx, 2100, 0.34, 0.2, "sine", 0.03);
      break;
    case "pulse_msg":
      playTone(ctx, 659.25, 0, 0.1, "sine", 0.06);
      playTone(ctx, 880.0, 0.1, 0.16, "sine", 0.055);
      break;
    case "pulse_online":
      playTone(ctx, 523.25, 0, 0.09, "triangle", 0.05);
      playTone(ctx, 659.25, 0.08, 0.12, "triangle", 0.05);
      break;
    case "error":
      playTone(ctx, 196.0, 0, 0.12, "sawtooth", 0.045);
      playTone(ctx, 155.56, 0.12, 0.18, "sawtooth", 0.045);
      break;
    case "download_done":
      playTone(ctx, 523.25, 0, 0.09, "sine", 0.05);
      playTone(ctx, 659.25, 0.09, 0.09, "sine", 0.05);
      playTone(ctx, 783.99, 0.18, 0.18, "sine", 0.055);
      break;
    case "cd_spin":
      playTone(ctx, 180, 0, 0.22, "triangle", 0.03);
      playTone(ctx, 260, 0.18, 0.24, "sine", 0.025);
      break;
    case "cash":
      playTone(ctx, 987.77, 0, 0.08, "triangle", 0.05);
      playTone(ctx, 1318.51, 0.08, 0.18, "triangle", 0.055);
      break;
    case "hdd_seek":
      // Subtle period-authentic IDE head seek chatter
      playTone(ctx, 142, 0, 0.025, "square", 0.015);
      playTone(ctx, 195, 0.032, 0.02, "triangle", 0.014);
      playTone(ctx, 128, 0.068, 0.022, "square", 0.012);
      break;
    case "ram_warn":
      playTone(ctx, 311.13, 0, 0.11, "triangle", 0.048);
      playTone(ctx, 277.18, 0.12, 0.16, "triangle", 0.045);
      break;
    case "confirm":
      playTone(ctx, 587.33, 0, 0.075, "triangle", 0.045);
      playTone(ctx, 880.0, 0.07, 0.14, "sine", 0.048);
      break;
  }
}

export function playRetroAmpStep(track: RetroAmpTrack, stepIndex: number, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const note = track.notesHz[stepIndex % track.notesHz.length];
  playTone(ctx, note, 0, 0.28, track.waveform, 0.035);
  if (stepIndex % 2 === 0) {
    playTone(ctx, note * 0.5, 0, 0.32, "sine", 0.028);
  }
}
