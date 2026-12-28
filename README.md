# 工作任务偏好指令 · dsh-work-preferences

给 DeepSeek Harness 的「精简版豆包工作任务偏好指令」：在设置里写一次固定工作要求，之后的任务会自动带上。

## 功能

- 在 **设置 → 工作任务偏好指令** 中编辑一份全局偏好（输出格式、写作风格、语言、禁忌事项等）。
- 点击 **保存**（或 `Ctrl + Enter`）后，偏好会加入之后任务的系统提示词，无需每次重复说明。
- 留空并保存即可关闭；提示词组装器会丢弃空 section，不会产生任何偏好文本，也不消耗 token。
- 当前对话里的明确要求始终优先于这里的偏好；偏好只指导工作方式，不改变身份、工具能力、权限或安全规则。
- **本地版本历史（最多 10 条完整正文）**：每次成功保存都会留一条本机快照，可只读预览、与当前版本比较差异，并一键恢复旧版本。
- **生效自检**：设置页显示「已生效 / 等待生效 / 已停用 / 异常」，以及最近一次系统提示词组装的读取时间、字符数和内容指纹。
- 支持中文 / English 界面，以及浅色 / 深色主题。

## 界面

基础编辑区的浅色 / 深色截图（拍摄于 v1.1.0；v1.2.0 的自检与历史记录卡片在编辑区下方）：

| 浅色 | 深色 |
| --- | --- |
| ![浅色主题下的工作任务偏好指令设置页](docs/screenshots/light-settings.png) | ![深色主题下的工作任务偏好指令设置页](docs/screenshots/dark-settings.png) |

截图中的偏好内容为示例，用于展示已设置、已保存状态。

## 使用

1. 打开 DSH 设置，左侧选择「工作任务偏好指令」。
2. 在文本框中写下你的固定要求，例如：

   > 回答先给结论，再给关键依据；少说客套话，优先使用小标题和清单。

3. 点击 **保存**。底部状态区会显示保存结果，标题旁的标记会变成「已设置」，下方「历史记录」新增一条完整快照。
4. 修改后未保存时可点 **还原** 回到已保存内容；保存失败时草稿会保留，可直接重试。
5. 清空文本并保存即可关闭。

### 历史记录与恢复

- 记录的是**已保存的完整正文**，不是草稿；连续两次保存相同内容不会重复新增。
- 只保留最近 **10** 条，超出后淘汰最旧一条；空字符串也可以作为一条停用快照保存。
- 每条记录显示时间、触发动作（保存 / 恢复）、字符数与摘要；「预览」只读显示完整正文，「与当前比较」显示逐行差异。
- 点「恢复此版本」会出现确认区。确认后先保存当前偏好（需要时写成「恢复前备份」），再写入所选旧版本，并把恢复本身记为一条新快照；恢复错了还能继续恢复回来。
- 恢复后若改变了生效内容，自检会先回到「等待生效」，下一次模型请求载入新内容后才变绿。
- 「清空历史」需要二次确认，只删除历史快照文件中的记录，不改变当前偏好。历史写入失败不会阻塞主保存，但会明确提示历史未写入。
- 历史只保存在本机当前 `DSH_HOME` 下，不注入提示词、不上传网络、不进入对话历史或 GitHub。

### 生效自检

自检只验证技术链路，不调用模型，也不保证模型一定遵循偏好。

| 状态 | 条件 |
| --- | --- |
| 🟢 已生效 | 宿主可连接、当前有非空偏好、注入段已注册，且最近一次模型请求的 `systemPrompt.assemble()` 读取到的规范化正文与当前已保存版本指纹一致。 |
| 🟡 等待生效 | 偏好已保存（或刚恢复）但还没有新的模型请求读取它，或最近一次读取的是旧版本。发送下一条消息后状态会更新。 |
| ⚪ 已停用 | 当前没有非空偏好，属于正常状态。 |
| 🔴 异常 | 宿主接口未连接、注入段未注册、读取配置或生成提示词失败；卡片会给出具体环节和建议（例如重新启用插件、检查 DSH 版本兼容性）。 |

