# Verifier 现状审查

- 文档编号：06
- 版本：V1.0
- 审查日期：2026-12-17
- 审查对象：`cordis.patch.yml` 的 `pm-quality`/`pm-verifier` preset、`tools-quality.js`、`tools-verifier.js`、`store.js` 的验证/质量方法、`docs/04-技术系统/阶段四审查/evidence` 之外的真实最小会话日志
- 审查方式：只读
- 重点：独立 Verifier 是否存在、是否真正独立、输出契约、PASS/CONDITIONAL/FAIL、返工与复验、auto-review 的区分

## 1. 结论摘要

1. 当前只有 **E2 配置**的 QA/Verifier 机制：`pm-quality` preset 可以创建 `pm-verifier` 子会话；Verifier 的文件工具为只读，不用 Bash，不创建子 Agent。没有真实 QA/Verifier 运行日志，不能标为 E3。
2. 业务 Verifier 与 DSH 的工具安全 auto-review/approval 是两层不同机制；当前 `pm-runtime` 没有实现独立的 auto-review，验收判断来自 QA/Verifier 工具与 LLM。
3. 当前 Verifier 记录有 `verification_id`、`criteria`、`criteria_results`、`verifier_verdict`、`verifier_session_id`、`verified_at`；**没有** `delivery_id`、结构化 `defects`、`reason`、`verifier_id` 稳定身份、`CONDITIONAL` 结论、证据完整性自动校验、父会话绑定。
4. 当前 Verifier 的独立性只是“角色/preset 分离”：
   - QA/Verifier 的工具与执行岗位不同；
   - 但任何 `pm-verifier` 会话（包括顶层会话）都可以提交任意 Verification；
   - 服务层不检查 parent session 是否来自 QA 子会话，也不检查执行该任务的岗位是否在同任务上执行过。
5. QA 的最终 verdict 规则是确定性聚合，VERIFIER 的任何非 PASS 或 QA 任一 fail 都会导致 FAIL，QA 不可覆盖；这符合“不能覆盖强制项 FAIL”的设计。但 QA 的 checks 可为空、QA 可提交旧 verification、QA 有写文件能力，独立性与输入完整性仍有缺口。
6. 返工不是“生成返工任务”：QA FAIL 只把主任务置 REWORK、rework_round+1，由 orchestrator 自行选择已完成 subtask 重派。当前存在 REWORK 可直接重新提交验证的绕过、返工失败后的死锁和 maxReworkRounds 不阻止后续操作的问题。
7. 历史 P0 的确定性验证器（`lib/verify.js`）和审批/签名/审计链可作为“确定性检查”的参考；但 P0 是 host verifier 与三角色模型，不是当前六岗位 preset 的独立 Verifier。两者不应混淆。

## 2. DSH auto-review 与业务 Verifier 的区别

| 维度 | DSH auto-review / approval / sandbox | 业务 Verifier |
| --- | --- | --- |
| 对象 | 工具调用/文件访问/危险命令等执行安全 | 任务交付物是否满足验收标准 |
| 触发时机 | 工具执行前后、需要权限升级时 | 任务所有必要子任务完成、Verifier 由 QA 创建后 |
| 判断者 | DSH approval UI / 策略 / 宿主 | `pm-verifier` 独立会话 + QA 组织 |
| 结论 | 允许/拒绝工具执行、是否扩大权限 | 逐项 pass/fail/not_verifiable；QA 汇总 PASS/CONDITIONAL/FAIL |
| 证据 | DSH 会话事件、approval 记录 | verification/quality review、criteria_results、artifact hashes、证据引用 |
| 当前状态 | 真实会话配置 `workspace-write` + `ask`；没有真实业务审批事件 | E2 配置；无真实 Verifier 会话；无 E3/E4 |
| 是否可以互相替代 | 否 | 否 |

设计文档 `docs/04-技术系统/DSH能力映射表.md:45`、`岗位体系运行化设计.md` §8.1 也明确：DSH auto-review 只是工具安全审查，不是业务验收。当前实现不能把 approval 的 `ask` 配置当成质量验证已实现。

## 3. 当前 QA/Verifier 配置与执行路径

### 3.1 Preset 与工具

- `pm-quality`：
  - 人设：项目与质量 Agent；要求先 `pt_quality_get`，组织检查，必须通过 `subagent` 创建 `pm-verifier`，再提交质量审核（`cordis.patch.yml:367-377`）。
  - 子 Agent 配置：`agentPreset: pm-verifier`、`allowedAgentPresets: [pm-verifier]`、`maxDepth: 2`（`cordis.patch.yml:414-422`）。
  - 工具：`pt_quality_get`、`pt_quality_review_submit`、`pt_task_get/list/trace`，以及文件/Bash/Web/Skill/Workflow/子 Agent 工具。**没有 `pt_assignment_*`**。
  - 可写工具：`write`/`edit`、Bash等；文件权限并非只读。
