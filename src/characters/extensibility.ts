export type StatId =
  | "intellect"
  | "charm"
  | "appearance"
  | "composure"
  | "savvy"
  | "starting_cash_cents";

export type ModifierOp = "add" | "multiply";

export interface StatModifier {
  readonly sourceId: string;
  readonly stat: StatId;
  readonly op: ModifierOp;
  readonly value: number;
  readonly expiresAtGameMinute?: number;
}

export type TypedCondition =
  | { readonly kind: "min_stat"; readonly stat: StatId; readonly min: number }
  | { readonly kind: "has_trait"; readonly traitId: string }
  | { readonly kind: "not_trait"; readonly traitId: string }
  | { readonly kind: "has_perk"; readonly perkId: string }
  | { readonly kind: "all"; readonly conditions: readonly TypedCondition[] }
  | { readonly kind: "any"; readonly conditions: readonly TypedCondition[] };

export interface ConditionContext {
  readonly stats: Readonly<Record<StatId, number>>;
  readonly traitIds: readonly string[];
  readonly perkIds: readonly string[];
}

export interface StatResolutionResult {
  readonly values: Readonly<Record<StatId, number>>;
  readonly appliedModifiers: readonly StatModifier[];
}

export function resolveEffectiveStats(
  baseStats: Readonly<Record<StatId, number>>,
  modifiers: readonly StatModifier[],
  currentGameMinute = 0,
): StatResolutionResult {
  const activeModifiers = modifiers.filter(
    (modifier) =>
      modifier.expiresAtGameMinute === undefined ||
      modifier.expiresAtGameMinute > currentGameMinute,
  );

  const values: Record<StatId, number> = { ...baseStats };

  for (const modifier of activeModifiers) {
    if (modifier.op === "add") {
      values[modifier.stat] = values[modifier.stat] + modifier.value;
    }
  }

  for (const modifier of activeModifiers) {
    if (modifier.op === "multiply") {
      values[modifier.stat] = Math.round(
        values[modifier.stat] * modifier.value,
      );
    }
  }

  return {
    values,
    appliedModifiers: activeModifiers,
  };
}

export function evaluateCondition(
  condition: TypedCondition,
  context: ConditionContext,
): boolean {
  switch (condition.kind) {
    case "min_stat":
      return context.stats[condition.stat] >= condition.min;
    case "has_trait":
      return context.traitIds.includes(condition.traitId);
    case "not_trait":
      return !context.traitIds.includes(condition.traitId);
    case "has_perk":
      return context.perkIds.includes(condition.perkId);
    case "all":
      return condition.conditions.every((child) =>
        evaluateCondition(child, context),
      );
    case "any":
      return condition.conditions.some((child) =>
        evaluateCondition(child, context),
      );
  }
}

export class DataRegistry<T> {
  private readonly entries = new Map<string, T>();
  private readonly getId: (item: T) => string;

  public constructor(getId: (item: T) => string, initialItems: readonly T[] = []) {
    this.getId = getId;
    this.merge(initialItems);
  }

  public register(item: T): void {
    const id = this.getId(item);
    if (!id || id.includes(":")) {
      throw new Error(
        `Invalid registry ID "${id}". Registry IDs must be non-empty and must not contain colons.`,
      );
    }
    this.entries.set(id, item);
  }

  public merge(items: readonly T[]): void {
    for (const item of items) {
      this.register(item);
    }
  }

  public get(id: string): T | null {
    return this.entries.get(id) ?? null;
  }

  public has(id: string): boolean {
    return this.entries.has(id);
  }

  public list(): readonly T[] {
    return Array.from(this.entries.values());
  }
}
