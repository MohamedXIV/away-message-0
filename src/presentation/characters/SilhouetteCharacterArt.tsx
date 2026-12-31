import type { SilhouetteVisualPreset } from "../../activities/silhouetteTownfolk";
import type { TimeOfDayPhase } from "../vn/VnSceneArt";

export interface SilhouetteCharacterArtProps {
  readonly preset: SilhouetteVisualPreset;
  readonly rimAccentHex: string;
  readonly scenePhase: TimeOfDayPhase;
  readonly size?: "ambient" | "counter";
  readonly className?: string;
}

function getPhaseInkFill(scenePhase: TimeOfDayPhase): {
  readonly top: string;
  readonly bottom: string;
} {
  switch (scenePhase) {
    case "morning":
      return { top: "#242333", bottom: "#13131d" };
    case "afternoon":
      return { top: "#222933", bottom: "#141820" };
    case "sunset":
      return { top: "#2a1f28", bottom: "#161117" };
    case "night":
    default:
      return { top: "#171c29", bottom: "#0c0f17" };
  }
}

/**
 * Painterly illustrated 2005 silhouette character figure with warm rim lighting
 * and distinctive archetype silhouettes (flat cap, violin case, courier pack,
 * camera strap, headphones, sunhat, etc.).
 */
export function SilhouetteCharacterArt({
  preset,
  rimAccentHex,
  scenePhase,
  size = "ambient",
  className = "",
}: SilhouetteCharacterArtProps) {
  const fill = getPhaseInkFill(scenePhase);
  const gradId = `sil_grad_${preset}_${size}`;
  const rimId = `sil_rim_${preset}_${size}`;
  const height = size === "counter" ? 260 : 210;
  const width = size === "counter" ? 190 : 150;

  return (
    <svg
      viewBox="0 0 180 240"
      width={width}
      height={height}
      className={className}
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill.top} />
          <stop offset="100%" stopColor={fill.bottom} />
        </linearGradient>
        <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0%" stopColor={rimAccentHex} stopOpacity="0.85" />
          <stop offset="45%" stopColor={rimAccentHex} stopOpacity="0.22" />
          <stop offset="100%" stopColor={rimAccentHex} stopOpacity="0.0" />
        </linearGradient>
      </defs>

      {/* Subtle ambient rim glow behind shoulders */}
      <ellipse
        cx="90"
        cy="132"
        rx="52"
        ry="78"
        fill={rimAccentHex}
        opacity="0.11"
      />

      {/* Base painterly torso & shoulders */}
      <path
        d="M36 240 C38 176 46 138 66 124 L74 118 L75 104 L105 104 L106 118 L114 124 C134 138 142 176 144 240 Z"
        fill={`url(#${gradId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="2.2"
      />

      {/* Head & neck */}
      <ellipse
        cx="90"
        cy="74"
        rx="24"
        ry="28"
        fill={`url(#${gradId})`}
        stroke={`url(#${rimId})`}
        strokeWidth="2"
      />

      {/* Preset-specific silhouette headgear & signature 2005 props */}
      {preset === "flat_cap_satchel" && (
        <>
          <path
            d="M62 64 C66 44 112 42 124 60 L132 64 L64 68 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
          <path
            d="M66 126 L124 218"
            stroke={rimAccentHex}
            strokeWidth="4.5"
            strokeOpacity="0.55"
            strokeLinecap="round"
          />
          <rect
            x="114"
            y="186"
            width="34"
            height="42"
            rx="5"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.6"
          />
        </>
      )}

      {preset === "violin_case_coat" && (
        <>
          <path
            d="M68 62 C64 82 62 104 68 118 M112 62 C116 82 118 104 112 118"
            stroke={fill.top}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M126 118 C139 118 148 138 145 162 C152 178 153 212 138 228 C124 232 115 212 119 182 C115 162 116 126 126 118 Z"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.8"
            strokeOpacity="0.72"
          />
          <path
            d="M72 126 L90 148 L108 126"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.8"
            strokeOpacity="0.5"
          />
        </>
      )}

      {preset === "courier_cap_pack" && (
        <>
          <path
            d="M66 60 C70 42 110 42 116 58 L134 55 L118 65 L64 65 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.7"
          />
          <path
            d="M114 126 L56 210"
            stroke={rimAccentHex}
            strokeWidth="6"
            strokeOpacity="0.55"
            strokeLinecap="round"
          />
          <rect
            x="32"
            y="144"
            width="22"
            height="56"
            rx="6"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </>
      )}

      {preset === "camera_strap_scarf" && (
        <>
          <path
            d="M62 112 Q90 132 118 112 L114 134 Q90 146 66 134 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
          <path
            d="M76 126 L84 176 M104 126 L96 176"
            stroke={rimAccentHex}
            strokeWidth="1.8"
            strokeOpacity="0.65"
          />
          <rect
            x="76"
            y="174"
            width="28"
            height="20"
            rx="3"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.75"
          />
          <circle
            cx="90"
            cy="184"
            r="6"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
        </>
      )}

      {preset === "headphones_beanie" && (
        <>
          <path
            d="M64 68 C64 42 116 42 116 68 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
          <path
            d="M62 76 C62 36 118 36 118 76"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="3.2"
            strokeOpacity="0.78"
          />
          <rect x="57" y="68" width="9" height="20" rx="4" fill={rimAccentHex} fillOpacity="0.75" />
          <rect x="114" y="68" width="9" height="20" rx="4" fill={rimAccentHex} fillOpacity="0.75" />
        </>
      )}

      {preset === "sunhat_tote" && (
        <>
          <ellipse
            cx="90"
            cy="58"
            rx="44"
            ry="9"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.7"
            strokeOpacity="0.7"
          />
          <path
            d="M68 58 C70 38 110 38 112 58 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.5"
            strokeOpacity="0.5"
          />
          <path
            d="M116 146 L142 146 L146 218 L112 218 Z"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
        </>
      )}

      {preset === "windbreaker_whistle" && (
        <>
          <path
            d="M64 114 L90 128 L116 114 L120 132 L90 144 L60 132 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
          <path
            d="M84 128 L90 166 L96 128"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.75"
          />
          <circle cx="90" cy="170" r="5" fill={rimAccentHex} fillOpacity="0.8" />
        </>
      )}

      {preset === "newsboy_portfolio" && (
        <>
          <path
            d="M62 62 C64 40 116 40 120 60 L128 65 L62 66 Z"
            fill={fill.top}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.65"
          />
          <rect
            x="118"
            y="146"
            width="36"
            height="64"
            rx="3"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.68"
          />
        </>
      )}

      {preset === "baker_apron_thermos" && (
        <>
          <path
            d="M68 128 L112 128 L116 238 L64 238 Z"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.8"
            strokeOpacity="0.55"
          />
          <rect
            x="124"
            y="164"
            width="16"
            height="42"
            rx="4"
            fill={fill.bottom}
            stroke={rimAccentHex}
            strokeWidth="1.7"
            strokeOpacity="0.8"
          />
        </>
      )}

      {preset === "glasses_longcoat" && (
        <>
          <circle
            cx="81"
            cy="74"
            r="6.5"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.7"
            strokeOpacity="0.85"
          />
          <circle
            cx="99"
            cy="74"
            r="6.5"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.7"
            strokeOpacity="0.85"
          />
          <line
            x1="87.5"
            y1="74"
            x2="92.5"
            y2="74"
            stroke={rimAccentHex}
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
          <path
            d="M62 120 L74 164 L90 144 L106 164 L118 120"
            fill="none"
            stroke={rimAccentHex}
            strokeWidth="1.8"
            strokeOpacity="0.55"
          />
        </>
      )}
    </svg>
  );
}
