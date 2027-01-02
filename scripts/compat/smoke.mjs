#!/usr/bin/env node
/**
 * Real-load compatibility smoke test for dsh-work-preferences.
 *
 * Runs only in an isolated temporary DSH_HOME:
 *   1. install an official @deepseek-ai/dsh CLI release
 *   2. initialize a fresh profile from the shipped `web` template
 *   3. install this checkout and the CI-only assemble probe with `dsh plugin`
 *   4. boot the real Web app, open Settings, add a marker preference record
 *   5. ask the live host to assemble its system prompt (no paid model call)
 *   6. verify the marker is in the real assembly and the v1.4 self-check stays
 *      waiting honestly (no user message was claimed in this isolated smoke run)
 *
 * Required on PATH: dsh, pnpm, node. Playwright must be importable from the
 * repository checkout. The workflow installs both before running this file.
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { buildPreferencesSection } from '../../prompt.js'
import { selectRecordsInjection } from '../../records.js'

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const PROFILE = 'wp-ci'
const DSH_BIN = process.env.DSH_BIN || 'dsh'
const DSH_VERSION_UNDER_TEST = (process.env.DSH_VERSION_UNDER_TEST || '').trim()
const KEEP_TEMP = process.env.WP_COMPAT_KEEP_TEMP === '1'

let stage = 'setup'
let tempRoot = ''
let workspace = ''
let browser = null
let server = null
let serverLog = ''
let serverExited = null
const pageErrors = []

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const stripAnsi = (text) => String(text || '').replace(/\u001B\[[0-9;?]*[ -/]*[@-~]/g, '')
const sanitize = (text) => stripAnsi(text)
  .replace(/([?&]token=)[^\s&#]+/gi, '$1***')
  .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1***')
  .replace(/(Cookie:\s*)[^\r\n]+/gi, '$1***')
const tail = (text, limit = 6000) => {
  const clean = sanitize(text)
  return clean.length > limit ? clean.slice(-limit) : clean
}

async function waitForValue(fn, { timeout = 30000, interval = 300, label = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  let lastError = null
  while (Date.now() < deadline) {
    try {
      const value = await fn()
      if (value) return value
      lastError = null
    } catch (error) {
      lastError = error
    }
    await sleep(interval)
  }
  throw new Error(`timed out after ${timeout}ms waiting for ${label}${lastError ? ` (${lastError.message})` : ''}`)
}

function runCli(args, { cwd, env, timeout = 180000, allowFailure = false }) {
  const result = spawnSync(DSH_BIN, args, {
    cwd,
    env,
    encoding: 'utf8',
    timeout,
    maxBuffer: 32 * 1024 * 1024,
    windowsHide: true,
  })
  const output = `${result.stdout || ''}${result.stderr || ''}`
  if (!allowFailure && (result.error || result.status !== 0)) {
    const reason = result.error ? result.error.message : `exit code ${result.status}${result.signal ? `, signal ${result.signal}` : ''}`
    throw new Error(`\`${DSH_BIN} ${args.join(' ')}\` failed (${reason}):\n${tail(output)}`)
  }
  return { status: result.status, output, error: result.error }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close(() => resolve(port))
    })
  })
}

function startupUrl(text) {
  const clean = stripAnsi(text)
  for (const line of clean.split(/\r?\n/)) {
    if (!/dsh\s+web\s*:/i.test(line)) continue
    const match = line.match(/https?:\/\/[^\s]+/)
    if (match) return match[0].replace(/[),.;]+$/, '')
  }
  const fallback = clean.match(/https?:\/\/[^\s]+[?&]token=[^\s]+/i)
  return fallback ? fallback[0].replace(/[),.;]+$/, '') : null
}

async function stopServer() {
  if (!server || serverExited) return
  try {
    if (process.platform === 'win32') server.kill('SIGTERM')
    else process.kill(-server.pid, 'SIGTERM')
  } catch {
    // Already exited.
  }
  await waitForValue(() => serverExited !== null || server.exitCode !== null, {
    timeout: 5000,
    interval: 100,
    label: 'isolated DSH server to stop',
  }).catch(() => {})
  // `child.killed` only says SIGTERM was sent; it does not mean the process
  // exited. Base the escalation on actual exit state instead.
  const stillRunning = () => serverExited === null && server.exitCode === null && server.signalCode === null
  if (stillRunning()) {
    try {
      if (process.platform === 'win32') server.kill('SIGKILL')
      else process.kill(-server.pid, 'SIGKILL')
    } catch {
      // Best effort during cleanup.
    }
  }
  if (stillRunning()) {
    await waitForValue(() => !stillRunning(), {
      timeout: 3000,
      interval: 100,
      label: 'isolated DSH server to force-stop',
    }).catch(() => {})
  }
}

function versionTokens(text) {
  const clean = stripAnsi(text)
  const expression = /(?:^|[^0-9A-Za-z])v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)(?![0-9A-Za-z])/g
  return [...clean.matchAll(expression)].map((match) => match[1])
}

async function readHostState(page) {
  return page.evaluate(async () => {
    try {
      const response = await fetch('/api/work-preferences', { cache: 'no-store' })
      const text = await response.text()
      let json = null
      try {
        json = JSON.parse(text)
      } catch {
        // Reported below as a malformed host response.
      }
      return { status: response.status, json, text: text.slice(0, 400) }
    } catch (error) {
      return { status: 0, json: null, text: String(error) }
    }
  })
}

async function main() {
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-work-preferences-ci-'))
  workspace = path.join(tempRoot, 'workspace')
  const home = path.join(tempRoot, 'home')
  fs.mkdirSync(workspace, { recursive: true })
  fs.mkdirSync(home, { recursive: true })
  const env = { ...process.env, DSH_HOME: home, NO_COLOR: '1', FORCE_COLOR: '0', CI: '1' }
  for (const key of ['DSH_PROFILE', 'DSH_PROFILE_DIR', 'DSH_WEB_URL', 'DSH_SESSION_ID']) delete env[key]

  stage = 'verify installed DSH CLI version'
  const versionResult = runCli(['--version'], { cwd: workspace, env, timeout: 60000 })
  // Compare whole SemVer tokens, not substrings: "0.4.0" must not match
  // "0.4.0-rc.1".
  if (DSH_VERSION_UNDER_TEST && !versionTokens(versionResult.output).includes(DSH_VERSION_UNDER_TEST)) {
    throw new Error(`expected DSH ${DSH_VERSION_UNDER_TEST}, but \`dsh --version\` printed: ${tail(versionResult.output, 500)}`)
  }

  stage = 'initialize isolated web profile from the shipped template'
  runCli(['--profile', PROFILE, '--from-default-profile', 'web', '--dump-config'], {
    cwd: workspace,
    env,
    timeout: 120000,
  })

  stage = 'install dsh-work-preferences through the official plugin command'
  runCli(['plugin', '--profile', PROFILE, 'add', REPO_ROOT], { cwd: workspace, env, timeout: 240000 })

  const probePath = path.join(REPO_ROOT, 'scripts', 'compat', 'assemble-probe')
  stage = 'install the CI-only assemble probe through the official plugin command'
  runCli(['plugin', '--profile', PROFILE, 'add', probePath], { cwd: workspace, env, timeout: 240000 })

  stage = 'load the composed profile (dump-config)'
  const composed = runCli(['--profile', PROFILE, '--dump-config'], { cwd: workspace, env, timeout: 120000 })
  for (const name of ['dsh-work-preferences', 'dsh-work-preferences-ci-probe']) {
    if (!composed.output.includes(name)) throw new Error(`composed profile does not contain ${name}`)
  }
  if (/work-preferences.*incompatib|incompatible.*work-preferences/i.test(composed.output)) {
    throw new Error('the composed profile contains a work-preferences compatibility warning')
  }

  stage = 'start isolated DSH Web app'
  const port = await freePort()
  serverLog = ''
  server = spawn(DSH_BIN, ['--profile', PROFILE, '--no-open', '--host', '127.0.0.1', '--port', String(port)], {
    cwd: workspace,
    env,
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  server.stdout.setEncoding('utf8')
  server.stderr.setEncoding('utf8')
  server.stdout.on('data', (chunk) => { serverLog += chunk })
  server.stderr.on('data', (chunk) => { serverLog += chunk })
  server.once('exit', (code, signal) => {
    serverExited = { code, signal }
  })
  const url = await waitForValue(() => {
    if (serverExited) throw new Error(`DSH server exited before printing a URL (${JSON.stringify(serverExited)}):\n${tail(serverLog)}`)
    return startupUrl(serverLog)
  }, { timeout: 120000, interval: 300, label: 'DSH Web startup URL' })

  stage = 'open the real Web UI in headless Chromium'
  browser = await chromium.launch({ headless: true, args: process.platform === 'linux' ? ['--no-sandbox'] : [] })
  const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 1200 } })
  const page = await context.newPage()
  page.setDefaultTimeout(30000)
  page.on('pageerror', (error) => { pageErrors.push(error.message) })
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})
  await page.waitForFunction(() => Boolean(document.body && document.body.innerText.trim().length > 0))
  await sleep(1500)

  stage = 'open Settings and the task-preferences page'
  const navButton = page.getByRole('button', { name: /^任务偏好$|^Task preferences$/ }).first()
  let settingsOpened = false
  for (const shortcut of ['Control+,', 'Control+Comma']) {
    await page.keyboard.press(shortcut).catch(() => {})
    await sleep(900)
    if (await navButton.count() > 0) {
      settingsOpened = true
      break
    }
  }
  if (!settingsOpened) throw new Error(`Settings did not expose the task-preferences entry. Page text: ${tail(await page.locator('body').innerText(), 1200)}`)
  await navButton.click()
  await page.locator('.wp14-page').waitFor({ state: 'visible', timeout: 30000 })
  const addButton = page.getByRole('button', { name: /增加记录/ }).first()
  await addButton.waitFor({ state: 'visible', timeout: 30000 })

  const initial = await readHostState(page)
  if (initial.status !== 200 || initial.json?.ok !== true) {
    throw new Error(`same-origin host API was not readable from the settings page (HTTP ${initial.status}): ${tail(initial.text, 500)}`)
  }
  if (initial.json.apiVersion !== 2 || !Array.isArray(initial.json.state?.records) || initial.json.state.records.length !== 0) {
    throw new Error(`isolated profile must start with an empty records list: ${tail(initial.text, 700)}`)
  }
  if (initial.json.undo?.available !== false) throw new Error('undo should be unavailable before the first save')

  stage = 'add a universal marker record through the real settings page'
  const marker = `DSH-WP-COMPAT-${crypto.randomBytes(8).toString('hex')}`
  await addButton.click()
  const addDialog = page.locator('[role="dialog"][aria-label="增加记录"]')
  await addDialog.waitFor({ state: 'visible', timeout: 15000 })
  await addDialog.getByLabel('偏好标题').fill('CI marker')
  await addDialog.getByLabel('偏好内容').fill(marker)
  await addDialog.getByRole('button', { name: '完成并关闭' }).click()

  const savedState = await waitForValue(async () => {
    const state = await readHostState(page)
    const body = state.json
    if (
      state.status === 200 &&
      body?.ok === true &&
      body.apiVersion === 2 &&
      body.state?.records?.length === 1 &&
      body.state.records[0]?.content === marker &&
      body.state.records[0]?.mode === 'universal'
    ) return body
    return null
  }, { timeout: 30000, interval: 500, label: 'auto-saved universal marker record' })

  const selection = selectRecordsInjection(savedState.state, '')
  if (selection.injectedText.length === 0) throw new Error('the universal marker record must produce an injected preference text')
  const expectedSection = buildPreferencesSection(selection.injectedText)
  const expectedHash = crypto.createHash('sha256').update(expectedSection, 'utf8').digest('hex')

  const waitingState = await waitForValue(async () => {
    const state = await readHostState(page)
    const body = state.json
    if (
      state.status === 200 &&
      body?.ok === true &&
      body.check?.state === 'waiting' &&
      body.check?.stateReason === 'no-request' &&
      body.check?.hasUserPrompt === false &&
      body.check?.lastRead === null &&
      body.check?.currentHash === expectedHash &&
      body.check?.chars === selection.injectedChars &&
      body.check?.ruleCount === 1 &&
      body.check?.universalCount === 1 &&
      body.undo?.available === true
    ) return body
    return null
  }, { timeout: 30000, interval: 500, label: 'honest waiting self-check and available undo after auto-save' })

  stage = 'verify auto-save and waiting state are rendered in the v1.4 UI'
  await waitForValue(async () => {
    const check = page.locator('.wp14-check')
    if ((await check.count()) === 0) return false
    return /等待生效/.test(await check.innerText())
  }, { timeout: 15000, interval: 400, label: 'rendered waiting self-check after auto-save' })
  await waitForValue(async () => {
    const alert = page.locator('[role="status"]')
    if ((await alert.count()) === 0) return false
    return /已自动保存/.test(await alert.innerText())
  }, { timeout: 15000, interval: 300, label: 'rendered auto-save confirmation' })
  const recordToggle = page.locator('.wp14-recToggle').first()
  if ((await recordToggle.count()) > 0 && (await page.locator('textarea[aria-label="偏好正文"]').count()) === 0) {
    await recordToggle.click()
  }
  await waitForValue(async () => {
    const boxes = page.locator('textarea[aria-label="偏好正文"]')
    if ((await boxes.count()) === 0) return false
    return (await boxes.first().inputValue()) === marker
  }, { timeout: 15000, interval: 300, label: 'marker record content rendered in editable record card' })

  stage = 'assemble the live system prompt and verify the marker'
  const probe = await page.evaluate(async (value) => {
    try {
      const response = await fetch(`/api/work-preferences-ci-probe?marker=${encodeURIComponent(value)}`, { cache: 'no-store' })
      const text = await response.text()
      let json = null
      try {
        json = JSON.parse(text)
      } catch {
        // Reported below.
      }
      return { status: response.status, json, text: text.slice(0, 500) }
    } catch (error) {
      return { status: 0, json: null, text: String(error) }
    }
  }, marker)
  if (probe.status !== 200 || probe.json?.ok !== true || probe.json?.sectionNameFound !== true || probe.json?.markerMatched !== true) {
    throw new Error(`systemPrompt.assemble probe did not find the marker (HTTP ${probe.status}): ${tail(probe.text, 700)}`)
  }

  // This smoke run never claims a user-authored message for an agent. The
  // contextless diagnostic assembly above is real, but it is deliberately not
  // counted as "the next model request read your saved preference". The new
  // self-check must therefore remain honestly waiting with no lastRead record.
  const finalState = await waitForValue(async () => {
    const state = await readHostState(page)
    const body = state.json
    if (
      state.status === 200 &&
      body?.ok === true &&
      body.check?.state === 'waiting' &&
      body.check?.stateReason === 'no-request' &&
      body.check?.hasUserPrompt === false &&
      body.check?.lastRead === null &&
      body.check?.currentHash === expectedHash &&
      body.check?.chars === selection.injectedChars
    ) return body
    return null
  }, { timeout: 20000, interval: 300, label: 'honest waiting self-check without a claimed user message' })

  stage = 'verify the waiting state stays rendered after the contextless probe'
  await waitForValue(async () => {
    const check = page.locator('.wp14-check')
    if ((await check.count()) === 0) return false
    return /等待生效/.test(await check.innerText())
  }, { timeout: 15000, interval: 400, label: 'rendered waiting self-check after the contextless probe' })
  if (pageErrors.length > 0) throw new Error(`Web UI raised page errors: ${pageErrors.join(' | ')}`)

  console.log(JSON.stringify({
    ok: true,
    dshVersion: DSH_VERSION_UNDER_TEST || 'installed by workflow',
    markerMatchedInAssembly: probe.json.markerMatched,
    sectionNameFound: probe.json.sectionNameFound,
    selfCheckAfterSave: waitingState.check.state,
    selfCheckAfterContextlessAssembly: finalState.check.state,
    records: finalState.state.records.length,
    injectedChars: finalState.check.chars,
  }, null, 2))
}

let failure = null
try {
  await main()
} catch (error) {
  failure = error
  const message = error && error.stack ? error.stack : String(error)
  const report = [
    'DSH compatibility smoke test FAILED',
    `stage: ${stage}`,
    `DSH version under test: ${DSH_VERSION_UNDER_TEST || '(not passed)'}`,
    '',
    '--- sanitized error ---',
    tail(message, 8000),
    '',
    '--- sanitized server log tail ---',
    tail(serverLog, 8000),
    '',
    '--- page errors ---',
    sanitize(pageErrors.join('\n')).slice(-4000),
    '',
  ].join('\n')
  console.error(report)
  try {
    const artifactDir = path.join(REPO_ROOT, 'compat-artifacts')
    fs.mkdirSync(artifactDir, { recursive: true })
    fs.writeFileSync(path.join(artifactDir, 'failure.txt'), report, 'utf8')
    fs.writeFileSync(path.join(artifactDir, 'stage.txt'), stage, 'utf8')
  } catch (artifactError) {
    console.error(`could not write sanitized failure artifact: ${artifactError.message}`)
  }
} finally {
  if (browser) await browser.close().catch(() => {})
  await stopServer()
  if (tempRoot && !KEEP_TEMP) {
    try {
      fs.rmSync(tempRoot, { recursive: true, force: true })
    } catch {
      // Windows can keep a recently used file open briefly; CI only needs cleanup best effort.
    }
  }
}
if (failure) process.exit(1)
