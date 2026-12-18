# 管理工作台数据契约与 API 需求

- 文档编号：08
- 版本：V1.0
- 审查日期：2026-12-17
- 范围：只定义管理工作台所需后端数据契约与 API 需求；不开发前端
- 现状约束：`pm-runtime` 当前没有项目级工作台 API/Client；任务数据来自 JSON/NDJSON；执行证据来自 DSH session JSONL；历史 P0 有工作区 UI 原型，但使用自定义 `/pm/api`
- 设计建议：工作台应使用经过认证的 DSH Remote/Client 插件或等价受保护接口，不把 P0 的无鉴权 HTTP 原型直接接入

## 1. 结论摘要

1. 当前 `pm-runtime` 没有可供工作台调用的项目级 HTTP/Remote API。已有的是 Agent 工具（`pt_task_get/list/trace`、`pt_quality_get`、`pt_verification_get` 等）和本地文件；这些不是前端 API。
2. 工作台所需的 Project、Task 父子关系、AgentExecution、Delivery、缺陷集合、审批查询和概览统计，当前数据模型均不完整。不能先做 UI 再补数据，否则会把 UI 绑定到临时结构。
3. 最小可交付顺序是：先补 P0 权限/归属/硬绑定和核心对象，再提供只读工作台 API，最后做前端。首期 API 应读取 `TaskStore` 和 DSH 会话引用，不复制会话日志，不引入新数据库。
4. P0 历史 UI 的布局、任务/审批/审计区域可作为体验参考；其 `/pm/api` 和三角色数据模型不适合直接作为当前 `pm-system` 的生产接口。
5. 工作台不得直接修改任务状态、交付物或质量结论；所有变更必须走同一任务服务/状态机，并留下角色/会话/审批记录。

## 2. 当前接口与数据来源审查

| 当前接口/来源 | 能力 | 可复用性 | 缺口 |
| --- | --- | --- | --- |
| `pt_task_get` | 返回完整 task JSON（含嵌套 subtasks/assignments/verifications/reviews） | 可作为任务详情的核心数据源 | 无分页/字段筛选；无项目/执行视图；输出可能很大 |
| `pt_task_list` | 按 status 返回摘要 | 可作为任务列表基础 | 无 project/role/owner/时间/分页过滤；只有 status |
| `pt_task_trace` | task + 该任务全部业务事件 | 可作为任务时间线 | 无分页/time range；事件字段不完整；无统一 session/tool 关联 |
| `pt_quality_get` / `pt_verification_get` | 任务/验证信息 | 可作为质量详情 | QA 可读全量 task；verifier 缺 artifact_refs；无 Delivery/defects |
| DSH session controller/query（DSH 原生） | 会话列表、历史、工具调用、审批等 | Agent 运行中心的执行日志来源 | 当前 `pm-runtime` 未把 session/execution 列表暴露成业务 API；当前 GUI 仍是 desktop profile |
| DSH native Web UI | 会话/子 Agent/作业/Workflow/交付物/审批的展示 | 可复用执行层视图 | 没有项目/任务/质量业务视图 |
| P0 `dsh-pm-ops/client.js` + `/pm/api` | 历史任务面板、任务/审批/审计展示 | 可参考交互与字段 | 无生产鉴权；绑定三角色/P0 数据模型；不是当前 pm-runtime API |

证据：`store.js:895-924` 的 `getTask/listTasks/traceTask`；`runtime.js` 的存储路径；`README.md` 的已实现/边界说明。当前 `pm-runtime` 的 `package.json` 没有 client 侧清单或 workbench 导出。

## 3. 工作台核心数据对象

工作台不直接使用 `TaskStore` 内部嵌套结构作为最终 API；建议定义以下稳定对象/视图。新增对象仍由当前 `TaskStore` 扩展/投影实现，不引入数据库。

```mermaid
flowchart LR
  P["Project（新建）"] --> T["Task（现有，补 project/parent）"]
  T --> ST["Subtask（现有嵌套）"]
  ST --> A["Assignment（现有嵌套）"]
  A --> E["AgentExecution（新建视图/对象）"]
  E --> S["DSH Session（现有原生）"]
  T --> D["Delivery（新建）"]
  T --> V["Verification（现有，补字段）"]
  V --> Q["QualityReview（现有，补字段）"]
  T --> AP["Approval（需补齐任务级记录）"]
  T --> EV["TaskEvent（现有，补字段/哈希）"]
  classDef current fill:#e8f7e8,stroke:#2e8b57,color:#123;
  classDef missing fill:#fafafa,stroke:#888,stroke-dasharray:5 5,color:#444;
  class T,ST,A,V,Q,EV current;
  class P,E,D,AP missing;
```