- `pm-verifier`：
  - 人设：只读独立验证，不修改交付物、不执行任务、不向用户提问（`cordis.patch.yml:24-33`）。
  - 文件工具：`write: false`、`edit: false`（`cordis.patch.yml:35-39`）；无 Bash；有 Workflow；无子 Agent。
  - 工具：`pt_verification_get`、`pt_verification_submit`、`pt_task_get/trace`。

### 3.2 当前调用链

1. orchestrator 调用 `pt_task_submit_verification`（`tools-orchestrator.js:175` → `store.submitVerification`，`store.js:644-690`）；
2. 任务服务创建 Verification（criteria 从 task.acceptance_criteria 复制），将 task.status 置 VERIFYING；
3. 工具结果返回 `quality_preset: pm-quality` 和 `quality_prompt`；
4. orchestrator 必须自行用 DSH `subagent` 创建 `pm-quality` 会话（人设要求）；
5. QA 必须自行用 `subagent` 创建 `pm-verifier`（默认 preset 配置）；
6. Verifier 调用 `pt_verification_get`/`pt_verification_submit`；
7. QA 调用 `pt_quality_review_submit`；
8. orchestrator 调用 `pt_task_complete`。

当前没有任何一步检查“子会话是否由当前任务/父会话创建”；也没有在 QA 子会话与 Verifier 子会话之间强制 parent 关系。任务服务只看到提交者的 session header 角色。

### 3.3 关键审查问题逐项回答

| 问题 | 结论 | 证据 |
| --- | --- | --- |
| 是否存在独立 Verifier | E2 配置存在；真实执行未验证 | `pm-verifier` preset；无真实 verifier 日志 |
| 独立执行上下文 | 设计上由 QA 创建独立子会话；实际 parent 未强制；顶层 verifier 会话也可提交 | `cordis.patch.yml:414-422`；`submitVerifierResults` 只查 role |
| 能读任务输入/交付物 | 可读 task.workspace、deliverables 文本；`pt_verification_get` 不直接返回 artifact_refs，需要再 `pt_task_get`/文件读取 | `tools-verifier.js:24-49`；`store.js:484-505` |
| 能读验收标准 | 是，criteria 从 task.acceptance_criteria 复制 | `store.js:651-659` |
| 能检查证据完整性 | 能人工读取；没有自动重算产物哈希/对照 artifact_refs；`verification_read` 不返回 artifact 明细 | `pt_verification_get` 输出字段 |
| 能判断交付物质量 | LLM 判断；criteria_results 逐项；没有固定 rubric 或自动质量检查 | `pt_verification_submit` schema |
| 能给出结构化审核结果 | 有 criteria_results，覆盖率强制；但没有 defects/reason/delivery_id/独立 verifier 稳定 ID | `store.js:692-741` |
| 能拒绝不合格交付物 | 任一 criterion fail/not_verifiable → verifier_verdict FAIL；QA 最终 verdict FAIL | `store.js:718-721`、`743-805` |
| 能触发返工 | QA FAIL → task REWORK；但没有返工任务对象/受影响项关联；orchestrator 重派 | `store.js:781-785`；`dispatchSubtask` |
| 能记录复验 | 新 Verification 追加到 verifications 数组；历史保留；但无独立复验记录/对比 | `store.js:644-690` |
| 是否和 DSH auto-review 混淆 | 当前设计上是分开的；实现上只有 approval，没有业务自动质量验证 | 本节第 2 节；`tools-quality`/`tools-verifier` |

## 4. 输出契约与当前数据

### 4.1 当前 Verification 记录

```text
verification_id
task_id
status: OPEN | VERIFIED
criteria: [{id, text, mandatory}]
verifier_results: [{criterion_id, text, mandatory, result, evidence_refs, note}]
verifier_verdict: PASS | FAIL
verifier_session_id
verified_at
quality_review_id
created_at
```

`submitVerifierResults` 要求：

- 角色必须是 verifier；
- task.status=VERIFYING；
- verification_id 存在且尚未有 results；
- criteria_results 非空；
- 每一项 criterion_id 必须存在且唯一；
- result 只能 pass/fail/not_verifiable；
- 必须覆盖 Verification 的全部验收项；
- verdict = 全部 pass ? PASS : FAIL（`store.js:692-741`）。

### 4.2 对照任务书建议的 Verifier 输出契约

