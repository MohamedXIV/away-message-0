import type { CharacterExpression } from "../../characters/contracts";
import type { WeatherCondition } from "../../world/weatherEngine";

export type TimeOfDayPhase = "morning" | "afternoon" | "sunset" | "night";

export function getTimeOfDayPhase(hour: number): TimeOfDayPhase {
  if (hour >= 6 && hour < 12) {
    return "morning";
  }
  if (hour >= 12 && hour < 17) {
    return "afternoon";
  }
  if (hour >= 17 && hour < 20) {
    return "sunset";
  }
  return "night";
}

interface SkyPalette {
  readonly top: string;
  readonly mid: string;
  readonly bottom: string;
  readonly ambientOverlay: string;
  readonly ambientOpacity: number;
  readonly lampGlow: number;
  readonly showStars: boolean;
}

const SKY_PALETTES: Readonly<Record<TimeOfDayPhase, SkyPalette>> = {
  morning: {
    top: "#5a9bd4",
    mid: "#9bc9eb",
    bottom: "#fbe2b4",
    ambientOverlay: "#fff3d1",
    ambientOpacity: 0.08,
    lampGlow: 0.15,
    showStars: false,
  },
  afternoon: {
    top: "#2f78c4",
    mid: "#6eb2eb",
    bottom: "#d7eeff",
    ambientOverlay: "#ffffff",
    ambientOpacity: 0.04,
    lampGlow: 0.1,
    showStars: false,
  },
  sunset: {
    top: "#2e2959",
    mid: "#b8555c",
    bottom: "#f5a553",
    ambientOverlay: "#ff7e3d",
    ambientOpacity: 0.18,
    lampGlow: 0.6,
    showStars: false,
  },
  night: {
    top: "#090f24",
    mid: "#142042",
    bottom: "#233663",
    ambientOverlay: "#0b1433",
    ambientOpacity: 0.42,
    lampGlow: 0.95,
    showStars: true,
  },
};

export interface VnSceneBackdropProps {
  readonly viewId: string;
  readonly hour: number;
  readonly weather?: WeatherCondition;
}

export function VnSceneBackdrop({
  viewId,
  hour,
  weather = "clear",
}: VnSceneBackdropProps) {
  const phase = getTimeOfDayPhase(hour);
  const sky = SKY_PALETTES[phase];
  const isRaining = weather === "light_rain";
  const isOvercast = weather === "overcast" || weather === "light_rain";

  return (
    <div className={`vn-stage-art vn-stage-art--${phase}`} aria-hidden="true">
      <svg
        className="vn-stage-art__svg"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="vn_sky_grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={sky.top} />
            <stop offset="55%" stopColor={sky.mid} />
            <stop offset="100%" stopColor={sky.bottom} />
          </linearGradient>
          <radialGradient id="vn_crt_glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#72e8ff" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#72e8ff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="vn_lamp_glow" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor="#ffd580"
              stopOpacity={sky.lampGlow * 0.8}
            />
            <stop offset="100%" stopColor="#ffd580" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="vn_floor_wood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5a3d2b" />
            <stop offset="100%" stopColor="#382418" />
          </linearGradient>
          <linearGradient id="vn_wall_warm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#353d56" />
            <stop offset="100%" stopColor="#252b3d" />
          </linearGradient>
        </defs>

        {renderSceneLayer(viewId, sky)}

        {isOvercast && (
          <rect
            x="0"
            y="0"
            width="1600"
            height="900"
            fill="#1e293b"
            opacity="0.16"
          />
        )}

        {isRaining && (
          <g stroke="#bae6fd" strokeWidth="2" opacity="0.35">
            <line x1="180" y1="0" x2="120" y2="260" />
            <line x1="360" y1="80" x2="300" y2="340" />
            <line x1="560" y1="20" x2="500" y2="280" />
            <line x1="780" y1="110" x2="720" y2="390" />
            <line x1="980" y1="30" x2="920" y2="310" />
            <line x1="1190" y1="90" x2="1130" y2="360" />
            <line x1="1420" y1="40" x2="1360" y2="300" />
            <line x1="260" y1="420" x2="200" y2="690" />
            <line x1="680" y1="460" x2="620" y2="740" />
            <line x1="1080" y1="440" x2="1020" y2="720" />
            <line x1="1480" y1="480" x2="1420" y2="760" />
          </g>
        )}

        <rect
          x="0"
          y="0"
          width="1600"
          height="900"
          fill={sky.ambientOverlay}
          opacity={sky.ambientOpacity}
        />
      </svg>
      <div className="vn-stage-art__vignette" />
    </div>
  );
}

