import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { SpatialAudioEngine } from "../audio/spatialAudioEngine";
import { createDefaultBrowserAudioBackend } from "../audio/webAudioBackend";
import { CharacterCreatorPanel } from "../characters/ui/CharacterCreatorPanel";
import {
  HARDWARE_UPGRADE_CATALOG,
  canBuyHardwareUpgradeInSpace,
} from "../computer/hardwareUpgrades";
import { getOsProfile } from "../computer/osGenerations";
import {
  advancePcFleetClock,
  beginPageLoadInFleet,
  connectTerminalNetwork,
  createInitialPcFleetState,
  disconnectTerminalNetwork,
  installHardwareUpgradeInFleet,
  installSoftwareInFleet,
  launchSoftwareInFleet,
  loginTerminalAccount,
  logoutTerminalAccount,
  queueDownloadInFleet,
  recordPurchasedHardwareUpgrade,
  resolveTerminalIdForFocus,
  stopProcessInFleet,
  type PcFleetState,
} from "../computer/pcFleetController";
import { CONNECTION_TIERS } from "../computer/progressiveInternet";
import type { DesktopState } from "../desktop/contracts";
import { createInitialDesktopState } from "../desktop/desktopReducer";
import { DesktopShellOverlay } from "../desktop/ui/DesktopShellOverlay";
import { PLAYER_BACKPACK_CONTAINER_ID } from "../items/initialItemCatalog";
import type { DialogueTopicId } from "../narrative/dialogueSeam";
import {
  selectAvailableStorylets,
  type InkStoryletChoice,
  type InkStoryletNode,
  type RealityEnvelope,
} from "../narrative/realityEnvelope";
import { BabylonViewport } from "../presentation/babylon/BabylonViewport";
import {
  DEFAULT_PRESENTATION_MODE,
  type WorldHostSnapshot,
  type WorldInteractionEvent,
} from "../presentation/babylon/createWorldRuntime";
import { adaptPlaceToPresentation } from "../presentation/babylon/worldAdapter";
import {
  VnCharacterSprite,
  VnSceneBackdrop,
  getTimeOfDayPhase,
} from "../presentation/vn/VnSceneArt";
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  selectPerformanceProfileForPreferences,
  type AccessibilityPreferences,
  type SupportedTextScale,
} from "../production/audioAndAccessibility";
import {
  CLOCK_SPEED_OPTIONS,
  type ClockSpeedMultiplier,
} from "../simulation/clock/worldClock";
import {
  advanceNeedsOverTime,
  applyNeedsDelta,
  createInitialNeedsState,
  deriveSemanticMood,
  type PlayerNeedsState,
} from "../simulation/needsAndMood";
import type { HudProjection } from "../simulation/projections";
import {
  createSimulationClient,
  type SimulationClient,
} from "../simulation/worker/createSimulationClient";
import {
  INITIAL_WORLD_ASSET_HINTS,
  INITIAL_WORLD_CATALOG,
} from "../world/catalog/initialWorldCatalog";
import { WorldRegistry } from "../world/registry";
import { evaluatePlaceOpeningHours } from "../world/schedule";
import { canAccessFacilityInSpace } from "../world/spatialPresence";
import {
  INITIAL_TRANSIT_CATALOG,
  formatCurrencyCents,
  getNextBusDepartures,
} from "../world/transit";
import { resolveWeatherForTime } from "../world/weatherEngine";

import "./app.css";

const WORLD_REGISTRY = new WorldRegistry(INITIAL_WORLD_CATALOG);

const INITIAL_SNAPSHOT: WorldHostSnapshot = {
  status: "initializing",
  activeMode: DEFAULT_PRESENTATION_MODE,
  activePlaceId: null,
  activeViewId: null,
  inputBlocked: false,
  viewport: { width: 0, height: 0 },
  errorMessage: null,
};

type GameScreen = "title" | "play";
type ActiveDrawer =
  | null
  | "map"
  | "bag"
  | "actions"
  | "character"
  | "settings";

const DIALOGUE_TOPICS: readonly {
  readonly id: DialogueTopicId;
  readonly label: string;
}[] = [
  { id: "greeting", label: "Greet" },
  { id: "study_notes", label: "Study Notes" },
  { id: "town_talk", label: "Town Talk" },
  { id: "exam_prep", label: "Exam Prep" },
];

const TEXT_SCALE_OPTIONS: readonly SupportedTextScale[] = [1, 1.15, 1.3];

