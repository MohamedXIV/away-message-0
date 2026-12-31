import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  Bus,
  Clock,
  CloudRain,
  Coffee,
  Compass,
  Footprints,
  GraduationCap,
  MapPin,
  Moon,
  Store,
  Sun,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";

import alderbrookTownMap from "../../assets/images/alderbrook_town_map_painted_1798396751322.jpg";
import type { PlaceDefinition } from "../../world/contracts";
import { computeTownMapAtmosphere } from "../../world/mapAtmosphere";
import type { DayPhaseLightingState } from "../../world/sceneAnchors";
import type { BusDepartureQuote } from "../../world/transit";
import { formatCurrencyCents } from "../../world/transit";
import {
  estimateBusQuoteRoute,
  estimateWalkRoute,
  evaluateDestinationAccess,
  type DestinationAccessInfo,
  type RouteEstimate,
} from "../../world/travelRoutes";
import type { WeatherCondition } from "../../world/weatherEngine";

// Module-level decoded bitmap retention so first-open Town Map renders instantaneously with zero white flash
let cachedTownMapImage: HTMLImageElement | null = null;
let townMapPreloadPromise: Promise<void> | null = null;
let townMapDecoded = false;
let townMapLinkInjected = false;

export function preloadTownMapAsset(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (!townMapLinkInjected && typeof document !== "undefined") {
    townMapLinkInjected = true;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = alderbrookTownMap;
    document.head.appendChild(link);
  }
  if (townMapDecoded && cachedTownMapImage) {
    return Promise.resolve();
  }
  if (townMapPreloadPromise) {
    return townMapPreloadPromise;
  }

  townMapPreloadPromise = new Promise<void>((resolve) => {
    const img = new window.Image();
    img.decoding = "sync";

    const markReady = () => {
      cachedTownMapImage = img;
      townMapDecoded = true;
      resolve();
    };

    const decodeAndFinish = () => {
      if (typeof img.decode === "function") {
        img.decode().then(markReady).catch(markReady);
      } else {
        markReady();
      }
    };

    img.onload = decodeAndFinish;
    img.onerror = () => resolve();
    img.src = alderbrookTownMap;

    if (img.complete && img.naturalWidth > 0) {
      decodeAndFinish();
    }
  });

  return townMapPreloadPromise;
}

interface MapPinSpec {
  readonly pinId: string;
  readonly placeId: string;
  readonly viewId: string;
  readonly matchingViewIds?: readonly string[];
  readonly label: string;
  readonly district: string;
  readonly leftPct: number;
  readonly topPct: number;
  readonly icon: typeof MapPin;
  readonly blurb: string;
}

const ALDERBROOK_MAP_PINS: readonly MapPinSpec[] = [
  {
    pinId: "pin_motel",
    placeId: "place_home",
    viewId: "view_home_bedroom",
    matchingViewIds: ["view_home_bedroom", "view_home_hallway"],
    label: "Cedarway Motel · Room 206",
    district: "South Roadside",
    leftPct: 18.5,
    topPct: 73.5,
    icon: BedDouble,
    blurb:
      "Your budget weekly-rent second-floor motel room ($140/wk) with an Orion CRT desk, electric kettle, PTAC heater, and misty window.",
  },
  {
    pinId: "pin_bus_stop",
    placeId: "place_neighborhood",
    viewId: "view_neighborhood_bus_stop",
    label: "Alder Ave. Transit Stop",
    district: "West Hillside",
    leftPct: 24.0,
    topPct: 49.5,
    icon: Bus,
    blurb:
      "Weathered steel-and-glass hillside bus shelter linking Cedarway Motel, downtown Alderbrook, and Alderbrook High.",
  },
  {
    pinId: "pin_mart",
    placeId: "place_neighborhood",
    viewId: "view_neighborhood_corner_mart",
    matchingViewIds: [
      "view_neighborhood_corner_mart",
      "view_neighborhood_street",
    ],
    label: "Cedar Corner Market",
    district: "Old Brick Row",
    leftPct: 36.2,
    topPct: 53.5,
    icon: Store,
    blurb:
      "Neighborhood corner grocery stocked with quick meals, hot drinks, study notebooks, and afternoon counter shifts with Sam.",
  },
  {
    pinId: "pin_cafe",
    placeId: "place_starlight_cafe",
    viewId: "view_starlight_cafe",
    label: "Lantern & Steam Café",
    district: "River Bridge",
    leftPct: 55.5,
    topPct: 62.0,
    icon: Coffee,
    blurb:
      "Warm wood-and-glass café beside the river bridge, open until 11:30 PM. Nora sketches by the tall street windows; $24 shifts available.",
  },
  {
    pinId: "pin_school",
    placeId: "place_school",
    viewId: "view_school_entrance",
    matchingViewIds: [
      "view_school_entrance",
      "view_school_hallway",
      "view_school_classroom",
    ],
    label: "Alderbrook High",
    district: "North Ridge",
    leftPct: 73.2,
    topPct: 21.5,
    icon: GraduationCap,
    blurb:
      "Red-brick high school courtyard, main locker hallway, senior classrooms, and midterm exam hall.",
  },
  {
    pinId: "pin_library",
    placeId: "place_school",
    viewId: "view_school_library",
    label: "Ridge Library",
    district: "North Ridge",
    leftPct: 83.2,
    topPct: 31.0,
    icon: BookOpen,
    blurb:
      "Quiet timber-framed campus library wing with green banker lamps and public Orion 4.8 computer carrels.",
  },
];