function renderStars(show: boolean) {
  if (!show) {
    return null;
  }
  return (
    <g fill="#fff8d6" opacity="0.85">
      <circle cx="240" cy="110" r="2.5" />
      <circle cx="410" cy="75" r="2" />
      <circle cx="620" cy="130" r="2.2" />
      <circle cx="880" cy="95" r="2.6" />
      <circle cx="1140" cy="140" r="2" />
      <circle cx="1360" cy="80" r="2.5" />
      <circle cx="1470" cy="160" r="1.8" />
      <circle cx="1290" cy="175" r="16" fill="#fff1c2" opacity="0.9" />
    </g>
  );
}

function renderSceneLayer(viewId: string, sky: SkyPalette) {
  switch (viewId) {
    case "focus_home_desk":
    case "focus_school_library_pc":
    case "focus_internet_cafe_pc": {
      const isLibrary = viewId === "focus_school_library_pc";
      const isCafe = viewId === "focus_internet_cafe_pc";
      const wallFill = isCafe ? "#141d30" : isLibrary ? "#2d2621" : "#23283b";
      const screenFill = isCafe ? "#2a397a" : isLibrary ? "#1e5659" : "#27639c";
      const bezelFill = isCafe ? "#2d3748" : "#d8d2c2";
      const label = isCafe
        ? "NETPULSE BOOTH #4 · ORION OS 6.0"
        : isLibrary
          ? "CAMPUS LIBRARY PC #2"
          : "ORION OS READY";

      return (
        <g>
          <rect x="0" y="0" width="1600" height="900" fill={wallFill} />
          <rect x="980" y="40" width="540" height="460" rx="8" fill="url(#vn_sky_grad)" />
          {renderStars(sky.showStars)}
          <g stroke="#2a2d3a" strokeWidth="10" fill="none">
            <rect x="980" y="40" width="540" height="460" />
            <line x1="1250" y1="40" x2="1250" y2="500" />
            <line x1="980" y1="270" x2="1520" y2="270" />
          </g>
          <polygon points="0,630 1600,630 1600,900 0,900" fill={isCafe ? "#283247" : "#6d472e"} />
          <rect x="0" y="615" width="1600" height="28" fill={isCafe ? "#3c4b69" : "#865839"} />
          <ellipse cx="690" cy="420" rx="340" ry="260" fill="url(#vn_crt_glow)" />
          <rect x="460" y="210" width="460" height="360" rx="22" fill={bezelFill} stroke="#999281" strokeWidth="8" />
          <rect x="498" y="245" width="384" height="270" rx="14" fill="#18324a" stroke="#5c584e" strokeWidth="6" />
          <rect x="510" y="257" width="360" height="246" rx="8" fill={screenFill} />
          <rect x="510" y="476" width="360" height="27" fill="#1d4475" />
          <text
            x="690"
            y="385"
            textAnchor="middle"
            fill="#e2f1ff"
            fontSize="18"
            fontFamily="monospace"
          >
            {label}
          </text>
          <circle cx="888" cy="542" r="6" fill="#46e37a" />
          <path d="M615,570 L765,570 L810,625 L570,625 Z" fill="#c4beb0" stroke="#928b7c" strokeWidth="5" />
          <polygon points="440,680 950,680 990,785 400,785" fill={isCafe ? "#1e293b" : "#dcd6c7"} stroke="#9e9788" strokeWidth="5" />
          <polygon points="465,698 925,698 955,765 435,765" fill={isCafe ? "#334155" : "#bfb8a8"} />
        </g>
      );
    }

    case "view_neighborhood_internet_cafe":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="600" fill="#151d30" />
          <rect x="0" y="600" width="1600" height="300" fill="#1e293b" />
          {/* Neon NetPulse sign */}
          <rect x="560" y="55" width="480" height="68" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="5" />
          <text x="800" y="99" textAnchor="middle" fill="#7dd3fc" fontSize="28" fontWeight="700" fontFamily="monospace">
            NETPULSE CAFÉ · DSL 512K
          </text>
          {/* Glass door back to street */}
          <rect x="85" y="170" width="215" height="430" fill="url(#vn_sky_grad)" stroke="#38bdf8" strokeWidth="8" />
          {renderStars(sky.showStars)}
          {/* PC Parts display counter */}
          <rect x="390" y="340" width="450" height="245" rx="8" fill="#1e293b" stroke="#64748b" strokeWidth="6" />
          <rect x="415" y="365" width="400" height="110" rx="4" fill="#38bdf8" opacity="0.22" stroke="#7dd3fc" strokeWidth="3" />
          <rect x="445" y="395" width="105" height="55" rx="4" fill="#10b981" />
          <rect x="570" y="395" width="105" height="55" rx="4" fill="#6366f1" />
          <rect x="695" y="395" width="95" height="55" rx="4" fill="#f59e0b" />
          <text x="615" y="535" textAnchor="middle" fill="#cbd5e1" fontSize="20" fontFamily="monospace">
            RAM · DSL · ORION 6.0
          </text>
          {/* Public High-Spec PC Booth #4 */}
          <ellipse cx="1215" cy="445" rx="260" ry="185" fill="url(#vn_crt_glow)" />
          <rect x="960" y="495" width="520" height="28" rx="4" fill="#334155" />
          <rect x="1095" y="340" width="240" height="155" rx="12" fill="#1e293b" stroke="#64748b" strokeWidth="6" />
          <rect x="1115" y="358" width="200" height="114" rx="6" fill="#2a397a" />
          <circle cx="1315" cy="480" r="5" fill="#46e37a" />
        </g>
      );

    case "view_neighborhood_corner_mart":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="600" fill="#e6e1d3" />
          <rect x="0" y="600" width="1600" height="300" fill="#b7bec7" />
          <rect x="260" y="42" width="340" height="18" rx="6" fill="#ffffff" />
          <rect x="960" y="42" width="340" height="18" rx="6" fill="#ffffff" />
          <rect x="75" y="160" width="230" height="440" fill="url(#vn_sky_grad)" stroke="#2c6e63" strokeWidth="12" />
          {renderStars(sky.showStars)}
          <rect x="1060" y="150" width="460" height="420" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="8" />
          <g fill="#7dd3fc" opacity="0.65">
            <rect x="1090" y="185" width="120" height="350" rx="4" />
            <rect x="1230" y="185" width="120" height="350" rx="4" />
            <rect x="1370" y="185" width="120" height="350" rx="4" />
          </g>
          <rect x="380" y="210" width="580" height="340" rx="6" fill="#334155" />
          <g fill="#f59e0b">
            <rect x="405" y="245" width="90" height="58" rx="4" />
            <rect x="515" y="245" width="90" height="58" rx="4" fill="#ef4444" />
            <rect x="625" y="245" width="90" height="58" rx="4" fill="#22c55e" />
            <rect x="735" y="245" width="90" height="58" rx="4" fill="#3b82f6" />
          </g>
          <rect x="440" y="540" width="760" height="240" rx="8" fill="#2c6e63" stroke="#1b433c" strokeWidth="8" />
          <rect x="425" y="520" width="790" height="30" rx="4" fill="#dcd3c2" />
          <rect x="530" y="455" width="140" height="68" rx="6" fill="#d8d2c2" stroke="#64748b" strokeWidth="4" />
          <rect x="550" y="468" width="95" height="24" fill="#1e293b" />
        </g>
      );

    case "view_school_library":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="620" fill="#473930" />
          <rect x="0" y="620" width="1600" height="280" fill="url(#vn_floor_wood)" />
          <rect x="110" y="100" width="320" height="340" fill="url(#vn_sky_grad)" stroke="#2b211b" strokeWidth="10" />
          {renderStars(sky.showStars)}
          <rect x="490" y="110" width="460" height="490" fill="#6b442a" stroke="#3d2415" strokeWidth="8" />
          <g fill="#c2594a">
            <rect x="515" y="145" width="45" height="90" />
            <rect x="565" y="155" width="35" height="80" fill="#3b6e8c" />
            <rect x="610" y="140" width="40" height="95" fill="#d4a24c" />
            <rect x="660" y="150" width="48" height="85" fill="#4f7a58" />
          </g>
          <ellipse cx="1235" cy="480" rx="220" ry="155" fill="url(#vn_crt_glow)" />
          <rect x="1030" y="525" width="430" height="26" fill="#7c5234" />
          <rect x="1055" y="551" width="22" height="175" fill="#523520" />
          <rect x="1415" y="551" width="22" height="175" fill="#523520" />
          <rect x="1135" y="385" width="195" height="140" rx="10" fill="#d8d2c2" stroke="#8f8878" strokeWidth="6" />
          <rect x="1154" y="403" width="157" height="100" rx="5" fill="#1e5659" />
          <circle cx="1312" cy="512" r="4" fill="#46e37a" />
        </g>
      );

    case "view_home_hallway":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="630" fill="#3b3648" />
          <rect x="0" y="630" width="1600" height="270" fill="url(#vn_floor_wood)" />
          <rect x="0" y="450" width="1600" height="180" fill="#4b4252" />
          <line x1="0" y1="450" x2="1600" y2="450" stroke="#76677f" strokeWidth="8" />
          <rect x="110" y="180" width="290" height="450" rx="6" fill="#231f2e" stroke="#63556d" strokeWidth="10" />
          <g fill="#4d3a2c">
            <rect x="135" y="575" width="240" height="35" />
            <rect x="155" y="520" width="200" height="35" />
            <rect x="175" y="465" width="160" height="35" />
            <rect x="195" y="410" width="120" height="35" />
          </g>
          <rect x="1030" y="150" width="330" height="480" rx="6" fill="#6b4430" stroke="#3c2317" strokeWidth="12" />
          <rect x="1085" y="205" width="220" height="150" rx="4" fill="url(#vn_sky_grad)" stroke="#3c2317" strokeWidth="8" />
          {renderStars(sky.showStars)}
          <circle cx="1325" cy="415" r="12" fill="#e6c367" />
          <ellipse cx="1195" cy="740" rx="220" ry="58" fill="#5e434d" stroke="#856270" strokeWidth="6" />
          <circle cx="720" cy="400" r="220" fill="url(#vn_lamp_glow)" />
        </g>
      );

    case "view_neighborhood_street":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="560" fill="url(#vn_sky_grad)" />
          {renderStars(sky.showStars)}
          <path d="M0,450 Q280,350 560,435 T1120,420 T1600,440 L1600,560 L0,560 Z" fill="#2b4244" />
          <rect x="70" y="310" width="320" height="250" fill="#4f5a6e" />
          <polygon points="45,315 230,205 415,315" fill="#3a3345" />
          <rect x="130" y="370" width="80" height="75" fill="#ffd98a" opacity={0.35 + sky.lampGlow * 0.55} />
          <rect x="260" y="370" width="80" height="75" fill="#ffd98a" opacity={0.3 + sky.lampGlow * 0.55} />
          {/* NetPulse Internet Café storefront */}
          <rect x="595" y="285" width="315" height="275" fill="#1e293b" stroke="#38bdf8" strokeWidth="5" />
          <rect x="615" y="305" width="275" height="44" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
          <text x="752" y="334" textAnchor="middle" fill="#7dd3fc" fontSize="20" fontWeight="700" fontFamily="monospace">
            NETPULSE CAFÉ
          </text>
          <rect x="635" y="370" width="130" height="110" fill="#38bdf8" opacity="0.35" stroke="#64748b" strokeWidth="4" />
          <rect x="785" y="370" width="90" height="190" fill="#334155" stroke="#64748b" strokeWidth="4" />
          {/* Corner Mart storefront */}
          <rect x="940" y="265" width="580" height="295" fill="#dcd3c2" stroke="#5e574c" strokeWidth="6" />
          <rect x="920" y="255" width="620" height="58" fill="#2c6e63" />
          <rect x="975" y="340" width="240" height="165" fill="#88c5d8" opacity="0.65" stroke="#424a57" strokeWidth="6" />
          <rect x="1260" y="355" width="120" height="205" fill="#5d94a8" stroke="#3c434f" strokeWidth="6" />
          <rect x="1030" y="370" width="115" height="42" rx="6" fill="#23192d" stroke="#ff5e7e" strokeWidth="4" />
          <text x="1088" y="398" textAnchor="middle" fill="#ff7c98" fontSize="22" fontWeight="700" fontFamily="monospace">
            OPEN
          </text>
          <rect x="520" y="110" width="20" height="480" fill="#3b322c" />
          <rect x="465" y="155" width="130" height="12" fill="#3b322c" />
          <path d="M0,150 Q260,210 520,160 T1600,190" stroke="#1e222e" strokeWidth="3" fill="none" />
          <rect x="0" y="555" width="1600" height="110" fill="#9ea3ad" />
          <rect x="0" y="665" width="1600" height="235" fill="#323846" />
        </g>
      );

    case "view_neighborhood_bus_stop":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="580" fill="url(#vn_sky_grad)" />
          {renderStars(sky.showStars)}
          <path d="M0,470 Q400,390 800,455 T1600,435 L1600,580 L0,580 Z" fill="#2c4445" />
          <rect x="275" y="135" width="18" height="465" fill="#394252" />
          <circle cx="385" cy="180" r="240" fill="url(#vn_lamp_glow)" />
          <rect x="520" y="255" width="560" height="24" rx="6" fill="#2f566e" />
          <rect x="545" y="279" width="18" height="320" fill="#475569" />
          <rect x="1037" y="279" width="18" height="320" fill="#475569" />
          <rect x="563" y="285" width="474" height="260" fill="#a8d1e8" opacity="0.28" stroke="#64748b" strokeWidth="5" />
          <rect x="615" y="495" width="370" height="24" rx="4" fill="#8f5d38" />
          <rect x="1195" y="235" width="14" height="365" fill="#475569" />
          <rect x="1140" y="210" width="124" height="86" rx="10" fill="#1d4ed8" stroke="#e2e8f0" strokeWidth="5" />
          <text x="1202" y="248" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="700" fontFamily="sans-serif">
            ROUTE 1
          </text>
          <rect x="0" y="585" width="1600" height="100" fill="#9ea3ad" />
          <rect x="0" y="685" width="1600" height="215" fill="#2f3644" />
        </g>
      );

    case "view_school_entrance":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="560" fill="url(#vn_sky_grad)" />
          {renderStars(sky.showStars)}
          <rect x="240" y="180" width="1120" height="400" fill="#8b4d44" stroke="#572c26" strokeWidth="8" />
          <rect x="220" y="160" width="1160" height="32" fill="#d9cbb8" />
          <polygon points="620,165 800,85 980,165" fill="#d9cbb8" stroke="#857868" strokeWidth="6" />
          <circle cx="800" cy="135" r="24" fill="#f8fafc" stroke="#334155" strokeWidth="4" />
          <rect x="690" y="340" width="220" height="240" fill="#3a4c5e" stroke="#d9cbb8" strokeWidth="10" />
          <rect x="0" y="580" width="1600" height="320" fill="#7c8791" />
          <polygon points="640,580 960,580 1120,900 480,900" fill="#b4bac2" />
        </g>
      );

    case "view_school_hallway":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="600" fill="#d8d2c5" />
          <rect x="0" y="600" width="1600" height="300" fill="#8b949e" />
          <g fill="#456b7d" stroke="#28424f" strokeWidth="5">
            <rect x="90" y="220" width="115" height="380" />
            <rect x="205" y="220" width="115" height="380" />
            <rect x="320" y="220" width="115" height="380" />
          </g>
          <rect x="570" y="210" width="200" height="390" rx="4" fill="#6b4b34" stroke="#3f2a1a" strokeWidth="10" />
          <rect x="960" y="190" width="230" height="410" rx="4" fill="#8a5d3b" stroke="#4f331e" strokeWidth="10" />
          <rect x="1250" y="150" width="280" height="300" fill="url(#vn_sky_grad)" stroke="#64748b" strokeWidth="10" />
          {renderStars(sky.showStars)}
        </g>
      );

    case "view_school_classroom":
    case "focus_school_desk":
      return (
        <g>
          <rect x="0" y="0" width="1600" height="620" fill="#dcd6c8" />
          <rect x="0" y="620" width="1600" height="280" fill="url(#vn_floor_wood)" />
          <rect x="70" y="95" width="380" height="400" fill="url(#vn_sky_grad)" stroke="#6b5848" strokeWidth="10" />
          {renderStars(sky.showStars)}
          <rect x="540" y="130" width="880" height="330" rx="6" fill="#234d3d" stroke="#855a36" strokeWidth="16" />
          <text x="980" y="245" textAnchor="middle" fill="#e6f2ec" fontSize="34" fontFamily="monospace" opacity="0.88">
            SENIOR YEAR 2005
          </text>
          <rect x="240" y="645" width="310" height="32" rx="4" fill="#9c6a41" />
          <rect x="645" y="645" width="310" height="32" rx="4" fill="#9c6a41" />
          <rect x="1050" y="645" width="310" height="32" rx="4" fill="#9c6a41" />
        </g>
      );

    case "view_home_bedroom":
    default:
      return (
        <g>
          <rect x="0" y="0" width="1600" height="620" fill="url(#vn_wall_warm)" />
          <rect x="0" y="620" width="1600" height="280" fill="url(#vn_floor_wood)" />
          <rect x="570" y="85" width="460" height="330" rx="6" fill="url(#vn_sky_grad)" stroke="#2c2f42" strokeWidth="14" />
          {renderStars(sky.showStars)}
          <line x1="800" y1="85" x2="800" y2="415" stroke="#2c2f42" strokeWidth="10" />
          <rect x="130" y="110" width="150" height="200" rx="4" fill="#d95b43" stroke="#1e2230" strokeWidth="6" />
          <rect x="315" y="140" width="130" height="165" rx="4" fill="#4a89dc" stroke="#1e2230" strokeWidth="6" />
          <ellipse cx="345" cy="495" rx="220" ry="165" fill="url(#vn_crt_glow)" />
          <rect x="145" y="540" width="430" height="28" rx="4" fill="#7c5234" />
          <rect x="245" y="395" width="195" height="145" rx="12" fill="#d8d2c2" stroke="#8f8878" strokeWidth="6" />
          <rect x="264" y="413" width="157" height="104" rx="6" fill="#2567a8" />
          <circle cx="424" cy="527" r="4" fill="#46e37a" />
          <rect x="640" y="535" width="450" height="195" rx="14" fill="#523626" />
          <rect x="655" y="560" width="420" height="145" rx="10" fill="#415a80" />
          <rect x="675" y="542" width="135" height="58" rx="16" fill="#ebe7dc" />
          <rect x="1180" y="160" width="265" height="460" rx="6" fill="#664532" stroke="#3d271b" strokeWidth="12" />
          <circle cx="1215" cy="405" r="11" fill="#e6c367" />
          <circle cx="1115" cy="470" r="190" fill="url(#vn_lamp_glow)" />
        </g>
      );
  }
}

