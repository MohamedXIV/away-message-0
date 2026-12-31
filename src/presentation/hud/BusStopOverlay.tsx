import { Bus, Clock, Cpu, Footprints, Leaf } from "lucide-react";

import { getByteAndCircuitShopStatus } from "../../computer/courierAndMailbox";
import type { PlaceDefinition } from "../../world/contracts";
import type { BusDepartureQuote } from "../../world/transit";
import { formatCurrencyCents } from "../../world/transit";
import {
  estimateBusQuoteRoute,
  estimateBusRoute,
  estimateWalkRoute,
  evaluateDestinationAccess,
} from "../../world/travelRoutes";
import type { WeatherCondition } from "../../world/weatherEngine";

export interface BusStopOverlayProps {
  readonly places: readonly PlaceDefinition[];
  readonly minuteOfDay: number;
  readonly totalGameMinutes: number;
  readonly weather: WeatherCondition;
  readonly busDepartures: readonly BusDepartureQuote[];
  readonly onWait: (minutes: number) => void;
  readonly onBoardDowntown: (waitMinutes: number) => void;
  readonly onBoardSchoolBus: (quote: BusDepartureQuote) => void;
  readonly onWalkToMotel: () => void;
  readonly onWalkToMart: () => void;
  readonly onEnterHardwareShop?: () => void;
}

/**
 * Diegetic Alder Ave. Transit Stop schedule board and travel choices.
 */