interface MapGlowNode {
  readonly id: string;
  readonly leftPct: number;
  readonly topPct: number;
  readonly sizePx: number;
  readonly color: string;
  readonly linkedPinId?: string;
  readonly closedDimFactor?: number;
}

const ALDERBROOK_MAP_GLOWS: readonly MapGlowNode[] = [
  {
    id: "glow_motel",
    leftPct: 18.5,
    topPct: 73.5,
    sizePx: 120,
    color: "rgba(255, 174, 88, 0.85)",
  },
  {
    id: "glow_motel_neon",
    leftPct: 14.5,
    topPct: 77.5,
    sizePx: 68,
    color: "rgba(248, 118, 92, 0.65)",
  },
  {
    id: "glow_bus_shelter",
    leftPct: 24.0,
    topPct: 49.5,
    sizePx: 86,
    color: "rgba(255, 206, 128, 0.78)",
  },
  {
    id: "glow_street_1",
    leftPct: 30.2,
    topPct: 51.8,
    sizePx: 64,
    color: "rgba(255, 196, 118, 0.62)",
  },
  {
    id: "glow_mart",
    leftPct: 36.2,
    topPct: 53.5,
    sizePx: 112,
    color: "rgba(255, 224, 166, 0.85)",
    linkedPinId: "pin_mart",
    closedDimFactor: 0.22,
  },
  {
    id: "glow_street_2",
    leftPct: 45.8,
    topPct: 58.2,
    sizePx: 72,
    color: "rgba(255, 194, 114, 0.62)",
  },
  {
    id: "glow_cafe",
    leftPct: 55.5,
    topPct: 62.0,
    sizePx: 130,
    color: "rgba(255, 178, 86, 0.9)",
    linkedPinId: "pin_cafe",
    closedDimFactor: 0.25,
  },
  {
    id: "glow_bridge_lamp",
    leftPct: 62.2,
    topPct: 57.0,
    sizePx: 70,
    color: "rgba(255, 204, 128, 0.66)",
  },
  {
    id: "glow_school",
    leftPct: 73.2,
    topPct: 21.5,
    sizePx: 108,
    color: "rgba(255, 204, 134, 0.72)",
    linkedPinId: "pin_school",
    closedDimFactor: 0.34,
  },
  {
    id: "glow_library",
    leftPct: 83.2,
    topPct: 31.0,
    sizePx: 104,
    color: "rgba(182, 232, 168, 0.74)",
    linkedPinId: "pin_library",
    closedDimFactor: 0.22,
  },
];

