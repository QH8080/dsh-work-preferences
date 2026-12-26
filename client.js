window.__ModuleLoader__.load({
  id: 'dsh-work-preferences',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-work-preferences'
    const PAGE_SLOT = 'settings.section'
    const ICON_SLOT = 'settings.section.icon'
    const ENTRY_ID = 'work-preferences'
    const ENTRY_ORDER = 5
    const MAX_LENGTH = 10000
    const DESCRIBE_TIMEOUT = 8000
    const UPDATE_TIMEOUT = 15000

    /* ------------------------------------------------------------- dictionaries */

    const zh = {
      'meta.title': '工作任务偏好指令',
      title: '工作任务偏好指令',
      subtitle: '把你的固定工作要求存下来，之后的任务会自动带上，不用每次重复说明。',
      'badge.active': '已设置',
      'badge.empty': '未设置',
      'badge.readonly': '只读',
      'editor.label': '偏好内容',
      'editor.hint': 'Ctrl + Enter 保存',
      'editor.placeholder': '例如：\n• 回答先给结论，再给关键依据，少说客套话。\n• 输出保持简洁，优先使用小标题和清单。\n• 写代码前先了解现有实现，改动尽量小而完整。',
      'editor.counter': '{count} / {max} 字符',
      'load.loading': '正在读取偏好设置…',
      'load.errorTitle': '暂时无法读取设置',
      'load.errorBody': '请确认 DSH 连接正常后重试。你的设置没有被修改。',
      'load.retry': '重试',
      'absent.title': '还没有偏好设置条目',
      'absent.body': '插件配置尚未加载。请重新启用插件，或重启 DSH 后再打开本页。',
      'status.saving': '正在保存…',
      'status.saveFailed': '保存失败：{error}',
      'status.saved': '已保存，之后的任务会自动应用。',
      'status.cleared': '已清空，偏好指令已停用。',
      'status.external': '此设置已在其他窗口更新。最新保存的内容已载入，你的草稿尚未保存。',
      'status.dirty': '有未保存的更改',
      'status.empty': '当前为空，偏好未启用',
      'status.clean': '当前内容已保存',
      'status.readonly': '当前为只读，无法在这里保存。',
      'actions.save': '保存',
      'actions.saving': '保存中…',
      'actions.reset': '还原',
      'errors.tooLong': '内容超过 {max} 字符上限，请先删减后再保存。',
      'notice.help': '偏好会应用到之后的任务；当前对话里的明确要求优先。这里只调整表达与做事方式，不会改变工具权限。',
    }

    const en = {
      'meta.title': 'Work task preferences',
      title: 'Work task preferences',
      subtitle: 'Save your standing work instructions once — every future task will carry them automatically.',
      'badge.active': 'Active',
      'badge.empty': 'Not set',
      'badge.readonly': 'Read-only',
      'editor.label': 'Preferences',
      'editor.hint': 'Ctrl + Enter to save',
      'editor.placeholder': 'For example:\n• Lead with the conclusion, then give the key evidence. Skip pleasantries.\n• Keep answers concise; prefer short headings and lists.\n• Understand the existing implementation before changing code; keep edits small and complete.',
      'editor.counter': '{count} / {max} characters',
      'load.loading': 'Loading preferences…',
      'load.errorTitle': "Couldn't load these settings",
      'load.errorBody': 'Check that DSH is connected and try again. Your settings were not changed.',
      'load.retry': 'Try again',
      'absent.title': "Preferences aren't available yet",
      'absent.body': "The plugin configuration hasn't loaded. Re-enable the plugin or restart DSH, then open this page again.",
      'status.saving': 'Saving…',
      'status.saveFailed': "Couldn't save: {error}",
      'status.saved': 'Saved. Future tasks will apply these preferences.',
      'status.cleared': 'Cleared. Preferences are now off.',
      'status.external': 'These settings changed in another window. The latest saved content is loaded; your draft is not saved yet.',
      'status.dirty': 'Unsaved changes',
      'status.empty': 'Empty — preferences are off',
      'status.clean': 'All changes saved',
      'status.readonly': "Read-only — these settings can't be saved here.",
      'actions.save': 'Save',
      'actions.saving': 'Saving…',
      'actions.reset': 'Reset',
      'errors.tooLong': 'Too long — remove some text to fit within {max} characters.',
      'notice.help': 'Preferences apply to future tasks; an explicit request in the current conversation takes priority. They shape tone and working style only and never change tool permissions.',
    }

    /* --------------------------------------------------------------- style */

    const CSS = `
    .dsh-wp-page {
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 16px;
      width: 100%;
      max-width: 760px;
      padding: 2px 0 20px;
      color: var(--dsw-alias-label-primary);
      font-family: inherit;
      font-size: 14px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    .dsh-wp-page *, .dsh-wp-page *::before, .dsh-wp-page *::after { box-sizing: border-box; }
    .dsh-wp-hero { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .dsh-wp-tile {
      flex: none;
      display: grid;
      place-items: center;
      width: 52px;
      height: 52px;
      border-radius: 15px;
      color: #ffffff;
      background: linear-gradient(140deg, #7168ff 0%, #8b5cf6 100%);
      box-shadow: 0 6px 16px rgba(113, 104, 255, 0.24);
    }
    .dsh-wp-hero__copy { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
    .dsh-wp-titleRow { display: flex; align-items: center; gap: 8px 10px; flex-wrap: wrap; }
    .dsh-wp-title { margin: 0; font-size: 20px; line-height: 1.35; font-weight: 600; letter-spacing: 0.01em; }
    .dsh-wp-badge {
      display: inline-flex;
      align-items: center;
      height: 22px;
      padding: 0 8px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 500;
      line-height: 1;
      white-space: nowrap;
      color: var(--dsw-alias-brand-primary);
      background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
    }
    .dsh-wp-badge--muted { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2); }
    .dsh-wp-subtitle { margin: 0; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.6; }
    .dsh-wp-card {
      overflow: hidden;
      border-radius: 16px;
      border: 1px solid var(--dsw-alias-border-l1);
      background: var(--dsw-alias-bg-layer-1);
    }
    .dsh-wp-card__head { display: flex; align-items: baseline; justify-content: space-between; gap: 6px 12px; flex-wrap: wrap; padding: 14px 16px 0; }
    .dsh-wp-label { font-size: 13.5px; font-weight: 600; color: var(--dsw-alias-label-primary); }
    .dsh-wp-hint { font-size: 12px; color: var(--dsw-alias-label-secondary); }
    .dsh-wp-editorWrap { padding: 10px 16px 0; }
    .dsh-wp-editor {
      display: block;
      width: 100%;
      min-height: 236px;
      max-height: 46vh;
      resize: vertical;
      padding: 12px 14px;
      border-radius: 12px;
      border: 1px solid var(--dsw-alias-border-l2);
      background: var(--dsw-alias-bg-base);
      color: var(--dsw-alias-label-primary);
      font-family: inherit;
      font-size: 14px;
      line-height: 1.7;
      caret-color: var(--dsw-alias-brand-primary);
      outline: none;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .dsh-wp-editor::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.72; }
    .dsh-wp-editor:hover:not(:disabled) { border-color: var(--dsw-alias-label-secondary); }
    .dsh-wp-editor:focus { border-color: var(--dsw-alias-brand-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }
    .dsh-wp-editor:read-only { opacity: 0.72; cursor: default; }
    .dsh-wp-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px 12px; flex-wrap: wrap; padding: 12px 16px 14px; }
    .dsh-wp-meta { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; flex: 1 1 200px; min-width: 0; }
    .dsh-wp-counter { font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .dsh-wp-counter--limit { color: var(--dsw-alias-state-warn-primary); font-weight: 500; }
    .dsh-wp-status { min-height: 18px; font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
    .dsh-wp-status--success { color: var(--dsw-alias-state-success-primary); }
    .dsh-wp-status--error { color: var(--dsw-alias-state-error-primary); }
    .dsh-wp-status--warn { color: var(--dsw-alias-state-warn-primary); }
    .dsh-wp-actions { display: flex; align-items: center; gap: 8px; margin-left: auto; }
    .dsh-wp-btn {
      appearance: none;
      border: 1px solid transparent;
      height: 34px;
      padding: 0 16px;
      border-radius: 10px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 550;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;
      transition: opacity 0.15s ease, background 0.15s ease, border-color 0.15s ease, transform 0.08s ease;
    }
    .dsh-wp-btn:active:not(:disabled) { transform: translateY(1px); }
    .dsh-wp-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
    .dsh-wp-btn:disabled { opacity: 0.42; cursor: not-allowed; }
    .dsh-wp-btn--primary { color: var(--dsw-alias-bg-base); background: var(--dsw-alias-label-primary); }
    .dsh-wp-btn--primary:hover:not(:disabled) { opacity: 0.86; }
    .dsh-wp-btn--ghost { color: var(--dsw-alias-label-secondary); background: transparent; border-color: var(--dsw-alias-border-l2); }
    .dsh-wp-btn--ghost:hover:not(:disabled) { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
    .dsh-wp-note { margin: 0; font-size: 12.5px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
    .dsh-wp-state { display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 32px 20px 36px; text-align: center; color: var(--dsw-alias-label-secondary); }
    .dsh-wp-spinner { width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); animation: dsh-wp-spin 0.8s linear infinite; }
    @keyframes dsh-wp-spin { to { transform: rotate(360deg); } }
    .dsh-wp-state__title { margin: 0; font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
    .dsh-wp-state__body { margin: 0; max-width: 430px; font-size: 12.5px; line-height: 1.65; }
    .dsh-wp-errorDetail { margin: 0; max-width: 460px; font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); opacity: 0.85; overflow-wrap: anywhere; }
    .dsh-wp-state__actions { margin-top: 4px; }
    @media (prefers-reduced-motion: reduce) {
      .dsh-wp-spinner { animation: none; }
      .dsh-wp-btn, .dsh-wp-editor { transition: none; }
    }
    `

    /* ------------------------------------------------------------- helpers */

    function describeError(error) {
      if (error === null || error === undefined) return 'Unknown error'
      if (typeof error === 'string') return error
      if (typeof error.message === 'string' && error.message.length > 0) return error.message
      try {
        return JSON.stringify(error)
      } catch {
        return String(error)
      }
    }

    /** Unwrap the `{ ok, value }` settings RPC envelope, if present. */
    function unwrap(response) {
      if (response !== null && typeof response === 'object' && typeof response.ok === 'boolean') {
        if (!response.ok) {
          throw new Error(describeError(response.error) || 'Settings request was refused')
        }
        return response.value
      }
      return response
    }

    function withTimeout(promise, ms, label) {
      return new Promise((resolve, reject) => {
        let settled = false
        const timer = setTimeout(() => {
          if (settled) return
          settled = true
          reject(new Error(`${label} timed out after ${ms} ms`))
        }, ms)
        Promise.resolve(promise).then(
          (value) => {
            if (settled) return
            settled = true
            clearTimeout(timer)
            resolve(value)
          },
          (error) => {
            if (settled) return
            settled = true
            clearTimeout(timer)
            reject(error)
          }
        )
      })
    }

    function fieldNames(schema) {
      if (schema === null || typeof schema !== 'object') return []
      const fields = schema.dict !== undefined ? schema.dict : schema.properties
      return fields !== null && typeof fields === 'object' ? Object.keys(fields) : []
    }

    /**
     * The namespace id is the primary key. A composition may rename the row, so
     * fall back only to a structurally unique view: a value or schema whose
     * only field is `instructions`. Never guess by list position.
     */
    function pickNamespace(result) {
      const namespaces = result !== null && typeof result === 'object' && Array.isArray(result.namespaces)
        ? result.namespaces
        : []
      for (const id of [ENTRY_ID, NS]) {
        const exact = namespaces.find((view) => view && view.ns === id)
        if (exact !== undefined) return exact
      }
      return namespaces.find((view) => {
        if (view === null || typeof view !== 'object') return false
        const value = view.value
        if (value !== null && typeof value === 'object') {
          const keys = Object.keys(value)
          if (keys.length === 1 && keys[0] === 'instructions' && typeof value.instructions === 'string') return true
        }
        const keys = fieldNames(view.schema)
        return keys.length === 1 && keys[0] === 'instructions'
      })
    }

    function readInstructions(view) {
      const value = view !== null && typeof view === 'object' && view.value !== null && typeof view.value === 'object'
        ? view.value
        : {}
      return typeof value.instructions === 'string' ? value.instructions : ''
    }

    function normalizeRevision(view) {
      return view !== null && typeof view === 'object' && typeof view.revision === 'number'
        ? view.revision
        : undefined
    }

    function formatCount(value) {
      try {
        return Number(value).toLocaleString()
      } catch {
        return String(value)
      }
    }

    const INITIAL_VIEW = {
      phase: 'loading',
      ns: null,
      revision: undefined,
      saved: '',
      draft: '',
      writable: true,
      saving: false,
      justSaved: false,
      savedAt: 0,
      revisionStale: false,
      saveError: '',
      externalNotice: false,
      error: '',
    }

    /* ------------------------------------------------------------- components */

    /** Small monochrome document glyph for the Settings navigation list. */
    function PreferencesIcon(props) {
      const raw = props && typeof props.size === 'number' ? props.size : 18
      const size = raw > 0 ? raw : 18
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          'aria-hidden': 'true',
          focusable: 'false',
          style: { display: 'block' },
        },
        h('path', {
          d: 'M7 3.5h6.3L18 8.2V19a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 19V5.3A1.8 1.8 0 0 1 7 3.5Z',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M13.2 3.7V8c0 .6.5 1.1 1.1 1.1h4.3',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeOpacity: 0.65,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M8.6 12.6h6.8M8.6 16.2h4.8',
          stroke: 'currentColor',
          strokeWidth: 1.7,
          strokeLinecap: 'round',
        })
      )
    }

    /** Larger white document glyph shown on the purple artwork tile. */
    function TileGlyph() {
      return h(
        'svg',
        { width: 29, height: 29, viewBox: '0 0 36 36', fill: 'none', 'aria-hidden': 'true', focusable: 'false' },
        h('path', {
          d: 'M12.2 5.4h8L27.4 12.6V28a2.8 2.8 0 0 1-2.8 2.8H12.2A2.8 2.8 0 0 1 9.4 28V8.2a2.8 2.8 0 0 1 2.8-2.8Z',
          stroke: '#ffffff',
          strokeWidth: 2.1,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M20.1 5.7v6.1c0 .8.6 1.4 1.4 1.4h5.9',
          stroke: '#ffffff',
          strokeOpacity: 0.58,
          strokeWidth: 1.8,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M14 17.4h8.2M14 21.5h9.1M14 25.6h5.9',
          stroke: '#ffffff',
          strokeWidth: 2,
          strokeLinecap: 'round',
        })
      )
    }

    function statusInfo(view, t) {
      if (view.phase !== 'ready') return { text: '', tone: 'muted' }
      if (view.saving) return { text: t('status.saving'), tone: 'muted' }
      if (view.saveError) return { text: t('status.saveFailed', { error: view.saveError }), tone: 'error' }
      if (view.justSaved) {
        return { text: t(view.saved.trim() ? 'status.saved' : 'status.cleared'), tone: 'success' }
      }
      if (!view.writable) return { text: t('status.readonly'), tone: 'warn' }
      if (view.externalNotice) return { text: t('status.external'), tone: 'warn' }
      if (view.draft !== view.saved) return { text: t('status.dirty'), tone: 'muted' }
      if (!view.saved.trim()) return { text: t('status.empty'), tone: 'muted' }
      return { text: t('status.clean'), tone: 'muted' }
    }

    function PreferencesPage(props) {
      const remote = props.remote
      const t = typeof props.t === 'function' ? props.t : (key) => key

      const [view, setView] = React.useState(INITIAL_VIEW)
      const viewRef = React.useRef(view)
      viewRef.current = view
      const mountedRef = React.useRef(false)
      const seqRef = React.useRef(0)

      const apply = React.useCallback((patch) => {
        const next = Object.assign({}, viewRef.current, patch)
        viewRef.current = next
        if (mountedRef.current) setView(next)
      }, [])

      const refresh = React.useCallback(async (options) => {
        const opts = options || {}
        const current = viewRef.current
        if (current.saving) return
        const seq = ++seqRef.current
        const wasEditing = current.phase === 'ready' && current.draft !== current.saved
        if (!opts.quiet && !wasEditing) apply({ phase: 'loading', error: '' })

        try {
          const result = unwrap(
            await withTimeout(remote.settings.describe(), DESCRIBE_TIMEOUT, 'settings/describe')
          )
          if (!mountedRef.current || seq !== seqRef.current) return
          const found = pickNamespace(result)
          if (found === undefined) {
            apply({ phase: 'absent', ns: null, revision: undefined, error: '', externalNotice: false })
            return
          }
          const value = readInstructions(found)
          const now = viewRef.current
          const writable = !(result && result.writable === false)
          const editingNow = now.phase === 'ready' && now.draft !== now.saved
          if (editingNow) {
            // A quiet resync must never throw away an unsaved draft. Keep the
            // draft, refresh the revision, and surface a changed saved value.
            const patch = { ns: found.ns, revision: normalizeRevision(found), writable, revisionStale: false }
            if (value !== now.saved) {
              patch.saved = value
              patch.externalNotice = value !== now.draft
              if (value === now.draft) patch.saveError = ''
            }
            apply(patch)
          } else {
            apply({
              phase: 'ready',
              ns: found.ns,
              revision: normalizeRevision(found),
              saved: value,
              draft: value,
              writable,
              error: '',
              saveError: '',
              externalNotice: false,
              revisionStale: false,
            })
          }
        } catch (error) {
          if (!mountedRef.current || seq !== seqRef.current) return
          if (opts.quiet && viewRef.current.phase === 'ready') return
          apply({ phase: 'error', error: describeError(error) })
        }
      }, [apply, remote])

      React.useEffect(() => {
        mountedRef.current = true
        void refresh()
        const onFocus = () => {
          const current = viewRef.current
          if (current.saving) return
          if (current.phase === 'ready') {
            void refresh({ quiet: true })
          } else if (current.phase === 'error' || current.phase === 'absent') {
            void refresh()
          }
        }
        window.addEventListener('focus', onFocus)
        return () => {
          mountedRef.current = false
          seqRef.current += 1
          window.removeEventListener('focus', onFocus)
        }
      }, [refresh])

      React.useEffect(() => {
        if (!view.justSaved) return undefined
        const timer = setTimeout(() => {
          if (mountedRef.current) apply({ justSaved: false })
        }, 4500)
        return () => clearTimeout(timer)
      }, [view.justSaved, view.savedAt, apply])

      async function save() {
        const current = viewRef.current
        if (current.saving || current.phase !== 'ready' || !current.writable) return
        if (current.draft === current.saved) return
        if (current.draft.length > MAX_LENGTH) {
          apply({ saveError: t('errors.tooLong', { max: formatCount(MAX_LENGTH) }), justSaved: false })
          return
        }

        const seq = ++seqRef.current
        const nextValue = current.draft
        apply({ saving: true, saveError: '', justSaved: false, externalNotice: false })

        try {
          let revision = current.revision
          if (current.revisionStale) {
            // The previous write succeeded but its follow-up describe failed.
            // Re-read the revision before the next write so that a stale local
            // revision cannot produce a spurious save conflict.
            const latest = unwrap(
              await withTimeout(remote.settings.describe(), DESCRIBE_TIMEOUT, 'settings/describe')
            )
            if (!mountedRef.current || seq !== seqRef.current) return
            const found = pickNamespace(latest)
            if (found === undefined) throw new Error(t('absent.title'))
            const now = viewRef.current
            const serverValue = readInstructions(found)
            const writable = !(latest && latest.writable === false)
            if (serverValue !== now.saved) {
              // Another window changed the saved value while we were out of
              // sync. Stop instead of silently overwriting it and show the
              // regular external-change notice with the draft preserved.
              apply({
                saving: false,
                ns: found.ns,
                revision: normalizeRevision(found),
                writable,
                saved: serverValue,
                revisionStale: false,
                externalNotice: true,
              })
              return
            }
            revision = normalizeRevision(found)
            apply({ ns: found.ns, revision, writable, revisionStale: false })
          }

          unwrap(
            await withTimeout(
              remote.settings.update(current.ns, { instructions: nextValue }, revision),
              UPDATE_TIMEOUT,
              'settings/update'
            )
          )
        } catch (error) {
          if (!mountedRef.current || seq !== seqRef.current) return
          // The draft is kept exactly as typed. A failed write changes nothing
          // in the saved value. Mark the revision as stale; the next attempt
          // will re-read it before writing, and the quiet refresh below can
          // already repair it in most cases.
          apply({ saving: false, saveError: describeError(error), justSaved: false, revisionStale: true })
          void refresh({ quiet: true })
          return
        }

        if (!mountedRef.current || seq !== seqRef.current) return
        // The write is confirmed. Keep `saving` true until the revision is
        // refreshed so a rapid second save cannot use the previous revision.
        apply({ saved: nextValue, revisionStale: true })

        try {
          const result = unwrap(
            await withTimeout(remote.settings.describe(), DESCRIBE_TIMEOUT, 'settings/describe')
          )
          if (!mountedRef.current || seq !== seqRef.current) return
          const found = pickNamespace(result)
          const patch = { saving: false, justSaved: true, savedAt: Date.now() }
          if (found === undefined) {
            apply(patch)
            return
          }
          patch.ns = found.ns
          patch.revision = normalizeRevision(found)
          patch.writable = !(result && result.writable === false)
          patch.revisionStale = false
          const value = readInstructions(found)
          if (value !== nextValue) {
            patch.saved = value
            patch.externalNotice = value !== viewRef.current.draft
            patch.justSaved = false
          }
          apply(patch)
        } catch {
          if (!mountedRef.current || seq !== seqRef.current) return
          // Keep the already-confirmed saved state and unlock editing. The
          // revisionStale flag makes the next save re-read the revision first.
          apply({ saving: false, justSaved: true, savedAt: Date.now() })
        }
      }

      const ready = view.phase === 'ready'
      const dirty = ready && view.draft !== view.saved
      const status = statusInfo(view, t)
      const canSave = ready && view.writable && dirty && !view.saving && view.draft.length <= MAX_LENGTH
      const atLimit = ready && view.draft.length >= MAX_LENGTH
      const badgeText = !ready
        ? null
        : !view.writable
          ? t('badge.readonly')
          : view.saved.trim().length > 0
            ? t('badge.active')
            : t('badge.empty')
      const badgeMuted = !ready || !view.writable || view.saved.trim().length === 0

      function onChange(event) {
        let next = event.target.value
        if (next.length > MAX_LENGTH) next = next.slice(0, MAX_LENGTH)
        apply({ draft: next, justSaved: false, saveError: '' })
      }

      function onKeyDown(event) {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.nativeEvent?.isComposing) {
          event.preventDefault()
          if (canSave) void save()
        }
      }

      function resetDraft() {
        if (!dirty || view.saving || !view.writable) return
        apply({ draft: view.saved, justSaved: false, saveError: '', externalNotice: false })
      }

      let body
      if (view.phase === 'loading') {
        body = h(
          'div',
          { className: 'dsh-wp-state', role: 'status' },
          h('span', { className: 'dsh-wp-spinner', 'aria-hidden': 'true' }),
          h('p', { className: 'dsh-wp-state__body' }, t('load.loading'))
        )
      } else if (view.phase === 'error') {
        body = h(
          'div',
          { className: 'dsh-wp-state', role: 'alert' },
          h('p', { className: 'dsh-wp-state__title' }, t('load.errorTitle')),
          h('p', { className: 'dsh-wp-state__body' }, t('load.errorBody')),
          view.error ? h('p', { className: 'dsh-wp-errorDetail' }, view.error) : null,
          h(
            'div',
            { className: 'dsh-wp-state__actions' },
            h('button', {
              type: 'button',
              className: 'dsh-wp-btn dsh-wp-btn--primary',
              onClick: () => { void refresh() },
            }, t('load.retry'))
          )
        )
      } else if (view.phase === 'absent') {
        body = h(
          'div',
          { className: 'dsh-wp-state', role: 'alert' },
          h('p', { className: 'dsh-wp-state__title' }, t('absent.title')),
          h('p', { className: 'dsh-wp-state__body' }, t('absent.body')),
          h(
            'div',
            { className: 'dsh-wp-state__actions' },
            h('button', {
              type: 'button',
              className: 'dsh-wp-btn dsh-wp-btn--primary',
              onClick: () => { void refresh() },
            }, t('load.retry'))
          )
        )
      } else {
        body = [
          h(
            'div',
            { className: 'dsh-wp-card__head', key: 'head' },
            h('label', { className: 'dsh-wp-label', htmlFor: 'dsh-wp-editor' }, t('editor.label')),
            h('span', { className: 'dsh-wp-hint', id: 'dsh-wp-editor-hint' }, t('editor.hint'))
          ),
          h(
            'div',
            { className: 'dsh-wp-editorWrap', key: 'editor' },
            h('textarea', {
              id: 'dsh-wp-editor',
              className: 'dsh-wp-editor',
              value: view.draft,
              rows: 9,
              maxLength: MAX_LENGTH,
              placeholder: t('editor.placeholder'),
              readOnly: view.saving || !view.writable,
              'aria-describedby': 'dsh-wp-editor-hint',
              'aria-busy': view.saving ? 'true' : undefined,
              spellCheck: false,
              onChange,
              onKeyDown,
            })
          ),
          h(
            'div',
            { className: 'dsh-wp-footer', key: 'footer' },
            h(
              'div',
              { className: 'dsh-wp-meta' },
              h(
                'span',
                { className: 'dsh-wp-counter' + (atLimit ? ' dsh-wp-counter--limit' : '') },
                t('editor.counter', { count: formatCount(view.draft.length), max: formatCount(MAX_LENGTH) })
              ),
              h(
                'span',
                {
                  className: 'dsh-wp-status' + (status.tone && status.tone !== 'muted' ? ' dsh-wp-status--' + status.tone : ''),
                  role: 'status',
                  'aria-live': 'polite',
                },
                status.text
              )
            ),
            h(
              'div',
              { className: 'dsh-wp-actions' },
              h('button', {
                type: 'button',
                className: 'dsh-wp-btn dsh-wp-btn--ghost',
                disabled: !dirty || view.saving || !view.writable,
                onClick: resetDraft,
              }, t('actions.reset')),
              h('button', {
                type: 'button',
                className: 'dsh-wp-btn dsh-wp-btn--primary',
                disabled: !canSave,
                'aria-busy': view.saving ? 'true' : undefined,
                onClick: () => { void save() },
              }, view.saving ? t('actions.saving') : t('actions.save'))
            )
          ),
        ]
      }

      return h(
        'section',
        {
          className: 'dsh-wp-page',
          'data-dsh-plugin': 'work-preferences',
          'aria-busy': view.phase === 'loading' || view.saving ? 'true' : undefined,
        },
        h('style', null, CSS),
        h(
          'header',
          { className: 'dsh-wp-hero' },
          h('span', { className: 'dsh-wp-tile', 'aria-hidden': 'true' }, h(TileGlyph)),
          h(
            'div',
            { className: 'dsh-wp-hero__copy' },
            h(
              'div',
              { className: 'dsh-wp-titleRow' },
              h('h2', { className: 'dsh-wp-title' }, t('title')),
              badgeText
                ? h('span', { className: 'dsh-wp-badge' + (badgeMuted ? ' dsh-wp-badge--muted' : '') }, badgeText)
                : null
            ),
            h('p', { className: 'dsh-wp-subtitle' }, t('subtitle'))
          )
        ),
        h('div', { className: 'dsh-wp-card' }, body),
        h('p', { className: 'dsh-wp-note' }, t('notice.help'))
      )
    }

    /* ----------------------------------------------------------------- apply */

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, 'zh-CN': zh, en }), 'work-preferences: dictionaries')
      const t = ctx.locale.bind(NS)
      const remote = ctx.remote

      try {
        ctx.slots.inject(PAGE_SLOT, () => ctx.slots.register({
          name: PAGE_SLOT,
          id: ENTRY_ID,
          order: ENTRY_ORDER,
          label: () => t('meta.title'),
          locale: NS,
          inject: () => ({ remote }),
        }, PreferencesPage))
      } catch (error) {
        ctx.logger?.warn?.('work-preferences: settings page not registered: %s', describeError(error))
      }

      try {
        ctx.slots.inject(ICON_SLOT, () => ctx.slots.register({
          name: ICON_SLOT,
          id: ENTRY_ID,
          order: ENTRY_ORDER,
        }, PreferencesIcon))
      } catch (error) {
        ctx.logger?.warn?.('work-preferences: settings icon not registered: %s', describeError(error))
      }
    }

    return { inject: ['slots', 'locale', 'remote', 'remote.settings'], apply }
  },
})
