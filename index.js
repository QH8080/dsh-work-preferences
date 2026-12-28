import os from 'node:os'
import path from 'node:path'
import { buildPreferencesSection, normalizeInstructions, readInstructions, MAX_INSTRUCTIONS } from './prompt.js'
import { HistoryStore, HISTORY_CAPACITY } from './history.js'
import { createInjectionProbe } from './diagnostics.js'

export { Config } from './config.js'

/** Unique prompt-section name. It can never collide with a built-in section. */
export const SECTION_NAME = 'work-preferences:instructions'

/**
 * Place the section late in the system prompt. Fast-mode's guidance uses 520;
 * 900 keeps this global preference near the end without relying on a private
 * SECTION_ORDERS name that could disappear in a future DSH release.
 */
export const SECTION_ORDER = 900

/** Same-origin, host-only API used by the settings page for history and self-check. */
export const API_PATH = '/api/work-preferences'

const MAX_BODY_BYTES = 256 * 1024

/** @param {unknown} error */
function describeError(error) {
  if (error && typeof error === 'object' && typeof error.message === 'string' && error.message.length > 0) return error.message
  return String(error)
}

/** @param {string} message @param {number} statusCode */
function httpError(message, statusCode) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

/**
 * The history lives beside DSH's other local data, not in the plugin manifest
 * or conversation history. Each profile gets its own file.
 *
 * @param {NodeJS.ProcessEnv} [env]
 */
export function resolveHistoryFile(env = process.env) {
  const home = typeof env.DSH_HOME === 'string' && env.DSH_HOME.length > 0 ? env.DSH_HOME : path.join(os.homedir(), '.dsh')
  const profile = typeof env.DSH_PROFILE === 'string' && env.DSH_PROFILE.length > 0 ? env.DSH_PROFILE.replace(/[^a-zA-Z0-9_-]/g, '_') : 'default'
  return path.join(home, 'work-preferences', `history-${profile}.json`)
}

/** @param {import('node:http').IncomingMessage} req */
async function readRequestBody(req) {
  let text = ''
  let bytes = 0
  for await (const chunk of req) {
    const piece = typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8')
    bytes += Buffer.byteLength(piece, 'utf8')
    if (bytes > MAX_BODY_BYTES) throw httpError('请求内容过大。', 413)
    text += piece
  }
  return text
}

/** @param {import('node:http').ServerResponse} res */
function sendJson(res, statusCode, payload) {
  if (res.writableEnded) return
  res.statusCode = statusCode
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(JSON.stringify(payload))
}

/**
 * Host-side entry point.
 *
 * The settings page writes the volatile `instructions` field through the
 * settings remote. Its live config layer updates the reference that `apply`
 * received, so every later prompt assembly reads the latest saved text without
 * re-registering the section. The section is installed once and disposed with
 * the plugin's child scope.
 *
 * The host also owns a small same-origin API for local history snapshots and
 * honest injection diagnostics. It never calls a model.
 *
 * @param {any} ctx - Cordis host context.
 * @param {unknown} config - config whose volatile fields are live references.
 */
