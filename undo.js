/**
 * Local, atomic "回退上一步" storage for the record-based preference state.
 *
 * A stack of previous canonical state strings is kept on disk. At most
 * MAX_ROLLBACK_STEPS consecutive rollbacks are allowed; any new save resets
 * the counter and puts the pre-save state on top of the stack.
 */

import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { normalizeRecordsState, serializeRecordsState, MAX_ROLLBACK_STEPS } from './records.js'

const STORAGE_VERSION = 1
const MAX_STORED_STATES = 12

export class UndoStore {
  constructor({ file, now = Date.now, makeId = () => randomUUID() }) {
    if (typeof file !== 'string' || file.length === 0) throw new TypeError('undo file path is required')
    this.file = file
    this.now = now
    this.makeId = makeId
    this.queue = Promise.resolve()
    this.loaded = false
    this.missing = true
    this.warning = ''
    this.state = { version: STORAGE_VERSION, stack: [], used: 0 }
  }

  snapshot() {
    return { version: STORAGE_VERSION, stack: [...this.state.stack], used: this.state.used }
  }

  #enqueue(task) {
    const run = this.queue.then(task, task)
    this.queue = run.then(() => undefined, () => undefined)
    return run
  }

  async load() {
    return this.#enqueue(async () => {
      await this.#loadNow()
      return this.snapshot()
    })
  }

  async #loadNow() {
    if (this.loaded) return
    this.loaded = true
    this.missing = false
    this.warning = ''
    try {
      const raw = JSON.parse(await fs.readFile(this.file, 'utf8'))
      if (raw === null || typeof raw !== 'object' || raw.version !== STORAGE_VERSION) throw new Error('unsupported undo file')
      const stack = Array.isArray(raw.stack) && raw.stack.every((item) => typeof item === 'string')
        ? raw.stack.filter((item) => { try { normalizeRecordsState(JSON.parse(item)); return true } catch { return false } })
        : []
      const used = Number.isInteger(raw.used) && raw.used >= 0 ? raw.used : 0
      this.state = { version: STORAGE_VERSION, stack: stack.slice(0, MAX_STORED_STATES), used }
    } catch (error) {
      if (error && error.code === 'ENOENT') {
        this.missing = true
        this.state = { version: STORAGE_VERSION, stack: [], used: 0 }
      } else {
        this.warning = `回退记录读取失败：${error && error.message ? error.message : String(error)}`
        this.state = { version: STORAGE_VERSION, stack: [], used: 0 }
      }
    }
  }

  async #persist(state) {
    await fs.mkdir(path.dirname(this.file), { recursive: true })
    const temp = `${this.file}.${process.pid}.${this.makeId()}.tmp`
    try {
      await fs.writeFile(temp, JSON.stringify(state), 'utf8')
      await fs.rename(temp, this.file)
    } catch (error) {
      try { await fs.unlink(temp) } catch {}
      throw error
    }
  }

  /** Seed a brand-new undo file from the old visible history after upgrade. */
  initialize(stack) {
    return this.#enqueue(async () => {
      await this.#loadNow()
      if (!this.missing) return this.snapshot()
      const normalized = []
      const seen = new Set()
      for (const value of Array.isArray(stack) ? stack : []) {
        try {
          const serialized = serializeRecordsState(normalizeRecordsState(JSON.parse(value)))
          if (seen.has(serialized)) continue
          seen.add(serialized)
          normalized.push(serialized)
        } catch {}
      }
      const next = { version: STORAGE_VERSION, stack: normalized.slice(0, MAX_STORED_STATES), used: 0 }
      await this.#persist(next)
      this.state = next
      this.missing = false
      this.warning = ''
      return this.snapshot()
    })
  }

  /** A new save resets the rollback counter and remembers the pre-save state. */
  async afterSave(previousState) {
    return this.#enqueue(async () => {
      await this.#loadNow()
      const previous = serializeRecordsState(normalizeRecordsState(previousState))
      const stack = [previous, ...this.state.stack.filter((item) => item !== previous)].slice(0, MAX_STORED_STATES)
      const next = { version: STORAGE_VERSION, stack, used: 0 }
      await this.#persist(next)
      this.state = next
      this.missing = false
      return this.snapshot()
    })
  }

  /** Peek at the next rollback target without consuming it. */
  async candidate() {
    const state = await this.load()
    if (state.used >= MAX_ROLLBACK_STEPS) return null
    if (state.stack.length === 0) return null
    return {
      target: normalizeRecordsState(JSON.parse(state.stack[0])),
      used: state.used,
      remaining: Math.max(0, MAX_ROLLBACK_STEPS - state.used),
    }
  }

  /** Remove the top snapshot after its state was successfully written to config. */
  async consume() {
    return this.#enqueue(async () => {
      await this.#loadNow()
      if (this.state.used >= MAX_ROLLBACK_STEPS || this.state.stack.length === 0) return null
      const next = {
        version: STORAGE_VERSION,
        stack: this.state.stack.slice(1),
        used: this.state.used + 1,
      }
      await this.#persist(next)
      this.state = next
      return this.snapshot()
    })
  }
}

export function rollbackAvailable(state) {
  return Boolean(state) && state.stack.length > 0 && state.used < MAX_ROLLBACK_STEPS
}

export { MAX_ROLLBACK_STEPS }
