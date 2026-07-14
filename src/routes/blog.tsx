import { createFileRoute } from '@tanstack/react-router'

// Serves the pre-rendered blog page (public/blog/index.html) at /blog.
// The images it references live in public/blog/blog-assets/, which the
// static file handler serves directly.
export const Route = createFileRoute('/blog')({
  server: {
    handlers: {
      GET: async () => {
        const [{ readFile }, { join }] = await Promise.all([
          import('node:fs/promises'),
          import('node:path'),
        ])
        const html = await readFile(
          join(process.cwd(), 'public', 'blog', 'index.html'),
          'utf8',
        )

        return new Response(html, {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        })
      },
    },
  },
})
