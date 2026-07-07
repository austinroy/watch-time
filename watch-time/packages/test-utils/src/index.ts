export function makeTestId(prefix = "test"): string {
  return `${prefix}_${crypto.randomUUID()}`;
}
