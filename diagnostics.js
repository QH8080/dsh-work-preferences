import { buildPreferencesSection } from './prompt.js'
import { selectRecordsInjection, normalizeRecordContent } from './records.js'
import { textFingerprint } from './history.js'

/** Text the user actually typed in a message; other content blocks are ignored. */
export function userMessageText(message) {
  if (message === null || typeof message !== 'object') return ''
  if (typeof message.content === 'string') return message.content
  if (!Array.isArray(message.content)) return ''
  return message.content
    .filter((block) => block !== null && typeof block === 'object' && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
}

function agentIdOf(agent) {
  if (typeof agent === 'string') return agent
  if (agent !== null && typeof agent === 'object') {
    if (typeof agent.id === 'string') return agent.id
    if (typeof agent.sessionId === 'string') return agent.sessionId
  }
  return ''
}

function contextAgentId(context) {
  const agent = context && (context.agent || context.scope)
  const direct = agentIdOf(agent)
  if (direct) return direct
  if (context && context.session && typeof context.session.id === 'string') return context.session.id
  return ''
}

function isUserAuthored(message) {
  return message !== null && typeof message === 'object'
    && message.role === 'user'
    && message.source !== null && typeof message.source === 'object'
    && message.source.kind === 'user'
}

/**
 * Tracks only the latest claimed, user-authored message per agent and the last
 * prompt-section read per agent. Nothing is persisted or uploaded.
 *
 * DSH emits `agent/inbox/claimed` before prompt assembly, while the message is
 * still absent from the session, so this event is the source of "latest user
 * message" for keyword routing. Tool results, system reminders, subagent
 * hand-offs and user-question replies are not user-authored and never match.
 */
export function createInjectionProbe({ now = Date.now } = {}) {
  const prompts = new Map()
  const reads = new Map()
  let nextRevision = 0
  let latest = null

  function recordPrompt(agentId, text, makeLatest) {
    nextRevision += 1
    const entry = { agentId, text, revision: nextRevision, at: now() }
    prompts.set(agentId, entry)
    if (makeLatest) latest = entry
    return entry
  }

  function noteClaimed(event) {
    if (event === null || typeof event !== 'object') return null
    const message = event.message && typeof event.message === 'object' ? event.message : event
    if (!isUserAuthored(message)) return null
    const agentId = agentIdOf(event.agent)
    if (!agentId) return null
    return recordPrompt(agentId, userMessageText(message), true)
  }

  /** Recover the previous user turn after a plugin hot reload. */
  function backfill(agentId, messages) {
    if (typeof agentId !== 'string' || agentId.length === 0) return null
    const existing = prompts.get(agentId)
    if (existing) return existing
    if (!Array.isArray(messages)) return null
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index]
      // After a reload there may be no new claimed event for the active turn.
      // Treat the recovered most-recent user message like the last claimed one
      // so the actual read recorded by the section thunk is visible to the UI.
      if (isUserAuthored(message)) return recordPrompt(agentId, userMessageText(message), true)
    }
    return null
  }

  function promptFor(context) {
    const id = contextAgentId(context)
    return id ? prompts.get(id) || null : null
  }

  function agentIdFor(context) {
    return contextAgentId(context)
  }

  /** Called by the prompt section thunk after it computes what it really returns. */
  function read(selection, entry, actualText) {
    if (!entry || typeof entry.agentId !== 'string') return null
    const record = {
      at: now(),
      agentId: entry.agentId,
      revision: entry.revision,
      configKey: selection.configKey,
      hash: textFingerprint(actualText),
      chars: actualText.length,
      injectedChars: selection.injectedChars,
      savedChars: selection.savedChars,
      matchedRules: selection.matchedRules,
    }
    reads.set(entry.agentId, record)
    return record
  }

  /**
   * Compare the last real prompt read with the current state and latest
   * user-authored prompt. A match proves the host read the current expected
   * content; it does not prove the model obeyed.
   */
  function status(state, registration = {}) {
    const registrationError = typeof registration.registrationError === 'string' ? registration.registrationError : ''
    const error = registrationError || (registration.sectionRegistered === true ? '' : 'prompt-section-not-registered')
    const promptText = latest === null ? '' : latest.text
    const expected = selectRecordsInjection(state, promptText)
    const expectedSection = expected.injectedText.length > 0 ? buildPreferencesSection(expected.injectedText) : ''
    const expectedActive = expectedSection.length > 0
    const expectedHash = expectedActive ? textFingerprint(expectedSection) : ''
    const configKey = expected.configKey
    let lastRead = latest === null ? null : (reads.get(latest.agentId) || null)
    // Retiring the whole section invalidates old read evidence. Re-enabling the
    // same content later must wait for a fresh read.
    if (lastRead !== null && !expectedActive) {
      reads.delete(latest.agentId)
      lastRead = null
    }
    const matchesCurrent = Boolean(
      latest !== null
      && lastRead !== null
      && lastRead.revision === latest.revision
      && lastRead.configKey === configKey
      && lastRead.hash === expectedHash
      && lastRead.revision === latest.revision,
    )

    const hasContent = expected.records.some((record) => normalizeRecordContent(record.content).length > 0)
    let checkState
    let stateReason
    if (error) {
      checkState = 'error'
      stateReason = 'registration'
    } else if (!expectedActive) {
      checkState = 'off'
      stateReason = hasContent ? 'unmatched' : 'empty'
    } else if (matchesCurrent) {
      checkState = lastRead.injectedChars > 0 ? 'active' : 'off'
      stateReason = lastRead.injectedChars > 0 ? 'verified' : 'unmatched'
    } else {
      checkState = 'waiting'
      if (latest === null) stateReason = 'no-request'
      else if (lastRead === null) stateReason = 'no-read'
      else if (lastRead.revision !== latest.revision) stateReason = 'new-prompt'
      else stateReason = 'config-changed'
    }

    return {
      state: checkState,
      stateReason,
      error,
      sectionRegistered: registration.sectionRegistered === true,
      currentHash: expectedHash,
      chars: expected.injectedChars,
      savedChars: expected.savedChars,
      ruleCount: expected.records.length,
      universalCount: expected.records.filter((record) => record.mode === 'universal').length,
      keywordCount: expected.records.filter((record) => record.mode === 'keywords').length,
      matchedRules: expected.matchedRules,
      selectedCount: expected.selected.length,
      hasUserPrompt: latest !== null,
      lastRead: lastRead === null
        ? null
        : {
            at: lastRead.at,
            hash: lastRead.hash,
            chars: lastRead.chars,
            injectedChars: lastRead.injectedChars,
            savedChars: lastRead.savedChars,
            matchesCurrent,
            matchedRules: lastRead.matchedRules,
          },
    }
  }

  return { noteClaimed, backfill, promptFor, agentIdFor, read, status }
}
