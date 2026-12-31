import { getClockParts } from "../simulation/clock/worldClock";
import { getHardwareCatalogPart } from "./hardwareSystem";

export type CourierSellerKind = "techmart" | "bidbay";

export type CourierOrderStatus =
  | "processing"
  | "out_for_delivery"
  | "delivered_to_mailbox"
  | "collected";

export interface CourierOrder {
  readonly orderId: string;
  readonly seller: CourierSellerKind;
  readonly sellerDisplayName: string;
  readonly partId: string;
  readonly partDisplayName: string;
  readonly priceCents: number;
  readonly placedGameMinute: number;
  readonly etaGameMinute: number;
  readonly etaSummary: string;
  readonly status: CourierOrderStatus;
}

export interface PhysicalParcel {
  readonly parcelId: string;
  readonly orderId: string;
  readonly senderLabel: string;
  readonly partId: string;
  readonly partDisplayName: string;
  readonly deliveredGameMinute: number;
  readonly collected: boolean;
}

export type PhysicalLetterKind =
  | "motel_notice"
  | "shop_flyer"
  | "friend_note"
  | "signed_crush"
  | "anonymous_crush";

export interface PhysicalLetter {
  readonly letterId: string;
  readonly kind: PhysicalLetterKind;
  readonly envelopeLabel: string;
  readonly senderLabel: string;
  readonly anonymous: boolean;
  readonly fromCharacterId: string | null;
  readonly subject: string;
  readonly body: string;
  readonly deliveredDay: number;
  readonly read: boolean;
  readonly hintUrl?: string;
}

export interface HallwayMailboxState {
  readonly orders: readonly CourierOrder[];
  readonly parcels: readonly PhysicalParcel[];
  readonly letters: readonly PhysicalLetter[];
  readonly nextOrderSeq: number;
  readonly deliveredStoryLetterIds: readonly string[];
}

export interface HardwareShopHoursStatus {
  readonly isOpen: boolean;
  readonly label: string;
  readonly hoursText: string;
}

const MINUTES_PER_DAY = 1440;

export function getByteAndCircuitShopStatus(
  currentGameMinute: number,
): HardwareShopHoursStatus {
  const clock = getClockParts(currentGameMinute);
  const isSunday = clock.weekday === "Sunday";
  const inHours = clock.minuteOfDay >= 600 && clock.minuteOfDay < 1200; // 10:00 - 20:00
  const isOpen = !isSunday && inHours;
  return {
    isOpen,
    label: isOpen
      ? "Open Now — Counter Service Available"
      : isSunday
        ? "Closed Sunday — Reopens Monday 10:00"
        : "Closed — Open Mon–Sat 10:00 to 20:00",
    hoursText: "Mon–Sat 10:00–20:00 · Closed Sun",
  };
}

/**
 * Computes a realistic, deterministic business-day courier ETA:
 * - No instant magic delivery ever.
 * - Mon–Sat dispatch cutoff is 16:00 (minute 960).
 *   - TechMart before 16:00 Mon–Sat: same-day courier in 3 to 5 game hours (180–300 min), clamped to 19:30.
 *   - TechMart after 16:00 or on Sunday: next business day (Mon–Sat) between 10:30 and 12:30.
 * - BidBay used listings take +1 extra business day via local parcel post.
 */
