/**
 * Record-based preference model for dsh-work-preferences v1.4.
 *
 * Each record has a short title, the text injected for it, and either
 * "universal" mode (always injected) or "keywords" mode (injected only when
 * the latest user-authored message matches one of its keywords).  The
 * canonical saved value is a compact JSON document; the old v1.3
 * `instructions` + `routing` fields are migrated on read and kept untouched.
 */

import { parsePreferenceBlocks, normalizeRouting, keywordMatches } from './routing.js'
import { normalizeInstructions, readLiveValue } from './prompt.js'

export const RECORDS_VERSION = 1
export const MAX_TITLE_LENGTH = 12
export const MAX_RECORD_CONTENT = 10000
export const MAX_RECORDS_JSON = 300000
export const MAX_ROLLBACK_STEPS = 5
export const PAGE_SIZE = 10
export const UNNAMED_TITLE = '未命名'

function asString(value) {
  return typeof value === 'string' ? value : ''
}

/** Trim a title to at most 12 Unicode code points. An empty title is allowed. */
export function normalizeTitle(raw) {
  const text = asString(raw).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
  return Array.from(text).slice(0, MAX_TITLE_LENGTH).join('')
}

/** Visible title fallback; the stored title stays empty if the user left it blank. */
export function displayTitle(record, fallback = UNNAMED_TITLE) {
  return record && typeof record.title === 'string' && record.title.length > 0 ? record.title : fallback
}

export function normalizeRecordContent(raw) {
  return normalizeInstructions(asString(raw)).slice(0, MAX_RECORD_CONTENT)
}

/** New records need both a visible title and non-empty content. Legacy unnamed
 * records stay valid once stored, so this check only applies to additions. */
export function isCompleteNewRecord(record) {
  return normalizeTitle(record && record.title).length > 0 && normalizeRecordContent(record && record.content).length > 0
}

/** Split and sanitize keywords while preserving the user's spelling for display. */
export function normalizeKeywords(raw) {
  // The editor accepts one keyword per line. Commas are ordinary characters.
  const items = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\r\n]+/) : []
  const seen = new Set()
  const out = []
  for (const item of items) {
    const keyword = typeof item === 'string' ? item.replace(/\s+/g, ' ').trim() : ''
    if (keyword.length === 0) continue
    const key = keyword.normalize('NFKC').toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(keyword)
  }
  return out
}

export function normalizeMode(raw) {
  return raw === 'keywords' ? 'keywords' : 'universal'
}

function emptyState() {
  return { version: RECORDS_VERSION, nextId: 1, records: [] }
}

export function serializeRecordsState(state) {
  return JSON.stringify({ version: RECORDS_VERSION, nextId: state.nextId, records: state.records })
}

function validId(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 80
}

/**
 * Validate and canonicalize a state object from JSON or the UI.
 * Invalid records are dropped; valid user data is never silently discarded.
 */
export function normalizeRecordsState(value) {
  let source = value
  if (typeof source === 'string') {
    try {
      source = JSON.parse(source)
    } catch {
      source = null
    }
  }
  if (source === null || typeof source !== 'object' || Array.isArray(source)) return emptyState()
  const rawRecords = Array.isArray(source.records) ? source.records : []
  let nextId = Number.isInteger(source.nextId) && source.nextId > 0 ? source.nextId : 1
  const seen = new Set()
  const records = []
  for (const raw of rawRecords) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) continue
    let id = validId(raw.id) ? raw.id : ''
    if (!id || seen.has(id)) {
      while (seen.has(`rec:${nextId}`)) nextId += 1
      id = `rec:${nextId}`
      nextId += 1
    }
    seen.add(id)
    const numeric = /^rec:(\d+)$/.exec(id)
    if (numeric) nextId = Math.max(nextId, Number(numeric[1]) + 1)
    const keywords = normalizeKeywords(raw.keywords)
    records.push({
      id,
      title: normalizeTitle(raw.title),
      content: normalizeRecordContent(raw.content),
      mode: normalizeMode(raw.mode),
      keywords,
    })
  }
  return { version: RECORDS_VERSION, nextId, records }
}

/** Same semantic state? Used for no-op saves and undo de-duplication. */
export function recordsStateEqual(a, b) {
  return serializeRecordsState(normalizeRecordsState(a)) === serializeRecordsState(normalizeRecordsState(b))
}

