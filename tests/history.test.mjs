import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { HISTORY_CAPACITY, HistoryStore, textFingerprint } from '../history.js'
import { MAX_INSTRUCTIONS } from '../prompt.js'

async function tempFile(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-wp-history-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return { dir, file: path.join(dir, 'history.json') }
}

test('history keeps only the newest 10 complete snapshots, newest first, and reloads them', async (t) => {
  const { file } = await tempFile(t)
  let clock = 1000
  let seq = 0
  const store = new HistoryStore({ file, now: () => ++clock, makeId: () => String(++seq) })
  for (let i = 1; i <= 12; i += 1) await store.record(`preference ${i}`, { action: 'save' })

  assert.equal(HISTORY_CAPACITY, 10)
  const snapshots = store.snapshot()
  assert.equal(snapshots.length, 10)
  assert.deepEqual(snapshots.map((item) => item.text), Array.from({ length: 10 }, (_, i) => `preference ${12 - i}`))
  assert.ok(snapshots.every((item, i) => i === 0 || snapshots[i - 1].savedAt >= item.savedAt))
  assert.equal(snapshots[0].hash, textFingerprint('preference 12'))

  const reloaded = new HistoryStore({ file })
  assert.deepEqual((await reloaded.load()).map((item) => item.text), snapshots.map((item) => item.text))
  assert.deepEqual(await readdir(path.dirname(file)), ['history.json'], 'atomic write must leave no temp files behind')
})

test('identical consecutive saved text is not duplicated', async (t) => {
  const { file } = await tempFile(t)
  const store = new HistoryStore({ file, now: () => 111, makeId: () => 'a' })
  const first = await store.record('same')
  const second = await store.record('same')
  assert.equal(first.added, true)
  assert.equal(second.added, false)
  assert.equal(store.snapshot().length, 1)
  assert.equal((await store.record('', { action: 'clear' })).added, true)
  assert.equal((await store.record('', { action: 'clear' })).added, false, 'clearing an already empty snapshot is a no-op')
  assert.deepEqual(store.snapshot().map((item) => item.text), ['', 'same'])
})

test('restore metadata and an empty snapshot are preserved', async (t) => {
  const { file } = await tempFile(t)
  let clock = 0
  const store = new HistoryStore({ file, now: () => ++clock, makeId: () => `id${clock}` })
  await store.record('old wording', { action: 'save' })
  await store.record('temporary wording', { action: 'restore-backup' })
  await store.record('old wording', { action: 'restore', referenceId: 'seed' })
  const [restored, backup, first] = store.snapshot()
  assert.equal(restored.action, 'restore')
  assert.equal(restored.referenceId, 'seed')
  assert.equal(backup.action, 'restore-backup')
  assert.equal(first.action, 'save')
})

test('corrupt history is quarantined and a fresh history still works', async (t) => {
  const { dir, file } = await tempFile(t)
  await writeFile(file, '{not valid json', 'utf8')
  const store = new HistoryStore({ file })
  assert.deepEqual(await store.load(), [])
  assert.match(store.warning, /无法解析/)
  const files = await readdir(dir)
  const quarantined = files.find((name) => name.startsWith('history.json.corrupt-'))
  assert.ok(quarantined, 'the unreadable file must be kept for possible manual recovery')
  assert.equal(await readFile(path.join(dir, quarantined), 'utf8'), '{not valid json')
  await store.record('fresh preference')
  assert.equal(store.snapshot()[0].text, 'fresh preference')
  assert.equal((await new HistoryStore({ file }).load())[0].text, 'fresh preference')
})

test('clear removes snapshots from memory and disk without touching any preference file', async (t) => {
  const { file } = await tempFile(t)
  const store = new HistoryStore({ file })
  await store.record('one')
  await store.record('two')
  const result = await store.clear()
  assert.equal(result.cleared, true)
  assert.deepEqual(store.snapshot(), [])
  const persisted = JSON.parse(await readFile(file, 'utf8'))
  assert.deepEqual(persisted.items, [])
})

test('oversized or non-string snapshots are rejected and do not corrupt existing history', async (t) => {
  const { file } = await tempFile(t)
  const store = new HistoryStore({ file })
  await store.record('kept')
  await assert.rejects(store.record('x'.repeat(MAX_INSTRUCTIONS + 1)), /exceeds/)
  await assert.rejects(store.record(42), /must be a string/)
  await assert.rejects(store.record('value', { action: 'bogus' }), /unsupported/)
  assert.deepEqual(store.snapshot().map((item) => item.text), ['kept'])
})

test('concurrent saves are serialized and never exceed capacity', async (t) => {
  const { file } = await tempFile(t)
  let clock = 0
  const store = new HistoryStore({ file, now: () => ++clock, makeId: () => `id${clock}` })
  await Promise.all(Array.from({ length: 18 }, (_, i) => store.record(`concurrent ${i}`)))
  assert.equal(store.snapshot().length, 10)
  assert.equal(new Set(store.snapshot().map((item) => item.text)).size, 10)
  assert.equal(new HistoryStore({ file }).snapshot().length, 0, 'an unloaded reader has an empty cache until load()')
  assert.equal((await new HistoryStore({ file }).load()).length, 10)
})
