import { tool, obj, arrayOf, requireCaller } from '../helper.js'
import { STATUS, getTaskStore } from '../store.js'

export const name = 'pm-tools-quality'
export const inject = ['tools']

const checkItem = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    result: { type: 'string', enum: ['pass', 'fail', 'note'] },
    evidence: { type: 'string' },
  },
  required: ['name', 'result'],
  additionalProperties: true,
}

export function apply(ctx) {
  const register = (definition) => ctx.tools.register(definition)
  const store = () => getTaskStore()

  register(tool({
    name: 'pt_quality_get',
    description: '读取当前验证、验收标准、交付物引用、独立 Verifier 结果与质量审核记录（仅 QA reviewer）。组织审核前传入 review_handoff_id 绑定审核身份。',
    parameters: obj({
      task_id: { type: 'string' },
      verification_id: { type: 'string' },
      review_handoff_id: { type: 'string', description: 'pt_task_submit_verification 返回的当前审核凭据；用于绑定当前 QA reviewer 会话。' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'project-quality')
      const taskStore = await store()
      if (args.review_handoff_id !== undefined) {
        await taskStore.bindReviewer({
          task_id: args.task_id,
          verification_id: args.verification_id,
          review_handoff_id: args.review_handoff_id,
        }, actor)
      }
      return taskStore.getTask(args.task_id, actor)
    },
  }))

  register(tool({
    name: 'pt_quality_review_submit',
    description: '提交当前验证的质量审核记录（仅 QA reviewer）。必须先有独立 Verifier 的逐项结果，并传入当前 review_handoff_id；checks 中任一 fail、或 Verifier 强制项不通过，结论只能为 FAIL；只有全部强制项通过但有遗留问题时才可能是 CONDITIONAL PASS。',
    parameters: obj({
      task_id: { type: 'string' },
      verification_id: { type: 'string' },
      review_handoff_id: { type: 'string', description: '当前验证的审核凭据；必须与 pt_quality_get 绑定的 review_handoff_id 一致。' },
      checks: arrayOf(checkItem),
      residual_issues: arrayOf({ type: 'string' }),
      summary: { type: 'string' },
    }, ['task_id', 'review_handoff_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'project-quality')
      return (await store()).submitQualityReview(args, actor)
    },
  }))

  register(tool({
    name: 'pt_task_get',
    description: '读取任务记录（项目与质量只读）。',
    parameters: obj({ task_id: { type: 'string' } }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'project-quality')
      return (await store()).getTask(args.task_id, actor)
    },
  }))

  register(tool({
    name: 'pt_task_list',
    description: '列出任务摘要（项目与质量只读）。',
    parameters: obj({ status: { type: 'string', enum: Object.values(STATUS) } }),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'project-quality')
      return { tasks: await (await store()).listTasks(actor, args) }
    },
  }))

  register(tool({
    name: 'pt_task_trace',
    description: '读取任务业务事件流（项目与质量只读）。',
    parameters: obj({ task_id: { type: 'string' } }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'project-quality')
      return (await store()).traceTask(args.task_id, actor)
    },
  }))
}