export function apply(ctx, config) {
  const probe = createInjectionProbe()
  probe.observe(readInstructions(config))
  const registration = { sectionRegistered: false, registrationError: '' }
  const store = new HistoryStore({ file: resolveHistoryFile(), capacity: HISTORY_CAPACITY })

  ctx.inject(['systemPrompt'], (child) => {
    child.effect(() => {
      try {
        const dispose = child.systemPrompt.section({
          name: SECTION_NAME,
          order: SECTION_ORDER,
          // A thunk is read at each assembly. Empty text is dropped by DSH, so
          // turning preferences off removes the whole section from the prompt.
          text: () => {
            const raw = readInstructions(config)
            probe.read(raw)
            return buildPreferencesSection(raw)
          },
        })
        registration.sectionRegistered = true
        registration.registrationError = ''
        return () => {
          registration.sectionRegistered = false
          if (typeof dispose === 'function') dispose()
        }
      } catch (error) {
        registration.sectionRegistered = false
        registration.registrationError = describeError(error)
        throw error
      }
    }, 'work-preferences: prompt section')
  })

  async function settingsView() {
    let items = []
    let warning = ''
    let historyError = ''
    try {
      items = await store.load()
      warning = store.warning || ''
    } catch (error) {
      historyError = describeError(error)
    }
    return {
      ok: true,
      apiVersion: 1,
      now: Date.now(),
      selfCheck: probe.status(readInstructions(config), registration),
      history: {
        capacity: store.capacity,
        items,
        warning,
        error: historyError,
      },
    }
  }

  async function writeInstructions(text) {
    const editor = typeof ctx.get === 'function' ? ctx.get('configEditor') : undefined
    const entry = ctx.fiber && ctx.fiber.entry ? ctx.fiber.entry : ctx.entry
    if (editor && typeof editor.edit === 'function' && entry) {
      await editor.edit(entry, (current) => ({ ...current, instructions: text }))
      return
    }
    // Compatibility fallback if this DSH build exposes settings but not the
    // editor reference to a plugin. The editor path above is the documented one.
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined
    if (settings && typeof settings.update === 'function') {
      await settings.update('work-preferences', { instructions: text })
      return
    }
    throw httpError('DSH 配置编辑服务不可用，无法恢复历史版本。', 503)
  }

  async function recordAction(text) {
    if (typeof text !== 'string') throw httpError('快照正文必须是字符串。', 400)
    if (text.length > MAX_INSTRUCTIONS) throw httpError(`快照正文超过 ${MAX_INSTRUCTIONS} 字符上限。`, 400)
    const action = normalizeInstructions(text).length === 0 ? 'clear' : 'save'
    const result = await store.record(text, { action })
    return { ...(await settingsView()), recorded: { added: result.added, dropped: result.dropped } }
  }

  async function restoreAction(id) {
    if (typeof id !== 'string' || id.length === 0) throw httpError('缺少历史版本 id。', 400)
    const items = await store.load()
    const target = items.find((item) => item.id === id)
    if (target === undefined) throw httpError('这个历史版本已不存在或已被清理。', 404)

    const before = readInstructions(config)
    if (before === target.text) {
      return { ...(await settingsView()), restored: false, noop: true }
    }

    // Config update first: if DSH rejects it, neither the saved preference nor
    // the history list changes.
    await writeInstructions(target.text)

    let actionWarning = ''
    const latest = store.snapshot()[0]
    if (latest === undefined || latest.text !== before) {
      try {
        await store.record(before, { action: 'restore-backup' })
      } catch (error) {
        actionWarning += `恢复前备份未能写入历史：${describeError(error)}`
      }
    }
    try {
      await store.record(target.text, { action: 'restore', referenceId: target.id })
    } catch (error) {
      actionWarning += `${actionWarning ? '；' : ''}恢复已成功，但本次恢复未能写入历史：${describeError(error)}`
    }

    return { ...(await settingsView()), restored: true, noop: false, actionWarning }
  }

  async function handleRequest(req, res) {
    try {
      const method = typeof req.method === 'string' ? req.method.toUpperCase() : 'GET'
      if (method === 'OPTIONS') {
        res.statusCode = 204
        res.end()
        return
      }
      if (method === 'GET') {
        sendJson(res, 200, await settingsView())
        return
      }
      if (method !== 'POST') {
        sendJson(res, 405, { ok: false, error: 'Method not allowed' })
        return
      }

      let message
      try {
        const raw = await readRequestBody(req)
        message = raw.length === 0 ? {} : JSON.parse(raw)
      } catch (error) {
        sendJson(res, error && error.statusCode ? error.statusCode : 400, { ok: false, error: describeError(error) })
        return
      }
      if (message === null || typeof message !== 'object' || Array.isArray(message)) {
        sendJson(res, 400, { ok: false, error: '请求必须是 JSON 对象。' })
        return
      }

      switch (message.action) {
        case 'record':
          sendJson(res, 200, await recordAction(message.text))
          return
        case 'restore':
          sendJson(res, 200, await restoreAction(message.id))
          return
        case 'clearHistory': {
          await store.clear()
          sendJson(res, 200, await settingsView())
          return
        }
        default:
          sendJson(res, 400, { ok: false, error: '未知的历史操作。' })
      }
    } catch (error) {
      const statusCode = error && Number.isInteger(error.statusCode) ? error.statusCode : 500
      sendJson(res, statusCode, { ok: false, error: describeError(error) })
    }
  }

  ctx.inject(['webServer'], (child) => {
    child.effect(() => {
      try {
        const dispose = child.webServer.register({ kind: 'exact', path: API_PATH, handler: handleRequest })
        return () => {
          try {
            if (typeof dispose === 'function') dispose()
            else if (dispose && typeof dispose.dispose === 'function') dispose.dispose()
          } catch (error) {
            ctx.logger?.warn?.('work-preferences: could not dispose API route: %s', describeError(error))
          }
        }
      } catch (error) {
        ctx.logger?.warn?.('work-preferences: history API route not registered: %s', describeError(error))
        return undefined
      }
    }, 'work-preferences: settings API')
  })
}
