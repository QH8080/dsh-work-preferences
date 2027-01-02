import os from 'node:os'
import path from 'node:path'
import { buildPreferencesSection, readLiveValue } from './prompt.js'
import { HistoryStore, HISTORY_CAPACITY } from './history.js'
import { createInjectionProbe } from './diagnostics.js'
import { readRouting } from './routing.js'
import {
  MAX_ROLLBACK_STEPS,
  isCompleteNewRecord,
  migrateLegacyPreferences,
  normalizeRecordsState,
  resolveRecordsState,
  selectRecordsInjection,
  serializeRecordsState,
} from './records.js'
import { UndoStore, rollbackAvailable } from './undo.js'

export { Config } from './config.js'

/** Unique prompt-section name. It can never collide with a built-in section. */
export const SECTION_NAME = 'work-preferences:instructions'

/** Late position in the system prompt, after fast-mode's 520. */
export const SECTION_ORDER = 900

/** Same-origin, host-only API used by the settings page. */
export const API_PATH = '/api/work-preferences'

const MAX_BODY_BYTES = 256 * 1024

function describeError(error) {
  if (error && typeof error === 'object' && typeof error.message === 'string' && error.message.length > 0) return error.message
  return String(error)
}

function httpError(message, statusCode) {
  const error = new Error(message)
  error.statusCode = statusCode
  return error
}

function profilePart(env = process.env) {
  return typeof env.DSH_PROFILE === 'string' && env.DSH_PROFILE.length > 0 ? env.DSH_PROFILE.replace(/[^a-zA-Z0-9_-]/g, '_') : 'default'
}

function dshHome(env = process.env) {
  return typeof env.DSH_HOME === 'string' && env.DSH_HOME.length > 0 ? env.DSH_HOME : path.join(os.homedir(), '.dsh')
}

/** Old v1.2/v1.3 history file; read once to seed the new undo stack. */
export function resolveHistoryFile(env = process.env) {
  return path.join(dshHome(env), 'work-preferences', `history-${profilePart(env)}.json`)
}

/** New local rollback file. */
export function resolveUndoFile(env = process.env) {
  return path.join(dshHome(env), 'work-preferences', `undo-${profilePart(env)}.json`)
}