export function computeBusinessDayCourierEta(
  placedGameMinute: number,
  seller: CourierSellerKind,
  orderSeq: number,
): { readonly etaGameMinute: number; readonly etaSummary: string } {
  const clock = getClockParts(placedGameMinute);
  const jitterMinutes = ((orderSeq * 37) % 121); // 0..120 min deterministic spread

  const findNextBusinessDayStart = (fromDayIndex: number, extraBusinessDays: number): number => {
    let dayIdx = fromDayIndex;
    let remaining = extraBusinessDays;
    while (remaining > 0) {
      dayIdx += 1;
      const probeClock = getClockParts(dayIdx * MINUTES_PER_DAY + 600);
      if (probeClock.weekday !== "Sunday") {
        remaining -= 1;
      }
    }
    return dayIdx;
  };

  const currentDayIndex = Math.floor(placedGameMinute / MINUTES_PER_DAY);
  const isSunday = clock.weekday === "Sunday";
  const beforeCutoff = clock.minuteOfDay < 960; // 16:00

  let etaGameMinute: number;

  if (seller === "techmart" && !isSunday && beforeCutoff) {
    // Same-day local van: 3h to 5h (180..300 min), earliest 10:30
    const earliest = Math.max(clock.minuteOfDay + 180 + (jitterMinutes % 90), 630);
    if (earliest <= 1170) {
      // Arrives by 19:30 same day
      etaGameMinute = currentDayIndex * MINUTES_PER_DAY + earliest;
    } else {
      const nextBizDay = findNextBusinessDayStart(currentDayIndex, 1);
      etaGameMinute = nextBizDay * MINUTES_PER_DAY + 630 + (jitterMinutes % 90);
    }
  } else if (seller === "techmart") {
    // Ordered evening or Sunday -> next business morning (10:30 - 12:30)
    const nextBizDay = findNextBusinessDayStart(currentDayIndex, 1);
    etaGameMinute = nextBizDay * MINUTES_PER_DAY + 630 + jitterMinutes;
  } else {
    // BidBay seller ships via Alderbrook Post: +1 business day (or +2 if after cutoff/Sunday)
    const businessDaysToAdd = !isSunday && beforeCutoff ? 1 : 2;
    const targetDay = findNextBusinessDayStart(currentDayIndex, businessDaysToAdd);
    etaGameMinute = targetDay * MINUTES_PER_DAY + 660 + jitterMinutes;
  }

  const etaClock = getClockParts(etaGameMinute);
  const sameDay = etaClock.dayNumber === clock.dayNumber;
  const etaSummary = sameDay
    ? `Today (${etaClock.weekday}) around ${etaClock.formattedTime}`
    : `Day ${etaClock.dayNumber} (${etaClock.weekday}) around ${etaClock.formattedTime}`;

  return { etaGameMinute, etaSummary };
}

export function createInitialHallwayMailboxState(): HallwayMailboxState {
  return {
    orders: [],
    parcels: [],
    nextOrderSeq: 1,
    deliveredStoryLetterIds: ["letter_seed_motel_welcome", "letter_seed_byte_flyer"],
    letters: [
      {
        letterId: "letter_seed_motel_welcome",
        kind: "motel_notice",
        envelopeLabel: "Cedarway Front Desk — Room 206",
        senderLabel: "Cedarway Motel Management",
        anonymous: false,
        fromCharacterId: null,
        subject: "Room 206 Mailbox & Parcel Rack",
        body: "Welcome to Cedarway Motel. Letters and courier boxes addressed to Room 206 are placed here on the Upper Landing rack. Please collect parcels promptly — no courier deliveries run on Sundays.",
        deliveredDay: 1,
        read: false,
      },
      {
        letterId: "letter_seed_byte_flyer",
        kind: "shop_flyer",
        envelopeLabel: "Glossy Blue Flyer — Alder Ave.",
        senderLabel: "Alderbrook Byte & Circuit",
        anonymous: false,
        fromCharacterId: null,
        subject: "Walk-In PC Parts & Orion OS 6.0 Upgrade Discs!",
        body: "Tired of waiting on 56k dial-up or out-of-memory errors? Visit Alderbrook Byte & Circuit on Alder Ave. (Mon–Sat 10:00–20:00) for DDR RAM sticks, IDE drives, DSL adapters, flat CRTs, and official Orion OS 6.0 install CDs. Remember: always shut down your tower before opening the side panel!",
        deliveredDay: 1,
        read: false,
        hintUrl: "techmart.local",
      },
    ],
  };
}

