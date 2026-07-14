// OpenTelemetry setup, preloaded into the dev server via NODE_OPTIONS --import.
// Sends traces to a local SigNoz OTLP endpoint (http://localhost:4318).
import { NodeSDK } from '@opentelemetry/sdk-node'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http'
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { BatchLogRecordProcessor } from '@opentelemetry/sdk-logs'

// Vite dev-server internals produce a lot of asset requests; keep traces
// focused on actual application routes.
const NOISY_PATHS = [/^\/@/, /node_modules/, /^\/_build/, /\.vite/, /favicon/, /\.css/, /\.js\b/, /\.map\b/]

const sdk = new NodeSDK({
  serviceName: process.env.OTEL_SERVICE_NAME ?? 'otel-playground',
  traceExporter: new OTLPTraceExporter({
    url: 'http://localhost:4318/v1/traces',
  }),
  logRecordProcessors: [
    new BatchLogRecordProcessor(
      new OTLPLogExporter({ url: 'http://localhost:4318/v1/logs' }),
    ),
  ],
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-fs': { enabled: false },
      '@opentelemetry/instrumentation-http': {
        ignoreIncomingRequestHook: (request) => {
          const url = request.url ?? ''
          return NOISY_PATHS.some((pattern) => pattern.test(url))
        },
      },
    }),
  ],
})

sdk.start()
console.log('[otel] instrumentation started, exporting to http://localhost:4318')

process.on('SIGTERM', () => {
  sdk.shutdown().finally(() => process.exit(0))
})
