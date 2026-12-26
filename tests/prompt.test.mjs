import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_INSTRUCTIONS,
  buildPreferencesSection,
  normalizeInstructions,
  readInstructions,
} from '../prompt.js'

test('empty or whitespace-only preferences produce no prompt section', () => {
  assert.equal(buildPreferencesSection(''), '')
  assert.equal(buildPreferencesSection('   \n\t  \r\n'), '')
  assert.equal(buildPreferencesSection(undefined), '')
  assert.equal(buildPreferencesSection(null), '')
  assert.equal(buildPreferencesSection(42), '')
})

test('saved preferences are preserved inside a labelled section', () => {
  const text = '回答先给结论。\n\n避免客套话。\n使用中文。'
  const section = buildPreferencesSection(text)
  assert.match(section, /^## 用户的工作任务偏好指令/m)
  assert.match(section, /<work_preferences>\n[\s\S]*\n<\/work_preferences>$/)
  assert.ok(section.includes(text), 'inner text must be preserved verbatim')
  assert.ok(section.includes('当前对话中的明确要求'))
})

test('only the prompt copy is trimmed and line endings are normalized', () => {
  assert.equal(normalizeInstructions('  first\r\nsecond\rthird  '), 'first\nsecond\nthird')
  const raw = '\r\n  保留前后空格的原文  \r\n'
  const section = buildPreferencesSection(raw)
  assert.ok(section.includes('<work_preferences>\n保留前后空格的原文\n</work_preferences>'))
  assert.equal(raw, '\r\n  保留前后空格的原文  \r\n', 'caller value must not be mutated')
})

test('the preference body may contain markup-like text without breaking assembly', () => {
  const raw = 'Use <b>bold</b> & "quotes" when helpful.'
  const section = buildPreferencesSection(raw)
  assert.ok(section.includes(raw))
  assert.equal(section.endsWith('</work_preferences>'), true)
})

test('maximum length is 10,000 UTF-16 code units', () => {
  assert.equal(MAX_INSTRUCTIONS, 10000)
  const max = 'a'.repeat(MAX_INSTRUCTIONS)
  assert.ok(buildPreferencesSection(max).includes(max))
})

test('host config reads volatile references at call time', () => {
  let current = ''
  const config = { instructions: { get: () => current } }
  assert.equal(readInstructions(config), '')
  current = '第一次保存的偏好'
  assert.equal(readInstructions(config), '第一次保存的偏好')
  current = '之后更新的偏好'
  assert.equal(readInstructions(config), '之后更新的偏好')
  assert.equal(readInstructions({ get: () => config }), '之后更新的偏好')
  assert.equal(readInstructions({ instructions: '普通值' }), '普通值')
})

test('unexpected or failing config values degrade to an empty preference', () => {
  assert.equal(readInstructions(undefined), '')
  assert.equal(readInstructions(null), '')
  assert.equal(readInstructions({ instructions: 42 }), '')
  assert.equal(readInstructions({ instructions: { get: () => { throw new Error('gone') } } }), '')
})
