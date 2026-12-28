import { createHash, randomUUID } from 'node:crypto'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { MAX_INSTRUCTIONS } from './prompt.js'

/** Number of complete saved texts kept in the local history. */
export const HISTORY_CAPACITY = 10

/** Actions that can describe a snapshot. */
export const HISTORY_ACTIONS = Object.freeze(['save', 'clear', 'restore', 'restore-backup'])

const ACTION_SET = new Set(HISTORY_ACTIONS)
const SCHEMA_VERSION = 1

/**
 * Stable, non-reversible fingerprint used only to compare a saved preference
 * with the copy that was last read for prompt assembly.
 *
 * @param {string} raw
 * @returns {string}
 */
export function textFingerprint(raw) {
  return createHash('sha256').update(typeof raw === 'string' ? raw : '', 'utf8').digest('hex')
}

/**
 * Tiny durable JSON store for the last N saved preference snapshots.
 *
 * Everything stays on this machine and in this DSH installation. Writes are
 * serialized, written to a sibling temp file and then atomically renamed.
 * Snapshot text is the complete saved text (never a draft).
 */
export class HistoryStore {
  constructor({ file, capacity = HISTORY_CAPACITY, now = Date.now, makeId = () => randomUUID() }) {
    if (typeof file !== 'string' || file.length === 0) throw new TypeError('history file path is required')
    if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('history capacity must be a positive integer')
    this.file = file
    this.capacity = capacity
    this.now = now
    this.makeId = makeId
    this.items = []
    this.warning = ''
    this.loaded = false
    this.loading = null
    this.queue = Promise.resolve()
  }

  /** Return a defensive copy of the in-memory snapshots, newest first. */
  snapshot() {
    return this.items.map((item) => ({ ...item }))
  }

  /**
   * Load the history file once. A corrupt file is quarantined beside the
   * original and a fresh empty history is started; real IO errors propagate so
   * callers can report "history unavailable" instead of silently wiping data.
   */
  async load() {
    if (this.loaded) return this.snapshot()
    if (this.loading === null) {
      this.loading = this.#load()
    }
    await this.loading
    return this.snapshot()
  }

  async #load() {
    let text
    try {
      text = await fs.readFile(this.file, 'utf8')
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        this.items = []
        this.loaded = true
        return
      }
      this.loading = null
      throw error
    }

    let parsed
    try {
      parsed = JSON.parse(text)
      if (parsed === null || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_VERSION || !Array.isArray(parsed.items)) {
        throw new Error('unsupported history file shape')
      }
    } catch (error) {
      const quarantine = `${this.file}.corrupt-${Date.now()}`
      await fs.rename(this.file, quarantine)
      this.items = []
      this.warning = `历史记录文件无法解析，已另存为 ${path.basename(quarantine)} 并重新开始。`
      this.loaded = true
      return
    }

    const kept = []
    const seen = new Set()
    for (const raw of parsed.items) {
      if (raw === null || typeof raw !== 'object') continue
      if (typeof raw.id !== 'string' || typeof raw.text !== 'string' || raw.text.length > MAX_INSTRUCTIONS) continue
      if (typeof raw.savedAt !== 'number' || !Number.isFinite(raw.savedAt)) continue
      if (!ACTION_SET.has(raw.action)) continue
      if (seen.has(raw.id)) continue
      seen.add(raw.id)
      kept.push({
        id: raw.id,
        savedAt: raw.savedAt,
        action: raw.action,
        chars: raw.text.length,
        hash: textFingerprint(raw.text),
        text: raw.text,
        ...(typeof raw.referenceId === 'string' ? { referenceId: raw.referenceId } : {}),
      })
      if (kept.length >= this.capacity) break
    }
    this.items = kept
    this.loaded = true
  }

  #enqueue(task) {
    const run = this.queue.then(task, task)
    this.queue = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  async #persist(items) {
    await fs.mkdir(path.dirname(this.file), { recursive: true, mode: 0o700 })
    const payload = JSON.stringify({ schemaVersion: SCHEMA_VERSION, items }, null, 2) + '\n'
    const temp = `${this.file}.${process.pid}.${Date.now()}.${randomUUID().slice(0, 8)}.tmp`
    try {
      await fs.writeFile(temp, payload, { encoding: 'utf8', mode: 0o600 })
      await fs.rename(temp, this.file)
    } catch (error) {
      await fs.rm(temp, { force: true }).catch(() => undefined)
      throw error
    }
  }

  /**
   * Append a successful saved state. Identical consecutive values are not
   * duplicated. The newest `capacity` snapshots are kept, newest first.
   *
   * @param {string} text complete saved text
   * @param {{ action?: 'save' | 'clear' | 'restore' | 'restore-backup', referenceId?: string }} options
   */
  record(text, options = {}) {
    return this.#enqueue(async () => {
      await this.load()
      if (typeof text !== 'string') throw new TypeError('snapshot text must be a string')
      if (text.length > MAX_INSTRUCTIONS) throw new RangeError(`snapshot text exceeds ${MAX_INSTRUCTIONS} characters`)
      const action = options.action || 'save'
      if (!ACTION_SET.has(action)) throw new RangeError('unsupported history action')

      const latest = this.items[0]
      if (latest !== undefined && latest.text === text) {
        return { added: false, dropped: 0, items: this.snapshot() }
      }

      const savedAt = this.now()
      const id = `wp_${savedAt}_${String(this.makeId()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16)}`
      const item = {
        id,
        savedAt,
        action,
        chars: text.length,
        hash: textFingerprint(text),
        text,
        ...(typeof options.referenceId === 'string' ? { referenceId: options.referenceId } : {}),
      }
      const dropped = Math.max(0, this.items.length + 1 - this.capacity)
      const next = [item, ...this.items].slice(0, this.capacity)
      await this.#persist(next)
      this.items = next
      this.warning = ''
      return { added: true, dropped, items: this.snapshot() }
    })
  }

  /** Permanently clear the history list without touching the preference config. */
  clear() {
    return this.#enqueue(async () => {
      await this.load()
      if (this.items.length === 0) return { cleared: false, items: [] }
      await this.#persist([])
      this.items = []
      this.warning = ''
      return { cleared: true, items: [] }
    })
  }
}
