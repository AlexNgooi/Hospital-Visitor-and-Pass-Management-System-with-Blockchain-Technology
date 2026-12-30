# HSAAS 当前规划

2026-12-30 main 同步范围包括独立实体 Pass token、完整历史、仅本地 System Audit、Pass settings 精简、职员卡号展示和马来西亚电话号码输入。当前本机状态见 [10](10_BASELINE_REVIEW.md)，部署与手测见 [Pass token 指南](../Implementation/docs/runbooks/MANUAL_PASS_TOKENS.md)。

2026-12-09 main 同步范围：用户明确要求本机与 GitHub main 同步，来源 `codex/pass-details-cleanup` 至 `072559b`，同时包含 Recent events 摘要/Open Audit 与隐藏 Enrollment method、Data source。实际应用继续使用已启动的 worktree 和原 runtime-root，不因 Git 发布重启或迁移。下文未 merge/push 表述保留原交付阶段含义，准确运行及未验收范围见 [10](10_BASELINE_REVIEW.md)。

2026-12-09 `codex/pass-details-cleanup` 已启动：Pass details 隐藏 Enrollment method、Data source，仅保留业务信息，数据库及 API 不变；Recent events 保留。必要检查、完整备份与无迁移启动就绪已核对，未 merge main/push。准确状态见 [10](10_BASELINE_REVIEW.md)。

2026-12-08 `codex/pass-recent-events` 已启动：Pass 详情仅展示每类最近一次 Issued、Returned、Registered，完整记录通过 Open Audit 查看。完整应用备份、必要构建/静态检查和无迁移启动就绪已核对，患者数据库/Sui worker 配置继续沿用。业务手测 NOT_RUN；未 merge main/push。准确状态见 [10](10_BASELINE_REVIEW.md)。

2026-12-08 main 同步范围：用户明确要求将患者数据库接入同步到本机与 GitHub main，来源 `codex/patient-dataset-integration` 至 `73f1b9f`。范围包括只读患者 View 接入、普通 MRN 规则、导入/权限模板和运行交接；实际应用继续使用已启动的 worktree 与原 runtime-root，不因 Git 同步重启。下文未 merge/push 的表述保留原交付阶段含义，准确运行与未验收范围见 [10](10_BASELINE_REVIEW.md)。

2026-12-08 `codex/patient-dataset-integration` 已启动：Penjaga MRN 读取独立患者 View 和受限只读账号，保留最新 main 界面。用户完成患者资料导入、账号、三个 Ward 和私有密码配置后，完整应用备份与无迁移启动就绪已核对。业务手测仍由用户执行，未 merge main/push。准确状态见 [10](10_BASELINE_REVIEW.md)，测试入口见 [患者数据库](../Implementation/docs/runbooks/MANUAL_PATIENT_DATABASE.md)。

2026-12-07 本轮 main 发布范围：无 Email 临时密码与首次个人改密、Edit modal 内重设、24小时有效期、账号错误 toast。用户明确要求同步本机和 GitHub main，来源 `codex/account-errors-toast` 至 `66bd4e2`；以下未merge/push描述保留当时交付阶段含义。已运行的 worktree 不因 Git 发布重启。准确发布/运行与未验收范围见 [10](10_BASELINE_REVIEW.md)。

2026-12-07 `codex/account-errors-toast` 已启动：账号创建/编辑/重设错误使用共享 toast，管理员密码错误保留字段关联和回焦点；24小时临时密码不变。main 未修改/合并/推送。准确运行和未验收范围见 [10](10_BASELINE_REVIEW.md)。

2026-12-07 临时密码有效期已按用户要求改为24小时，`codex/temporary-password-24h` 已启动，未merge main/push。准确运行、备份及检查范围见 [10](10_BASELINE_REVIEW.md) 和当前 native runbook。

2026-12-07 隔离分支 `codex/temporary-password-setup` 已实现并启动：无 Email 的临时密码、首次强制个人改密及 Edit modal 内重设；main 未合并/推送。当前运行和检查见 [10](10_BASELINE_REVIEW.md)，用户手测见 [密码流程](../Implementation/docs/runbooks/MANUAL_PASSWORDS.md)。

