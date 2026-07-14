import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

const linkStyle = {
  display: 'block',
  color: '#fbbf24',
  marginTop: '0.75rem',
}

function Home() {
  return (
    <main style={{ maxWidth: 640, margin: '0 auto' }}>
      <h1>otel-playground</h1>
      <p style={{ color: '#a1a1aa' }}>
        A tiny TanStack Start app instrumented with OpenTelemetry, exporting
        traces to a self-hosted SigNoz. Each link below produces a different
        kind of trace.
      </p>

      <a href="/bug" style={linkStyle}>
        /bug — a redirect that sets a cookie and blows up with an opaque 500
      </a>
      <a href="/fixed" style={linkStyle}>
        /fixed — the same redirect, done correctly
      </a>
      <a href="/slow" style={linkStyle}>
        /slow — a multi-step request worth tracing (delays + outbound fetch)
      </a>
    </main>
  )
}
