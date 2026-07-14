# otel-playground

A tiny [TanStack Start](https://tanstack.com/start) app instrumented with
[OpenTelemetry](https://opentelemetry.io) ("OTel"), exporting traces to a
self-hosted [SigNoz](https://signoz.io). Built as a hands-on sandbox — hence
"playground" — to learn how distributed tracing actually works, and as the
companion code for a blog post about it.

## The idea in one sentence

The app reports everything it does (as **spans** — timed steps grouped into
**traces**, one per request) to SigNoz, so when something breaks or is slow
you can *see* what happened instead of guessing.

```
Browser → otel-playground (localhost:3001)
             └─ instrumentation.mjs records spans
                  └─ POSTs them to localhost:4318 (SigNoz OTel collector, Docker)
                       └─ stored in ClickHouse (Docker)
                            └─ viewed in the SigNoz UI (localhost:8080)
```

## The routes — each one demonstrates one thing

| Route | What it shows |
|---|---|
| `/slow` | Where time goes inside a request: two manual spans (`load-user-session` 120ms, `query-database` 340ms) plus a real outbound GitHub API call, all nested in one trace waterfall. |
| `/bug` | An **invisible failure**. Sets a cookie, then returns `Response.redirect()` — whose headers are immutable per the Fetch spec. The framework appends the `Set-Cookie` header *after* the handler returns, throws `TypeError: immutable`, and the browser gets an opaque `{"status":500,"unhandled":true}`. Your own try/catch never fires. The trace still records it as an error span. |
| `/fixed` | The same logic done right: `new Response(null, { status: 302, headers: { location } })` keeps headers mutable, so the cookie merge works. |
| `/crash` | A **properly instrumented failure**: catches its own error, calls `span.recordException(err)` and sets error status. Unlike `/bug`, this one appears in SigNoz's Exceptions tab with a stack trace. |

The `/bug` vs `/crash` contrast is the point of the whole repo:
**span-status errors and recorded exceptions are different signals.** An error
your code never sees (like `/bug`) can never be reported by your code — only
the surrounding trace catches it.

## How the instrumentation works

Everything lives in [`instrumentation.mjs`](./instrumentation.mjs), preloaded
into the dev server via `NODE_OPTIONS=--import` (see the `dev` script in
`package.json`):

- `NodeSDK` from `@opentelemetry/sdk-node` starts the tracing machinery.
- `getNodeAutoInstrumentations()` auto-records incoming HTTP requests and
  outgoing `fetch` calls — no code changes needed for those.
- An `ignoreIncomingRequestHook` filters out Vite dev-server noise
  (`/@vite/...`, assets) so traces stay readable.
- The OTLP exporter POSTs spans to `http://localhost:4318` — the only
  SigNoz-specific thing in the app. Point it anywhere else that speaks
  OpenTelemetry and nothing else changes.

Manual spans (in `/slow` and `/crash`) are plain OpenTelemetry API calls:

```ts
const tracer = trace.getTracer('otel-playground')
await tracer.startActiveSpan('query-database', async (span) => {
  await work()
  span.end()
})
```

## Running it

Prerequisites: Node 20+, Docker Desktop.

**1. Start SigNoz** (self-hosted, ~3GB of images on first run):

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/SigNoz/signoz.git
cd signoz && git sparse-checkout set deploy && git checkout v0.99.0
cd deploy/docker
docker compose up -d
```

**2. Create the admin account** at http://localhost:8080 — do this FIRST.
The collector's OTLP ports (4317/4318) refuse connections until an
organization exists (the collector is OpAMP-managed and can't register
without one — the server logs `cannot create agent without orgId`).
Spans sent before this are silently dropped.

**3. Start the app:**

```bash
npm install
npm run dev
```

**4. Generate telemetry:** visit http://localhost:3001 and click through
`/slow`, `/bug`, `/fixed`, `/crash` a few times.

**5. Look at it:** http://localhost:8080 → Services → `otel-playground`,
then the Traces Explorer and the Exceptions tab.

## Pitfalls discovered along the way

1. **OTLP ports stay closed until the first SigNoz account exists** (step 2
   above).
2. **Vite dev mode runs app code in a worker process** behind an internal
   proxy — so each trace contains two server GET spans, stitched across
   process boundaries by OpenTelemetry context propagation. Neat to see;
   disappears in a production build.
3. **The Exceptions tab only shows recorded exceptions.** A 500 alone marks
   the span as an error (and feeds the error-rate chart) but creates no
   exception event — that requires `recordException`.
4. SigNoz's new Foundry installer says Windows is unsupported; the Docker
   Compose files at tag `v0.99.0` (the current release) work fine on
   Windows via Docker Desktop.
