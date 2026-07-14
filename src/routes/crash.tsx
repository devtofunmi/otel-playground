import { createFileRoute } from '@tanstack/react-router'

// The counterpart to /bug: a failure that is CORRECTLY instrumented.
// The handler catches its own error, records it on the active span with
// recordException, marks the span as errored, and returns a clean 500.
// Unlike /bug, this failure shows up in SigNoz's Exceptions tab with a
// full stack trace.
export const Route = createFileRoute('/crash')({
  server: {
    handlers: {
      GET: async () => {
        const { SpanStatusCode, trace } = await import('@opentelemetry/api')
        const tracer = trace.getTracer('otel-playground')

        return tracer.startActiveSpan('process-payment', async (span) => {
          try {
            await new Promise((resolve) => setTimeout(resolve, 80))

            throw new TypeError(
              "Cannot read properties of undefined (reading 'amount')",
            )
          } catch (error) {
            span.recordException(error as Error)
            span.setStatus({
              code: SpanStatusCode.ERROR,
              message: (error as Error).message,
            })

            return new Response(
              JSON.stringify({ error: 'payment processing failed' }),
              {
                status: 500,
                headers: { 'content-type': 'application/json' },
              },
            )
          } finally {
            span.end()
          }
        })
      },
    },
  },
})
