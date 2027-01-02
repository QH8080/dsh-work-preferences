import z from '@deepseek-ai/schemastery'
import { MAX_INSTRUCTIONS } from './prompt.js'
import { MAX_ROUTING_BYTES, EMPTY_ROUTING_JSON } from './routing.js'
import { MAX_RECORDS_JSON } from './records.js'

/**
 * Volatile fields are the ones the Settings UI is allowed to update live.
 * Keep the single field here so there is exactly one source of truth for the
 * page and the prompt section.
 */
export const Config = z.object({
  records: z
    .string()
    .max(MAX_RECORDS_JSON)
    .default('')
    .volatile()
    .description(
      '记录式偏好 / Record-based task preferences: JSON 中的每条记录包含标题、内容、注入方式与关键词。为空时从旧的 instructions + routing 自动迁移。'
    ),
  instructions: z
    .string()
    .max(MAX_INSTRUCTIONS)
    .default('')
    .volatile()
    .description(
      '长期工作任务偏好指令 / Standing work-task preferences: 保存一次后，每次任务都会自动加入系统提示词；留空即关闭。最多 10000 字符。'
    ),
  routing: z
    .string()
    .max(MAX_ROUTING_BYTES)
    .default(EMPTY_ROUTING_JSON)
    .volatile()
    .description(
      '每条偏好指令的注入方式 / Per-instruction injection routing. JSON: {"version":1,"rules":{"pref:4":{"mode":"keywords","keywords":["LaTeX"]}}}. 未列出的指令默认每次注入；关键词匹配只读取最新一条用户原文。'
    ),
})