最近读取证据显示 `YYYY-MM-DD HH:mm:ss · 字符数 · 指纹前 12 位`。宿主只记住时间、长度和 SHA-256 指纹，不保存也不上传模型请求正文；指纹对规范化后的提示词副本计算（统一换行、去首尾空白）。

## 行为与边界

- **偏好存储**：保存在插件配置行 `work-preferences` 的 `instructions` 字段中（volatile 配置，由 DSH 配置层持久化）。通过设置页读写，不会修改对话历史或 `AGENTS.md`。
- **历史存储**：`<DSH_HOME>\work-preferences\history-<DSH_PROFILE 或 default>.json`（Windows 默认 `C:\Users\<用户名>\.dsh\work-preferences\history-default.json`）。文件权限沿用用户目录；写入采用临时文件替换并串行执行，损坏的 JSON 会被隔离为 `.corrupt-<时间戳>` 后重新开始。
- **生效范围**：所有任务共用一份；每次组装系统提示词时读取最新值，因此修改后无需重启或新开对话，之后发起的模型请求会使用新内容。
- **长度**：最多 10,000 个 UTF-16 码元（与浏览器 `maxLength` 一致）。界面和服务端 schema 都限制长度。
- **原文保留**：偏好和快照保留用户原文；仅在生成提示词副本时统一换行并去掉首尾空白。指纹基于规范化副本，所以仅增删首尾空白或改变换行风格不会误报未生效。
- **只读 / 冲突**：设置层报告只读时文本框不可编辑；保存冲突或失败时保留草稿，并自动重新读取 revision，下一次保存即可重试。窗口重新获得焦点时会在不覆盖草稿的前提下同步最新已保存内容。
- **兼容性**：v1.1.0 起要求 DSH `^0.4.0-rc.1`（DSH 0.4 的关联服务注入键为 `remote:settings`）；v1.0.0 仅支持 `^0.3.0-rc.5`。界面只使用宿主注入的 `remote:settings`、`slots`、`locale` 和主题 token，不依赖其他第三方插件。
- **数据清理**：设置页「清空历史」只删快照，不改当前偏好。仅卸载 / 停用插件代码不会自动删除本机历史或偏好配置；如要彻底移除，请先备份需要的正文，再清空历史并手动删除 `<DSH_HOME>\work-preferences` 目录以及 profile 中 `work-preferences` 配置行。

## 文件结构

| 文件 | 作用 |
| --- | --- |
| `index.js` | 宿主入口：注册系统提示词 section（name `work-preferences:instructions`，order 900）、本机历史与 `/api/work-preferences` 同源接口 |
| `prompt.js` | 纯函数：提示词包装、规范化、volatile 配置读取 |
| `diagnostics.js` | 生效自检：记录每次组装读取，判断等待 / 已生效 / 已停用 / 异常 |
| `history.js` | 最近 10 条完整正文快照：原子落盘、去重、损坏隔离、清空 |
| `config.js` | Schemastery 配置 schema（`instructions`，最长 10000，volatile） |
| `client.js` | 设置页（编辑、自检卡片、历史预览 / 差异 / 恢复 / 清空）、导航图标与中英文文案；注入 `remote:settings`、`slots`、`locale` |
| `cordis.patch.yml` | 向 profile 插入配置行 `work-preferences` |
| `locale/*.json` | 插件市场 / 插件详情的本地化元数据 |
| `icon.svg` | 36×36 原创文档图标 |
| `tests/*.test.mjs` | prompt / history / diagnostics 三组纯函数测试，共 21 项 |
| `scripts/ci/validate-package.mjs` | 包清单、文件、注入键、兼容范围静态校验 |
| `scripts/compat/resolve-versions.mjs` | 轮询 npm 的 `@deepseek-ai/dsh` 发布版本，生成兼容矩阵 |
| `scripts/compat/smoke.mjs` | 隔离 profile + 无头 Chromium 的真实加载 / 设置页 / 提示词组装冒烟测试 |
| `scripts/compat/assemble-probe/` | 仅 CI 使用的宿主探针插件：调用真实 `systemPrompt.assemble({})` 测暗号，不调用模型 |
| `.github/workflows/ci.yml` | push / PR / 手动：包校验、语法检查、三组单元测试 |
| `.github/workflows/dsh-compat.yml` | 每日 / 手动：逐个测试 DSH 版本的真实加载兼容性，失败自动建 / 更新 Issue，成功关闭对应 Issue |

