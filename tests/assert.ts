export interface TestCase {
  readonly name: string;
  readonly run: () => void | Promise<void>;
}

export function assertEqual<T>(actual: T, expected: T, label?: string): void {
  if (!Object.is(actual, expected)) {
    const prefix = label ? `${label}: ` : "";
    throw new Error(
      `${prefix}Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`,
    );
  }
}

export function assertDeepEqual(
  actual: unknown,
  expected: unknown,
  label?: string,
): void {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);

  if (actualJson !== expectedJson) {
    const prefix = label ? `${label}: ` : "";
    throw new Error(
      `${prefix}Expected ${expectedJson}, received ${actualJson}`,
    );
  }
}

export function assertTrue(condition: boolean, label?: string): void {
  if (!condition) {
    throw new Error(label ?? "Expected condition to be true");
  }
}

export function assertThrows(fn: () => void, label?: string): void {
  let threw = false;

  try {
    fn();
  } catch {
    threw = true;
  }

  if (!threw) {
    throw new Error(label ?? "Expected function to throw an error");
  }
}
