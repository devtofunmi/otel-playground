import { createFileRoute } from '@tanstack/react-router'

// The fix for /bug: build the redirect by hand so its headers stay mutable
// and the framework can append the Set-Cookie header without throwing.
export const Route = createFileRoute('/fixed')({
  server: {
    handlers: {
      GET: async () => {
        const { setCookie } = await import('@tanstack/react-start/server')

        setCookie('demo_session', crypto.randomUUID(), {
          httpOnly: true,
          path: '/',
        })

        return new Response(null, {
          status: 302,
          headers: { location: '/' },
        })
      },
    },
  },
})
