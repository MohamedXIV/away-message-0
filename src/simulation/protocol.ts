import type { CharacterDraft } from "../characters/contracts";
import type {
  ItemLocation,
  TerminalDisposition,
} from "../items/contracts";
import type { DialogueTopicId } from "../narrative/dialogueSeam";
import type { NpcDefinition } from "../narrative/npcSchedules";
import type { ClockSpeedMultiplier, Weekday } from "./clock/worldClock";
import type { HudProjection, PlaceFocusProjection } from "./projections";

export type SimulationCommand =
  | { readonly type: "start_simulation" }
  | { readonly type: "stop_simulation" }
  | { readonly type: "set_clock_paused"; readonly paused: boolean }
  | {
      readonly type: "set_clock_speed";
      readonly speedMultiplier: ClockSpeedMultiplier;
    }
  | { readonly type: "advance_clock_minutes"; readonly minutes: number }
  | {
      readonly type: "travel_to_place";
      readonly placeId: string;
      readonly viewId?: string;
      readonly travelMinutes?: number;
    }
  | {
      readonly type: "take_bus";
      readonly lineId: string;
      readonly toStopId: string;
    }
  | { readonly type: "switch_view"; readonly viewId: string }
  | { readonly type: "enter_focus"; readonly focusId: string }
  | { readonly type: "exit_focus" }
  | {
      readonly type: "move_item";
      readonly itemInstanceId: string;
      readonly destination: ItemLocation;
    }
  | {
      readonly type: "dispose_item";
      readonly itemInstanceId: string;
      readonly disposition: TerminalDisposition;
    }
  | {
      readonly type: "buy_shop_item";
      readonly shopId: string;
      readonly definitionId: string;
    }
  | {
      readonly type: "order_parcel";
      readonly definitionId: string;
    }
  | {
      readonly type: "work_shift";
      readonly jobId: string;
    }
  | {
      readonly type: "apply_for_job";
      readonly jobId: string;
      readonly scheduledDays: readonly Weekday[];
    }
  | {
      readonly type: "request_exam_shift_pass";
      readonly jobId: string;
    }
  | {
      readonly type: "complete_interactive_shift";
      readonly jobId: string;
      readonly accuracyPercent: number;
      readonly rawTipsCents: number;
      readonly extraStudyScore: number;
      readonly mainCastVisitorId?: string | null;
      readonly mainCastAffinityDelta?: number;
      readonly silhouetteIdsMet?: readonly string[];
      readonly quickShift?: boolean;
    }
  | {
      readonly type: "interact_silhouette_npc";
      readonly silhouetteId: string;
      readonly choiceIndex: 0 | 1;
    }
  | {
      readonly type: "perform_activity";
      readonly activityId: string;
    }
  | {
      readonly type: "apply_character_draft";
      readonly draft: CharacterDraft;
    }
  | {
      readonly type: "talk_to_npc";
      readonly npcId: string;
      readonly topicId: DialogueTopicId;
    }
  | { readonly type: "close_dialogue" }
  | { readonly type: "pay_motel_rent" }
  | {
      readonly type: "adjust_cash";
      readonly deltaCents: number;
      readonly notice?: string;
    }
  | {
      readonly type: "apply_studio_npc_catalog";
      readonly npcs: readonly NpcDefinition[];
      readonly silent?: boolean;
    };

export type SimulationQuery =
  | { readonly type: "get_hud_projection" }
  | { readonly type: "get_place_focus_projection" };

export type SimulationEvent =
  | {
      readonly type: "hud_projection_updated";
      readonly projection: HudProjection;
    }
  | {
      readonly type: "day_rolled_over";
      readonly dayNumber: number;
      readonly weekday: Weekday;
    };

export type WorkerRequestMessage =
  | {
      readonly kind: "command";
      readonly requestId: string;
      readonly command: SimulationCommand;
    }
  | {
      readonly kind: "query";
      readonly requestId: string;
      readonly query: SimulationQuery;
    };

export type WorkerResponseMessage =
  | {
      readonly kind: "ack";
      readonly requestId: string;
      readonly ok: boolean;
      readonly errorMessage?: string;
    }
  | {
      readonly kind: "query_result";
      readonly requestId: string;
      readonly queryType: SimulationQuery["type"];
      readonly payload: HudProjection | PlaceFocusProjection;
    }
  | {
      readonly kind: "event";
      readonly event: SimulationEvent;
    };
