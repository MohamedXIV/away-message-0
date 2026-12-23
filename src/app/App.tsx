import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { DesktopState } from "../desktop/contracts";
import { createInitialDesktopState } from "../desktop/desktopReducer";
import { DesktopShellOverlay } from "../desktop/ui/DesktopShellOverlay";
import { PLAYER_BACKPACK_CONTAINER_ID } from "../items/initialItemCatalog";
import { BabylonViewport } from "../presentation/babylon/BabylonViewport";
import {
  DEFAULT_PRESENTATION_MODE,
  PRESENTATION_MODE_LABELS,
  type WorldHostSnapshot,
  type WorldHostStatus,
  type WorldInteractionEvent,
} from "../presentation/babylon/createWorldRuntime";
import { adaptPlaceToPresentation } from "../presentation/babylon/worldAdapter";
import {
  CLOCK_SPEED_OPTIONS,
  type ClockSpeedMultiplier,
} from "../simulation/clock/worldClock";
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
import {
  INITIAL_TRANSIT_CATALOG,
  formatCurrencyCents,
  getNextBusDepartures,
} from "../world/transit";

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

const STATUS_LABELS: Readonly<Record<WorldHostStatus, string>> = {
  initializing: "Initializing",
  ready: "Ready",
  disposed: "Disposed",
  error: "Error",
};

