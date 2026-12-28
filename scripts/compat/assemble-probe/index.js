/**
 * CI-only bundle. It is installed into an isolated temporary profile by
 * scripts/compat/smoke.mjs and is not part of the published plugin files.
 *
 * The probe calls the running host's real systemPrompt.assemble({}) lazily
 * (no model request and no credentials). A successful same-origin response
 * proves that the composed system prompt contains our section and marker.
 */
export const API_PATH = '/api/work-preferences-ci-probe'

function sendJson(res, statusCode, payload) {
  if (res.writableEnded) return
  res.statusCode = statusCode
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(JSON.stringify(payload))
}

/** @param {any} ctx */
export function apply(ctx) {
  ctx.inject(['systemPrompt', 'webServer'], (child) => {
    child.effect(() => {
      const handler = async (req, res) => {
        try {
          const method = typeof req.method === 'string' ? req.method.toUpperCase() : 'GET'
          if (method !== 'GET') {
            sendJson(res, 405, { ok: false, error: 'Method not allowed' })
            return
          }
          const url = new URL(req.url || '/', 'http://127.0.0.1')
          const marker = url.searchParams.get('marker') || ''
          const assembly = await child.systemPrompt.assemble({})
          const serialized = JSON.stringify(assembly)
          sendJson(res, 200, {
            ok: true,
            sectionNameFound: serialized.includes('work-preferences:instructions'),
            markerMatched: marker.length > 0 && serialized.includes(marker),
            serializedLength: serialized.length,
          })
        } catch (error) {
          sendJson(res, 500, {
            ok: false,
            error: error && typeof error.message === 'string' ? error.message : String(error),
          })
        }
      }
      const dispose = child.webServer.register({ kind: 'exact', path: API_PATH, handler })
      return () => {
        try {
          if (typeof dispose === 'function') dispose()
          else if (dispose && typeof dispose.dispose === 'function') dispose.dispose()
        } catch {
          // The isolated CI process is about to exit; nothing else to clean up.
        }
      }
    }, 'work-preferences CI: assemble probe API')
  })
}
