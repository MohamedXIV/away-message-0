import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";

export interface ContextMenuAction {
  readonly id: string;
  readonly label: string;
  readonly detail?: string;
  readonly icon: LucideIcon;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly onSelect: () => void;
}

export interface SceneDotHotspot {
  readonly id: string;
  readonly label: string;
  readonly leftPct: number;
  readonly topPct: number;
  readonly primaryGoal?: boolean;
  readonly actions?: readonly ContextMenuAction[];
  readonly onPrimaryClick?: () => void;
}

export interface SceneContextMenuLayerProps {
  readonly hotspots: readonly SceneDotHotspot[];
  readonly openHotspotId: string | null;
  readonly onOpenHotspotChange: (hotspotId: string | null) => void;
}

/**
 * Editorial dot-pin hotspots with translucent dark contextual action menus.
 * Clicking a dot opens its contextual menu directly beside the object (or runs
 * an immediate primary action if the object has only one direct interaction).
 */
export function SceneContextMenuLayer({
  hotspots,
  openHotspotId,
  onOpenHotspotChange,
}: SceneContextMenuLayerProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openHotspotId) {
      return;
    }
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && target.closest(".scene-hotspot-anchor")) {
        return;
      }
      onOpenHotspotChange(null);
    };
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [openHotspotId, onOpenHotspotChange]);

  return (
    <div
      ref={layerRef}
      className="scene-hotspots-layer"
      aria-label="Scene objects"
    >
      {hotspots.map((spot) => {
        const isOpen = openHotspotId === spot.id;
        const hasMenu = (spot.actions?.length ?? 0) > 0;
        const flipLeft = spot.leftPct > 72;
        const flipUp = spot.topPct > 64;

        return (
          <div
            key={spot.id}
            className={`scene-hotspot-anchor${isOpen ? " scene-hotspot-anchor--open" : ""}`}
            style={{ left: `${spot.leftPct}%`, top: `${spot.topPct}%` }}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className={
                isOpen
                  ? "scene-dot-btn scene-dot-btn--open"
                  : spot.primaryGoal
                    ? "scene-dot-btn scene-dot-btn--goal"
                    : "scene-dot-btn"
              }
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                if (hasMenu) {
                  onOpenHotspotChange(isOpen ? null : spot.id);
                } else if (spot.onPrimaryClick) {
                  onOpenHotspotChange(null);
                  spot.onPrimaryClick();
                }
              }}
              onContextMenu={(event) => {
                if (hasMenu) {
                  event.preventDefault();
                  event.stopPropagation();
                  onOpenHotspotChange(spot.id);
                }
              }}
            >
              <span className="scene-dot-btn__marker" aria-hidden="true" />
              <span className="scene-dot-btn__label">{spot.label}</span>
            </button>

            {isOpen && hasMenu && spot.actions && (
              <div
                className={`scene-context-menu${flipLeft ? " scene-context-menu--left" : ""}${flipUp ? " scene-context-menu--up" : ""}`}
                role="menu"
                aria-label={`${spot.label} options`}
                onPointerDown={(event) => event.stopPropagation()}
              >
                {spot.actions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      role="menuitem"
                      disabled={action.disabled}
                      className={
                        action.active
                          ? "scene-context-item scene-context-item--active"
                          : "scene-context-item"
                      }
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenHotspotChange(null);
                        action.onSelect();
                      }}
                    >
                      <Icon
                        size={15}
                        strokeWidth={1.7}
                        className="scene-context-item__icon"
                        aria-hidden="true"
                      />
                      <span className="scene-context-item__text">
                        <span>{action.label}</span>
                        {action.detail && (
                          <small className="scene-context-item__detail">
                            {action.detail}
                          </small>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
