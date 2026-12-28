# dsh-pm-runtime

阶段四第一个运行包：把六类智能体岗位、53 项能力、任务协议、委派、质量验证和审计事件装配到 DSH。

## 包含

| 部分 | 文件/实现 | 作用 |
| --- | --- | --- |
| 任务服务 | `lib/store.js`、`lib/plugins/task-service.js` | 任务/子任务/委派/结果/验证/质量/审批事件；业务状态机 |
| 岗位工具 | `lib/plugins/tools-orchestrator.js`、`tools-role.js`、`tools-quality.js`、`tools-verifier.js` | 按岗位暴露的任务服务工具 |
| 岗位 preset | `cordis.patch.yml` | 6 个岗位 preset + Verifier + QA reviewer 机制 preset |
| 岗位面守卫 | `task-service.js` | 以调用方会话的 `agentPreset` 校验工具名，并按 preset 覆盖 QA worker/reviewer 的工具边界 |
| 任务安全 | `runtime.js`、`state-access.js`、`task-service.js`、`store.js` | 状态/工作区隔离、状态目录路径守卫、任务归属与会话血缘校验 |
| 岗位委派 | `subagent-bridge.js`、`tools-orchestrator.js`、`store.js` | 服务端按 `target_preset` 启动子 Agent，绑定 child/parent/preset |
| QA 双身份 | `roles.js`、`tools-quality.js`、`store.js`、`cordis.patch.yml` | QA 执行者接受 Assignment；独立 QA reviewer 经 Review Handoff 审核 |
| 返工与恢复 | `store.js`、`tools-orchestrator.js`、`task-service.js` | QA FAIL 返工门槛、轮次上限、失败重试、启动失败回滚、重启恢复、取消/失败中断子会话 |
| Project 与权限 | `store.js`、`tools-orchestrator.js`、`task-service.js` | Project 对象、任务必填 project_id、成员授权、项目级读取与审计、default-project 历史迁移 |
| 审批与交付 | `store.js`、`tools-orchestrator.js` | 统一 approval_id/outcome、条件/取消/失败/成员授权记录、交付 manifest 与产物复制 |
| 审计 | `store.js`、`task-service.js` | 事件 sha256 哈希链、权限拒绝审计、任务/项目审计查询 |
| 会话血缘 | `helper.js` | 从 DSH session registry 计算祖先会话；任务服务按 root session 校验访问 |
| 能力目录 | `lib/capabilities.js` | 从岗位能力目录生成的 53 项能力及其岗位归属 |

## 安装到独立 profile

本机已于 2026-12-17 创建 `~/.dsh/profiles/pm-system` 并安装本包；以下命令用于重建。

需要 DSH Desktop 0.2.1-rc.5（或兼容版本）。重建方式：

```sh
dsh --profile pm-system --from-default-profile web --dump-config >/dev/null
dsh plugin --profile pm-system add link:/Users/memery/Desktop/九典/2-项目/07-FDE/产品经理本体/packages/pm-runtime
```

然后把 profile 默认 preset 设为岗位统筹，并使用现有 DeepSeek 账号模型：

```yaml
# ~/.dsh/profiles/pm-system/cordis.patch.yml
- id: agent-preset-registry
  config:
    default: pm-orchestrator
- id: agent-default-model
  config:
    provider: deepseek-account
    model: deepseek-flash
    reasoningEffort: high
```

如果使用不同模型提供方，只替换模型配置，不改变岗位 preset 和任务服务。

创建运行根目录：

```sh
mkdir -p "$DSH_HOME/pm-runtime"
```

运行 `dsh --profile pm-system` 启动 Web 界面；在 `~/.dsh/pm-runtime` 工作区新建会话，新会话默认使用 `pm-orchestrator`。一个岗位统筹会话只承载一个主任务，请为每个新主任务新建会话。

## 运行数据

默认工作区：`$DSH_HOME/pm-runtime`（`PM_RUNTIME_DIR` 覆盖）；默认状态根：`$DSH_HOME/pm-runtime-state`（`PM_STATE_DIR` 覆盖）。两者必须是独立目录，状态根不能位于 Agent 工作区内。

