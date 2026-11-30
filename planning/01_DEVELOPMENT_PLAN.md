# 当前开发与交接计划

更新：2026-11-10。日期和历史模块编号不自动启动工作；交付状态见 [10](10_BASELINE_REVIEW.md)。

## 当前优先级

1. 完善 UI 与本机使用体验：多页面同时打开审核/QR、按需导航、Copy link、四类表单和发还操作反馈。
2. 用户使用 [本机指南](../Implementation/docs/runbooks/MANUAL_NATIVE.md) 启动最新独立分支，并按 [R01–R03 清单](../Implementation/docs/runbooks/MANUAL_R01_R03.md) 检查。发现的问题在当前授权范围内修复。
3. 用户决定审核及合并 main、应用升级和迁移时机；助手不自动替换运行版或升级旧库。

## 已有范围与后续边界

| 能力 | 当前策略 |
|---|---|
| 登录/角色、动态登记入口、四类表单、审核 | 本机前后端/MySQL；当前源码已实现，手测状态单列 |
| 库存、单/多 pass、部分归还、可选期限、报表 | 手动办理，不以 reader/scan job 为前置 |
| MRN | MOCK/SYNTHETIC，命中不替代职员人工核实；live 医院接口待批准 |
| 通知 | 默认 disabled；2026-11-30 独立 WhatsApp 分支实现每 assignment 组合详情、durable jobs、Twilio/本机 worker、签名回调及 UNKNOWN 恢复；V14/真实投递 NOT_RUN，见 MANUAL_WHATSAPP |
| Sui | 本分支已实现本机 worker/CLI + 远程 Testnet，默认 disabled、未发布，见 [接入计划](SUI_TESTNET.md) |
| 实体读卡器 | 已退出当前办理流程；已有历史证据兼容读取，不重新启动旧 reader 模块 |
| 云端托管 | 非当前运行前置，另有需要时再选择和验证 |

## 工作规则

- 用户提出具体修改即授权该范围直接实现，不重复询问普通步骤。
- 不自动创建或启动其他聊天/模块、推送、部署、合并 main 或执行数据库迁移。
- 代码放在隔离分支/worktree；修改共享契约时同步前后端、注释与文档。手写代码说明职责和关键边界，使用英文注释。
- 助手只做必要源码、语法、类型、lint 和构建检查；业务、浏览器与数据库验收按既有用户手测安排，不自行执行。
- 交接给出变更、版本、实际检查、NOT_RUN 项与运行入口。可用 [_templates/module-handoff.md](_templates/module-handoff.md)。
