# SubAgent 委派与交接审查

- 文档编号：04
- 版本：V1.0
- 审查日期：2026-12-17
- 审查对象：`packages/pm-runtime/lib/store.js` 的派发/接受/结果逻辑、`lib/plugins/tools-orchestrator.js`、`cordis.patch.yml` 的 subagent 配置、真实 `pm-orchestrator` 会话的 subagent 工具 schema、历史 P0 `pm_delegate`
- 审查方式：只读
- 本文件重点回答：委派入口、参数 Schema、Preset 绑定、上下文、结果回传、失败恢复和结构化交接

## 1. 结论摘要

1. 当前代码中**不存在名为 `dispatchSubagent` 的工具**。对应的现状是两段式：
   - `pt_task_dispatch`（`tools-orchestrator.js:161-173`）创建任务服务中的 Assignment，返回 `assignment_id`、`target_preset`、`workspace`、`suggested_prompt`；
   - 模型再用 DSH 原生 `subagent` 工具创建子 Agent，传 `agent_preset`、`cwd`、`prompt`。
2. Preset 绑定是**模型中介**，不是任务服务硬绑定：
   - `pm-orchestrator` 的 `subagent` 有白名单（五个专业 preset）但**没有默认 preset**；真实工具 schema 明确“Omit to inherit the parent agent's current preset”；
   - `pt_task_dispatch` 传来的 `target_preset` 不会自动成为子会话参数；模型可以传错或省略；
   - 子会话接受委派时，任务服务只校验“目标岗位角色”，不校验父 session、实际 preset、任务归属。
3. 上下文不够完整：子 session 可以获得 task_id、subtask_id、目标、输入引用、验收标准、约束、依赖 ID、工作区和输出目录；**没有项目 ID、上游结果引用/摘要、正式输出契约、父 session ID、父任务 ID**。专业岗位也没有 `pt_task_get`，不能自行解析上游依赖。
4. 当前 Assignment 是一个结构化的“委派记录”，但不是完整的 TaskHandoff：没有 project_id、target_task_id、handoff_type、output_schema、completed_at、父/子会话血缘等字段。
5. 失败恢复较弱：子 Agent 创建失败、未接受、超时、错误 preset、阻塞，都不会形成可重试/可作废的完整状态闭环；`dispatchSubtask` 的活动委派会阻塞重复派发，当前没有超时或放弃接口。
6. 历史 P0 的 `pm_delegate` 已展示“服务端直接创建子 Agent + parent session + 工具面收敛 + 阻塞返回”的可行模式（`../AI产品经理岗位/p0-verification/packages/dsh-pm-ops/index.js:106-149`），可作 P0 绑定方案参考；但它使用三角色和旧式 session-role 绑定，不能直接移植到六岗位 preset。

## 2. 委派入口与参数

### 2.1 实际入口

| 阶段 | 工具/实现 | 位置 | 作用 |
| --- | --- | --- | --- |
| 创建委派记录 | `pt_task_dispatch` | `lib/plugins/tools-orchestrator.js:161-173`；`store.dispatchSubtask` (`store.js:398-482`) | 校验任务/子任务、依赖、活动委派；生成 Assignment、target_preset、output_dir、suggested_prompt |
| 创建子 Agent | DSH `subagent` | preset 配置 `cordis.patch.yml:507-518`；DSH 原生工具 | 由模型传 `agent_preset`、`cwd`、`prompt`，创建独立子会话 |
| 子 Agent 读取/接受 | `pt_assignment_get` / `pt_assignment_accept` | `tools-role.js:21-48`；`store.js:484-557` | 读取 Assignment 并绑定子 session_id；进入执行 |
| 子 Agent 回传 | `pt_assignment_submit` | `tools-role.js:50-69`；`store.js:559-617` | 写 Assignment.result、subtask 状态、产物哈希、事件 |

### 2.2 `pt_task_dispatch` 的参数与返回

输入只有：

```text
task_id: string
subtask_id: string
```

返回（`store.js:462-480`）：