```text
$DSH_HOME/pm-runtime-state/   任务状态（只由任务服务读写）
  tasks/<task_id>.json        任务/子任务/委派/结果/质量/审批/交付记录
  projects/<project_id>.json  Project 对象、owner/members、项目审批
  events.ndjson               全局业务事件流（含 prev_hash/hash）

$DSH_HOME/pm-runtime/          Agent 可见工作区
  tasks/<task_id>/work/        任务工作区
    assignments/<id>/          岗位输出目录
  tasks/<task_id>/delivery/    最终交付目录
    manifest.json              交付清单（产物、hash、验证/质量/审批关联）
    artifacts/<assignment_id>/ 最终交付产物副本
```

DSH 会话日志仍由 DSH 写入 `$DSH_HOME/sessions`，任务服务只保存会话引用、不重复保存消息。执行链路由任务事件流 + DSH 会话日志 + 产物哈希 + 审批记录组成。

## 任务安全（P0-A）

- 业务状态只由 `TaskStore` 写入；DSH session 状态是执行证据，不回写为 `task.status`。
- 状态根外置；文件工具、搜索工具和 `bash`/`working_directory`/`present` 的直接状态路径访问由 Host 路径守卫拒绝；状态根位于工作区内时启动失败。
- 主任务必须由顶层 `pm-orchestrator` 会话创建；`pt_task_*` 只接受该任务 root session（或其余岗位的祖先会话）。
- QA/Verifier/专业岗位通过 DSH session registry 的祖先关系访问任务；顶层 QA/Verifier 或别的 root 下的子会话不能读取或操作该任务。
- P0-B 已实现服务端 preset 绑定、父子会话校验、QA 执行/审核双身份、执行参与记录和 Review Handoff。
- P0-C 已实现 QA FAIL 后强制返工、返工轮次上限、返工失败可重试、启动失败回滚、任务服务启动恢复和取消/失败时子会话中断。
- P1 已实现 Project 正式契约、project_id 必填、项目成员授权与跨项目隔离、default-project 历史迁移、统一审批记录、交付 manifest、事件哈希链和权限拒绝审计。

## 工具协议

岗位统筹：

- `pt_capability_list`：查看 53 项能力和岗位归属。
- `pt_scenario_plan`：按中文目标只读识别岗位调研应用、字段变更、效果复盘、组合目标或需澄清；复用现有能力 ID 输出场景、业务对象、岗位、能力、依赖、交付、验收，以及可直接调用的 `pt_task_create`/`pt_task_analyze`/`pt_task_plan` 计划（创建参数含 `require_business_acceptance=true`）。按分句处理否定与仅限，只提到背景应用不派开发；未明确开发意图的调研把实施范围列为待确认。目标不明确或要求冲突时不生成计划；仅引用同项目已完成任务的交付证据 ID 与来源。
- `pt_project_list/get/create`：选择或创建项目；`pt_project_add_member` 授权项目成员（需用户审批）。
- `pt_task_create`（必须传 `project_id`）→ `pt_task_analyze` → `pt_task_plan` → `pt_task_dispatch`（服务端启动并绑定目标岗位子 Agent）
- `pt_task_submit_verification` → 服务端启动并绑定 `pm-quality-reviewer`，返回 Review Handoff。
- `pt_task_complete`（条件通过或业务验收触发用户审批）、`pt_task_cancel`（用户审批）、`pt_task_fail`（用户审批，标记 FAILED）、`pt_task_get/list/trace`（列表可按 project_id 过滤）、`pt_delivery_get`、`pt_audit_get`、`pt_approval_request`。

专业岗位：

- `pt_assignment_get` → `pt_assignment_accept` → `pt_assignment_submit`
- `pt_assignment_block` / `pt_assignment_ask`

项目与质量执行岗位（`pm-quality`）：

- 接受 `pt_assignment_*` 委派；不承担最终审核，不创建 Verifier。

项目与质量审核岗位（`pm-quality-reviewer`）：

- `pt_quality_get`（带 `review_handoff_id` 绑定当前审核身份）→ 组织 Verifier → `pt_quality_review_submit`（带 handoff）。
- `pt_task_get/list/trace`；不执行被审核任务、不能写入交付物。

