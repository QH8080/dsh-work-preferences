import test from 'node:test'
import assert from 'node:assert/strict'
import { createInjectionProbe } from '../diagnostics.js'

const registered = { sectionRegistered: true }

test('self-check is honest: saved text without a matching assembly read waits, never green', () => {
  let clock = 100
  const probe = createInjectionProbe({ now: () => clock })
  const initial = probe.status('first preference', registered)
  assert.equal(initial.state, 'waiting')
  assert.equal(initial.lastRead, null)
  assert.equal(initial.chars, 'first preference'.length)

  clock = 200
  probe.read('first preference')
  const green = probe.status('first preference', registered)
  assert.equal(green.state, 'active')
  assert.equal(green.lastRead.at, 200)
  assert.equal(green.lastRead.hash, green.currentHash)
  assert.equal(green.lastRead.matchesCurrent, true)
  assert.equal(green.generation, initial.generation, 'merely checking status must not advance the generation')
})

test('a change after a read goes back to waiting until the new value is read', () => {
  const probe = createInjectionProbe({ now: () => 10 })
  probe.read('old')
  assert.equal(probe.status('old', registered).state, 'active')
  const changed = probe.status('new wording', registered)
  assert.equal(changed.state, 'waiting')
  assert.equal(changed.lastRead.matchesCurrent, false)
  assert.equal(changed.lastRead.hash, probe.status('old', registered).lastRead.hash)

  probe.read('new wording')
  assert.equal(probe.status('new wording', registered).state, 'active')
})

test('A -> B -> A never reuses an old read as proof for the new A', () => {
  const probe = createInjectionProbe({ now: () => 20 })
  probe.read('A')
  assert.equal(probe.status('A', registered).state, 'active')
  probe.read('B')
  assert.equal(probe.status('B', registered).state, 'active')
  assert.equal(probe.status('A', registered).state, 'waiting')
  probe.read('A')
  assert.equal(probe.status('A', registered).state, 'active')
})

test('clearing is off and removes read evidence; re-enabling waits for a fresh read', () => {
  const probe = createInjectionProbe({ now: () => 30 })
  probe.read('A')
  assert.equal(probe.status('A', registered).state, 'active')
  probe.read('')
  const off = probe.status('', registered)
  assert.equal(off.state, 'off')
  assert.equal(off.lastRead, null)
  assert.equal(probe.status('A', registered).state, 'waiting', 'old generation must not look fresh')
  probe.read('A')
  assert.equal(probe.status('A', registered).state, 'active')
})

test('missing registration or a registration error is reported as an error, even when empty', () => {
  const probe = createInjectionProbe({ now: () => 40 })
  probe.read('A')
  const missing = probe.status('A', {})
  assert.equal(missing.state, 'error')
  assert.equal(missing.sectionRegistered, false)
  assert.match(missing.error, /not-registered/)
  assert.equal(probe.status('', {}).state, 'error')
  const failed = probe.status('A', { sectionRegistered: true, registrationError: 'boom' })
  assert.equal(failed.state, 'error')
  assert.equal(failed.error, 'boom')
  assert.equal(probe.status('A', { sectionRegistered: false }).state, 'error')
})

test('fingerprints compare normalized prompt content, not raw surrounding whitespace', () => {
  const probe = createInjectionProbe({ now: () => 50 })
  probe.read('  line one\r\nline two  ')
  probe.observe('line one\nline two')
  const status = probe.status('line one\nline two', registered)
  assert.equal(status.state, 'active')
  assert.equal(status.chars, 'line one\nline two'.length)
})

test('read records the time, chars and fingerprint of exactly what was read', () => {
  let clock = 1
  const probe = createInjectionProbe({ now: () => clock })
  probe.observe('   spaced text   ')
  clock = 777
  probe.read('   spaced text   ')
  const status = probe.status('   spaced text   ', registered)
  assert.equal(status.lastRead.at, 777)
  assert.equal(status.lastRead.chars, 'spaced text'.length)
  assert.equal(status.lastRead.hash.length, 64)
  assert.equal(status.currentHash, status.lastRead.hash)
})
