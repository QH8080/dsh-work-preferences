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
    const HOST_API = '/api/work-preferences'
    const HOST_TIMEOUT = 8000
    const HISTORY_POLL_MS = 2500
    const HISTORY_DEFAULT = 10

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
      'check.title': '生效自检',
      'check.refresh': '重新检查',
      'check.checking': '检查中…',
      'check.note': '只验证宿主是否读取当前偏好，不调用模型，也不代表模型一定遵循。',
      'check.state.loading': '检查中…',
      'check.state.active': '已生效',
      'check.state.waiting': '等待生效',
      'check.state.off': '已停用',
      'check.state.error': '异常',
      'check.detail.active': '最近一次系统提示词组装已读取当前保存的偏好。',
      'check.detail.waiting': '偏好已保存。下一次任务读取它之后，这里会显示读取时间与内容指纹。',
      'check.detail.waitingStale': '当前已保存的内容与最近一次读取时不同，等待下一次任务载入新内容。',
      'check.detail.off': '当前没有保存偏好。填写并保存后，下一次任务才会读取它。',
      'check.detail.error': '宿主没有成功注册偏好段落：{error}',
      'check.detail.unreachable': '无法连接插件宿主：{error}',
      'check.evidence': '最近读取：{time} · {chars} 字符 · 指纹 {hash}',
      'check.evidenceStale': '最近读取：{time} · {chars} 字符 · 指纹 {hash}（与当前不同）',
      'check.savedFingerprint': '当前保存指纹：{hash}；尚未记录到匹配的读取。',
      'history.title': '历史记录',
      'history.retention': '本机保存最近 {count} 条',
      'history.clear': '清空历史',
      'history.clearing': '清空中…',
      'history.empty': '还没有历史快照。每次成功保存后，这里会自动留下一条。',
      'history.loading': '正在读取历史记录…',
      'history.unavailable': '历史暂不可用：{error}',
      'history.action.save': '保存',
      'history.action.clear': '清空偏好',
      'history.action.restore': '恢复版本',
      'history.action.restore-backup': '恢复前备份',
      'history.chars': '{count} 字符',
      'history.current': '当前',
      'history.emptySnapshot': '（空偏好，已停用）',
      'history.preview': '预览',
      'history.hidePreview': '收起预览',
      'history.compare': '与当前比较',
      'history.hideCompare': '收起比较',
      'history.restore': '恢复此版本',
      'history.confirmRestoreTitle': '恢复这个版本？',
      'history.confirmRestoreBody': '当前已保存的偏好会先保留为历史快照，再恢复为这条内容。',
      'history.restoreDraftWarning': '当前未保存的编辑会被替换。',
      'history.restoreEmptyWarning': '这条快照是空的，恢复后偏好将关闭。',
      'history.cancel': '取消',
      'history.confirmRestore': '确认恢复',
      'history.confirmClearTitle': '清空全部历史记录？',
      'history.confirmClearBody': '只会删除历史快照，不会改变当前偏好。此操作无法撤销。',
      'history.confirmClear': '确认清空',
      'history.restored': '已恢复所选历史版本。',
      'history.restoredNoop': '当前已经是这个版本。',
      'history.restoreFailed': '恢复失败：{error}',
      'history.restoreWarning': '恢复成功，但历史写入有警告：{warning}',
      'history.recordFailed': '偏好已保存，但历史快照写入失败：{error}',
      'history.clearFailed': '清空历史失败：{error}',
      'history.cleared': '历史记录已清空。',
      'history.retry': '重试',
      'history.diffSame': '与此快照完全相同。',
      'history.diffSummary': '从第 {line} 行起：当前有 {removed} 行，此快照有 {added} 行。',
      'history.diffCurrent': '当前已保存（−）',
      'history.diffSnapshot': '此快照（＋）',
      'history.diffAria': '当前内容与此历史快照的差异',
      'history.listAria': '偏好历史快照，最新在前',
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
      'check.title': 'Injection self-check',
      'check.refresh': 'Check again',
      'check.checking': 'Checking…',
      'check.note': 'This checks whether the host reads your saved preference. It never calls a model and does not guarantee the model follows it.',
      'check.state.loading': 'Checking…',
      'check.state.active': 'Active',
      'check.state.waiting': 'Waiting for next task',
      'check.state.off': 'Off',
      'check.state.error': 'Error',
      'check.detail.active': 'The most recent system-prompt assembly read the currently saved preference.',
      'check.detail.waiting': 'Saved. Once the next task reads it, the read time and fingerprint will appear here.',
      'check.detail.waitingStale': 'The currently saved text differs from the last value read. Waiting for the next task to load the new text.',
      'check.detail.off': 'No preference is saved. Write and save one and the next task will read it.',
      'check.detail.error': 'The host did not register the preference section: {error}',
      'check.detail.unreachable': "Couldn't reach the plugin host: {error}",
      'check.evidence': 'Last read: {time} · {chars} chars · fingerprint {hash}',
      'check.evidenceStale': 'Last read: {time} · {chars} chars · fingerprint {hash} (differs from current)',
      'check.savedFingerprint': 'Current saved fingerprint: {hash}; no matching read recorded yet.',
      'history.title': 'History',
      'history.retention': 'Last {count} kept on this device',
      'history.clear': 'Clear history',
      'history.clearing': 'Clearing…',
      'history.empty': 'No history snapshots yet. Each successful save leaves one here automatically.',
      'history.loading': 'Loading history…',
      'history.unavailable': 'History is unavailable: {error}',
      'history.action.save': 'Saved',
      'history.action.clear': 'Cleared',
      'history.action.restore': 'Restored',
      'history.action.restore-backup': 'Backup before restore',
      'history.chars': '{count} chars',
      'history.current': 'Current',
      'history.emptySnapshot': '(Empty preference — off)',
      'history.preview': 'Preview',
      'history.hidePreview': 'Hide preview',
      'history.compare': 'Compare to current',
      'history.hideCompare': 'Hide comparison',
      'history.restore': 'Restore this version',
      'history.confirmRestoreTitle': 'Restore this version?',
      'history.confirmRestoreBody': 'The currently saved preference will first be kept as a history snapshot, then replaced with this text.',
      'history.restoreDraftWarning': 'Your unsaved edits will be replaced.',
      'history.restoreEmptyWarning': 'This snapshot is empty, so restoring it turns preferences off.',
      'history.cancel': 'Cancel',
      'history.confirmRestore': 'Restore',
      'history.confirmClearTitle': 'Clear all history?',
      'history.confirmClearBody': 'This deletes history snapshots only. It does not change the current preference. This cannot be undone.',
      'history.confirmClear': 'Clear history',
      'history.restored': 'Restored the selected history version.',
      'history.restoredNoop': 'This is already the current version.',
      'history.restoreFailed': "Couldn't restore: {error}",
      'history.restoreWarning': 'Restore succeeded, but writing history reported a warning: {warning}',
      'history.recordFailed': 'Preference saved, but writing its history snapshot failed: {error}',
      'history.clearFailed': "Couldn't clear history: {error}",
      'history.cleared': 'History cleared.',
      'history.retry': 'Try again',
      'history.diffSame': 'Identical to this snapshot.',
      'history.diffSummary': 'From line {line}: {removed} current lines and {added} snapshot lines differ.',
      'history.diffCurrent': 'Current saved (−)',
      'history.diffSnapshot': 'This snapshot (＋)',
      'history.diffAria': 'Differences between current saved text and this history snapshot',
      'history.listAria': 'Preference history snapshots, newest first',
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
    .dsh-wp-checkCard {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid var(--dsw-alias-border-l1);
      background: var(--dsw-alias-bg-layer-1);
    }
    .dsh-wp-checkMain { display: flex; gap: 10px; align-items: flex-start; flex: 1; min-width: 0; }
    .dsh-wp-dot { flex: none; width: 9px; height: 9px; margin-top: 5px; border-radius: 50%; background: var(--dsw-alias-label-secondary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-label-secondary) 14%, transparent); }
    .dsh-wp-dot--success { background: var(--dsw-alias-state-success-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-success-primary) 16%, transparent); }
    .dsh-wp-dot--warn { background: var(--dsw-alias-state-warn-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-warn-primary) 16%, transparent); }
    .dsh-wp-dot--error { background: var(--dsw-alias-state-error-primary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent); }
    .dsh-wp-dot--muted { background: var(--dsw-alias-label-secondary); box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-label-secondary) 12%, transparent); }
    .dsh-wp-checkContent { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
    .dsh-wp-checkHead { display: flex; align-items: center; gap: 4px 8px; flex-wrap: wrap; }
    .dsh-wp-checkTitle { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary); }
    .dsh-wp-checkState { font-size: 12px; font-weight: 600; }
    .dsh-wp-checkState--success { color: var(--dsw-alias-state-success-primary); }
    .dsh-wp-checkState--warn { color: var(--dsw-alias-state-warn-primary); }
    .dsh-wp-checkState--error { color: var(--dsw-alias-state-error-primary); }
    .dsh-wp-checkState--muted { color: var(--dsw-alias-label-secondary); }
    .dsh-wp-checkDetail, .dsh-wp-checkEvidence, .dsh-wp-checkNote { margin: 0; overflow-wrap: anywhere; }
    .dsh-wp-checkDetail { font-size: 12.3px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
    .dsh-wp-checkEvidence { font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
    .dsh-wp-checkNote { margin-top: 1px; font-size: 11.5px; line-height: 1.55; color: var(--dsw-alias-label-secondary); opacity: 0.8; }
    .dsh-wp-checkActions { flex: none; }
    .dsh-wp-btn--small { height: 28px; padding: 0 10px; border-radius: 8px; font-size: 12px; font-weight: 500; }
    .dsh-wp-btn--danger { color: var(--dsw-alias-bg-base); background: var(--dsw-alias-state-error-primary); }
    .dsh-wp-btn--danger:hover:not(:disabled) { opacity: 0.86; }
    .dsh-wp-historyBody { display: flex; flex-direction: column; gap: 8px; padding: 10px 16px 14px; }
    .dsh-wp-historyHeadActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .dsh-wp-histEmpty { margin: 0; padding: 2px 0 1px; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
    .dsh-wp-alert { margin: 0; padding: 8px 10px; border-radius: 9px; font-size: 12.3px; line-height: 1.55; overflow-wrap: anywhere; color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
    .dsh-wp-alert--warn { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 9%, transparent); }
    .dsh-wp-alert--success { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 9%, transparent); }
    .dsh-wp-histList { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 7px; }
    .dsh-wp-histItem { display: flex; flex-direction: column; gap: 6px; padding: 9px 10px 9px 12px; border-radius: 11px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); }
    .dsh-wp-histTop { display: flex; align-items: center; justify-content: space-between; gap: 5px 10px; flex-wrap: wrap; }
    .dsh-wp-histMeta { display: flex; align-items: center; gap: 4px 8px; flex-wrap: wrap; min-width: 0; }
    .dsh-wp-histTime { font-size: 12.3px; font-weight: 550; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
    .dsh-wp-histKind { padding: 1px 7px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-size: 11.5px; line-height: 1.45; white-space: nowrap; }
    .dsh-wp-histChars { color: var(--dsw-alias-label-secondary); font-size: 11.5px; white-space: nowrap; }
    .dsh-wp-histCurrent { color: var(--dsw-alias-brand-primary); font-size: 11.5px; font-weight: 550; white-space: nowrap; }
    .dsh-wp-histActions { display: flex; align-items: center; gap: 4px 6px; flex-wrap: wrap; }
    .dsh-wp-linkBtn { appearance: none; border: 0; background: transparent; padding: 2px 4px; border-radius: 6px; font: inherit; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-brand-primary); cursor: pointer; }
    .dsh-wp-linkBtn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
    .dsh-wp-linkBtn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
    .dsh-wp-linkBtn:disabled { opacity: 0.4; cursor: not-allowed; }
    .dsh-wp-linkBtn--danger { color: var(--dsw-alias-state-error-primary); }
    .dsh-wp-snippet { margin: 0; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; overflow: hidden; color: var(--dsw-alias-label-secondary); font-size: 12.3px; line-height: 1.55; overflow-wrap: anywhere; }
    .dsh-wp-pre { margin: 0; max-height: 220px; overflow: auto; padding: 10px 12px; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace; font-size: 12px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
    .dsh-wp-diff { overflow: hidden; border-radius: 9px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); }
    .dsh-wp-diffHead { display: flex; align-items: center; gap: 4px 10px; flex-wrap: wrap; padding: 7px 10px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 11.8px; line-height: 1.5; }
    .dsh-wp-diffHead strong { color: var(--dsw-alias-label-primary); font-weight: 550; }
    .dsh-wp-diffLines { max-height: 240px; overflow: auto; padding: 6px 0; font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace; font-size: 12px; line-height: 1.6; }
    .dsh-wp-diffLine { display: flex; gap: 8px; padding: 1px 10px; white-space: pre-wrap; overflow-wrap: anywhere; }
    .dsh-wp-diffLine--removed { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); }
    .dsh-wp-diffLine--added { color: var(--dsw-alias-label-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); }
    .dsh-wp-diffMark { flex: none; width: 10px; user-select: none; opacity: 0.75; }
    .dsh-wp-diffText { min-width: 0; }
    .dsh-wp-confirm { display: flex; flex-direction: column; gap: 7px; padding: 10px 12px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, transparent); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); }
    .dsh-wp-confirmTitle { margin: 0; color: var(--dsw-alias-label-primary); font-size: 12.8px; font-weight: 600; }
    .dsh-wp-confirmBody { margin: 0; color: var(--dsw-alias-label-primary); font-size: 12.3px; line-height: 1.6; overflow-wrap: anywhere; }
    .dsh-wp-confirmActions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    @media (prefers-reduced-motion: reduce) {
      .dsh-wp-spinner { animation: none; }
      .dsh-wp-btn, .dsh-wp-editor, .dsh-wp-linkBtn { transition: none; }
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

    function formatDateTime(timestamp) {
      const date = new Date(timestamp)
      if (Number.isNaN(date.getTime())) return '—'
      const pad = (value) => String(value).padStart(2, '0')
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
        + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    }

    function shortFingerprint(value) {
      return typeof value === 'string' && value.length > 0 ? value.slice(0, 12) : '—'
    }

    function historyActionLabel(t, action) {
      const keys = {
        save: 'history.action.save',
        clear: 'history.action.clear',
        restore: 'history.action.restore',
        'restore-backup': 'history.action.restore-backup',
      }
      return t(keys[action] || keys.save)
    }

    /**
     * A compact, dependency-free line diff: strip the common prefix/suffix and
     * show the middle as removed (current) then added (snapshot) lines.
     */
    function computeLineDiff(currentText, snapshotText) {
      const aLines = currentText === '' ? [] : currentText.split(/\r?\n/)
      const bLines = snapshotText === '' ? [] : snapshotText.split(/\r?\n/)
      let prefix = 0
      while (prefix < aLines.length && prefix < bLines.length && aLines[prefix] === bLines[prefix]) prefix += 1
      let suffix = 0
      while (
        suffix < aLines.length - prefix
        && suffix < bLines.length - prefix
        && aLines[aLines.length - 1 - suffix] === bLines[bLines.length - 1 - suffix]
      ) suffix += 1
      const removed = aLines.slice(prefix, aLines.length - suffix)
      const added = bLines.slice(prefix, bLines.length - suffix)
      if (removed.length === 0 && added.length === 0) return { same: true }
      return { same: false, line: prefix + 1, removed, added }
    }

    async function hostRequest(method, payload) {
      const controller = typeof AbortController === 'function' ? new AbortController() : null
      const timer = setTimeout(() => {
        if (controller) controller.abort()
      }, HOST_TIMEOUT)
      try {
        const headers = { Accept: 'application/json' }
        const init = { method, headers, credentials: 'same-origin', cache: 'no-store' }
        if (controller) init.signal = controller.signal
        if (method === 'POST') {
          headers['Content-Type'] = 'application/json'
          init.body = JSON.stringify(payload || {})
        }
        const response = await fetch(HOST_API, init)
        const raw = await response.text()
        let data = null
        if (raw) {
          try {
            data = JSON.parse(raw)
          } catch {
            throw new Error('Host returned invalid JSON (HTTP ' + response.status + ')')
          }
        }
        if (!response.ok) {
          const message = data && typeof data.error === 'string' && data.error ? data.error : 'HTTP ' + response.status
          throw new Error(message)
        }
        if (data && data.ok === false) {
          throw new Error(describeError(data.error) || 'Host request was refused')
        }
        if (data === null || typeof data !== 'object') throw new Error('Host returned an empty response')
        return data
      } catch (error) {
        if (error && error.name === 'AbortError') {
          throw new Error('Host request timed out after ' + HOST_TIMEOUT + ' ms')
        }
        throw error
      } finally {
        clearTimeout(timer)
      }
    }

    function hostStateFromPayload(data, extra) {
      const history = data && data.history !== null && typeof data.history === 'object' ? data.history : {}
      return Object.assign({
        phase: 'ready',
        error: '',
        check: data && data.selfCheck !== null && typeof data.selfCheck === 'object' ? data.selfCheck : null,
        items: Array.isArray(history.items) ? history.items : [],
        capacity: Number.isFinite(history.capacity) ? history.capacity : HISTORY_DEFAULT,
        warning: typeof history.warning === 'string' ? history.warning : '',
        historyError: typeof history.error === 'string' ? history.error : '',
      }, extra || {})
    }

    function selfCheckInfo(host, t) {
      if (host.phase === 'loading') {
        return { state: 'loading', tone: 'muted', stateText: t('check.state.loading'), detail: '', evidence: '' }
      }
      if (host.phase === 'error') {
        return {
          state: 'error',
          tone: 'error',
          stateText: t('check.state.error'),
          detail: t('check.detail.unreachable', { error: host.error }),
          evidence: '',
        }
      }
      const check = host.check
      if (check === null || typeof check !== 'object') {
        return {
          state: 'error',
          tone: 'error',
          stateText: t('check.state.error'),
          detail: t('check.detail.unreachable', { error: 'missing self-check payload' }),
          evidence: '',
        }
      }
      const known = ['active', 'waiting', 'off', 'error']
      const state = known.includes(check.state) ? check.state : 'error'
      const tones = { active: 'success', waiting: 'warn', off: 'muted', error: 'error' }
      const stateText = t('check.state.' + state)
      let detail = ''
      if (state === 'active') detail = t('check.detail.active')
      else if (state === 'off') detail = t('check.detail.off')
      else if (state === 'error') detail = t('check.detail.error', { error: describeError(check.error) })
      else {
        const last = check.lastRead && typeof check.lastRead === 'object' ? check.lastRead : null
        detail = t(last && last.matchesCurrent === false ? 'check.detail.waitingStale' : 'check.detail.waiting')
      }
      let evidence = ''
      const last = check.lastRead && typeof check.lastRead === 'object' ? check.lastRead : null
      if (state !== 'error' && state !== 'off' && last) {
        const matches = last.matchesCurrent !== false && last.hash === check.currentHash
        evidence = t(matches ? 'check.evidence' : 'check.evidenceStale', {
          time: formatDateTime(last.at),
          chars: formatCount(typeof last.chars === 'number' ? last.chars : (typeof check.chars === 'number' ? check.chars : 0)),
          hash: shortFingerprint(last.hash),
        })
      } else if (state === 'waiting' && typeof check.currentHash === 'string' && check.currentHash) {
        evidence = t('check.savedFingerprint', { hash: shortFingerprint(check.currentHash) })
      }
      return { state, tone: tones[state], stateText, detail, evidence }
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

    const INITIAL_HOST = {
      phase: 'loading',
      error: '',
      check: null,
      items: [],
      capacity: HISTORY_DEFAULT,
      warning: '',
      historyError: '',
      actionError: '',
      notice: '',
      noticeTone: 'success',
      busy: '',
      refreshing: false,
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
      const [host, setHost] = React.useState(INITIAL_HOST)
      const hostRef = React.useRef(host)
      hostRef.current = host
      const hostSeqRef = React.useRef(0)
      const [previewId, setPreviewId] = React.useState(null)
      const [compareId, setCompareId] = React.useState(null)
      const [confirmRestoreId, setConfirmRestoreId] = React.useState(null)
      const [confirmClear, setConfirmClear] = React.useState(false)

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

      const applyHost = React.useCallback((patch) => {
        const next = Object.assign({}, hostRef.current, patch)
        hostRef.current = next
        if (mountedRef.current) setHost(next)
      }, [])

      const refreshHost = React.useCallback(async (options) => {
        const opts = options || {}
        const quiet = opts.quiet === true
        const current = hostRef.current
        if (current.busy) return
        if (quiet && current.refreshing) return
        const seq = ++hostSeqRef.current
        if (!quiet) applyHost({ refreshing: true })
        try {
          const data = await hostRequest('GET')
          if (!mountedRef.current || seq !== hostSeqRef.current || hostRef.current.busy) return
          applyHost(hostStateFromPayload(data, { refreshing: false }))
        } catch (error) {
          if (!mountedRef.current || seq !== hostSeqRef.current || hostRef.current.busy) return
          applyHost({ phase: 'error', error: describeError(error), refreshing: false })
        }
      }, [applyHost])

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
        void refreshHost()
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          void refreshHost({ quiet: true })
        }, HISTORY_POLL_MS)
        const onHostFocus = () => { void refreshHost({ quiet: true }) }
        const onVisibility = () => {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
            void refreshHost({ quiet: true })
          }
        }
        window.addEventListener('focus', onHostFocus)
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
        return () => {
          clearInterval(timer)
          hostSeqRef.current += 1
          window.removeEventListener('focus', onHostFocus)
          if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [refreshHost])

      React.useEffect(() => {
        if (!view.justSaved) return undefined
        const timer = setTimeout(() => {
          if (mountedRef.current) apply({ justSaved: false })
        }, 4500)
        return () => clearTimeout(timer)
      }, [view.justSaved, view.savedAt, apply])

      async function recordHistory(savedText) {
        hostSeqRef.current += 1
        applyHost({ busy: 'record', actionError: '', notice: '' })
        try {
          const data = await hostRequest('POST', { action: 'record', text: savedText })
          if (!mountedRef.current) return
          applyHost(hostStateFromPayload(data, { busy: '', actionError: '' }))
        } catch (error) {
          if (!mountedRef.current) return
          applyHost({
            busy: '',
            actionError: t('history.recordFailed', { error: describeError(error) }),
            notice: '',
          })
        }
      }

      async function restoreVersion(item) {
        const current = viewRef.current
        const currentHost = hostRef.current
        if (currentHost.busy || current.saving || current.phase !== 'ready' || !current.writable) return
        if (item.text === current.saved) return
        hostSeqRef.current += 1
        applyHost({ busy: 'restore:' + item.id, actionError: '', notice: '' })
        try {
          const data = await hostRequest('POST', { action: 'restore', id: item.id })
          if (!mountedRef.current) return
          const restored = data.restored === true
          if (restored) {
            apply({
              saved: item.text,
              draft: item.text,
              saving: false,
              justSaved: false,
              savedAt: Date.now(),
              saveError: '',
              externalNotice: false,
              revisionStale: true,
            })
          }
          const warning = typeof data.actionWarning === 'string' ? data.actionWarning : ''
          const notice = restored
            ? (warning ? t('history.restoreWarning', { warning }) : t('history.restored'))
            : (data.noop === true ? t('history.restoredNoop') : '')
          applyHost(hostStateFromPayload(data, {
            busy: '',
            actionError: '',
            notice,
            noticeTone: restored && !warning ? 'success' : 'warn',
          }))
          setPreviewId(null)
          setCompareId(null)
          setConfirmRestoreId(null)
          setConfirmClear(false)
          if (restored || data.noop === true) void refresh({ quiet: true })
        } catch (error) {
          if (!mountedRef.current) return
          applyHost({
            busy: '',
            actionError: t('history.restoreFailed', { error: describeError(error) }),
            notice: '',
          })
        }
      }

      async function clearHistory() {
        const currentHost = hostRef.current
        if (currentHost.busy) return
        hostSeqRef.current += 1
        applyHost({ busy: 'clearHistory', actionError: '', notice: '' })
        try {
          const data = await hostRequest('POST', { action: 'clearHistory' })
          if (!mountedRef.current) return
          setPreviewId(null)
          setCompareId(null)
          setConfirmRestoreId(null)
          setConfirmClear(false)
          applyHost(hostStateFromPayload(data, {
            busy: '',
            actionError: '',
            notice: t('history.cleared'),
            noticeTone: 'success',
          }))
        } catch (error) {
          if (!mountedRef.current) return
          applyHost({
            busy: '',
            actionError: t('history.clearFailed', { error: describeError(error) }),
            notice: '',
          })
        }
      }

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

        // The settings write is confirmed. Record the complete saved text as a
        // best-effort local history side effect; its failure never rolls back
        // or hides the successful save.
        void recordHistory(nextValue)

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

      const selfCheck = selfCheckInfo(host, t)
      const hostBusy = Boolean(host.busy)
      const canRestoreAny = ready && view.writable && !view.saving && !hostBusy && host.phase === 'ready'

      const checkCard = h(
        'div',
        {
          className: 'dsh-wp-checkCard',
          'data-check-state': selfCheck.state,
        },
        h(
          'div',
          { className: 'dsh-wp-checkMain' },
          h('span', { className: 'dsh-wp-dot dsh-wp-dot--' + selfCheck.tone, 'aria-hidden': 'true' }),
          h(
            'div',
            { className: 'dsh-wp-checkContent', role: 'status', 'aria-live': 'polite' },
            h(
              'div',
              { className: 'dsh-wp-checkHead' },
              h('span', { className: 'dsh-wp-checkTitle' }, t('check.title')),
              h('span', { className: 'dsh-wp-checkState dsh-wp-checkState--' + selfCheck.tone }, selfCheck.stateText)
            ),
            selfCheck.detail ? h('p', { className: 'dsh-wp-checkDetail' }, selfCheck.detail) : null,
            selfCheck.evidence ? h('p', { className: 'dsh-wp-checkEvidence' }, selfCheck.evidence) : null,
            h('p', { className: 'dsh-wp-checkNote' }, t('check.note'))
          )
        ),
        h(
          'div',
          { className: 'dsh-wp-checkActions' },
          h('button', {
            type: 'button',
            className: 'dsh-wp-btn dsh-wp-btn--ghost dsh-wp-btn--small',
            disabled: host.phase === 'loading' || host.refreshing || hostBusy,
            'aria-busy': host.refreshing || host.phase === 'loading' ? 'true' : undefined,
            onClick: () => { void refreshHost() },
          }, host.refreshing || host.phase === 'loading' ? t('check.checking') : t('check.refresh'))
        )
      )

      let historyCard = null
      if (ready) {
        const historyBody = []
        if (host.phase === 'error') {
          historyBody.push(h('p', { key: 'hostError', className: 'dsh-wp-alert', role: 'alert' }, t('history.unavailable', { error: host.error })))
        }
        if (host.actionError) {
          historyBody.push(h('p', { key: 'actionError', className: 'dsh-wp-alert', role: 'alert' }, host.actionError))
        }
        if (host.notice) {
          historyBody.push(h('p', {
            key: 'notice',
            className: 'dsh-wp-alert dsh-wp-alert--' + (host.noticeTone === 'warn' ? 'warn' : 'success'),
            role: 'status',
          }, host.notice))
        }
        if (host.warning) {
          historyBody.push(h('p', { key: 'warning', className: 'dsh-wp-alert dsh-wp-alert--warn', role: 'status' }, host.warning))
        }
        if (host.historyError) {
          historyBody.push(h('p', { key: 'historyError', className: 'dsh-wp-alert', role: 'alert' }, t('history.unavailable', { error: host.historyError })))
        }
        if (confirmClear) {
          historyBody.push(h(
            'div',
            { key: 'confirmClear', className: 'dsh-wp-confirm', role: 'group', 'aria-label': t('history.confirmClearTitle') },
            h('p', { className: 'dsh-wp-confirmTitle' }, t('history.confirmClearTitle')),
            h('p', { className: 'dsh-wp-confirmBody' }, t('history.confirmClearBody')),
            h(
              'div',
              { className: 'dsh-wp-confirmActions' },
              h('button', {
                type: 'button',
                className: 'dsh-wp-btn dsh-wp-btn--small dsh-wp-btn--danger',
                disabled: hostBusy,
                onClick: () => { void clearHistory() },
              }, host.busy === 'clearHistory' ? t('history.clearing') : t('history.confirmClear')),
              h('button', {
                type: 'button',
                className: 'dsh-wp-btn dsh-wp-btn--small dsh-wp-btn--ghost',
                disabled: hostBusy,
                onClick: () => setConfirmClear(false),
              }, t('history.cancel'))
            )
          ))
        }

        if (host.phase === 'loading') {
          historyBody.push(h('p', { key: 'loading', className: 'dsh-wp-histEmpty', role: 'status' }, t('history.loading')))
        } else if (host.phase === 'error') {
          historyBody.push(h(
            'div',
            { key: 'retry', className: 'dsh-wp-confirmActions' },
            h('button', {
              type: 'button',
              className: 'dsh-wp-btn dsh-wp-btn--small dsh-wp-btn--ghost',
              onClick: () => { void refreshHost() },
            }, t('history.retry'))
          ))
        } else if (host.items.length === 0) {
          historyBody.push(h('p', { key: 'empty', className: 'dsh-wp-histEmpty' }, t('history.empty')))
        } else {
          const itemNodes = host.items.map((item, index) => {
            if (item === null || typeof item !== 'object' || typeof item.id !== 'string') return null
            const itemText = typeof item.text === 'string' ? item.text : ''
            const savedAt = typeof item.savedAt === 'number' ? item.savedAt : 0
            const isCurrent = itemText === view.saved
            const previewOpen = previewId === item.id
            const compareOpen = compareId === item.id
            const previewDomId = 'dsh-wp-history-preview-' + index
            const diffDomId = 'dsh-wp-history-diff-' + index
            const timeText = formatDateTime(savedAt)
            const canRestore = canRestoreAny && !isCurrent
            const children = [
              h(
                'div',
                { key: 'top', className: 'dsh-wp-histTop' },
                h(
                  'div',
                  { className: 'dsh-wp-histMeta' },
                  h('time', {
                    className: 'dsh-wp-histTime',
                    dateTime: Number.isNaN(new Date(savedAt).getTime()) ? undefined : new Date(savedAt).toISOString(),
                  }, timeText),
                  h('span', { className: 'dsh-wp-histKind' }, historyActionLabel(t, item.action)),
                  h('span', { className: 'dsh-wp-histChars' }, t('history.chars', { count: formatCount(typeof item.chars === 'number' ? item.chars : itemText.length) })),
                  isCurrent ? h('span', { className: 'dsh-wp-histCurrent' }, t('history.current')) : null
                ),
                h(
                  'div',
                  { className: 'dsh-wp-histActions' },
                  h('button', {
                    type: 'button',
                    className: 'dsh-wp-linkBtn',
                    'aria-expanded': previewOpen ? 'true' : 'false',
                    'aria-controls': previewOpen ? previewDomId : undefined,
                    'aria-label': t(previewOpen ? 'history.hidePreview' : 'history.preview') + ' · ' + timeText,
                    onClick: () => setPreviewId(previewOpen ? null : item.id),
                  }, t(previewOpen ? 'history.hidePreview' : 'history.preview')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-wp-linkBtn',
                    'aria-expanded': compareOpen ? 'true' : 'false',
                    'aria-controls': compareOpen ? diffDomId : undefined,
                    'aria-label': t(compareOpen ? 'history.hideCompare' : 'history.compare') + ' · ' + timeText,
                    onClick: () => setCompareId(compareOpen ? null : item.id),
                  }, t(compareOpen ? 'history.hideCompare' : 'history.compare')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-wp-linkBtn',
                    disabled: !canRestore,
                    'aria-label': t('history.restore') + ' · ' + timeText,
                    onClick: () => {
                      setConfirmRestoreId(item.id)
                      setConfirmClear(false)
                    },
                  }, t('history.restore'))
                )
              ),
              h('p', { key: 'snippet', className: 'dsh-wp-snippet' }, itemText.trim() ? itemText : t('history.emptySnapshot')),
            ]

            if (previewOpen) {
              children.push(h('pre', {
                key: 'preview',
                id: previewDomId,
                className: 'dsh-wp-pre',
                tabIndex: 0,
                'aria-label': t('editor.label') + ' · ' + timeText,
              }, itemText || t('history.emptySnapshot')))
            }

            if (compareOpen) {
              const diff = computeLineDiff(view.saved, itemText)
              if (diff.same) {
                children.push(h('p', { key: 'diffSame', className: 'dsh-wp-histEmpty' }, t('history.diffSame')))
              } else {
                const diffLines = []
                diff.removed.forEach((line, lineIndex) => {
                  diffLines.push(h(
                    'div',
                    { key: 'removed-' + lineIndex, className: 'dsh-wp-diffLine dsh-wp-diffLine--removed' },
                    h('span', { className: 'dsh-wp-diffMark', 'aria-hidden': 'true' }, '−'),
                    h('span', { className: 'dsh-wp-diffText' }, line === '' ? ' ' : line)
                  ))
                })
                diff.added.forEach((line, lineIndex) => {
                  diffLines.push(h(
                    'div',
                    { key: 'added-' + lineIndex, className: 'dsh-wp-diffLine dsh-wp-diffLine--added' },
                    h('span', { className: 'dsh-wp-diffMark', 'aria-hidden': 'true' }, '＋'),
                    h('span', { className: 'dsh-wp-diffText' }, line === '' ? ' ' : line)
                  ))
                })
                children.push(h(
                  'div',
                  { key: 'diff', id: diffDomId, className: 'dsh-wp-diff', role: 'group', 'aria-label': t('history.diffAria') },
                  h(
                    'div',
                    { className: 'dsh-wp-diffHead' },
                    h('span', null, t('history.diffSummary', {
                      line: formatCount(diff.line),
                      removed: formatCount(diff.removed.length),
                      added: formatCount(diff.added.length),
                    })),
                    h('strong', null, t('history.diffCurrent')),
                    h('strong', null, t('history.diffSnapshot'))
                  ),
                  h('div', { className: 'dsh-wp-diffLines' }, diffLines)
                ))
              }
            }

            if (confirmRestoreId === item.id && !isCurrent) {
              let confirmation = t('history.confirmRestoreBody')
              if (dirty) confirmation += ' ' + t('history.restoreDraftWarning')
              if (!itemText.trim()) confirmation += ' ' + t('history.restoreEmptyWarning')
              children.push(h(
                'div',
                { key: 'confirmRestore', className: 'dsh-wp-confirm', role: 'group', 'aria-label': t('history.confirmRestoreTitle') },
                h('p', { className: 'dsh-wp-confirmTitle' }, t('history.confirmRestoreTitle')),
                h('p', { className: 'dsh-wp-confirmBody' }, confirmation),
                h(
                  'div',
                  { className: 'dsh-wp-confirmActions' },
                  h('button', {
                    type: 'button',
                    className: 'dsh-wp-btn dsh-wp-btn--small dsh-wp-btn--primary',
                    disabled: hostBusy || !canRestoreAny,
                    'aria-busy': host.busy === 'restore:' + item.id ? 'true' : undefined,
                    onClick: () => { void restoreVersion(item) },
                  }, t('history.confirmRestore')),
                  h('button', {
                    type: 'button',
                    className: 'dsh-wp-btn dsh-wp-btn--small dsh-wp-btn--ghost',
                    disabled: hostBusy,
                    onClick: () => setConfirmRestoreId(null),
                  }, t('history.cancel'))
                )
              ))
            }

            return h('li', { key: item.id, className: 'dsh-wp-histItem', 'data-history-id': item.id }, children)
          })
          historyBody.push(h('ol', { key: 'list', className: 'dsh-wp-histList', 'aria-label': t('history.listAria') }, itemNodes))
        }

        historyCard = h(
          'div',
          { className: 'dsh-wp-card dsh-wp-history', 'data-dsh-work-preferences-history': 'true' },
          h(
            'div',
            { className: 'dsh-wp-card__head' },
            h('span', { className: 'dsh-wp-label' }, t('history.title')),
            h(
              'div',
              { className: 'dsh-wp-historyHeadActions' },
              h('span', { className: 'dsh-wp-hint' }, t('history.retention', { count: formatCount(host.phase === 'ready' ? host.capacity : HISTORY_DEFAULT) })),
              h('button', {
                type: 'button',
                className: 'dsh-wp-linkBtn dsh-wp-linkBtn--danger',
                disabled: hostBusy || host.phase !== 'ready' || host.items.length === 0,
                'aria-expanded': confirmClear ? 'true' : 'false',
                onClick: () => {
                  setConfirmRestoreId(null)
                  setConfirmClear(true)
                },
              }, t('history.clear'))
            )
          ),
          h('div', { className: 'dsh-wp-historyBody' }, historyBody)
        )
      }

      return h(
        'section',
        {
          className: 'dsh-wp-page',
          'data-dsh-plugin': 'work-preferences',
          'aria-busy': view.phase === 'loading' || view.saving || hostBusy ? 'true' : undefined,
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
        checkCard,
        historyCard,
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

    return { inject: ['slots', 'locale', 'remote', 'remote:settings'], apply }
  },
})
