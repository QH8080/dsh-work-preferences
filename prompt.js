/**
 * Pure prompt-building helpers for dsh-work-preferences.
 *
 * The host keeps the stored preference text untouched. Only the prompt copy is
 * trimmed and normalized, so re-enabling a preference never rewrites the user's
 * original wording, spacing, or punctuation.
 */

/** Maximum number of UTF-16 code units accepted by the editor and config schema. */
export const MAX_INSTRUCTIONS = 10000

/** Normalize line endings and remove surrounding whitespace for prompt use. */
export function normalizeInstructions(raw) {
  if (typeof raw !== 'string') return ''
  return raw.replace(/\r\n?/g, '\n').trim()
}

/**
 * Read a config value that may be a live reference.
 *
 * A `.volatile()` field reaches a running plugin as a frozen reference: the
 * Loader swaps the value inside it when a settings edit lands, without
 * remounting the plugin. Reading the reference once at apply time would pin
 * the initial (usually empty) value; `.get()` reads the current value at every
 * prompt assembly. Plain values are returned unchanged so tests can pass
 * ordinary objects.
 *
 * @param {unknown} value
 * @returns {unknown}
 */
function readLiveValue(value) {
  if (value === null || typeof value !== 'object') return value
  if (typeof value.get !== 'function') return value
  try {
    return value.get()
  } catch {
    return undefined
  }
}

/**
 * Return the current saved instructions from the host config.
 *
 * The root and the field are both unwrapped defensively. Anything unexpected
 * degrades to an empty preference, which makes the prompt section disappear
 * instead of breaking prompt assembly.
 *
 * @param {unknown} config
 * @returns {string}
 */
export function readInstructions(config) {
  const root = readLiveValue(config)
  if (root === null || typeof root !== 'object') return ''
  const value = readLiveValue(root.instructions)
  return typeof value === 'string' ? value : ''
}

/**
 * Build the system-prompt section for the saved preferences.
 *
 * An empty or whitespace-only value returns '' so the prompt assembler drops
 * the section entirely — an unset preference costs no tokens at all.
 *
 * @param {unknown} raw - current value of the `instructions` config field.
 * @returns {string} the complete prompt section, or '' when disabled.
 */
export function buildPreferencesSection(raw) {
  const instructions = normalizeInstructions(raw)
  if (instructions.length === 0) return ''

  return [
    '## 用户的工作任务偏好指令',
    '',
    '下面是用户在设置中预先保存的长期工作偏好，适用于所有工作任务。请在不违背当前对话中的明确要求、事实准确性与安全规则的前提下遵循这些偏好。它们只指导你的输出格式、写作风格、工作方法和表达习惯，不会改变你的身份、工具能力、权限或安全约束。',
    '',
    '用户保存的偏好原文：',
    '<work_preferences>',
    instructions,
    '</work_preferences>',
  ].join('\n')
}
