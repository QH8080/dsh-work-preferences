#!/usr/bin/env node
/**
 * Resolve the DSH versions tested by dsh-compat.yml.
 *
 * Normal scheduled runs always test the declared minimum plus the newest
 * stable and newest prerelease versions published to npm. A manual dispatch
 * can request one exact version; the minimum is still included.
 */
import fs from 'node:fs'

const REGISTRY = 'https://registry.npmjs.org/@deepseek-ai%2Fdsh'
const MINIMUM = '0.4.0-rc.1'
const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/

function parse(version) {
  const match = SEMVER.exec(version)
  if (!match) return null
  return {
    numbers: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] ? match[4].split('.') : [],
  }
}

function compareIdentifier(left, right) {
  const leftNumeric = /^\d+$/.test(left)
  const rightNumeric = /^\d+$/.test(right)
  if (leftNumeric && rightNumeric) return Number(left) - Number(right)
  if (leftNumeric) return -1
  if (rightNumeric) return 1
  return left < right ? -1 : left > right ? 1 : 0
}

export function compareSemver(left, right) {
  const a = typeof left === 'string' ? parse(left) : left
  const b = typeof right === 'string' ? parse(right) : right
  if (!a || !b) throw new Error('compareSemver expects valid semantic versions')
  for (let index = 0; index < 3; index += 1) {
    if (a.numbers[index] !== b.numbers[index]) return a.numbers[index] - b.numbers[index]
  }
  if (a.prerelease.length === 0 && b.prerelease.length === 0) return 0
  if (a.prerelease.length === 0) return 1
  if (b.prerelease.length === 0) return -1
  const length = Math.max(a.prerelease.length, b.prerelease.length)
  for (let index = 0; index < length; index += 1) {
    if (a.prerelease[index] === undefined) return -1
    if (b.prerelease[index] === undefined) return 1
    const difference = compareIdentifier(a.prerelease[index], b.prerelease[index])
    if (difference !== 0) return difference
  }
  return 0
}

const requested = (process.env.REQUESTED_DSH_VERSION || '').trim()
const response = await fetch(REGISTRY, {
  headers: { accept: 'application/json', 'user-agent': 'dsh-work-preferences-compat' },
  signal: AbortSignal.timeout(30000),
})
if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`)
const metadata = await response.json()
const published = Object.keys(metadata.versions || {}).filter((version) => parse(version) !== null)
if (!published.includes(MINIMUM)) throw new Error(`registry metadata is missing the minimum version ${MINIMUM}`)

const chosen = []
const add = (version) => {
  if (typeof version === 'string' && version.length > 0 && !chosen.includes(version)) chosen.push(version)
}
add(MINIMUM)

if (requested) {
  if (!parse(requested)) throw new Error(`invalid requested DSH version: ${requested}`)
  if (!published.includes(requested)) throw new Error(`requested DSH version is not published on npm: ${requested}`)
  add(requested)
} else {
  const sorted = [...published].sort(compareSemver)
  const stable = sorted.filter((version) => parse(version).prerelease.length === 0).at(-1)
  const prerelease = sorted.filter((version) => parse(version).prerelease.length > 0).at(-1)
  add(metadata['dist-tags']?.latest)
  add(stable)
  add(prerelease)
}

const matrix = { include: chosen.map((version) => ({ version })) }
const json = JSON.stringify(matrix)
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${json}\n`)
if (process.env.GITHUB_STEP_SUMMARY) {
  const lines = [
    '### DSH versions under test',
    '',
    ...chosen.map((version) => `- \`${version}\`${version === MINIMUM ? ' (minimum supported)' : ''}`),
    '',
  ]
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`)
}
console.log(`DSH compatibility matrix: ${json}`)