## 安装

- 在 DSH 的插件管理中安装本地 bundle（指向本目录，目录内含 `package.json`），待显示已应用后重新打开设置即可看到入口。
- 修改界面或宿主代码后，在插件管理中重新启用本插件即可热重载；已打开的设置页会读取到新代码，已保存的偏好与历史不会丢失。

## 验证

本项目已在真实 DSH 桌面端验证：

- **DSH 0.4.0-rc.1（v1.2.0）**：
  - 插件页显示 v1.2.0「运行中」，无版本不兼容警告；设置页可读取真实已保存偏好，自检初始为「已生效」。
  - 修改并保存后，自检立即变为「等待生效」，同时出现第 1 条历史快照；下一次模型请求后，宿主读取时间与指纹更新，自检自动变为「已生效」，模型侧也确实收到了新偏好正文。
  - 历史记录的预览、与当前比较的逐行差异（显示新增测试标记）、恢复旧版本、恢复后自检等待 / 生效，以及「清空历史」二次确认均已实际点击验证。测试后已恢复用户原始偏好（3,862 字符，指纹 `4ac9138f2260…`），历史为空，自检绿色。
  - 宿主历史文件实际保存在 `C:\Users\Administrator\.dsh\work-preferences\history-default.json`（本机宿主进程未设置 `DSH_PROFILE` 时回退为 `default`）；实测清空后 `items` 为空，偏好配置保持不变。
- **DSH 0.4.0-rc.1（v1.1.0）**：插件管理显示运行中、无兼容性警告；v0.4 的 `remote:settings` 注入修复生效；保存后下一次模型请求注入，清空后旧指令立即停用。
- **DSH 0.3.0-rc.5（v1.0.0）**：设置入口、导航图标、浅色 / 深色主题正常；按钮保存、`Ctrl + Enter` 保存、还原放弃草稿、10,000 字符上限均已验证；保存、替换、清空对应系统提示词更新通知均正常。
- **从 v1.0.0 升级**：旧进程仍按 v1.0.0 的 `engines.dsh` 拒绝加载；在本地 bundle 的 `package.json` 中修正版本要求与 `remote:settings` 注入，再通过插件管理重新启用 bundle（`dsh-work-preferences`）后恢复运行。

### 本地自检命令

```powershell
node scripts/ci/validate-package.mjs
node tests/prompt.test.mjs
node tests/history.test.mjs
node tests/diagnostics.test.mjs
# 手动检查版本矩阵解析（需要读取 npm registry）
$env:GITHUB_OUTPUT="$env:TEMP\dsh-output.txt"; node scripts/compat/resolve-versions.mjs
```

- 当前三组纯函数测试 21 项全部通过；`validate-package.mjs` 输出 `PACKAGE OK: dsh-work-preferences@1.2.0; dsh ^0.4.0-rc.1; inject slots, locale, remote, remote:settings`。
- 直接运行测试文件，不使用 `node --test`：部分受限环境不允许 `node --test` 启动子进程。
- GitHub Actions 工作流与兼容性脚本已写入仓库并在本机做过语法检查 / 包校验 / 版本矩阵验证；实际 GitHub Actions 运行需要先推送到 GitHub 仓库。`smoke.mjs` 会用隔离临时 `DSH_HOME`、真实 npm 发布的 DSH、`pnpm` 和 Playwright Chromium 执行，不接触用户真实偏好或历史。