独立 Verifier：

- `pt_verification_get` → `pt_verification_submit`
- `pt_task_get/trace`（只读）

岗位统筹不再持有通用 `subagent`：`pt_task_dispatch` 由服务端按 `target_preset` 启动子 Agent，`pt_task_submit_verification` 由服务端启动 QA reviewer。QA reviewer 通过固定默认的 `pm-verifier` 子 Agent 工具组织独立验证。执行参与记录在 `task.participants`，最终 QA 审核必须由不同 preset/session 且持有当前 Review Handoff 的 reviewer 完成。

REWORK 流程：QA FAIL 后任务设置 `rework_required`，必须重新 dispatch 并提交**新返工结果**后才能再次 submit verification；返工委派继承任务级验收标准并携带上一轮失败项。返工 Assignment `FAILED` 后可再次派发。达到最大返工轮次后设置 `requires_human`，停止自动 dispatch/验证；用户审批后可 `pt_task_fail` 或 `pt_task_cancel`。

## 场景计划

`pt_scenario_plan` 是岗位统筹的只读工具。它按中文目标识别岗位调研应用、字段变更、效果复盘或组合目标；否定和仅限按分句处理，只提到背景调研应用不会触发开发，未明确开发意图的调研会保留调研步骤并把实施范围列待确认（`implementation_scope.status=pending_confirmation`，推迟开发与上线步骤）。目标不明确或要求冲突时返回 `needs_clarification=true`、`clarification_reason` 和澄清问题，`plan=null`，不强行生成。其他明确任务不套用场景计划，沿用通用规划流程。结果包含 `scenario`/`scenario_id`、`business_objects`、`roles`、`capabilities`、`dependencies`、`deliverables`、`acceptance_criteria`、`evidence_refs`、`implementation_scope`，以及 `plan.pt_task_create`、`plan.pt_task_analyze`、`plan.pt_task_plan` 三组调用参数；创建参数含 `require_business_acceptance=true`。后两步的 `task_id` 使用 `pt_task_create` 的返回值填入。

计划中的能力 ID 均来自现有能力目录。`evidence_refs` 仅引用当前授权项目下已完成任务的交付产物，包含证据 ID、来源路径、任务 ID 与交付 ID；其他项目和未完成任务不会进入结果。工具的 project 访问复用任务服务的授权查询。

## 已验证

```sh
node --test test/*.test.mjs
```

当前 41 个测试通过：状态目录路径守卫、任务完整生命周期、角色授权与能力归属、验证失败返工、条件通过/取消授权、条件拒绝审批、任务状态/工作区分离与归属隔离、子 Agent/preset/父子绑定、QA 执行接单与参与记录、执行者伪装审核拒绝、QA FAIL 后禁止绕过返工、返工失败重派、最大返工轮次人工决定、子 Agent/reviewer 启动失败回滚、重启恢复、Project 契约与跨项目隔离、default-project 迁移、Delivery manifest、审计哈希链、Verifier 负向边界、工具层完整协议（含取消中断子会话）、工具注册与岗位面一致、宿主守卫（岗位工具面、QA 双身份与状态路径）拒绝越权、场景计划（中文目标识别、原句与语序变体、裸调研澄清、分句否定与仅限、背景应用与实施范围待确认、真实 TaskStore 计划、同项目交付证据、跨项目隔离、组合目标、冲突与需澄清、五次岗位交接回放）。

另外，在临时 DSH profile 中通过 `/api/session/create` 创建过全部 7 个 preset 的会话，均成功挂载；期间发现并修正了 `dsh-tool-workspace-dependencies` 缺少 `source` 配置的问题。

P0-A 实施后，`pm-system` profile 已重新组合并启动成功。P0-A 单元/集成测试证据见[P0-A 验证记录](../../docs/04-技术系统/evidence/阶段四-P0-A-任务安全与状态控制-2026-12-18.md)。

P0-B 已通过真实 DSH 运行：`pm-orchestrator` 通过服务端 bridge 启动 `pm-product-manager` 并以任务服务回传结果；另一次运行由 `pm-quality` 执行岗位接单，再由新的 `pm-quality-reviewer` 会话经 Review Handoff 组织 `pm-verifier` 审核。相关 session/preset/parent/任务记录见[P0-B 验证记录](../../docs/04-技术系统/evidence/阶段四-P0-B-岗位委派与交接-2026-12-18.md)。

