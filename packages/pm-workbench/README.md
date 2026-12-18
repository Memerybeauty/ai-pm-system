# dsh-pm-workbench

产品经理岗位的**最小工作台页面**，作为 DSH Desktop/Web 客户端插件和本机任务服务查询/操作桥接。

## 页面能做什么

- 查看 `$DSH_HOME/pm-runtime-state` 中的项目与任务；
- 按项目筛选任务；
- 查看任务目标、验收标准、岗位执行、结果、质量审核和独立 Verifier 结果；
- 查看交付清单、产物哈希，并预览文本/图片产物；
- 查看审批记录和任务事件审计链；
- 对质量审核 `PASS` 的任务执行“完成并生成交付”；
- 对 `CONDITIONAL` 任务执行“接受条件通过”或“拒绝并返工”；
- 所有人工决定带 `workbench` 来源，不冒充 Agent 自主调用。

## 实现形态

- Host half：`index.js`，注册 `/api/pm-workbench/*` 的精确 Fetch 路由，使用 DSH 浏览器 Cookie/Origin 认证；
- Client half：`client.js`，注册 `sidebar.panellist`（工作台入口）和 `main`（工作台页面）；
- 数据源：`dsh-pm-runtime/lib/store.js` 的 `operatorSnapshot` / `operatorTask` 与现有任务服务；
- 只读查询与用户动作分离：查看是 GET；完成任务/条件审批是用户从页面触发的 POST；
- Agent 执行仍通过岗位统筹会话；本页不创建新会话、不自动启动岗位任务。

## 本地验证

```sh
node --test packages/pm-workbench/test/workbench.test.mjs
```

当前工作台 Host 逻辑测试 3 项通过；运行时还通过 `cordis_inspect_query` / 当前 DSH 页面检查 slot 注册。页面视觉需在桌面页面中确认。

## 安装

由当前 DSH profile 的 Plugin Manager 安装本 bundle；Host 相对引用同一仓库的 `packages/pm-runtime/lib/store.js`。本安装针对当前桌面工作台评估，不改变 `pm-runtime` 的任务服务、preset 或状态根。
