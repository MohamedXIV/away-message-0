import type { CharacterExpression } from "../characters/contracts";
import type { RelationshipTier } from "./dialogueSeam";
import type { SemanticMoodId } from "../simulation/needsAndMood";
import type { WeatherCondition } from "../world/weatherEngine";

/**
 * Reality Envelope:
 * Grounded world-truth snapshot passed into Ink storylets and any optional
 * AI dialogue realizer so dialogue never contradicts canonical time, weather,
 * place, or relationship state.
 */
export interface RealityEnvelope {
  readonly dayNumber: number;
  readonly formattedTime: string;
  readonly placeId: string;
  readonly spaceId: string | null;
  readonly weather: WeatherCondition;
  readonly playerMood: SemanticMoodId;
  readonly playerEnergy: number;
  readonly playerHunger: number;
  readonly playerStress: number;
  readonly studentRank: number | null;
  readonly npcId: string | null;
  readonly relationshipTier: RelationshipTier | null;
  readonly knownFactIds: readonly string[];
}

export interface InkStoryletChoice {
  readonly choiceId: string;
  readonly label: string;
  readonly nextKnotId: string | null;
  readonly stressDelta?: number;
  readonly socialDelta?: number;
}

export interface InkStoryletNode {
  readonly knotId: string;
  readonly title: string;
  readonly speakerName: string;
  readonly expression: CharacterExpression;
  readonly requiredPlaceId?: string;
  readonly requiredWeather?: WeatherCondition;
  readonly requiredMood?: SemanticMoodId;
  readonly text: string;
  readonly choices: readonly InkStoryletChoice[];
}

export const INITIAL_INK_STORYLETS: readonly InkStoryletNode[] = [
  {
    knotId: "knot_rainy_library_study",
    title: "Rain on the Library Windows",
    speakerName: "Classmate",
    expression: "happy",
    requiredPlaceId: "place_school",
    requiredWeather: "light_rain",
    text: "Hear that rain against the glass? Nobody's rushing home right now—good excuse to grab the library terminal and knock out our review sheet.",
    choices: [
      {
        choiceId: "choice_study_together",
        label: "Split the review sheet together",
        nextKnotId: null,
        stressDelta: -8,
        socialDelta: 10,
      },
      {
        choiceId: "choice_listen_rain",
        label: "Take a quiet five-minute breather first",
        nextKnotId: null,
        stressDelta: -12,
        socialDelta: 4,
      },
    ],
  },
  {
    knotId: "knot_late_night_stress",
    title: "Senior-Year Burnout Check",
    speakerName: "Inner Voice",
    expression: "tired",
    requiredPlaceId: "place_home",
    requiredMood: "stressed",
    text: "Your shoulders are tight and the CRT hum feels louder than usual. Pushing through exhaustion won't help your exam score tomorrow.",
    choices: [
      {
        choiceId: "choice_step_away",
        label: "Step away from the desk and get some rest",
        nextKnotId: null,
        stressDelta: -15,
      },
      {
        choiceId: "choice_grab_snack",
        label: "Walk down to the Corner Mart for a snack",
        nextKnotId: null,
        stressDelta: -6,
      },
    ],
  },
  {
    knotId: "knot_hometown_afternoon",
    title: "Autumn Breeze on Route 1",
    speakerName: "Corner Mart Clerk",
    expression: "happy",
    requiredPlaceId: "place_neighborhood",
    text: "Quiet afternoon in Hometown. If you're heading up to the school library, grab a cold drink before the Route 1 bus pulls in.",
    choices: [
      {
        choiceId: "choice_chat_clerk",
        label: "Chat about the neighborhood news",
        nextKnotId: null,
        socialDelta: 8,
        stressDelta: -4,
      },
    ],
  },
];

export function selectAvailableStorylets(
  envelope: RealityEnvelope,
  storylets: readonly InkStoryletNode[] = INITIAL_INK_STORYLETS,
): readonly InkStoryletNode[] {
  return storylets.filter((node) => {
    if (node.requiredPlaceId && node.requiredPlaceId !== envelope.placeId) {
      return false;
    }
    if (node.requiredWeather && node.requiredWeather !== envelope.weather) {
      return false;
    }
    if (node.requiredMood && node.requiredMood !== envelope.playerMood) {
      return false;
    }
    return true;
  });
}

/**
 * Guardrail for optional AI-assisted dialogue: rejects obvious contradictions
 * against the canonical RealityEnvelope (e.g., claiming sunny weather during rain).
 */
export function validateUtteranceAgainstEnvelope(
  text: string,
  envelope: RealityEnvelope,
): { readonly ok: boolean; readonly violations: readonly string[] } {
  const lower = text.toLowerCase();
  const violations: string[] = [];

  if (
    envelope.weather === "light_rain" &&
    (lower.includes("not a cloud in the sky") || lower.includes("bright sunny"))
  ) {
    violations.push("weather_contradiction_rain_vs_sunny");
  }
  if (
    envelope.weather === "clear" &&
    (lower.includes("pouring rain") || lower.includes("heavy rain"))
  ) {
    violations.push("weather_contradiction_clear_vs_rain");
  }

  return {
    ok: violations.length === 0,
    violations,
  };
}