| 任务书建议字段 | 当前对应 | 状态/缺口 |
| --- | --- | --- |
| `verification_id` | `verification_id` | 有 |
| `task_id` | `task_id` | 有 |
| `delivery_id` | 无 | 缺 Delivery 对象/字段 |
| `verifier_id` | 只有 `verifier_session_id` | 缺稳定 verifier 实例 ID；无法区分同一 preset 的多个 verifier 会话身份 |
| `criteria_results` | `verifier_results` | 字段名不同；每项可对应 |
| `evidence_refs` | 每项 criteria 内 `evidence_refs` | 有，但无顶层完整证据集合；无自动哈希复核 |
| `defects` | 无结构化缺陷集合 | 只能在 note/QA residual_issues 文本中隐含 |
| `decision` | `verifier_verdict` 只有 PASS/FAIL；QA `final_verdict` 有 PASS/CONDITIONAL/FAIL | 缺统一 decision；Verifier 不能表达 CONDITIONAL |
| `reason` | 无顶层 reason；有逐项 note 和 QA summary | 缺聚合理由 |
| `verified_at` | `verified_at` | 有 |

### 4.3 QA QualityReview 记录

```text
quality_review_id
task_id
verification_id
checks: [{name, result: pass/fail/note, evidence?}]
residual_issues[]
summary
final_verdict: PASS | CONDITIONAL | FAIL
user_accepted
reviewed_by {role, preset, session_id}
reviewed_at
```

聚合规则（`store.js:760-763`）：

- `verifier_results` 非 null 且 `verifier_verdict` 非 PASS → FAIL；
- QA checks 任一 `fail` → FAIL；
- 否则 residual_issues 非空 → CONDITIONAL；
- 否则 PASS。

问题：

- `checks` 可以为空；未强制 QA 至少检查一项或覆盖 criteria；
- 未校验 `verification_id` 是当前 `current_verification_id`，可对旧 verification 提交；
- 同一次 verification 可提交多次 quality review，没有唯一约束；
- QA 不提供 `delivery_id`、`defects`、独立验证签名；
- QA 可以修改任务工作区文件（write/edit/Bash），没有只读硬保护；
- 没有“执行过该任务的 QA 会话不得对该任务做最终审核”的检查。

## 5. 质量决策、返工和复验

### 5.1 当前决策链

1. QA FAIL 或 Verifier FAIL → QA `final_verdict=FAIL`；store 把 task.status 置 REWORK、`rework_round += 1`；如果达到 `maxReworkRounds` 设置 `flags.requires_human=true`。
2. orchestrator 需要选择已完成 subtask 重新 `pt_task_dispatch`；`dispatchSubtask` 允许主任务 REWORK 时重派已完成子任务。
3. 重派完成后，orchestrator 再次 `pt_task_submit_verification`；新 Verification 追加。
4. QA 再创建 Verifier，提交新的 QA review；`current_quality_review_id` 更新。
5. PASS → `pt_task_complete` → COMPLETED；CONDITIONAL → `pt_task_complete` 触发 DSH approval → allowed-once 时 COMPLETED，rejected/其他 → 不完成或 REWORK；FAIL → 不能完成。

### 5.2 当前缺口

- **返工绕过**：在 REWORK 状态、所有子任务 COMPLETED、无活动委派时，`submitVerification` 直接允许创建新 Verification；没有校验“至少一个返工 Assignment 结果已提交/受影响验收项已变化”。
- **返工失败死锁**：重派 Assignment 失败后，子任务 FAILED、主任务 REWORK；`dispatchSubtask` 的 REWORK 分支要求 subtask.status=COMPLETED，无法再派发。详见[任务管理现状审查](<任务管理现状审查.md>)。
- **轮次上限未强制**：`flags.requires_human` 只是标志；`dispatchSubtask`/`submitVerification`/`completeTask` 不检查，达到上限后仍可自动继续。
- **返工范围**：无“受影响验收项/缺陷/交付物的差异”字段；新验证仍覆盖所有 criteria（更严格，但无法证明修正只影响哪些项）。
- **复验记录**：历史 verifications/quality_reviews 保留；但无“复验编号/父验证 ID/差异摘要”；无 delivery 版本/哈希对比。
- **QA 自审风险**：如果未来给 QA 挂载 assignment 工具，QA 可能既执行又审核；当前 store 没有“执行过该任务的 QA 会话不得审核”的检查。
- **QA 文件写入**：QA 有 write/edit/Bash，能修改任务工作区中的交付物；人设“不得修改”只是提示词，不是硬边界。
- **Verifier 读取不完整**：primary `pt_verification_get` 不返回 artifact_refs；Verifier 必须额外 `pt_task_get` 或直接读 cwd。若没有 `pt_task_get` 经验（人设只强调 primary 工具），容易漏查。
- **证据哈希**：任务服务在结果提交时计算 hash，但 Verifier 不自动复核 hash；交付物在提交后被修改不会被自动发现（除非 Verifier 自行重算）。
- **真实审批/验收未验证**：Store 的 conditional/rework 测试没有触发 DSH approval；当前 E3 不包含 QA/verifier/条件通过。