2026-12-07 本轮 main 发布：配对 Sui worker 与 proof 自动刷新、Destination 自动审计、同次多 pass 共用期限及减号移除、同步密码眼睛图标、Visitor Lokasi 下拉选择。用户要求本机及 GitHub main 同步；已运行版本继续由现有 worktree 提供，不因 Git 发布重复重启。准确发布/运行与未验收范围见 [10](10_BASELINE_REVIEW.md)。

2026-12-07 当前范围：WhatsApp notification 已从 main 撤下，完整实现与免费预设测试保存在 [独立分支](https://github.com/AlexNgooi/Hospital-Visitor-and-Pass-Management-System-with-Blockchain-Technology/tree/codex/whatsapp-notification-archive)；本机使用、Overview 单列图表及固定顶栏、账号/登记/发还/审计和 Sui Testnet 功能继续保留。V14 仅为已应用迁移历史，不提供发送能力。准确发布与运行状态见 [10](10_BASELINE_REVIEW.md)。

更新：2026-11-17。这里只维护当前有效规范；已替代的模块聊天记录、旧图、原型资产和生成脚本已删除，历史版本可从 Git 查询。应用验收记录保存在 Implementation/docs/evidence/，不作为当前启动命令。

| 需要做什么 | 入口 |
|---|---|
| 当前优先级、开发和交接方式 | [01 开发计划](01_DEVELOPMENT_PLAN.md) |
| 组件、安全、动态 QR 和后续外部集成 | [02 技术架构](02_TECHNICAL_ARCHITECTURE.md) |
| 四类表单、手动 pass、验收与业务来源 | [03 需求与验收](03_REQUIREMENTS_AND_TEST_PLAN.md) |
| 数据、事务、API 与兼容规则 | [04 数据/API](04_DATA_MODEL_AND_API_PLAN.md) |
| 风险与未决前提 | [05 风险](05_RISK_REGISTER.md) / [10 当前状态](10_BASELINE_REVIEW.md) |
| 代码位置与修改影响 | [09 目录](09_FOLDER_STRUCTURE.md) / [PROJECT_MAP](PROJECT_MAP.md) |
| 本机环境、启动与测试 | [11 环境](11_ENVIRONMENT_AND_MANUAL_INITIALIZATION.md) |
| 后续连接 Sui Testnet | [Sui 本机接入计划](SUI_TESTNET.md) |
| 直接运行最新版 | [本机运行指南](../Implementation/docs/runbooks/MANUAL_NATIVE.md) |

Current main retains Sui Testnet proofs and removes the WhatsApp runtime integration. Git publication does not switch a running application; actual runtime readiness and remaining user acceptance belong to planning/10 and the current native runbook.

M00–M07 与 R01–R03 已在本机 main 合并；2026-11-10用户明确要求合并并推送main，本轮最新UI、并行页面、Copy link、本机启动和planning清理一并纳入main。源码更新不会自动替换运行版。构建成功不等于已迁移数据库或通过用户手测。准确状态只在 [10](10_BASELINE_REVIEW.md) 维护。

2026-11-16 用户明确要求 GitHub 与本机 main 同步，本次发布纳入 `codex/visitor-review-issue-dashboard` 至 `1866a6c`：Overview/审核发卡、归还与历史导出、No pass、staff 面包屑和库存命名。已有 9 张库存的改名是先前明确请求的独立本机数据维护，不会随 Git 推送复制或自动重跑。

文档检查：`python planning/verify_planning.py`，只检查规划引用和必备入口，不启动应用或数据库。

2026-11-17 用户明确要求本机 main 与 GitHub main 同步。本次发布来源为 `codex/admin-management-redesign` 至 `0718687`：Admin 五项管理、紧凑布局/modal、staff 初始密码邮件框架、V10/V11、Ward/Other 与 Executive 床号、不绑定地点的实体 pass、visitor activities 与分类 CSV、native 备份修复。发布范围与验收边界见 [10](10_BASELINE_REVIEW.md)；Git 同步不重新执行迁移或切换运行进程。