export function App() {
  const [screen, setScreen] = useState<GameScreen>("title");
  const [snapshot, setSnapshot] = useState<WorldHostSnapshot>(INITIAL_SNAPSHOT);
  const [hud, setHud] = useState<HudProjection | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [desktopByTerminal, setDesktopByTerminal] = useState<
    Record<string, DesktopState>
  >(() => ({
    terminal_home_desk: createInitialDesktopState("on"),
    terminal_school_library: createInitialDesktopState("on"),
    terminal_internet_cafe: createInitialDesktopState("on"),
  }));
  const [pcFleet, setPcFleet] = useState<PcFleetState>(() =>
    createInitialPcFleetState(450),
  );
  const [hardwareSpendCents, setHardwareSpendCents] = useState(0);
  const [playerNeeds, setPlayerNeeds] = useState<PlayerNeedsState>(() =>
    createInitialNeedsState(),
  );
  const [activeStorylet, setActiveStorylet] = useState<InkStoryletNode | null>(
    null,
  );
  const [completedStorylets, setCompletedStorylets] = useState<readonly string[]>(
    [],
  );
  const lastNeedsMinuteRef = useRef<number>(450);
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPreferences>(
    DEFAULT_ACCESSIBILITY_PREFERENCES,
  );
  const [audioMuted, setAudioMuted] = useState(false);
  const audioRef = useRef<SpatialAudioEngine | null>(null);
  const simulationRef = useRef<SimulationClient | null>(null);

  useEffect(() => {
    const audio = new SpatialAudioEngine(createDefaultBrowserAudioBackend());
    audioRef.current = audio;

    const client = createSimulationClient();
    simulationRef.current = client;

    const unsubscribe = client.subscribeHud((projection) => {
      setHud(projection);
      const currentMinute = projection.clock.totalGameMinutes;
      setPcFleet((prev) => advancePcFleetClock(prev, currentMinute));
      const deltaMinutes = currentMinute - lastNeedsMinuteRef.current;
      if (deltaMinutes > 0) {
        lastNeedsMinuteRef.current = currentMinute;
        setPlayerNeeds((prev) => advanceNeedsOverTime(prev, deltaMinutes));
      }
    });
    client.start();

    return () => {
      unsubscribe();
      client.dispose();
      audio.dispose();
      simulationRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const activePlace = useMemo(
    () => (hud?.activePlaceId ? WORLD_REGISTRY.getPlace(hud.activePlaceId) : null),
    [hud?.activePlaceId],
  );

  const activeView = useMemo(() => {
    if (!activePlace) {
      return null;
    }
    const targetId = hud?.activeViewId ?? activePlace.defaultViewId;
    return (
      activePlace.views.find((view) => view.viewId === targetId) ??
      activePlace.views[0] ??
      null
    );
  }, [activePlace, hud?.activeViewId]);

  const activeSpace = useMemo(() => {
    if (!activePlace || !activeView) {
      return null;
    }
    return (
      activePlace.spaces.find((s) => s.spaceId === activeView.spaceId) ?? null
    );
  }, [activePlace, activeView]);

  const activeFocus = useMemo(
    () =>
      hud?.activePlaceId && hud.activeFocusId
        ? WORLD_REGISTRY.getFocusTarget(hud.activePlaceId, hud.activeFocusId)
        : null,
    [hud?.activePlaceId, hud?.activeFocusId],
  );

  const weather = useMemo(
    () => resolveWeatherForTime(hud?.clock.totalGameMinutes ?? 450),
    [hud?.clock.totalGameMinutes],
  );

  const semanticMood = useMemo(
    () =>
      deriveSemanticMood({
        ...playerNeeds,
        energy: hud?.activities.energy ?? playerNeeds.energy,
      }),
    [playerNeeds, hud?.activities.energy],
  );

  const realityEnvelope = useMemo<RealityEnvelope | null>(() => {
    if (!hud || !activePlace) {
      return null;
    }
    return {
      dayNumber: hud.clock.dayNumber,
      formattedTime: hud.clock.formattedTime,
      placeId: activePlace.placeId,
      spaceId: activeSpace?.spaceId ?? null,
      weather: weather.condition,
      playerMood: semanticMood.moodId,
      playerEnergy: hud.activities.energy,
      playerHunger: playerNeeds.hunger,
      playerStress: playerNeeds.stress,
      studentRank: hud.narrative.exam.studentRank,
      npcId: hud.narrative.presentNpcs[0]?.npcId ?? null,
      relationshipTier: null,
      knownFactIds: [],
    };
  }, [hud, activePlace, activeSpace, weather.condition, semanticMood.moodId, playerNeeds]);

  const availableStorylets = useMemo(() => {
    if (!realityEnvelope) {
      return [];
    }
    return selectAvailableStorylets(realityEnvelope).filter(
      (node) =>
        !completedStorylets.includes(
          `${node.knotId}_d${realityEnvelope.dayNumber}`,
        ),
    );
  }, [realityEnvelope, completedStorylets]);

  const activeTerminalId = resolveTerminalIdForFocus(activeFocus?.focusId ?? null);
  const activeTerminal = activeTerminalId
    ? pcFleet.terminals[activeTerminalId]
    : undefined;
  const isDesktopVisible = desktopOpen && activeTerminal !== undefined;

  // Sync spatial ambience whenever space, hour, or weather changes
  useEffect(() => {
    if (!hud || !activeSpace) {
      return;
    }
    audioRef.current?.syncEnvironmentAmbience({
      spaceId: activeSpace.spaceId,
      indoor: activeSpace.indoor,
      hour: hud.clock.hour,
      weather,
    });
  }, [hud, activeSpace, weather]);

  const presentationPlace = useMemo(
    () =>
      activePlace
        ? adaptPlaceToPresentation(activePlace, hud?.activeFocusId ?? null)
        : null,
    [activePlace, hud?.activeFocusId],
  );

  const busDepartures = useMemo(() => {
    if (!hud?.activePlaceId) {
      return [];
    }

    return getNextBusDepartures(
      INITIAL_TRANSIT_CATALOG,
      hud.activePlaceId,
      hud.clock.totalGameMinutes,
    );
  }, [hud?.activePlaceId, hud?.clock.totalGameMinutes]);

  const presentationViewId =
    hud?.activeFocusId ?? hud?.activeViewId ?? activePlace?.defaultViewId ?? "view_home_bedroom";

  const handleWorldInteraction = useCallback(
    (event: WorldInteractionEvent): void => {
      if (
        event.kind !== "hotspot_primary" ||
        !event.placeId ||
        !event.viewId ||
        !event.hotspotId
      ) {
        return;
      }

      const hotspot = WORLD_REGISTRY.findHotspot(
        event.placeId,
        event.viewId,
        event.hotspotId,
      );

      if (!hotspot) {
        return;
      }

      const client = simulationRef.current;
      if (!client) {
        return;
      }

      audioRef.current?.playCue("cue_hotspot_click", "sfx");
      setDesktopOpen(false);
      setActiveStorylet(null);

      switch (hotspot.target.kind) {
        case "view":
          client.switchView(hotspot.target.viewId);
          break;
        case "focus":
          client.enterFocus(hotspot.target.focusId);
          break;
        case "place":
          client.travelToPlace(
            hotspot.target.placeId,
            hotspot.target.viewId,
            hotspot.target.travelMinutes,
          );
          break;
      }
    },
    [],
  );

  const handleStoryletChoice = (choice: InkStoryletChoice): void => {
    if (!activeStorylet || !hud) {
      return;
    }
    audioRef.current?.playCue("cue_hotspot_click", "sfx");
    setPlayerNeeds((prev) =>
      applyNeedsDelta(prev, {
        stress: choice.stressDelta ?? 0,
        social: choice.socialDelta ?? 0,
      }),
    );
    const completionKey = `${activeStorylet.knotId}_d${hud.clock.dayNumber}`;
    setCompletedStorylets((prev) =>
      prev.includes(completionKey) ? prev : [...prev, completionKey],
    );
    setActiveStorylet(null);
  };

  const handleTogglePause = (): void => {
    if (!hud) {
      return;
    }
    simulationRef.current?.setClockPaused(!hud.clock.paused);
  };

  const handleSelectSpeed = (speed: ClockSpeedMultiplier): void => {
    simulationRef.current?.setClockSpeed(speed);
  };

  const handleToggleMute = (): void => {
    setAudioMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  };

  const toggleDrawer = (drawer: ActiveDrawer): void => {
    setActiveDrawer((prev) => (prev === drawer ? null : drawer));
  };

  const places = WORLD_REGISTRY.listPlaces();
  const placeContainers = useMemo(
    () =>
      hud
        ? hud.inventory.accessibleContainers.filter(
            (container) => container.ownerKind === "place",
          )
        : [],
    [hud],
  );
  const firstPlaceContainer = placeContainers[0] ?? null;

  // Physical Proximity Law: Corner Mart & NetPulse PC Parts are ONLY accessible inside their interiors
  const insideCornerMart = canAccessFacilityInSpace({
    playerPlaceId: hud?.activePlaceId ?? null,
    playerSpaceId: activeSpace?.spaceId ?? null,
    requiredPlaceId: "place_neighborhood",
    requiredSpaceId: "space_neighborhood_corner_mart",
  });

  const insideInternetCafe = canBuyHardwareUpgradeInSpace({
    playerPlaceId: hud?.activePlaceId ?? null,
    playerSpaceId: activeSpace?.spaceId ?? null,
  });

  const accessibleShops = useMemo(() => {
    if (!hud) return [];
    return hud.activities.shops.filter((shop) =>
      shop.shopId === "shop_corner_mart" ? insideCornerMart : true,
    );
  }, [hud, insideCornerMart]);

  const effectiveCashCents = Math.max(
    0,
    (hud?.cashCents ?? 0) - hardwareSpendCents,
  );

  const shellClassName = [
    "vn-game-root",
    a11yPrefs.highContrastUi ? "vn-game-root--high-contrast" : "",
    a11yPrefs.reducedMotion ? "vn-game-root--reduced-motion" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const timePhase = getTimeOfDayPhase(hud?.clock.hour ?? 18);
  const timeBadgeLabel =
    timePhase === "morning"
      ? "AM"
      : timePhase === "afternoon"
        ? "DAY"
        : timePhase === "sunset"
          ? "DUSK"
          : "NIGHT";

  const activeDialogue = hud?.narrative.activeDialogue ?? null;
  const featuredStorylet = availableStorylets[0] ?? null;
  const activeOsDisplay = activeTerminal
    ? getOsProfile(activeTerminal.hardware.osId).displayName
    : "OrionOS";

  return (
    <main
      className={shellClassName}
      style={{ fontSize: `${Math.round(a11yPrefs.textScale * 100)}%` }}
    >
      {/* Hidden synchronized Babylon.js runtime layer */}
      <div className="vn-babylon-layer" aria-hidden="true">
        <BabylonViewport
          mode={DEFAULT_PRESENTATION_MODE}
          assets={INITIAL_WORLD_ASSET_HINTS}
          place={presentationPlace}
          viewId={presentationViewId}
          onSnapshotChange={setSnapshot}
          onInteraction={handleWorldInteraction}
        />
      </div>

      {/* Full-Screen Illustrated 2005 VN Stage */}
      <VnSceneBackdrop
        viewId={screen === "title" ? "view_home_bedroom" : presentationViewId}
        hour={screen === "title" ? 18 : (hud?.clock.hour ?? 8)}
        weather={screen === "title" ? "clear" : weather.condition}
      />

      {screen === "title" ? (
        <section className="vn-title-screen" aria-label="Game Title Screen">
          <div className="vn-title-card">
            <span className="vn-title-tag">SENIOR YEAR · AUTUMN 2005</span>
            <h1 className="vn-title-logo">AWAY MESSAGE</h1>
            <p className="vn-title-sub">PROLOGUE</p>
            <div className="vn-title-menu">
              <button
                type="button"
                className="vn-title-btn vn-title-btn--primary"
                onClick={() => {
                  audioRef.current?.unlock();
                  setScreen("play");
                  setActiveDrawer("character");
                }}
              >
                New Game
              </button>
              <button
                type="button"
                className="vn-title-btn"
                onClick={() => {
                  audioRef.current?.unlock();
                  setScreen("play");
                }}
              >
                Continue
              </button>
              <button
                type="button"
                className="vn-title-btn"
                onClick={() => {
                  audioRef.current?.unlock();
                  setScreen("play");
                  setActiveDrawer("settings");
                }}
              >
                Settings
              </button>
            </div>
            <p className="vn-title-footnote">
              {snapshot.errorMessage
                ? snapshot.errorMessage
                : "Offline 2D Visual Novel & Small-Town Life Sim"}
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* In-Scene Clickable Hotspots */}
          {hud && activePlace && !isDesktopVisible && !activeStorylet && (
            <div className="vn-hotspots-layer" aria-label="Scene interactions">
              {!activeFocus &&
                activeView?.hotspots.map((hotspot) => {
                  const leftPct =
                    (hotspot.bounds.x + hotspot.bounds.width / 2) * 100;
                  const topPct =
                    (hotspot.bounds.y + hotspot.bounds.height / 2) * 100;
                  return (
                    <button
                      key={hotspot.hotspotId}
                      type="button"
                      className="vn-hotspot-pin"
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      onClick={() =>
                        handleWorldInteraction({
                          kind: "hotspot_primary",
                          placeId: activePlace.placeId,
                          viewId: activeView.viewId,
                          hotspotId: hotspot.hotspotId,
                          targetId: null,
                          clientX: 0,
                          clientY: 0,
                        })
                      }
                    >
                      <span className="vn-hotspot-pin__dot" />
                      <span className="vn-hotspot-pin__label">
                        {hotspot.label}
                      </span>
                    </button>
                  );
                })}

              {/* Physical Proximity: PC can ONLY be powered on at physical computer stations */}
              {activeTerminal && (
                <button
                  type="button"
                  className="vn-hotspot-pin vn-hotspot-pin--accent"
                  style={{ left: "44%", top: "44%" }}
                  onClick={() => {
                    audioRef.current?.setOsSoundScheme(activeTerminal.hardware.osId);
                    audioRef.current?.playCue("cue_os_boot", "os_ui");
                    setDesktopOpen(true);
                  }}
                >
                  <span className="vn-hotspot-pin__dot" />
                  <span className="vn-hotspot-pin__label">
                    {activeTerminal.ownership === "public"
                      ? `Use ${activeTerminal.displayName}`
                      : "Power On Desk PC"}
                  </span>
                </button>
              )}

              {!activeFocus && activeView?.viewId === "view_home_bedroom" && (
                <button
                  type="button"
                  className="vn-hotspot-pin"
                  style={{ left: "54%", top: "68%" }}
                  onClick={() => toggleDrawer("actions")}
                >
                  <span className="vn-hotspot-pin__dot" />
                  <span className="vn-hotspot-pin__label">Rest / Study</span>
                </button>
              )}

              {!activeFocus && insideCornerMart && (
                <button
                  type="button"
                  className="vn-hotspot-pin vn-hotspot-pin--accent"
                  style={{ left: "52%", top: "56%" }}
                  onClick={() => toggleDrawer("actions")}
                >
                  <span className="vn-hotspot-pin__dot" />
                  <span className="vn-hotspot-pin__label">
                    Checkout Counter &amp; Shifts
                  </span>
                </button>
              )}

              {!activeFocus && insideInternetCafe && (
                <button
                  type="button"
                  className="vn-hotspot-pin vn-hotspot-pin--accent"
                  style={{ left: "39%", top: "54%" }}
                  onClick={() => toggleDrawer("actions")}
                >
                  <span className="vn-hotspot-pin__dot" />
                  <span className="vn-hotspot-pin__label">
                    PC Parts &amp; OrionOS 6.0 Counter
                  </span>
                </button>
              )}

              {/* Contextual Ink Storylet Moment grounded in RealityEnvelope */}
              {!activeFocus && !activeDialogue && featuredStorylet && (
                <button
                  type="button"
                  className="vn-hotspot-pin vn-hotspot-pin--accent"
                  style={{ left: "26%", top: "30%" }}
                  onClick={() => {
                    audioRef.current?.playCue("cue_hotspot_click", "sfx");
                    setActiveStorylet(featuredStorylet);
                  }}
                >
                  <span className="vn-hotspot-pin__dot" />
                  <span className="vn-hotspot-pin__label">
                    {`✦ ${featuredStorylet.title}`}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Expressive Anime Character Sprites Standing in Scene */}
          {hud && !isDesktopVisible && hud.narrative.presentNpcs.length > 0 && (
            <div className="vn-characters-layer" aria-label="Characters in scene">
              {hud.narrative.presentNpcs.map((npc) => {
                const isTalking = activeDialogue?.npcId === npc.npcId;
                return (
                  <button
                    key={npc.npcId}
                    type="button"
                    className={
                      isTalking
                        ? "vn-character-slot vn-character-slot--active"
                        : "vn-character-slot"
                    }
                    onClick={() => {
                      setActiveStorylet(null);
                      setPlayerNeeds((prev) =>
                        applyNeedsDelta(prev, { social: 8, stress: -4 }),
                      );
                      simulationRef.current?.talkToNpc(npc.npcId, "greeting");
                    }}
                  >
                    <span className="vn-character-tag">
                      {`${npc.displayName} · ${npc.activityLabel}`}
                    </span>
                    <VnCharacterSprite
                      npcId={npc.npcId}
                      expression={
                        isTalking ? activeDialogue.expression : npc.expression
                      }
                    />
                  </button>
                );
              })}
            </div>
          )}

          {/* Minimalist Floating Top HUD (Physical proximity enforced — zero global PC shortcut) */}
          {hud && (
            <header className="vn-hud-top" aria-label="Game status HUD">
              <div className="vn-hud-pill vn-hud-pill--left">
                <span className="vn-time-phase">{timeBadgeLabel}</span>
                <div className="vn-clock-cluster">
                  <span className="vn-clock-day">{hud.clock.formattedDay}</span>
                  <strong className="vn-clock-time">
                    {hud.clock.formattedTime}
                  </strong>
                </div>
                <span
                  className="vn-stat-chip"
                  title={`${weather.label} · ${weather.temperatureC}°C`}
                >
                  {`${weather.icon} ${weather.temperatureC}°C`}
                </span>
                <div className="vn-speed-cluster">
                  <button
                    type="button"
                    className="vn-mini-btn"
                    onClick={handleTogglePause}
                    aria-label={hud.clock.paused ? "Resume clock" : "Pause clock"}
                  >
                    {hud.clock.paused ? "▶" : "❚❚"}
                  </button>
                  {CLOCK_SPEED_OPTIONS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      className={
                        hud.clock.speedMultiplier === speed
                          ? "vn-mini-btn vn-mini-btn--active"
                          : "vn-mini-btn"
                      }
                      onClick={() => handleSelectSpeed(speed)}
                    >
                      {`${speed}x`}
                    </button>
                  ))}
                </div>
                {activePlace && (
                  <span className="vn-location-chip">
                    {activeFocus
                      ? `${activePlace.displayName} · ${activeFocus.label}`
                      : activeView
                        ? `${activePlace.displayName} · ${activeView.label}`
                        : activePlace.displayName}
                  </span>
                )}
              </div>

              <div className="vn-hud-pill vn-hud-pill--right">
                <div className="vn-stats-cluster">
                  <span className="vn-stat-cash">
                    {formatCurrencyCents(effectiveCashCents)}
                  </span>
                  <div
                    className="vn-energy-meter"
                    title={`Energy ${hud.activities.energy}% · Hunger ${playerNeeds.hunger}% · Stress ${playerNeeds.stress}%`}
                  >
                    <span className="vn-energy-meter__label">EN</span>
                    <div className="vn-energy-meter__track">
                      <div
                        className="vn-energy-meter__fill"
                        style={{ width: `${hud.activities.energy}%` }}
                      />
                    </div>
                  </div>
                  <span
                    className="vn-stat-chip"
                    title={`Study efficiency ${Math.round(semanticMood.studyEfficiencyMultiplier * 100)}%`}
                  >
                    {semanticMood.label}
                  </span>
                  <span className="vn-stat-chip">
                    {hud.narrative.exam.studentRank !== null
                      ? `Rank #${hud.narrative.exam.studentRank}`
                      : `${hud.narrative.exam.nextExamKind === "major" ? "Major" : "Midterm"} ${hud.narrative.exam.daysUntilExam}d`}
                  </span>
                </div>

                <nav className="vn-dock" aria-label="Game menus">
                  <button
                    type="button"
                    className={
                      activeDrawer === "map"
                        ? "vn-dock-btn vn-dock-btn--active"
                        : "vn-dock-btn"
                    }
                    onClick={() => toggleDrawer("map")}
                  >
                    Map
                  </button>
                  <button
                    type="button"
                    className={
                      activeDrawer === "actions"
                        ? "vn-dock-btn vn-dock-btn--active"
                        : "vn-dock-btn"
                    }
                    onClick={() => toggleDrawer("actions")}
                  >
                    Actions
                  </button>
                  <button
                    type="button"
                    className={
                      activeDrawer === "bag"
                        ? "vn-dock-btn vn-dock-btn--active"
                        : "vn-dock-btn"
                    }
                    onClick={() => toggleDrawer("bag")}
                  >
                    Bag
                  </button>
                  <button
                    type="button"
                    className={
                      activeDrawer === "character"
                        ? "vn-dock-btn vn-dock-btn--active"
                        : "vn-dock-btn"
                    }
                    onClick={() => toggleDrawer("character")}
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    className={
                      activeDrawer === "settings"
                        ? "vn-dock-btn vn-dock-btn--active"
                        : "vn-dock-btn"
                    }
                    onClick={() => toggleDrawer("settings")}
                  >
                    Menu
                  </button>
                </nav>
              </div>
            </header>
          )}

          {/* Floating Notice Toast */}
          {hud?.lastNotice && !activeDialogue && !activeStorylet && !isDesktopVisible && (
            <div className="vn-toast" role="status">
              {hud.lastNotice}
            </div>
          )}

          {/* Subtle Bottom-Left View/Focus Navigation Strip */}
          {hud && activePlace && !activeDialogue && !activeStorylet && !isDesktopVisible && (
            <div className="vn-view-strip" aria-label="Room views">
              {activeFocus ? (
                <button
                  type="button"
                  className="vn-view-btn vn-view-btn--active"
                  onClick={() => {
                    setDesktopOpen(false);
                    simulationRef.current?.exitFocus();
                  }}
                >
                  {`← Step Back from ${activeFocus.label}`}
                </button>
              ) : (
                activePlace.views.map((view) => (
                  <button
                    key={view.viewId}
                    type="button"
                    className={
                      view.viewId === activeView?.viewId
                        ? "vn-view-btn vn-view-btn--active"
                        : "vn-view-btn"
                    }
                    onClick={() =>
                      simulationRef.current?.switchView(view.viewId)
                    }
                  >
                    {view.label}
                  </button>
                ))
              )}
            </div>
          )}

          {/* Interactive Ink Storylet VN Dialogue Box */}
          {activeStorylet && !isDesktopVisible && (
            <section
              className="vn-dialogue-overlay"
              aria-label="Interactive story moment"
            >
              <div className="vn-dialogue-box">
                <div className="vn-dialogue-header">
                  <div className="vn-dialogue-speaker">
                    <span className="vn-dialogue-nameplate">
                      {activeStorylet.speakerName}
                    </span>
                    <span className="vn-dialogue-mood">
                      {activeStorylet.title}
                    </span>
                  </div>
                  <div className="vn-dialogue-rel">
                    <span>{weather.label}</span>
                    <span>·</span>
                    <span>{semanticMood.label}</span>
                  </div>
                </div>

                <p className="vn-dialogue-text">{activeStorylet.text}</p>

                <div className="vn-dialogue-choices">
                  {activeStorylet.choices.map((choice) => (
                    <button
                      key={choice.choiceId}
                      type="button"
                      className="vn-choice-btn vn-choice-btn--active"
                      onClick={() => handleStoryletChoice(choice)}
                    >
                      {choice.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="vn-choice-btn vn-choice-btn--leave"
                    onClick={() => setActiveStorylet(null)}
                  >
                    Maybe Later
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Classic Bottom 2D Visual Novel Dialogue Box */}
          {activeDialogue && !activeStorylet && !isDesktopVisible && (
            <section
              className="vn-dialogue-overlay"
              aria-label="Character dialogue"
            >
              <div className="vn-dialogue-box">
                <div className="vn-dialogue-header">
                  <div className="vn-dialogue-speaker">
                    <span className="vn-dialogue-nameplate">
                      {activeDialogue.speakerName}
                    </span>
                    <span className="vn-dialogue-mood">
                      {activeDialogue.expression}
                    </span>
                  </div>
                  <div className="vn-dialogue-rel">
                    <span>{`Affinity ${activeDialogue.affinity}`}</span>
                    <span>·</span>
                    <span>{`Trust ${activeDialogue.trust}`}</span>
                  </div>
                </div>

                <p className="vn-dialogue-text">{activeDialogue.text}</p>

                <div className="vn-dialogue-choices">
                  {DIALOGUE_TOPICS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      className={
                        activeDialogue.topicId === topic.id
                          ? "vn-choice-btn vn-choice-btn--active"
                          : "vn-choice-btn"
                      }
                      onClick={() =>
                        simulationRef.current?.talkToNpc(
                          activeDialogue.npcId,
                          topic.id,
                        )
                      }
                    >
                      {topic.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="vn-choice-btn vn-choice-btn--leave"
                    onClick={() => simulationRef.current?.closeDialogue()}
                  >
                    Goodbye
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Diegetic 2005 CRT Monitor Frame (only when physically at a computer station) */}
          {isDesktopVisible && hud && activeTerminal && activeTerminalId && (
            <div className="vn-crt-modal" role="dialog" aria-label="2005 Desktop PC">
              <div className="vn-crt-bezel">
                <div className="vn-crt-screen">
                  <DesktopShellOverlay
                    state={
                      desktopByTerminal[activeTerminalId] ??
                      createInitialDesktopState("on")
                    }
                    formattedTime={hud.clock.formattedTime}
                    currentDay={hud.clock.dayNumber}
                    terminal={activeTerminal}
                    isNetworkConnected={
                      pcFleet.connectedByTerminalId[activeTerminalId] ?? false
                    }
                    activePageLoad={
                      pcFleet.activePageLoadByTerminalId[activeTerminalId] ?? null
                    }
                    fleetNotice={pcFleet.lastNotice}
                    ownedHardwareUpgrades={pcFleet.ownedHardwareUpgrades}
                    onStateChange={(nextDesktop) =>
                      setDesktopByTerminal((prev) => ({
                        ...prev,
                        [activeTerminalId]: nextDesktop,
                      }))
                    }
                    onExitDesktop={() => setDesktopOpen(false)}
                    onToggleNetwork={() => {
                      const currentlyConnected =
                        pcFleet.connectedByTerminalId[activeTerminalId] ?? false;
                      const tier =
                        CONNECTION_TIERS[activeTerminal.hardware.connectionTierId];
                      if (!currentlyConnected && tier?.requiresDialupHandshake) {
                        audioRef.current?.playCue("cue_dialup_handshake", "os_ui");
                      }
                      setPcFleet((prev) =>
                        currentlyConnected
                          ? disconnectTerminalNetwork(prev, activeTerminalId)
                          : connectTerminalNetwork(prev, activeTerminalId),
                      );
                    }}
                    onLoginAccount={(handle) =>
                      setPcFleet((prev) =>
                        loginTerminalAccount(prev, activeTerminalId, handle),
                      )
                    }
                    onLogoutAccount={() =>
                      setPcFleet((prev) =>
                        logoutTerminalAccount(prev, activeTerminalId),
                      )
                    }
                    onInstallSoftware={(softwareId) => {
                      audioRef.current?.playCue("cue_hdd_chirp", "os_ui");
                      setPcFleet((prev) =>
                        installSoftwareInFleet(
                          prev,
                          activeTerminalId,
                          softwareId,
                          hud.clock.totalGameMinutes,
                        ),
                      );
                    }}
                    onInstallHardwareUpgrade={(upgradeId) => {
                      audioRef.current?.playCue(
                        upgradeId === "upgrade_os_orion60"
                          ? "cue_os_boot"
                          : "cue_hdd_chirp",
                        "os_ui",
                      );
                      setPcFleet((prev) =>
                        installHardwareUpgradeInFleet(
                          prev,
                          activeTerminalId,
                          upgradeId,
                        ),
                      );
                    }}
                    onLaunchSoftware={(softwareId) => {
                      audioRef.current?.playCue("cue_window_open", "os_ui");
                      setPcFleet((prev) =>
                        launchSoftwareInFleet(
                          prev,
                          activeTerminalId,
                          softwareId,
                          hud.clock.totalGameMinutes,
                        ),
                      );
                    }}
                    onStopProcess={(processId) =>
                      setPcFleet((prev) =>
                        stopProcessInFleet(prev, activeTerminalId, processId),
                      )
                    }
                    onQueueDownload={(softwareId) =>
                      setPcFleet((prev) =>
                        queueDownloadInFleet(
                          prev,
                          activeTerminalId,
                          softwareId,
                          hud.clock.totalGameMinutes,
                        ),
                      )
                    }
                    onNavigateUrl={(url) =>
                      setPcFleet((prev) =>
                        beginPageLoadInFleet(prev, activeTerminalId, url),
                      )
                    }
                  />
                </div>
                <div className="vn-crt-chin">
                  <span className="vn-crt-brand">
                    {`${activeTerminal.displayName.toUpperCase()} · ${activeOsDisplay.toUpperCase()}`}
                  </span>
                  <div className="vn-crt-controls">
                    <span className="vn-crt-led" />
                    <button
                      type="button"
                      className="vn-crt-power"
                      onClick={() => setDesktopOpen(false)}
                    >
                      Step Away
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Slide-Over Modals */}
          {activeDrawer === "character" && hud && (
            <div className="vn-modal-backdrop" role="dialog" aria-label="Character Creator">
              <div className="vn-modal-card vn-modal-card--wide">
                <CharacterCreatorPanel
                  initialDraft={{
                    displayName: hud.protagonist.displayName,
                    allocatedAttributes: hud.protagonist.baseAttributes,
                    traitIds: hud.protagonist.traitIds,
                    perkIds: hud.protagonist.perkIds,
                    appearance: hud.protagonist.appearance,
                  }}
                  onApplyDraft={(draft) => {
                    simulationRef.current?.applyCharacterDraft(draft);
                    setActiveDrawer(null);
                  }}
                  onClose={() => setActiveDrawer(null)}
                />
              </div>
            </div>
          )}

          {activeDrawer === "map" && hud && activePlace && (
            <div className="vn-modal-backdrop" role="dialog" aria-label="Town Map and Bus Transit">
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <h2>Hometown Map &amp; Route 1 Bus</h2>
                  <button
                    type="button"
                    className="vn-close-btn"
                    onClick={() => setActiveDrawer(null)}
                  >
                    Close
                  </button>
                </div>
                <div className="vn-modal-section">
                  <h3>Walkable Places</h3>
                  <div className="vn-btn-grid">
                    {places.map((place) => {
                      const access = evaluatePlaceOpeningHours(
                        place,
                        hud.clock.totalGameMinutes,
                      );
                      const isHere = place.placeId === activePlace.placeId;
                      return (
                        <button
                          key={place.placeId}
                          type="button"
                          className={
                            isHere
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() => {
                            setDesktopOpen(false);
                            setActiveStorylet(null);
                            simulationRef.current?.travelToPlace(
                              place.placeId,
                              place.defaultViewId,
                              isHere ? 0 : 5,
                            );
                            setActiveDrawer(null);
                          }}
                        >
                          <strong>{place.displayName}</strong>
                          <span>
                            {isHere
                              ? "You are here"
                              : access.isOpen
                                ? place.summary
                                : "Currently Closed"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {busDepartures.length > 0 && (
                  <div className="vn-modal-section">
                    <h3>Next Bus Departures</h3>
                    <div className="vn-btn-grid">
                      {busDepartures.map((quote) => (
                        <button
                          key={`${quote.lineId}_${quote.toStopId}`}
                          type="button"
                          className="vn-action-btn"
                          onClick={() => {
                            setDesktopOpen(false);
                            setActiveStorylet(null);
                            simulationRef.current?.takeBus(
                              quote.lineId,
                              quote.toStopId,
                            );
                            setActiveDrawer(null);
                          }}
                        >
                          <strong>{`${quote.lineLabel} → ${quote.toStopLabel}`}</strong>
                          <span>
                            {`${quote.departureFormatted} · ${formatCurrencyCents(quote.fareCents)}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDrawer === "actions" && hud && activePlace && (
            <div className="vn-modal-backdrop" role="dialog" aria-label="Local Actions">
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <h2>{`${activeView?.label ?? activePlace.displayName} — Local Actions`}</h2>
                  <button
                    type="button"
                    className="vn-close-btn"
                    onClick={() => setActiveDrawer(null)}
                  >
                    Close
                  </button>
                </div>

                {hud.activities.activities.length > 0 && (
                  <div className="vn-modal-section">
                    <h3>Things To Do Here</h3>
                    <div className="vn-btn-grid">
                      {hud.activities.activities.map((activity) => (
                        <button
                          key={activity.activityId}
                          type="button"
                          className="vn-action-btn"
                          onClick={() => {
                            if (activity.activityId.includes("rest") || activity.activityId.includes("sleep")) {
                              setPlayerNeeds((prev) =>
                                applyNeedsDelta(prev, { stress: -18, focus: 12 }),
                              );
                            } else if (activity.activityId.includes("study")) {
                              setPlayerNeeds((prev) =>
                                applyNeedsDelta(prev, { stress: 6, focus: -8 }),
                              );
                            }
                            simulationRef.current?.performActivity(
                              activity.activityId,
                            );
                            setActiveDrawer(null);
                          }}
                        >
                          <strong>{activity.displayName}</strong>
                          <span>{`${activity.durationMinutes} min`}</span>
                        </button>
                      ))}
                      {activePlace.placeId === "place_home" && (
                        <button
                          type="button"
                          className="vn-action-btn"
                          onClick={() => {
                            simulationRef.current?.orderParcel(
                              "item_def_spiral_notebook",
                            );
                            setActiveDrawer(null);
                          }}
                        >
                          <strong>Order Spiral Notebook</strong>
                          <span>$5.50 · Mail Parcel</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {insideInternetCafe && (
                  <div className="vn-modal-section">
                    <h3>NetPulse PC Parts &amp; OrionOS Counter</h3>
                    <div className="vn-btn-grid">
                      {HARDWARE_UPGRADE_CATALOG.map((part) => {
                        const alreadyOwned =
                          pcFleet.ownedHardwareUpgrades.includes(part.upgradeId);
                        const installedHome = (
                          pcFleet.installedUpgradesByTerminalId.terminal_home_desk ??
                          []
                        ).includes(part.upgradeId);
                        const canAfford = effectiveCashCents >= part.priceCents;
                        return (
                          <button
                            key={part.upgradeId}
                            type="button"
                            className="vn-action-btn"
                            disabled={alreadyOwned || installedHome || !canAfford}
                            onClick={() => {
                              audioRef.current?.playCue("cue_cash_register", "sfx");
                              setHardwareSpendCents((prev) => prev + part.priceCents);
                              setPcFleet((prev) =>
                                recordPurchasedHardwareUpgrade(prev, part.upgradeId),
                              );
                            }}
                          >
                            <strong>{part.displayName}</strong>
                            <span>
                              {installedHome
                                ? "Installed on Home PC"
                                : alreadyOwned
                                  ? "In Backpack"
                                  : `${formatCurrencyCents(part.priceCents)} · ${canAfford ? "Buy" : "Need Cash"}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {accessibleShops.length > 0 ? (
                  accessibleShops.map((shop) => (
                    <div key={shop.shopId} className="vn-modal-section">
                      <h3>
                        {shop.isOpen
                          ? shop.displayName
                          : `${shop.displayName} (Closed)`}
                      </h3>
                      <div className="vn-btn-grid">
                        {shop.items.map((item) => (
                          <button
                            key={item.definitionId}
                            type="button"
                            className="vn-action-btn"
                            disabled={!shop.isOpen || item.remainingStock <= 0}
                            onClick={() => {
                              audioRef.current?.playCue("cue_cash_register", "sfx");
                              simulationRef.current?.buyShopItem(
                                shop.shopId,
                                item.definitionId,
                              );
                            }}
                          >
                            <strong>{item.displayName}</strong>
                            <span>
                              {`${formatCurrencyCents(item.priceCents)} · Stock ${item.remainingStock}`}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                ) : (
                  activePlace.placeId === "place_neighborhood" &&
                  !insideInternetCafe && (
                    <p className="vn-modal-note">
                      Step inside the Corner Mart or NetPulse Café &amp; PC Parts to browse shelves or buy gear.
                    </p>
                  )
                )}

                {hud.activities.jobs.length > 0 && (
                  <div className="vn-modal-section">
                    <h3>Part-Time Shifts</h3>
                    <div className="vn-btn-grid">
                      {hud.activities.jobs.map((job) => (
                        <button
                          key={job.jobId}
                          type="button"
                          className="vn-action-btn"
                          disabled={!job.canWorkNow}
                          onClick={() => {
                            setPlayerNeeds((prev) =>
                              applyNeedsDelta(prev, { stress: 10, hunger: -12 }),
                            );
                            simulationRef.current?.workShift(job.jobId);
                            setActiveDrawer(null);
                          }}
                        >
                          <strong>{job.displayName}</strong>
                          <span>
                            {job.canWorkNow
                              ? `${formatCurrencyCents(job.payCents)} · ${job.durationMinutes}m`
                              : (job.availabilityNote ?? "Unavailable")}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDrawer === "bag" && hud && activePlace && (
            <div className="vn-modal-backdrop" role="dialog" aria-label="Backpack and Storage">
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <h2>Backpack &amp; Room Storage</h2>
                  <button
                    type="button"
                    className="vn-close-btn"
                    onClick={() => setActiveDrawer(null)}
                  >
                    Close
                  </button>
                </div>

                {hud.activities.inTransitParcelCount > 0 && (
                  <p className="vn-modal-note">
                    {`Parcels in transit: ${hud.activities.inTransitParcelCount} (ETA ${hud.activities.nextParcelEtaMinutes ?? 0}m)`}
                  </p>
                )}

                {hud.inventory.accessibleContainers.map((container) => (
                  <div key={container.containerId} className="vn-modal-section">
                    <h3>{`${container.displayName} (${container.items.length}/${container.maxItems})`}</h3>
                    {container.items.length === 0 ? (
                      <p className="vn-modal-note">Empty</p>
                    ) : (
                      <div className="vn-item-list">
                        {container.items.map((item) => (
                          <div key={item.instanceId} className="vn-item-row">
                            <span>{item.displayName}</span>
                            <div className="vn-item-actions">
                              {container.ownerKind === "player_carried" ? (
                                <>
                                  {item.consumable && (
                                    <button
                                      type="button"
                                      className="vn-mini-btn"
                                      onClick={() => {
                                        setPlayerNeeds((prev) =>
                                          applyNeedsDelta(prev, {
                                            hunger: 28,
                                            stress: -6,
                                          }),
                                        );
                                        simulationRef.current?.disposeItem(
                                          item.instanceId,
                                          "consumed",
                                        );
                                      }}
                                    >
                                      Use
                                    </button>
                                  )}
                                  {firstPlaceContainer && (
                                    <button
                                      type="button"
                                      className="vn-mini-btn"
                                      onClick={() =>
                                        simulationRef.current?.moveItem(
                                          item.instanceId,
                                          {
                                            kind: "container",
                                            containerId:
                                              firstPlaceContainer.containerId,
                                          },
                                        )
                                      }
                                    >
                                      Store
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="vn-mini-btn"
                                    onClick={() =>
                                      simulationRef.current?.moveItem(
                                        item.instanceId,
                                        {
                                          kind: "place",
                                          placeId: activePlace.placeId,
                                          viewId:
                                            hud.activeViewId ??
                                            activePlace.defaultViewId,
                                        },
                                      )
                                    }
                                  >
                                    Drop
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  className="vn-mini-btn"
                                  onClick={() =>
                                    simulationRef.current?.moveItem(
                                      item.instanceId,
                                      {
                                        kind: "container",
                                        containerId:
                                          PLAYER_BACKPACK_CONTAINER_ID,
                                      },
                                    )
                                  }
                                >
                                  Take
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {hud.inventory.placeItems.length > 0 && (
                  <div className="vn-modal-section">
                    <h3>On Ground / Desk</h3>
                    <div className="vn-item-list">
                      {hud.inventory.placeItems.map((item) => (
                        <div key={item.instanceId} className="vn-item-row">
                          <span>{item.displayName}</span>
                          <button
                            type="button"
                            className="vn-mini-btn"
                            onClick={() =>
                              simulationRef.current?.moveItem(item.instanceId, {
                                kind: "container",
                                containerId: PLAYER_BACKPACK_CONTAINER_ID,
                              })
                            }
                          >
                            Take
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeDrawer === "settings" && (
            <div className="vn-modal-backdrop" role="dialog" aria-label="Game Settings">
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <h2>Settings &amp; Accessibility</h2>
                  <button
                    type="button"
                    className="vn-close-btn"
                    onClick={() => setActiveDrawer(null)}
                  >
                    Close
                  </button>
                </div>
                <p className="vn-modal-note">
                  {`Active Performance Profile: ${selectPerformanceProfileForPreferences(a11yPrefs)}`}
                </p>
                <div className="vn-modal-section">
                  <h3>Display &amp; Audio</h3>
                  <div className="vn-btn-grid">
                    <button
                      type="button"
                      className={
                        a11yPrefs.highContrastUi
                          ? "vn-action-btn vn-action-btn--active"
                          : "vn-action-btn"
                      }
                      onClick={() =>
                        setA11yPrefs((prev) => ({
                          ...prev,
                          highContrastUi: !prev.highContrastUi,
                        }))
                      }
                    >
                      <strong>High Contrast UI</strong>
                      <span>{a11yPrefs.highContrastUi ? "Enabled" : "Off"}</span>
                    </button>
                    <button
                      type="button"
                      className={
                        a11yPrefs.reducedMotion
                          ? "vn-action-btn vn-action-btn--active"
                          : "vn-action-btn"
                      }
                      onClick={() =>
                        setA11yPrefs((prev) => ({
                          ...prev,
                          reducedMotion: !prev.reducedMotion,
                        }))
                      }
                    >
                      <strong>Reduced Motion</strong>
                      <span>{a11yPrefs.reducedMotion ? "Enabled" : "Off"}</span>
                    </button>
                    <button
                      type="button"
                      className={
                        a11yPrefs.lowEndMode
                          ? "vn-action-btn vn-action-btn--active"
                          : "vn-action-btn"
                      }
                      onClick={() =>
                        setA11yPrefs((prev) => ({
                          ...prev,
                          lowEndMode: !prev.lowEndMode,
                        }))
                      }
                    >
                      <strong>Low-End Mobile Mode</strong>
                      <span>{a11yPrefs.lowEndMode ? "Enabled" : "Off"}</span>
                    </button>
                    <button
                      type="button"
                      className={
                        audioMuted
                          ? "vn-action-btn vn-action-btn--active"
                          : "vn-action-btn"
                      }
                      onClick={handleToggleMute}
                    >
                      <strong>Audio</strong>
                      <span>{audioMuted ? "Muted" : "Active"}</span>
                    </button>
                  </div>
                </div>
                <div className="vn-modal-section">
                  <h3>Text Scale</h3>
                  <div className="vn-speed-cluster">
                    {TEXT_SCALE_OPTIONS.map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        className={
                          a11yPrefs.textScale === scale
                            ? "vn-dock-btn vn-dock-btn--active"
                            : "vn-dock-btn"
                        }
                        onClick={() =>
                          setA11yPrefs((prev) => ({ ...prev, textScale: scale }))
                        }
                      >
                        {`${Math.round(scale * 100)}%`}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="vn-modal-section">
                  <button
                    type="button"
                    className="vn-title-btn"
                    onClick={() => {
                      setActiveDrawer(null);
                      setDesktopOpen(false);
                      setActiveStorylet(null);
                      setScreen("title");
                    }}
                  >
                    Return to Title Screen
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
