window.__ModuleLoader__.load({
  id: 'dsh-work-preferences',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef } = React

    const NS = 'dsh-work-preferences'
    const PAGE_SLOT = 'settings.section'
    const ICON_SLOT = 'settings.section.icon'
    const ENTRY_ID = 'work-preferences'
    const ENTRY_ORDER = 5
    const HOST_API = '/api/work-preferences'
    const HOST_TIMEOUT = 8000
    const POLL_MS = 2500
    const PAGE_SIZE = 10
    const MAX_TITLE = 12
    const RECORDS_VERSION = 1
    const UNNAMED = '未命名'

    const zh = { 'meta.title': '任务偏好' }
    const en = { 'meta.title': 'Task preferences' }

    const CSS = `
.wp14-page{color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.55;padding:0 0 10px}
.wp14-head{display:flex;align-items:center;gap:13px;margin-bottom:14px}
.wp14-logo{width:42px;height:42px;border-radius:12px;display:inline-flex;align-items:center;justify-content:center;flex:none;color:#fff;background:linear-gradient(135deg,#9269ff,#5d4bff);box-shadow:0 4px 12px rgba(93,75,255,.22)}
.wp14-titleLine{display:flex;align-items:center;gap:8px;min-height:30px}
.wp14-title{font-size:22px;font-weight:700;margin:0;line-height:1.2;color:var(--dsw-alias-label-primary)}
.wp14-badge{font-size:12px;border-radius:999px;padding:1px 9px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2)}
.wp14-subtitle{margin:3px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px}
.wp14-alert{border-radius:10px;padding:8px 12px;margin:9px 0;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);display:flex;gap:8px;align-items:center;justify-content:space-between}
.wp14-alert.error{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.wp14-alert.success{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary)}
.wp14-alert.warn{border-color:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-state-warn-primary)}
.wp14-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.wp14-meta{color:var(--dsw-alias-label-secondary);font-size:12px}
.wp14-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.wp14-btn{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:9px;padding:6px 13px;font-size:13px;cursor:pointer;line-height:1.5;white-space:nowrap}
.wp14-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary)}
.wp14-btn:focus-visible,.wp14-recToggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.wp14-btn.primary{border-color:transparent;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);font-weight:600}
.wp14-btn.primary:hover:not(:disabled){background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base);opacity:.86}
.wp14-btn:disabled{opacity:.45;cursor:not-allowed}
.wp14-btn.danger{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.wp14-btn.danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,var(--dsw-alias-bg-layer-1));border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);opacity:1}
.wp14-undoWrap{display:inline-flex;align-items:center;gap:8px}
.wp14-undoHint{font-size:12px;color:var(--dsw-alias-label-secondary);max-width:250px}
.wp14-sectionTitle{font-size:14px;font-weight:650;margin:0 0 8px}
.wp14-card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);border-radius:13px;margin-bottom:11px;overflow:hidden}
.wp14-check{padding:12px 15px}
.wp14-checkHead{display:flex;align-items:center;gap:8px;justify-content:space-between}
.wp14-checkTitle{display:flex;align-items:center;gap:7px;font-weight:650;font-size:13px}
.wp14-dot{width:8px;height:8px;border-radius:50%;display:inline-block;background:var(--dsw-alias-label-secondary)}
.wp14-check.success .wp14-dot{background:var(--dsw-alias-state-success-primary)}
.wp14-check.warn .wp14-dot{background:var(--dsw-alias-state-warn-primary)}
.wp14-check.error .wp14-dot{background:var(--dsw-alias-state-error-primary)}
.wp14-check .wp14-state{font-weight:650}
.wp14-check.success .wp14-state{color:var(--dsw-alias-state-success-primary)}
.wp14-check.warn .wp14-state{color:var(--dsw-alias-state-warn-primary)}
.wp14-check.error .wp14-state{color:var(--dsw-alias-state-error-primary)}
.wp14-checkDetail{color:var(--dsw-alias-label-secondary);font-size:12px;margin-top:5px}
.wp14-checkEvidence{color:var(--dsw-alias-label-secondary);font-size:12px;margin-top:2px;font-variant-numeric:tabular-nums}
.wp14-smallBtn{font-size:12px;padding:3px 10px}
.wp14-list{padding:5px 15px 10px}
.wp14-scroll{max-height:520px;overflow-y:auto;scrollbar-width:thin}
.wp14-row{border-bottom:1px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 34%,transparent)}
.wp14-row:last-child{border-bottom:0}
.wp14-recHead{display:flex;align-items:center;gap:5px;margin:0 -6px}
.wp14-recToggle{display:flex;flex:1;min-width:0;align-items:center;justify-content:space-between;gap:12px;padding:12px 6px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;border-radius:8px}
.wp14-recToggle:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-1))}
.wp14-recTitle{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:75%}
.wp14-recMode{font-size:12px;color:var(--dsw-alias-label-secondary);flex:none;white-space:nowrap}
.wp14-recDelete{flex:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1.4;cursor:pointer;padding:6px 7px;border-radius:7px;white-space:nowrap}
.wp14-recDelete:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-state-error-primary)}
.wp14-recDelete:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}
.wp14-recDelete:disabled{opacity:.45;cursor:not-allowed}
.wp14-recBody{padding:3px 0 15px}
.wp14-label{display:block;font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:9px 0 4px}
.wp14-input,.wp14-textarea{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;padding:8px 10px;outline:none}
.wp14-input:focus,.wp14-textarea:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent)}
.wp14-textarea{resize:vertical;min-height:220px;line-height:1.65;padding:10px 12px;margin:6px 0 10px}
.wp14-keywordBox{min-height:76px;line-height:1.55;padding:8px 10px;margin:0;resize:vertical}
.wp14-input::placeholder,.wp14-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.72}
.wp14-modeRow{display:flex;gap:8px;flex-wrap:wrap;margin-top:5px}
.wp14-radio{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:5px 10px;cursor:pointer;background:var(--dsw-alias-bg-layer-1);font-size:12.5px}
.wp14-radio:has(input:checked){border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2);font-weight:600}
.wp14-radio input{accent-color:var(--dsw-alias-brand-primary);margin:0}
.wp14-help{font-size:12px;color:var(--dsw-alias-label-secondary);margin-top:5px}
.wp14-warn{font-size:12px;color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-bg-layer-2);border-radius:8px;padding:6px 9px;margin-top:6px}
.wp14-footNote{font-size:12px;color:var(--dsw-alias-label-secondary);margin-top:9px;display:flex;justify-content:space-between;gap:10px}
.wp14-recordSave{display:flex;align-items:center;justify-content:flex-end;gap:10px;margin-top:14px}
.wp14-recordState{font-size:12px;color:var(--dsw-alias-label-secondary)}
.wp14-recordState.dirty{color:var(--dsw-alias-state-warn-primary)}
.wp14-pager{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--dsw-alias-border-l1);margin-top:7px;padding-top:10px}
.wp14-pageBtns{display:flex;gap:6px;flex-wrap:wrap}
.wp14-empty{padding:23px 8px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px}
.wp14-overlay{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:20px}
.wp14-dialog{width:min(590px,calc(100vw - 40px));max-height:calc(100vh - 40px);overflow:auto;border-radius:16px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 18px 60px rgba(0,0,0,.35);padding:18px 20px;box-sizing:border-box}
.wp14-dialog h3{font-size:17px;margin:0;font-weight:700}
.wp14-dialogHead{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:3px}
.wp14-iconBtn{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:22px;line-height:1;cursor:pointer;padding:2px 5px;border-radius:6px}
.wp14-iconBtn:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.wp14-dialogDesc{font-size:12px;color:var(--dsw-alias-label-secondary);margin:0 0 6px}
.wp14-dialogFoot{display:flex;justify-content:flex-end;gap:8px;margin-top:15px}
.wp14-fieldError{font-size:12px;line-height:1.5;color:var(--dsw-alias-state-error-primary);margin-top:8px}
`

    function pad2(n) { return String(n).padStart(2, '0') }
    function formatTime(ms) {
      if (typeof ms !== 'number' || !Number.isFinite(ms)) return '—'
      const d = new Date(ms)
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds())
    }
    function shortHash(value) { return typeof value === 'string' && value ? value.slice(0, 12) : '—' }

    function describeError(error) {
      if (error === null || error === undefined) return '未知错误'
      if (typeof error === 'string') return error
      if (typeof error.message === 'string' && error.message) return error.message
      try { return JSON.stringify(error) } catch { return String(error) }
    }

    function emptyState() { return { version: RECORDS_VERSION, nextId: 1, records: [] } }

    function normalizeTitle(raw) {
      const text = (typeof raw === 'string' ? raw : '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
      return Array.from(text).slice(0, MAX_TITLE).join('')
    }
    function limitTitleInput(raw) {
      return Array.from(String(raw).replace(/[\r\n\t]+/g, ' ')).slice(0, MAX_TITLE).join('')
    }
    function normalizeContent(raw) {
      return (typeof raw === 'string' ? raw : '').replace(/\r\n?/g, '\n').trim().slice(0, 10000)
    }
    function normalizeKeywords(raw) {
      const items = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[\r\n]+/) : []
      const seen = new Set()
      const out = []
      for (const item of items) {
        if (typeof item !== 'string') continue
        const keyword = item.replace(/\s+/g, ' ').trim()
        if (!keyword) continue
        const key = keyword.normalize('NFKC').toLowerCase()
        if (seen.has(key)) continue
        seen.add(key)
        out.push(keyword)
      }
      return out
    }
    function keywordText(record) {
      return Array.isArray(record.keywords) ? record.keywords.join('\n') : typeof record.keywords === 'string' ? record.keywords : ''
    }

    // Mirror records.js normalization exactly: this is used only to compare the
    // live draft with the last saved serialization and to render local edits.
    function normalizeState(value) {
      let source = value
      if (typeof source === 'string') { try { source = JSON.parse(source) } catch { source = null } }
      if (source === null || typeof source !== 'object' || Array.isArray(source)) return emptyState()
      const rawRecords = Array.isArray(source.records) ? source.records : []
      let nextId = Number.isInteger(source.nextId) && source.nextId > 0 ? source.nextId : 1
      const seen = new Set()
      const records = []
      for (const raw of rawRecords) {
        if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) continue
        let id = typeof raw.id === 'string' && raw.id.length > 0 && raw.id.length <= 80 ? raw.id : ''
        if (!id || seen.has(id)) {
          while (seen.has('rec:' + nextId)) nextId += 1
          id = 'rec:' + nextId
          nextId += 1
        }
        seen.add(id)
        const numeric = /^rec:(\d+)$/.exec(id)
        if (numeric) nextId = Math.max(nextId, Number(numeric[1]) + 1)
        records.push({
          id,
          title: normalizeTitle(raw.title),
          content: normalizeContent(raw.content),
          mode: raw.mode === 'keywords' ? 'keywords' : 'universal',
          keywords: normalizeKeywords(raw.keywords),
        })
      }
      return { version: RECORDS_VERSION, nextId, records }
    }
    function serializeState(state) { return JSON.stringify(normalizeState(state)) }

    async function hostRequest(method, payload) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), HOST_TIMEOUT)
      try {
        const init = { method, credentials: 'same-origin', headers: { Accept: 'application/json' }, signal: controller.signal }
        if (method === 'POST') {
          init.headers['Content-Type'] = 'application/json'
          init.body = JSON.stringify(payload || {})
        }
        const response = await fetch(HOST_API, init)
        const raw = await response.text()
        let data = null
        if (raw) { try { data = JSON.parse(raw) } catch { throw new Error('宿主返回了无法解析的响应 (HTTP ' + response.status + ')') } }
        if (!response.ok) throw new Error(data && data.error ? describeError(data.error) : 'HTTP ' + response.status)
        if (!data || data.ok !== true) throw new Error(data && data.error ? describeError(data.error) : '宿主没有返回有效的设置')
        return data
      } catch (error) {
        if (error && error.name === 'AbortError') throw new Error('宿主响应超时，请稍后重试')
        throw error
      } finally { clearTimeout(timer) }
    }

    function PreferencesIcon(props) {
      const size = props && typeof props.size === 'number' ? props.size : 20
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M7 3.5h7.2L18.5 7.8V19a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Z', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round' }),
        h('path', { d: 'M14 3.8V8h4.1M8.8 12h6.4M8.8 15.5h4', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function PreferencesPage() {
      const [host, setHost] = useState(null)
      const [draft, setDraft] = useState(null)
      const [baseSerialized, setBaseSerialized] = useState('')
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [busy, setBusy] = useState(false)
      const [checking, setChecking] = useState(false)
      const [notice, setNotice] = useState(null)
      const [expandedId, setExpandedId] = useState(null)
      const [page, setPage] = useState(1)
      const [modal, setModal] = useState(null)
      const [undoConfirm, setUndoConfirm] = useState(false)
      const [deleteTargetId, setDeleteTargetId] = useState(null)

      const draftRef = useRef(null)
      const hostRef = useRef(null)
      const baseRef = useRef('')
      const busyRef = useRef(false)
      const aliveRef = useRef(true)
      draftRef.current = draft
      hostRef.current = host

      function applyHost(data, resetDraft) {
        const state = normalizeState(data.state)
        setHost(data)
        hostRef.current = data
        if (resetDraft) {
          const serialized = serializeState(state)
          setDraft(state)
          draftRef.current = state
          setBaseSerialized(serialized)
          baseRef.current = serialized
        }
      }

      async function loadInitial() {
        setLoading(true)
        setLoadError('')
        try {
          const data = await hostRequest('GET')
          if (!aliveRef.current) return
          applyHost(data, true)
          setLoading(false)
        } catch (error) {
          if (!aliveRef.current) return
          setLoadError(describeError(error))
          setLoading(false)
        }
      }

      useEffect(() => {
        aliveRef.current = true
        void loadInitial()
        return () => { aliveRef.current = false }
      }, [])

      useEffect(() => {
        if (loading || !host) return undefined
        const timer = setInterval(() => {
          void hostRequest('GET').then((data) => {
            if (!aliveRef.current) return
            setHost(data)
            hostRef.current = data
          }).catch(() => {})
        }, POLL_MS)
        return () => clearInterval(timer)
      }, [loading, Boolean(host)])

      const ready = Boolean(draft && host && !loading)
      const serializedDraft = ready ? serializeState(draft) : ''
      const dirty = ready && serializedDraft !== baseSerialized

      async function saveNow(override, successText = '已自动保存', failureLabel = '自动保存') {
        if (busyRef.current || !hostRef.current) return
        const candidate = serializeState(override || draftRef.current)
        if (!candidate || candidate === baseRef.current) return
        busyRef.current = true
        setBusy(true)
        try {
          const data = await hostRequest('POST', { action: 'save', state: JSON.parse(candidate) })
          if (!aliveRef.current) return
          const canonicalState = normalizeState(data.state)
          const canonical = serializeState(canonicalState)
          baseRef.current = canonical
          setBaseSerialized(canonical)
          setHost(data)
          hostRef.current = data
          if (serializeState(draftRef.current) === canonical) {
            setDraft(canonicalState)
            draftRef.current = canonicalState
          }
          setNotice({ tone: 'success', text: successText })
        } catch (error) {
          if (aliveRef.current) setNotice({ tone: 'error', text: failureLabel + '失败：' + describeError(error) })
        } finally {
          busyRef.current = false
          if (aliveRef.current) setBusy(false)
        }
      }

      async function checkNow() {
        if (checking) return
        setChecking(true)
        try {
          const data = await hostRequest('GET')
          if (!aliveRef.current) return
          setHost(data)
          hostRef.current = data
          setNotice(null)
        } catch (error) {
          if (aliveRef.current) setNotice({ tone: 'error', text: '重新检查失败：' + describeError(error) })
        } finally {
          if (aliveRef.current) setChecking(false)
        }
      }

      function updateRecord(id, patch) {
        setDraft((previous) => {
          if (!previous) return previous
          const next = { ...previous, records: previous.records.map((r) => (r.id === id ? { ...r, ...patch } : r)) }
          draftRef.current = next
          return next
        })
      }

      function openAdd() {
        setNotice(null)
        setModal({ title: '', content: '', mode: 'universal', keywords: '', error: '' })
      }

      function commitAdd() {
        if (!modal) return
        const title = normalizeTitle(modal.title)
        const content = normalizeContent(modal.content)
        if (!title || !content) {
          const missing = []
          if (!title) missing.push('偏好标题')
          if (!content) missing.push('偏好内容')
          setModal((m) => m ? { ...m, error: '请填写' + missing.join('和') + '；两者都填写完整才会保存。' } : m)
          return
        }
        const current = normalizeState(draftRef.current)
        const used = new Set(current.records.map((r) => r.id))
        let newId = current.nextId
        while (used.has('rec:' + newId)) newId += 1
        const added = normalizeState({
          version: RECORDS_VERSION,
          nextId: Math.max(current.nextId, newId + 1),
          records: current.records.concat([{ id: 'rec:' + newId, title, content, mode: modal.mode, keywords: modal.keywords }]),
        })
        draftRef.current = added
        setDraft(added)
        setModal(null)
        setExpandedId(null)
        setUndoConfirm(false)
        setPage(Math.max(1, Math.ceil(added.records.length / PAGE_SIZE)))
        void saveNow(added)
      }

      function confirmDelete() {
        const targetId = deleteTargetId
        setDeleteTargetId(null)
        if (!targetId) return
        const current = normalizeState(draftRef.current)
        const next = normalizeState({
          ...current,
          records: current.records.filter((record) => record.id !== targetId),
        })
        if (serializeState(next) === serializeState(current)) return
        if (expandedId === targetId) setExpandedId(null)
        setPage((previousPage) => {
          const pages = Math.max(1, Math.ceil(next.records.length / PAGE_SIZE))
          return Math.min(Math.max(1, previousPage), pages)
        })
        draftRef.current = next
        setDraft(next)
        setNotice(null)
        void saveNow(next)
      }

      async function confirmUndo() {
        if (busyRef.current || dirty) { setUndoConfirm(false); return }
        busyRef.current = true
        setBusy(true)
        setUndoConfirm(false)
        try {
          const data = await hostRequest('POST', { action: 'rollback' })
          if (!aliveRef.current) return
          applyHost(data, true)
          setExpandedId(null)
          setPage(1)
          const undo = data.undo || {}
          const left = Number.isInteger(undo.remaining) ? undo.remaining : 0
          setNotice({ tone: 'success', text: left > 0 ? '已回退上一步，还可回退 ' + left + ' 次。' : '已回退上一步，已达 ' + undoMax + ' 次上限。' })
        } catch (error) {
          if (aliveRef.current) setNotice({ tone: 'error', text: '回退失败：' + describeError(error) })
        } finally {
          busyRef.current = false
          if (aliveRef.current) setBusy(false)
        }
      }

      useEffect(() => {
        if (!modal) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          commitAddRef.current()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [modal])
      const commitAddRef = useRef(null)
      commitAddRef.current = commitAdd

      const undo = host && host.undo ? host.undo : {}
      const undoUsed = Number.isInteger(undo.used) ? undo.used : 0
      const undoMax = Number.isInteger(undo.max) ? undo.max : 5
      const undoRemaining = Number.isInteger(undo.remaining) ? undo.remaining : Math.max(0, undoMax - undoUsed)
      const undoDisabled = !ready || busy || dirty || undo.available !== true
      let undoHint = ''
      if (undoUsed >= undoMax) undoHint = '最多只能回退 ' + undoMax + ' 次'
      else if (!ready) undoHint = ''
      else if (busy) undoHint = '正在保存，请稍候…'
      else if (dirty) undoHint = '请先保存当前修改，再回退'
      else if (undo.available !== true) undoHint = '还没有可回退的保存'
      else undoHint = '还可回退 ' + undoRemaining + ' 次'

      async function saveRecord(recordId) {
        if (busyRef.current || !hostRef.current) return
        const saved = normalizeState(baseRef.current)
        const working = normalizeState(draftRef.current)
        const edited = working.records.find((record) => record.id === recordId)
        if (!edited || !saved.records.some((record) => record.id === recordId)) return
        const next = normalizeState({
          version: RECORDS_VERSION,
          nextId: saved.nextId,
          records: saved.records.map((record) => record.id === recordId ? edited : record),
        })
        await saveNow(next, '已保存', '保存')
      }

      // ------------------------------------------------------------- check card
      let checkState = 'waiting'
      let checkTone = 'muted'
      let checkStateText = '等待生效'
      let checkDetail = ''
      let checkEvidence = ''
      if (host && host.check && typeof host.check === 'object') {
        const check = host.check
        checkState = ['active', 'waiting', 'off', 'error'].includes(check.state) ? check.state : 'error'
        const tones = { active: 'success', waiting: 'warn', off: 'muted', error: 'error' }
        checkTone = tones[checkState]
        const labels = { active: '已生效', waiting: '等待生效', off: '已停用', error: '异常' }
        checkStateText = labels[checkState]
        if (checkState === 'active') checkDetail = '最近一次系统提示词组装已读取当前应注入的内容，与当前保存的规则和最新消息匹配结果一致。'
        else if (checkState === 'off') checkDetail = check.stateReason === 'unmatched' ? '最新消息没有命中任何关键词，本次不注入条件规则，属于正常状态。' : '当前没有可注入的非空偏好，属于正常状态。'
        else if (checkState === 'error') checkDetail = '自检异常：' + (check.error || check.stateReason || '未知错误') + '。可尝试重新启用插件或检查 DSH 版本兼容性。'
        else if (check.stateReason === 'config-changed') checkDetail = '当前已保存的规则与最近一次读取时不同，等待下一次任务载入新内容。'
        else if (check.stateReason === 'new-prompt') checkDetail = '最新消息还没有经过下一次系统提示词组装，发送下一条消息后再检查。'
        else checkDetail = '当前应注入的内容还没有被模型请求读取；发送下一条消息后再点「重新检查」。'
        if (check.lastRead && typeof check.lastRead === 'object') {
          checkEvidence = '最近读取：' + formatTime(check.lastRead.at) + ' · 实际注入 ' + check.lastRead.injectedChars + ' 字符 · 指纹 ' + shortHash(check.lastRead.hash) + (check.lastRead.matchesCurrent ? '' : '（与当前不同）')
        } else {
          checkEvidence = '还没有读取证据'
        }
      }

      let body = null
      if (loading) {
        body = h('div', { className: 'wp14-card wp14-empty' }, '正在读取偏好设置…')
      } else if (loadError && !host) {
        body = h('div', { className: 'wp14-card wp14-empty' },
          h('div', { className: 'wp14-alert error', style: { textAlign: 'left' } }, h('span', null, '无法连接偏好设置宿主：' + loadError)),
          h('button', { type: 'button', className: 'wp14-btn', onClick: () => { void loadInitial() } }, '重试'))
      } else if (!ready) {
        body = h('div', { className: 'wp14-card wp14-empty' }, '正在读取偏好设置…')
      } else {
        const state = normalizeState(draft)
        const records = state.records
        // Keep the raw draft for the editable keyword textarea. normalizeState()
        // intentionally drops trailing blank lines for the canonical state, but
        // those same blank lines are the newline the user just typed with Enter.
        const rawRecordsById = new Map((Array.isArray(draft.records) ? draft.records : []).map((record) => [record.id, record]))
        const savedById = new Map(normalizeState(baseSerialized).records.map((record) => [record.id, record]))
        const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE))
        const currentPage = Math.min(Math.max(1, page), totalPages)
        const pageRecords = records.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
        const undoWarn = (undo.warning || (host.warnings && host.warnings.length ? host.warnings.join(' ') : '')) || ''
        const check = host.check || {}
        const summary = '共 ' + records.length + ' 条规则 · 通用 ' + (check.universalCount || 0) + ' · 关键词 ' + (check.keywordCount || 0) + ' · 本次实际注入 ' + (check.chars || 0) + ' 字符'
        const deletingRecord = deleteTargetId ? records.find((record) => record.id === deleteTargetId) || null : null

        const rowNodes = pageRecords.map((record) => {
          const expanded = expandedId === record.id
          const isKeyword = record.mode === 'keywords'
          const keywords = normalizeKeywords(record.keywords)
          const rawRecord = rawRecordsById.get(record.id) || record
          const title = normalizeState({ records: [record] }).records[0].title || UNNAMED
          const savedRecord = savedById.get(record.id)
          const normalizedRecord = normalizeState({ records: [record] }).records[0]
          const recordDirty = Boolean(savedRecord) && JSON.stringify(normalizedRecord) !== JSON.stringify(savedRecord)
          const toggle = h('button', {
            type: 'button', className: 'wp14-recToggle', 'aria-expanded': expanded,
            onClick: () => setExpandedId(expanded ? null : record.id),
          },
          h('span', { className: 'wp14-recTitle' }, title),
          h('span', { className: 'wp14-recMode' }, isKeyword ? '关键词匹配' : ''))
          const removeButton = h('button', {
            type: 'button', className: 'wp14-recDelete', title: '删除这条偏好记录',
            'aria-label': '删除记录：' + title, disabled: busy || !ready || dirty,
            onClick: () => setDeleteTargetId(record.id),
          }, '删除')
          const rowHead = h('div', { className: 'wp14-recHead' }, toggle, removeButton)
          if (!expanded) return h('div', { className: 'wp14-row', key: record.id, 'data-record-id': record.id }, rowHead)
          return h('div', { className: 'wp14-row', key: record.id, 'data-record-id': record.id },
            rowHead,
            h('div', { className: 'wp14-recBody' },
              h('label', { className: 'wp14-label', htmlFor: 'wp14-title-' + record.id }, '规则名称'),
              h('input', {
                id: 'wp14-title-' + record.id, className: 'wp14-input', 'aria-label': '规则名称', value: record.title || '',
                placeholder: '最多 12 个字，留空显示为「未命名」',
                onChange: (event) => updateRecord(record.id, { title: limitTitleInput(event.target.value) }),
              }),
              h('div', { className: 'wp14-label' }, '注入方式'),
              h('div', { className: 'wp14-modeRow', role: 'radiogroup', 'aria-label': '注入方式' },
                h('label', { className: 'wp14-radio' },
                  h('input', { type: 'radio', name: 'wp14-mode-' + record.id, checked: !isKeyword, onChange: () => updateRecord(record.id, { mode: 'universal' }) }), '通用 · 每次注入'),
                h('label', { className: 'wp14-radio' },
                  h('input', { type: 'radio', name: 'wp14-mode-' + record.id, checked: isKeyword, onChange: () => updateRecord(record.id, { mode: 'keywords' }) }), '关键词匹配')),
              isKeyword ? h('div', null,
                h('label', { className: 'wp14-label', htmlFor: 'wp14-kw-' + record.id }, '触发关键词'),
                h('textarea', {
                  id: 'wp14-kw-' + record.id, className: 'wp14-textarea wp14-keywordBox', 'aria-label': '触发关键词', rows: 3, value: keywordText(rawRecord),
                  placeholder: '每行一个关键词，例如：LaTeX',
                  onChange: (event) => updateRecord(record.id, { keywords: event.target.value }),
                }),
                h('div', { className: 'wp14-help' }, '每行一个关键词，命中任意一行就注入这一条；英文不区分大小写。'),
                keywords.length === 0 ? h('div', { className: 'wp14-warn' }, '关键词为空：这一条目前不会命中，也不会注入。') : null) : null,
              h('label', { className: 'wp14-label', htmlFor: 'wp14-body-' + record.id }, '偏好正文'),
              h('textarea', {
                id: 'wp14-body-' + record.id, className: 'wp14-textarea', 'aria-label': '偏好正文', value: record.content || '',
                placeholder: '写下这条偏好的具体内容…',
                onChange: (event) => updateRecord(record.id, { content: event.target.value.slice(0, 10000) }),
              }),
              h('div', { className: 'wp14-footNote' },
                h('span', null, '字数 ' + (record.content || '').length + ' / 10,000'),
                h('span', null, isKeyword ? (keywords.length ? '命中任一关键词即注入整条' : '暂无关键词，不会命中') : '每次请求都注入这一条')),
              h('div', { className: 'wp14-recordSave' },
                h('span', { className: 'wp14-recordState' + (recordDirty ? ' dirty' : '') }, recordDirty ? '有未保存的修改' : '当前已保存'),
                h('button', {
                  type: 'button', className: 'wp14-btn primary', 'aria-label': '保存记录：' + title,
                  disabled: busy || !recordDirty, onClick: () => { void saveRecord(record.id) },
                }, busy ? '保存中…' : '保存'))))
        })

        const recordsNode = records.length === 0
          ? h('div', { className: 'wp14-empty' }, '还没有偏好规则。点击上方「增加记录」新建第一条。')
          : h('div', { className: 'wp14-scroll' }, rowNodes)

        const pagerNode = records.length === 0 ? null : h('div', { className: 'wp14-pager' },
          h('span', { className: 'wp14-listInfo' }, '第 ' + currentPage + ' / ' + totalPages + ' 页 · 每页最多 ' + PAGE_SIZE + ' 条'),
          h('div', { className: 'wp14-pageBtns' },
            h('button', { type: 'button', className: 'wp14-btn wp14-smallBtn', disabled: currentPage <= 1, onClick: () => { setPage(currentPage - 1); setExpandedId(null) } }, '上一页'),
            h('button', { type: 'button', className: 'wp14-btn wp14-smallBtn', disabled: currentPage >= totalPages, onClick: () => { setPage(currentPage + 1); setExpandedId(null) } }, '下一页'),
            h('button', { type: 'button', className: 'wp14-btn wp14-smallBtn', disabled: currentPage >= totalPages, onClick: () => { setPage(totalPages); setExpandedId(null) } }, '直达最后一页')))

        const undoDialog = undoConfirm ? h('div', { className: 'wp14-overlay', onClick: (event) => { if (event.target === event.currentTarget) setUndoConfirm(false) } },
          h('div', { className: 'wp14-dialog', role: 'dialog', 'aria-label': '确认回退上一步' },
            h('h3', null, '回退到上一条已保存的偏好？'),
            h('p', { className: 'wp14-dialogDesc' }, '会丢弃最近一次成功保存的更改，回到上一次保存的规则记录。' + (undoRemaining > 1 ? '回退后还可继续回退。' : '') + '最多连续回退 ' + undoMax + ' 次，产生新的保存后次数会重新计算。'),
            h('div', { className: 'wp14-dialogFoot' },
              h('button', { type: 'button', className: 'wp14-btn', onClick: () => setUndoConfirm(false) }, '取消'),
              h('button', { type: 'button', className: 'wp14-btn primary', onClick: () => { void confirmUndo() } }, '确认回退')))) : null

        const deleteDialog = deleteTargetId ? h('div', { className: 'wp14-overlay', onClick: (event) => { if (event.target === event.currentTarget) setDeleteTargetId(null) } },
          h('div', { className: 'wp14-dialog', role: 'dialog', 'aria-label': '确认删除偏好记录' },
            h('h3', null, '删除这条偏好记录？'),
            h('p', { className: 'wp14-dialogDesc' },
              '将删除「' + (deletingRecord ? (normalizeState({ records: [deletingRecord] }).records[0].title || UNNAMED) : '') + '」。删除后会自动保存，仍可用「回退上一步」恢复。'),
            h('div', { className: 'wp14-dialogFoot' },
              h('button', { type: 'button', className: 'wp14-btn', onClick: () => setDeleteTargetId(null) }, '取消'),
              h('button', { type: 'button', className: 'wp14-btn danger', onClick: confirmDelete }, '确认删除')))) : null

        const addDialog = modal ? h('div', { className: 'wp14-overlay', onClick: (event) => { if (event.target === event.currentTarget) commitAdd() } },
          h('div', { className: 'wp14-dialog wp14-addDialog', role: 'dialog', 'aria-label': '增加记录' },
            h('div', { className: 'wp14-dialogHead' },
              h('h3', null, '增加记录'),
              h('button', { type: 'button', className: 'wp14-iconBtn', 'aria-label': '关闭并自动保存', title: '关闭并自动保存', onClick: commitAdd }, '×')),
            h('p', { className: 'wp14-dialogDesc' }, '偏好标题和偏好内容为必填项。填写完整后关闭会自动保存；任一项为空不会保存，也不会关闭。'),
            h('label', { className: 'wp14-label', htmlFor: 'wp14-add-title' }, '偏好标题（必填）'),
            h('input', {
              id: 'wp14-add-title', className: 'wp14-input', 'aria-label': '偏好标题', value: modal.title,
              placeholder: '必填，不超过 12 个字', 'aria-required': 'true',
              onChange: (event) => setModal((m) => ({ ...m, title: limitTitleInput(event.target.value), error: '' })),
            }),
            h('div', { className: 'wp14-label' }, '注入方式'),
            h('div', { className: 'wp14-modeRow', role: 'radiogroup', 'aria-label': '注入方式' },
              h('label', { className: 'wp14-radio' },
                h('input', { type: 'radio', name: 'wp14-add-mode', checked: modal.mode === 'universal', onChange: () => setModal((m) => ({ ...m, mode: 'universal' })) }), '通用 · 每次注入'),
              h('label', { className: 'wp14-radio' },
                h('input', { type: 'radio', name: 'wp14-add-mode', checked: modal.mode === 'keywords', onChange: () => setModal((m) => ({ ...m, mode: 'keywords' })) }), '关键词匹配')),
            modal.mode === 'keywords' ? h('div', null,
              h('label', { className: 'wp14-label', htmlFor: 'wp14-add-keywords' }, '触发关键词'),
              h('textarea', {
                id: 'wp14-add-keywords', className: 'wp14-textarea wp14-keywordBox', 'aria-label': '触发关键词', rows: 3, value: modal.keywords,
                placeholder: '每行一个关键词，例如：LaTeX',
                onChange: (event) => setModal((m) => ({ ...m, keywords: event.target.value })),
              }),
              h('div', { className: 'wp14-help' }, '每行一个关键词，命中任意一行就注入这一条；英文不区分大小写。关键词为空时仍保存，但暂不会命中。')) : null,
            h('label', { className: 'wp14-label', htmlFor: 'wp14-add-content' }, '偏好内容（必填）'),
            h('textarea', {
              id: 'wp14-add-content', className: 'wp14-textarea', 'aria-label': '偏好内容', value: modal.content,
              placeholder: '必填，写下这条偏好的具体内容…', 'aria-required': 'true',
              onChange: (event) => setModal((m) => ({ ...m, content: event.target.value.slice(0, 10000), error: '' })),
            }),
            modal.error ? h('div', { className: 'wp14-fieldError', role: 'alert' }, modal.error) : null,
            h('div', { className: 'wp14-dialogFoot' },
              h('button', { type: 'button', className: 'wp14-btn', onClick: () => setModal(null) }, '取消'),
              h('button', { type: 'button', className: 'wp14-btn primary', onClick: commitAdd }, '完成并关闭')))) : null

        body = h(React.Fragment, null,
          undoWarn ? h('div', { className: 'wp14-alert warn' }, h('span', null, undoWarn)) : null,
          notice ? h('div', { className: 'wp14-alert ' + (notice.tone === 'error' ? 'error' : notice.tone === 'warn' ? 'warn' : 'success'), role: 'status' }, h('span', null, notice.text)) : null,
          dirty && !busy ? h('div', { className: 'wp14-meta', style: { marginBottom: 8 } }, '有未保存的修改，请展开对应记录并点击「保存」。') : null,
          h('div', { className: 'wp14-bar' },
            h('span', { className: 'wp14-meta' }, summary),
            h('div', { className: 'wp14-actions' },
              h('div', { className: 'wp14-undoWrap' },
                h('button', { type: 'button', className: 'wp14-btn', disabled: undoDisabled, title: undoHint, onClick: () => setUndoConfirm(true) }, '回退上一步'),
                h('span', { className: 'wp14-undoHint' }, undoHint)),
              h('button', { type: 'button', className: 'wp14-btn primary', disabled: busy || !ready || dirty, onClick: openAdd }, '＋ 增加记录'))),
          h('div', { className: 'wp14-card wp14-check ' + checkTone },
            h('div', { className: 'wp14-checkHead' },
              h('div', { className: 'wp14-checkTitle' }, h('span', { className: 'wp14-dot' }), '生效自检', h('span', { className: 'wp14-state' }, checkStateText)),
              h('button', { type: 'button', className: 'wp14-btn wp14-smallBtn', disabled: checking, onClick: () => { void checkNow() } }, checking ? '检查中…' : '重新检查')),
            h('div', { className: 'wp14-checkDetail' }, checkDetail),
            h('div', { className: 'wp14-checkEvidence' }, checkEvidence),
            h('div', { className: 'wp14-checkEvidence' }, '只验证宿主是否读取了当前应注入的内容，不调用模型，也不保证模型一定遵循。')),
          h('div', { className: 'wp14-card wp14-list' },
            recordsNode,
            pagerNode),
          undoDialog,
          deleteDialog,
          addDialog)
      }

      return h('div', { className: 'wp14-page' },
        h('style', null, CSS),
        h('div', { className: 'wp14-head' },
          h('span', { className: 'wp14-logo' }, h(PreferencesIcon, { size: 24 })),
          h('div', null,
            h('div', { className: 'wp14-titleLine' }, h('h2', { className: 'wp14-title' }, '任务偏好'), h('span', { className: 'wp14-badge' }, !host ? '…' : (normalizeState(draft || {}).records.length > 0 ? '已设置' : '未设置'))),
            h('p', { className: 'wp14-subtitle' }, '把固定的偏好存成一条条记录：通用规则每次都带上，关键词规则只在最新消息命中时注入。'))),
        body)
    }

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

    return { inject: ['slots', 'locale', 'remote', 'remote:settings'], apply }
  },
})
