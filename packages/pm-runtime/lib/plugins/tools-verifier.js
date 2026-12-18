import { tool, obj, arrayOf, requireCaller } from '../helper.js'
import { getTaskStore } from '../store.js'

export const name = 'pm-tools-verifier'
export const inject = ['tools']

const criterionResult = {
  type: 'object',
  properties: {
    criterion_id: { type: 'string' },
    result: { type: 'string', enum: ['pass', 'fail', 'not_verifiable'] },
    evidence_refs: arrayOf({ type: 'string' }),
    note: { type: 'string' },
  },
  required: ['criterion_id', 'result'],
  additionalProperties: false,
}

export function apply(ctx) {
  const register = (definition) => ctx.tools.register(definition)
  const store = () => getTaskStore()

  register(tool({
    name: 'pt_verification_get',
    description: '读取当前验证任务、验收标准、交付物引用和质量要求（仅独立 Verifier，只读）。只评估证据和实际交付物，不修改交付物。',
    parameters: obj({
      task_id: { type: 'string' },
      verification_id: { type: 'string' },
    }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'verifier')
      const task = await (await store()).getTask(args.task_id, actor)
      const verification = task.verifications.find((item) => item.verification_id === (args.verification_id ?? task.current_verification_id))
      if (!verification) throw new Error('当前任务没有可验证的验证记录')
      if (verification.verification_id !== task.current_verification_id) throw new Error('只能读取当前验证记录')
      if (!verification.reviewer_session_id || actor.parentSessionId !== verification.reviewer_session_id) {
        throw new Error('Verifier 必须是当前 QA reviewer 的直接子会话')
      }
      return {
        task_id: task.task_id,
        title: task.title,
        goal: task.goal,
        background: task.background,
        workspace: task.workspace,
        acceptance_criteria: verification.criteria,
        verification_id: verification.verification_id,
        verification_status: verification.status,
        verifier_results: verification.verifier_results,
        deliverables: task.deliverables,
      }
    },
  }))

  register(tool({
    name: 'pt_verification_submit',
    description: '提交独立验证的逐项结论（仅独立 Verifier，只读）。必须覆盖全部验收项；每个结果为 pass/fail/not_verifiable，并给出证据引用。不得修改交付物，不得替执行岗位重做工作。',
    parameters: obj({
      task_id: { type: 'string' },
      verification_id: { type: 'string' },
      criteria_results: arrayOf(criterionResult),
    }, ['task_id', 'verification_id', 'criteria_results']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'verifier')
      return (await store()).submitVerifierResults(args, actor)
    },
  }))

  register(tool({
    name: 'pt_task_get',
    description: '读取目标任务记录（独立 Verifier 只读）。',
    parameters: obj({ task_id: { type: 'string' } }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'verifier')
      return (await store()).getTask(args.task_id, actor)
    },
  }))

  register(tool({
    name: 'pt_task_trace',
    description: '读取任务业务事件流（独立 Verifier 只读），用于核对执行与证据链。',
    parameters: obj({ task_id: { type: 'string' } }, ['task_id']),
    async execute(args, exec) {
      const actor = requireCaller(exec, 'verifier')
      return (await store()).traceTask(args.task_id, actor)
    },
  }))
}