P0-C 已通过真实 DSH 运行：`T-20261218-8902cdce` 首轮 QA/Verifier 判 FAIL，任务进入 REWORK；新的 PM 子会话在返工委派中携带失败上下文并重新提交；第二轮 QA/Verifier 判 PASS，`residual_issues=[]`。另一次真实调用确认 QA FAIL 后不返工直接 submit verification 被拒。见[P0-C 验证记录](../../docs/04-技术系统/evidence/阶段四-P0-C-返工与异常恢复-2026-12-18.md)。

P1 已通过真实 DSH 运行：Project `P-20261218-729fc15c` 下创建任务 `T-20261218-77d3d8df`，QA/Verifier PASS 后完成，生成 Delivery `DL-20261218-ef2dcff7`（manifest + artifacts 副本）；审计事件链 valid、跨项目读取全部被拒并写入 permission.denied。见[P1 验证记录](../../docs/04-技术系统/evidence/阶段四-P1-Verifier-审批-审计-交付-2026-12-18.md)。

最小真实模型验证（2026-12-17）也已通过：真实 `pm-system` profile 的 `pm-orchestrator` 在 `deepseek-account / deepseek-flash` 下调用 `pt_capability_list`，工具返回 53 项能力、`isError: false`，模型最终回答“能力数：53”，本轮未创建任务。完整记录见[验证记录](../../docs/04-技术系统/evidence/阶段四-最小真实模型验证-2026-12-17.md)。

## 已知边界

- 任务状态存储采用独立状态根下的 JSON/JSONL 文件，未改用 DSH `storageDomain`；单元测试和重启持久化已验证，`storageDomain` 适配留在后续。
- 岗位写入目录由任务协议约定和产物校验约束；角色 preset 的工具可见性/守卫和 DSH 沙箱是主要边界，尚未实现“按岗位写路径”的硬隔离。
- Host 路径守卫对 `bash` 使用直接命令字符串检查；通过 shell 变量/拼接通配等手段的绕过不在 P0-A 的保证范围内，后续需要 OS 级读取隔离或更窄的 Shell 策略。
- 岗位业务 Skill 尚未单独落盘；当前岗位协议和职责在 persona 中。后续可把岗位运行说明、模板和质量检查方法迁入 Skill 文件。
- QA/Verifier 已装配 `workflow` 工具，但未提供固定的 Workflow 脚本；由角色在需要时生成检查脚本。
- 未接入业务知识库/RAG、本体和工作台；这些属于后续阶段。
- P1 已覆盖 Project、审批记录、交付 manifest、事件哈希链和权限审计；P3 最小工作台已作为独立包 `packages/pm-workbench` 安装到 `desktop` profile，支持项目/任务查看、交付预览、PASS 完成和条件通过接受/拒绝，完整工作台仍待扩展。
- 已通过真实模型验证主任务委派、QA 审核、FAIL→REWORK→PASS、项目归属、交付和审计查询；真实 DSH 用户审批和项目成员授权需交互式 answerer，由隔离测试覆盖。
- `load_workspace_dependencies` 的 `source` 指向本机 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime`；应用迁移后需更新。

## 人工业务验收

创建任务时将 `require_business_acceptance` 设为布尔值 `true`，用于需要业务负责人确认的交付。未设置的历史任务沿用原有规则。技术审核 PASS 后任务仍为 VERIFYING，等待在工作台决定或通过统筹的完成工具请求审批。条件通过仍须确认遗留项。拒绝会触发返工，新的审核需要新的决定。业务验收不授权发布。

工作台的接受和拒绝请求必须带上用户看到的 `quality_review_id`。调用 TaskStore.completeTask 的集成方也须在第三个参数传递该字段。旧页面需刷新，缺失或过期时重新查看当前审核再作决定。升级时须同步更新运行包和工作台，不能只回滚运行包，否则旧逻辑会忽略业务验收要求。回滚前暂停相关任务，保留状态和审计记录。
