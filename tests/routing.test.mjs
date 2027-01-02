import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EMPTY_ROUTING_JSON,
  MAX_ROUTING_BYTES,
  ROUTING_VERSION,
  keywordMatches,
  normalizeRouting,
  parsePreferenceBlocks,
  selectInjection,
  serializeRouting,
} from '../routing.js'

test('numbered headings become stable rule ids, with preamble and duplicate handling', () => {
  const blocks = parsePreferenceBlocks([
    '总则：先核实原件。',
    '',
    '偏好1： LaTeX',
    '只输出 LaTeX。',
    '',
    '偏好 2｜表达',
    '回答简洁。',
    '',
    '## 偏好１：重复编号',
    '这是第二个编号 1。',
  ].join('\n'))
  assert.deepEqual(blocks.map((block) => block.id), ['preamble', 'pref:1', 'pref:2', 'pref:1#2'])
  assert.equal(blocks[0].kind, 'preamble')
  assert.equal(blocks[0].text, '总则：先核实原件。')
  assert.equal(blocks[1].kind, 'numbered')
  assert.equal(blocks[1].title, '偏好1： LaTeX')
  assert.ok(blocks[1].text.startsWith('偏好1： LaTeX'))
  assert.equal(blocks[2].id, 'pref:2')
  assert.equal(blocks[3].id, 'pref:1#2')
  assert.equal(parsePreferenceBlocks('   ').length, 0)
  assert.deepEqual(parsePreferenceBlocks('没有编号的一段规则').map((block) => block.id), ['all'])
})

test('normalizeRouting defaults unknown or malformed rules to safe universal', () => {
  const fallback = normalizeRouting(undefined)
  assert.deepEqual(fallback, { version: ROUTING_VERSION, rules: {}, warnings: [] })
  assert.equal(EMPTY_ROUTING_JSON, '{"version":1,"rules":{}}')
  assert.equal(MAX_ROUTING_BYTES, 32768)

  const parsed = normalizeRouting(JSON.stringify({
    version: 1,
    rules: {
      'pref:1': { mode: 'keywords', keywords: [' LaTeX ', 'latex', ' 多  空格 ', ''] },
      'pref:2': { mode: 'universal', keywords: ['ignored'] },
      'pref:3': { mode: 'mystery' },
      'pref:4': { mode: 'keywords', keywords: [] },
      'pref:5': 'not an object',
    },
  }))
  assert.equal(parsed.version, 1)
  assert.deepEqual(parsed.rules['pref:1'], { mode: 'keywords', keywords: ['LaTeX', '多 空格'] })
  assert.equal(parsed.rules['pref:2'].mode, 'universal')
  assert.equal(parsed.rules['pref:3'].mode, 'universal')
  assert.deepEqual(parsed.rules['pref:4'], { mode: 'keywords', keywords: [] })
  assert.equal(parsed.rules['pref:5'], undefined)
  assert.ok(parsed.warnings.includes('routing-invalid-mode'))
  assert.ok(parsed.warnings.includes('routing-empty-keywords'))
  assert.ok(parsed.warnings.includes('routing-invalid-rule'))

  const invalidJson = normalizeRouting('{broken')
  assert.deepEqual(invalidJson.rules, {})
  assert.ok(invalidJson.warnings.includes('routing-invalid-json'))
})

test('serializeRouting is sorted, compact, and drops keywords from universal rules', () => {
  const a = serializeRouting({
    version: 1,
    rules: {
      'pref:2': { mode: 'universal', keywords: ['ignored'] },
      'pref:1': { mode: 'keywords', keywords: ['LaTeX', ' LaTeX ', '表格'] },
    },
  })
  assert.equal(a, '{"version":1,"rules":{"pref:1":{"mode":"keywords","keywords":["LaTeX","表格"]},"pref:2":{"mode":"universal"}}}')
  assert.equal(serializeRouting(JSON.parse(a)), a)
})

test('keywordMatches is literal, case-insensitive, NFKC-aware, and whitespace-normalized', () => {
  assert.equal(keywordMatches('请用 LaTeX 排版', 'latex'), true)
  assert.equal(keywordMatches('请用 ＬＡＴＥＸ 排版', 'LaTeX'), true)
  assert.equal(keywordMatches('请用\n  LaTeX\t 排版', 'latex 排版'), true)
  assert.equal(keywordMatches('帮我整理修改任务清单', '整理修改任务清单'), true)
  assert.equal(keywordMatches('帮我整理 修改任务清单', '整理修改任务清单'), false)
  assert.equal(keywordMatches('版本 a.b 内容', 'a.b'), true)
  assert.equal(keywordMatches('版本 axb 内容', 'a.b'), false)
  assert.equal(keywordMatches('普通问题', 'LaTeX'), false)
  assert.equal(keywordMatches('任何内容', '   '), false)
  assert.equal(keywordMatches(null, 'LaTeX'), false)
})

