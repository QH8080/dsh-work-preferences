import { normalizeInstructions } from './prompt.js'
import { textFingerprint } from './history.js'

/**
 * Tracks, without calling a model, whether the host prompt section was read
 * for a system-prompt assembly and whether that read matches the currently
 * saved preference.
 *
 * The generation counter makes a read of an older value never look fresh:
 * changing A -> B -> A creates a new generation, so only a read made after the
 * latest change can produce the green state.
 *
 * @param {{ now?: () => number }} [options]
 */
export function createInjectionProbe({ now = Date.now } = {}) {
  let generation = 0
  let current = null
  let lastRead = null

  function fingerprint(raw) {
    const normalized = normalizeInstructions(raw)
    return {
      active: normalized.length > 0,
      chars: normalized.length,
      hash: textFingerprint(normalized),
    }
  }

  /** Notice a changed saved value without inventing read evidence. */
  function observe(raw) {
    const next = fingerprint(raw)
    if (
      current === null ||
      current.active !== next.active ||
      current.chars !== next.chars ||
      current.hash !== next.hash
    ) {
      generation += 1
      current = next
    }
    return current
  }

  /** Called only by the live prompt section's text thunk. */
  function read(raw) {
    const live = observe(raw)
    if (live.active) {
      lastRead = {
        at: now(),
        generation,
        hash: live.hash,
        chars: live.chars,
      }
    } else {
      lastRead = null
    }
    return live
  }

  /**
   * @param {unknown} raw current saved config value
   * @param {{ sectionRegistered?: boolean, registrationError?: string }} registration
   */
  function status(raw, registration = {}) {
    const live = observe(raw)
    const registrationError = typeof registration.registrationError === 'string' ? registration.registrationError : ''
    const error = registrationError || (registration.sectionRegistered === true ? '' : 'prompt-section-not-registered')

    let state
    if (error) state = 'error'
    else if (!live.active) state = 'off'
    else if (lastRead !== null && lastRead.generation === generation && lastRead.hash === live.hash) state = 'active'
    else state = 'waiting'

    return {
      state,
      error,
      sectionRegistered: registration.sectionRegistered === true,
      currentHash: live.hash,
      chars: live.chars,
      generation,
      lastRead: lastRead === null
        ? null
        : {
            at: lastRead.at,
            hash: lastRead.hash,
            chars: lastRead.chars,
            generation: lastRead.generation,
            matchesCurrent: lastRead.generation === generation && lastRead.hash === live.hash,
          },
    }
  }

  return { observe, read, status }
}
