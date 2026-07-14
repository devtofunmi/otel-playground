import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'

// A deliberately multi-step server function so the trace waterfall has
// something to say: two fake I/O waits plus a real outbound HTTP call,
// each visible as its own span (the fetch via undici auto-instrumentation,
// the waits via manual spans).
const getSlowData = createServerFn({ method: 'GET' }).handler(async () => {
  const { trace } = await import('@opentelemetry/api')
  const tracer = trace.getTracer('otel-playground')

  const wait = (label: string, ms: number) =>
    tracer.startActiveSpan(label, async (span) => {
      await new Promise((resolve) => setTimeout(resolve, ms))
      span.end()
    })

  await wait('load-user-session', 120)
  await wait('query-database', 340)

  const response = await fetch('https://api.github.com/zen')
  const zen = await response.text()

  return { zen }
})

export const Route = createFileRoute('/slow')({
  loader: () => getSlowData(),
  component: SlowPage,
})

function SlowPage() {
  const { zen } = Route.useLoaderData()

  return (
    <main style={{ maxWidth: 640, margin: '0 auto' }}>
      <h1>/slow</h1>
      <p style={{ color: '#a1a1aa' }}>
        This page waited on two fake I/O steps and one real GitHub API call.
        The whole journey is one trace in SigNoz.
      </p>
      <blockquote style={{ color: '#fbbf24' }}>{zen}</blockquote>
      <a href="/" style={{ color: '#fbbf24' }}>
        back
      </a>
    </main>
  )
}
