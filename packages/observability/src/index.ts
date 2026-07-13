export type LogFields = Record<string, string | number | boolean | null | undefined>;

export function redactSensitiveFields(fields: LogFields): LogFields {
  const blocked = new Set(["password", "token", "access_token", "authorization", "sessionSecret", "rawPayload", "archive"]);
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, blocked.has(key) ? "[redacted]" : value])
  );
}

export type LogLevel = "trace" | "debug" | "info" | "warn" | "error" | "fatal";
const priorities: Record<LogLevel, number> = { trace: 10, debug: 20, info: 30, warn: 40, error: 50, fatal: 60 };

export function createLogger(service: string, minimumLevel: LogLevel = "info") {
  function write(level: LogLevel, message: string, fields: LogFields = {}) {
    if (priorities[level] < priorities[minimumLevel]) return;
    const output = JSON.stringify({ timestamp: new Date().toISOString(), level, service, message, ...redactSensitiveFields(fields) });
    (level === "error" || level === "fatal" ? console.error : console.log)(output);
  }
  return {
    trace: (message:string,fields?:LogFields)=>write("trace",message,fields), debug: (message:string,fields?:LogFields)=>write("debug",message,fields),
    info: (message:string,fields?:LogFields)=>write("info",message,fields), warn: (message:string,fields?:LogFields)=>write("warn",message,fields),
    error: (message:string,fields?:LogFields)=>write("error",message,fields), fatal: (message:string,fields?:LogFields)=>write("fatal",message,fields)
  };
}
