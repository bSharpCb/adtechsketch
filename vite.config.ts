import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Serves stamp logos from our own origin: GET /favicon?domain=example.com
//
// Google's favicon service sends no CORS headers, so tldraw's image export
// can't read those images and embeds a broken one instead (which collapses the
// logo box and shifts the stamp's text). Fetching server-side and serving
// same-origin lets exports embed the real logo.
function faviconProxy(): Plugin {
  const cache = new Map<string, { type: string; body: Buffer }>()

  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    if (!req.url?.startsWith('/favicon?')) return next()
    const domain = new URL(req.url, 'http://localhost').searchParams.get('domain') ?? ''
    // Bare hostnames only — this must not become an open proxy.
    if (!/^[a-z0-9.-]{1,253}$/i.test(domain)) {
      res.statusCode = 400
      return res.end()
    }
    try {
      let hit = cache.get(domain)
      if (!hit) {
        const upstream = await fetch(
          `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`,
        )
        const type = upstream.headers.get('content-type') ?? ''
        if (!upstream.ok || !type.startsWith('image/')) throw new Error(`upstream ${upstream.status}`)
        hit = { type, body: Buffer.from(await upstream.arrayBuffer()) }
        cache.set(domain, hit)
      }
      res.setHeader('Content-Type', hit.type)
      res.setHeader('Cache-Control', 'public, max-age=86400')
      res.end(hit.body)
    } catch {
      res.statusCode = 502
      res.end()
    }
  }

  return {
    name: 'boardsharp-favicon-proxy',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}

export default defineConfig({
  plugins: [react(), faviconProxy()],
})