function legacyTitle(block) {
  if (block.kind !== 'numbered') return ''
  const number = /^pref:(.+?)(?:#\d+)?$/.exec(block.id)
  const fallback = number ? `偏好${number[1]}` : ''
  const rest = block.title.replace(/^[ \t]{0,3}(?:#{1,6}[ \t]*)?偏好[ \t]*[0-9０-９]+[ \t]*(?:[｜|:：、.．\-—–][ \t]*|[ \t]+)?/, '')
  return normalizeTitle(rest) || normalizeTitle(fallback)
}

function legacyBody(block) {
  if (block.kind !== 'numbered') return normalizeRecordContent(block.text)
  const newline = block.text.indexOf('\n')
  return newline < 0 ? '' : normalizeRecordContent(block.text.slice(newline + 1))
}

/**
 * Convert the v1.2/v1.3 text + routing format (and old history snapshots) into
 * record state. The old fields remain untouched for a lossless downgrade.
 */
export function migrateLegacyPreferences(rawInstructions, rawRouting) {
  const blocks = parsePreferenceBlocks(rawInstructions)
  const normalizedRouting = normalizeRouting(rawRouting)
  const rules = normalizedRouting && normalizedRouting.rules ? normalizedRouting.rules : {}
  const records = blocks.map((block) => {
    const rule = rules[block.id]
    return {
      id: block.id,
      title: legacyTitle(block),
      content: legacyBody(block),
      mode: rule && rule.mode === 'keywords' ? 'keywords' : 'universal',
      keywords: rule && Array.isArray(rule.keywords) ? normalizeKeywords(rule.keywords) : [],
    }
  })
  return {
    state: { version: RECORDS_VERSION, nextId: records.length + 1, records },
    warnings: Array.isArray(normalizedRouting.warnings) ? normalizedRouting.warnings : [],
  }
}

/**
 * Resolve the current canonical state from volatile config values.
 * `records` wins whenever it is a non-empty JSON document; a legacy state is
 * derived from `instructions` + `routing` until the first new-style save.
 */
export function resolveRecordsState(config) {
  const root = readLiveValue(config)
  if (root === null || typeof root !== 'object') return { state: emptyState(), source: 'empty', warnings: [] }
  const recordsRaw = readLiveValue(root.records)
  if (typeof recordsRaw === 'string' && recordsRaw.trim().length > 0) {
    try {
      const parsed = JSON.parse(recordsRaw)
      if (parsed && typeof parsed === 'object' && parsed.version === RECORDS_VERSION && Array.isArray(parsed.records)) {
        return { state: normalizeRecordsState(parsed), source: 'records', warnings: [] }
      }
    } catch {
      // Fall through to an empty state: do not resurrect stale legacy data
      // after a newer canonical value existed.
    }
    return { state: emptyState(), source: 'invalid', warnings: ['records-invalid'] }
  }
  const migrated = migrateLegacyPreferences(readLiveValue(root.instructions), readLiveValue(root.routing))
  return { state: migrated.state, source: 'legacy', warnings: migrated.warnings }
}

function promptTextForRecord(record) {
  const content = normalizeRecordContent(record.content)
  if (content.length === 0) return ''
  const title = normalizeTitle(record.title)
  return title.length > 0 ? `### ${title}\n${content}` : content
}

/**
 * Select the records to inject for this turn. Keyword mode is literal,
 * case-insensitive and whitespace-normalized. Universal records are always in.
 * No match for a keyword record means it is omitted, never promoted.
 */
export function selectRecordsInjection(stateInput, latestUserText) {
  const state = normalizeRecordsState(stateInput)
  const text = asString(latestUserText)
  const selected = []
  const matchedRules = []
  for (const record of state.records) {
    const content = normalizeRecordContent(record.content)
    if (content.length === 0) continue
    let apply = record.mode === 'universal'
    if (!apply && record.mode === 'keywords') {
      apply = record.keywords.some((keyword) => keywordMatches(text, keyword))
    }
    if (apply) {
      selected.push(record)
      matchedRules.push(record.id)
    }
  }
  const injectedText = selected.map(promptTextForRecord).filter(Boolean).join('\n\n')
  return {
    state,
    records: state.records,
    selected,
    matchedRules,
    injectedText,
    configKey: serializeRecordsState(state),
    savedChars: state.records.reduce((sum, r) => sum + normalizeRecordContent(r.content).length, 0),
    injectedChars: injectedText.length,
  }
}