```json
{
  "task_id": "T-...",
  "subtask_id": "S-...",
  "assignment_id": "A-...",
  "target_role": "product-manager",
  "target_preset": "pm-product-manager",
  "workspace": "/.../tasks/T-.../work",
  "output_dir": "/.../tasks/T-.../work/assignments/A-...",
  "attempt": 1,
  "rework_of": null,
  "suggested_prompt": "你是产品经理 Agent...先调用 pt_assignment_get...工作区..."
}
```

`target_preset` 只出现在返回值中，没有被写入 DSH 子会话创建请求；`suggested_prompt` 也不包含 ABI 级别强制参数。实际子会话由 orchestrator 的模型决定。

### 2.3 DSH `subagent` 参数

真实 orchestrator 会话的 `request/header` 中，`subagent` 参数为：

- `description`（必填）
- `prompt`（必填）
- `cwd`（可选，省略继承父 cwd）
- `agent_preset`（当前配置下出现；枚举为 `pm-product-manager`、`pm-tech-research`、`pm-algorithm-engineer`、`pm-developer`、`pm-quality`）
- 无 default；描述明确：“Agent preset for this child. Omit to inherit the parent agent's current preset.” 这属于 DSH 原生 `tool-subagent` 的 `allowedAgentPresets` 行为。

因此当前 preset 选择有三个层次：

1. 配置层：orchestrator 有白名单，没有默认值；
2. 模型层：模型可选择五个 id 之一，或不传；
3. 任务服务层：没有校验子会话实际 preset 与 Assignment.target_preset 是否一致。子会话的 `pt_assignment_accept` 只校验自己的角色等于 assignment.to_role。
   
结果：如果模型误选/省略，不会自动纠正。错误角色子会话无法接受 Assignment，Assignment 会停在 DISPATCHED；遗漏时子会话继承 `pm-orchestrator`，仍具有 orchestrator 的任务工具面。

## 3. DSH 与 pm-runtime 的委派时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant O as pm-orchestrator
  participant TS as pm-task-service
  participant D as DSH subagent
  participant R as 岗位子会话
  participant QA as pm-quality
  participant V as pm-verifier
  participant ST as tasks/events

  U->>O: 任务目标
  O->>TS: pt_task_create / analyze / plan
  TS->>ST: 写任务、计划、事件
  O->>TS: pt_task_dispatch
  TS->>ST: 创建 Assignment（DISPATCHED）
  TS-->>O: assignment_id / target_preset / prompt
  O->>D: subagent(agent_preset=target_preset, cwd=workspace, prompt)
  D->>R: 创建独立子会话（当前为模型中介）
  R->>TS: pt_assignment_get / pt_assignment_accept
  TS->>ST: 记录 child session_id
  R->>TS: pt_assignment_submit(status=done, artifacts)
  TS->>ST: 记录结果、产物哈希、complete 子任务
  O->>TS: pt_task_submit_verification
  TS->>ST: 创建 Verification
  TS-->>O: quality_preset / quality_prompt
  O->>D: subagent(pm-quality)
  D->>QA: 创建质量子会话
  QA->>D: subagent(pm-verifier)（默认 preset）
  D->>V: 创建独立 Verifier 子会话
  V->>TS: pt_verification_submit
  TS->>ST: 记录逐项结论
  QA->>TS: pt_quality_review_submit
  TS->>ST: 记录质量审核、final verdict
  O->>TS: pt_task_complete
  TS->>ST: PASS/接受后完成任务
  Note over O,TS: 当前未强制：Assignment↔child parent/preset 绑定、上下文引用解析、TaskHandoff、失败超时与重新派发
