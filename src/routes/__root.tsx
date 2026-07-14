import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'otel-playground' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body
        style={{
          fontFamily: 'ui-monospace, monospace',
          background: '#0a0a0b',
          color: '#e4e4e7',
          margin: 0,
          padding: '3rem 2rem',
          lineHeight: 1.7,
        }}
      >
        {children}
        <Scripts />
      </body>
    </html>
  )
}
