# dsh-pm-workbench

产品经理岗位的**最小工作台页面**，作为 DSH Desktop/Web 客户端插件和本机任务服务查询/操作桥接。

## 页面能做什么

- 工作台式顶栏、统计卡片、项目导航和任务列表；
- 按项目筛选任务，并支持搜索标题/目标/项目；
- 查看任务目标、验收标准、岗位执行、结果、质量审核和独立 Verifier 结果；
- 通过标签页查看概览、执行、质量、交付、审批、审计；
- 查看交付清单、产物哈希，并用弹窗预览文本/图片产物；
- 对质量审核 `PASS` 的任务执行“完成并生成交付”；
- 对 `CONDITIONAL` 任务执行“接受条件通过”或“拒绝并返工”；
- 操作确认和产物预览使用带 Escape/焦点循环处理的原生 React 弹窗；
- 所有人工决定带 `workbench` 来源，不冒充 Agent 自主调用。

## 视觉与版式

采用开源 admin dashboard 的信息架构重做：

- [shadcn/ui Dashboard](https://ui.shadcn.com/blocks/dashboard)（MIT）的现代 dashboard 版式：侧边项目导航、统计卡片、任务列表、详情标签页、Dialog 操作；
- [Tabler](https://tabler.io/)（MIT）的 admin UI 信息密度与分区方式参考；
- 参考 [shadcn-dashboard-landing-template](https://github.com/shadcnstore/shadcn-dashboard-landing-template)（MIT）的侧边栏/头部/内容区结构。

没有直接引入 Next.js、Tailwind 或 Bootstrap 运行链；页面继续使用 DSH React 模块、`ctx.slots`、`ctx.locale` 和 `--dsw-alias-*` 主题 token，避免与宿主 UI 冲突。

## 实现形态

- Host half：`index.js`，注册 `/api/pm-workbench/*` 的精确 Fetch 路由，使用 DSH 浏览器 Cookie/Origin 认证；
- Client half：`client.js`，注册 `sidebar.panellist`（工作台入口）和 `main`（工作台页面）；
- 数据源：`dsh-pm-runtime/lib/store.js` 的 `operatorSnapshot` / `operatorTask` 与现有任务服务；
- 只读查询与用户动作分离：查看是 GET；完成任务/条件审批是用户从页面触发的 POST；
- Agent 执行仍通过岗位统筹会话；本页不创建新会话、不自动启动岗位任务。

## 本地验证

```sh
node --test packages/pm-workbench/test/*.test.mjs
```

2026-12-28 以隔离样本验证 DSH Desktop 0.2.1-rc.5 的 pm-system Web 客户端，工作台等待主面板和侧栏插槽声明后挂载。技术回放 T-20261228-1887e3f4 从待业务验收进入完成，交付 DL-20261228-3fda45d1 引用审核 Q-20261228-390f2f6a，预览 result.md 正常。样本不计业务效果。

## 安装

先按运行包说明建立 pm-system，在仓库根目录使用 Desktop 配套 CLI 执行下列命令。两个链接包须来自同一工作树。

```sh
dsh plugin --profile pm-system add --offline "link:$PWD/packages/pm-workbench"
dsh --profile pm-system --host 127.0.0.1
```

## 人工验收操作

带有“待业务验收”的任务需检查验收条件、结果引用和质量结论，再选择通过或退回，并记录理由。最终交付预览在生成交付清单后提供。若页面提示审核已变化，请刷新并重新核对当前版本。条件通过的任务要另行核实遗留项。操作不会部署或对外发布。

对不超过 2 MiB 的可预览文本或图片，服务端使用交付记录的 SHA-256 核对原始内容。无摘要历史记录仍可查看，无法证明内容未变。缺少摘要与显式无效摘要的处理不同，后者会拒绝预览。