图 8：工作台数据对象关系。绿色为当前已有对象/字段，灰色虚线为新建或需补齐的业务对象。

### 3.1 Project

当前不存在。最小字段（P1 新增）：

```text
project_id
name
description / goal
status: active | paused | completed | archived
owner / members
created_at / updated_at
```

- 任务创建时绑定 `project_id`；同一任务不能跨项目。
- 工作台项目中心按 `project_id` 聚合任务、交付物和状态。
- 最小实现：在 TaskStore 增加 `projects` 存储或项目 JSON，任务上增加 `project_id`；不新增数据库。`project_id` 必填；`default-project` 仅用于历史数据迁移兜底，不作为长期模型。

### 3.2 Task

当前 Task 字段见[任务管理现状审查](<任务管理现状审查.md>)。工作台所需补充：

- `project_id`；
- `parent_task_id` 与独立子任务关系（或明确子任务只作为嵌套 subtask）；
- `owner`、`role`/`current_stage`、`current_assignment_id`；
- `acceptance_criteria`、`deliverables`（建议拆分 expected/actual）；
- `verification_id` / `current_quality_review_id`；
- `created_at/updated_at/completed_at`；
- 摘要视图 `progress`（子任务完成数/总数、当前活动委派数、待审批数）。

### 3.3 AgentExecution

当前只有 Assignment 嵌套记录，且无正式执行对象。建议的最小视图（可由 Assignment + Verification + 会话引用聚合，不必先成为独立文件）：

```text
execution_id
task_id
assignment_id（专业岗位执行；QA/Verifier 可为空）
role
preset
parent_session_id
child_session_id
status: created | dispatched | accepted | blocked | submitted | failed | cancelled
attempt
started_at
ended_at
result_summary
failure_reason
artifact_refs
tool_call_ref（DSH session 内引用）
```

- 专业岗位 execution 当前来源：`assignment` + `assignment.session_id`；
- QA/Verifier execution：QA 无独立 assignment，需从 quality review/verification 记录或新执行对象补；
- 当前缺少 parent_session_id 和 session start/end；工具调用需要 DSH session 查询/日志引用；
- 这不是要把 DSH 会话状态复制进业务状态，而是提供只读执行视图。

### 3.4 Delivery

当前只有 task.deliverables（预期/交付物字符串）和 assignment.result.artifact_refs；`delivery_dir` 创建了但未使用。建议最小字段：

```text
delivery_id
task_id
version
manifest[]: {artifact_ref_id, path, sha256, size, role, submitted_at}
acceptance_summary
verification_id
status: draft | submitted | accepted | rejected
created_at
presented_at
```

- 交付物可以关联 `artifact_refs` 和最终验收结果；不把文件内容复制进工作台 API。
- 最小实现：任务完成前由 orchestrator/服务生成 Delivery manifest，绑定当前 Verification；`delivery_dir` 不再为空目录；文件仍放在任务工作区/交付区。

### 3.5 Verification / QualityReview / Approval

- Verification：补 `delivery_id`、`defects[]`、`decision`（与 `verifier_verdict` 兼容）、`reason`、`verifier_id`、`parent_verification_id`；具体见[Verifier 现状审查](<Verifier 现状审查.md>)。
- QualityReview：补 `delivery_id`、`defects[]`、`verification_id` 当前约束、审核/执行分离字段。
- Approval：当前 `task.approvals` 只有显式 `pt_approval_request`；工作台需要任务级 approval 列表，包含 type/status/requested_by/decided_by/decision/reason/scope/call_id/created_at。最小实现需在 complete conditional/cancel/高风险操作时统一写入。

### 3.6 Event

保留当前 `seq/event_id/task_id/type/actor/payload/created_at`，工作台需要：

- `subtask_id` / `assignment_id` / `verification_id` / `approval_id` 可选顶层引用；
- `session_refs`；
- `event_type` 稳定枚举；
- 可选哈希链字段；
- 分页/按类型/时间过滤。

## 4. API 约定

### 4.1 实现形态

- 推荐：以 DSH Client 插件 + 受保护的 Remote 方法或 Host API 暴露工作台；沿用 DSH 的认证/信任边界。
- 不推荐：直接复用 P0 的无鉴权 `/pm/api`。P0 报告已指出该入口仅有 loopback、无生产鉴权。
- 逻辑端点以下用 REST 形式表达；如果实现为 DSH Remote，可映射为 `pm/v1/...` 命名空间方法，字段/语义不变。
- 当前没有这些 API 的实现；本文件是接口需求，不是已交付接口。

### 4.2 通用规范

