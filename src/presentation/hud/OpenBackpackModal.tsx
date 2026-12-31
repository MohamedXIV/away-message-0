import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  Backpack,
  BookOpen,
  Coffee,
  Cookie,
  Cpu,
  CupSoda,
  Disc3,
  Download,
  IdCard,
  KeyRound,
  Layers,
  MapPin,
  Package,
  Sparkles,
  Truck,
  Upload,
  Utensils,
  Wallet,
  X,
} from "lucide-react";

import type { ItemCategory } from "../../items/contracts";
import {
  INITIAL_ITEM_CATALOG,
  PLAYER_BACKPACK_CONTAINER_ID,
} from "../../items/initialItemCatalog";
import type {
  InventoryProjection,
  ProjectedContainerSummary,
  ProjectedItemSummary,
} from "../../simulation/projections";
import { formatCurrencyCents } from "../../world/transit";

export interface OpenBackpackModalProps {
  readonly inventory: InventoryProjection;
  readonly activePlaceDisplayName: string;
  readonly activeViewLabel: string | null;
  readonly cashCents: number;
  readonly inTransitParcelCount: number;
  readonly nextParcelEtaMinutes: number | null;
  readonly onUseItem: (instanceId: string) => void;
  readonly onStoreItem: (instanceId: string, containerId: string) => void;
  readonly onDropItem: (instanceId: string) => void;
  readonly onTakeItem: (instanceId: string) => void;
  readonly onClose: () => void;
}

type BackpackPocketId = "main" | "front_zip" | "side_sleeve";
type PocketFilter = "all" | BackpackPocketId;

interface SelectedItemContext {
  readonly item: ProjectedItemSummary;
  readonly sourceKind: "backpack" | "container" | "surface";
  readonly sourceLabel: string;
  readonly sourceContainerId: string | null;
  readonly pocketId: BackpackPocketId | null;
}

const ITEM_DEF_BY_ID = new Map(
  INITIAL_ITEM_CATALOG.definitions.map((def) => [def.definitionId, def]),
);

function resolvePocketForItem(item: ProjectedItemSummary): BackpackPocketId {
  if (item.consumable || item.category === "consumable") {
    return "side_sleeve";
  }
  if (item.category === "key" || item.category === "document") {
    return "front_zip";
  }
  return "main";
}

function getPocketDisplayName(pocket: BackpackPocketId): string {
  if (pocket === "front_zip") return "Front Zip Pouch";
  if (pocket === "side_sleeve") return "Quick Side Pocket";
  return "Main Compartment";
}

function getCategoryLabel(category: ItemCategory): string {
  switch (category) {
    case "key":
      return "Key";
    case "document":
      return "Document";
    case "school_supply":
      return "School Supply";
    case "consumable":
      return "Food & Drink";
    case "electronics":
      return "Electronics";
    case "personal":
      return "Personal Item";
  }
}