## 6. 真实运行与测试状态

| 对象 | E1/E2 | E3 | E4 | 说明 |
| --- | --- | --- | --- | --- |
| `pm-quality` preset 与 QA 工具 | E1/E2 | 无 | 无 | 配置可加载；无 QA 真实会话 |
| `pm-verifier` preset 与只读工具配置 | E1/E2 | 无 | 无 | 临时 profile 挂载记录无持久日志 |
| `pt_verification_submit` 聚合规则 | E1 | 无 | 无 | 仅 store/tool-flow fake 测试 |
| `pt_quality_review_submit` 聚合规则 | E1 | 无 | 无 | 同上 |
| 条件通过与返工 | E1 | 无 | 无 | store 测试；无真实审批 |
| 独立验证的实际质量 | 无 | 无 | 无 | 没有 SC 场景验收证据 |

## 7. 历史 P0 的独立验证模式

- P0 `lib/verify.js` 的 `verifyDeliverable` 对报告做结构完整性、事实一致性、证据支持性、逻辑一致性、可执行性检查；有 critical/non-critical 分级、`passed`、`needs_revision`、`checks`、`failures`；任务记录保存 Verification；`store.saveVerification` 可加签名（`lib/store.js:559-577`）。
- P0-06 有真实运行：15/15 检查、报告 9636 bytes、P0-05 验证失败不能完成；证据位于 `p0-verification/evidence`。
- 限制：P0 验证器是 host 侧的确定性 rubric，不是一个独立 LLM Verifier 子 Agent；它依赖特定报告结构/需求材料，是单场景检查；题目中 P0-06 是模拟需求材料，不能算 E4。P0 只有 triangulated 三角色，不是六岗位 preset。
- 当前可以复用其“确定性检查函数/签名验证/审计”作为 Verifier 的检查工具或后期质量服务，但不能把 P0 的确定性验证器当成“六岗位独立 Verifier”的 E3/E4。

## 8. 最小实现建议

按优先级：

1. **先解决可验证性/归属**：Verifier 只能为当前 task/current verification 提交；QA 只能审核 created for that task 的 current verification；QA/Verifier 必须由该任务的规范链路创建（parent session 绑定）。这是 P0。
2. **补数据契约**：为 Verification/QualityReview 增加 `delivery_id`、`defects[]`、`decision`（可与 `final_verdict` 兼容）、`reason`、`verifier_id`、`verification_version`/`parent_verification_id`；Delivery 对象可先作为任务/产物快照的聚合视图。
3. **Verifier 读取接口**：`pt_verification_get` 返回当前任务的 artifact_refs（含 hash/size）、原/当前交付物版本、验收项、证据引用；不要再让 Verifier 猜路径。
4. **输入完整性**：QA/Verifier 必须覆盖 criteria；checks 至少包含对验收标准的检查；验收标准变更需新 Verification。
5. **隔离与只读**：QA 的报告输出写到独立目录；QA 不可修改 executor artifacts；Verifier 保持只读；禁止顶层/任意 QA 会话审核未绑定任务；如 QA 允许执行任务，必须使用不同 QA 实例审核。
6. **返工**：把返工作为明确的任务（或至少明确的 rework record），带父 verification、受影响项、原/新交付物 hash、rework attempts；只有存在新结果时才能重新 submit verification；达到 maxReworkRounds 停止自动返工。
7. **证据**：Verifier 复核 artifact hash；记录交付物版本；可选签名/哈希链（参考 P0）。 
8. **真实 POC**：在 SC-01 候选上验证 QA/Verifier，至少包含 PASS、FAIL→返工→PASS、CONDITIONAL+用户接受、审批拒绝等路径。 
9. **不重做**：不新增独立验证服务/消息队列；用现有 TaskStore 扩展数据模型，用现有 DSH QA/Verifier preset 和 Subagent/Workflow 机制。

## 9. 审查结论

当前 QA/Verifier 机制在配置和角色分离上已具备，且 task service 的确定性规则能够阻止 Verifier FAIL 被 QA 覆盖；但“独立”尚未成为**服务端可证明的独立性**：父会话、实际 preset、任务归属、当前 verification 绑定都没有硬校验。Verifier 的输出契约也缺少 delivery、defects、reason、统一 decision 和证据完整性检查。

因此当前只能标记为 **E2，不能标记为 E3/E4**。P0 修复任务归属/父子绑定后，P1 再完善 Verifier 数据契约、只读硬边界、返工和复验；SC-01 再作为第一个真实验收场景。相关任务状态/返工问题见[任务管理现状审查](<任务管理现状审查.md>)，权限/审批见[权限与审计审查](<权限与审计审查.md>)。
