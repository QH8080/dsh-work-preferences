import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const failures = []
const check = (condition, message) => {
  if (!condition) failures.push(message)
}
const exists = (relative) => fs.existsSync(path.join(root, relative))

check(pkg.name === 'dsh-work-preferences', 'package name must be dsh-work-preferences')
check(typeof pkg.version === 'string' && /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(pkg.version), 'package version must be semver')
check(pkg.type === 'module', 'package must be ESM (type: module)')
check(pkg.private === true, 'package is intentionally private and installed from source')
check(/^\^?0\.4\.0-rc\.1$/.test(pkg.engines?.dsh || ''), 'engines.dsh must stay on the DSH 0.4 line')
check(typeof pkg.engines?.node === 'string' && pkg.engines.node.length > 0, 'engines.node is required')
check(typeof pkg.peerDependencies?.['@deepseek-ai/schemastery'] === 'string', 'schemastery peer dependency is required in linked checkouts')
check(pkg.main === 'index.js' && exists(pkg.main), 'main entry must exist')

const inject = pkg.dsh?.client?.inject
check(pkg.dsh?.client?.platform === 'web', 'dsh.client.platform must be web')
check(Array.isArray(inject), 'dsh.client.inject must be an array')
for (const key of ['slots', 'locale', 'remote', 'remote:settings']) {
  check(inject?.includes(key), `dsh.client.inject is missing ${key}`)
}
check(!inject?.includes('remote.settings'), 'legacy dotted service key remote.settings must not be used in inject')
check(pkg.dsh?.bundle?.patch === './cordis.patch.yml', 'dsh.bundle.patch must point at cordis.patch.yml')
check(exists('cordis.patch.yml'), 'cordis.patch.yml is missing')
const patch = fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8')
check(/id:\s*work-preferences\b/.test(patch), 'cordis patch must insert row work-preferences')
check(/name:\s*dsh-work-preferences\b/.test(patch), 'cordis patch must reference dsh-work-preferences')

for (const [key, target] of Object.entries(pkg.exports || {})) {
  if (typeof target !== 'string') {
    failures.push(`exports.${key} must be a file path string`)
    continue
  }
  if (target.includes('*')) {
    check(exists(path.dirname(target)), `exports.${key} directory is missing`)
  } else {
    check(exists(target), `exports.${key} target is missing: ${target}`)
  }
}
for (const entry of pkg.files || []) {
  check(exists(entry), `files entry is missing: ${entry}`)
}
for (const required of [
  'routing.js',
  'history.js',
  'diagnostics.js',
  'records.js',
  'undo.js',
  'prompt.js',
  'config.js',
  'client.js',
  'tests/routing.test.mjs',
  'tests/history.test.mjs',
  'tests/diagnostics.test.mjs',
  'tests/records.test.mjs',
  'tests/undo.test.mjs',
  'tests/prompt.test.mjs',
  'scripts/ci/validate-package.mjs',
  'scripts/compat/resolve-versions.mjs',
  'scripts/compat/smoke.mjs',
  'scripts/compat/assemble-probe/package.json',
  'scripts/compat/assemble-probe/index.js',
  '.github/workflows/ci.yml',
  '.github/workflows/dsh-compat.yml',
  'README.md',
]) {
  check(exists(required), `required v1.7.0 file is missing: ${required}`)
}
for (const runtimeFile of ['routing.js', 'history.js', 'diagnostics.js', 'records.js', 'undo.js', 'prompt.js', 'config.js', 'client.js']) {
  check((pkg.files || []).includes(runtimeFile), `runtime module must be published in files: ${runtimeFile}`)
}
check(!String(pkg.scripts?.prepare || '').trim(), 'plugin must not need a prepare/build step when linked')

if (failures.length > 0) {
  console.error(`PACKAGE VALIDATION FAILED (${failures.length}):`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}
console.log(`PACKAGE OK: ${pkg.name}@${pkg.version}; dsh ${pkg.engines.dsh}; inject ${inject.join(', ')}`)