- 只读 API：GET；写操作必须经过任务服务/审批，不允许工作台直接改 `status/quality` 字段。
- 分页：`limit` 默认 50、最大 200；`cursor` 使用稳定 ID/时间。
- 过滤：`project_id`、`status`、`role`、`preset`、`owner`、`from`、`to`、`has_pending`、`q`。
- 响应包络：`{ data, next_cursor, total? }`；错误：`{ code, message, details }`。
- 时间：UTC ISO 8601；UI 本地化。
- 访问：owner/项目授权；当前单用户桌面至少沿用 DSH profile/session 授权；不得开放匿名 API。
- 所有业务数据返回 task/session ID 引用，不复制模型消息/工具调用全文；执行日志通过 DSH 会话查询按引用打开。
- 版本：API V1；对象字段只读向后兼容；任何写协议变化需版本升级。

## 5. 各中心需要的 API

### 5.1 工作总览

| API/数据 | 字段 | 当前来源/状态 |
| --- | --- | --- |
| `pm/v1/overview` | 项目数、任务数、状态分布、活动 Agent 执行数、待审核数、失败任务数、待处理事项（待审批/待返工/阻塞） | 全部新建聚合；当前只有 tasks JSON；无 project/execution/delivery/approval 完整数据 |
| 统计口径 | `status` 以 TaskStore 为准；活动 Agent 以 DSH session/assignment 为准；待审核以 Verification/QualityReview 为准 | 需定义状态/时间口径 |

最小响应示例：

```json
{
  "projects": 0,
  "tasks": {"total": 0, "by_status": {}},
  "agent_executions": {"active": 0, "failed": 0},
  "quality": {"pending": 0, "failed": 0},
  "pending_actions": {"approvals": 0, "blocks": 0, "reworks": 0}
}
```

### 5.2 项目中心

| API | 用途 | 字段/关系 | 状态 |
| --- | --- | --- | --- |
| `GET pm/v1/projects` | 项目列表 | project_id、name、owner、status、task_count、updated_at | 新建；Project 数据模型也不存在 |
| `GET pm/v1/projects/{id}` | 项目详情 | 目标、成员、项目状态、任务/交付物摘要 | 新建 |
| `GET pm/v1/projects/{id}/tasks` | 项目任务 | Task 摘要/状态/负责人 | 需 Task.project_id |
| `GET pm/v1/projects/{id}/deliveries` | 项目交付物 | Delivery 摘要 | 需 Delivery |
| `GET pm/v1/projects/{id}/members` | 成员 | 当前无成员模型 | 新建/可选 |

### 5.3 任务中心

| API | 用途 | 当前来源/缺口 | 状态 |
| --- | --- | --- | --- |
| `GET pm/v1/tasks` | 任务列表（project/status/role/owner/时间/分页） | `listTasks` 只有 status 过滤 | 扩展 `store.listTasks` |
| `GET pm/v1/tasks/{id}` | 任务详情，含 subtasks/assignments/dependencies/result/verifications/reviews、当前活动委派 | `store.getTask` 字段完整但为内部嵌套格式；无 parent task/execution/delivery | 扩展输出/映射 |
| `GET pm/v1/tasks/{id}/children` | 父子任务 | 当前 `parent_task_id` 永远 null；子任务仅在 subtasks 数组 | 新建/模型扩展 |
| `GET pm/v1/tasks/{id}/executions` | 执行历史 | 当前 assignment 是部分执行记录；QA/Verifier 记录分散 | 新建 AgentExecution 视图 |
| `GET pm/v1/tasks/{id}/events` | 时间线 | `traceTask` 返回全量；无分页 | 扩展/新建分页 |
| `GET pm/v1/tasks/{id}/deliveries` | 交付物 | 当前只有 result.artifact_refs；无 Delivery | 新建 Delivery |
| `GET pm/v1/tasks/{id}/reviews` | 验证/质量审核列表 | 当前嵌套数组 | 扩展/只读视图 |

### 5.4 Agent 运行中心

| API | 数据/字段 | 当前来源 | 状态 |
| --- | --- | --- | --- |
| `GET pm/v1/executions` | 全局执行列表：task_id、role、preset、parent/child session、status、attempt、started/ended、failure | 无；需聚合 assignment/QA/verifier/DSH session | 新建 |
| `GET pm/v1/tasks/{id}/executions` | 任务内执行历史 | 同 5.3 | 新建 |
| `GET pm/v1/executions/{id}` | 单执行详情：角色/preset/session/父会话/状态/attempt/result/failure/工具调用引用 | Assignment 部分；需补 parent/session 时间/health | 新建 |
| `GET pm/v1/executions/{id}/session` | 返回 DSH session 引用/可用查询接口 | DSH session JSONL；当前无业务 API | 新建关联（不复制日志） |

真实 DSH 会话仍是执行日志权威；工作台只展示引用/摘要，详情跳转/调用 DSH session 查询。`tool_call` 记录不应复制到 TaskStore。

