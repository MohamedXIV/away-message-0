import { useEffect } from "react";
import {
  ArrowRight,
  Bus,
  Clock,
  DoorOpen,
  Footprints,
  Lock,
  X,
} from "lucide-react";

import { formatCurrencyCents } from "../../world/transit";
import type {
  DestinationAccessInfo,
  RouteEstimate,
} from "../../world/travelRoutes";

export interface TravelConfirmModalProps {
  readonly route: RouteEstimate;
  readonly access: DestinationAccessInfo;
  readonly cashCents: number;
  readonly weatherLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * Editorial travel confirmation dialog.
 * Always leads with destination Open/Closed status first, followed by distance,
 * travel duration, arrival clock, and explicit player confirmation.
 */
export function TravelConfirmModal({
  route,
  access,
  cashCents,
  weatherLabel,
  onConfirm,
  onCancel,
}: TravelConfirmModalProps) {
  const fareCents = route.fareCents ?? 0;
  const insufficientFunds = route.mode === "bus" && fareCents > cashCents;
  const canProceed = !access.blocksTravel && !insufficientFunds;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      } else if (event.key === "Enter" && canProceed) {
        event.preventDefault();
        event.stopPropagation();
        onConfirm();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [canProceed, onConfirm, onCancel]);

  const StatusIcon =
    access.tone === "closed"
      ? Lock
      : access.tone === "warning"
        ? Clock
        : DoorOpen;

  const ModeIcon =
    route.mode === "bus"
      ? Bus
      : route.mode === "indoor"
        ? DoorOpen
        : Footprints;

  const durationText =
    route.mode === "bus"
      ? route.waitMinutes > 0
        ? `${route.travelMinutes} min (${route.waitMinutes}m wait + ${route.rideMinutes}m ride)`
        : `${route.rideMinutes} min ride`
      : route.weatherAdjusted
        ? `${route.travelMinutes} min walk (${weatherLabel} pace)`
        : `${route.travelMinutes} min walk`;

  const confirmLabel =
    route.mode === "bus" && fareCents > 0
      ? `Board Bus · ${formatCurrencyCents(fareCents)}`
      : `Go Now · ${route.travelMinutes} min`;

  return (
    <div
      className="travel-confirm-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Confirm travel to ${route.toLabel}`}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div className="travel-confirm-card">
        {/* 1. Open / Closed Status FIRST before everything else */}
        <div
          className={`travel-confirm__status travel-confirm__status--${access.tone}`}
        >
          <div className="travel-confirm__status-lead">
            <StatusIcon size={16} strokeWidth={1.8} aria-hidden="true" />
            <div>
              <strong>{access.statusHeadline}</strong>
              <span>{access.hoursSummary}</span>
            </div>
          </div>
          <button
            type="button"
            className="travel-confirm__close"
            onClick={onCancel}
            aria-label="Cancel travel"
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>

        {access.detailReason && (
          <p className="travel-confirm__notice">{access.detailReason}</p>
        )}

        {/* 2. Route Heading */}
        <div className="travel-confirm__body">
          <div className="travel-confirm__route">
            <span className="travel-confirm__from">{route.fromLabel}</span>
            <ArrowRight
              size={15}
              strokeWidth={1.7}
              className="travel-confirm__arrow"
              aria-hidden="true"
            />
            <h3 className="travel-confirm__to">{route.toLabel}</h3>
          </div>

          {/* 3. Distance, Travel Time & Arrival Clock */}
          <dl className="travel-confirm__details">
            <div className="travel-confirm__row">
              <dt>
                <ModeIcon size={14} strokeWidth={1.7} aria-hidden="true" />
                <span>Distance</span>
              </dt>
              <dd>{route.formattedDistance}</dd>
            </div>
            <div className="travel-confirm__row">
              <dt>
                <Clock size={14} strokeWidth={1.7} aria-hidden="true" />
                <span>Travel Time</span>
              </dt>
              <dd>{durationText}</dd>
            </div>
            <div className="travel-confirm__row">
              <dt>
                <span>Arrival</span>
              </dt>
              <dd>{`${route.startFormatted} → ${route.arrivalFormatted}`}</dd>
            </div>
            {route.mode === "bus" && fareCents > 0 && (
              <div className="travel-confirm__row">
                <dt>
                  <span>Bus Fare</span>
                </dt>
                <dd
                  className={
                    insufficientFunds ? "travel-confirm__value--danger" : ""
                  }
                >
                  {insufficientFunds
                    ? `${formatCurrencyCents(fareCents)} (You have ${formatCurrencyCents(cashCents)})`
                    : formatCurrencyCents(fareCents)}
                </dd>
              </div>
            )}
          </dl>

          {insufficientFunds && (
            <p className="travel-confirm__notice travel-confirm__notice--danger">
              {`Not enough cash for the bus fare (${formatCurrencyCents(fareCents)} needed).`}
            </p>
          )}
        </div>

        {/* 4. Explicit Confirmation Actions */}
        <div className="travel-confirm__actions">
          <button
            type="button"
            className="travel-confirm__btn travel-confirm__btn--cancel"
            onClick={onCancel}
          >
            {canProceed ? "Cancel" : "Stay Here"}
          </button>
          {canProceed && (
            <button
              type="button"
              className="travel-confirm__btn travel-confirm__btn--go"
              onClick={onConfirm}
            >
              <ModeIcon size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>{confirmLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
