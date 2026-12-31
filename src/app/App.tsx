import {
  ArrowLeft,
  BedDouble,
  BookOpen,
  Coffee,
  DoorOpen,
  Eye,
  Flame,
  Lamp,
  Mail,
  Monitor,
  Package,
  Receipt,
  Search,
  Shirt,
  ShoppingBag,
  Sparkles,
  Wind,
  Wrench,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { SpatialAudioEngine, type SpatialAudioBus, type SpatialCueId } from "../audio/spatialAudioEngine";
import { createDefaultBrowserAudioBackend } from "../audio/webAudioBackend";
import { applyProtagonistPreset } from "../characters/characterBible";
import { PROTAGONIST_CHARACTER_ID } from "../characters/initialCharacterCatalog";
import { toLegacyNpcDefinitions } from "../characters/livingCharacterRoster";
import { CharacterCreatorPanel } from "../characters/ui/CharacterCreatorPanel";
import { WardrobeMirrorModal } from "../characters/ui/WardrobeMirrorModal";
import { GameStudioOverlay } from "../studio/GameStudioOverlay";
import {
  loadStudioBundleFromStorage,
  persistStudioBundleToStorage,
  type GameStudioBundle,
} from "../studio/studioStore";
import {
  advanceCourierAndMailboxClock,
  collectParcelFromMailbox,
  countUnreadMailboxItems,
  createInitialHallwayMailboxState,
  getByteAndCircuitShopStatus,
  markMailboxLetterRead,
  placeOnlineHardwareOrder,
  type CourierSellerKind,
  type HallwayMailboxState,
} from "../computer/courierAndMailbox";
import {
  createHomeStarterHardware,
  createInternetCafeTerminalHardware,
  createLibraryTerminalHardware,
  ejectInsertedDiscFromPc,
  installHardwarePartIntoPc,
  type HardwareCatalogPart,
  type OwnedHardwarePart,
} from "../computer/hardwareSystem";
import {
  INITIAL_FREELANCE_GIGS,
  INITIAL_NIGHTBOARD_THREADS,
  MYPLACE_PROFILES,
  buyGoldNetGrams,
  createInitialInternetWorldState,
  sellGoldNetGrams,
  type InternetWorldState,
} from "../computer/internet2005";
import {
  activateAlderBankCard,
  advanceAlderBankClock,
  applyForAlderBankCard,
  chargeAlderBankCard,
  collectAlderBankCardFromMailbox,
  depositCashAtAtm,
  enqueueOnlineWorkPayout,
  withdrawCashAtAtm,
} from "../computer/alderBank2005";
import {
  advanceBidBayDeliveryClock,
  collectBidBayParcelFromMailbox,
  completePhysicalDeskRestoration,
  evaluateWebCommission,
  publishNightBoardReview,
  recordWonBidBayAuction,
  resolveHelpDeskDataAudit,
  resolveHelpDeskProcessRepair,
  resolveNightBoardModTicket,
  sellBidBayFlipItem,
} from "../computer/onlineWork2005";
import type { ProjectedEmploymentJob } from "../activities/employmentSystem";
import {
  advanceOrionDownloads,
  createInitialOrionOsState,
  type OrionOsState,
} from "../computer/orionSoftwareSuite";
import { getOsProfile } from "../computer/osGenerations";
import {
  advancePcFleetClock,
  createInitialPcFleetState,
  resolveTerminalIdForFocus,
  type PcFleetState,
} from "../computer/pcFleetController";
import {
  addPulseBuddyByHandle,
  advancePulseWorldClock,
  createInitialPulseRuntimeState,
  postPulseRoomChoice,
  registerAndSignInPulseAccount,
  sendAuthoredPulseChoice,
  signOutPulseTerminal,
  type PulseChoiceOption,
  type PulsePresenceStatus,
  type PulseRuntimeState,
} from "../computer/pulseRuntime";
import { createInitialEmailState, type EmailClientState } from "../desktop/comms";
import { OrionDesktopShell } from "../desktop/ui/OrionDesktopShell";
import { playOrionSfx, syncOrionAudioBusState } from "../desktop/ui/orionAudio";
import { AlderBankAtmModal } from "../world/ui/AlderBankAtmModal";
import { ByteAndCircuitShopModal } from "../world/ui/ByteAndCircuitShopModal";
import { DeskRestorationModal } from "../world/ui/DeskRestorationModal";
import { HallwayMailboxModal } from "../world/ui/HallwayMailboxModal";
import { HardwareWorkbenchModal } from "../world/ui/HardwareWorkbenchModal";
import { PLAYER_BACKPACK_CONTAINER_ID } from "../items/initialItemCatalog";
import type { DialogueTopicId } from "../narrative/dialogueSeam";
import {
  selectAvailableStorylets,
  type InkStoryletChoice,
  type InkStoryletNode,
  type RealityEnvelope,
} from "../narrative/realityEnvelope";
import { preloadCharacterPortraits } from "../presentation/characters/LayeredCharacterPuppet";
import { AmbientSilhouettesLayer } from "../presentation/characters/AmbientSilhouettesLayer";
import { CrtDesktopModal } from "../presentation/desktop/CrtDesktopModal";
import { BusStopOverlay } from "../presentation/hud/BusStopOverlay";
import { GameHud, type HudDrawerKey } from "../presentation/hud/GameHud";
import { GraphicsSettingsPanel } from "../presentation/hud/GraphicsSettingsPanel";
import { InteractiveShiftStage } from "../presentation/hud/InteractiveShiftStage";
import { OpenBackpackModal } from "../presentation/hud/OpenBackpackModal";
import {
  SceneContextMenuLayer,
  type SceneDotHotspot,
} from "../presentation/hud/SceneContextMenu";
import { StarlightCafeOverlay } from "../presentation/hud/StarlightCafeOverlay";
import { TravelConfirmModal } from "../presentation/hud/TravelConfirmModal";
import {
  TravelLoadingOverlay,
  type TravelOverlayPhase,
} from "../presentation/hud/TravelLoadingOverlay";
import { WorkplaceBoardModal } from "../presentation/hud/WorkplaceBoardModal";
import {
  TownMapModal,
  preloadTownMapAsset,
} from "../presentation/map/TownMapModal";
import {
  DEFAULT_PRESENTATION_MODE,
  type SceneEnvironmentInput,
  type WorldHostSnapshot,
  type WorldInteractionEvent,
} from "../presentation/phaser/createWorldRuntime";
import {
  DEFAULT_STAGE_PREVIEW_CONFIG,
  DEFAULT_SURFACE_MATERIAL_CONFIG,
  type StageAtmospherePreviewConfig,
  type SurfaceMaterialConfig,
} from "../presentation/phaser/layeredMaterialPipeline";
import { PhaserViewport } from "../presentation/phaser/PhaserViewport";
import { PRODUCTION_SCENE_ASSETS } from "../presentation/phaser/sceneAssetRegistry";
import { adaptPlaceToPresentation } from "../presentation/phaser/worldAdapter";
import { VnDialogueBox, type VnChoiceItem } from "../presentation/vn/VnDialogueBox";
import {
  VnAtmosphereOverlay,
  VnCharacterSprite,
  getCharacterPortraitSrc,
  getTimeOfDayPhase,
} from "../presentation/vn/VnSceneArt";
import { VnTitleScreen } from "../presentation/vn/VnTitleScreen";
import {
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  type AccessibilityPreferences,
  type SupportedTextScale,
} from "../production/audioAndAccessibility";
import type { ClockSpeedMultiplier } from "../simulation/clock/worldClock";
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
import {
  createInitialMutableProps,
  updateMutablePropState,
  type MutablePropsRegistryState,
} from "../world/mutableProps";
import { WorldRegistry } from "../world/registry";
import {
  evaluateWindowContemplation,
  getWindowPortalForView,
} from "../world/sceneDiorama";
import { canAccessFacilityInSpace } from "../world/spatialPresence";
import {
  INITIAL_TRANSIT_CATALOG,
  formatCurrencyCents,
  getNextBusDepartures,
  type BusDepartureQuote,
} from "../world/transit";
import {
  estimateBusQuoteRoute,
  estimateBusRoute,
  estimateWalkRoute,
  evaluateDestinationAccess,
  type DestinationAccessInfo,
  type RouteEstimate,
} from "../world/travelRoutes";
import { resolveWeatherForTime } from "../world/weatherEngine";

import {
  INITIAL_DAILY_OBJECTIVES,
  PROLOGUE_BEATS,
  countCompletedObjectives,
  filterNpcsForView,
  getActiveObjective,
  loadLocalSaveFromStorage,
  markObjectiveDone,
  persistLocalSaveToStorage,
  type DailyObjective,
  type GameScreenState,
  type ObjectiveId,
} from "./gameFlow";
import "./app.css";

const WORLD_REGISTRY = new WorldRegistry(INITIAL_WORLD_CATALOG);

const INITIAL_SNAPSHOT: WorldHostSnapshot = {
  status: "initializing",
  activeMode: DEFAULT_PRESENTATION_MODE,
  activePlaceId: null,
  activeViewId: null,
  renderedViewId: null,
  isViewLoading: false,
  inputBlocked: false,
  viewport: { width: 0, height: 0 },
  errorMessage: null,
};

interface ActiveTravelTransition {
  readonly id: number;
  readonly route: RouteEstimate;
  readonly phase: TravelOverlayPhase;
  readonly progress: number;
  readonly startTotalMinutes: number;
  readonly startedAtMs: number;
  readonly minDurationMs: number;
  readonly dispatched: boolean;
  readonly portraitsReady: boolean;
  readonly targetViewId: string;
}

interface PendingTravelConfirm {
  readonly route: RouteEstimate;
  readonly access: DestinationAccessInfo;
  readonly dispatchFn: () => void;
}

const DESTINATION_NPC_PRELOAD_MAP: Readonly<Record<string, readonly string[]>> = {
  place_starlight_cafe: ["npc_lena"],
  place_school: ["npc_classmate_a"],
  place_neighborhood: ["npc_clerk_sam"],
  place_home: [],
};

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

const COMBINED_SCENE_ASSETS = [
  ...INITIAL_WORLD_ASSET_HINTS,
  ...PRODUCTION_SCENE_ASSETS,
] as const;

/** Hand-aligned hotspot coordinates matching the cohesive semi-realistic painted 2005 backdrops. */
const HOTSPOT_COORDS: Readonly<Record<string, { readonly left: number; readonly top: number }>> = {
  hotspot_home_to_desk: { left: 20, top: 60 },
  hotspot_home_to_hallway: { left: 94, top: 52 },
  hotspot_hallway_to_bedroom: { left: 20, top: 56 },
  hotspot_hallway_to_neighborhood: { left: 74, top: 58 },
  hotspot_street_to_home: { left: 22, top: 58 },
  hotspot_street_to_bus_stop: { left: 45, top: 54 },
  hotspot_street_to_corner_mart: { left: 74, top: 58 },
  hotspot_corner_mart_to_street: { left: 88, top: 56 },
  hotspot_bus_stop_to_street: { left: 26, top: 60 },
  hotspot_bus_stop_to_school: { left: 74, top: 54 },
  hotspot_school_to_neighborhood: { left: 16, top: 74 },
  hotspot_entrance_to_hallway: { left: 50, top: 54 },
  hotspot_hallway_to_entrance: { left: 13, top: 82 },
  hotspot_hallway_to_library: { left: 53, top: 52 },
  hotspot_hallway_to_classroom: { left: 91, top: 54 },
  hotspot_classroom_to_hallway: { left: 91, top: 56 },
  hotspot_classroom_to_desk: { left: 32, top: 76 },
  hotspot_library_to_hallway: { left: 18, top: 78 },
  hotspot_library_to_pc: { left: 88, top: 58 },
};

function isAutostartRequested(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return new URLSearchParams(window.location.search).get("autostart") === "1";
}

export function App() {
  const initialSaveRef = useRef(loadLocalSaveFromStorage());
  const [hasSavedGame, setHasSavedGame] = useState(
    () => initialSaveRef.current !== null,
  );
  const [screen, setScreen] = useState<GameScreenState>(() =>
    isAutostartRequested() ? "playing" : "title",
  );
  const [prologueIndex, setPrologueIndex] = useState<number | null>(null);
  const [prologueSeen, setPrologueSeen] = useState<boolean>(
    () => initialSaveRef.current?.prologueSeen ?? false,
  );
  const [objectives, setObjectives] = useState<readonly DailyObjective[]>(() =>
    initialSaveRef.current?.objectives.length
      ? initialSaveRef.current.objectives
      : INITIAL_DAILY_OBJECTIVES,
  );
  const [snapshot, setSnapshot] = useState<WorldHostSnapshot>(INITIAL_SNAPSHOT);
  const [hud, setHud] = useState<HudProjection | null>(null);
  const [activeDrawer, setActiveDrawer] = useState<HudDrawerKey | null>(null);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [byteShopOpen, setByteShopOpen] = useState(false);
  const [atmOpen, setAtmOpen] = useState(false);
  const [restorationMatOpen, setRestorationMatOpen] = useState(false);
  const [workplaceBoardOpen, setWorkplaceBoardOpen] = useState(false);
  const [activeInteractiveShiftJob, setActiveInteractiveShiftJob] =
    useState<ProjectedEmploymentJob | null>(null);
  const [orionOsByTerminal, setOrionOsByTerminal] = useState<
    Record<string, OrionOsState>
  >(() => ({
    terminal_home_desk: createInitialOrionOsState(
      "terminal_home_desk",
      "Room 206 Desk PC",
      "personal",
      "orion50",
      createHomeStarterHardware(),
    ),
    terminal_school_library: createInitialOrionOsState(
      "terminal_school_library",
      "Ridge Library Terminal #2",
      "public",
      "orion48",
      createLibraryTerminalHardware(),
    ),
    terminal_internet_cafe: createInitialOrionOsState(
      "terminal_internet_cafe",
      "NetPulse Public Booth #4",
      "public",
      "orion60",
      createInternetCafeTerminalHardware(),
    ),
  }));
  const [ownedHardwareParts, setOwnedHardwareParts] = useState<
    readonly OwnedHardwarePart[]
  >(() => [
    {
      ownedId: "owned_seed_luca_cd",
      partId: "hw_disc_luca_mix",
      acquiredDay: 1,
      source: "gift",
    },
  ]);
  const [hallwayMailbox, setHallwayMailbox] = useState<HallwayMailboxState>(
    () => createInitialHallwayMailboxState(),
  );
  const [internetWorld, setInternetWorld] = useState<InternetWorldState>(() =>
    createInitialInternetWorldState(),
  );
  const [pulseRuntime, setPulseRuntime] = useState<PulseRuntimeState>(() =>
    createInitialPulseRuntimeState(),
  );
  const [emailState, setEmailState] = useState<EmailClientState>(() =>
    createInitialEmailState(),
  );
  const ownedPartSeqRef = useRef(1);
  const desktopOpenRef = useRef(false);
  const [crtHddBusy, setCrtHddBusy] = useState(false);
  const [pcFleet, setPcFleet] = useState<PcFleetState>(() =>
    createInitialPcFleetState(450),
  );
  const [playerNeeds, setPlayerNeeds] = useState<PlayerNeedsState>(() =>
    initialSaveRef.current?.playerNeeds ?? createInitialNeedsState(),
  );
  const [activeStorylet, setActiveStorylet] = useState<InkStoryletNode | null>(
    null,
  );
  const [completedStorylets, setCompletedStorylets] = useState<readonly string[]>(
    () => initialSaveRef.current?.completedStorylets ?? [],
  );
  const [a11yPrefs, setA11yPrefs] = useState<AccessibilityPreferences>(
    DEFAULT_ACCESSIBILITY_PREFERENCES,
  );
  const [audioMuted, setAudioMuted] = useState(false);
  const [busVolumes, setBusVolumes] = useState<Record<SpatialAudioBus, number>>({
    master: 0.8,
    music: 0.6,
    ambience: 0.55,
    sfx: 0.85,
    os_ui: 0.75,
  });
  const [retroAmpTrackId, setRetroAmpTrackId] = useState<string | null>(null);
  const [paydayBoostActive, setPaydayBoostActive] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<{
    readonly title: string;
    readonly mood: string;
  } | null>(null);
  const prevCashCentsRef = useRef<number | null>(null);
  const paydayTimerRef = useRef<number | null>(null);
  const [mutableProps, setMutableProps] = useState<MutablePropsRegistryState>(
    () => createInitialMutableProps(),
  );
  const [materialConfig, setMaterialConfig] = useState<SurfaceMaterialConfig>(
    DEFAULT_SURFACE_MATERIAL_CONFIG,
  );
  const [stagePreview, setStagePreview] =
    useState<StageAtmospherePreviewConfig>(DEFAULT_STAGE_PREVIEW_CONFIG);
  const [openHotspotId, setOpenHotspotId] = useState<string | null>(null);
  const [windowGazeActive, setWindowGazeActive] = useState(false);
  const [ambientThought, setAmbientThought] = useState<string | null>(null);
  const [activeTravel, setActiveTravel] =
    useState<ActiveTravelTransition | null>(null);
  const [pendingTravelConfirm, setPendingTravelConfirm] =
    useState<PendingTravelConfirm | null>(null);
  const [studioBundle, setStudioBundle] = useState<GameStudioBundle>(() =>
    loadStudioBundleFromStorage(),
  );
  const [studioOpen, setStudioOpen] = useState(false);
  const [wardrobeMirrorOpen, setWardrobeMirrorOpen] = useState(false);
  const travelIdCounterRef = useRef(0);
  const pendingTravelDispatchRef = useRef<(() => void) | null>(null);
  const latestRenderedViewRef = useRef<string | null>(null);
  const latestIsViewLoadingRef = useRef<boolean>(false);

  useEffect(() => {
    latestRenderedViewRef.current = snapshot.renderedViewId;
    latestIsViewLoadingRef.current = snapshot.isViewLoading;
  }, [snapshot.renderedViewId, snapshot.isViewLoading]);

  // Preload and decode the illustrated Town Map right at startup so opening the map never flashes white
  useEffect(() => {
    void preloadTownMapAsset();
  }, []);

  useEffect(() => {
    desktopOpenRef.current = desktopOpen;
  }, [desktopOpen]);

  // Sync Desk PC mutable prop state with actual Home Desk OS power state
  useEffect(() => {
    const deskPower = orionOsByTerminal.terminal_home_desk?.power ?? "on";
    const targetTag = deskPower === "on" ? "powered_on" : "powered_off";
    setMutableProps((prev) => {
      if (prev.propsById.prop_home_desk_pc?.stateTag === targetTag) {
        return prev;
      }
      return updateMutablePropState(prev, "prop_home_desk_pc", targetTag);
    });
  }, [orionOsByTerminal.terminal_home_desk?.power]);

  const handleToggleRoomProp = useCallback(
    (propId: string, onTag: string, offTag: string): void => {
      let cueId: SpatialCueId = "cue_hotspot_click";
      if (propId.includes("lamp") || propId.includes("light")) {
        cueId = "cue_light_switch";
      } else if (propId.includes("blinds")) {
        cueId = "cue_blinds_toggle";
      } else if (propId.includes("kettle")) {
        cueId = "cue_kettle_boil";
      } else if (propId.includes("door")) {
        cueId = "cue_door_open";
      } else if (propId.includes("jacket")) {
        cueId = "cue_wardrobe_rustle";
      }
      audioRef.current?.playCue(cueId, "sfx");
      setMutableProps((prev) => {
        const current = prev.propsById[propId]?.stateTag;
        const nextTag = current === onTag ? offTag : onTag;
        return updateMutablePropState(prev, propId, nextTag);
      });
    },
    [],
  );

  const lastNeedsMinuteRef = useRef<number>(450);
  const lastSavedMinuteRef = useRef<number>(450);
  const audioRef = useRef<SpatialAudioEngine | null>(null);
  const simulationRef = useRef<SimulationClient | null>(null);

  const completeObjective = useCallback((id: ObjectiveId): void => {
    setObjectives((prev) => markObjectiveDone(prev, id));
  }, []);

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    const audio = new SpatialAudioEngine(createDefaultBrowserAudioBackend());
    audioRef.current = audio;

    const client = createSimulationClient();
    simulationRef.current = client;

    const unsubscribe = client.subscribeHud((projection) => {
      setHud(projection);
      const currentMinute = projection.clock.totalGameMinutes;
      const currentDay = projection.clock.dayNumber;
      setPcFleet((prev) => advancePcFleetClock(prev, currentMinute));
      const deltaMinutes = currentMinute - lastNeedsMinuteRef.current;
      if (deltaMinutes > 0) {
        lastNeedsMinuteRef.current = currentMinute;
        setPlayerNeeds((prev) => advanceNeedsOverTime(prev, deltaMinutes));

        // Real world-time Orion OS download simulation (continues even while away!)
        setOrionOsByTerminal((prev) => {
          const homeRes = advanceOrionDownloads(
            prev.terminal_home_desk,
            deltaMinutes,
            currentMinute,
            currentDay,
          );
          const libRes = advanceOrionDownloads(
            prev.terminal_school_library,
            deltaMinutes,
            currentMinute,
            currentDay,
          );
          const cafeRes = advanceOrionDownloads(
            prev.terminal_internet_cafe,
            deltaMinutes,
            currentMinute,
            currentDay,
          );
          if (
            homeRes.completedFiles.length > 0 ||
            libRes.completedFiles.length > 0 ||
            cafeRes.completedFiles.length > 0
          ) {
            playOrionSfx("download_done", true);
          }
          return {
            ...prev,
            terminal_home_desk: homeRes.os,
            terminal_school_library: libRes.os,
            terminal_internet_cafe: cafeRes.os,
          };
        });

        // Business-day courier parcel & physical hallway mailbox letters
        setHallwayMailbox((prev) => {
          const res = advanceCourierAndMailboxClock(prev, currentMinute);
          if (res.newlyDeliveredParcels.length > 0) {
            setAmbientThought(
              `A courier dropped off ${res.newlyDeliveredParcels[0].partDisplayName} at your Upper Landing Mailbox!`,
            );
          } else if (res.newlyDeliveredLetters.length > 0) {
            setAmbientThought(
              `New envelope slipped into Room 206's Upper Landing Mailbox (${res.newlyDeliveredLetters[0].envelopeLabel}).`,
            );
          }
          return res.state;
        });

        // AlderBank card mail delivery, pending wire transfer clearing & BidBay parcel arrivals
        setInternetWorld((prev) => {
          const bankRes = advanceAlderBankClock(prev.alderBank, currentMinute);
          const bidBayRes = advanceBidBayDeliveryClock(prev.onlineWork, currentMinute);
          if (bankRes.cardArrivedInMailbox) {
            setAmbientThought(
              "A sealed AlderBank envelope with your debit card arrived at Room 206's Upper Landing Mailbox!",
            );
          } else if (bidBayRes.newlyDelivered.length > 0) {
            setAmbientThought(
              `BidBay parcel "${bidBayRes.newlyDelivered[0].title}" arrived at your Upper Landing Mailbox — bring it to your desk to restore!`,
            );
          } else if (bankRes.clearedTransfers.length > 0) {
            const totalCleared = bankRes.clearedTransfers.reduce(
              (acc, t) => acc + t.amountCents,
              0,
            );
            playOrionSfx("cash", true);
            setAmbientThought(
              `AlderBank cleared +$${(totalCleared / 100).toFixed(2)} into your debit card balance. Withdraw cash at the Alder Ave. ATM.`,
            );
          }
          if (
            bankRes.nextState === prev.alderBank &&
            bidBayRes.nextState === prev.onlineWork
          ) {
            return prev;
          }
          return {
            ...prev,
            alderBank: bankRes.nextState,
            onlineWork: bidBayRes.nextState,
          };
        });

        // World-time Pulse Messenger NPC replies & typing indicators
        setPulseRuntime((prev) => {
          const res = advancePulseWorldClock(
            prev,
            currentMinute,
            desktopOpenRef.current,
          );
          if (res.deliveredCount > 0) {
            playOrionSfx("pulse_msg", true);
          }
          return res.state;
        });
      }
    });
    client.start();
    client.applyStudioNpcCatalog(
      toLegacyNpcDefinitions(studioBundle.characters),
      true,
    );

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

  // Track location-based objectives automatically
  useEffect(() => {
    if (screen !== "playing") {
      return;
    }
    if (activePlace?.placeId === "place_school") {
      completeObjective("obj_visit_school");
    }
    if (activeView?.viewId === "view_neighborhood_corner_mart") {
      completeObjective("obj_visit_mart");
    }
  }, [screen, activePlace?.placeId, activeView?.viewId, completeObjective]);

  // Persist local save state cleanly
  useEffect(() => {
    if (screen !== "playing" || !hud) {
      return;
    }
    if (Math.abs(hud.clock.totalGameMinutes - lastSavedMinuteRef.current) < 1) {
      return;
    }
    lastSavedMinuteRef.current = hud.clock.totalGameMinutes;
    persistLocalSaveToStorage({
      schemaVersion: 1,
      savedAtIso: new Date().toISOString(),
      activePlaceId: hud.activePlaceId,
      activeViewId: hud.activeViewId,
      totalGameMinutes: hud.clock.totalGameMinutes,
      objectives,
      playerNeeds,
      completedStorylets,
      prologueSeen,
    });
    setHasSavedGame(true);
  }, [screen, hud, objectives, playerNeeds, completedStorylets, prologueSeen]);

  const saveImmediately = useCallback((): void => {
    if (!hud) {
      return;
    }
    persistLocalSaveToStorage({
      schemaVersion: 1,
      savedAtIso: new Date().toISOString(),
      activePlaceId: hud.activePlaceId,
      activeViewId: hud.activeViewId,
      totalGameMinutes: hud.clock.totalGameMinutes,
      objectives,
      playerNeeds,
      completedStorylets,
      prologueSeen,
    });
    setHasSavedGame(true);
  }, [hud, objectives, playerNeeds, completedStorylets, prologueSeen]);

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

  const visibleRoomNpcs = useMemo(
    () =>
      hud
        ? filterNpcsForView(
            hud.narrative.presentNpcs,
            activeView?.viewId ?? null,
            activeFocus?.focusId ?? null,
          )
        : [],
    [hud, activeView?.viewId, activeFocus?.focusId],
  );

  const npcViewIds = useMemo(() => {
    const ids = new Set<string>();
    if (hud) {
      for (const npc of hud.narrative.presentNpcs) {
        if (npc.viewId) {
          ids.add(npc.viewId);
        }
      }
    }
    return ids;
  }, [hud]);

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
      npcId: visibleRoomNpcs[0]?.npcId ?? null,
      relationshipTier: null,
      knownFactIds: [],
    };
  }, [
    hud,
    activePlace,
    activeSpace,
    weather.condition,
    semanticMood.moodId,
    playerNeeds,
    visibleRoomNpcs,
  ]);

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

  // Physical Proximity Law: computer terminals are ONLY accessible when focused at that station
  const activeTerminalId = resolveTerminalIdForFocus(activeFocus?.focusId ?? null);
  const activeTerminal = activeTerminalId
    ? pcFleet.terminals[activeTerminalId]
    : undefined;
  const isDesktopVisible = desktopOpen && activeTerminal !== undefined;

  useEffect(() => {
    if (!activeTerminal && desktopOpen) {
      setDesktopOpen(false);
    }
  }, [activeTerminal, desktopOpen]);

  // Dismiss contextual menus & temporary thoughts on room/focus/drawer transition
  useEffect(() => {
    setOpenHotspotId(null);
    setAmbientThought(null);
  }, [activeView?.viewId, activeFocus?.focusId, isDesktopVisible]);

  // Keyboard navigation (Physical Proximity Law: never bind a global PC hotkey)
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      if (pendingTravelConfirm || activeTravel) {
        return;
      }

      if (event.key === "Escape") {
        if (studioOpen) {
          setStudioOpen(false);
          return;
        }
        if (wardrobeMirrorOpen) {
          setWardrobeMirrorOpen(false);
          return;
        }
        if (workbenchOpen) {
          setWorkbenchOpen(false);
          return;
        }
        if (mailboxOpen) {
          setMailboxOpen(false);
          return;
        }
        if (byteShopOpen) {
          setByteShopOpen(false);
          return;
        }
        if (atmOpen) {
          setAtmOpen(false);
          return;
        }
        if (restorationMatOpen) {
          setRestorationMatOpen(false);
          return;
        }
        if (screen === "title") {
          setActiveDrawer(null);
          return;
        }
        if (openHotspotId) {
          setOpenHotspotId(null);
          return;
        }
        if (windowGazeActive) {
          setWindowGazeActive(false);
          return;
        }
        if (isDesktopVisible) {
          setDesktopOpen(false);
          return;
        }
        if (activeDrawer) {
          setActiveDrawer(null);
          return;
        }
        if (activeStorylet) {
          setActiveStorylet(null);
          return;
        }
        if (hud?.narrative.activeDialogue) {
          simulationRef.current?.closeDialogue();
          return;
        }
        setScreen((prev) => (prev === "playing" ? "paused" : "playing"));
        return;
      }

      if (
        screen !== "playing" ||
        isDesktopVisible ||
        studioOpen ||
        wardrobeMirrorOpen
      ) {
        return;
      }

      if (event.key === "m" || event.key === "M") {
        event.preventDefault();
        setOpenHotspotId(null);
        setActiveDrawer((prev) => (prev === "map" ? null : "map"));
      } else if (event.key === "i" || event.key === "I") {
        event.preventDefault();
        setOpenHotspotId(null);
        setActiveDrawer((prev) => (prev === "bag" ? null : "bag"));
      } else if (event.key === "Tab") {
        event.preventDefault();
        setOpenHotspotId(null);
        setActiveDrawer((prev) => (prev === "journal" ? null : "journal"));
      } else if (event.key === "p" || event.key === "P") {
        setScreen((prev) => (prev === "playing" ? "paused" : "playing"));
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [
    pendingTravelConfirm,
    activeTravel,
    screen,
    openHotspotId,
    windowGazeActive,
    isDesktopVisible,
    activeDrawer,
    activeStorylet,
    hud?.narrative.activeDialogue,
    studioOpen,
    wardrobeMirrorOpen,
    workbenchOpen,
    mailboxOpen,
    byteShopOpen,
    atmOpen,
    restorationMatOpen,
  ]);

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

  useEffect(() => {
    syncOrionAudioBusState(audioMuted, busVolumes.master, busVolumes.os_ui);
  }, [audioMuted, busVolumes.master, busVolumes.os_ui]);

  // Detect notable cash windfall (>= $25.00 gain) and trigger celebratory payday soundtrack
  useEffect(() => {
    if (!hud) return;
    const prev = prevCashCentsRef.current;
    prevCashCentsRef.current = hud.cashCents;
    if (prev !== null && hud.cashCents - prev >= 2500) {
      audioRef.current?.playCue("cue_payday_chime", "sfx");
      setPaydayBoostActive(true);
      if (paydayTimerRef.current !== null) {
        window.clearTimeout(paydayTimerRef.current);
      }
      paydayTimerRef.current = window.setTimeout(() => {
        setPaydayBoostActive(false);
        paydayTimerRef.current = null;
      }, 60_000);
    }
  }, [hud?.cashCents]);

  useEffect(() => {
    return () => {
      if (paydayTimerRef.current !== null) {
        window.clearTimeout(paydayTimerRef.current);
      }
    };
  }, []);

  // Reactive Adaptive Music Director: crossfades seamlessly across mood, weather, time, events & RetroAmp
  useEffect(() => {
    const engine = audioRef.current;
    if (!engine) return;
    const dialogue = hud?.narrative.activeDialogue ?? null;
    const isRomanceDialogue = Boolean(
      (dialogue && (dialogue.affinity >= 55 || dialogue.trust >= 55)) ||
        (activeStorylet &&
          /heart|romance|close|confess|date|warmth|stargaz/i.test(
            `${activeStorylet.knotId} ${activeStorylet.title}`,
          )),
    );
    const isSolitudeMoment = Boolean(
      windowGazeActive ||
        (visibleRoomNpcs.length === 0 &&
          (activeView?.viewId === "view_home_hallway" ||
            activeView?.viewId === "view_neighborhood_bus_stop")),
    );
    const decision = engine.syncAdaptiveMusic({
      screen,
      placeId: activePlace?.placeId ?? null,
      spaceId: activeSpace?.spaceId ?? null,
      viewId: activeView?.viewId ?? null,
      hour: screen === "title" ? 19 : (hud?.clock.hour ?? 8),
      weatherCondition: screen === "title" ? "light_rain" : weather.condition,
      precipitationIntensity:
        screen === "title" ? 0.35 : weather.precipitationIntensity,
      isDialogueOpen: Boolean(dialogue || activeStorylet || prologueIndex !== null),
      isRomanceDialogue,
      isPaydayBoostActive: paydayBoostActive,
      isSolitudeMoment,
      isDesktopOpen: isDesktopVisible,
      isByteShopOpen: byteShopOpen,
      retroAmpTrackId: isDesktopVisible ? retroAmpTrackId : null,
    });
    setNowPlaying({
      title: decision.track.title,
      mood: decision.track.moodLabel,
    });
  }, [
    screen,
    activePlace?.placeId,
    activeSpace?.spaceId,
    activeView?.viewId,
    hud?.clock.hour,
    hud?.narrative.activeDialogue,
    weather.condition,
    weather.precipitationIntensity,
    activeStorylet,
    prologueIndex,
    paydayBoostActive,
    windowGazeActive,
    visibleRoomNpcs.length,
    isDesktopVisible,
    byteShopOpen,
    retroAmpTrackId,
  ]);

  const titlePlaceFallback = useMemo(
    () => WORLD_REGISTRY.getPlace("place_home") ?? null,
    [],
  );

  const presentationPlace = useMemo(() => {
    const sourcePlace =
      screen === "title" ? (titlePlaceFallback ?? activePlace) : activePlace;
    return sourcePlace
      ? adaptPlaceToPresentation(
          sourcePlace,
          screen === "title" ? null : (hud?.activeFocusId ?? null),
        )
      : null;
  }, [screen, titlePlaceFallback, activePlace, hud?.activeFocusId]);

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
    screen === "title"
      ? "view_home_bedroom"
      : (hud?.activeFocusId ??
        hud?.activeViewId ??
        activePlace?.defaultViewId ??
        "view_home_bedroom");

  const activeWindowPortal = useMemo(
    () =>
      materialConfig.enableLivingWindows
        ? getWindowPortalForView(presentationViewId)
        : null,
    [materialConfig.enableLivingWindows, presentationViewId],
  );

  // Automatically exit window gaze when leaving the room, opening a focus/PC, or traveling
  useEffect(() => {
    setWindowGazeActive(false);
  }, [presentationViewId]);

  useEffect(() => {
    if (
      !activeWindowPortal ||
      screen !== "playing" ||
      isDesktopVisible ||
      Boolean(activeFocus) ||
      Boolean(activeTravel)
    ) {
      setWindowGazeActive(false);
    }
  }, [
    activeWindowPortal,
    screen,
    isDesktopVisible,
    activeFocus,
    activeTravel,
  ]);

  const sceneEnvironment = useMemo<SceneEnvironmentInput>(() => {
    const baseMinute =
      screen === "title" ? 1182 : (hud?.clock.minuteOfDay ?? 450);
    const minuteOfDay =
      screen === "title" || stagePreview.timePreset === "live"
        ? baseMinute
        : stagePreview.timePreset === "morning"
          ? 9 * 60 + 30
          : stagePreview.timePreset === "sunset"
            ? 17 * 60 + 45
            : stagePreview.timePreset === "rainy_dusk"
              ? 18 * 60 + 50
              : 22 * 60;

    const baseWeather = screen === "title" ? "light_rain" : weather.condition;
    const resolvedWeather =
      screen === "title"
        ? "light_rain"
        : stagePreview.weatherPreset !== "live"
          ? stagePreview.weatherPreset
          : stagePreview.timePreset === "rainy_dusk"
            ? "light_rain"
            : baseWeather;

    return {
      minuteOfDay,
      weather: resolvedWeather,
      mutableProps,
      reducedMotion: a11yPrefs.reducedMotion,
      lowEndMode: a11yPrefs.lowEndMode,
      materialConfig,
      windowGazeActive:
        windowGazeActive &&
        screen === "playing" &&
        !isDesktopVisible &&
        Boolean(activeWindowPortal),
    };
  }, [
    screen,
    hud?.clock.minuteOfDay,
    weather.condition,
    stagePreview.timePreset,
    stagePreview.weatherPreset,
    mutableProps,
    a11yPrefs.reducedMotion,
    a11yPrefs.lowEndMode,
    materialConfig,
    windowGazeActive,
    isDesktopVisible,
    activeWindowPortal,
  ]);

  const startTravelTransition = useCallback(
    (route: RouteEstimate, dispatchFn: () => void): void => {
      if (activeTravel !== null) {
        return;
      }
      const currentView = hud?.activeViewId ?? activePlace?.defaultViewId ?? null;
      if (
        route.toPlaceId === (hud?.activePlaceId ?? null) &&
        route.toViewId === currentView
      ) {
        return;
      }

      audioRef.current?.playCue(
        route.mode === "bus" ? "cue_bus_chime" : "cue_footstep_transition",
        "sfx",
      );
      setActiveDrawer(null);
      setOpenHotspotId(null);
      setDesktopOpen(false);
      setActiveStorylet(null);
      simulationRef.current?.closeDialogue();

      const transitionId = ++travelIdCounterRef.current;
      const startTotalMinutes = hud?.clock.totalGameMinutes ?? 450;
      const reduced = a11yPrefs.reducedMotion;
      const minDurationMs = reduced
        ? 260
        : route.transitionKind === "room_fade"
          ? 340
          : Math.min(1900, Math.max(1200, 1080 + route.travelMinutes * 42));

      pendingTravelDispatchRef.current = dispatchFn;

      setActiveTravel({
        id: transitionId,
        route,
        phase: "entering",
        progress: 0,
        startTotalMinutes,
        startedAtMs: performance.now(),
        minDurationMs,
        dispatched: false,
        portraitsReady: false,
        targetViewId: route.toViewId,
      });

      const npcIds = DESTINATION_NPC_PRELOAD_MAP[route.toPlaceId] ?? [];
      void preloadCharacterPortraits(npcIds).finally(() => {
        setActiveTravel((prev) =>
          prev && prev.id === transitionId
            ? { ...prev, portraitsReady: true }
            : prev,
        );
      });
    },
    [
      activeTravel,
      hud?.activePlaceId,
      hud?.activeViewId,
      hud?.clock.totalGameMinutes,
      activePlace?.defaultViewId,
      a11yPrefs.reducedMotion,
    ],
  );

  // Transition lifecycle: fade curtain in -> dispatch simulation travel -> gate reveal on Phaser + portrait readiness
  useEffect(() => {
    if (!activeTravel) {
      return;
    }

    const transitionId = activeTravel.id;
    const reduced = a11yPrefs.reducedMotion;

    if (activeTravel.phase === "entering") {
      const raf = requestAnimationFrame(() => {
        setActiveTravel((prev) =>
          prev && prev.id === transitionId ? { ...prev, phase: "active" } : prev,
        );
      });
      return () => cancelAnimationFrame(raf);
    }

    if (activeTravel.phase === "active" && !activeTravel.dispatched) {
      const dispatchDelayMs = reduced
        ? 16
        : activeTravel.route.transitionKind === "room_fade"
          ? 140
          : 210;
      const timer = window.setTimeout(() => {
        const fn = pendingTravelDispatchRef.current;
        pendingTravelDispatchRef.current = null;
        fn?.();
        setActiveTravel((prev) =>
          prev && prev.id === transitionId
            ? { ...prev, dispatched: true }
            : prev,
        );
      }, dispatchDelayMs);
      return () => window.clearTimeout(timer);
    }

    if (activeTravel.phase === "active" && activeTravel.dispatched) {
      let rafId = 0;
      const tick = () => {
        const now = performance.now();
        const elapsed = now - activeTravel.startedAtMs;
        const sceneReady =
          latestRenderedViewRef.current === activeTravel.targetViewId &&
          !latestIsViewLoadingRef.current;
        const readyToReveal =
          (sceneReady &&
            activeTravel.portraitsReady &&
            elapsed >= activeTravel.minDurationMs) ||
          elapsed >= 25000;

        if (readyToReveal) {
          setActiveTravel((prev) =>
            prev && prev.id === transitionId
              ? { ...prev, progress: 1, phase: "exiting" }
              : prev,
          );
          return;
        }

        const rawRatio = Math.min(1, elapsed / activeTravel.minDurationMs);
        const eased = 1 - Math.pow(1 - rawRatio, 2.2);
        const cappedProgress =
          sceneReady && activeTravel.portraitsReady
            ? eased
            : Math.min(0.92, eased);

        setActiveTravel((prev) =>
          prev && prev.id === transitionId && prev.phase === "active"
            ? { ...prev, progress: cappedProgress }
            : prev,
        );
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }

    if (activeTravel.phase === "exiting") {
      const exitDelayMs = reduced
        ? 90
        : activeTravel.route.transitionKind === "room_fade"
          ? 220
          : 300;
      const timer = window.setTimeout(() => {
        setActiveTravel((prev) =>
          prev && prev.id === transitionId ? null : prev,
        );
      }, exitDelayMs);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [
    activeTravel?.id,
    activeTravel?.phase,
    activeTravel?.dispatched,
    activeTravel?.portraitsReady,
    activeTravel?.startedAtMs,
    activeTravel?.minDurationMs,
    activeTravel?.targetViewId,
    activeTravel?.route.transitionKind,
    a11yPrefs.reducedMotion,
  ]);

  const requestTravelWithConfirmation = useCallback(
    (route: RouteEstimate, dispatchFn: () => void): void => {
      if (activeTravel !== null) {
        return;
      }
      const currentView = hud?.activeViewId ?? activePlace?.defaultViewId ?? null;
      if (
        route.toPlaceId === (hud?.activePlaceId ?? null) &&
        route.toViewId === currentView
      ) {
        return;
      }

      const access = evaluateDestinationAccess({
        place: WORLD_REGISTRY.getPlace(route.toPlaceId),
        viewId: route.toViewId,
        totalGameMinutes: hud?.clock.totalGameMinutes ?? 450,
        travelMinutes: route.travelMinutes,
      });

      if (route.transitionKind === "room_fade" && !access.blocksTravel) {
        startTravelTransition(route, dispatchFn);
        return;
      }

      audioRef.current?.playCue("cue_hotspot_click", "sfx");
      setActiveDrawer(null);
      setOpenHotspotId(null);
      setDesktopOpen(false);
      setPendingTravelConfirm({ route, access, dispatchFn });
    },
    [
      activeTravel,
      hud?.activePlaceId,
      hud?.activeViewId,
      hud?.clock.totalGameMinutes,
      activePlace?.defaultViewId,
      startTravelTransition,
    ],
  );

  const beginWalkTransition = useCallback(
    (toPlaceId: string, toViewId?: string | null): void => {
      if (!simulationRef.current) {
        return;
      }
      const route = estimateWalkRoute({
        fromPlaceId: hud?.activePlaceId,
        fromViewId: hud?.activeViewId ?? activePlace?.defaultViewId,
        toPlaceId,
        toViewId,
        weather: weather.condition,
        totalGameMinutes: hud?.clock.totalGameMinutes ?? 450,
      });

      requestTravelWithConfirmation(route, () => {
        if (!simulationRef.current) return;
        if (
          route.transitionKind === "room_fade" &&
          route.toPlaceId === hud?.activePlaceId
        ) {
          simulationRef.current.switchView(route.toViewId);
          if (route.travelMinutes > 0) {
            simulationRef.current.advanceClockMinutes(route.travelMinutes);
          }
        } else {
          simulationRef.current.travelToPlace(
            route.toPlaceId,
            route.toViewId,
            route.travelMinutes,
          );
        }
      });
    },
    [
      hud?.activePlaceId,
      hud?.activeViewId,
      hud?.clock.totalGameMinutes,
      activePlace?.defaultViewId,
      weather.condition,
      requestTravelWithConfirmation,
    ],
  );

  const beginBusTransition = useCallback(
    (params: {
      readonly toPlaceId: string;
      readonly toViewId: string;
      readonly waitMinutes: number;
      readonly rideMinutes: number;
      readonly lineLabel: string;
      readonly fareCents?: number;
    }): void => {
      if (!simulationRef.current) {
        return;
      }
      const route = estimateBusRoute({
        fromPlaceId: hud?.activePlaceId,
        fromViewId: hud?.activeViewId ?? activePlace?.defaultViewId,
        toPlaceId: params.toPlaceId,
        toViewId: params.toViewId,
        waitMinutes: params.waitMinutes,
        rideMinutes: params.rideMinutes,
        lineLabel: params.lineLabel,
        fareCents: params.fareCents,
        totalGameMinutes: hud?.clock.totalGameMinutes ?? 450,
      });

      requestTravelWithConfirmation(route, () => {
        simulationRef.current?.travelToPlace(
          route.toPlaceId,
          route.toViewId,
          route.travelMinutes,
        );
      });
    },
    [
      hud?.activePlaceId,
      hud?.activeViewId,
      hud?.clock.totalGameMinutes,
      activePlace?.defaultViewId,
      requestTravelWithConfirmation,
    ],
  );

  const beginBusQuoteTransition = useCallback(
    (quote: BusDepartureQuote): void => {
      if (!simulationRef.current) {
        return;
      }
      const route = estimateBusQuoteRoute({
        fromPlaceId: hud?.activePlaceId,
        fromViewId: hud?.activeViewId ?? activePlace?.defaultViewId,
        quote,
        totalGameMinutes: hud?.clock.totalGameMinutes ?? 450,
      });

      requestTravelWithConfirmation(route, () => {
        simulationRef.current?.takeBus(quote.lineId, quote.toStopId);
      });
    },
    [
      hud?.activePlaceId,
      hud?.activeViewId,
      hud?.clock.totalGameMinutes,
      activePlace?.defaultViewId,
      requestTravelWithConfirmation,
    ],
  );

  const handleWorldInteraction = useCallback(
    (event: WorldInteractionEvent): void => {
      if (
        activeTravel !== null ||
        pendingTravelConfirm !== null ||
        activeDrawer !== null ||
        screen !== "playing" ||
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
      if (!hotspot || !simulationRef.current) {
        return;
      }

      audioRef.current?.playCue("cue_hotspot_click", "sfx");
      setDesktopOpen(false);
      setActiveStorylet(null);

      switch (hotspot.target.kind) {
        case "view":
          beginWalkTransition(event.placeId, hotspot.target.viewId);
          break;
        case "focus":
          simulationRef.current.enterFocus(hotspot.target.focusId);
          break;
        case "place":
          beginWalkTransition(hotspot.target.placeId, hotspot.target.viewId);
          break;
      }
    },
    [
      activeTravel,
      pendingTravelConfirm,
      activeDrawer,
      screen,
      beginWalkTransition,
    ],
  );

  const handleStartNewGame = useCallback((): void => {
    audioRef.current?.unlock();
    setObjectives(INITIAL_DAILY_OBJECTIVES);
    setPlayerNeeds(createInitialNeedsState());
    setCompletedStorylets([]);
    setPrologueSeen(false);
    setPrologueIndex(0);
    setActiveDrawer(null);
    setDesktopOpen(false);
    setActiveStorylet(null);
    simulationRef.current?.closeDialogue();
    simulationRef.current?.travelToPlace("place_home", "view_home_bedroom", 0);
    setScreen("playing");
  }, []);

  const handleContinueOrSkipIntro = useCallback((): void => {
    audioRef.current?.unlock();
    const save = loadLocalSaveFromStorage();
    if (save && simulationRef.current) {
      setObjectives(
        save.objectives.length > 0 ? save.objectives : INITIAL_DAILY_OBJECTIVES,
      );
      setPlayerNeeds(save.playerNeeds);
      setCompletedStorylets(save.completedStorylets);
      setPrologueSeen(true);
      setPrologueIndex(null);
      if (hud && save.totalGameMinutes > hud.clock.totalGameMinutes) {
        simulationRef.current.advanceClockMinutes(
          save.totalGameMinutes - hud.clock.totalGameMinutes,
        );
      }
      if (save.activePlaceId) {
        simulationRef.current.travelToPlace(
          save.activePlaceId,
          save.activeViewId ?? undefined,
          0,
        );
      }
    } else {
      setPrologueSeen(true);
      setPrologueIndex(null);
    }
    setActiveDrawer(null);
    setScreen("playing");
  }, [hud]);

  const handleAdvancePrologue = useCallback((): void => {
    audioRef.current?.playCue("cue_hotspot_click", "sfx");
    setPrologueIndex((prev) => {
      if (prev === null) {
        return null;
      }
      if (prev + 1 >= PROLOGUE_BEATS.length) {
        setPrologueSeen(true);
        return null;
      }
      return prev + 1;
    });
  }, []);

  const handleOpenTerminal = useCallback((): void => {
    if (!activeTerminal) {
      return;
    }
    audioRef.current?.setOsSoundScheme(activeTerminal.hardware.osId);
    audioRef.current?.playCue("cue_os_boot", "os_ui");
    setDesktopOpen(true);
    if (activeTerminal.terminalId === "terminal_home_desk") {
      completeObjective("obj_check_pc");
    }
  }, [activeTerminal, completeObjective]);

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
    simulationRef.current?.setClockPaused(false);
    simulationRef.current?.setClockSpeed(speed);
  };

  const handleToggleMute = (): void => {
    setAudioMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  };

  const handleBusVolumeChange = (bus: SpatialAudioBus, value: number): void => {
    const clamped = Math.max(0, Math.min(1, value));
    setBusVolumes((prev) => ({ ...prev, [bus]: clamped }));
    audioRef.current?.setBusVolume(bus, clamped);
  };

  const toggleDrawer = (drawer: HudDrawerKey): void => {
    setActiveDrawer((prev) => (prev === drawer ? null : drawer));
  };

  const places = WORLD_REGISTRY.listPlaces();

  // Physical Proximity Law: Corner Mart shopping is ONLY allowed inside Corner Mart interior
  const insideCornerMart = canAccessFacilityInSpace({
    playerPlaceId: hud?.activePlaceId ?? null,
    playerSpaceId: activeSpace?.spaceId ?? null,
    requiredPlaceId: "place_neighborhood",
    requiredSpaceId: "space_neighborhood_corner_mart",
  });

  const accessibleShops = useMemo(() => {
    if (!hud) return [];
    return hud.activities.shops.filter((shop) =>
      shop.shopId === "shop_corner_mart" ? insideCornerMart : true,
    );
  }, [hud, insideCornerMart]);

  const activeObjective = getActiveObjective(objectives);
  const objectiveProgress = countCompletedObjectives(objectives);
  const activeDialogue = hud?.narrative.activeDialogue ?? null;
  const featuredStorylet = availableStorylets[0] ?? null;
  const currentPrologueBeat =
    prologueIndex !== null ? (PROLOGUE_BEATS[prologueIndex] ?? null) : null;

  const isOverlayDialogueOpen =
    currentPrologueBeat !== null ||
    activeStorylet !== null ||
    activeDialogue !== null;

  const saveSummary = useMemo(() => {
    const save = initialSaveRef.current;
    if (!hasSavedGame || !save) {
      return null;
    }
    const counts = countCompletedObjectives(save.objectives);
    const savedPlace = save.activePlaceId
      ? WORLD_REGISTRY.getPlace(save.activePlaceId)?.displayName
      : null;
    return `Saved game: ${savedPlace ?? "Home"} · ${counts.completed}/${counts.total} goals`;
  }, [hasSavedGame]);

  const shellClassName = [
    "vn-game-root",
    a11yPrefs.highContrastUi ? "vn-game-root--high-contrast" : "",
    a11yPrefs.reducedMotion ? "vn-game-root--reduced-motion" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const examBadge = hud
    ? hud.narrative.exam.studentRank !== null
      ? `Rank #${hud.narrative.exam.studentRank}`
      : `${hud.narrative.exam.nextExamKind === "major" ? "Major" : "Midterm"} ${hud.narrative.exam.daysUntilExam}d`
    : "Midterm 13d";

  const primaryPlaceLabel = activeFocus
    ? activeFocus.label
    : activeView?.viewId === "view_home_bedroom"
      ? "Room 206"
      : (activeView?.label ?? activePlace?.displayName ?? "Room 206");

  const secondaryPlaceLabel = activePlace?.displayName ?? "Cedarway Motel";

  const isStarlightCafeView =
    !activeFocus && activeView?.viewId === "view_starlight_cafe";
  const isMapleBusStopView =
    !activeFocus && activeView?.viewId === "view_neighborhood_bus_stop";
  const isMotelRoomView =
    !activeFocus && activeView?.viewId === "view_home_bedroom";

  const lenaInCafe = useMemo(
    () => visibleRoomNpcs.find((npc) => npc.npcId === "npc_lena") ?? null,
    [visibleRoomNpcs],
  );

  const scenePhase = getTimeOfDayPhase(hud?.clock.hour ?? 19);

  const defaultInnerThought = useMemo(() => {
    if (ambientThought) {
      return ambientThought;
    }
    if (isMotelRoomView) {
      if (hud?.motelLease.status === "overdue") {
        return "Rent is overdue at the front desk. Better pick up a shift soon.";
      }
      if (mutableProps.propsById.prop_motel_kettle?.stateTag === "boiling") {
        return "The kettle hums softly as steam curls toward the timber ceiling.";
      }
      return "Morning mist hangs over the evergreens outside. Quiet start in Room 206.";
    }
    if (activeView?.viewId === "view_school_classroom") {
      return "Chalk dust hangs in the afternoon light. Midterms are sneaking up.";
    }
    if (activeView?.viewId === "view_school_library") {
      return "Quiet stacks, green desk lamps, and an open Orion 4.8 terminal.";
    }
    if (activeView?.viewId === "view_neighborhood_internet_cafe") {
      return "Warm CRT hum, mechanical keys, and a fast 512k DSL booth running Orion OS 6.0.";
    }
    if (insideCornerMart) {
      return "Fluorescent hum, cold drinks, and Sam behind the register.";
    }
    return null;
  }, [
    ambientThought,
    isMotelRoomView,
    hud?.motelLease.status,
    mutableProps.propsById.prop_motel_kettle?.stateTag,
    activeView?.viewId,
    insideCornerMart,
  ]);

  const activeSceneHotspots = useMemo<readonly SceneDotHotspot[]>(() => {
    if (!hud || !activePlace || !activeView) {
      return [];
    }

    if (activeTerminal) {
      const spots: SceneDotHotspot[] = [
        {
          id: "station_terminal",
          label:
            activeTerminal.ownership === "public"
              ? `Use ${activeTerminal.displayName}`
              : "Boot Orion Desk PC",
          leftPct: 48,
          topPct: 47,
          primaryGoal: true,
          onPrimaryClick: handleOpenTerminal,
        },
      ];
      if (activeTerminal.ownership !== "public") {
        spots.push({
          id: "station_home_workbench",
          label: "Open PC Tower Workbench",
          leftPct: 72,
          topPct: 60,
          onPrimaryClick: () => setWorkbenchOpen(true),
        });
        const rawDeskItems = internetWorld.onlineWork.flipInventory.filter(
          (i) => i.status === "on_desk_raw",
        );
        if (rawDeskItems.length > 0) {
          spots.push({
            id: "station_home_restoration_mat",
            label: `Desk Restoration Mat (${rawDeskItems.length} waiting)`,
            leftPct: 24,
            topPct: 62,
            primaryGoal: true,
            onPrimaryClick: () => setRestorationMatOpen(true),
          });
        }
      }
      return spots;
    }

    if (activeFocus) {
      return [];
    }

    const baseMailboxCounts = countUnreadMailboxItems(hallwayMailbox);
    const bankCardInMailboxCount =
      internetWorld.alderBank.cardStatus === "in_mailbox" ? 1 : 0;
    const bidBayInMailboxCount = internetWorld.onlineWork.flipInventory.filter(
      (i) => i.status === "in_mailbox",
    ).length;
    const mailboxCounts = {
      ...baseMailboxCounts,
      uncollectedParcels:
        baseMailboxCounts.uncollectedParcels +
        bankCardInMailboxCount +
        bidBayInMailboxCount,
      totalBadge:
        baseMailboxCounts.totalBadge +
        bankCardInMailboxCount +
        bidBayInMailboxCount,
    };

    // Cedarway Motel Room 206 — dot-pins aligned to our original painted room plate
    if (isMotelRoomView) {
      const lampOn =
        mutableProps.propsById.prop_home_desk_lamp?.stateTag === "on";
      const ceilingOn =
        mutableProps.propsById.prop_home_ceiling_light?.stateTag === "on";
      const blindsClosed =
        mutableProps.propsById.prop_home_blinds?.stateTag === "closed";
      const kettleBoiling =
        mutableProps.propsById.prop_motel_kettle?.stateTag === "boiling";
      const jacketWorn =
        mutableProps.propsById.prop_motel_jacket?.stateTag === "worn";
      const deskRestoreCount = internetWorld.onlineWork.flipInventory.filter(
        (i) => i.status === "on_desk_raw",
      ).length;

      const spots: SceneDotHotspot[] = [
        {
          id: "motel_desk",
          label: "Desk",
          leftPct: 20,
          topPct: 62,
          primaryGoal:
            activeObjective?.id === "obj_check_pc" || deskRestoreCount > 0,
          actions: [
            {
              id: "desk_pc",
              label: "Use Orion Desk PC",
              detail: "Boot computer",
              icon: Monitor,
              active: true,
              onSelect: () => {
                audioRef.current?.playCue("cue_hotspot_click", "sfx");
                simulationRef.current?.enterFocus("focus_home_desk");
                completeObjective("obj_check_pc");
                const homeOs = orionOsByTerminal.terminal_home_desk;
                if (homeOs) {
                  audioRef.current?.setOsSoundScheme(homeOs.osId);
                  audioRef.current?.playCue("cue_os_boot", "os_ui");
                  setDesktopOpen(true);
                }
              },
            },
            {
              id: "desk_workbench",
              label: "Open PC Tower Workbench",
              detail: `${ownedHardwareParts.length} spare part(s)`,
              icon: Wrench,
              onSelect: () => {
                setOpenHotspotId(null);
                setWorkbenchOpen(true);
              },
            },
            {
              id: "desk_restoration_mat",
              label: "Desk Restoration Mat",
              detail:
                deskRestoreCount > 0
                  ? `${deskRestoreCount} BidBay item(s) ready to clean`
                  : "Clean & photo BidBay finds",
              icon: Sparkles,
              active: deskRestoreCount > 0,
              onSelect: () => {
                setOpenHotspotId(null);
                setRestorationMatOpen(true);
              },
            },
            {
              id: "desk_lamp",
              label: lampOn ? "Switch Lamp Off" : "Switch Lamp On",
              icon: Lamp,
              onSelect: () =>
                handleToggleRoomProp("prop_home_desk_lamp", "on", "off"),
            },
            {
              id: "desk_study",
              label: "Study Notes",
              detail: "45 min",
              icon: BookOpen,
              onSelect: () => {
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { stress: 5, focus: -6 }),
                );
                completeObjective("obj_study_or_class");
                simulationRef.current?.performActivity("activity_study_home");
                setAmbientThought(
                  "Highlighted two chapters of history notes under the desk lamp.",
                );
              },
            },
            {
              id: "desk_rent",
              label: "Pay Weekly Rent",
              detail: formatCurrencyCents(hud.motelLease.weeklyRentCents),
              icon: Receipt,
              disabled: hud.cashCents < hud.motelLease.weeklyRentCents,
              onSelect: () => {
                audioRef.current?.playCue("cue_cash_register", "sfx");
                simulationRef.current?.payMotelRent();
              },
            },
          ],
        },
        {
          id: "motel_window",
          label: "Window",
          leftPct: 48,
          topPct: 36,
          actions: [
            {
              id: "window_look",
              label: "Look Outside",
              icon: Eye,
              onSelect: () => {
                audioRef.current?.playCue("cue_hotspot_click", "sfx");
                setOpenHotspotId(null);
                if (materialConfig.enableLivingWindows) {
                  setWindowGazeActive(true);
                }
                setAmbientThought(
                  blindsClosed
                    ? "The cedar slats are drawn across the window—open the blinds to watch the rain and pines outside."
                    : weather.condition === "light_rain"
                      ? "Rain beads on the aluminum motel window while wet autumn pines sway against the Cascade ridge."
                      : "Cool October mist drifts past the motel eaves and across the swaying evergreens outside.",
                );
              },
            },
            {
              id: "window_curtains",
              label: blindsClosed ? "Open Blinds" : "Close Blinds",
              icon: Wind,
              onSelect: () =>
                handleToggleRoomProp("prop_home_blinds", "closed", "open"),
            },
          ],
        },
        {
          id: "motel_wardrobe",
          label: "Wardrobe & Mirror",
          leftPct: 74,
          topPct: 34,
          actions: [
            {
              id: "wardrobe_mirror",
              label: "Change Outfit & Hair",
              detail: "Mirror & closet",
              icon: Sparkles,
              onSelect: () => {
                setOpenHotspotId(null);
                setWardrobeMirrorOpen(true);
              },
            },
            {
              id: "wardrobe_open",
              label: "Open",
              detail: "Room storage",
              icon: Package,
              onSelect: () => setActiveDrawer("bag"),
            },
            {
              id: "wardrobe_inspect",
              label: "Inspect",
              icon: Search,
              onSelect: () => {
                setAmbientThought(
                  "Two plaid flannels, a worn canvas jacket, and spare wire hangers from the motel.",
                );
              },
            },
            {
              id: "wardrobe_jacket",
              label: jacketWorn ? "Hang jacket" : "Take jacket",
              icon: Shirt,
              onSelect: () => {
                handleToggleRoomProp("prop_motel_jacket", "worn", "hung");
                setAmbientThought(
                  jacketWorn
                    ? "Hung the corduroy jacket back inside the wardrobe."
                    : "Pulled on the warm jacket—ready for the autumn chill outside.",
                );
              },
            },
          ],
        },
        {
          id: "motel_kettle",
          label: "Kettle",
          leftPct: 84,
          topPct: 58,
          actions: [
            {
              id: "kettle_boil",
              label: kettleBoiling ? "Turn Kettle Off" : "Boil Water",
              detail: kettleBoiling ? "Steaming" : "Warm up",
              icon: Flame,
              active: kettleBoiling,
              onSelect: () => {
                handleToggleRoomProp("prop_motel_kettle", "boiling", "idle");
                setAmbientThought(
                  kettleBoiling
                    ? "Clicked the electric kettle off."
                    : "The steel kettle begins to hiss atop the mini-fridge, sending warm steam across the room.",
                );
              },
            },
            {
              id: "kettle_tea",
              label: "Brew Hot Tea",
              detail: "15 min · Calm",
              icon: Coffee,
              onSelect: () => {
                setMutableProps((prev) =>
                  updateMutablePropState(prev, "prop_motel_kettle", "boiling"),
                );
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { stress: -14, focus: 8, hunger: 10 }),
                );
                simulationRef.current?.performActivity(
                  "activity_boil_kettle_home",
                );
                setAmbientThought(
                  "Steeped a mug of warm tea. My hands finally thawed out.",
                );
              },
            },
          ],
        },
        {
          id: "motel_bed",
          label: "Bed & Pack",
          leftPct: 26,
          topPct: 86,
          actions: [
            {
              id: "bed_rest",
              label: "Rest on Plaid Quilt",
              detail: "1 hr · Energy",
              icon: BedDouble,
              onSelect: () => {
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { stress: -18, focus: 12 }),
                );
                simulationRef.current?.performActivity("activity_rest_home");
                setAmbientThought(
                  "Caught an hour of quiet rest under the plaid motel quilt.",
                );
              },
            },
            {
              id: "bed_bag",
              label: "Open Backpack & Storage",
              icon: Package,
              onSelect: () => setActiveDrawer("bag"),
            },
          ],
        },
        {
          id: "motel_door",
          label: "Door",
          leftPct: 94,
          topPct: 52,
          primaryGoal: activeObjective?.id === "obj_visit_school",
          actions: (() => {
            const toTransitRoute = estimateWalkRoute({
              fromPlaceId: "place_home",
              fromViewId: "view_home_bedroom",
              toPlaceId: "place_neighborhood",
              toViewId: "view_neighborhood_bus_stop",
              weather: weather.condition,
              totalGameMinutes: hud.clock.totalGameMinutes,
            });
            const toTransitAccess = evaluateDestinationAccess({
              place: WORLD_REGISTRY.getPlace("place_neighborhood"),
              viewId: "view_neighborhood_bus_stop",
              totalGameMinutes: hud.clock.totalGameMinutes,
              travelMinutes: toTransitRoute.travelMinutes,
            });
            const toWalkwayRoute = estimateWalkRoute({
              fromPlaceId: "place_home",
              fromViewId: "view_home_bedroom",
              toPlaceId: "place_home",
              toViewId: "view_home_hallway",
              weather: weather.condition,
              totalGameMinutes: hud.clock.totalGameMinutes,
            });
            return [
              {
                id: "door_outside",
                label: "Walk to Alder Ave. Transit Stop",
                detail: `${toTransitAccess.shortStatus} · ${toTransitRoute.formattedDistance} · ${toTransitRoute.travelMinutes} min walk`,
                icon: DoorOpen,
                active: true,
                onSelect: () => {
                  beginWalkTransition(
                    "place_neighborhood",
                    "view_neighborhood_bus_stop",
                  );
                },
              },
              {
                id: "door_walkway",
                label:
                  mailboxCounts.totalBadge > 0
                    ? `Upper Landing & Mailbox (${mailboxCounts.totalBadge} new)`
                    : "Step Out to Upper Landing & Mailbox",
                detail: `${toWalkwayRoute.formattedDistance} · ${toWalkwayRoute.travelMinutes} min`,
                icon: Mail,
                onSelect: () => {
                  beginWalkTransition("place_home", "view_home_hallway");
                },
              },
              {
                id: "door_rest",
                label: "Rest on Bed",
                detail: "1 hr · Energy",
                icon: BedDouble,
                onSelect: () => {
                  setPlayerNeeds((prev) =>
                    applyNeedsDelta(prev, { stress: -18, focus: 12 }),
                  );
                  simulationRef.current?.performActivity("activity_rest_home");
                },
              },
              {
                id: "door_ceiling",
                label: ceilingOn ? "Ceiling Light Off" : "Ceiling Light On",
                icon: Lamp,
                onSelect: () =>
                  handleToggleRoomProp("prop_home_ceiling_light", "on", "off"),
              },
            ];
          })(),
        },
      ];

      if (featuredStorylet) {
        spots.push({
          id: "motel_storylet",
          label: featuredStorylet.title,
          leftPct: 14,
          topPct: 79,
          primaryGoal: true,
          onPrimaryClick: () => {
            audioRef.current?.playCue("cue_hotspot_click", "sfx");
            setActiveStorylet(featuredStorylet);
          },
        });
      }

      return spots;
    }

    // Alder Ave. Transit Stop & Lantern & Steam Café have bespoke full-stage overlays
    if (isMapleBusStopView || isStarlightCafeView) {
      return [];
    }

    // Generic world views (Cedar Corner Market, Hillside Walk, Alderbrook High, Ridge Library)
    const spots: SceneDotHotspot[] = activeView.hotspots.map((hotspot) => {
      const mapped = HOTSPOT_COORDS[hotspot.hotspotId];
      const leftPct = mapped
        ? mapped.left
        : (hotspot.bounds.x + hotspot.bounds.width / 2) * 100;
      const topPct = mapped
        ? mapped.top
        : (hotspot.bounds.y + hotspot.bounds.height / 2) * 100;
      const isPrimaryGoal =
        (activeObjective?.id === "obj_visit_school" &&
          (hotspot.hotspotId === "hotspot_hallway_to_neighborhood" ||
            hotspot.hotspotId === "hotspot_street_to_bus_stop" ||
            hotspot.hotspotId === "hotspot_bus_stop_to_school")) ||
        (activeObjective?.id === "obj_visit_mart" &&
          hotspot.hotspotId === "hotspot_street_to_corner_mart");

      let displayLabel = hotspot.label;
      if (hotspot.target.kind === "place" || hotspot.target.kind === "view") {
        const destPlaceId =
          hotspot.target.kind === "place"
            ? hotspot.target.placeId
            : activePlace.placeId;
        const destViewId =
          hotspot.target.kind === "place"
            ? hotspot.target.viewId
            : hotspot.target.viewId;
        const route = estimateWalkRoute({
          fromPlaceId: activePlace.placeId,
          fromViewId: activeView.viewId,
          toPlaceId: destPlaceId,
          toViewId: destViewId,
          weather: weather.condition,
          totalGameMinutes: hud.clock.totalGameMinutes,
        });
        const access = evaluateDestinationAccess({
          place: WORLD_REGISTRY.getPlace(destPlaceId),
          viewId: destViewId,
          totalGameMinutes: hud.clock.totalGameMinutes,
          travelMinutes: route.travelMinutes,
        });
        if (route.distanceMeters > 0) {
          displayLabel = access.blocksTravel
            ? `${hotspot.label} · ${access.shortStatus}`
            : `${hotspot.label} · ${access.shortStatus} · ${route.formattedDistance} · ${route.travelMinutes}m`;
        }
      }

      return {
        id: hotspot.hotspotId,
        label: displayLabel,
        leftPct,
        topPct,
        primaryGoal: isPrimaryGoal,
        onPrimaryClick: () =>
          handleWorldInteraction({
            kind: "hotspot_primary",
            placeId: activePlace.placeId,
            viewId: activeView.viewId,
            hotspotId: hotspot.hotspotId,
            targetId: null,
            clientX: 0,
            clientY: 0,
          }),
      };
    });

    if (activeView.viewId === "view_home_hallway") {
      spots.push({
        id: "hallway_mailbox_station",
        label:
          mailboxCounts.totalBadge > 0
            ? `Room 206 Mailbox & Parcels (${mailboxCounts.totalBadge} new)`
            : "Room 206 Mailbox & Parcel Rack",
        leftPct: 48,
        topPct: 50,
        primaryGoal: mailboxCounts.uncollectedParcels > 0,
        onPrimaryClick: () => {
          audioRef.current?.playCue("cue_hotspot_click", "sfx");
          setMailboxOpen(true);
        },
      });
    }

    if (activeView.viewId === "view_neighborhood_street") {
      const byteStatus = getByteAndCircuitShopStatus(hud.clock.totalGameMinutes);
      spots.push({
        id: "street_byte_and_circuit",
        label: byteStatus.isOpen
          ? "Alderbrook Byte & Circuit (PC Shop · Open)"
          : "Alderbrook Byte & Circuit (PC Shop · Closed)",
        leftPct: 54,
        topPct: 44,
        onPrimaryClick: () => {
          audioRef.current?.playCue("cue_hotspot_click", "sfx");
          setByteShopOpen(true);
        },
      });
      spots.push({
        id: "street_alderbank_atm",
        label:
          internetWorld.alderBank.cardStatus === "active" &&
          internetWorld.alderBank.availableBalanceCents > 0
            ? `AlderBank 24h ATM ($${(internetWorld.alderBank.availableBalanceCents / 100).toFixed(2)} ready)`
            : "AlderBank 24h ATM",
        leftPct: 33,
        topPct: 47,
        primaryGoal:
          internetWorld.alderBank.cardStatus === "active" &&
          internetWorld.alderBank.availableBalanceCents >= 2000,
        onPrimaryClick: () => {
          audioRef.current?.playCue("cue_hotspot_click", "sfx");
          setAtmOpen(true);
        },
      });
    }

    if (insideCornerMart) {
      spots.push({
        id: "mart_counter",
        label: "Shelves & Counter",
        leftPct: 30,
        topPct: 52,
        primaryGoal: activeObjective?.id === "obj_buy_or_shift",
        actions: [
          {
            id: "mart_shop",
            label: "Browse Shelves & Snacks",
            icon: ShoppingBag,
            onSelect: () => setActiveDrawer("actions"),
          },
          {
            id: "mart_shifts",
            label: "Part-Time Shifts",
            icon: Receipt,
            onSelect: () => setActiveDrawer("actions"),
          },
        ],
      });
    }

    if (activeView.viewId === "view_school_hallway") {
      spots.push({
        id: "hallway_window",
        label: "Window",
        leftPct: 28,
        topPct: 26,
        actions: [
          {
            id: "hallway_window_look",
            label: "Look Outside",
            icon: Eye,
            onSelect: () => {
              audioRef.current?.playCue("cue_hotspot_click", "sfx");
              setOpenHotspotId(null);
              setWindowGazeActive(true);
              setAmbientThought(
                weather.condition === "light_rain"
                  ? "Rain streaks across the tall hallway clerestory glass above the row of weathered lockers."
                  : "Autumn pines and golden maples sway calmly outside the tall hallway windows.",
              );
            },
          },
        ],
      });
    }

    if (activeView.viewId === "view_school_classroom") {
      spots.push({
        id: "classroom_window",
        label: "Window",
        leftPct: 24,
        topPct: 33,
        actions: [
          {
            id: "classroom_window_look",
            label: "Look Outside",
            icon: Eye,
            onSelect: () => {
              audioRef.current?.playCue("cue_hotspot_click", "sfx");
              setOpenHotspotId(null);
              setWindowGazeActive(true);
              setAmbientThought(
                weather.condition === "light_rain"
                  ? "Rain streaks across the tall wooden sashes while golden hillside maples sway in the wet breeze."
                  : "Crisp October light filters between the brick piers from the swaying hillside trees outside.",
              );
            },
          },
        ],
      });
      spots.push({
        id: "classroom_attend",
        label: "Attend Class / Study",
        leftPct: 76,
        topPct: 40,
        primaryGoal: activeObjective?.id === "obj_study_or_class",
        onPrimaryClick: () => setActiveDrawer("actions"),
      });
    }

    if (activeView.viewId === "view_school_library") {
      spots.push({
        id: "library_window",
        label: "Window",
        leftPct: 68,
        topPct: 34,
        actions: [
          {
            id: "library_window_look",
            label: "Look Outside",
            icon: Eye,
            onSelect: () => {
              audioRef.current?.playCue("cue_hotspot_click", "sfx");
              setOpenHotspotId(null);
              setWindowGazeActive(true);
              setAmbientThought(
                weather.condition === "light_rain"
                  ? "Raindrops gather along the tall walnut window panes overlooking the misty autumn courtyard."
                  : "Autumn leaves drift slowly past the tall library windows while campus pines sway in the mist.",
              );
            },
          },
        ],
      });
    }

    if (featuredStorylet) {
      spots.push({
        id: "scene_storylet",
        label: featuredStorylet.title,
        leftPct: activeView.viewId === "view_school_classroom" ? 54 : 26,
        topPct: activeView.viewId === "view_school_classroom" ? 42 : 30,
        primaryGoal: true,
        onPrimaryClick: () => {
          audioRef.current?.playCue("cue_hotspot_click", "sfx");
          setActiveStorylet(featuredStorylet);
        },
      });
    }

    return spots;
  }, [
    hud,
    activePlace,
    activeView,
    activeTerminal,
    activeFocus,
    isMotelRoomView,
    isMapleBusStopView,
    isStarlightCafeView,
    mutableProps.propsById,
    materialConfig.enableLivingWindows,
    activeObjective?.id,
    weather.condition,
    featuredStorylet,
    insideCornerMart,
    orionOsByTerminal.terminal_home_desk,
    ownedHardwareParts.length,
    hallwayMailbox,
    internetWorld.alderBank,
    internetWorld.onlineWork.flipInventory,
    handleOpenTerminal,
    handleToggleRoomProp,
    handleWorldInteraction,
    beginWalkTransition,
    completeObjective,
  ]);

  const dialogueChoices: readonly VnChoiceItem[] = activeDialogue
    ? [
        ...DIALOGUE_TOPICS.map((topic) => ({
          id: topic.id,
          label: topic.label,
          active: activeDialogue.topicId === topic.id,
          onSelect: () =>
            simulationRef.current?.talkToNpc(activeDialogue.npcId, topic.id),
        })),
        {
          id: "leave",
          label: "Goodbye",
          subtle: true,
          onSelect: () => simulationRef.current?.closeDialogue(),
        },
      ]
    : [];

  const storyletChoices: readonly VnChoiceItem[] = activeStorylet
    ? [
        ...activeStorylet.choices.map((choice) => ({
          id: choice.choiceId,
          label: choice.label,
          active: true,
          onSelect: () => handleStoryletChoice(choice),
        })),
        {
          id: "maybe_later",
          label: "Maybe Later",
          subtle: true,
          onSelect: () => setActiveStorylet(null),
        },
      ]
    : [];

  return (
    <main
      className={shellClassName}
      style={{ fontSize: `${Math.round(a11yPrefs.textScale * 100)}%` }}
    >
      {/* Live Full-Screen Phaser 4.3 2D Layered PBR-Lite & Rapier2D World Stage */}
      <div className="vn-stage-layer">
        <PhaserViewport
          mode={DEFAULT_PRESENTATION_MODE}
          assets={COMBINED_SCENE_ASSETS}
          place={presentationPlace}
          viewId={presentationViewId}
          environment={sceneEnvironment}
          inputBlocked={
            activeTravel !== null ||
            pendingTravelConfirm !== null ||
            (screen === "playing" &&
              (snapshot.isViewLoading ||
                snapshot.renderedViewId !== presentationViewId)) ||
            activeDrawer !== null ||
            isDesktopVisible ||
            isOverlayDialogueOpen ||
            screen !== "playing" ||
            isMotelRoomView ||
            isMapleBusStopView ||
            isStarlightCafeView
          }
          paused={studioOpen}
          onSnapshotChange={setSnapshot}
          onInteraction={handleWorldInteraction}
        />
      </div>

      {/* Explicit Travel Confirmation Dialog (Open/Closed Status First) */}
      {pendingTravelConfirm && hud && activeTravel === null && (
        <TravelConfirmModal
          route={pendingTravelConfirm.route}
          access={pendingTravelConfirm.access}
          cashCents={hud.cashCents}
          weatherLabel={weather.label}
          onCancel={() => {
            audioRef.current?.playCue("cue_hotspot_click", "sfx");
            setPendingTravelConfirm(null);
          }}
          onConfirm={() => {
            const pending = pendingTravelConfirm;
            setPendingTravelConfirm(null);
            startTravelTransition(pending.route, pending.dispatchFn);
          }}
        />
      )}

      {/* Preload-Gated Tiered Travel Loading Screen & Room Fade Veil */}
      {activeTravel && (
        <TravelLoadingOverlay
          route={activeTravel.route}
          phase={activeTravel.phase}
          progress={activeTravel.progress}
          startTotalMinutes={activeTravel.startTotalMinutes}
          weatherCondition={weather.condition}
          weatherLabel={weather.label}
          temperatureC={weather.temperatureC}
          sceneReady={
            activeTravel.dispatched &&
            snapshot.renderedViewId === activeTravel.targetViewId &&
            !snapshot.isViewLoading &&
            activeTravel.portraitsReady
          }
          reducedMotion={a11yPrefs.reducedMotion}
        />
      )}

      {/* Full-Screen Scene Preload Curtain for Continue / New Game / Direct View Switches */}
      {screen === "playing" &&
        activeTravel === null &&
        (snapshot.isViewLoading ||
          snapshot.renderedViewId !== presentationViewId) && (
          <div
            className={`travel-veil travel-overlay--active ${a11yPrefs.reducedMotion ? "travel-overlay--reduced" : ""}`}
            role="status"
            aria-live="polite"
            aria-label={`Loading ${activeView?.label ?? activePlace?.displayName ?? "scene"}`}
          >
            <div className="travel-veil__caption">
              <span className="travel-veil__dest">
                {activeView?.label ?? activePlace?.displayName ?? "Alderbrook"}
              </span>
              <span className="travel-veil__sep" aria-hidden="true">
                ·
              </span>
              <span className="travel-veil__meta">Preparing scene...</span>
            </div>
          </div>
        )}

      {/* Transparent Atmospheric Weather, Dust Motes & Subtle Vignette */}
      <VnAtmosphereOverlay
        viewId={presentationViewId}
        hour={screen === "title" ? 19 : (hud?.clock.hour ?? 8)}
        weather={screen === "title" ? "light_rain" : weather.condition}
        indoor={screen === "title" ? true : (activeSpace?.indoor ?? true)}
      />

      {screen === "title" ? (
        <>
          <VnTitleScreen
            hasSave={hasSavedGame}
            saveSummary={saveSummary}
            errorMessage={snapshot.errorMessage}
            onNewGame={handleStartNewGame}
            onContinue={handleContinueOrSkipIntro}
            onOpenStudio={() => {
              audioRef.current?.unlock();
              setActiveDrawer(null);
              setStudioOpen(true);
            }}
            onOpenSettings={() => {
              audioRef.current?.unlock();
              setActiveDrawer("settings");
            }}
          />

          {activeDrawer === "settings" && (
            <div
              className="vn-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Game Settings"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveDrawer(null);
                }
              }}
            >
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <h2>Settings &amp; Accessibility</h2>
                  <button
                    type="button"
                    className="glass-icon-close"
                    onClick={() => setActiveDrawer(null)}
                    aria-label="Close settings"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </div>
                <div className="vn-modal-section">
                  <h3>Display &amp; Audio</h3>
                  <div className="vn-btn-grid">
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
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Diegetic Editorial Dot-Pin Hotspots & Contextual Action Menus */}
          {hud &&
            activePlace &&
            !windowGazeActive &&
            !isDesktopVisible &&
            !isOverlayDialogueOpen &&
            screen === "playing" &&
            activeSceneHotspots.length > 0 && (
              <SceneContextMenuLayer
                hotspots={activeSceneHotspots}
                openHotspotId={openHotspotId}
                onOpenHotspotChange={setOpenHotspotId}
              />
            )}

          {/* Minimal Floating Window Gaze Controls (Take a Breather, Blinds, Step Back) */}
          {hud &&
            windowGazeActive &&
            activeWindowPortal &&
            !isDesktopVisible &&
            !isOverlayDialogueOpen &&
            screen === "playing" && (
              <div
                className="vn-window-gaze-bar"
                role="toolbar"
                aria-label="Window Gaze Controls"
              >
                <button
                  type="button"
                  className="vn-window-gaze-btn vn-window-gaze-btn--primary"
                  onClick={() => {
                    audioRef.current?.playCue("cue_hotspot_click", "sfx");
                    const outcome = evaluateWindowContemplation({
                      viewId: presentationViewId,
                      minuteOfDay: sceneEnvironment.minuteOfDay,
                      weather: sceneEnvironment.weather,
                    });
                    simulationRef.current?.advanceClockMinutes(
                      outcome.durationMinutes,
                    );
                    setPlayerNeeds((prev) =>
                      applyNeedsDelta(prev, {
                        stress: outcome.stressDelta,
                        focus: outcome.focusDelta,
                      }),
                    );
                    setAmbientThought(outcome.thought);
                  }}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>Take a Breather · 15m</span>
                </button>
                {activeWindowPortal.blindsSupported && (
                  <button
                    type="button"
                    className="vn-window-gaze-btn"
                    onClick={() =>
                      handleToggleRoomProp(
                        "prop_home_blinds",
                        "closed",
                        "open",
                      )
                    }
                  >
                    <Wind size={14} aria-hidden="true" />
                    <span>
                      {mutableProps.propsById.prop_home_blinds?.stateTag ===
                      "closed"
                        ? "Open Blinds"
                        : "Close Blinds"}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  className="vn-window-gaze-btn"
                  onClick={() => {
                    audioRef.current?.playCue("cue_hotspot_click", "sfx");
                    setWindowGazeActive(false);
                  }}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  <span>Step Back</span>
                  <kbd>Esc</kbd>
                </button>
              </div>
            )}

          {/* Alder Ave. Transit Stop Live Timetable & Transit Choices */}
          {hud &&
            isMapleBusStopView &&
            !isDesktopVisible &&
            !isOverlayDialogueOpen &&
            screen === "playing" && (
              <BusStopOverlay
                places={places}
                minuteOfDay={hud.clock.minuteOfDay}
                totalGameMinutes={hud.clock.totalGameMinutes}
                weather={weather.condition}
                busDepartures={busDepartures}
                onWait={(minutes) => {
                  audioRef.current?.playCue("cue_hotspot_click", "sfx");
                  simulationRef.current?.advanceClockMinutes(minutes);
                }}
                onBoardDowntown={(waitMinutes) => {
                  beginBusTransition({
                    toPlaceId: "place_starlight_cafe",
                    toViewId: "view_starlight_cafe",
                    waitMinutes,
                    rideMinutes: 5,
                    lineLabel: "Route 1 — River Bridge",
                    fareCents: 125,
                  });
                }}
                onBoardSchoolBus={(quote) => {
                  beginBusQuoteTransition(quote);
                }}
                onWalkToMotel={() => {
                  beginWalkTransition("place_home", "view_home_bedroom");
                }}
                onWalkToMart={() => {
                  beginWalkTransition(
                    "place_neighborhood",
                    "view_neighborhood_corner_mart",
                  );
                }}
                onEnterHardwareShop={() => {
                  audioRef.current?.playCue("cue_hotspot_click", "sfx");
                  setByteShopOpen(true);
                }}
              />
            )}

          {/* Lantern & Steam Café Canal Window Table with 2.5D Layered Nora Puppet */}
          {hud &&
            isStarlightCafeView &&
            !isDesktopVisible &&
            !currentPrologueBeat &&
            !activeStorylet &&
            screen === "playing" && (
              <StarlightCafeOverlay
                lenaPresent={lenaInCafe !== null}
                lenaDisplayName={
                  studioBundle.characters.find(
                    (c) => c.characterId === "npc_lena",
                  )?.displayName ?? "Nora"
                }
                lenaExpression={
                  activeDialogue?.npcId === "npc_lena"
                    ? activeDialogue.expression
                    : (lenaInCafe?.expression ?? "neutral")
                }
                spokenLine={
                  activeDialogue?.npcId === "npc_lena"
                    ? activeDialogue.text
                    : "The light along the wet cobblestones gets gentler every afternoon. Pull up the chair if you want a cup."
                }
                activeTopicId={
                  activeDialogue?.npcId === "npc_lena"
                    ? activeDialogue.topicId
                    : null
                }
                isTalking={activeDialogue?.npcId === "npc_lena"}
                canWorkShift={true}
                scenePhase={scenePhase}
                enableSpringBones={materialConfig.enableSpringBones}
                reducedMotion={a11yPrefs.reducedMotion}
                studioBundle={studioBundle}
                leaveRouteSummary={(() => {
                  const leaveRoute = estimateWalkRoute({
                    fromPlaceId: "place_starlight_cafe",
                    fromViewId: "view_starlight_cafe",
                    toPlaceId: "place_neighborhood",
                    toViewId: "view_neighborhood_bus_stop",
                    weather: weather.condition,
                    totalGameMinutes: hud.clock.totalGameMinutes,
                  });
                  const leaveAccess = evaluateDestinationAccess({
                    place: WORLD_REGISTRY.getPlace("place_neighborhood"),
                    viewId: "view_neighborhood_bus_stop",
                    totalGameMinutes: hud.clock.totalGameMinutes,
                    travelMinutes: leaveRoute.travelMinutes,
                  });
                  return `${leaveAccess.shortStatus} · ${leaveRoute.formattedDistance} · ${leaveRoute.travelMinutes}m`;
                })()}
                onSelectTopic={(topicId) => {
                  audioRef.current?.playCue("cue_hotspot_click", "sfx");
                  setPlayerNeeds((prev) =>
                    applyNeedsDelta(prev, { social: 8, stress: -5 }),
                  );
                  completeObjective("obj_talk_classmate");
                  simulationRef.current?.talkToNpc("npc_lena", topicId);
                }}
                onOrderSomething={() => setActiveDrawer("actions")}
                onWorkShift={() => {
                  audioRef.current?.playCue("cue_hotspot_click", "sfx");
                  setWorkplaceBoardOpen(true);
                }}
                onLookAround={() =>
                  setAmbientThought(
                    "Trailing ivy sways beside the warm pendant lamps while espresso steam curls from the bar. Beyond the tall mullioned windows, misty brick storefronts line the damp street.",
                  )
                }
                onLeaveCafe={() => {
                  beginWalkTransition(
                    "place_neighborhood",
                    "view_neighborhood_bus_stop",
                  );
                }}
              />
            )}

          {/* Ambient Illustrated Silhouette Townfolk Layer (Daily Alderbrook Atmosphere) */}
          {hud && (
            <AmbientSilhouettesLayer
              silhouettes={hud.narrative.ambientSilhouettes}
              scenePhase={scenePhase}
              hidden={
                isDesktopVisible ||
                Boolean(currentPrologueBeat) ||
                Boolean(activeInteractiveShiftJob) ||
                workplaceBoardOpen ||
                atmOpen ||
                restorationMatOpen ||
                Boolean(activeDialogue)
              }
              onTalkToSilhouette={(silhouetteId, choiceIndex) => {
                audioRef.current?.playCue("cue_hotspot_click", "sfx");
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { social: 5, stress: -3 }),
                );
                simulationRef.current?.interactSilhouetteNpc(
                  silhouetteId,
                  choiceIndex,
                );
              }}
            />
          )}

          {/* View-Filtered 2.5D Character Puppets (Outside Café Window Table) */}
          {hud &&
            !isDesktopVisible &&
            !isStarlightCafeView &&
            visibleRoomNpcs.length > 0 && (
              <div className="vn-characters-layer" aria-label="Characters in room">
                {visibleRoomNpcs.map((npc) => {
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
                        if (currentPrologueBeat) {
                          return;
                        }
                        setActiveStorylet(null);
                        setPlayerNeeds((prev) =>
                          applyNeedsDelta(prev, { social: 8, stress: -4 }),
                        );
                        simulationRef.current?.talkToNpc(npc.npcId, "greeting");
                        if (npc.npcId === "npc_classmate_a") {
                          completeObjective("obj_talk_classmate");
                        }
                      }}
                    >
                      <VnCharacterSprite
                        npcId={npc.npcId}
                        displayName={npc.displayName}
                        expression={
                          isTalking ? activeDialogue.expression : npc.expression
                        }
                        active={isTalking}
                        speaking={isTalking}
                        scenePhase={scenePhase}
                        springBonesEnabled={materialConfig.enableSpringBones}
                        reducedMotion={a11yPrefs.reducedMotion}
                        studioBundle={studioBundle}
                      />
                      <span className="vn-character-plate">
                        <strong>{npc.displayName}</strong>
                        <span>{npc.activityLabel}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

          {/* Editorial Perimeter Top HUD & Bottom Key Hints */}
          {hud && (
            <GameHud
              formattedDay={hud.clock.formattedDay}
              formattedTime={hud.clock.formattedTime}
              weatherCondition={weather.condition}
              weatherLabel={weather.label}
              temperatureC={weather.temperatureC}
              paused={hud.clock.paused}
              speedMultiplier={hud.clock.speedMultiplier}
              primaryPlaceLabel={primaryPlaceLabel}
              secondaryPlaceLabel={secondaryPlaceLabel}
              cashCents={hud.cashCents}
              motelLease={hud.motelLease}
              energy={hud.activities.energy}
              hunger={playerNeeds.hunger}
              stress={playerNeeds.stress}
              moodLabel={semanticMood.label}
              studyEfficiencyPct={Math.round(
                semanticMood.studyEfficiencyMultiplier * 100,
              )}
              examBadge={examBadge}
              activeObjectiveLabel={activeObjective?.label ?? null}
              completedObjectives={objectiveProgress.completed}
              totalObjectives={objectiveProgress.total}
              innerThought={
                !isOverlayDialogueOpen &&
                !isDesktopVisible &&
                !isMapleBusStopView &&
                !isStarlightCafeView
                  ? defaultInnerThought
                  : null
              }
              showBottomHints={
                !isOverlayDialogueOpen &&
                !isDesktopVisible &&
                screen === "playing"
              }
              activeDrawer={activeDrawer}
              onTogglePause={handleTogglePause}
              onSelectSpeed={handleSelectSpeed}
              onToggleDrawer={toggleDrawer}
              onOpenPauseMenu={() => {
                saveImmediately();
                setScreen("paused");
              }}
            />
          )}

          {/* Quiet Floating Notice */}
          {hud?.lastNotice && !isOverlayDialogueOpen && !isDesktopVisible && (
            <div className="vn-toast" role="status">
              {hud.lastNotice}
            </div>
          )}

          {/* Bottom-Left Room Strip */}
          {hud &&
            activePlace &&
            !isOverlayDialogueOpen &&
            !isDesktopVisible && (
              <nav className="vn-room-strip" aria-label="Room navigation">
                {activeFocus ? (
                  <button
                    type="button"
                    className="vn-room-btn vn-room-btn--active"
                    onClick={() => {
                      setDesktopOpen(false);
                      simulationRef.current?.exitFocus();
                    }}
                  >
                    {`← Back to ${activeView?.label ?? activePlace.displayName}`}
                  </button>
                ) : (
                  activePlace.views.map((view) => {
                    const hasNpcHere = npcViewIds.has(view.viewId);
                    const isCurrent = view.viewId === activeView?.viewId;
                    const viewRoute = !isCurrent
                      ? estimateWalkRoute({
                          fromPlaceId: activePlace.placeId,
                          fromViewId: activeView?.viewId,
                          toPlaceId: activePlace.placeId,
                          toViewId: view.viewId,
                          weather: weather.condition,
                          totalGameMinutes: hud.clock.totalGameMinutes,
                        })
                      : null;
                    const viewAccess = viewRoute
                      ? evaluateDestinationAccess({
                          place: activePlace,
                          viewId: view.viewId,
                          totalGameMinutes: hud.clock.totalGameMinutes,
                          travelMinutes: viewRoute.travelMinutes,
                        })
                      : null;
                    const buttonLabel = !viewRoute
                      ? view.label
                      : viewAccess?.blocksTravel
                        ? `${view.label} · ${viewAccess.shortStatus}`
                        : viewRoute.mode === "walk" && viewAccess
                          ? `${view.label} · ${viewAccess.shortStatus} · ${viewRoute.travelMinutes}m`
                          : `${view.label} · ${viewRoute.travelMinutes}m`;
                    return (
                      <button
                        key={view.viewId}
                        type="button"
                        className={
                          isCurrent
                            ? "vn-room-btn vn-room-btn--active"
                            : "vn-room-btn"
                        }
                        title={
                          viewRoute && viewAccess
                            ? `${viewAccess.statusHeadline} · ${viewRoute.routeSummary}`
                            : view.label
                        }
                        onClick={() => {
                          if (!isCurrent) {
                            beginWalkTransition(
                              activePlace.placeId,
                              view.viewId,
                            );
                          }
                        }}
                      >
                        <span>{buttonLabel}</span>
                        {hasNpcHere && (
                          <span
                            className="vn-room-btn__npc"
                            title="Someone is here"
                            aria-label="Character present"
                          />
                        )}
                      </button>
                    );
                  })
                )}
              </nav>
            )}

          {/* Prologue Intro Theatre */}
          {currentPrologueBeat && !isDesktopVisible && (
            <VnDialogueBox
              key={currentPrologueBeat.beatId}
              speakerName={currentPrologueBeat.speaker}
              metaRight={`${currentPrologueBeat.mood} · ${(prologueIndex ?? 0) + 1}/${PROLOGUE_BEATS.length}`}
              text={currentPrologueBeat.text}
              reducedMotion={a11yPrefs.reducedMotion}
              onAdvanceWhenNoChoices={handleAdvancePrologue}
              choices={[
                {
                  id: "next",
                  label:
                    (prologueIndex ?? 0) + 1 >= PROLOGUE_BEATS.length
                      ? "Begin Day 1"
                      : "Continue",
                  active: true,
                  onSelect: handleAdvancePrologue,
                },
                {
                  id: "skip",
                  label: "Skip Intro",
                  subtle: true,
                  onSelect: () => {
                    setPrologueSeen(true);
                    setPrologueIndex(null);
                  },
                },
              ]}
            />
          )}

          {/* Interactive Ink Storylet */}
          {!currentPrologueBeat && activeStorylet && !isDesktopVisible && (
            <VnDialogueBox
              key={activeStorylet.knotId}
              speakerName={activeStorylet.speakerName}
              metaRight={`${activeStorylet.title} · ${weather.label}`}
              text={activeStorylet.text}
              reducedMotion={a11yPrefs.reducedMotion}
              choices={storyletChoices}
            />
          )}

          {/* Active NPC Visual Novel Dialogue (Outside Café Window Table) */}
          {!currentPrologueBeat &&
            !activeStorylet &&
            activeDialogue &&
            !(isStarlightCafeView && activeDialogue.npcId === "npc_lena") &&
            !isDesktopVisible && (
              <VnDialogueBox
                key={`${activeDialogue.npcId}_${activeDialogue.topicId}`}
                speakerName={activeDialogue.speakerName}
                metaRight={`${activeDialogue.expression} · Affinity ${activeDialogue.affinity} · Trust ${activeDialogue.trust}`}
                text={activeDialogue.text}
                portraitSrc={getCharacterPortraitSrc(activeDialogue.npcId)}
                reducedMotion={a11yPrefs.reducedMotion}
                choices={dialogueChoices}
              />
            )}

          {/* Diegetic 2005 Orion OS Desktop Modal (Adapts to Installed CRT / LCD Monitor!) */}
          {isDesktopVisible && hud && activeTerminal && activeTerminalId && (() => {
            const activeOs = orionOsByTerminal[activeTerminalId];
            if (!activeOs) return null;
            const osProfile = getOsProfile(activeOs.osId);
            return (
              <CrtDesktopModal
                modelLabel={`${activeOs.displayName.toUpperCase()} · ${osProfile.displayName.toUpperCase()} · ${activeOs.hardware.monitor.name.toUpperCase()}`}
                isPersonalDesk={activeOs.ownership !== "public"}
                monitorSpec={activeOs.hardware.monitor}
                hddBusy={crtHddBusy}
                onStepAway={() => {
                  if (activeOs.ownership === "public") {
                    // Public library terminal never keeps Pulse sessions open when you step away
                    setPulseRuntime((prev) => signOutPulseTerminal(prev, activeTerminalId));
                  }
                  setCrtHddBusy(false);
                  setDesktopOpen(false);
                }}
              >
                <OrionDesktopShell
                  os={activeOs}
                  onHddActivityChange={setCrtHddBusy}
                  onRetroAmpTrackChange={setRetroAmpTrackId}
                  pulse={pulseRuntime}
                  internetState={internetWorld}
                  mailboxState={hallwayMailbox}
                  emailState={emailState}
                  formattedTime={hud.clock.formattedTime}
                  currentDay={hud.clock.dayNumber}
                  currentGameMinute={hud.clock.totalGameMinutes}
                  playerPlaceId={hud.activePlaceId ?? "place_home"}
                  cashCents={hud.cashCents}
                  weatherLabel={weather.label}
                  temperatureC={weather.temperatureC}
                  onUpdateOs={(updater) =>
                    setOrionOsByTerminal((prev) => ({
                      ...prev,
                      [activeTerminalId]: updater(prev[activeTerminalId]),
                    }))
                  }
                  onExitDesktop={() => {
                    if (activeOs.ownership === "public") {
                      setPulseRuntime((prev) => signOutPulseTerminal(prev, activeTerminalId));
                    }
                    setDesktopOpen(false);
                  }}
                  onOrderHardwareOnline={(
                    seller: CourierSellerKind,
                    part: HardwareCatalogPart,
                    priceCents: number,
                  ) => {
                    if (hud.cashCents < priceCents) return;
                    playOrionSfx("cash", activeOs.soundEnabled);
                    let placedOrderSummary = "";
                    setHallwayMailbox((prev) => {
                      const res = placeOnlineHardwareOrder(prev, {
                        seller,
                        partId: part.partId,
                        priceCents,
                        placedGameMinute: hud.clock.totalGameMinutes,
                      });
                      placedOrderSummary = res.order.etaSummary;
                      return res.state;
                    });
                    simulationRef.current?.adjustCash(
                      -priceCents,
                      `Ordered ${part.displayName} via ${seller === "techmart" ? "TechMart" : "BidBay"} courier.`,
                    );
                    setEmailState((prev) => {
                      const nextSeq = prev.nextEmailSeq + 1;
                      const emailId = `email_order_${nextSeq}`;
                      return {
                        ...prev,
                        nextEmailSeq: nextSeq,
                        selectedEmailId: emailId,
                        messages: [
                          {
                            emailId,
                            folder: "inbox",
                            fromLabel: seller === "techmart" ? "TechMart Direct" : "BidBay Alderbrook",
                            toLabel: "Room 206 Student",
                            subject: `Order Confirmed: ${part.displayName}`,
                            body: `Thank you for your order!\n\nItem: ${part.displayName}\nTotal Paid: $${(priceCents / 100).toFixed(2)}\nEstimated Courier Delivery: ${placedOrderSummary}\nDrop-off: Cedarway Motel Room 206 Upper Landing Mailbox & Parcel Rack.\n\nRemember to shut down your PC before opening the tower to install internal components!`,
                            dayNumber: hud.clock.dayNumber,
                            read: false,
                          },
                          ...prev.messages,
                        ],
                      };
                    });
                  }}
                  onReplyNightBoard={(threadId, choiceId) => {
                    const thread = INITIAL_NIGHTBOARD_THREADS.find(
                      (t) => t.threadId === threadId,
                    );
                    const choice = thread?.replyChoices.find(
                      (c) => c.choiceId === choiceId,
                    );
                    if (!choice) return;
                    setInternetWorld((prev) => {
                      const existing = prev.nightBoardPostsByThread[threadId] ?? [];
                      if (existing.some((p) => p.postId === `user_${choiceId}`)) {
                        return prev;
                      }
                      const userPost = {
                        postId: `user_${choiceId}`,
                        handle: pulseRuntime.account.handle || "room206_senior",
                        roleBadge: "Alderbrook High '05",
                        dateLabel: `Day ${hud.clock.dayNumber} · ${hud.clock.formattedTime}`,
                        body: choice.postBody,
                        signature: "posted from Cedarway Room 206",
                      };
                      const nextPosts = choice.followUpPost
                        ? [...existing, userPost, choice.followUpPost]
                        : [...existing, userPost];
                      return {
                        ...prev,
                        nightBoardPostsByThread: {
                          ...prev.nightBoardPostsByThread,
                          [threadId]: nextPosts,
                        },
                      };
                    });
                  }}
                  onSignMyPlaceGuestbook={(slug, choiceId) => {
                    const profile = MYPLACE_PROFILES.find((p) => p.slug === slug);
                    const choice = profile?.guestbookChoices.find(
                      (c) => c.choiceId === choiceId,
                    );
                    if (!choice) return;
                    setInternetWorld((prev) => {
                      const existing = prev.myPlaceCommentsBySlug[slug] ?? [];
                      if (existing.some((c) => c.commentId === `user_${choiceId}`)) {
                        return prev;
                      }
                      return {
                        ...prev,
                        myPlaceCommentsBySlug: {
                          ...prev.myPlaceCommentsBySlug,
                          [slug]: [
                            {
                              commentId: `user_${choiceId}`,
                              author: pulseRuntime.account.handle || "room206_senior",
                              dateLabel: `Day ${hud.clock.dayNumber}`,
                              text: choice.text,
                            },
                            ...existing,
                          ],
                        },
                      };
                    });
                  }}
                  onCompleteFreelanceGig={(gigId) => {
                    const gig = INITIAL_FREELANCE_GIGS.find((g) => g.gigId === gigId);
                    if (!gig || internetWorld.completedGigIds.includes(gigId)) return;
                    playOrionSfx("cash", activeOs.soundEnabled);
                    setInternetWorld((prev) => ({
                      ...prev,
                      completedGigIds: [...prev.completedGigIds, gigId],
                    }));
                    simulationRef.current?.advanceClockMinutes(35);
                    simulationRef.current?.adjustCash(
                      gig.payCents,
                      `Completed GigBoard brief "${gig.title}" (+$${(gig.payCents / 100).toFixed(2)}).`,
                    );
                  }}
                  onlineWorkHandlers={{
                    onApplyBankCard: (pinCode) => {
                      const res = applyForAlderBankCard({
                        state: internetWorld.alderBank,
                        pinCode,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      if (res.ok) {
                        playOrionSfx("confirm", activeOs.soundEnabled);
                        setInternetWorld((prev) => ({
                          ...prev,
                          alderBank: res.nextState,
                        }));
                        setEmailState((prev) => {
                          const seq = prev.nextEmailSeq + 1;
                          return {
                            ...prev,
                            nextEmailSeq: seq,
                            messages: [
                              {
                                emailId: `email_alderbank_apply_${seq}`,
                                folder: "inbox",
                                fromLabel: "AlderBank Online Services",
                                toLabel: "you@aldernet.local",
                                subject: "Student Debit Card Dispatched by Courier",
                                body: res.message,
                                dayNumber: hud.clock.dayNumber,
                                read: false,
                              },
                              ...prev.messages,
                            ],
                          };
                        });
                      }
                      return { ok: res.ok, message: res.message };
                    },
                    onActivateBankCard: (pinInput) => {
                      const res = activateAlderBankCard({
                        state: internetWorld.alderBank,
                        pinInput,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      if (res.ok) {
                        playOrionSfx("confirm", activeOs.soundEnabled);
                        setInternetWorld((prev) => ({
                          ...prev,
                          alderBank: res.nextState,
                        }));
                      } else {
                        playOrionSfx("error", activeOs.soundEnabled);
                      }
                      return { ok: res.ok, message: res.message };
                    },
                    onSubmitWebCommission: (params) => {
                      const res = evaluateWebCommission({
                        ...params,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok) return res.feedback;
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "webcraft",
                        label: "WebCraft Studio Client Wire",
                        amountCents: res.payoutCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      const bankNote = `Pending AlderBank wire: +$${(res.payoutCents / 100).toFixed(2)} (${bankQueue.etaLabel}).`;
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(30);
                      setEmailState((prev) => {
                        const seq = prev.nextEmailSeq + 1;
                        return {
                          ...prev,
                          nextEmailSeq: seq,
                          messages: [
                            {
                              emailId: `email_webcraft_${seq}`,
                              folder: "inbox",
                              fromLabel: "WebCraft Studio Billing",
                              toLabel: "you@aldernet.local",
                              subject: `Pending Wire: +$${(res.payoutCents / 100).toFixed(2)} to AlderBank`,
                              body: `${res.feedback}\n\n${bankNote}`,
                              dayNumber: hud.clock.dayNumber,
                              read: false,
                            },
                            ...prev.messages,
                          ],
                        };
                      });
                      return `${res.feedback} ${bankNote}`;
                    },
                    onVerifyHelpDeskProcess: (ticketId, quarantinedPids) => {
                      const installedIds = Object.entries(activeOs.installed)
                        .filter(([, installed]) => Boolean(installed))
                        .map(([id]) => id);
                      const res = resolveHelpDeskProcessRepair({
                        ticketId,
                        quarantinedPids,
                        installedSoftwareIds: installedIds,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok) {
                        playOrionSfx("error", activeOs.soundEnabled);
                        return { ok: false, feedback: res.feedback };
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "helpdesk",
                        label: "HelpDesk Remote Malware Cleanup",
                        amountCents: res.payoutCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      const bankNote = `Pending AlderBank wire: +$${(res.payoutCents / 100).toFixed(2)} (${bankQueue.etaLabel}).`;
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(25);
                      return {
                        ok: true,
                        feedback: `${res.feedback} ${bankNote}`,
                      };
                    },
                    onVerifyHelpDeskData: (ticketId, rowFixByRowId) => {
                      const installedIds = Object.entries(activeOs.installed)
                        .filter(([, installed]) => Boolean(installed))
                        .map(([id]) => id);
                      const res = resolveHelpDeskDataAudit({
                        ticketId,
                        rowFixByRowId,
                        installedSoftwareIds: installedIds,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok) {
                        playOrionSfx("error", activeOs.soundEnabled);
                        return { ok: false, feedback: res.feedback };
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "helpdesk",
                        label: "HelpDesk Receipt Ledger Audit",
                        amountCents: res.payoutCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      const bankNote = `Pending AlderBank wire: +$${(res.payoutCents / 100).toFixed(2)} (${bankQueue.etaLabel}).`;
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(20);
                      return {
                        ok: true,
                        feedback: `${res.feedback} ${bankNote}`,
                      };
                    },
                    onWinBidBayAuction: (listing, winningBidCents) => {
                      const chargeRes = chargeAlderBankCard({
                        state: internetWorld.alderBank,
                        amountCents: winningBidCents,
                        label: `BidBay Auction: ${listing.title}`,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      if (!chargeRes.ok) {
                        playOrionSfx("error", activeOs.soundEnabled);
                        return { ok: false, message: chargeRes.message };
                      }
                      const wonRes = recordWonBidBayAuction({
                        listing,
                        winningBidCents,
                        dayNumber: hud.clock.dayNumber,
                        currentGameMinute: hud.clock.totalGameMinutes,
                        state: internetWorld.onlineWork,
                      });
                      if (!wonRes.ok) {
                        return {
                          ok: false,
                          message: wonRes.reason ?? "Could not record auction win.",
                        };
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      setInternetWorld((prev) => ({
                        ...prev,
                        alderBank: chargeRes.nextState,
                        onlineWork: wonRes.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(10);
                      return {
                        ok: true,
                        message: `Won "${listing.title}" for $${(winningBidCents / 100).toFixed(2)}! Courier will deliver to Room 206's Upper Landing Mailbox in ~90m.`,
                      };
                    },
                    onSellBidBayFlip: (flipId) => {
                      const res = sellBidBayFlipItem({
                        flipId,
                        dayNumber: hud.clock.dayNumber,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok) {
                        playOrionSfx("error", activeOs.soundEnabled);
                        return {
                          ok: false,
                          message: res.reason ?? "Could not sell item.",
                        };
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "bidbay",
                        label: `BidBay Sale: ${res.title}`,
                        amountCents: res.proceedsCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      return {
                        ok: true,
                        message: `Sold "${res.title}" for $${(res.proceedsCents / 100).toFixed(2)} (${res.profitCents >= 0 ? "+" : ""}$${(res.profitCents / 100).toFixed(2)} net). Wire pending (${bankQueue.etaLabel}).`,
                      };
                    },
                    onResolveNightBoardMod: (modTicketId, action) => {
                      const res = resolveNightBoardModTicket({
                        modTicketId,
                        action,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok) {
                        playOrionSfx("error", activeOs.soundEnabled);
                        return res.feedback;
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "nightboard",
                        label: "NightBoard Volunteer Mod Stipend",
                        amountCents: res.payoutCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(12);
                      return `${res.feedback} Wire pending (${bankQueue.etaLabel}).`;
                    },
                    onPublishNightBoardReview: (params) => {
                      const res = publishNightBoardReview({
                        ...params,
                        dayNumber: hud.clock.dayNumber,
                        state: internetWorld.onlineWork,
                      });
                      if (!res.ok || !res.review) {
                        return "Review already published.";
                      }
                      playOrionSfx("confirm", activeOs.soundEnabled);
                      const bankQueue = enqueueOnlineWorkPayout({
                        state: internetWorld.alderBank,
                        sourceTrack: "nightboard",
                        label: `NightBoard Zine: ${res.review.title}`,
                        amountCents: res.payoutCents,
                        currentGameMinute: hud.clock.totalGameMinutes,
                      });
                      setInternetWorld((prev) => ({
                        ...prev,
                        onlineWork: res.nextState,
                        alderBank: bankQueue.nextState,
                      }));
                      simulationRef.current?.advanceClockMinutes(25);
                      return `Published "${res.review.title}" (${res.review.ratingStars}/5)! Pending AlderBank wire +$${(res.payoutCents / 100).toFixed(2)} (${bankQueue.etaLabel}).`;
                    },
                  }}
                  onGoldNetBuy={(gramsHundredths) => {
                    const res = buyGoldNetGrams(
                      internetWorld.goldNet,
                      gramsHundredths,
                      hud.clock.dayNumber,
                    );
                    if (hud.cashCents < res.costCents) return;
                    playOrionSfx("cash", activeOs.soundEnabled);
                    setInternetWorld((prev) => ({ ...prev, goldNet: res.next }));
                    simulationRef.current?.adjustCash(
                      -res.costCents,
                      `Bought ${(gramsHundredths / 100).toFixed(2)}g on GoldNet.`,
                    );
                  }}
                  onGoldNetSell={(gramsHundredths) => {
                    const res = sellGoldNetGrams(
                      internetWorld.goldNet,
                      gramsHundredths,
                      hud.clock.dayNumber,
                    );
                    if (res.proceedsCents <= 0) return;
                    playOrionSfx("cash", activeOs.soundEnabled);
                    setInternetWorld((prev) => ({ ...prev, goldNet: res.next }));
                    simulationRef.current?.adjustCash(
                      res.proceedsCents,
                      `Sold ${(gramsHundredths / 100).toFixed(2)}g on GoldNet (+$${(res.proceedsCents / 100).toFixed(2)}).`,
                    );
                  }}
                  onSelectEmail={(emailId) =>
                    setEmailState((prev) => ({
                      ...prev,
                      selectedEmailId: emailId,
                      messages: prev.messages.map((m) =>
                        m.emailId === emailId ? { ...m, read: true } : m,
                      ),
                    }))
                  }
                  onSendEmail={(to, subject, body) =>
                    setEmailState((prev) => {
                      const seq = prev.nextEmailSeq + 1;
                      const emailId = `email_sent_${seq}`;
                      return {
                        ...prev,
                        nextEmailSeq: seq,
                        selectedEmailId: emailId,
                        messages: [
                          {
                            emailId,
                            folder: "sent",
                            fromLabel: to,
                            toLabel: to,
                            subject,
                            body,
                            dayNumber: hud.clock.dayNumber,
                            read: true,
                          },
                          ...prev.messages,
                        ],
                      };
                    })
                  }
                  onPulseRegisterAndSignIn={(handle, displayName) => {
                    playOrionSfx("pulse_online", activeOs.soundEnabled);
                    setPulseRuntime((prev) =>
                      registerAndSignInPulseAccount(
                        prev,
                        activeTerminalId,
                        handle,
                        displayName,
                      ),
                    );
                  }}
                  onPulseSignOut={() =>
                    setPulseRuntime((prev) =>
                      signOutPulseTerminal(prev, activeTerminalId),
                    )
                  }
                  onPulseSetPresence={(presence: Exclude<PulsePresenceStatus, "offline">) =>
                    setPulseRuntime((prev) => ({
                      ...prev,
                      account: { ...prev.account, presence },
                    }))
                  }
                  onPulseSetAwayMessage={(message) =>
                    setPulseRuntime((prev) => ({
                      ...prev,
                      account: { ...prev.account, awayMessage: message },
                    }))
                  }
                  onPulseSelectBuddy={(handle) =>
                    setPulseRuntime((prev) => ({
                      ...prev,
                      activeThreadHandle: handle,
                      threads: {
                        ...prev.threads,
                        [handle]: prev.threads[handle]
                          ? { ...prev.threads[handle], unreadCount: 0 }
                          : prev.threads[handle],
                      },
                    }))
                  }
                  onPulseSendChoice={(handle, choice: PulseChoiceOption) => {
                    playOrionSfx("click", activeOs.soundEnabled);
                    setPulseRuntime((prev) => {
                      const res = sendAuthoredPulseChoice(
                        prev,
                        handle,
                        choice,
                        hud.clock.totalGameMinutes,
                        hud.activePlaceId ?? "place_home",
                      );
                      return res.state;
                    });
                  }}
                  onPulseAddBuddy={(handle) => {
                    let result = { ok: false, message: "Unable to add buddy." };
                    setPulseRuntime((prev) => {
                      const res = addPulseBuddyByHandle(prev, handle);
                      result = { ok: res.ok, message: res.message };
                      return res.state;
                    });
                    if (result.ok) {
                      playOrionSfx("pulse_online", activeOs.soundEnabled);
                    }
                    return result;
                  }}
                  onPulsePostRoomChoice={(roomId, choiceId) => {
                    playOrionSfx("pulse_msg", activeOs.soundEnabled);
                    setPulseRuntime((prev) =>
                      postPulseRoomChoice(
                        prev,
                        roomId,
                        choiceId,
                        hud.clock.totalGameMinutes,
                      ),
                    );
                  }}
                  onDismissPulseToast={() =>
                    setPulseRuntime((prev) => ({ ...prev, lastNotification: null }))
                  }
                />
              </CrtDesktopModal>
            );
          })()}

          {/* Pause Overlay */}
          {screen === "paused" && (
            <div
              className="vn-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Pause Menu"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setScreen("playing");
                }
              }}
            >
              <div className="vn-modal-card vn-modal-card--compact">
                <div className="vn-modal-head">
                  <div>
                    <span className="vn-modal-eyebrow">Alderbrook · 2005</span>
                    <h2>Paused</h2>
                  </div>
                  <button
                    type="button"
                    className="glass-icon-close"
                    onClick={() => setScreen("playing")}
                    aria-label="Resume game"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </div>
                <div className="vn-pause-actions">
                  <button
                    type="button"
                    className="vn-action-btn vn-action-btn--active"
                    onClick={() => setScreen("playing")}
                  >
                    <strong>Resume Game</strong>
                    <span>Return to {activePlace?.displayName ?? "Bedroom"}</span>
                  </button>
                  <button
                    type="button"
                    className="vn-action-btn"
                    onClick={() => {
                      setScreen("playing");
                      setActiveDrawer("settings");
                    }}
                  >
                    <strong>Settings &amp; Audio</strong>
                    <span>Visuals, accessibility, motion, and volume</span>
                  </button>
                  <button
                    type="button"
                    className="vn-action-btn"
                    onClick={handleStartNewGame}
                  >
                    <strong>Restart Day 1</strong>
                    <span>Replay opening prologue and reset goals</span>
                  </button>
                  <button
                    type="button"
                    className="vn-action-btn"
                    onClick={() => {
                      saveImmediately();
                      setActiveDrawer(null);
                      setDesktopOpen(false);
                      setActiveStorylet(null);
                      setScreen("title");
                    }}
                  >
                    <strong>Save &amp; Title Screen</strong>
                    <span>Progress is saved locally in your browser</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Journal Drawer */}
          {activeDrawer === "journal" && hud && (
            <div
              className="vn-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Daily Journal"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveDrawer(null);
                }
              }}
            >
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <div>
                    <span className="vn-modal-eyebrow">
                      {`${hud.clock.formattedDay} · ${objectiveProgress.completed}/${objectiveProgress.total} Complete`}
                    </span>
                    <h2>Senior Year Journal</h2>
                  </div>
                  <button
                    type="button"
                    className="glass-icon-close"
                    onClick={() => setActiveDrawer(null)}
                    aria-label="Close journal"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </div>

                <div className="vn-journal-progress">
                  <div className="vn-journal-progress__bar">
                    <div
                      className="vn-journal-progress__fill"
                      style={{
                        width: `${
                          objectiveProgress.total > 0
                            ? Math.round(
                                (objectiveProgress.completed /
                                  objectiveProgress.total) *
                                  100,
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="vn-modal-section">
                  <h3>Day 1 Checklist</h3>
                  <ul className="vn-journal-list">
                    {objectives.map((obj) => (
                      <li
                        key={obj.id}
                        className={
                          obj.done
                            ? "vn-journal-item vn-journal-item--done"
                            : "vn-journal-item"
                        }
                      >
                        <span className="vn-journal-check" aria-hidden="true">
                          {obj.done ? "✓" : "○"}
                        </span>
                        <div>
                          <strong>{obj.label}</strong>
                          <p>{obj.hint}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="vn-modal-section">
                  <h3>{`${hud.motelLease.motelName} · ${hud.motelLease.roomLabel} Lease`}</h3>
                  <div className="vn-journal-stats">
                    <span>{`Weekly Rate: ${formatCurrencyCents(hud.motelLease.weeklyRentCents)}`}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {`Status: ${
                        hud.motelLease.status === "overdue"
                          ? "Overdue"
                          : hud.motelLease.status === "due_soon"
                            ? `Due in ${Math.max(0, hud.motelLease.daysUntilDue)}d`
                            : `Paid · Next Due Day ${hud.motelLease.nextDueDay}`
                      }`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{`Weeks Paid: ${hud.motelLease.weeksPaidCount}`}</span>
                  </div>
                  {activePlace?.placeId === "place_home" ? (
                    <button
                      type="button"
                      className="vn-action-btn vn-action-btn--active"
                      disabled={hud.cashCents < hud.motelLease.weeklyRentCents}
                      onClick={() => {
                        audioRef.current?.playCue("cue_cash_register", "sfx");
                        simulationRef.current?.payMotelRent();
                      }}
                    >
                      <strong>
                        {`Pay Weekly Rent (${formatCurrencyCents(hud.motelLease.weeklyRentCents)})`}
                      </strong>
                      <span>
                        {hud.cashCents >= hud.motelLease.weeklyRentCents
                          ? "Settle lease envelope for another 7 days"
                          : `Need ${formatCurrencyCents(hud.motelLease.weeklyRentCents - hud.cashCents)} more from shifts`}
                      </span>
                    </button>
                  ) : (
                    <p className="vn-modal-note">
                      {`Return to ${hud.motelLease.motelName} ${hud.motelLease.roomLabel} to settle your weekly rent envelope.`}
                    </p>
                  )}
                </div>

                <div className="vn-modal-section">
                  <h3>Academic &amp; Wellbeing</h3>
                  <div className="vn-needs-grid">
                    <div className="vn-need-meter">
                      <div className="vn-need-meter__row">
                        <span>Energy</span>
                        <strong>{`${Math.round(hud.activities.energy)}%`}</strong>
                      </div>
                      <div className="vn-need-meter__track">
                        <div
                          className="vn-need-meter__fill vn-need-meter__fill--sage"
                          style={{
                            width: `${Math.max(0, Math.min(100, Math.round(hud.activities.energy)))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="vn-need-meter">
                      <div className="vn-need-meter__row">
                        <span>Satiety</span>
                        <strong>{`${Math.round(playerNeeds.hunger)}%`}</strong>
                      </div>
                      <div className="vn-need-meter__track">
                        <div
                          className="vn-need-meter__fill vn-need-meter__fill--amber"
                          style={{
                            width: `${Math.max(0, Math.min(100, Math.round(playerNeeds.hunger)))}%`,
                          }}
                        />
                      </div>
                    </div>
                    <div className="vn-need-meter">
                      <div className="vn-need-meter__row">
                        <span>Stress</span>
                        <strong>{`${Math.round(playerNeeds.stress)}%`}</strong>
                      </div>
                      <div className="vn-need-meter__track">
                        <div
                          className="vn-need-meter__fill vn-need-meter__fill--danger"
                          style={{
                            width: `${Math.max(0, Math.min(100, Math.round(playerNeeds.stress)))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="vn-journal-stats">
                    <span>{`Exam: ${examBadge}`}</span>
                    <span aria-hidden="true">·</span>
                    <span>{`Mood: ${semanticMood.label}`}</span>
                    <span aria-hidden="true">·</span>
                    <span>{`Study Efficiency: ${Math.round(semanticMood.studyEfficiencyMultiplier * 100)}%`}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Character Profile */}
          {activeDrawer === "character" && hud && (
            <div
              className="vn-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Character Creator"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveDrawer(null);
                }
              }}
            >
              <div className="vn-modal-card vn-modal-card--wide">
                <CharacterCreatorPanel
                  initialDraft={{
                    displayName: hud.protagonist.displayName,
                    allocatedAttributes: hud.protagonist.baseAttributes,
                    traitIds: hud.protagonist.traitIds,
                    perkIds: hud.protagonist.perkIds,
                    appearance: hud.protagonist.appearance,
                    protagonistPresetId:
                      studioBundle.characters.find(
                        (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
                      )?.protagonistPresetId ??
                      hud.protagonist.protagonistPresetId ??
                      "protagonist_masc",
                    visualDna: studioBundle.characters.find(
                      (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
                    )?.visualDna,
                    modularWardrobe: studioBundle.characters.find(
                      (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
                    )?.activeWardrobe,
                    defaultPose: studioBundle.characters.find(
                      (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
                    )?.defaultPose,
                  }}
                  studioBundle={studioBundle}
                  onApplyDraft={(draft) => {
                    simulationRef.current?.applyCharacterDraft(draft);
                    const nextBundle: GameStudioBundle = {
                      ...studioBundle,
                      updatedAtIso: new Date().toISOString(),
                      characters: studioBundle.characters.map((ch) => {
                        if (ch.characterId !== PROTAGONIST_CHARACTER_ID) {
                          return ch;
                        }
                        const withPreset = draft.protagonistPresetId
                          ? applyProtagonistPreset(ch, draft.protagonistPresetId)
                          : ch;
                        return {
                          ...withPreset,
                          displayName:
                            draft.displayName.trim() || withPreset.displayName,
                          activeWardrobe:
                            draft.modularWardrobe ?? withPreset.activeWardrobe,
                          defaultPose:
                            draft.defaultPose ?? withPreset.defaultPose,
                        };
                      }),
                    };
                    persistStudioBundleToStorage(nextBundle);
                    setStudioBundle(nextBundle);
                    setActiveDrawer(null);
                  }}
                  onClose={() => setActiveDrawer(null)}
                />
              </div>
            </div>
          )}

          {/* Interactive Illustrated Alderbrook Town Map */}
          {activeDrawer === "map" && hud && (
            <TownMapModal
              places={places}
              activePlaceId={hud.activePlaceId}
              activeViewId={hud.activeViewId}
              totalGameMinutes={hud.clock.totalGameMinutes}
              formattedTime={hud.clock.formattedTime}
              weather={weather.condition}
              weatherLabel={weather.label}
              busDepartures={busDepartures}
              onTravel={(placeId, viewId) => {
                beginWalkTransition(placeId, viewId);
              }}
              onTakeBus={(quote) => {
                beginBusQuoteTransition(quote);
              }}
              onClose={() => setActiveDrawer(null)}
            />
          )}

          {/* Local Actions & Proximity Shop */}
          {activeDrawer === "actions" && hud && activePlace && (
            <div
              className="vn-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-label="Local Actions"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveDrawer(null);
                }
              }}
            >
              <div className="vn-modal-card">
                <div className="vn-modal-head">
                  <div>
                    <span className="vn-modal-eyebrow">{activePlace.displayName}</span>
                    <h2>{`${activeView?.label ?? activePlace.displayName} · Local Actions`}</h2>
                  </div>
                  <button
                    type="button"
                    className="glass-icon-close"
                    onClick={() => setActiveDrawer(null)}
                    aria-label="Close local actions"
                  >
                    <X size={16} strokeWidth={1.8} />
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
                            if (
                              activity.activityId.includes("rest") ||
                              activity.activityId.includes("sleep")
                            ) {
                              setPlayerNeeds((prev) =>
                                applyNeedsDelta(prev, { stress: -18, focus: 12 }),
                              );
                            } else if (
                              activity.activityId.includes("study") ||
                              activity.activityId.includes("class")
                            ) {
                              setPlayerNeeds((prev) =>
                                applyNeedsDelta(prev, { stress: 6, focus: -8 }),
                              );
                              completeObjective("obj_study_or_class");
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

                {activePlace.placeId === "place_home" &&
                  activeView?.viewId === "view_home_bedroom" && (
                    <div className="vn-modal-section">
                      <h3>Room Lighting &amp; Fixtures</h3>
                      <div className="vn-btn-grid">
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_bedroom_door
                              ?.stateTag === "open"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_bedroom_door",
                              "open",
                              "closed",
                            )
                          }
                        >
                          <strong>Room 206 Door</strong>
                          <span>
                            {mutableProps.propsById.prop_home_bedroom_door
                              ?.stateTag === "open"
                              ? "Cracked · Motel Walkway"
                              : "Deadbolted"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_desk_lamp
                              ?.stateTag === "on"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_desk_lamp",
                              "on",
                              "off",
                            )
                          }
                        >
                          <strong>Architect Desk Lamp</strong>
                          <span>
                            {mutableProps.propsById.prop_home_desk_lamp
                              ?.stateTag === "on"
                              ? "Lit · Warm Pool"
                              : "Switched Off"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_ceiling_light
                              ?.stateTag === "on"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_ceiling_light",
                              "on",
                              "off",
                            )
                          }
                        >
                          <strong>Ceiling Dome Light</strong>
                          <span>
                            {mutableProps.propsById.prop_home_ceiling_light
                              ?.stateTag === "on"
                              ? "On · Full Room"
                              : "Switched Off"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_blinds
                              ?.stateTag === "closed"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_blinds",
                              "closed",
                              "open",
                            )
                          }
                        >
                          <strong>Venetian Window Blinds</strong>
                          <span>
                            {mutableProps.propsById.prop_home_blinds
                              ?.stateTag === "closed"
                              ? "Closed · Daylight Dimmed"
                              : "Open · Natural Sun/Moon"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="vn-action-btn"
                          onClick={() => {
                            setActiveDrawer(null);
                            setWardrobeMirrorOpen(true);
                          }}
                        >
                          <strong>Wardrobe &amp; Mirror</strong>
                          <span>Change Hair &amp; Outfit</span>
                        </button>
                      </div>
                    </div>
                  )}

                {activePlace.placeId === "place_home" &&
                  activeView?.viewId === "view_home_hallway" && (
                    <div className="vn-modal-section">
                      <h3>Motel Walkway Lighting &amp; Door</h3>
                      <div className="vn-btn-grid">
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_front_door
                              ?.stateTag === "open"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_front_door",
                              "open",
                              "closed",
                            )
                          }
                        >
                          <strong>Stairwell Gate</strong>
                          <span>
                            {mutableProps.propsById.prop_home_front_door
                              ?.stateTag === "open"
                              ? "Open · Courtyard View"
                              : "Latched"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={
                            mutableProps.propsById.prop_home_hallway_light
                              ?.stateTag === "on"
                              ? "vn-action-btn vn-action-btn--active"
                              : "vn-action-btn"
                          }
                          onClick={() =>
                            handleToggleRoomProp(
                              "prop_home_hallway_light",
                              "on",
                              "off",
                            )
                          }
                        >
                          <strong>Walkway Bulkhead Lights</strong>
                          <span>
                            {mutableProps.propsById.prop_home_hallway_light
                              ?.stateTag === "on"
                              ? "On · Warm Overhead"
                              : "Switched Off"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="vn-action-btn"
                          onClick={() => {
                            setActiveDrawer(null);
                            setMailboxOpen(true);
                          }}
                        >
                          <strong>Room 206 Mailbox &amp; Parcels</strong>
                          <span>
                            {countUnreadMailboxItems(hallwayMailbox).totalBadge > 0
                              ? `${countUnreadMailboxItems(hallwayMailbox).totalBadge} waiting`
                              : "Check letters & deliveries"}
                          </span>
                        </button>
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
                              completeObjective("obj_buy_or_shift");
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
                  activePlace.placeId === "place_neighborhood" && (
                    <p className="vn-modal-note">
                      Step inside the Corner Mart to browse shelves or buy items.
                    </p>
                  )
                )}

                {hud.activities.employment.length > 0 && (
                  <div className="vn-modal-section">
                    <h3>Part-Time Employment &amp; Weekly Rota</h3>
                    <div className="vn-btn-grid">
                      {hud.activities.employment
                        .filter((emp) => emp.placeId === activePlace.placeId)
                        .map((emp) => (
                          <button
                            key={emp.jobId}
                            type="button"
                            className="vn-action-btn"
                            onClick={() => {
                              audioRef.current?.playCue("cue_hotspot_click", "sfx");
                              setActiveDrawer(null);
                              setWorkplaceBoardOpen(true);
                            }}
                          >
                            <strong>
                              {emp.hired
                                ? `${emp.workplaceName} · Tier ${emp.tier} ${emp.tierTitle}`
                                : `Apply: ${emp.roleTitle}`}
                            </strong>
                            <span>{emp.statusNote}</span>
                          </button>
                        ))}
                      <button
                        type="button"
                        className="vn-action-btn"
                        onClick={() => {
                          audioRef.current?.playCue("cue_hotspot_click", "sfx");
                          setActiveDrawer(null);
                          setWorkplaceBoardOpen(true);
                        }}
                      >
                        <strong>Open Part-Time Rota &amp; Timecard</strong>
                        <span>Check schedules, Boss Rep, Exam Passes &amp; pay</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tactile Open Backpack & Nearby Physical Storage */}
          {activeDrawer === "bag" && hud && activePlace && (
            <OpenBackpackModal
              inventory={hud.inventory}
              activePlaceDisplayName={activePlace.displayName}
              activeViewLabel={activeView?.label ?? null}
              cashCents={hud.cashCents}
              inTransitParcelCount={hud.activities.inTransitParcelCount}
              nextParcelEtaMinutes={hud.activities.nextParcelEtaMinutes}
              onUseItem={(instanceId) => {
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, {
                    hunger: 28,
                    stress: -6,
                  }),
                );
                simulationRef.current?.disposeItem(instanceId, "consumed");
              }}
              onStoreItem={(instanceId, containerId) => {
                simulationRef.current?.moveItem(instanceId, {
                  kind: "container",
                  containerId,
                });
              }}
              onDropItem={(instanceId) => {
                simulationRef.current?.moveItem(instanceId, {
                  kind: "place",
                  placeId: activePlace.placeId,
                  viewId: hud.activeViewId ?? activePlace.defaultViewId,
                });
              }}
              onTakeItem={(instanceId) => {
                simulationRef.current?.moveItem(instanceId, {
                  kind: "container",
                  containerId: PLAYER_BACKPACK_CONTAINER_ID,
                });
              }}
              onClose={() => setActiveDrawer(null)}
            />
          )}

          {/* Settings — right-docked translucent drawer so live scene updates stay visible */}
          {activeDrawer === "settings" && (
            <div
              className="vn-modal-backdrop vn-modal-backdrop--side"
              role="dialog"
              aria-modal="true"
              aria-label="Game Settings"
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  setActiveDrawer(null);
                }
              }}
            >
              <div className="vn-modal-card vn-modal-card--settings">
                <div className="vn-modal-head">
                  <div>
                    <span className="vn-modal-eyebrow">Live Stage &amp; Preferences</span>
                    <h2>Settings &amp; Visuals</h2>
                  </div>
                  <button
                    type="button"
                    className="glass-icon-close"
                    onClick={() => setActiveDrawer(null)}
                    aria-label="Close settings"
                  >
                    <X size={16} strokeWidth={1.8} />
                  </button>
                </div>

                <GraphicsSettingsPanel
                  materialConfig={materialConfig}
                  onChangeMaterial={setMaterialConfig}
                  stagePreview={stagePreview}
                  onChangePreview={setStagePreview}
                />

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
                      <strong>Performance Saver</strong>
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
                  <h3>Soundtrack &amp; Mixer</h3>
                  {nowPlaying && (
                    <div className="vn-now-playing">
                      <div>
                        <strong className="vn-now-playing__title">
                          {nowPlaying.title}
                        </strong>
                        <span className="vn-now-playing__mood">
                          {nowPlaying.mood}
                        </span>
                      </div>
                      <span className="vn-now-playing__mood">
                        {audioMuted ? "Muted" : "Playing"}
                      </span>
                    </div>
                  )}
                  <div className="vn-audio-mixer">
                    {(
                      [
                        { bus: "master", label: "Master" },
                        { bus: "music", label: "Music" },
                        { bus: "ambience", label: "Ambience" },
                        { bus: "sfx", label: "SFX" },
                        { bus: "os_ui", label: "Orion OS" },
                      ] as const
                    ).map(({ bus, label }) => {
                      const pct = Math.round(busVolumes[bus] * 100);
                      return (
                        <label key={bus} className="vn-audio-slider-row">
                          <span>{label}</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={pct}
                            disabled={audioMuted && bus !== "master"}
                            onChange={(event) =>
                              handleBusVolumeChange(
                                bus,
                                Number(event.target.value) / 100,
                              )
                            }
                          />
                          <output>{`${pct}%`}</output>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="vn-modal-section">
                  <h3>Text Scale</h3>
                  <div className="hud-speed">
                    {TEXT_SCALE_OPTIONS.map((scale) => (
                      <button
                        key={scale}
                        type="button"
                        className={
                          a11yPrefs.textScale === scale
                            ? "hud-speed__btn hud-speed__btn--active"
                            : "hud-speed__btn"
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
                  <h3>Admin &amp; Content Authoring</h3>
                  <div className="vn-btn-grid">
                    <button
                      type="button"
                      className="vn-action-btn"
                      onClick={() => {
                        setActiveDrawer(null);
                        setStudioOpen(true);
                      }}
                    >
                      <strong>Open Game Studio</strong>
                      <span>Characters, Body Types, Wardrobe &amp; Physics</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Physical Room 206 Wardrobe Styling Mirror */}
          {wardrobeMirrorOpen &&
            activePlace?.placeId === "place_home" &&
            activeView?.viewId === "view_home_bedroom" && (() => {
              const protagonistLiving = studioBundle.characters.find(
                (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
              );
              if (!protagonistLiving) return null;
              return (
                <WardrobeMirrorModal
                  bundle={studioBundle}
                  protagonist={protagonistLiving}
                  onSaveWardrobe={(nextWardrobe, nextHairColorHex) => {
                    const nextBundle: GameStudioBundle = {
                      ...studioBundle,
                      updatedAtIso: new Date().toISOString(),
                      characters: studioBundle.characters.map((ch) =>
                        ch.characterId === PROTAGONIST_CHARACTER_ID
                          ? {
                              ...ch,
                              visualDna: ch.identityLocked
                                ? ch.visualDna
                                : {
                                    ...ch.visualDna,
                                    hairColorHex: nextHairColorHex,
                                  },
                              activeWardrobe: nextWardrobe,
                            }
                          : ch,
                      ),
                    };
                    persistStudioBundleToStorage(nextBundle);
                    setStudioBundle(nextBundle);
                    setWardrobeMirrorOpen(false);
                    setAmbientThought(
                      "Adjusted my collar and outfit in the motel closet mirror.",
                    );
                  }}
                  onClose={() => setWardrobeMirrorOpen(false)}
                />
              );
            })()}

          {/* Physical Room 206 PC Tower Hardware Workbench (Proximity-Gated to Home Room) */}
          {workbenchOpen && activePlace?.placeId === "place_home" && hud && (
            <HardwareWorkbenchModal
              hardware={orionOsByTerminal.terminal_home_desk.hardware}
              powerState={orionOsByTerminal.terminal_home_desk.power}
              ownedParts={ownedHardwareParts}
              onPowerOffPc={() => {
                setOrionOsByTerminal((prev) => ({
                  ...prev,
                  terminal_home_desk: {
                    ...prev.terminal_home_desk,
                    power: "off",
                    networkConnected: false,
                  },
                }));
              }}
              onInstallPart={(ownedId, replaceRamSlotIndex) => {
                const owned = ownedHardwareParts.find((p) => p.ownedId === ownedId);
                if (!owned) {
                  return { ok: false, message: "Part not found in inventory." };
                }
                const homeOs = orionOsByTerminal.terminal_home_desk;
                const result = installHardwarePartIntoPc(
                  homeOs.hardware,
                  owned.partId,
                  homeOs.power === "off" ? "off" : "on",
                  replaceRamSlotIndex,
                );
                if (!result.ok) {
                  playOrionSfx("error", homeOs.soundEnabled);
                  return { ok: false, message: result.reason };
                }
                playOrionSfx("cd_spin", homeOs.soundEnabled);
                setOrionOsByTerminal((prev) => ({
                  ...prev,
                  terminal_home_desk: {
                    ...prev.terminal_home_desk,
                    hardware: result.hardware,
                  },
                }));
                setOwnedHardwareParts((prev) => {
                  const withoutInstalled = prev.filter((p) => p.ownedId !== ownedId);
                  if (result.returnedPartId) {
                    ownedPartSeqRef.current += 1;
                    return [
                      ...withoutInstalled,
                      {
                        ownedId: `owned_ret_${ownedPartSeqRef.current}`,
                        partId: result.returnedPartId,
                        acquiredDay: hud.clock.dayNumber,
                        source: "removed_from_pc",
                      },
                    ];
                  }
                  return withoutInstalled;
                });
                return { ok: true, message: result.summary };
              }}
              onEjectDisc={() => {
                const homeOs = orionOsByTerminal.terminal_home_desk;
                const res = ejectInsertedDiscFromPc(homeOs.hardware);
                if (!res.ejectedPartId) return;
                setOrionOsByTerminal((prev) => ({
                  ...prev,
                  terminal_home_desk: {
                    ...prev.terminal_home_desk,
                    hardware: res.hardware,
                  },
                }));
                ownedPartSeqRef.current += 1;
                setOwnedHardwareParts((prev) => [
                  ...prev,
                  {
                    ownedId: `owned_eject_${ownedPartSeqRef.current}`,
                    partId: res.ejectedPartId!,
                    acquiredDay: hud.clock.dayNumber,
                    source: "removed_from_pc",
                  },
                ]);
              }}
              onBootPc={() => {
                setOrionOsByTerminal((prev) => ({
                  ...prev,
                  terminal_home_desk: {
                    ...prev.terminal_home_desk,
                    power: "on",
                  },
                }));
                simulationRef.current?.enterFocus("focus_home_desk");
                setDesktopOpen(true);
              }}
              onClose={() => setWorkbenchOpen(false)}
            />
          )}

          {/* Physical Cedarway Motel Upper Landing Mailbox & Parcel Rack (Proximity-Gated to Hallway) */}
          {mailboxOpen &&
            activePlace?.placeId === "place_home" &&
            activeView?.viewId === "view_home_hallway" &&
            hud && (
              <HallwayMailboxModal
                mailbox={hallwayMailbox}
                alderBank={internetWorld.alderBank}
                bidBayParcels={internetWorld.onlineWork.flipInventory}
                onCollectParcel={(parcelId) => {
                  const res = collectParcelFromMailbox(hallwayMailbox, parcelId);
                  setHallwayMailbox(res.state);
                  if (res.collectedParcel) {
                    ownedPartSeqRef.current += 1;
                    setOwnedHardwareParts((prev) => [
                      ...prev,
                      {
                        ownedId: `owned_parcel_${ownedPartSeqRef.current}`,
                        partId: res.collectedParcel!.partId,
                        acquiredDay: hud.clock.dayNumber,
                        source: "techmart_parcel",
                      },
                    ]);
                  }
                }}
                onCollectBankCard={() => {
                  const res = collectAlderBankCardFromMailbox(internetWorld.alderBank);
                  if (res.ok) {
                    playOrionSfx("confirm", true);
                    setInternetWorld((prev) => ({
                      ...prev,
                      alderBank: res.nextState,
                    }));
                    setAmbientThought(
                      "Picked up your sealed AlderBank Debit Card! Activate it at alderbank.local on your desk PC.",
                    );
                  }
                }}
                onCollectBidBayParcel={(flipId) => {
                  const res = collectBidBayParcelFromMailbox(
                    internetWorld.onlineWork,
                    flipId,
                  );
                  if (res.ok && res.item) {
                    playOrionSfx("confirm", true);
                    setInternetWorld((prev) => ({
                      ...prev,
                      onlineWork: res.nextState,
                    }));
                    setAmbientThought(
                      `Carried "${res.item.title}" up to Room 206! Open the Desk Restoration Mat to clean & test it.`,
                    );
                  }
                }}
                onReadLetter={(letterId) =>
                  setHallwayMailbox((prev) => markMailboxLetterRead(prev, letterId))
                }
                onClose={() => setMailboxOpen(false)}
              />
            )}

          {/* Physical Room 206 Desk Restoration Mat (Proximity-Gated to Room 206) */}
          {restorationMatOpen &&
            activePlace?.placeId === "place_home" &&
            hud && (
              <DeskRestorationModal
                flipInventory={internetWorld.onlineWork.flipInventory}
                onCompleteRestoration={(flipId, qualityBonusPct) => {
                  const res = completePhysicalDeskRestoration({
                    state: internetWorld.onlineWork,
                    flipId,
                    qualityBonusPct,
                  });
                  if (res.ok && res.item) {
                    playOrionSfx("confirm", true);
                    setInternetWorld((prev) => ({
                      ...prev,
                      onlineWork: res.nextState,
                    }));
                    simulationRef.current?.advanceClockMinutes(15);
                    setAmbientThought(
                      `Restored and photographed "${res.item.title}" (+${res.item.restorationBonusPct}% value)! Ready to list on bidbay.local.`,
                    );
                  }
                }}
                onClose={() => setRestorationMatOpen(false)}
              />
            )}

          {/* Physical AlderBank 24h ATM on Alder Ave. Walk (Proximity-Gated to Neighborhood Street) */}
          {atmOpen &&
            activePlace?.placeId === "place_neighborhood" &&
            activeView?.viewId === "view_neighborhood_street" &&
            hud && (
              <AlderBankAtmModal
                alderBank={internetWorld.alderBank}
                pocketCashCents={hud.cashCents}
                onWithdraw={(pinInput, amountCents) => {
                  const res = withdrawCashAtAtm({
                    state: internetWorld.alderBank,
                    pinInput,
                    amountCents,
                    currentGameMinute: hud.clock.totalGameMinutes,
                  });
                  if (res.ok) {
                    audioRef.current?.playCue("cue_cash_register", "sfx");
                    setInternetWorld((prev) => ({
                      ...prev,
                      alderBank: res.nextState,
                    }));
                    simulationRef.current?.adjustCash(
                      res.withdrawnCents,
                      `Withdrew $${(res.withdrawnCents / 100).toFixed(2)} cash at Alder Ave. ATM.`,
                    );
                  }
                  return { ok: res.ok, message: res.message };
                }}
                onDeposit={(pinInput, amountCents) => {
                  const res = depositCashAtAtm({
                    state: internetWorld.alderBank,
                    pinInput,
                    amountCents,
                    pocketCashCents: hud.cashCents,
                    currentGameMinute: hud.clock.totalGameMinutes,
                  });
                  if (res.ok) {
                    audioRef.current?.playCue("cue_cash_register", "sfx");
                    setInternetWorld((prev) => ({
                      ...prev,
                      alderBank: res.nextState,
                    }));
                    simulationRef.current?.adjustCash(
                      -res.depositedCents,
                      `Deposited $${(res.depositedCents / 100).toFixed(2)} cash into AlderBank.`,
                    );
                  }
                  return { ok: res.ok, message: res.message };
                }}
                onClose={() => setAtmOpen(false)}
              />
            )}

          {/* Physical Walk-In Alderbrook Byte & Circuit PC Shop (Proximity-Gated to Alder Ave.) */}
          {byteShopOpen && activePlace?.placeId === "place_neighborhood" && hud && (
            <ByteAndCircuitShopModal
              currentGameMinute={hud.clock.totalGameMinutes}
              cashCents={hud.cashCents}
              onBuyPartInPerson={(part) => {
                if (hud.cashCents < part.retailPriceCents) return;
                audioRef.current?.playCue("cue_cash_register", "sfx");
                ownedPartSeqRef.current += 1;
                setOwnedHardwareParts((prev) => [
                  ...prev,
                  {
                    ownedId: `owned_shop_${ownedPartSeqRef.current}`,
                    partId: part.partId,
                    acquiredDay: hud.clock.dayNumber,
                    source: "byte_and_circuit",
                  },
                ]);
                simulationRef.current?.adjustCash(
                  -part.retailPriceCents,
                  `Bought ${part.displayName} in person at Alderbrook Byte & Circuit.`,
                );
              }}
              onClose={() => setByteShopOpen(false)}
            />
          )}

          {/* In-Place Part-Time Employment & Weekly Rota Modal */}
          {workplaceBoardOpen && hud && (
            <WorkplaceBoardModal
              activePlaceId={hud.activePlaceId}
              jobs={hud.activities.employment}
              currentWeekday={hud.clock.weekday}
              daysUntilExam={hud.narrative.exam.daysUntilExam}
              nextExamKind={hud.narrative.exam.nextExamKind}
              energy={hud.activities.energy}
              lastNotice={hud.lastNotice}
              onApplyForJob={(jobId, scheduledDays) => {
                simulationRef.current?.applyForJob(jobId, scheduledDays);
              }}
              onRequestExamPass={(jobId) => {
                simulationRef.current?.requestExamShiftPass(jobId);
              }}
              onStartInteractiveShift={(job) => {
                setWorkplaceBoardOpen(false);
                setActiveInteractiveShiftJob(job);
              }}
              onStartQuickShift={(job) => {
                audioRef.current?.playCue("cue_cash_register", "sfx");
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { stress: 9, hunger: -10 }),
                );
                simulationRef.current?.completeInteractiveShift({
                  jobId: job.jobId,
                  accuracyPercent: 85,
                  rawTipsCents: 250,
                  extraStudyScore: 0,
                  quickShift: true,
                });
                completeObjective("obj_buy_or_shift");
                setWorkplaceBoardOpen(false);
              }}
              onClose={() => setWorkplaceBoardOpen(false)}
            />
          )}

          {/* Full-Screen 3-Customer Hybrid Interactive Shift Stage */}
          {activeInteractiveShiftJob && hud && (
            <InteractiveShiftStage
              job={activeInteractiveShiftJob}
              dayNumber={hud.clock.dayNumber}
              scenePhase={scenePhase}
              enableSpringBones={materialConfig.enableSpringBones}
              reducedMotion={a11yPrefs.reducedMotion}
              studioBundle={studioBundle}
              onCompleteShift={(payload) => {
                audioRef.current?.playCue("cue_cash_register", "sfx");
                setPlayerNeeds((prev) =>
                  applyNeedsDelta(prev, { stress: 8, hunger: -10, social: 6 }),
                );
                simulationRef.current?.completeInteractiveShift({
                  ...payload,
                  quickShift: false,
                });
                completeObjective("obj_buy_or_shift");
                setActiveInteractiveShiftJob(null);
              }}
              onCancelShift={() => setActiveInteractiveShiftJob(null)}
            />
          )}
        </>
      )}

      {/* Full-Screen Admin / Game Studio Overlay (Title Screen & Settings) */}
      {studioOpen && (
        <GameStudioOverlay
          bundle={studioBundle}
          onApplyBundle={(nextBundle) => {
            persistStudioBundleToStorage(nextBundle);
            setStudioBundle(nextBundle);
            simulationRef.current?.applyStudioNpcCatalog(
              toLegacyNpcDefinitions(nextBundle.characters),
            );
            const protag = nextBundle.characters.find(
              (c) => c.characterId === PROTAGONIST_CHARACTER_ID,
            );
            if (protag && hud) {
              simulationRef.current?.applyCharacterDraft({
                displayName: protag.displayName,
                allocatedAttributes: hud.protagonist.baseAttributes,
                traitIds: hud.protagonist.traitIds,
                perkIds: hud.protagonist.perkIds,
                appearance: hud.protagonist.appearance,
                protagonistPresetId: protag.protagonistPresetId,
                visualDna: protag.visualDna,
                modularWardrobe: protag.activeWardrobe,
                defaultPose: protag.defaultPose,
              });
            }
          }}
          onClose={() => setStudioOpen(false)}
        />
      )}
    </main>
  );
}
