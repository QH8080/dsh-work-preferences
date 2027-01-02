import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { UndoStore, rollbackAvailable } from '../undo.js'
import { normalizeRecordsState, serializeRecordsState, MAX_ROLLBACK_STEPS } from '../records.js'

const state = (text) => normalizeRecordsState({ version: 1, nextId: 2, records: [
  { id: 'rec:1', title: '规则', content: text, mode: 'universal', keywords: [] },
] })

test('new save remembers the previous state, resets the counter, and undo allows only 5 steps', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wp-undo-'))
  try {
    const store = new UndoStore({ file: path.join(dir, 'undo.json') })
    const s1 = state('one')
    const s2 = state('two')
    const s3 = state('three')
    const s4 = state('four')
    const s5 = state('five')
    await store.afterSave(s1)
    await store.afterSave(s2)
    await store.afterSave(s3)
    await store.afterSave(s4)
    await store.afterSave(s5)
    assert.equal(store.snapshot().used, 0)
    const seen = []
    for (let i = 0; i < MAX_ROLLBACK_STEPS; i += 1) {
      const pick = await store.candidate()
      seen.push(pick && pick.target.records[0].content)
      if (pick) await store.consume()
    }
    assert.deepEqual(seen, ['five', 'four', 'three', 'two', 'one'])
    assert.equal(await store.candidate(), null)
    assert.equal(store.snapshot().used, MAX_ROLLBACK_STEPS)
    assert.equal(rollbackAvailable(store.snapshot()), false)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('new save after rollback resets allowance to zero and persists across instances', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wp-undo-'))
  try {
    const file = path.join(dir, 'undo.json')
    const store = new UndoStore({ file })
    await store.afterSave(state('a'))
    await store.afterSave(state('b'))
    await store.consume()
    const reopened = new UndoStore({ file })
    assert.equal((await reopened.candidate()).remaining, MAX_ROLLBACK_STEPS - 1)
    await reopened.afterSave(state('c'))
    assert.equal((await reopened.candidate()).used, 0)
    assert.equal(JSON.parse(await readFile(file, 'utf8')).used, 0)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('legacy seed is kept when present, deduplicated, and supports multiple undo states', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wp-undo-'))
  try {
    const file = path.join(dir, 'undo.json')
    const seed = [serializeRecordsState(state('older')), serializeRecordsState(state('middle'))]
    const store = new UndoStore({ file })
    await store.initialize(seed)
    assert.deepEqual(await store.load(), await new UndoStore({ file }).load())
    assert.equal((await store.candidate()).target.records[0].content, 'older')
    await store.consume()
    assert.equal((await store.candidate()).target.records[0].content, 'middle')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('empty or corrupt undo file degrades safely without crashing', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'wp-undo-'))
  try {
    const file = path.join(dir, 'undo.json')
    await writeFile(file, '{not json', 'utf8')
    const store = new UndoStore({ file })
    const loaded = await store.load()
    assert.equal(loaded.stack.length, 0)
    assert.match(store.warning, /回退记录读取失败/)
    assert.equal(await store.candidate(), null)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
