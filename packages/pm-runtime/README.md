# dsh-pm-runtime

阶段四第一个运行包：把六类智能体岗位、53 项能力、任务协议、委派、质量验证和审计事件装配到 DSH。

## 包含

| 部分 | 文件/实现 | 作用 |
| --- | --- | --- |
| 任务服务 | `lib/store.js`、`lib/plugins/task-service.js` | 任务/子任务/委派/结果/验证/质量/审批事件；业务状态机 |
| 岗位工具 | `lib/plugins/tools-orchestrator.js`、`tools-role.js`、`tools-quality.js`、`tools-verifier.js` | 按岗位暴露的任务服务工具 |
| 岗位 preset | `cordis.patch.yml` | 6 个岗位 preset + 1 个独立 Verifier 机制 preset |
| 岗位面守卫 | `task-service.js` | 以调用方会话的 `agentPreset` 校验工具名，拒绝越权工具 |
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

默认运行根：`$DSH_HOME/pm-runtime`，可用环境变量 `PM_RUNTIME_DIR` 覆盖。

```text
$DSH_HOME/pm-runtime/
  tasks/<task_id>.json      任务/子任务/委派/结果/质量记录
  events.ndjson             全局业务事件流
  tasks/<task_id>/work/     任务工作区
    assignments/<id>/       岗位输出目录
  tasks/<task_id>/delivery/ 最终交付目录（保留给后续工作台/交付流程）
```

DSH 会话日志仍由 DSH 写入 `$DSH_HOME/sessions`，任务服务只保存会话引用、不重复保存消息。执行链路由任务事件流 + DSH 会话日志 + 产物哈希 + 审批记录组成。

## 工具协议

岗位统筹：

- `pt_capability_list`：查看 53 项能力和岗位归属。
- `pt_task_create` → `pt_task_analyze` → `pt_task_plan` → `pt_task_dispatch`
- `pt_task_submit_verification` → 创建 `pm-quality` 子 Agent。
- `pt_task_complete`（条件通过触发用户审批）、`pt_task_cancel`（用户审批）、`pt_task_get/list/trace`、`pt_approval_request`。

专业岗位：

- `pt_assignment_get` → `pt_assignment_accept` → `pt_assignment_submit`
- `pt_assignment_block` / `pt_assignment_ask`

项目与质量：

- `pt_quality_get` → 组织 Verifier → `pt_quality_review_submit`
- `pt_task_get/list/trace`

独立 Verifier：

- `pt_verification_get` → `pt_verification_submit`
- `pt_task_get/trace`（只读）

岗位统筹通过 DSH `subagent` 创建子 Agent：`agent_preset` 使用派发返回的 `target_preset`，`cwd` 使用返回的 `workspace`，`prompt` 使用 `suggested_prompt`。项目与质量通过同一工具默认创建 `pm-verifier`。专业岗位不装配子 Agent 工具。

## 已验证

```sh
node --test test/*.test.mjs
```

当前 7 个测试通过：任务完整生命周期、角色授权与能力归属、验证失败返工、条件通过/取消授权、工具层完整协议、工具注册与岗位面一致、宿主守卫拒绝越权工具。

另外，在临时 DSH profile 中通过 `/api/session/create` 创建过全部 7 个 preset 的会话，均成功挂载；期间发现并修正了 `dsh-tool-workspace-dependencies` 缺少 `source` 配置的问题。

最小真实模型验证（2026-12-17）也已通过：真实 `pm-system` profile 的 `pm-orchestrator` 在 `deepseek-account / deepseek-flash` 下调用 `pt_capability_list`，工具返回 53 项能力、`isError: false`，模型最终回答“能力数：53”，本轮未创建任务。完整记录见[验证记录](../../docs/04-技术系统/evidence/阶段四-最小真实模型验证-2026-12-17.md)。

## 已知边界

- 任务存储采用运行根下的 JSON/JSONL 文件，未改用 DSH `storageDomain`；单元测试和重启持久化已验证，`storageDomain` 适配留在后续。
- 岗位写入目录由任务协议约定和产物校验约束；角色 preset 的工具可见性/守卫和 DSH 沙箱是主要边界，尚未实现“按岗位写路径”的硬隔离。
- 岗位业务 Skill 尚未单独落盘；当前岗位协议和职责在 persona 中。后续可把岗位运行说明、模板和质量检查方法迁入 Skill 文件。
- QA/Verifier 已装配 `workflow` 工具，但未提供固定的 Workflow 脚本；由角色在需要时生成检查脚本。
- 未接入业务知识库/RAG、本体和工作台；这些属于后续阶段。
- 已通过最小真实模型验证（单工具调用），但未以真实模型运行完整主任务；完整任务中的子 Agent 委派、QA/Verifier、用户接受/条件通过审批尚未实测。
- `load_workspace_dependencies` 的 `source` 指向本机 `/Applications/DeepSeek Harness.app/Contents/Resources/runtime/primary-runtime`；应用迁移后需更新。
