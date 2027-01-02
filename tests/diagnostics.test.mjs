import test from 'node:test'
import assert from 'node:assert/strict'
import { createInjectionProbe, userMessageText } from '../diagnostics.js'
import { normalizeRecordsState, selectRecordsInjection } from '../records.js'
import { buildPreferencesSection } from '../prompt.js'
import { textFingerprint } from '../history.js'

const state = normalizeRecordsState({ version: 1, nextId: 3, records: [
  { id: 'rec:1', title: '通用', content: 'always', mode: 'universal' },
  { id: 'rec:2', title: '计算', content: 'math only', mode: 'keywords', keywords: ['计算'] },
] })
const reg = { sectionRegistered: true }
const msg = (id, text, kind = 'user') => ({ id, role: 'user', content: [{ type: 'text', text }], source: { kind } })
const event = (id, text, kind = 'user') => ({ agent: { id: 'agent:1' }, message: msg(id, text, kind) })
const actual = (prompt) => buildPreferencesSection((prompt.includes('计算') ? '### 通用\nalways\n\n### 计算\nmath only' : '### 通用\nalways'))

test('userMessageText takes only text blocks and noteClaimed ignores non-user sources', () => {
  assert.equal(userMessageText(msg('a', 'hello')), 'hello')
  assert.equal(userMessageText({ content: [{ type: 'image' }, { type: 'text', text: 'a' }, { type: 'text', text: 'b' }] }), 'a\nb')
  const p = createInjectionProbe({ now: () => 10 })
  assert.equal(p.noteClaimed(event('a', 'hello', 'system-reminder')), null)
  assert.equal(p.noteClaimed({ agent: { id: 'agent:1' }, message: { role: 'user', content: 'x', source: { kind: 'tool' } } }), null)
  assert.equal(p.noteClaimed(event('a', 'hello')).text, 'hello')
})

test('self-check waits before a new request reads the expected injection', () => {
  const p = createInjectionProbe({ now: () => 100 })
  // With no claimed user turn, only universal rules are expected; no read yet.
  assert.equal(p.status(state, reg).state, 'waiting')
  const e = p.noteClaimed(event('a', '计算这个'))
  assert.equal(p.status(state, reg).state, 'waiting')
  const sel = p.read(selectRecordsInjection(state, '计算这个'), e, actual('计算这个'))
  assert.equal(sel.injectedChars > sel.savedChars, true)
  const after = p.status(state, reg)
  assert.equal(after.state, 'active')
  assert.equal(after.lastRead.matchesCurrent, true)
  assert.deepEqual(after.matchedRules, ['rec:1', 'rec:2'])
  assert.equal(after.lastRead.injectedChars, after.chars)
})

test('a new user turn or changed saved rules requires a fresh read', () => {
  const p = createInjectionProbe({ now: () => 100 })
  let e = p.noteClaimed(event('a', '计算'))
  p.read(selectRecordsInjection(state, '计算'), e, actual('计算'))
  assert.equal(p.status(state, reg).state, 'active')
  e = p.noteClaimed(event('b', '普通聊天'))
  const waiting = p.status(state, reg)
  assert.equal(waiting.state, 'waiting')
  assert.equal(waiting.stateReason, 'new-prompt')
  assert.deepEqual(waiting.matchedRules, ['rec:1'])
  p.read(selectRecordsInjection(state, '普通聊天'), e, actual('普通聊天'))
  assert.equal(p.status(state, reg).state, 'active')
  const changed = normalizeRecordsState({ version: 1, nextId: 4, records: [...state.records, { id: 'rec:3', title: '新', content: 'new', mode: 'universal' }] })
  assert.equal(p.status(changed, reg).state, 'waiting')
})

test('unmatched keyword-only preference is normal off, not waiting or error; re-enable waits', () => {
  const p = createInjectionProbe({ now: () => 100 })
  const only = normalizeRecordsState({ version: 1, nextId: 2, records: [{ id: 'rec:1', title: '条件', content: 'secret', mode: 'keywords', keywords: ['hit'] }] })
  let e = p.noteClaimed(event('a', '没有关键词'))
  assert.equal(p.status(only, reg).state, 'off')
  assert.equal(p.status(only, reg).stateReason, 'unmatched')
  e = p.noteClaimed(event('b', 'hit here'))
  p.read(selectRecordsInjection(only, 'hit here'), e, buildPreferencesSection('### 条件\nsecret'))
  assert.equal(p.status(only, reg).state, 'active')
  e = p.noteClaimed(event('c', 'miss again'))
  assert.equal(p.status(only, reg).state, 'off')
  assert.equal(p.status(only, reg).lastRead, null)
  e = p.noteClaimed(event('d', 'hit again'))
  assert.equal(p.status(only, reg).state, 'waiting')
})

test('empty content is off and missing or failed registration is always error', () => {
  const empty = normalizeRecordsState({ version: 1, nextId: 1, records: [] })
  const p = createInjectionProbe({ now: () => 100 })
  assert.equal(p.status(empty, reg).state, 'off')
  assert.equal(p.status(empty, { sectionRegistered: false }).state, 'error')
  assert.equal(p.status(empty, { sectionRegistered: true, registrationError: 'boom' }).state, 'error')
  const e = p.noteClaimed(event('a', 'hi'))
  p.read(selectRecordsInjection(empty, 'hi'), e, '')
  assert.equal(p.status(empty, { sectionRegistered: false }).state, 'error')
  assert.equal(p.status(empty, { sectionRegistered: false }).stateReason, 'registration')
})

test('evidence compares exactly what was read, not the whole saved text', () => {
  const p = createInjectionProbe({ now: () => 100 })
  const e = p.noteClaimed(event('a', '普通'))
  const text = '### 通用\nalways'
  p.read(selectRecordsInjection(state, '普通'), e, buildPreferencesSection(text))
  let s = p.status(state, reg)
  assert.equal(s.state, 'active')
  assert.equal(s.lastRead.savedChars, 'always'.length + 'math only'.length)
  assert.equal(s.lastRead.injectedChars, text.length)
  assert.equal(s.lastRead.hash, textFingerprint(buildPreferencesSection(text)))
  p.read(selectRecordsInjection(state, '普通'), e, buildPreferencesSection(text + '\nchanged'))
  s = p.status(state, reg)
  assert.equal(s.state, 'waiting')
  assert.equal(s.lastRead.matchesCurrent, false)
})

test('a separate agent does not inherit another agent read evidence', () => {
  const p = createInjectionProbe({ now: () => 100 })
  const e = p.noteClaimed(event('a', '计算'))
  p.read(selectRecordsInjection(state, '计算'), e, actual('计算'))
  assert.equal(p.status(state, reg).state, 'active')
  const e2 = p.noteClaimed({ agent: { id: 'agent:2' }, message: msg('b', '计算') })
  p.read(selectRecordsInjection(state, '计算'), e2, actual('计算'))
  assert.equal(p.status(state, reg).state, 'active')
  p.noteClaimed(event('c', '普通'))
  assert.equal(p.status(state, reg).state, 'waiting')
})

test('reload backfill exposes the current read evidence without a new claimed event', () => {
  const p = createInjectionProbe({ now: () => 100 })
  const entry = p.backfill('agent:1', [msg('a', 'hello')])
  assert.ok(entry)
  p.read(selectRecordsInjection(state, 'hello'), entry, actual('hello'))
  assert.equal(p.status(state, reg).state, 'active')
  assert.deepEqual(p.status(state, reg).lastRead.matchedRules, ['rec:1'])
})