export function App() {
  const [snapshot, setSnapshot] = useState<WorldHostSnapshot>(INITIAL_SNAPSHOT);
  const [hud, setHud] = useState<HudProjection | null>(null);
  const [desktopOpen, setDesktopOpen] = useState(false);
  const [desktopState, setDesktopState] = useState<DesktopState>(() =>
    createInitialDesktopState("on"),
  );
  const simulationRef = useRef<SimulationClient | null>(null);

  useEffect(() => {
    const client = createSimulationClient();
    simulationRef.current = client;

    const unsubscribe = client.subscribeHud((projection) => {
      setHud(projection);
    });
    client.start();

    return () => {
      unsubscribe();
      client.dispose();
      simulationRef.current = null;
    };
  }, []);

  const activePlace = useMemo(
    () => (hud?.activePlaceId ? WORLD_REGISTRY.getPlace(hud.activePlaceId) : null),
    [hud?.activePlaceId],
  );

  const activeFocus = useMemo(
    () =>
      hud?.activePlaceId && hud.activeFocusId
        ? WORLD_REGISTRY.getFocusTarget(hud.activePlaceId, hud.activeFocusId)
        : null,
    [hud?.activePlaceId, hud?.activeFocusId],
  );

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
    hud?.activeFocusId ?? hud?.activeViewId ?? activePlace?.defaultViewId;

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

  const statusClassName =
    snapshot.status === "error"
      ? "runtime-status runtime-status--error"
      : "runtime-status";

  const handleTogglePause = (): void => {
    if (!hud) {
      return;
    }

    simulationRef.current?.setClockPaused(!hud.clock.paused);
  };

  const handleSelectSpeed = (speed: ClockSpeedMultiplier): void => {
    simulationRef.current?.setClockSpeed(speed);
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

  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="app-eyebrow">PROJECT FOUNDATION</p>
        <h1>Away Message</h1>
        <p className="app-subtitle">
          A character-driven small-town life simulation set in 2005.
        </p>
      </header>

      <section className="runtime-card" aria-labelledby="runtime-title">
        <div className="runtime-card__header">
          <div>
            <p className="runtime-card__eyebrow">PRESENTATION RUNTIME</p>
            <h2 id="runtime-title">
              {activePlace ? activePlace.displayName : "Babylon.js"}
            </h2>
          </div>
          <div className="runtime-meta">
            <span className="runtime-mode">
              {PRESENTATION_MODE_LABELS[snapshot.activeMode]}
            </span>
            <span className={statusClassName}>
              {STATUS_LABELS[snapshot.status]}
            </span>
          </div>
        </div>

        {hud && (
          <div className="clock-bar" aria-label="World simulation clock">
            <div className="clock-bar__readout">
              <span className="clock-bar__day">{hud.clock.formattedDay}</span>
              <span className="clock-bar__time">{hud.clock.formattedTime}</span>
              <span className="clock-bar__cash">
                {formatCurrencyCents(hud.cashCents)}
              </span>
              <span className="clock-bar__stat">
                {`Energy ${hud.activities.energy}%`}
              </span>
              <span className="clock-bar__stat">
                {`Study ${hud.activities.studyScore}`}
              </span>
            </div>
            <div className="clock-bar__controls">
              <button
                type="button"
                className={
                  desktopOpen
                    ? "clock-button clock-button--active"
                    : "clock-button"
                }
                onClick={() => setDesktopOpen((prev) => !prev)}
              >
                {desktopOpen ? "Close Desktop PC" : "Desktop PC"}
              </button>
              <button
                type="button"
                className="clock-button"
                onClick={handleTogglePause}
              >
                {hud.clock.paused ? "Resume" : "Pause"}
              </button>
              {CLOCK_SPEED_OPTIONS.map((speed) => (
                <button
                  key={speed}
                  type="button"
                  className={
                    hud.clock.speedMultiplier === speed
                      ? "clock-button clock-button--active"
                      : "clock-button"
                  }
                  onClick={() => handleSelectSpeed(speed)}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>
        )}

        {desktopOpen && hud && (
          <DesktopShellOverlay
            state={desktopState}
            formattedTime={hud.clock.formattedTime}
            currentDay={hud.clock.dayNumber}
            onStateChange={setDesktopState}
            onExitDesktop={() => setDesktopOpen(false)}
          />
        )}

        {activePlace && hud && (
          <div className="nav-bar" aria-label="Town and view navigation">
            <div className="nav-bar__group">
              <span className="nav-bar__label">Places</span>
              {places.map((place) => {
                const access = evaluatePlaceOpeningHours(
                  place,
                  hud.clock.totalGameMinutes,
                );
                return (
                  <button
                    key={place.placeId}
                    type="button"
                    className={
                      place.placeId === activePlace.placeId
                        ? "clock-button clock-button--active"
                        : "clock-button"
                    }
                    onClick={() =>
                      simulationRef.current?.travelToPlace(
                        place.placeId,
                        place.defaultViewId,
                        place.placeId === activePlace.placeId ? 0 : 5,
                      )
                    }
                  >
                    {access.isOpen
                      ? place.displayName
                      : `${place.displayName} (Closed)`}
                  </button>
                );
              })}
            </div>
            <div className="nav-bar__group">
              <span className="nav-bar__label">Views</span>
              {activePlace.views.map((view) => (
                <button
                  key={view.viewId}
                  type="button"
                  className={
                    view.viewId === hud.activeViewId && !activeFocus
                      ? "clock-button clock-button--active"
                      : "clock-button"
                  }
                  onClick={() => simulationRef.current?.switchView(view.viewId)}
                >
                  {view.label}
                </button>
              ))}
              {activeFocus && (
                <button
                  type="button"
                  className="clock-button clock-button--active"
                  onClick={() => simulationRef.current?.exitFocus()}
                >
                  Exit {activeFocus.label}
                </button>
              )}
            </div>
          </div>
        )}

        {busDepartures.length > 0 && (
          <div className="transit-bar" aria-label="Bus transit departures">
            <span className="nav-bar__label">Bus Transit</span>
            <div className="nav-bar__group">
              {busDepartures.map((quote) => (
                <button
                  key={`${quote.lineId}_${quote.toStopId}`}
                  type="button"
                  className="clock-button"
                  onClick={() =>
                    simulationRef.current?.takeBus(quote.lineId, quote.toStopId)
                  }
                >
                  {`${quote.lineLabel} -> ${quote.toStopLabel} (${quote.departureFormatted}, ${formatCurrencyCents(quote.fareCents)})`}
                </button>
              ))}
            </div>
          </div>
        )}

        {hud && activePlace && (
          <div className="activity-bar" aria-label="Activities, shops, and work">
            {hud.activities.activities.length > 0 && (
              <div className="inventory-group">
                <span className="nav-bar__label">Activities</span>
                <div className="nav-bar__group">
                  {hud.activities.activities.map((activity) => (
                    <button
                      key={activity.activityId}
                      type="button"
                      className="clock-button"
                      onClick={() =>
                        simulationRef.current?.performActivity(
                          activity.activityId,
                        )
                      }
                    >
                      {`${activity.displayName} (${activity.durationMinutes}m)`}
                    </button>
                  ))}
                  {activePlace.placeId === "place_home" && (
                    <button
                      type="button"
                      className="clock-button"
                      onClick={() =>
                        simulationRef.current?.orderParcel(
                          "item_def_spiral_notebook",
                        )
                      }
                    >
                      Order Notebook Parcel ($5.50)
                    </button>
                  )}
                </div>
              </div>
            )}

            {hud.activities.shops.map((shop) => (
              <div key={shop.shopId} className="inventory-group">
                <span className="nav-bar__label">
                  {shop.isOpen ? shop.displayName : `${shop.displayName} (Closed)`}
                </span>
                <div className="nav-bar__group">
                  {shop.items.map((item) => (
                    <button
                      key={item.definitionId}
                      type="button"
                      className="clock-button"
                      disabled={!shop.isOpen || item.remainingStock <= 0}
                      onClick={() =>
                        simulationRef.current?.buyShopItem(
                          shop.shopId,
                          item.definitionId,
                        )
                      }
                    >
                      {`Buy ${item.displayName} (${formatCurrencyCents(item.priceCents)}, x${item.remainingStock})`}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {hud.activities.jobs.length > 0 && (
              <div className="inventory-group">
                <span className="nav-bar__label">Part-Time Job</span>
                <div className="nav-bar__group">
                  {hud.activities.jobs.map((job) => (
                    <button
                      key={job.jobId}
                      type="button"
                      className="clock-button"
                      disabled={!job.canWorkNow}
                      title={job.availabilityNote ?? undefined}
                      onClick={() => simulationRef.current?.workShift(job.jobId)}
                    >
                      {job.canWorkNow
                        ? `${job.displayName} (${formatCurrencyCents(job.payCents)}, ${job.durationMinutes}m)`
                        : `${job.displayName} (${job.availabilityNote})`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {hud.activities.inTransitParcelCount > 0 && (
              <span className="inventory-empty">
                {`Parcels in transit: ${hud.activities.inTransitParcelCount} (ETA ${hud.activities.nextParcelEtaMinutes ?? 0}m)`}
              </span>
            )}
          </div>
        )}

        {hud && activePlace && (
          <div className="inventory-bar" aria-label="Items and containers">
            {hud.inventory.accessibleContainers.map((container) => (
              <div key={container.containerId} className="inventory-group">
                <span className="nav-bar__label">
                  {`${container.displayName} (${container.items.length}/${container.maxItems})`}
                </span>
                <div className="nav-bar__group">
                  {container.items.length === 0 ? (
                    <span className="inventory-empty">Empty</span>
                  ) : (
                    container.items.map((item) => (
                      <span key={item.instanceId} className="inventory-chip">
                        <span>{item.displayName}</span>
                        {container.ownerKind === "player_carried" ? (
                          <>
                            {item.consumable && (
                              <button
                                type="button"
                                className="inventory-action"
                                onClick={() =>
                                  simulationRef.current?.disposeItem(
                                    item.instanceId,
                                    "consumed",
                                  )
                                }
                              >
                                Eat
                              </button>
                            )}
                            {firstPlaceContainer && (
                              <button
                                type="button"
                                className="inventory-action"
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
                              className="inventory-action"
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
                            className="inventory-action"
                            onClick={() =>
                              simulationRef.current?.moveItem(item.instanceId, {
                                kind: "container",
                                containerId: PLAYER_BACKPACK_CONTAINER_ID,
                              })
                            }
                          >
                            Take
                          </button>
                        )}
                      </span>
                    ))
                  )}
                </div>
              </div>
            ))}

            {hud.inventory.placeItems.length > 0 && (
              <div className="inventory-group">
                <span className="nav-bar__label">Here</span>
                <div className="nav-bar__group">
                  {hud.inventory.placeItems.map((item) => (
                    <span key={item.instanceId} className="inventory-chip">
                      <span>{item.displayName}</span>
                      <button
                        type="button"
                        className="inventory-action"
                        onClick={() =>
                          simulationRef.current?.moveItem(item.instanceId, {
                            kind: "container",
                            containerId: PLAYER_BACKPACK_CONTAINER_ID,
                          })
                        }
                      >
                        Take
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <BabylonViewport
          mode={DEFAULT_PRESENTATION_MODE}
          assets={INITIAL_WORLD_ASSET_HINTS}
          place={presentationPlace}
          viewId={presentationViewId}
          onSnapshotChange={setSnapshot}
          onInteraction={handleWorldInteraction}
        />

        <p className="runtime-card__caption">
          {snapshot.errorMessage
            ? snapshot.errorMessage
            : hud?.lastNotice
              ? hud.lastNotice
              : activeFocus
                ? `Focused on ${activeFocus.label}.`
                : activePlace
                  ? `${activePlace.summary} Click highlighted hotspots or use the navigation bar to move between views and places.`
                  : "Empty scene by design."}
        </p>
      </section>

      <footer className="app-footer">
        <span>away-message-0</span>
        <span>React · TypeScript · Babylon.js</span>
      </footer>
    </main>
  );
}
