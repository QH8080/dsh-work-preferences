import { buildPreferencesSection, readInstructions } from './prompt.js'

export { Config } from './config.js'

/** Unique prompt-section name. It can never collide with a built-in section. */
export const SECTION_NAME = 'work-preferences:instructions'

/**
 * Place the section late in the system prompt. Fast-mode's guidance uses 520;
 * 900 keeps this global preference near the end without relying on a private
 * SECTION_ORDERS name that could disappear in a future DSH release.
 */
export const SECTION_ORDER = 900

/**
 * Host-side entry point.
 *
 * The settings page writes the volatile `instructions` field through the
 * settings remote. Its live config layer updates the reference that `apply`
 * received, so every later prompt assembly reads the latest saved text without
 * re-registering the section. The section is installed once and disposed with
 * the plugin's child scope.
 *
 * @param {any} ctx - Cordis host context.
 * @param {unknown} config - config whose volatile fields are live references.
 */
export function apply(ctx, config) {
  ctx.inject(['systemPrompt'], (child) => {
    child.effect(
      () =>
        child.systemPrompt.section({
          name: SECTION_NAME,
          order: SECTION_ORDER,
          // A thunk is read at each assembly. Empty text is dropped by DSH, so
          // turning preferences off removes the whole section from the prompt.
          text: () => buildPreferencesSection(readInstructions(config)),
        }),
      'work-preferences: prompt section'
    )
  })
}