export interface VnCharacterSpriteProps {
  readonly npcId: string;
  readonly expression: CharacterExpression;
}

export function VnCharacterSprite({
  npcId,
  expression,
}: VnCharacterSpriteProps) {
  const isClerk = npcId.includes("clerk") || npcId.includes("mart");
  const hairColor = isClerk ? "#3d2c2e" : "#253152";
  const hairHighlight = isClerk ? "#694d4f" : "#445b94";
  const outfitColor = isClerk ? "#286e5e" : "#2e405e";
  const accentColor = isClerk ? "#f4b942" : "#d9534f";

  const mouthPath =
    expression === "happy"
      ? "M108,140 Q120,152 132,140"
      : expression === "surprised"
        ? "M115,142 A5,6 0 1,0 125,142 A5,6 0 1,0 115,142"
        : expression === "tired"
          ? "M110,145 Q120,139 130,145"
          : "M111,142 Q120,146 129,142";

  const browOffset =
    expression === "focused" ? 4 : expression === "surprised" ? -5 : 0;

  return (
    <svg
      className="vn-sprite__svg"
      viewBox="0 0 240 340"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M58,95 Q55,190 68,215 L172,215 Q185,190 182,95 Q176,34 120,34 Q64,34 58,95 Z"
        fill={hairColor}
      />
      <path
        d="M36,340 L52,232 Q80,204 120,204 Q160,204 188,232 L204,340 Z"
        fill={outfitColor}
      />
      <polygon points="94,206 120,245 146,206" fill="#f1f5f9" />
      <polygon points="113,225 127,225 123,285 117,285" fill={accentColor} />
      <rect x="106" y="168" width="28" height="44" rx="10" fill="#f4d0b6" />
      <path
        d="M72,96 Q72,170 120,178 Q168,170 168,96 Q168,52 120,52 Q72,52 72,96 Z"
        fill="#fde2ce"
      />
      <ellipse cx="90" cy="132" rx="11" ry="5" fill="#f5989d" opacity="0.45" />
      <ellipse cx="150" cy="132" rx="11" ry="5" fill="#f5989d" opacity="0.45" />
      <g>
        <ellipse cx="97" cy="115" rx="11" ry={expression === "tired" ? 6 : 12} fill="#1f2937" />
        <ellipse cx="143" cy="115" rx="11" ry={expression === "tired" ? 6 : 12} fill="#1f2937" />
        <circle cx="93" cy="111" r="3.5" fill="#ffffff" />
        <circle cx="139" cy="111" r="3.5" fill="#ffffff" />
      </g>
      <path
        d={`M84,${96 + browOffset} Q97,${92 - browOffset} 109,${97 + browOffset}`}
        stroke={hairColor}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={`M131,${97 + browOffset} Q143,${92 - browOffset} 156,${96 + browOffset}`}
        stroke={hairColor}
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d={mouthPath}
        stroke="#8c4a4a"
        strokeWidth="3"
        fill={expression === "surprised" ? "#d97373" : "none"}
        strokeLinecap="round"
      />
      <path
        d="M66,94 Q75,44 120,42 Q165,44 174,94 Q158,74 146,96 Q135,68 122,94 Q108,68 95,96 Q84,74 66,94 Z"
        fill={hairColor}
      />
      <path
        d="M84,65 Q120,54 156,65"
        stroke={hairHighlight}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  );
}