### 5.5 质量中心

| API | 数据/字段 | 当前来源/缺口 | 状态 |
| --- | --- | --- | --- |
| `GET pm/v1/quality/pending` | 待审核任务/交付物、criteria、是否有 verifier 结果 | 当前需从 tasks 扫描；无 Delivery/queue | 新建 |
| `GET pm/v1/tasks/{id}/verifications` | 验证记录/逐项结果/evidence/verdict | task.verifications | 扩展字段 |
| `GET pm/v1/verifications/{id}` | 单项验证详情 | store 查找 | 新建 API |
| `GET pm/v1/quality/reviews/{id}` | QA 审核详情 | task.quality_reviews | 新建 API |
| `GET pm/v1/tasks/{id}/rework` | 返工历史/失败项/复验链 | 当前只有 rework_round/rework_of；无 rework 记录 | 新建 |
| `GET pm/v1/quality/defects` | 缺陷列表/状态/责任岗位 | 当前无结构化 defects | 需 Verifier 契约扩展 |
| `GET pm/v1/approvals?task_id=&status=` | 审批列表 | 当前 task.approvals 不完整 | 扩展/新建 |

### 5.6 交付物中心（P3 可选）

- `GET pm/v1/deliveries`、`GET pm/v1/tasks/{id}/deliveries`、`GET pm/v1/deliveries/{id}`，返回 manifest、hash、版本、验收状态；文件访问可复用 DSH 工作区文件/交付物预览机制，不复制内容。

## 6. 接口清单与优先级

| 接口/能力 | 现状 | 动作 | 优先级 |
| --- | --- | --- | --- |
| 任务列表/详情/事件 | Agent 工具有；无工作台 API | 扩展 TaskStore 查询 + 新 API | P1 |
| 项目列表/详情/任务/交付物 | 无 | 新 Project 数据对象 + API | P1 |
| 执行列表/详情/会话引用 | Assignment 部分；DSH 原生会话 | 新 AgentExecution 视图/API；补 parent/session 字段 | P1 |
| 质量待审/验证/质量审核 | 任务嵌套记录 | 新 API；补 Delivery/defects/字段 | P1 |
| 审批列表/待处理 | task.approvals 仅部分；DSH 原生 | 统一记录 + API；决定流程接 DSH 或受保护接口 | P1/P3 |
| 工作台 UI | 无 | DSH Client 插件；可参考 P0 布局 | P3 |
| 概览统计 | 无 | 聚合 API（可实时计算） | P1/P3 |
| 能力/场景/本体中心 | 53 目录静态；阶段六未开始 | 后续 P4，不在首期 | P4 |

## 7. P0 历史 UI 的可复用性

- P0 `../AI产品经理岗位/p0-verification/packages/dsh-pm-ops/client.js` 已注册：
  - `sidebar.panellist` 原生入口（DSH 0.2.x）；
  - `main` 页面；
  - `shell.overlay` 兼容；
  - 任务列表、审批按钮、任务详情、审计摘要（`client.js:198-220` 及工作区面板代码）。
- 它调用的自定义 `/pm/api` 与当前 `pm-runtime` 的 task JSON/工具不同；直接复用会把两套数据模型和鉴权问题带进来。
- 结论：可作为 P3 的**UI 布局/交互参考**，不建议直接安装或改造成当前工作台；必须先有第 3–5 节的数据契约与受保护 API。

## 8. 验收标准（工作台后端）

1. 项目/任务/执行/质量/审批/交付对象的关系可稳定查询，不依赖前端拼装内部嵌套 JSON 才能理解状态；
2. `overview` 统计与 TaskStore/DSH session 数据口径一致，能解释每个数字来源；
3. 任务列表/详情支持项目、状态、岗位、时间、分页；详情能返回父子/委派/依赖/执行/交付/审核关系；
4. Agent 运行中心能按 task/role/preset/session 查执行，能跳转到 DSH 会话，不复制模型消息；
5. 质量中心能列出待审、逐项结果、缺陷、返工/复验；审批列表能追溯审批人/决定/时间；
6. 所有读写接口都有授权；不得存在匿名/任意 task 访问；
7. 前端不直接改任务状态/质量字段；写操作必须走服务端状态机并留审计；
8. 不引入新数据库/消息队列/Agent Runtime；运行数据仍由当前任务服务 + DSH 会话构成。

## 9. 结论

工作台所需的接口当前**基本是新建**，不是简单暴露已有 API：Project、AgentExecution、Delivery、缺陷和审批完整链都缺；现有 task JSON/工具可作为只读数据源，但需要扩展查询和字段。实现顺序应是先补业务对象与权限，再做只读 API，最后做 UI。历史 P0 UI 只能作为布局参考，不能作为当前接口与鉴权方案。
