import type { Context, Attributes, SpanKind } from "@opentelemetry/api";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { PgInstrumentation } from "@opentelemetry/instrumentation-pg";
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { NodeSDK } from "@opentelemetry/sdk-node";
import {
  BatchSpanProcessor,
  ParentBasedSampler,
  SamplingDecision,
  type Sampler,
  type SamplingResult,
} from "@opentelemetry/sdk-trace";

const HEALTH_PATH_RE = /\/api\/health(?:$|\?)/;

const healthFilteringRootSampler: Sampler = {
  shouldSample(
    _context: Context,
    _traceId: string,
    spanName: string,
    _spanKind: SpanKind,
    attributes: Attributes
  ): SamplingResult {
    const target =
      (attributes["url.path"] as string | undefined) ||
      (attributes["http.target"] as string | undefined) ||
      (attributes["http.route"] as string | undefined) ||
      spanName;
    if (typeof target === "string" && HEALTH_PATH_RE.test(target)) {
      return { decision: SamplingDecision.NOT_RECORD };
    }
    return { decision: SamplingDecision.RECORD_AND_SAMPLED };
  },
  toString() {
    return "HealthFilteringSampler";
  },
};

const globalForOtel = globalThis as unknown as { __otelSdkStarted?: boolean };

if (
  !globalForOtel.__otelSdkStarted &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  process.env.OTEL_EXPORTER_OTLP_ENDPOINT
) {
  globalForOtel.__otelSdkStarted = true;

  const serviceName = process.env.OTEL_SERVICE_NAME || "snooker-tracker";

  const sdk = new NodeSDK({
    serviceName,
    sampler: new ParentBasedSampler({ root: healthFilteringRootSampler }),
    spanProcessors: [
      new BatchSpanProcessor({ exporter: new OTLPTraceExporter() }),
    ],
    logRecordProcessors: [
      new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() }),
    ],
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter(),
        exportIntervalMillis: 15000,
      }),
    ],
    instrumentations: [
      new HttpInstrumentation({
        ignoreIncomingRequestHook: (req) => {
          const url = req.url || "";
          return (
            HEALTH_PATH_RE.test(url) ||
            url.includes("/_next/static") ||
            url.includes("/favicon.ico")
          );
        },
        headersToSpanAttributes: {
          server: {
            requestHeaders: ["x-request-id"],
          },
        },
      }),
      new PgInstrumentation({
        requireParentSpan: true,
        ignoreConnectSpans: true,
      }),
    ],
  });

  sdk.start();

  const shutdown = () => {
    void sdk.shutdown().catch(() => undefined);
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}
