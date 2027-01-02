import test from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_TITLE_LENGTH,
  normalizeTitle,
  normalizeKeywords,
  normalizeRecordsState,
  serializeRecordsState,
  resolveRecordsState,
  migrateLegacyPreferences,
  selectRecordsInjection,
  displayTitle,
  MAX_ROLLBACK_STEPS,
  isCompleteNewRecord,
} from '../records.js'

test('titles keep at most 12 Unicode characters and blank titles display 未命名', () => {
  assert.equal(Array.from(normalizeTitle(' 一二三四五六七八九十十一十二十三  ')).length, MAX_TITLE_LENGTH)
  assert.equal(normalizeTitle('一二三四五六七八九十十一十二十三'), '一二三四五六七八九十十一')
  assert.equal(displayTitle({ title: '' }), '未命名')
  assert.equal(displayTitle({ title: normalizeTitle('  规则\n\t名称 ') }), '规则 名称')
  assert.equal(MAX_ROLLBACK_STEPS, 5)
})

test('new records require both a non-blank title and non-blank content', () => {
  assert.equal(isCompleteNewRecord({ title: '标题', content: '正文' }), true)
  assert.equal(isCompleteNewRecord({ title: '', content: '正文' }), false)
  assert.equal(isCompleteNewRecord({ title: '   \n', content: '正文' }), false)
  assert.equal(isCompleteNewRecord({ title: '标题', content: '' }), false)
  assert.equal(isCompleteNewRecord({ title: '标题', content: '  \r\n\t' }), false)
  assert.equal(isCompleteNewRecord({}), false)
  assert.equal(isCompleteNewRecord(null), false)
})

test('keywords accept one per line, keep commas literal, trim, dedupe case-insensitively, and keep spelling', () => {
  assert.deepEqual(normalizeKeywords('LaTeX, latex\n 整理修改任务清单， 计算 '), ['LaTeX, latex', '整理修改任务清单， 计算'])
  assert.deepEqual(normalizeKeywords(['  ', 'A', 'a']), ['A'])
})

test('record state normalization fills unique ids and preserves order and empty titles', () => {
  const state = normalizeRecordsState({
    version: 1,
    nextId: 3,
    records: [
      { id: 'rec:1', title: '', content: '  第一  条\r\n内容 ', mode: 'universal', keywords: [] },
      { id: 'rec:1', title: '超长标题一二三四五六七八九十甲乙丙', content: '第二条', mode: 'keywords', keywords: ['x'] },
    ],
  })
  assert.equal(state.records.length, 2)
  assert.equal(state.records[0].id, 'rec:1')
  assert.notEqual(state.records[1].id, state.records[0].id)
  assert.equal(state.records[0].title, '')
  assert.equal(state.records[0].content, '第一  条\n内容')
  assert.equal(state.records[1].mode, 'keywords')
  assert.equal(Array.from(state.records[1].title).length, 12)
  assert.equal(state.nextId > 3, true)
  assert.deepEqual(normalizeRecordsState(JSON.parse(serializeRecordsState(state))), state)
})

test('legacy v1.3 instructions + routing migrate losslessly and keep their per-block modes', () => {
  const instructions = '开头总则。\n\n偏好1｜材料与事实\n原文一。\n\n偏好2｜数值计算\n原文二。'
  const routing = JSON.stringify({ version: 1, rules: { 'pref:2': { mode: 'keywords', keywords: ['计算', 'calc'] } } })
  const migrated = migrateLegacyPreferences(instructions, routing)
  const records = migrated.state.records
  assert.equal(records.length, 3)
  assert.equal(records[0].title, '')
  assert.equal(records[0].content, '开头总则。')
  assert.equal(records[0].mode, 'universal')
  assert.equal(records[1].title, '材料与事实')
  assert.equal(records[1].content, '原文一。')
  assert.equal(records[2].mode, 'keywords')
  assert.deepEqual(records[2].keywords, ['计算', 'calc'])
  const all = selectRecordsInjection(migrated.state, '请帮我计算一下')
  assert.equal(all.selected.length, 3)
  assert.ok(all.injectedText.includes('开头总则。\n\n### 材料与事实\n原文一。\n\n### 数值计算\n原文二。'))
  const plain = selectRecordsInjection(migrated.state, '今天天气不错')
  assert.equal(plain.selected.length, 2)
  assert.ok(!plain.injectedText.includes('原文二'))
})

test('unmatched keyword records are omitted, never promoted; empty keywords never match', () => {
  const state = normalizeRecordsState({ version: 1, nextId: 4, records: [
    { id: 'rec:1', title: '通用', content: 'always', mode: 'universal', keywords: [] },
    { id: 'rec:2', title: 'LaTeX', content: 'tex', mode: 'keywords', keywords: ['latex形式'] },
    { id: 'rec:3', title: '空词', content: 'never', mode: 'keywords', keywords: [] },
  ] })
  const hit = selectRecordsInjection(state, '请按  LaTeX形式  输出')
  assert.deepEqual(hit.matchedRules, ['rec:1', 'rec:2'])
  assert.ok(hit.injectedText.includes('### LaTeX\ntex'))
  const miss = selectRecordsInjection(state, '普通聊天')
  assert.deepEqual(miss.matchedRules, ['rec:1'])
  assert.ok(!miss.injectedText.includes('tex'))
  assert.ok(!miss.injectedText.includes('never'))
})

test('only non-empty content is injected and universal title is included as a heading', () => {
  const state = normalizeRecordsState({ version: 1, nextId: 4, records: [
    { id: 'rec:1', title: '  我的标题  ', content: '正文', mode: 'universal' },
    { id: 'rec:2', title: '只有标题', content: '   ', mode: 'universal' },
  ] })
  const selected = selectRecordsInjection(state, 'anything')
  assert.deepEqual(selected.matchedRules, ['rec:1'])
  assert.equal(selected.injectedText, '### 我的标题\n正文')
})

test('canonical records win over stale legacy fields; legacy is used only when records is empty', () => {
  const old = { instructions: '偏好1｜旧\n旧内容', routing: '{"version":1,"rules":{}}' }
  let records = '{"version":1,"nextId":2,"records":[{"id":"rec:1","title":"新","content":"新内容","mode":"universal","keywords":[]}]}'
  const live = { get: () => records, instructions: old.instructions, routing: old.routing }
  assert.equal(resolveRecordsState({ records: live, ...old }).state.records[0].content, '新内容')
  records = ''
  assert.equal(resolveRecordsState({ records: live, ...old }).state.records[0].content, '旧内容')
  assert.equal(resolveRecordsState({ records: '{bad', ...old }).state.records.length, 0)
  assert.equal(resolveRecordsState(null).state.records.length, 0)
})