function renderItemIcon(item: ProjectedItemSummary, size: number) {
  const id = item.definitionId;
  if (id.includes("coffee")) {
    return <Coffee size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("tea")) {
    return <CupSoda size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("cookie") || id.includes("biscuit")) {
    return <Cookie size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("granola")) {
    return <Utensils size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("cd_player")) {
    return <Disc3 size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("notebook")) {
    return <BookOpen size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("student_id")) {
    return <IdCard size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (id.includes("key")) {
    return <KeyRound size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (item.category === "electronics") {
    return <Cpu size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  if (item.consumable) {
    return <Utensils size={size} strokeWidth={1.7} aria-hidden="true" />;
  }
  return <Package size={size} strokeWidth={1.7} aria-hidden="true" />;
}

function getItemDescription(item: ProjectedItemSummary): string {
  const def = ITEM_DEF_BY_ID.get(item.definitionId);
  if (def?.description) {
    return def.description;
  }
  if (item.consumable) {
    return "Freshly packed provision ready to restore energy and ease study stress.";
  }
  return "A personal item carried during senior year in Alderbrook.";
}

function getItemUseSummary(item: ProjectedItemSummary): string | null {
  if (!item.consumable) return null;
  if (item.definitionId.includes("coffee") || item.definitionId.includes("tea")) {
    return "Warm sip · +28 Hunger · −6 Stress";
  }
  return "Quick snack · +28 Hunger · −6 Stress";
}

export function OpenBackpackModal({
  inventory,
  activePlaceDisplayName,
  activeViewLabel,
  cashCents,
  inTransitParcelCount,
  nextParcelEtaMinutes,
  onUseItem,
  onStoreItem,
  onDropItem,
  onTakeItem,
  onClose,
}: OpenBackpackModalProps) {
  const [pocketFilter, setPocketFilter] = useState<PocketFilter>("all");
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const backpackContainer: ProjectedContainerSummary | null = useMemo(
    () =>
      inventory.accessibleContainers.find(
        (c) =>
          c.containerId === PLAYER_BACKPACK_CONTAINER_ID ||
          c.ownerKind === "player_carried",
      ) ?? null,
    [inventory.accessibleContainers],
  );

  const placeContainers: readonly ProjectedContainerSummary[] = useMemo(
    () =>
      inventory.accessibleContainers.filter(
        (c) =>
          c.containerId !== PLAYER_BACKPACK_CONTAINER_ID &&
          c.ownerKind !== "player_carried",
      ),
    [inventory.accessibleContainers],
  );

  const carriedItems = backpackContainer?.items ?? inventory.carriedItems;
  const maxBagSlots = backpackContainer?.maxItems ?? 8;
  const bagIsFull = carriedItems.length >= maxBagSlots;

  const pocketItems = useMemo(() => {
    const main: ProjectedItemSummary[] = [];
    const frontZip: ProjectedItemSummary[] = [];
    const sideSleeve: ProjectedItemSummary[] = [];
    for (const item of carriedItems) {
      const pocket = resolvePocketForItem(item);
      if (pocket === "front_zip") {
        frontZip.push(item);
      } else if (pocket === "side_sleeve") {
        sideSleeve.push(item);
      } else {
        main.push(item);
      }
    }
    return { main, front_zip: frontZip, side_sleeve: sideSleeve };
  }, [carriedItems]);

  const allInspectable: readonly SelectedItemContext[] = useMemo(() => {
    const list: SelectedItemContext[] = [];
    for (const item of carriedItems) {
      const pocket = resolvePocketForItem(item);
      list.push({
        item,
        sourceKind: "backpack",
        sourceLabel: getPocketDisplayName(pocket),
        sourceContainerId: PLAYER_BACKPACK_CONTAINER_ID,
        pocketId: pocket,
      });
    }
    for (const container of placeContainers) {
      for (const item of container.items) {
        list.push({
          item,
          sourceKind: "container",
          sourceLabel: container.displayName,
          sourceContainerId: container.containerId,
          pocketId: null,
        });
      }
    }
    for (const item of inventory.placeItems) {
      list.push({
        item,
        sourceKind: "surface",
        sourceLabel: `${activeViewLabel ?? activePlaceDisplayName} Surface`,
        sourceContainerId: null,
        pocketId: null,
      });
    }
    return list;
  }, [
    carriedItems,
    placeContainers,
    inventory.placeItems,
    activeViewLabel,
    activePlaceDisplayName,
  ]);

  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(
    () => allInspectable[0]?.item.instanceId ?? null,
  );

  const selectedContext: SelectedItemContext | null = useMemo(() => {
    if (allInspectable.length === 0) return null;
    if (selectedInstanceId) {
      const match = allInspectable.find(
        (entry) => entry.item.instanceId === selectedInstanceId,
      );
      if (match) return match;
    }
    return allInspectable[0] ?? null;
  }, [allInspectable, selectedInstanceId]);

  useEffect(() => {
    if (!feedbackNotice) return;
    const timer = window.setTimeout(() => setFeedbackNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [feedbackNotice]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [onClose]);

  const primaryPlaceContainer = placeContainers[0] ?? null;
  const primaryContainerFull = primaryPlaceContainer
    ? primaryPlaceContainer.items.length >= primaryPlaceContainer.maxItems
    : false;

  const renderPocketTile = (
    item: ProjectedItemSummary,
    pocket: BackpackPocketId,
  ) => {
    const isSelected = selectedContext?.item.instanceId === item.instanceId;
    return (
      <button
        key={item.instanceId}
        type="button"
        className={
          isSelected
            ? `bag-item-tile bag-item-tile--${pocket} bag-item-tile--selected`
            : `bag-item-tile bag-item-tile--${pocket}`
        }
        onClick={() => setSelectedInstanceId(item.instanceId)}
      >
        <span className="bag-item-tile__glyph">
          {renderItemIcon(item, 18)}
        </span>
        <span className="bag-item-tile__copy">
          <strong>{item.displayName}</strong>
          <small>
            {item.consumable
              ? "Ready to enjoy"
              : getCategoryLabel(item.category)}
          </small>
        </span>
      </button>
    );
  };

  return (
    <div
      className="vn-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Open Backpack and Local Storage"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="bag-modal-shell">
        <header className="bag-modal-header">
          <div className="bag-modal-title-block">
            <span className="bag-modal-eyebrow">
              <Backpack size={14} strokeWidth={1.8} aria-hidden="true" />
              <span>Senior Year Canvas Pack</span>
              <span aria-hidden="true">·</span>
              <span>{activeViewLabel ?? activePlaceDisplayName}</span>
            </span>
            <h2>Backpack &amp; Nearby Belongings</h2>
          </div>

          <div className="bag-modal-header-right">
            <div
              className="bag-capacity-meter"
              aria-label={`Backpack capacity ${carriedItems.length} of ${maxBagSlots} slots used`}
            >
              <span className="bag-capacity-meter__label">
                {`${carriedItems.length} / ${maxBagSlots} Packed`}
              </span>
              <div className="bag-capacity-pips" aria-hidden="true">
                {Array.from({ length: maxBagSlots }).map((_, index) => (
                  <span
                    key={index}
                    className={
                      index < carriedItems.length
                        ? "bag-capacity-pip bag-capacity-pip--filled"
                        : "bag-capacity-pip"
                    }
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              className="glass-icon-close"
              onClick={onClose}
              aria-label="Close backpack"
            >
              <X size={17} strokeWidth={1.8} />
            </button>
          </div>
        </header>

        <div className="bag-modal-body">
          {/* LEFT: Tactile Open Backpack Silhouette + Nearby Physical Storage */}
          <div className="bag-canvas-column">
            <div
              className="bag-filter-bar"
              role="tablist"
              aria-label="Backpack compartments"
            >
              {(
                [
                  ["all", `All Pockets (${carriedItems.length})`],
                  ["main", `Main (${pocketItems.main.length})`],
                  ["front_zip", `Front Zip (${pocketItems.front_zip.length})`],
                  [
                    "side_sleeve",
                    `Side Sleeve (${pocketItems.side_sleeve.length})`,
                  ],
                ] as const
              ).map(([filterKey, label]) => (
                <button
                  key={filterKey}
                  type="button"
                  role="tab"
                  aria-selected={pocketFilter === filterKey}
                  className={
                    pocketFilter === filterKey
                      ? "bag-filter-btn bag-filter-btn--active"
                      : "bag-filter-btn"
                  }
                  onClick={() => setPocketFilter(filterKey)}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Illustrated Open Backpack Container */}
            <div className="open-pack" aria-label="Open backpack compartments">
              {/* Top canvas handle & open hood flap */}
              <div className="open-pack__handle" aria-hidden="true" />
              <div className="open-pack__flap">
                <div className="open-pack__flap-stitch">
                  <span className="open-pack__patch">ALDERBROOK &rsquo;05</span>
                  <span className="open-pack__flap-note">
                    Open Top · Canvas &amp; Brass Hardware
                  </span>
                </div>
                <div className="open-pack__buckles" aria-hidden="true">
                  <span className="open-pack__buckle" />
                  <span className="open-pack__buckle" />
                </div>
              </div>

              {/* Open Interior Grid: Main + Side Sleeve + Front Zip */}
              <div className="open-pack__interior">
                {(pocketFilter === "all" || pocketFilter === "main") && (
                  <section
                    className="pack-pocket pack-pocket--main"
                    aria-label="Main Compartment"
                  >
                    <header className="pack-pocket__head">
                      <span className="pack-pocket__title">
                        <Layers size={13} strokeWidth={1.8} aria-hidden="true" />
                        <span>Main Compartment</span>
                      </span>
                      <span className="pack-pocket__count">
                        {`${pocketItems.main.length} items`}
                      </span>
                    </header>
                    <div className="pack-pocket__items">
                      {pocketItems.main.length === 0 ? (
                        <p className="pack-pocket__empty">
                          Roomy canvas interior for notebooks, electronics, and gear.
                        </p>
                      ) : (
                        pocketItems.main.map((item) =>
                          renderPocketTile(item, "main"),
                        )
                      )}
                    </div>
                  </section>
                )}

                {(pocketFilter === "all" || pocketFilter === "side_sleeve") && (
                  <section
                    className="pack-pocket pack-pocket--sleeve"
                    aria-label="Quick Side Pocket"
                  >
                    <header className="pack-pocket__head">
                      <span className="pack-pocket__title">
                        <Coffee size={13} strokeWidth={1.8} aria-hidden="true" />
                        <span>Quick Side Pocket</span>
                      </span>
                      <span className="pack-pocket__count">
                        {`${pocketItems.side_sleeve.length}`}
                      </span>
                    </header>
                    <div className="pack-pocket__items pack-pocket__items--column">
                      {pocketItems.side_sleeve.length === 0 ? (
                        <p className="pack-pocket__empty">
                          Mesh bottle &amp; snack sleeve — empty.
                        </p>
                      ) : (
                        pocketItems.side_sleeve.map((item) =>
                          renderPocketTile(item, "side_sleeve"),
                        )
                      )}
                    </div>
                  </section>
                )}

                {(pocketFilter === "all" || pocketFilter === "front_zip") && (
                  <section
                    className="pack-pocket pack-pocket--zip"
                    aria-label="Front Zip Pouch"
                  >
                    <div className="pack-zipper-track" aria-hidden="true">
                      <span className="pack-zipper-pull" />
                    </div>
                    <header className="pack-pocket__head">
                      <span className="pack-pocket__title">
                        <KeyRound size={13} strokeWidth={1.8} aria-hidden="true" />
                        <span>Front Zip Pouch</span>
                      </span>
                      <span className="pack-pocket__count">
                        {`${pocketItems.front_zip.length} essentials`}
                      </span>
                    </header>
                    <div className="pack-pocket__items">
                      {pocketItems.front_zip.length === 0 ? (
                        <p className="pack-pocket__empty">
                          Quick-reach front zip pocket for keys and student ID.
                        </p>
                      ) : (
                        pocketItems.front_zip.map((item) =>
                          renderPocketTile(item, "front_zip"),
                        )
                      )}
                    </div>
                  </section>
                )}
              </div>
            </div>

            {/* Physically Nearby Room Storage & Surfaces (Proximity-Gated) */}
            {(placeContainers.length > 0 || inventory.placeItems.length > 0) && (
              <div className="bag-nearby-strip">
                {placeContainers.map((container) => (
                  <section
                    key={container.containerId}
                    className="bag-nearby-card"
                    aria-label={container.displayName}
                  >
                    <header className="bag-nearby-card__head">
                      <span className="bag-nearby-card__title">
                        <Archive size={14} strokeWidth={1.8} aria-hidden="true" />
                        <strong>{container.displayName}</strong>
                      </span>
                      <span className="bag-nearby-card__meta">
                        {`${container.items.length}/${container.maxItems}`}
                      </span>
                    </header>
                    {container.items.length === 0 ? (
                      <p className="bag-nearby-card__empty">
                        Drawer is empty — select any carried item to store it here.
                      </p>
                    ) : (
                      <div className="bag-nearby-items">
                        {container.items.map((item) => {
                          const isSelected =
                            selectedContext?.item.instanceId === item.instanceId;
                          return (
                            <button
                              key={item.instanceId}
                              type="button"
                              className={
                                isSelected
                                  ? "bag-nearby-chip bag-nearby-chip--selected"
                                  : "bag-nearby-chip"
                              }
                              onClick={() =>
                                setSelectedInstanceId(item.instanceId)
                              }
                            >
                              {renderItemIcon(item, 14)}
                              <span>{item.displayName}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                ))}

                {inventory.placeItems.length > 0 && (
                  <section
                    className="bag-nearby-card"
                    aria-label="Items resting in room"
                  >
                    <header className="bag-nearby-card__head">
                      <span className="bag-nearby-card__title">
                        <MapPin size={14} strokeWidth={1.8} aria-hidden="true" />
                        <strong>On Desk / Surface Here</strong>
                      </span>
                      <span className="bag-nearby-card__meta">
                        {`${inventory.placeItems.length} nearby`}
                      </span>
                    </header>
                    <div className="bag-nearby-items">
                      {inventory.placeItems.map((item) => {
                        const isSelected =
                          selectedContext?.item.instanceId === item.instanceId;
                        return (
                          <button
                            key={item.instanceId}
                            type="button"
                            className={
                              isSelected
                                ? "bag-nearby-chip bag-nearby-chip--selected"
                                : "bag-nearby-chip"
                            }
                            onClick={() =>
                              setSelectedInstanceId(item.instanceId)
                            }
                          >
                            {renderItemIcon(item, 14)}
                            <span>{item.displayName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>
            )}
          </div>

          {/* RIGHT: Interactive Frosted-Glass Item Inspector */}
          <aside className="bag-inspector" aria-label="Selected item details">
            {selectedContext ? (
              <div className="bag-inspector__card">
                <div className="bag-inspector__hero">
                  <div className="bag-inspector__medallion">
                    {renderItemIcon(selectedContext.item, 32)}
                  </div>
                  <div className="bag-inspector__heading">
                    <span className="bag-inspector__meta-line">
                      <span>{getCategoryLabel(selectedContext.item.category)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{selectedContext.sourceLabel}</span>
                    </span>
                    <h3>{selectedContext.item.displayName}</h3>
                  </div>
                </div>

                <p className="bag-inspector__desc">
                  {getItemDescription(selectedContext.item)}
                </p>

                {getItemUseSummary(selectedContext.item) && (
                  <div className="bag-inspector__effect">
                    <Sparkles size={14} strokeWidth={1.8} aria-hidden="true" />
                    <span>{getItemUseSummary(selectedContext.item)}</span>
                  </div>
                )}

                <div className="bag-inspector__actions">
                  {selectedContext.sourceKind === "backpack" ? (
                    <>
                      {selectedContext.item.consumable && (
                        <button
                          type="button"
                          className="bag-act-btn bag-act-btn--primary"
                          onClick={() => {
                            const name = selectedContext.item.displayName;
                            onUseItem(selectedContext.item.instanceId);
                            setFeedbackNotice(`Enjoyed ${name}.`);
                          }}
                        >
                          <Utensils size={15} strokeWidth={1.8} aria-hidden="true" />
                          <span>Consume Now</span>
                        </button>
                      )}

                      {primaryPlaceContainer && (
                        <button
                          type="button"
                          className={
                            selectedContext.item.consumable
                              ? "bag-act-btn"
                              : "bag-act-btn bag-act-btn--primary"
                          }
                          disabled={primaryContainerFull}
                          onClick={() => {
                            const name = selectedContext.item.displayName;
                            onStoreItem(
                              selectedContext.item.instanceId,
                              primaryPlaceContainer.containerId,
                            );
                            setFeedbackNotice(
                              `Stored ${name} in ${primaryPlaceContainer.displayName}.`,
                            );
                          }}
                        >
                          <Upload size={15} strokeWidth={1.8} aria-hidden="true" />
                          <span>
                            {primaryContainerFull
                              ? `${primaryPlaceContainer.displayName} Full`
                              : `Store in ${primaryPlaceContainer.displayName}`}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        className="bag-act-btn"
                        onClick={() => {
                          const name = selectedContext.item.displayName;
                          onDropItem(selectedContext.item.instanceId);
                          setFeedbackNotice(
                            `Set ${name} down in ${activeViewLabel ?? activePlaceDisplayName}.`,
                          );
                        }}
                      >
                        <MapPin size={15} strokeWidth={1.8} aria-hidden="true" />
                        <span>Set Down Here</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="bag-act-btn bag-act-btn--primary"
                      disabled={bagIsFull}
                      onClick={() => {
                        const name = selectedContext.item.displayName;
                        const targetPocket = getPocketDisplayName(
                          resolvePocketForItem(selectedContext.item),
                        );
                        onTakeItem(selectedContext.item.instanceId);
                        setFeedbackNotice(
                          `Packed ${name} into ${targetPocket}.`,
                        );
                      }}
                    >
                      <Download size={15} strokeWidth={1.8} aria-hidden="true" />
                      <span>
                        {bagIsFull
                          ? "Backpack Full (8/8)"
                          : `Pack into ${getPocketDisplayName(resolvePocketForItem(selectedContext.item))}`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="bag-inspector__empty">
                <Backpack size={28} strokeWidth={1.4} aria-hidden="true" />
                <p>Your pack is completely light right now.</p>
              </div>
            )}

            {feedbackNotice && (
              <p className="bag-feedback-note" role="status" aria-live="polite">
                {feedbackNotice}
              </p>
            )}

            {/* Quiet Wallet & In-Transit Mail Footer */}
            <div className="bag-inspector__footer">
              <div className="bag-wallet-row">
                <span className="bag-wallet-row__label">
                  <Wallet size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>Pocket Cash</span>
                </span>
                <strong className="bag-wallet-row__value">
                  {formatCurrencyCents(cashCents)}
                </strong>
              </div>

              {inTransitParcelCount > 0 && (
                <div className="bag-parcel-row">
                  <Truck size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>
                    {`${inTransitParcelCount} parcel${inTransitParcelCount === 1 ? "" : "s"} en route · ETA ${nextParcelEtaMinutes ?? 0}m`}
                  </span>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
