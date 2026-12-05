import { isSpanContextValid, logs, SeverityNumber, trace } from "@opentelemetry/api";

type LogLevel = "info" | "warn" | "error";

const SEVERITY_MAP: Record<LogLevel, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

function emitLog(
  level: LogLevel,
  message: string,
  fields: Record<string, string | number | boolean | undefined> = {}
) {
  const service = process.env.OTEL_SERVICE_NAME || "snooker-tracker";
  const span = trace.getActiveSpan();
  const spanCtx = span?.spanContext();
  const hasValidSpan = spanCtx && isSpanContextValid(spanCtx);

  const record: Record<string, unknown> = {
    ts: new Date().toISOString(),
    level,
    service,
    msg: message,
    ...(hasValidSpan
      ? { trace_id: spanCtx.traceId, span_id: spanCtx.spanId }
      : {}),
  };

  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) {
      record[key] = value;
    }
  }

  const line = JSON.stringify(record);
  if (level === "error") {
    console.error(line);
  } else {
    console.log(line);
  }

  try {
    const attributes: Record<string, string | number | boolean> = {
      "service.name": service,
    };
    if (hasValidSpan) {
      attributes.trace_id = spanCtx.traceId;
      attributes.span_id = spanCtx.spanId;
    }
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        attributes[key] = value;
      }
    }
    logs.getLogger(service).emit({
      severityNumber: SEVERITY_MAP[level],
      severityText: level.toUpperCase(),
      body: message,
      attributes,
    });
  } catch {
    // Ignore telemetry emission errors so logging never breaks requests
  }
}

export function logInfo(
  message: string,
  fields?: Record<string, string | number | boolean | undefined>
) {
  emitLog("info", message, fields);
}

export function logWarn(
  message: string,
  fields?: Record<string, string | number | boolean | undefined>
) {
  emitLog("warn", message, fields);
}

export function logError(
  message: string,
  err?: unknown,
  fields?: Record<string, string | number | boolean | undefined>
) {
  emitLog("error", message, {
    ...fields,
    error: err instanceof Error ? err.message : err !== undefined ? String(err) : undefined,
  });
}
