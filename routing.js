/**
 * Pure helpers for per-instruction injection routes.
 *
 * The saved preference text stays the single source of truth. A rule is keyed
 * by the stable id of a top-level block in that text: `pref:<number>` for a
 * numbered block such as `偏好4｜...`, `preamble` for unnumbered text before
 * the first heading, and `all` when the text has no numbered headings.
 * Nothing here imports DSH internals, so the selector is unit-testable and the
 * same behaviour is used by the host section and by diagnostics.
 */

import { readLiveValue, normalizeInstructions } from './prompt.js'

export const ROUTING_VERSION = 1
export const MAX_ROUTING_BYTES = 32768
export const EMPTY_ROUTING_JSON = '{"version":1,"rules":{}}'

const HEADING_RE = /^[ \t]{0,3}(?:#{1,6}[ \t]*)?偏好[ \t]*([0-9０-９]+)[ \t]*(?:[｜|:：、.．\-—–][ \t]*|[ \t]+)(.*)$/gm

function asciiNumber(value) {
  const digits = value.replace(/[０-９]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
  const trimmed = digits.replace(/^0+(?=\d)/, '')
  return trimmed.length > 0 ? trimmed : '0'
}

function collapseSpaces(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

/**
 * Split a saved preference text into stable rule blocks. The text itself is
 * never rewritten: every block includes its original heading.
 *
 * @param {unknown} raw
 * @returns {Array<{ id: string, kind: string, title: string, text: string }>}
 */
export function parsePreferenceBlocks(raw) {
  const text = normalizeInstructions(raw)
  if (text.length === 0) return []

  HEADING_RE.lastIndex = 0
  const matches = Array.from(text.matchAll(HEADING_RE))
  if (matches.length === 0) {
    return [{ id: 'all', kind: 'all', title: '全部偏好', text }]
  }

  const blocks = []
  const firstIndex = matches[0].index
  const preamble = text.slice(0, firstIndex).trim()
  if (preamble.length > 0) {
    blocks.push({ id: 'preamble', kind: 'preamble', title: '未编号内容', text: preamble })
  }

  const seen = new Map()
  matches.forEach((match, index) => {
    const number = asciiNumber(match[1])
    const count = (seen.get(number) || 0) + 1
    seen.set(number, count)
    const id = count === 1 ? `pref:${number}` : `pref:${number}#${count}`
    const end = index + 1 < matches.length ? matches[index + 1].index : text.length
    const blockText = text.slice(match.index, end).trim()
    if (blockText.length === 0) return
    blocks.push({
      id,
      kind: 'numbered',
      title: match[0].trim(),
      text: blockText,
    })
  })
  return blocks
}

function keywordList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const result = []
  for (const item of value) {
    const keyword = collapseSpaces(item)
    if (keyword.length === 0) continue
    const key = keyword.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    result.push(keyword)
  }
  return result
}

/**
 * Parse and sanitize a routing setting. Anything unrecognised falls back to
 * the v1.2 behaviour (universal), never to injecting a keyword group on a
 * guess.
 *
 * @param {unknown} value JSON string or already parsed object
 */
export function normalizeRouting(value) {
  let source = value
  const warnings = []
  if (typeof value === 'string') {
    if (value.trim().length === 0) source = { version: ROUTING_VERSION, rules: {} }
    else {
      try {
        source = JSON.parse(value)
      } catch {
        warnings.push('routing-invalid-json')
        source = { version: ROUTING_VERSION, rules: {} }
      }
    }
  }
  if (source === null || typeof source !== 'object' || Array.isArray(source)) {
    if (value !== undefined && value !== null && !(typeof value === 'string' && value.trim().length === 0)) {
      if (warnings.length === 0) warnings.push('routing-invalid-shape')
    }
    source = { version: ROUTING_VERSION, rules: {} }
  }
  const rawRules = source.rules
  const rules = {}
  if (rawRules !== null && typeof rawRules === 'object' && !Array.isArray(rawRules)) {
    for (const id of Object.keys(rawRules)) {
      if (typeof id !== 'string' || id.length === 0) continue
      const rawRule = rawRules[id]
      if (rawRule === null || typeof rawRule !== 'object' || Array.isArray(rawRule)) {
        warnings.push('routing-invalid-rule')
        continue
      }
      const mode = rawRule.mode === 'keywords' ? 'keywords' : 'universal'
      if (rawRule.mode !== undefined && rawRule.mode !== 'keywords' && rawRule.mode !== 'universal') {
        warnings.push('routing-invalid-mode')
      }
      const keywords = keywordList(rawRule.keywords)
      if (mode === 'keywords' && keywords.length === 0) warnings.push('routing-empty-keywords')
      rules[id] = { mode, keywords }
    }
  }
  return { version: ROUTING_VERSION, rules, warnings }
}

/** Serialize a stable, compact routing object for the config field. */
export function serializeRouting(value) {
  const normalized = normalizeRouting(value)
  const rules = {}
  for (const id of Object.keys(normalized.rules).sort()) {
    const rule = normalized.rules[id]
    rules[id] = rule.mode === 'keywords'
      ? { mode: 'keywords', keywords: rule.keywords }
      : { mode: 'universal' }
  }
  return JSON.stringify({ version: ROUTING_VERSION, rules })
}

/** Read the volatile routing field from the host config. */
export function readRouting(config) {
  const root = readLiveValue(config)
  if (root === null || typeof root !== 'object') return undefined
  return readLiveValue(root.routing)
}

function normalizeForMatch(text) {
  if (typeof text !== 'string' || text.length === 0) return ''
  return text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Literal, case-insensitive, whitespace-normalized substring matching. */
export function keywordMatches(text, keyword) {
  const haystack = normalizeForMatch(text)
  const needle = normalizeForMatch(keyword)
  return needle.length > 0 && haystack.includes(needle)
}

/**
 * Select only the blocks that apply to the latest user-authored prompt.
 * A missing rule means universal (the v1.2 default). Keyword rules never match
 * an empty prompt. An unmatched keyword block is omitted, not degraded to
 * universal.
 *
 * @param {unknown} rawInstructions
 * @param {unknown} rawRouting
 * @param {unknown} latestUserText
 */
export function selectInjection(rawInstructions, rawRouting, latestUserText) {
  const instructions = normalizeInstructions(rawInstructions)
  const parsed = normalizeRouting(rawRouting)
  const blocks = parsePreferenceBlocks(instructions)
  const lines = []
  const details = []
  let injectedText = ''

  if (instructions.length > 0) {
    for (const block of blocks) {
      const rule = parsed.rules[block.id] || { mode: 'universal', keywords: [] }
      let included = rule.mode === 'universal'
      let matchedKeyword = ''
      if (!included && rule.mode === 'keywords') {
        for (const keyword of rule.keywords) {
          if (keywordMatches(latestUserText, keyword)) {
            included = true
            matchedKeyword = keyword
            break
          }
        }
      }
      const detail = {
        id: block.id,
        kind: block.kind,
        title: block.title,
        mode: rule.mode,
        keywords: rule.keywords,
        included,
        matchedKeyword,
      }
      details.push(detail)
      if (included) lines.push(block.text)
    }
    const selectedCount = details.filter((item) => item.included).length
    injectedText = selectedCount === 0
      ? ''
      : selectedCount === blocks.length
        ? instructions
        : lines.join('\n\n').trim()
  }

  return {
    instructions,
    blocks: details,
    routing: parsed,
    warnings: parsed.warnings,
    injectedText,
    injectedChars: injectedText.length,
    matchedRules: details
      .filter((item) => item.included)
      .map((item) => ({ id: item.id, title: item.title, keyword: item.matchedKeyword })),
  }
}
