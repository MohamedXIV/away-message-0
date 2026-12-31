import type { SpatialAudioBus } from "../../audio/spatialAudioEngine";
import type { AdaptiveNowPlaying } from "../../audio/useAdaptiveGameAudio";

export interface AudioMixerSectionProps {
  readonly busVolumes: Readonly<Record<SpatialAudioBus, number>>;
  readonly audioMuted: boolean;
  readonly nowPlaying: AdaptiveNowPlaying | null;
  readonly onBusVolumeChange: (bus: SpatialAudioBus, value: number) => void;
}

const MIXER_ROWS: readonly {
  readonly bus: SpatialAudioBus;
  readonly label: string;
}[] = [
  { bus: "master", label: "Master" },
  { bus: "music", label: "Music" },
  { bus: "ambience", label: "Ambience" },
  { bus: "sfx", label: "SFX" },
  { bus: "os_ui", label: "Orion OS" },
];

export function AudioMixerSection({
  busVolumes,
  audioMuted,
  nowPlaying,
  onBusVolumeChange,
}: AudioMixerSectionProps) {
  return (
    <div className="vn-modal-section">
      <h3>Soundtrack &amp; Mixer</h3>
      {nowPlaying && (
        <div
          className="vn-now-playing"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            padding: "0.65rem 0.85rem",
            borderRadius: "10px",
            background: "rgba(255, 246, 232, 0.06)",
            border: "1px solid rgba(255, 246, 232, 0.14)",
            marginBottom: "0.75rem",
          }}
        >
          <div>
            <strong
              className="vn-now-playing__title"
              style={{
                display: "block",
                fontSize: "0.88rem",
                color: "rgba(255, 248, 238, 0.96)",
              }}
            >
              {nowPlaying.title}
            </strong>
            <span
              className="vn-now-playing__mood"
              style={{
                display: "block",
                fontSize: "0.74rem",
                color: "rgba(255, 236, 210, 0.68)",
              }}
            >
              {nowPlaying.mood}
            </span>
          </div>
          <span
            className="vn-now-playing__mood"
            style={{
              fontSize: "0.74rem",
              color: "rgba(255, 236, 210, 0.68)",
            }}
          >
            {audioMuted ? "Muted" : "Playing"}
          </span>
        </div>
      )}
      <div
        className="vn-audio-mixer"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.55rem",
          marginTop: "0.65rem",
        }}
      >
        {MIXER_ROWS.map(({ bus, label }) => {
          const pct = Math.round(busVolumes[bus] * 100);
          return (
            <label
              key={bus}
              className="vn-audio-slider-row"
              style={{
                display: "grid",
                gridTemplateColumns: "5.5rem 1fr 2.8rem",
                alignItems: "center",
                gap: "0.6rem",
                fontSize: "0.82rem",
                color: "rgba(255, 246, 232, 0.86)",
              }}
            >
              <span>{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={pct}
                disabled={audioMuted && bus !== "master"}
                style={{ width: "100%", accentColor: "#e6b46b", cursor: "pointer" }}
                onChange={(event) =>
                  onBusVolumeChange(bus, Number(event.target.value) / 100)
                }
              />
              <output
                style={{
                  textAlign: "right",
                  fontVariantNumeric: "tabular-nums",
                  fontSize: "0.78rem",
                  color: "rgba(255, 236, 210, 0.74)",
                }}
              >
                {`${pct}%`}
              </output>
            </label>
          );
        })}
      </div>
    </div>
  );
}