export function BusStopOverlay({
  places,
  minuteOfDay,
  totalGameMinutes,
  weather,
  busDepartures,
  onWait,
  onBoardDowntown,
  onBoardSchoolBus,
  onWalkToMotel,
  onWalkToMart,
  onEnterHardwareShop,
}: BusStopOverlayProps) {
  const byteShopStatus = getByteAndCircuitShopStatus(totalGameMinutes);
  const downtownWaitMinutes = Math.max(2, 15 - (minuteOfDay % 15));
  const schoolQuote = busDepartures[0] ?? null;
  const schoolWaitMinutes = schoolQuote
    ? Math.max(1, schoolQuote.waitMinutes)
    : Math.max(4, 20 - (minuteOfDay % 20));

  const placeById = new Map(places.map((p) => [p.placeId, p]));

  const downtownBusRoute = estimateBusRoute({
    fromPlaceId: "place_neighborhood",
    fromViewId: "view_neighborhood_bus_stop",
    toPlaceId: "place_starlight_cafe",
    toViewId: "view_starlight_cafe",
    waitMinutes: downtownWaitMinutes,
    rideMinutes: 5,
    lineLabel: "Route 1 — River Bridge",
    fareCents: 125,
    totalGameMinutes,
  });
  const cafeAccess = evaluateDestinationAccess({
    place: placeById.get("place_starlight_cafe"),
    viewId: "view_starlight_cafe",
    totalGameMinutes,
    travelMinutes: downtownBusRoute.travelMinutes,
  });

  const schoolBusRoute = schoolQuote
    ? estimateBusQuoteRoute({
        fromPlaceId: "place_neighborhood",
        fromViewId: "view_neighborhood_bus_stop",
        quote: schoolQuote,
        totalGameMinutes,
      })
    : null;
  const schoolAccess = evaluateDestinationAccess({
    place: placeById.get("place_school"),
    viewId: "view_school_entrance",
    totalGameMinutes,
    travelMinutes: schoolQuote?.totalMinutes ?? 12,
  });

  const motelWalkRoute = estimateWalkRoute({
    fromPlaceId: "place_neighborhood",
    fromViewId: "view_neighborhood_bus_stop",
    toPlaceId: "place_home",
    toViewId: "view_home_bedroom",
    weather,
    totalGameMinutes,
  });
  const motelAccess = evaluateDestinationAccess({
    place: placeById.get("place_home"),
    viewId: "view_home_bedroom",
    totalGameMinutes,
    travelMinutes: motelWalkRoute.travelMinutes,
  });

  const martWalkRoute = estimateWalkRoute({
    fromPlaceId: "place_neighborhood",
    fromViewId: "view_neighborhood_bus_stop",
    toPlaceId: "place_neighborhood",
    toViewId: "view_neighborhood_corner_mart",
    weather,
    totalGameMinutes,
  });
  const martAccess = evaluateDestinationAccess({
    place: placeById.get("place_neighborhood"),
    viewId: "view_neighborhood_corner_mart",
    totalGameMinutes,
    travelMinutes: martWalkRoute.travelMinutes,
  });

  const hour = Math.floor((minuteOfDay % 1440) / 60);
  const thoughtCopy =
    hour >= 7 && hour < 9
      ? "Morning fog hangs over the pines—better catch the shuttle before first bell."
      : hour >= 18
        ? "Lantern & Steam keeps the espresso bar open until 11:30. The downtown bus runs every fifteen minutes."
        : "Wet maple leaves along the curb. Easy walk back to Cedarway Motel or down to River Bridge.";

  return (
    <div className="bus-stop-overlay" aria-label="Alder Avenue Transit Stop">
      {/* Live Bus Shelter Timetable Display */}
      <aside className="bus-board" aria-label="Next bus arrivals">
        <div className="bus-board__header">
          <span className="bus-board__title">Alder Ave. · Route Board</span>
          <span className="bus-board__live">Active</span>
        </div>

        <button
          type="button"
          className="bus-board__row"
          onClick={() => onBoardDowntown(downtownWaitMinutes)}
        >
          <span className="bus-board__route-num">1</span>
          <span className="bus-board__route-meta">
            <strong>River Bridge · Lantern &amp; Steam</strong>
            <small>{`${cafeAccess.shortStatus} · ${downtownBusRoute.formattedDistance} · ${downtownBusRoute.travelMinutes}m · $1.25`}</small>
          </span>
          <span className="bus-board__eta">{`${downtownWaitMinutes} min`}</span>
        </button>

        <button
          type="button"
          className="bus-board__row"
          disabled={!schoolQuote || schoolAccess.blocksTravel}
          onClick={() => {
            if (schoolQuote) {
              onBoardSchoolBus(schoolQuote);
            }
          }}
        >
          <span className="bus-board__route-num">2</span>
          <span className="bus-board__route-meta">
            <strong>Alderbrook High</strong>
            <small>
              {schoolQuote && schoolBusRoute
                ? `${schoolAccess.shortStatus} · ${schoolBusRoute.formattedDistance} · ${schoolQuote.totalMinutes}m · ${formatCurrencyCents(schoolQuote.fareCents)}`
                : `${schoolAccess.shortStatus} · ${schoolAccess.hoursSummary}`}
            </small>
          </span>
          <span className="bus-board__eta">
            {schoolQuote && !schoolAccess.blocksTravel
              ? `${schoolWaitMinutes} min`
              : "Closed"}
          </span>
        </button>

        <div className="bus-board__footer">
          <span>Alderbrook Municipal Transit · Zone 1</span>
          <Leaf size={13} strokeWidth={1.6} aria-hidden="true" />
        </div>
      </aside>

      {/* Bottom-Right Thought Bubble & Transit Choices */}
      <div className="bus-stop-actions">
        <div className="bus-thought-bubble" role="status">
          <span>{thoughtCopy}</span>
        </div>

        <div className="bus-choice-grid">
          <button
            type="button"
            className="bus-choice-card"
            onClick={() => onWait(10)}
          >
            <Clock size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>
              <strong>Wait on Bench</strong>
              <small>Pass 10 min under the shelter.</small>
            </span>
          </button>

          <button
            type="button"
            className="bus-choice-card bus-choice-card--featured"
            onClick={() => onBoardDowntown(downtownWaitMinutes)}
          >
            <Bus size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>
              <strong>Ride to River Bridge</strong>
              <small>{`${cafeAccess.shortStatus} · ${downtownBusRoute.formattedDistance} · ${downtownBusRoute.travelMinutes}m`}</small>
            </span>
          </button>

          {schoolQuote && schoolBusRoute && (
            <button
              type="button"
              className="bus-choice-card"
              onClick={() => onBoardSchoolBus(schoolQuote)}
            >
              <Bus size={18} strokeWidth={1.6} aria-hidden="true" />
              <span>
                <strong>Take Ridge Shuttle</strong>
                <small>{`${schoolAccess.shortStatus} · ${schoolBusRoute.formattedDistance} · ${schoolQuote.totalMinutes}m`}</small>
              </span>
            </button>
          )}

          <button
            type="button"
            className="bus-choice-card"
            onClick={onWalkToMart}
          >
            <Footprints size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>
              <strong>Cedar Corner Market</strong>
              <small>{`${martAccess.shortStatus} · ${martWalkRoute.formattedDistance} · ${martWalkRoute.travelMinutes}m walk`}</small>
            </span>
          </button>

          {onEnterHardwareShop && (
            <button
              type="button"
              className="bus-choice-card"
              onClick={onEnterHardwareShop}
            >
              <Cpu size={18} strokeWidth={1.6} aria-hidden="true" />
              <span>
                <strong>Byte &amp; Circuit PC Shop</strong>
                <small>
                  {byteShopStatus.isOpen
                    ? "Open · Walk-in RAM, DSL, LCD & Orion CDs"
                    : `Closed · ${byteShopStatus.hoursText}`}
                </small>
              </span>
            </button>
          )}

          <button
            type="button"
            className="bus-choice-card"
            onClick={onWalkToMotel}
          >
            <Footprints size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>
              <strong>Walk to Cedarway</strong>
              <small>{`${motelAccess.shortStatus} · ${motelWalkRoute.formattedDistance} · ${motelWalkRoute.travelMinutes}m walk`}</small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