function renderPhaseIcon(
  phase: DayPhaseLightingState["phase"],
  isRaining: boolean,
) {
  if (isRaining) {
    return <CloudRain size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (phase === "dawn") {
    return <Sunrise size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (phase === "sunset") {
    return <Sunset size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  if (phase === "night") {
    return <Moon size={14} strokeWidth={1.8} aria-hidden="true" />;
  }
  return <Sun size={14} strokeWidth={1.8} aria-hidden="true" />;
}

function buildCurvedRouteGeometry(from: MapPinSpec, to: MapPinSpec): {
  readonly pathD: string;
  readonly midX: number;
  readonly midY: number;
} {
  const dx = to.leftPct - from.leftPct;
  const dy = to.topPct - from.topPct;
  const dist = Math.hypot(dx, dy) || 1;
  // Gentle upward arc offset perpendicular to the segment
  const lift = Math.min(10, Math.max(3.5, dist * 0.16));
  const nx = -dy / dist;
  const ny = dx / dist;
  const sign = ny < 0 ? 1 : -1;
  const cx = (from.leftPct + to.leftPct) * 0.5 + nx * lift * sign * 0.55;
  const cy = (from.topPct + to.topPct) * 0.5 - Math.abs(lift * 0.65);

  const clampedCx = Math.max(8, Math.min(92, cx));
  const clampedCy = Math.max(10, Math.min(90, cy));

  // Quadratic Bezier midpoint at t = 0.5
  const midX = 0.25 * from.leftPct + 0.5 * clampedCx + 0.25 * to.leftPct;
  const midY = 0.25 * from.topPct + 0.5 * clampedCy + 0.25 * to.topPct;

  return {
    pathD: `M ${from.leftPct.toFixed(2)} ${from.topPct.toFixed(2)} Q ${clampedCx.toFixed(2)} ${clampedCy.toFixed(2)} ${to.leftPct.toFixed(2)} ${to.topPct.toFixed(2)}`,
    midX,
    midY,
  };
}

export interface TownMapModalProps {
  readonly places: readonly PlaceDefinition[];
  readonly activePlaceId: string | null;
  readonly activeViewId: string | null;
  readonly totalGameMinutes: number;
  readonly formattedTime: string;
  readonly weather: WeatherCondition;
  readonly weatherLabel: string;
  readonly busDepartures: readonly BusDepartureQuote[];
  readonly onTravel: (
    placeId: string,
    viewId: string,
    travelMinutes: number,
  ) => void;
  readonly onTakeBus: (quote: BusDepartureQuote) => void;
  readonly onClose: () => void;
}

/**
 * Full-bleed interactive Alderbrook Town Map with live 24-hour time-of-day
 * lighting, glowing night landmarks, animated route curves, and floating glass inspector.
 */
export function TownMapModal({
  places,
  activePlaceId,
  activeViewId,
  totalGameMinutes,
  formattedTime,
  weather,
  weatherLabel,
  busDepartures,
  onTravel,
  onTakeBus,
  onClose,
}: TownMapModalProps) {
  const [plateReady, setPlateReady] = useState<boolean>(townMapDecoded);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);

  useEffect(() => {
    if (!townMapDecoded) {
      void preloadTownMapAsset().then(() => setPlateReady(true));
    }
  }, []);

  const currentPin: MapPinSpec = useMemo(() => {
    const exact = ALDERBROOK_MAP_PINS.find(
      (pin) =>
        pin.placeId === activePlaceId &&
        activeViewId !== null &&
        pin.viewId === activeViewId,
    );
    if (exact) return exact;
    const grouped = ALDERBROOK_MAP_PINS.find(
      (pin) =>
        pin.placeId === activePlaceId &&
        activeViewId !== null &&
        (pin.matchingViewIds?.includes(activeViewId) ?? false),
    );
    if (grouped) return grouped;
    const placeMatch = ALDERBROOK_MAP_PINS.find(
      (pin) => pin.placeId === activePlaceId,
    );
    return placeMatch ?? ALDERBROOK_MAP_PINS[0]!;
  }, [activePlaceId, activeViewId]);

  const [selectedPinId, setSelectedPinId] = useState<string>(
    () => currentPin.pinId,
  );

  const atmosphere = useMemo(
    () => computeTownMapAtmosphere(totalGameMinutes % 1440, weather),
    [totalGameMinutes, weather],
  );

  const placeById = useMemo(() => {
    const map = new Map<string, PlaceDefinition>();
    for (const p of places) {
      map.set(p.placeId, p);
    }
    return map;
  }, [places]);

  const pinEvalById = useMemo(() => {
    const map = new Map<
      string,
      { readonly route: RouteEstimate; readonly access: DestinationAccessInfo }
    >();
    for (const pin of ALDERBROOK_MAP_PINS) {
      const route = estimateWalkRoute({
        fromPlaceId: activePlaceId,
        fromViewId: activeViewId,
        toPlaceId: pin.placeId,
        toViewId: pin.viewId,
        weather,
        totalGameMinutes,
      });
      const access = evaluateDestinationAccess({
        place: placeById.get(pin.placeId),
        viewId: pin.viewId,
        totalGameMinutes,
        travelMinutes: route.travelMinutes,
      });
      map.set(pin.pinId, { route, access });
    }
    return map;
  }, [activePlaceId, activeViewId, weather, totalGameMinutes, placeById]);

  const selectedPin =
    ALDERBROOK_MAP_PINS.find((pin) => pin.pinId === selectedPinId) ??
    ALDERBROOK_MAP_PINS[0]!;
  const previewPin =
    (hoveredPinId
      ? ALDERBROOK_MAP_PINS.find((pin) => pin.pinId === hoveredPinId)
      : null) ?? selectedPin;

  const selectedEval = pinEvalById.get(selectedPin.pinId)!;
  const selectedRoute = selectedEval.route;
  const selectedAccess = selectedEval.access;

  const previewEval = pinEvalById.get(previewPin.pinId)!;

  const isExactLocation = (pin: MapPinSpec): boolean =>
    pin.placeId === activePlaceId &&
    (activeViewId ? pin.viewId === activeViewId : true);

  const isPinAreaCurrent = (pin: MapPinSpec): boolean =>
    pin.placeId === activePlaceId &&
    activeViewId !== null &&
    (pin.viewId === activeViewId ||
      (pin.matchingViewIds?.includes(activeViewId) ?? false));

  const isAlreadyAtSelected = isExactLocation(selectedPin);
  const isAtPhysicalBusStop =
    activeViewId === "view_neighborhood_bus_stop" ||
    activeViewId === "view_school_entrance";

  const activeRouteCurve = useMemo(() => {
    if (previewPin.pinId === currentPin.pinId) return null;
    return buildCurvedRouteGeometry(currentPin, previewPin);
  }, [currentPin, previewPin]);

  return (
    <div
      className="town-map-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Alderbrook Interactive Town Map"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="town-map-shell town-map-shell--fullbleed">
        {/* Floating Frosted-Glass Top Bar */}
        <header className="town-map-floating-header">
          <div className="town-map-title-card">
            <div className="town-map-title-row">
              <Compass size={16} strokeWidth={1.8} aria-hidden="true" />
              <h2>Alderbrook</h2>
              <span className="town-map-dot-sep" aria-hidden="true">
                ·
              </span>
              <span className="town-map-subtitle">
                {renderPhaseIcon(atmosphere.phase, atmosphere.isRaining)}
                <span>
                  {`${formattedTime} · ${atmosphere.phaseLabel} · ${weatherLabel}`}
                </span>
              </span>
            </div>
            <div className="town-map-legend-line">
              <span className="town-map-legend-item">
                <span className="town-map-legend-dot town-map-legend-dot--here" />
                <span>{`At ${currentPin.label}`}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Click to inspect · Double-click open landmark to walk</span>
            </div>
          </div>

          <button
            type="button"
            className="town-map-close"
            onClick={onClose}
            aria-label="Close town map"
          >
            <kbd>M</kbd>
            <X size={16} strokeWidth={1.9} />
          </button>
        </header>

        {/* Full-Bleed Map Viewport */}
        <div className="town-map-canvas town-map-canvas--fullbleed">
          <div
            className={`town-map-stage town-map-stage--${atmosphere.phase}`}
          >
            <img
              src={alderbrookTownMap}
              alt="Illustrated map of Alderbrook showing Cedarway Motel, Alder Avenue Transit Stop, Cedar Corner Market, Lantern and Steam Café, Alderbrook High, and Ridge Library"
              className={
                plateReady
                  ? "town-map-plate town-map-plate--ready"
                  : "town-map-plate"
              }
              style={{ filter: atmosphere.plateFilter }}
              loading="eager"
              decoding="sync"
              draggable={false}
              onLoad={() => setPlateReady(true)}
            />

            {/* Continuous time-of-day atmospheric color grade */}
            <div
              className="town-map-atmosphere"
              style={{ background: atmosphere.tintOverlay }}
              aria-hidden="true"
            />

            {/* Subtle cool moonlight sheen across Alder Creek at night */}
            {atmosphere.moonShimmerOpacity > 0.02 && (
              <div
                className="town-map-moonlight"
                style={{ opacity: atmosphere.moonShimmerOpacity }}
                aria-hidden="true"
              />
            )}

            {/* Warm glowing streetlamps, motel neon, and lit storefront windows at dusk/night */}
            {atmosphere.lanternOpacity > 0.02 && (
              <div className="town-map-lights" aria-hidden="true">
                {ALDERBROOK_MAP_GLOWS.map((glow) => {
                  const linkedOpen = glow.linkedPinId
                    ? (pinEvalById.get(glow.linkedPinId)?.access.isOpenNow ??
                      true)
                    : true;
                  const factor = linkedOpen
                    ? 1
                    : (glow.closedDimFactor ?? 0.25);
                  const finalOpacity = atmosphere.lanternOpacity * factor;
                  return (
                    <span
                      key={glow.id}
                      className="town-map-glow"
                      style={{
                        left: `${glow.leftPct}%`,
                        top: `${glow.topPct}%`,
                        width: `${glow.sizePx}px`,
                        height: `${glow.sizePx}px`,
                        opacity: finalOpacity,
                        background: `radial-gradient(circle, ${glow.color} 0%, rgba(255, 178, 96, 0.24) 38%, transparent 72%)`,
                      }}
                    />
                  );
                })}
              </div>
            )}

            {/* Subtle rain-mist pass when raining */}
            {atmosphere.isRaining && (
              <div className="town-map-rain" aria-hidden="true" />
            )}

            {/* Edge framing vignette */}
            <div
              className="town-map-vignette"
              style={{ background: atmosphere.vignetteOverlay }}
              aria-hidden="true"
            />

            {/* Live Curved Route Vector Overlay */}
            {activeRouteCurve && (
              <>
                <svg
                  className="town-map-route-svg"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d={activeRouteCurve.pathD}
                    className={
                      previewEval.access.blocksTravel
                        ? "town-map-route-glow town-map-route-glow--closed"
                        : "town-map-route-glow"
                    }
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={activeRouteCurve.pathD}
                    className={
                      previewEval.access.blocksTravel
                        ? "town-map-route-dash town-map-route-dash--closed"
                        : "town-map-route-dash"
                    }
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                <div
                  className={
                    previewEval.access.blocksTravel
                      ? "town-map-route-tag town-map-route-tag--closed"
                      : "town-map-route-tag"
                  }
                  style={{
                    left: `${activeRouteCurve.midX}%`,
                    top: `${activeRouteCurve.midY}%`,
                  }}
                  aria-hidden="true"
                >
                  <Footprints size={11} strokeWidth={2} />
                  <span>
                    {`${previewEval.route.formattedDistance} · ${previewEval.route.travelMinutes}m`}
                  </span>
                </div>
              </>
            )}

            {/* Interactive Landmark Pins */}
            {ALDERBROOK_MAP_PINS.map((pin) => {
              const Icon = pin.icon;
              const isExact = isExactLocation(pin);
              const isHere = isPinAreaCurrent(pin);
              const isSelected = pin.pinId === selectedPin.pinId;
              const evalItem = pinEvalById.get(pin.pinId);
              const isOpenOnArrival = evalItem?.access.isOpenOnArrival ?? true;

              return (
                <button
                  key={pin.pinId}
                  type="button"
                  className={[
                    "town-map-pin",
                    isHere ? "town-map-pin--here" : "",
                    isSelected ? "town-map-pin--selected" : "",
                    !isOpenOnArrival ? "town-map-pin--closed" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{ left: `${pin.leftPct}%`, top: `${pin.topPct}%` }}
                  onMouseEnter={() => setHoveredPinId(pin.pinId)}
                  onMouseLeave={() =>
                    setHoveredPinId((prev) =>
                      prev === pin.pinId ? null : prev,
                    )
                  }
                  onFocus={() => setHoveredPinId(pin.pinId)}
                  onBlur={() =>
                    setHoveredPinId((prev) =>
                      prev === pin.pinId ? null : prev,
                    )
                  }
                  onClick={() => setSelectedPinId(pin.pinId)}
                  onDoubleClick={() => {
                    if (isExact || evalItem?.access.blocksTravel) return;
                    onTravel(
                      pin.placeId,
                      pin.viewId,
                      evalItem?.route.travelMinutes ?? 5,
                    );
                    onClose();
                  }}
                >
                  {isHere && (
                    <span className="town-map-pin__pulse" aria-hidden="true" />
                  )}
                  <span className="town-map-pin__icon">
                    <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="town-map-pin__text">
                    <span className="town-map-pin__label">{pin.label}</span>
                    {!isExact && evalItem ? (
                      <span
                        className={
                          evalItem.access.isOpenOnArrival
                            ? "town-map-pin__meta"
                            : "town-map-pin__meta town-map-pin__meta--closed"
                        }
                      >
                        {`${evalItem.access.shortStatus} · ${evalItem.route.formattedDistance} · ${evalItem.route.travelMinutes}m`}
                      </span>
                    ) : (
                      <span className="town-map-pin__meta town-map-pin__meta--here">
                        Current Location
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Frosted-Glass Destination Inspector Card */}
        <aside
          className="town-map-inspector town-map-inspector--floating"
          aria-label="Selected destination details"
        >
          <div className="town-map-inspector__top">
            <div className="town-map-inspector__eyebrow-row">
              <span className="town-map-district">{selectedPin.district}</span>
              <span
                className={`town-map-status-tag town-map-status-tag--${selectedAccess.tone}`}
              >
                {isAlreadyAtSelected ? "Here" : selectedAccess.shortStatus}
              </span>
            </div>
            <h3>{selectedPin.label}</h3>

            {/* Open / Closed Status FIRST before route details */}
            <p
              className={`town-map-status town-map-status--${selectedAccess.tone}`}
            >
              {isAlreadyAtSelected
                ? `You are here · ${selectedAccess.statusHeadline}`
                : `${selectedAccess.statusHeadline} · ${selectedAccess.hoursSummary}`}
            </p>
            {!isAlreadyAtSelected && selectedAccess.detailReason && (
              <p className="town-map-status-sub">
                {selectedAccess.detailReason}
              </p>
            )}

            {!isAlreadyAtSelected && (
              <div className="town-map-route-summary">
                <span className="town-map-route-metric">
                  <Footprints size={13} strokeWidth={1.8} aria-hidden="true" />
                  <span>{selectedRoute.formattedDistance}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="town-map-route-metric">
                  <Clock size={13} strokeWidth={1.8} aria-hidden="true" />
                  <span>{`${selectedRoute.travelMinutes} min`}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="town-map-route-metric">
                  <ArrowRight size={12} strokeWidth={1.8} aria-hidden="true" />
                  <span>{selectedRoute.arrivalFormatted}</span>
                </span>
              </div>
            )}

            <p className="town-map-blurb">{selectedPin.blurb}</p>
          </div>

          <div className="town-map-inspector__actions">
            <button
              type="button"
              className="town-map-travel-btn town-map-travel-btn--primary"
              disabled={isAlreadyAtSelected || selectedAccess.blocksTravel}
              onClick={() => {
                onTravel(
                  selectedPin.placeId,
                  selectedPin.viewId,
                  selectedRoute.travelMinutes,
                );
                onClose();
              }}
            >
              <Footprints size={16} strokeWidth={1.8} aria-hidden="true" />
              <span>
                {isAlreadyAtSelected
                  ? "Current Location"
                  : selectedAccess.blocksTravel
                    ? `${selectedAccess.shortStatus} · Cannot Enter`
                    : `Walk Here · ${selectedRoute.formattedDistance} · ${selectedRoute.travelMinutes}m`}
              </span>
            </button>

            {isAtPhysicalBusStop && busDepartures.length > 0 && (
              <div className="town-map-transit">
                <h4>Live Bus Departures</h4>
                {busDepartures.map((quote) => {
                  const busRoute = estimateBusQuoteRoute({
                    fromPlaceId: activePlaceId,
                    fromViewId: activeViewId,
                    quote,
                    totalGameMinutes,
                  });
                  const busAccess = evaluateDestinationAccess({
                    place: placeById.get(quote.toPlaceId),
                    viewId: quote.toViewId,
                    totalGameMinutes,
                    travelMinutes: quote.totalMinutes,
                  });
                  return (
                    <button
                      key={`${quote.lineId}_${quote.toStopId}`}
                      type="button"
                      className="town-map-travel-btn"
                      disabled={busAccess.blocksTravel}
                      onClick={() => {
                        onTakeBus(quote);
                        onClose();
                      }}
                    >
                      <Bus size={15} strokeWidth={1.7} aria-hidden="true" />
                      <span className="town-map-bus-copy">
                        <strong>{`${quote.lineLabel} → ${quote.toStopLabel}`}</strong>
                        <small>
                          {`${busAccess.shortStatus} · ${busRoute.formattedDistance} · ${quote.totalMinutes}m · ${formatCurrencyCents(quote.fareCents)}`}
                        </small>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