const EXAMPLES = [
  '总则：先核实原始材料。',
  '',
  '偏好1｜LaTeX 输出',
  '只输出一个 LaTeX 代码块。',
  '',
  '偏好2｜极致详细',
  '每个符号、数值和公式都展开说明。',
  '',
  '偏好3｜整理修改任务清单',
  '只列修改任务，不改文件。',
].join('\n')
const EXAMPLE_ROUTING = JSON.stringify({
  version: 1,
  rules: {
    'pref:1': { mode: 'keywords', keywords: ['LaTeX'] },
    'pref:2': { mode: 'keywords', keywords: ['极致详细'] },
    'pref:3': { mode: 'keywords', keywords: ['整理修改任务清单'] },
  },
})

test('browse defaults: universal preamble is always kept, three keyword groups stay out of ordinary tasks', () => {
  const plain = selectInjection(EXAMPLES, EXAMPLE_ROUTING, '今天天气怎么样？')
  assert.equal(plain.instructions, EXAMPLES)
  assert.equal(plain.injectedText, '总则：先核实原始材料。')
  assert.deepEqual(plain.matchedRules.map((rule) => rule.id), ['preamble'])
  assert.deepEqual(plain.matchedRules.map((rule) => rule.keyword), [''])

  const latex = selectInjection(EXAMPLES, EXAMPLE_ROUTING, '请用 LATEX 给出推导')
  assert.deepEqual(latex.matchedRules.map((rule) => rule.id), ['preamble', 'pref:1'])
  assert.equal(latex.matchedRules[1].keyword, 'LaTeX')
  assert.equal(latex.injectedText, '总则：先核实原始材料。\n\n偏好1｜LaTeX 输出\n只输出一个 LaTeX 代码块。')
  assert.equal(latex.injectedChars, latex.injectedText.length)
  assert.equal(latex.instructions, EXAMPLES)
})

test('keyword rules match only the latest prompt text, and empty text matches none', () => {
  const emptyPrompt = selectInjection(EXAMPLES, EXAMPLE_ROUTING, '')
  assert.deepEqual(emptyPrompt.matchedRules.map((rule) => rule.id), ['preamble'])
  assert.deepEqual(emptyPrompt.blocks.filter((block) => block.included).map((block) => block.id), ['preamble'])

  const onlyKeywords = EXAMPLES.slice(EXAMPLES.indexOf('偏好1｜'))
  const none = selectInjection(onlyKeywords, EXAMPLE_ROUTING, '没有触发词')
  assert.equal(none.injectedText, '')
  assert.equal(none.injectedChars, 0)
  assert.deepEqual(none.matchedRules, [])
  assert.equal(selectInjection(onlyKeywords, EXAMPLE_ROUTING, '请整理修改任务清单').injectedText, '偏好3｜整理修改任务清单\n只列修改任务，不改文件。')
  assert.deepEqual(selectInjection(onlyKeywords, EXAMPLE_ROUTING, '请整理修改任务清单').matchedRules.map((rule) => rule.id), ['pref:3'])
})

test('all-selected returns the untouched normalized text; missing rules stay universal', () => {
  const all = selectInjection(EXAMPLES, EXAMPLE_ROUTING, '请极致详细，用 LaTeX，并整理修改任务清单')
  assert.deepEqual(all.matchedRules.map((rule) => rule.id), ['preamble', 'pref:1', 'pref:2', 'pref:3'])
  assert.equal(all.injectedText, EXAMPLES)

  const partialRouting = JSON.stringify({ version: 1, rules: { 'pref:1': { mode: 'keywords', keywords: ['LaTeX'] } } })
  const result = selectInjection(EXAMPLES, partialRouting, '普通问题')
  assert.deepEqual(result.matchedRules.map((rule) => rule.id), ['preamble', 'pref:2', 'pref:3'])
  assert.ok(result.injectedText.includes('偏好2｜极致详细'))
  assert.ok(!result.injectedText.includes('偏好1｜LaTeX 输出'))
})

test('invalid routing JSON falls back to universal and exposes a warning', () => {
  const result = selectInjection(EXAMPLES, '<not-json>', '普通问题')
  assert.equal(result.injectedText, EXAMPLES)
  assert.deepEqual(result.matchedRules.map((rule) => rule.id), ['preamble', 'pref:1', 'pref:2', 'pref:3'])
  assert.ok(result.warnings.includes('routing-invalid-json'))
  assert.deepEqual(selectInjection('', '<bad>', 'x').injectedText, '')
})
