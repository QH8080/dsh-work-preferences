import z from '@deepseek-ai/schemastery'
import { MAX_INSTRUCTIONS } from './prompt.js'

/**
 * Volatile fields are the ones the Settings UI is allowed to update live.
 * Keep the single field here so there is exactly one source of truth for the
 * page and the prompt section.
 */
export const Config = z.object({
  instructions: z
    .string()
    .max(MAX_INSTRUCTIONS)
    .default('')
    .volatile()
    .description(
      '长期工作任务偏好指令 / Standing work-task preferences: 保存一次后，每次任务都会自动加入系统提示词；留空即关闭。最多 10000 字符。'
    ),
})