export function placeOnlineHardwareOrder(
  state: HallwayMailboxState,
  params: {
    readonly seller: CourierSellerKind;
    readonly partId: string;
    readonly priceCents: number;
    readonly placedGameMinute: number;
  },
): {
  readonly state: HallwayMailboxState;
  readonly order: CourierOrder;
} {
  const part = getHardwareCatalogPart(params.partId);
  const seq = state.nextOrderSeq;
  const orderId = `ord_${params.seller}_${seq}`;
  const { etaGameMinute, etaSummary } = computeBusinessDayCourierEta(
    params.placedGameMinute,
    params.seller,
    seq,
  );
  const sellerDisplayName =
    params.seller === "techmart"
      ? "TechMart Local Courier"
      : "BidBay Seller via Alderbrook Post";

  const order: CourierOrder = {
    orderId,
    seller: params.seller,
    sellerDisplayName,
    partId: params.partId,
    partDisplayName: part?.displayName ?? params.partId,
    priceCents: params.priceCents,
    placedGameMinute: params.placedGameMinute,
    etaGameMinute,
    etaSummary,
    status: "processing",
  };

  return {
    order,
    state: {
      ...state,
      orders: [order, ...state.orders],
      nextOrderSeq: seq + 1,
    },
  };
}

const SCHEDULED_PHYSICAL_LETTERS: readonly {
  readonly letterId: string;
  readonly minDay: number;
  readonly minMinuteOfDay: number;
  readonly letter: Omit<PhysicalLetter, "deliveredDay" | "read">;
}[] = [
  {
    letterId: "letter_amara_room211",
    minDay: 2,
    minMinuteOfDay: 540,
    letter: {
      letterId: "letter_amara_room211",
      kind: "friend_note",
      envelopeLabel: "Cream Envelope · 'To Room 206' in neat ink",
      senderLabel: "Amara (Room 211)",
      anonymous: false,
      fromCharacterId: "npc_amara",
      subject: "Scanned my cedar-rain roll!",
      body: "Hey neighbor! I finally got my 35mm autumn shots scanned onto my MyPlace page (myplace.local/amara). Fair warning: the raw gallery archive needs PhotoBox 3.0 to open properly—Tariq told me it only runs on Orion 6.0 with at least 768 MB RAM. Drop by Lantern & Steam or ping me on Pulse (@film35_211) once you're set up! — Amara",
      hintUrl: "myplace.local/amara",
    },
  },
  {
    letterId: "letter_anon_crush_october",
    minDay: 3,
    minMinuteOfDay: 660,
    letter: {
      letterId: "letter_anon_crush_october",
      kind: "anonymous_crush",
      envelopeLabel: "Folded Notebook Paper · Sealed with cedar-leaf sticker",
      senderLabel: "Unsigned (No Return Address)",
      anonymous: true,
      fromCharacterId: null,
      subject: "You probably won't guess who left this",
      body: "Saw the blue glow of your CRT from the courtyard last night while the mist was rolling over Alder Ave. You've been working way harder than anyone at Alderbrook High realizes. Don't forget to take a breather with something warm—and check NightBoard's late-night music thread if you're still awake tonight. — Someone who saves you a seat",
      hintUrl: "nightboard.local",
    },
  },
  {
    letterId: "letter_nora_signed_sketch",
    minDay: 5,
    minMinuteOfDay: 720,
    letter: {
      letterId: "letter_nora_signed_sketch",
      kind: "signed_crush",
      envelopeLabel: "Heavy Sketchbook Cardstock · Smells faintly of cardamom",
      senderLabel: "Nora",
      anonymous: false,
      fromCharacterId: "npc_lena",
      subject: "Left a little ink sketch for your desk",
      body: "I walked past Cedarway after my café afternoon and couldn't resist slipping this into Box 206 instead of waiting for Pulse to reconnect. I sketched the view of the motel neon reflected in a puddle—thought it might keep your desk company during midterm studying. Next cup of spiced tea is on me. — Nora",
      hintUrl: "myplace.local/nora",
    },
  },
];

