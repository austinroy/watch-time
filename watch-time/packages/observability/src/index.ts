export type LogFields = Record<string, string | number | boolean | null | undefined>;

export function redactSensitiveFields(fields: LogFields): LogFields {
  const blocked = new Set(["password", "token", "sessionSecret", "rawPayload", "archive"]);
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, blocked.has(key) ? "[redacted]" : value])
  );
}