async function readRequestBody(req) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buffer.length
    if (total > MAX_BODY_BYTES) throw httpError('请求体过大。', 413)
    chunks.push(buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function sendJson(res, statusCode, payload) {
  if (res.writableEnded) return
  res.statusCode = statusCode
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')
  res.end(JSON.stringify(payload))
}

function legacyUndoSeed(config) {
  return (async () => {
    const legacy = new HistoryStore({ file: resolveHistoryFile(), capacity: HISTORY_CAPACITY })
    let items = []
    try {
      await legacy.load()
      items = legacy.snapshot()
    } catch {
      items = []
    }
    const current = serializeRecordsState(resolveRecordsState(config).state)
    const routing = readLiveValue(readRouting(config))
    const stack = []
    const seen = new Set([current])
    for (const item of items) {
      if (!item || typeof item.text !== 'string') continue
      const migrated = migrateLegacyPreferences(item.text, routing).state
      const serialized = serializeRecordsState(migrated)
      if (seen.has(serialized)) continue
      seen.add(serialized)
      stack.push(serialized)
    }
    return stack
  })()
}

/**
 * Host entry point. The canonical live value is the volatile `records` JSON.
 * The old `instructions` + `routing` fields remain readable for migration.
 */
export function apply(ctx, config) {
  const probe = createInjectionProbe()
  const registration = { sectionRegistered: false, registrationError: '' }
  const undoStore = new UndoStore({ file: resolveUndoFile() })
  let seedWarning = ''
  let mutationQueue = Promise.resolve()

  function serializeMutation(task) {
    const run = mutationQueue.then(task, task)
    mutationQueue = run.then(() => undefined, () => undefined)
    return run
  }

  async function ensureUndo() {
    const state = await undoStore.load()
    if (undoStore.missing) {
      try {
        await undoStore.initialize(await legacyUndoSeed(config))
      } catch (error) {
        seedWarning = `旧历史迁移失败：${describeError(error)}`
        try { await undoStore.initialize([]) } catch {}
      }
    }
    return state
  }

  if (typeof ctx.on === 'function') {
    ctx.on('agent/inbox/claimed', (payload) => {
      try {
        probe.noteClaimed(payload)
      } catch (error) {
        ctx.logger?.warn?.('work-preferences: could not read claimed prompt: %s', describeError(error))
      }
    }, { global: true })
  }

  ctx.inject(['systemPrompt'], (child) => {
    child.effect(() => {
      try {
        const dispose = child.systemPrompt.section({
          name: SECTION_NAME,
          order: SECTION_ORDER,
          // Read every volatile value at each assembly; never pin a snapshot.
          text: (context) => {
            const resolution = resolveRecordsState(config)
            let entry = probe.promptFor(context)
            if (entry === null && context && context.session && typeof context.session.deriveMessages === 'function') {
              try {
                const id = probe.agentIdFor(context)
                if (id) entry = probe.backfill(id, context.session.deriveMessages())
              } catch (error) {
                ctx.logger?.warn?.('work-preferences: could not backfill prompt for self-check: %s', describeError(error))
              }
            }
            const selection = selectRecordsInjection(resolution.state, entry === null ? '' : entry.text)
            const sectionText = selection.injectedText.length > 0 ? buildPreferencesSection(selection.injectedText) : ''
            if (entry !== null) probe.read(selection, entry, sectionText)
            return sectionText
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
        ctx.logger?.warn?.('work-preferences: prompt section not registered: %s', registration.registrationError)
        return undefined
      }
    }, 'work-preferences: prompt section')
  })

  async function writeRecords(state) {
    const serialized = serializeRecordsState(normalizeRecordsState(state))
    const editor = typeof ctx.get === 'function' ? ctx.get('configEditor') : undefined
    const entry = ctx.fiber && ctx.fiber.entry ? ctx.fiber.entry : ctx.entry
    if (editor && typeof editor.edit === 'function' && entry) {
      await editor.edit(entry, (current) => ({ ...current, records: serialized }))
      return
    }
    // Compatibility fallback for a DSH build without the editor reference.
    const settings = typeof ctx.get === 'function' ? ctx.get('settings') : undefined
    if (settings && typeof settings.update === 'function') {
      await settings.update('work-preferences', { records: serialized })
      return
    }
    throw httpError('DSH 配置编辑服务不可用，无法保存偏好。', 503)
  }

  async function settingsView(extra = {}) {
    await ensureUndo()
    const resolution = resolveRecordsState(config)
    const state = resolution.state
    const undoState = undoStore.snapshot()
    const candidate = await undoStore.candidate()
    const warnings = [...(Array.isArray(resolution.warnings) ? resolution.warnings : [])]
    if (undoStore.warning) warnings.push(undoStore.warning)
    if (seedWarning) warnings.push(seedWarning)
    return {
      ok: true,
      apiVersion: 2,
      state,
      serialized: serializeRecordsState(state),
      source: resolution.source,
      check: probe.status(state, registration),
      undo: {
        max: MAX_ROLLBACK_STEPS,
        used: undoState.used,
        remaining: candidate ? candidate.remaining : 0,
        available: rollbackAvailable(undoState) && candidate !== null,
        warning: undoStore.warning || seedWarning,
      },
      warnings,
      ...extra,
    }
  }

  async function saveAction(rawState) {
    const next = normalizeRecordsState(rawState)
    const before = resolveRecordsState(config).state
    const beforeIds = new Set(before.records.map((record) => record.id))
    for (const record of next.records) {
      if (!beforeIds.has(record.id) && !isCompleteNewRecord(record)) {
        throw httpError('新增偏好记录必须填写偏好标题和偏好内容。', 400)
      }
    }
    const beforeSerialized = serializeRecordsState(before)
    const nextSerialized = serializeRecordsState(next)
    if (beforeSerialized === nextSerialized) return settingsView({ saved: false, noop: true })

    // Write config first. If DSH rejects it, the saved state and undo stack do
    // not change. After a successful save, remember the pre-save state and
    // reset the three-step rollback allowance.
    await writeRecords(next)
    let warning = ''
    try {
      await undoStore.afterSave(before)
    } catch (error) {
      warning = `回退记录未写入：${describeError(error)}`
    }
    return settingsView({ saved: true, savedAt: Date.now(), ...(warning ? { warning } : {}) })
  }

  async function rollbackAction() {
    const candidate = await undoStore.candidate()
    if (candidate === null) {
      const current = undoStore.snapshot()
      if (current.used >= MAX_ROLLBACK_STEPS) throw httpError(`最多只能回退 ${MAX_ROLLBACK_STEPS} 次。`, 409)
      throw httpError('没有可以回退的已保存记录。', 409)
    }
    // Config first; only consume the undo item after DSH accepted the state.
    await writeRecords(candidate.target)
    let warning = ''
    try {
      await undoStore.consume()
    } catch (error) {
      warning = `回退成功，但回退次数没有保存：${describeError(error)}`
    }
    return settingsView({ rolledBack: true, ...(warning ? { warning } : {}) })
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

      if (message.action === 'save') {
        const payload = await serializeMutation(() => saveAction(message.state))
        sendJson(res, 200, payload)
        return
      }
      if (message.action === 'rollback') {
        const payload = await serializeMutation(() => rollbackAction())
        sendJson(res, 200, payload)
        return
      }
      sendJson(res, 400, { ok: false, error: '未知操作。' })
    } catch (error) {
      sendJson(res, error && error.statusCode ? error.statusCode : 500, { ok: false, error: describeError(error) })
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
        ctx.logger?.warn?.('work-preferences: settings API route not registered: %s', describeError(error))
        return undefined
      }
    }, 'work-preferences: settings API')
  })
}