export function advanceCourierAndMailboxClock(
  state: HallwayMailboxState,
  currentGameMinute: number,
): {
  readonly state: HallwayMailboxState;
  readonly newlyDeliveredParcels: readonly PhysicalParcel[];
  readonly newlyDeliveredLetters: readonly PhysicalLetter[];
} {
  const clock = getClockParts(currentGameMinute);
  const newlyDeliveredParcels: PhysicalParcel[] = [];
  const nextParcels = [...state.parcels];

  const nextOrders = state.orders.map((order): CourierOrder => {
    if (order.status === "delivered_to_mailbox" || order.status === "collected") {
      return order;
    }

    if (currentGameMinute >= order.etaGameMinute) {
      const parcel: PhysicalParcel = {
        parcelId: `parcel_${order.orderId}`,
        orderId: order.orderId,
        senderLabel: order.sellerDisplayName,
        partId: order.partId,
        partDisplayName: order.partDisplayName,
        deliveredGameMinute: currentGameMinute,
        collected: false,
      };
      nextParcels.unshift(parcel);
      newlyDeliveredParcels.push(parcel);
      return { ...order, status: "delivered_to_mailbox" };
    }

    const totalWait = Math.max(1, order.etaGameMinute - order.placedGameMinute);
    const elapsed = currentGameMinute - order.placedGameMinute;
    if (elapsed >= totalWait * 0.5 && order.status === "processing") {
      return { ...order, status: "out_for_delivery" };
    }

    return order;
  });

  const newlyDeliveredLetters: PhysicalLetter[] = [];
  const nextDeliveredStoryIds = [...state.deliveredStoryLetterIds];
  const nextLetters = [...state.letters];

  for (const scheduled of SCHEDULED_PHYSICAL_LETTERS) {
    if (nextDeliveredStoryIds.includes(scheduled.letterId)) {
      continue;
    }
    if (
      clock.dayNumber > scheduled.minDay ||
      (clock.dayNumber === scheduled.minDay &&
        clock.minuteOfDay >= scheduled.minMinuteOfDay)
    ) {
      const delivered: PhysicalLetter = {
        ...scheduled.letter,
        deliveredDay: clock.dayNumber,
        read: false,
      };
      nextLetters.unshift(delivered);
      nextDeliveredStoryIds.push(scheduled.letterId);
      newlyDeliveredLetters.push(delivered);
    }
  }

  return {
    state: {
      ...state,
      orders: nextOrders,
      parcels: nextParcels,
      letters: nextLetters,
      deliveredStoryLetterIds: nextDeliveredStoryIds,
    },
    newlyDeliveredParcels,
    newlyDeliveredLetters,
  };
}

export function collectParcelFromMailbox(
  state: HallwayMailboxState,
  parcelId: string,
): {
  readonly state: HallwayMailboxState;
  readonly collectedParcel: PhysicalParcel | null;
} {
  const target = state.parcels.find((p) => p.parcelId === parcelId && !p.collected);
  if (!target) {
    return { state, collectedParcel: null };
  }

  return {
    collectedParcel: target,
    state: {
      ...state,
      parcels: state.parcels.map((p) =>
        p.parcelId === parcelId ? { ...p, collected: true } : p,
      ),
      orders: state.orders.map((o) =>
        o.orderId === target.orderId ? { ...o, status: "collected" } : o,
      ),
    },
  };
}

export function markMailboxLetterRead(
  state: HallwayMailboxState,
  letterId: string,
): HallwayMailboxState {
  return {
    ...state,
    letters: state.letters.map((letter) =>
      letter.letterId === letterId ? { ...letter, read: true } : letter,
    ),
  };
}

export function countUnreadMailboxItems(state: HallwayMailboxState): {
  readonly uncollectedParcels: number;
  readonly unreadLetters: number;
  readonly activeOrders: number;
  readonly totalBadge: number;
} {
  const uncollectedParcels = state.parcels.filter((p) => !p.collected).length;
  const unreadLetters = state.letters.filter((l) => !l.read).length;
  const activeOrders = state.orders.filter(
    (o) => o.status === "processing" || o.status === "out_for_delivery",
  ).length;
  return {
    uncollectedParcels,
    unreadLetters,
    activeOrders,
    totalBadge: uncollectedParcels + unreadLetters,
  };
}
