import { createFileRoute } from '@tanstack/react-router'

// Reproduces a real TanStack Start footgun: Response.redirect() returns a
// Response whose headers are immutable (per the Fetch spec). setCookie()
// registers a Set-Cookie header that the framework appends to the returned
// Response AFTER this handler returns — appending to immutable headers
// throws, so the browser gets {"status":500,"unhandled":true} and nothing
// in this file ever sees the error.
export const Route = createFileRoute('/bug')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { setCookie } = await import('@tanstack/react-start/server')

        setCookie('demo_session', crypto.randomUUID(), {
          httpOnly: true,
          path: '/',
        })

        return Response.redirect(new URL('/', new URL(request.url).origin), 302)
      },
    },
  },
})