```

图 5：六岗位 Agent 委派与交接时序（当前流为实线流程；Note 中标出当前缺口）。其中 `pm-quality` 创建 `pm-verifier` 是配置设计，当前没有真实 QA/Verifier 子会话日志。

## 4. 上下文完整性

### 4.1 子 Agent 实际获得的信息

Assignment（`store.js:421-444`、`tools-role.js:21-34`）包含：

- task_id、subtask_id、assignment_id；
- from_role（固定 orchestrator）、to_role、target_preset；
- goal；
- required_capabilities；
- input_refs；
- expected_output；
- acceptance_criteria；
- constraints；
- dependencies（子任务 ID 列表）；
- attempt、rework_of；
- output_dir、workspace；
- 接受后 session_id。

`pt_assignment_get` 返回上述字段，以及 task_title/task_goal/task_status/subtask_status/workspace/delivery_dir。它不返回 task 的完整 subtasks、上游结果或 artifacts。

### 4.2 对照任务书要求

| 子 Agent 应获得 | 当前可获取 | 结论/缺口 |
| --- | --- | --- |
| 主任务 ID | 是 | task_id |
| 子任务 ID | 是 | subtask_id |
| 项目 ID | 否 | Task 无 project_id；assigned signal 无项目 |
| 目标岗位 | 是 | to_role + target_preset |
| 任务目标 | 是 | goal / task_goal |
| 输入材料 | 部分 | input_refs 字符串；无文件存在/可读性校验；无场景/知识服务 |
| 前置任务结果 | 否 | dependencies 只有子任务 ID；dispatch 不解析上游 artifact_refs；子 Agent 无 `pt_task_get` |
| 质量标准 | 是 | acceptance_criteria（id/text/mandatory） |
| 执行约束 | 是 | task constraints |
| 输出要求 | 部分 | expected_output 文本；无 output_schema/版本/格式契约 |
| 父/子会话血缘 | 部分 | task.root_session_id、assignment.session_id（接受后）；无 assignment.parent_session_id |
| 当前执行状态 | 部分 | assignment.status；无 DSH turn 状态/超时/失败原因结构 |

结论：当前上下文对“单任务、无上游依赖”的简单场景基本够用；对跨岗位协作、返工和审批不够。最关键的缺失是**上游结果引用/摘要**和**父会话/预设硬绑定**。

## 5. 结果、执行记录与审计追踪

当前可追踪字段：

| 追踪项 | 当前字段/来源 | 缺口 |
| --- | --- | --- |
| Parent Session ID | `task.root_session_id`；没有 Assignment.parent_session_id | QA/Verifier 无 parent 记录；无法按 assignment 直接判父子 |
| Child Session ID | `assignment.session_id`（接受后） | 创建失败/未接受时无 child ID；QA/Verifier 分别存于 review/verification |
| Agent Preset | Assignment.target_preset | 不是子会话实际 preset 的读取值；没有接受时回写实际 preset |
| 执行状态 | Assignment.status、Task/Subtask status | DSH session 状态不进入任务事件；无 AgentExecution |
| 开始/结束时间 | assignment.created_at/accepted_at/submitted_at | 无 session 开始/结束、耗时、超时；无 QA/Verifier 开始时间 |
| 工具调用记录 | DSH session JSONL | 任务事件不含 tool calls；无法从业务事件直接查询 |
| 结果 | assignment.result（summary/artifact_refs/evidence/self_check/open_issues） | done 不强制产物；无结果 revision/版本；无正式 Delivery |
| 失败原因 | result.status/summary/open_issues、blocker | 无结构化 failure code/cause/retryability |
| 审批 | task.approvals（仅 recordApproval）；DSH 会话审批事件 | complete/cancel 的审批结果不写入 task.approvals；无 approval_ref 事件链 |
| 交付物 | assignment.result.artifact_refs（path/sha256/size） | 无 Delivery 对象；任务 delivery_dir 为空；无版本聚合 |

## 6. 失败与恢复

| 场景 | 当前处理 | 缺口 |
| --- | --- | --- |
| 子 Agent 创建失败 | `subagent` 工具返回错误；任务服务无记录 | Assignment 可能停在 DISPATCHED；无失败事件/重试入口 |
| 子 Agent 未接受 | Assignment 保持 DISPATCHED；任务服务无超时/通知 | 无法重新派发（活动委派阻塞）；只能人工/模型处理 |
| 子 Agent 错误 preset | 子会话无法通过 `pt_assignment_accept`（角色不匹配） | Assignment 停在 DISPATCHED；无自动诊断/纠正；若省略 preset，子会话继承 orchestrator |
| 子 Agent 执行超时 | 没有任务级超时设置；`subagent` 工具由 DSH 管理 | 无 timeout 状态、无超时事件、无自动 retry |
| 子 Agent 被中断 | DSH 中断可能在 session/消息层反映 | 任务服务没有中断/失败回写；Assignment 可能一直 DISPATCHED/ACCEPTED |
| 子 Agent 返回空结果/只发聊天 | 任务工具没有 submit；最终消息不是结果 | 任务停在 ACCEPTED；无自动失败判定 |
| 重复委派 | `findActiveAssignment` 阻止同一子任务有活动委派 | 防止并发覆盖；但无法作废卡住的活动委派 |
| 阻塞/提问 | blockAssignment 记录 BLOCKED/WAITING；同会话可继续 submit；orchestrator 可 send_message | 无结构化回答/解除阻塞事件；主任务状态可能被其他 accept 改变；阻塞不自动恢复 |
| 任务取消/失败但子会话仍在运行 | `cancelTask` 只改任务数据 | 不自动 interrupt 子 Agent；无清理/孤儿检测 |
| 返工失败 | REWORK 分支；assignment failed 后子任务 FAILED | 子任务不在 COMPLETED，重派报错；见[任务管理现状审查](<任务管理现状审查.md>) |
| 恢复/继续 | 文件持久化；新会话可读旧任务 | 无 root 转移/接管记录；权限缺口使任何 orchestrator 都可操作，不能算受控恢复 |

## 7. 岗位交接与 TaskHandoff

### 7.1 当前是否有结构化交接对象？

有结构化的 **Assignment**（任务服务记录），不是自然语言消息；但没有独立的 `TaskHandoff` 实体。当前交接只覆盖“orchestrator → 专业岗位”的一次执行指派；QA→Verifier、岗位之间的返工/协作没有统一的交接对象。`pt_assignment_submit` 是回传，不是完整的 TaskHandoff 状态机。

### 7.2 与任务书建议字段的对照

| 任务书建议字段 | 当前对应 | 是否存在/缺口 |
| --- | --- | --- |
| `handoff_id` | `assignment_id` | 有类似 ID；不是原名/独立对象 |
| `project_id` | — | 否；Task 无 project |
| `parent_task_id` | `task.parent_task_id`（固定 null） | 有字段但没有父子任务结构 |
| `source_task_id` | `task_id` | 是 |
| `target_task_id` | `subtask_id` | 是子任务 ID；不是独立子任务 Task |
| `source_role` | `from_role` | 是（固定 orchestrator） |
| `target_role` | `to_role` | 是 |
| `handoff_type` | — | 否；无法区分首次/返工/评审/质量 |
| `input_refs` | `input_refs` | 是字符串数组；未解析上游结果 |
| `output_schema` | `expected_output` + `acceptance_criteria` | 只有文本/验收项；无结构化 schema |
| `constraints` | `constraints` | 是 |
| `acceptance_criteria` | `acceptance_criteria` | 是 |
| `status` | `assignment.status` | 是 |
| `created_at` | `assignment.created_at` | 是 |
| `completed_at` | `submitted_at` | 有近似字段；无统一定义 |
| `result_refs`（交接回传） | `assignment.result` | 有结果；无独立 TaskHandoff 结果引用 |
| 父/子 session 血缘 | `task.root_session_id`、`assignment.session_id` | 部分；无 assignment.parent_session_id |

### 7.3 最小数据契约建议

不新建独立数据库，不新建第二套任务服务。建议先把 **Assignment 扩展为 TaskHandoff 的权威记录**，把 `handoff` 作为 Assignment 的协议视图；只有 QA/Verifier/跨任务交接需要独立生命周期时再增加 task.handoffs[]。

建议字段（按现有字段可兼容的方式）：

```text
handoff_id（可使用 assignment_id 或新增别名）
project_id
parent_task_id
source_task_id
target_task_id（子任务 ID；未来若有独立子任务 Task，则指向其 ID）
source_role
target_role
handoff_type: initial | collaboration | rework | verification | review
parent_session_id
child_session_id（接受后写入）
input_refs[]（解析后的产物/证据引用）
context_refs[]
output_schema
acceptance_criteria[]
constraints[]
status: created | dispatched | accepted | blocked | submitted | failed | cancelled
attempt
rework_of
created_at
accepted_at
completed_at
result_refs[]
```

最小落地顺序：

1. 在 Assignment 中补 `project_id`、`target_task_id`（可先等于 subtask_id）、`handoff_type`、`parent_session_id`、`accepted_preset`、`completed_at`、`input_refs` 解析结果和 `result_refs`；
2. dispatch 时自动把上游已完成 Assignment 的 artifact_refs 和摘要写入下游 `input_refs`/`context_refs`；
3. 为阻塞/提问增加 `resolution` 字段和回复记录；增加 `handoff.failed/reassigned` 事件；
4. 若跨岗位交接需要独立生命周期，再在 task 中增加 `handoffs[]` 视图，仍由 TaskStore 维护。

### 7.4 P0 历史实现的参考

- `../AI产品经理岗位/p0-verification/packages/dsh-pm-ops/index.js:59-84` 的 `createAgent`：
  - 直接使用 `ctx.agents.create`；
  - 写入 `parentSession`、`origin: subagent`、`delegationDepth: 1`；
  - 使用 `toolsAllow` + `ctx.tools.restrict` 收敛子 Agent 工具面；
  - 返回 `child_session_id` 并审计 requested/completed。
- `index.js:106-149` 的 `pm_delegate` 阻塞等待子 Agent 完成并返回最终回答。
- 这些模式证明“服务端创建 + 父子血缘 + 工具面收敛”可行；但历史实现只有 analyst/verifier 两个角色，使用 session-role 绑定，不是当前 DSH agent preset。当前应优先通过 DSH 0.2.1 的 `ctx.subagents`/preset 服务实现等价绑定，而不是复制旧式 `ctx.agents.create` 角色注入。

## 8. 最小改造建议（提出，不实施）

### 8.1 任务目标与子 Agent 的硬绑定

优先级最高。可选方案：

- **方案 A（推荐）**：在 `pm-runtime` 的 Job/orchestrator 插件中新增服务端 dispatch bridge，调用 DSH 的 subagent 服务启动子任务，`agentPreset` 使用 `assignment.target_preset`，`cwd` 使用 `assignment.workspace`，`parent` 使用 orchestrator 会话；把返回的 child ID/initial session 写入 Assignment。模型不再通过 `agent_preset` 选择。需确认 DSH 0.2.1 的 `ctx.subagents` 接口和权限，属于 Host/预设工具代码改造。
- **方案 B（配置优先的临时方案）**：为五个岗位各配置一个固定 `agentPreset` 的 subagent 工具，删除无默认值的通用工具；dispatch 返回对应工具名。此方案可消除“省略继承 orchestrator”，但仍依赖模型选对工具；任务服务在 accept 时继续按 `to_role` 校验，错误工具会卡住。
- **方案 C**：保留当前通用工具，但加严：禁止省略 `agent_preset`；禁止 delegationDepth>0 的 orchestrator 调用任务服务；accept 时校验父 session/preset；child 首条请求必须带 assignment_id。可用于过渡，不能替代 A/B。

### 8.2 上下文与交接

- 在 dispatch 时把上游结果引用写入 Assignment；
- 为 Assignment 增加 `output_schema`、`handoff_type`、父 session；
- 给每个子 Agent 一个短 prompt，只包含 task/assignment ID、工作区和协议；完整上下文通过任务工具读取，避免 prompt 漂移；
- 对 JSON Schema 写入结果进行校验，不合格返回结构化错误。

### 8.3 失败恢复

- 增加 Assignment 的 timeout/未接受处理；
- 增加 `abandon/cancel/re-dispatch` 语义，避免卡死；
- 在任务取消/失败时对 DSH 子会话调用 interrupt/cancel；
- 记录 spawn failure / timeout / no-accept / wrong-preset 等失败事件；
- 限制 attempt/maxDepth，并在超过阈值后进入人工决定。

## 9. 审查结论

当前委派实现具备“任务服务 Assignment + DSH subagent 工具 + 角色工具”的骨架，但 Preset 绑定是模型中介，上下文不含上游结果/项目/父会话，交接不是完整 TaskHandoff，失败恢复路径不足，真实委派没有 E3。它不能直接证明六岗位协作闭环；最小改造应先做**服务端硬绑定、父子血缘与任务归属、上游上下文注入、阻塞/超时/重派**，再进入 QA/Verifier 真实流程。相关权限缺口见[权限与审计审查](<权限与审计审查.md>)，任务状态问题见[任务管理现状审查](<任务管理现状审查.md>)。
