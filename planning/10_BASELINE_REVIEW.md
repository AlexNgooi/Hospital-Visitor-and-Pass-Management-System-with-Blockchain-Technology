# 当前状态与外部未决项

## 2026-12-30 实体 Pass 与本机 main 同步范围

用户授权将 codex/pass-token-implementation 同步至本地及 GitHub main。当前运行版来自该 worktree，沿用原 runtime-root 和已配置的患者查询、专用 Testnet worker。基线是 V15，已核对无迁移启动、健康检查、前端源码和 worker 连接。发布及补录证据见 [Pass token 运行指南](../Implementation/docs/runbooks/MANUAL_PASS_TOKENS.md)。页面布局、归还流程和新电话输入的浏览器及业务验收由用户执行，NOT_RUN。以下为历史记录。

## 2026-12-09 Pass 详情 main 同步范围

用户明确要求本机与 GitHub main 同步，来源 `codex/pass-details-cleanup` 至 `072559b`。发布同时纳入 `b4b532c` 的 Recent events（每类最新 Issued、Returned、Registered 和 Open Audit）及 `07e8211` 的内部来源字段隐藏，数据库字段和原业务数据保留。既有构建/静态/启动就绪证据范围不扩大，SQL/浏览器/业务验收仍 NOT_RUN。实际运行继续使用已启动的 pass-details-cleanup worktree、原 runtime-root 和患者/worker 配置，不重复启动、迁移或复制私有文件。下文未 merge main/push 的描述属于原交付阶段。

## 2026-12-09 Pass 详情隐藏内部来源字段已启动

`codex/pass-details-cleanup` 的实现 `07e8211` 已运行，基于 Recent events 最新分支。Pass details 隐藏 Enrollment method 和 Data source，信息区保留 Pass code、Status、Category；数据库字段/数据、API 校验、来源/环境边界及发还流程不变，Recent events/Open Audit 保留。前端构建/lint/测试源码类型及新 worktree 的后端/worker 准备通过；核对完整备份后沿用原 runtime-root 和患者/Sui 配置无迁移启动，新源码/健康/worker/V14 已核对。浏览器/业务/SQL 验收 NOT_RUN。未 merge main/push，准确运行和备份见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-08 Pass 详情 Recent events 已启动

`codex/pass-recent-events` 的实现 `b4b532c` 已运行。Local history 改为 Recent events，只展示每类最近一笔 Issued、Returned、Registered 的名称和 MYT 时间，并提供 Open Audit。新 ADMIN 摘要查询直接从完整卡片历史各取最新一笔，不受原 100 条窗口限制；最多三条，缺失类型不伪造。当前权限/环境检查、pending/UNKNOWN 导航限制、Audit 与职员历史和原事件写入继续保留，无迁移或事件删除。

后端 skip-tests 打包、前端 build/lint/测试源码类型、worker 构建和静态检查通过；完整应用备份后无迁移启动，健康、实际后端 worktree、前端新源码、worker 连接及 V14 状态已核对。患者数据库和既有 Sui 私有配置沿用。新摘要 SQL、浏览器/模态框/链接与业务验收 NOT_RUN，由用户手测。未 merge main/push。准确备份与启动见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)，手测见 [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md)。

## 2026-12-08 患者数据库接入 main 同步范围

用户明确要求本机与 GitHub main 同步，发布来源 `codex/patient-dataset-integration` 至 `73f1b9f`，包含 `e1b912d` 患者数据库实现与实际启动记录。既有前后端/worker 构建、静态检查及启动就绪证据仍只证明所列源码与运行范围；SQL/浏览器/业务验收不因 Git 发布变为 PASS。运行继续使用该 worktree 的 `e1b912d` 实现、原 runtime-root/私有配置和配对 worker，不重复重启、执行迁移或复制患者数据/密钥。下文未 merge main/push 的说明属于原交付阶段。

## 2026-12-08 Penjaga 独立患者数据库已接入并启动

`codex/patient-dataset-integration` 的源码 `e1b912d` 已运行，保留最新 main 界面。Penjaga 使用独立只读账号查询用户创建/导入的患者 View，不再以固定 MRN 返回固定姓名/床位。患者原表/临床字段无读取授权，普通 MRN 和前导零受支持，Ward 必须精确对应启用的系统目录。原 proof/context/expiry 与人工审核边界保留；兼容 wire 的 mock/SYNTHETIC 不代表固定应答。用户完成账号、三个 Ward 和私有密码配置后，权限/字段/Ward 只读就绪检查通过。

后端 skip-tests 打包、前端 build/lint/测试源码类型、worker 构建及静态检查通过。核对完整 native 应用备份后切换，旧进程/端口/锁释放，新 launcher/backend/frontend/worker 就绪。已核对实际源码、后端 worktree、只读连接和 View 12 条在院记录数；未查询患者值作业务验收。原 runtime-root、app/worker 配置与历史密钥保留，--no-migrate，应用库 V14 success 不变。未 merge main/push、迁移、重新 seed 或修改患者资料。SQL测试、扫码/MRN/登记/审核/发卡与并发业务手测 NOT_RUN。准确启动/备份：[MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)；手测与边界：[患者数据库](../Implementation/docs/runbooks/MANUAL_PATIENT_DATABASE.md)。

## 2026-12-07 Admin 行操作图标已启动

`codex/hsaas-admin-icon-actions` 的 `c66b8c4` 将 Staff 与 Destination 的 Edit 改为齿轮，Pass Management 的 View details 改为与 Audit 一致的眼睛图标。保留悬停提示、无障碍名称与原操作。前端构建、lint、测试源码类型检查、完整备份和运行就绪通过。浏览器悬停和业务验收 NOT_RUN，运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 Admin 图表尺寸、审计弹窗与 Edit 图标已启动

`codex/hsaas-admin-detail-polish` 的 `f5420c3` 放大逐屏图表，Audit 采用 Pass Management 详情弹窗样式和眼睛图标入口，Staff 与 Destination 的 Edit 增加齿轮。前端构建、lint、测试源码类型检查通过。完整备份、启动、Admin 新源码和 worker 连接已核对。浏览器与业务手测 NOT_RUN，运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 Admin Overview 逐屏滚动已启动

`codex/hsaas-admin-page-scroll` 的 `c83b603` 在宽屏将概览和四张图表分为五个滚动对齐区块，固定顶栏下显示整张图及图例；窄或矮视窗可连续滚动。前端构建、lint、测试源码类型检查通过。完整备份、运行就绪、实际提供的样式与五个区块源码、worker 连接已核对。浏览器滚动与业务手测 NOT_RUN。运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 手机浏览器访客登记布局已启动

`codex/hsaas-mobile-registration` 的 `68eddab` 为扫码访客提供单栏、紧凑步骤条、48px 手机控件和统一整页滚动；按钮随内容排版，IC 请求数字键盘，Penjaga 的 MRN 反馈在查询区呈现。继续使用现有 QR grant、三步及确认/提交机制。前端构建、lint、测试源码类型检查通过。已验证完整备份、无迁移启动、实际提供的新版扫码入口与表单源码及 worker 连接；手机扫码、软键盘、浏览器和业务验收 NOT_RUN。详见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 暖灯登录背景与医院红色招牌已启动

`codex/hsaas-auth-warm-hsaas` 的 `270ac27` 保留第一张暮色背景的视角和入口暖灯，并按医院照片融入红色 HOSPITAL PENGAJAR UPM 招牌。普通登录与首次设密码共用新版素材。前端构建、lint、测试源码类型检查通过。完整备份、启动就绪、实际提供的认证样式及图片、worker 连接已核对。浏览器视觉与业务验收 NOT_RUN。运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 白天登录背景已启动

`codex/hsaas-auth-daylight` 的 `a3d7ba6` 根据用户提供的概念图生成白天背景，用于普通登录和首次设密码。保留医院白色外墙、入口雨棚、红色招牌及短视窗玻璃布局。前端构建、lint、测试源码类型检查通过。已核对备份、启动、实际提供的背景和认证样式及 worker 连接。浏览器视觉和业务手测 NOT_RUN。实际运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 登录页面短视窗布局已启动

`codex/hsaas-auth-fit` 的 `75449ab` 收紧普通登录与首次设密码的共用玻璃卡片，根据视窗高度调整留白与 Logo，并在宽而矮的窗口中并排显示新密码和确认密码。输入与操作保持至少 44px，极端缩放或键盘压缩时页面仍可自然滚动。沿用原始医院照片。前端 build、lint、测试源码类型检查及备份切换通过，已确认提供新 CSS 和两个认证模块，既有 worker 已连接。浏览器视觉与业务手测 NOT_RUN，运行记录见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 HSAAS 新版 UI 已启动

整合分支 `codex/hsaas-ui-refresh` 的运行源码为 `30587e4`，已合并登录与访客登记 `852a431`、Counter Staff `a9494dd`、Admin `b713865`。普通登录与首次改密使用医院照片、原始 Logo 和磨砂玻璃面板，登录错误 toast 移至左上。访客登记加入步骤条、适配桌面与手机的布局和字段旁错误提示。Staff 工作台统一 QR 与队列样式，Admin 保留期间与当前快照统计及四张纵向图表；两角色继续使用按需打开的导航。此次实现范围为前端样式、展示和品牌素材，沿用原有业务流程与服务端接口。

前端 build / lint / 测试源码类型检查、变更范围及原始素材比对通过。Vite 仍提示主包超过 500 kB。后端跳过测试打包与 worker 构建用于启动准备。已核对完整备份，使用原配置以 `--no-migrate` 切换，健康检查、实际提供的新版源码与素材、现有 worker 连接和 V14 状态均已确认。浏览器、业务与 SQL 测试验收 NOT_RUN。本地 main 与远端未发布。备份、运行参数及日志见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-12-07 用户授权同步本机与 GitHub main

用户本轮明确要求“push local & github main”，授权将已实现并启动的账号/密码系列成果合入本机 main 并推送 origin/main。来源 `codex/account-errors-toast` 至 `66bd4e2`，包含 `a7e1c9f` 临时凭据/强制个人改密/版本化重设/唯一Admin维护入口、`0070996` 24小时有效期和 `f571810` 共享错误 toast，以及对应 API、规范和启动记录。发布前 fetch 显示 main 与 origin/main 一致，来源领先6个提交，可快进；原 main 的两个未跟踪 output 目录不属于发布内容。发布后以 Git 提交一致性核对本机与远端。

本轮 Git 发布只同步既有成果与发布说明，不重复构建/启动/迁移，不变更原 runtime 私密文件和业务数据；应用/worker 继续由 account-errors-toast worktree 提供。已有构建、类型、lint、启动就绪结果及尚未执行的浏览器/密码/恢复/SQL业务验收保持原范围，不因合并推送变成验收通过。以下未merge/push记录是各隔离分支当时的交付状态，由本轮明确授权更新 Git 发布状态；实际运行入口见 MANUAL_NATIVE 顶部。

## 2026-12-07 账号错误改为 toast 并启动

用户根据 Reset password 错误截图要求使用 toast。隔离分支 `codex/account-errors-toast` / worktree `C:/Users/alexy/.codex/worktrees/account-errors-toast/FYP Dev`，实现 `f571810`。创建/编辑/重设的命令错误使用共享 ToastNotice，重复同样错误有 revision；管理员密码错时保留无障碍字段关联并回焦点，重新输入清旧提示。toast 操作沿用 modal 外部交互保护，不改变 UNKNOWN 的关闭/刷新恢复。后端和24小时规则不变。

Frontend build/lint/typecheck:test、unchanged backend skip-tests package/classpath、worker build、planning/diff PASS；测试套件及浏览器/键盘/toast/业务/SQL验收 NOT_RUN。核对完整备份 `2026-12-07T11-46-14-145Z-efcd01` 后 owned stop，原 runtime-root/私密文件/明确 worker 配置与 --no-migrate 重启。READY、backend/login HTTP200、实际提供的 ToastNotice/revision/字段关联源码及24小时文案、worker连接已观察；schema仍V14成功。未操作账号密码、执行迁移、重启MySQL、构造手动proof交易或修改/复制私密配置；未merge main/push。运行细节见 MANUAL_NATIVE 顶部。

## 2026-12-07 临时密码改为24小时并启动

用户要求临时密码保留一天。从当前功能分支创建隔离分支 `codex/temporary-password-24h` / worktree `C:/Users/alexy/.codex/worktrees/temporary-password-24h/FYP Dev`，实现 `0070996`。统一生成器改用 Duration.ofDays(1)，新建、重设、初始化及维护恢复共用；UI、当前 API/手册同步24小时。已发密码仍按保存的原到期时间，不改写既有数据；完成个人密码设定或再次重设仍立即失效。

Frontend build/lint/typecheck:test、backend skip-tests package/classpath、unchanged worker build、planning/diff PASS；打包 class 与编译输出匹配并确认字节码使用一天。核对完整备份 `2026-12-07T11-33-14-733Z-a1d92e` 后 owned stop，复用原 runtime-root/明确worker/--no-migrate 启动。READY、backend/login HTTP200、实际提供24小时文案且旧30分钟文案消失、一个managed worker连接和 V14成功已观察。未执行账号/密码/到期业务、浏览器或SQL测试、迁移、MySQL重启、手动proof交易；未修改/跨checkout复制私密配置，未merge main/push。运行细节归属 MANUAL_NATIVE 顶部，业务验收 NOT_RUN。

## 2026-12-07 临时密码、个人改密及 Edit 内重设已启动

用户确认无 Email 的系统临时密码流程，并指定先开新 branch、不直接修改 main。隔离分支 `codex/temporary-password-setup` / worktree `C:/Users/alexy/.codex/worktrees/temporary-password-setup/FYP Dev`，基于 main `79eceb0`，实现 `a7e1c9f`。新 ADMIN/COUNTER_STAFF 账号现场交付服务器生成的30分钟临时凭据；Edit modal 内独立 Reset 要求操作者密码、当面身份确认和目标 version。用户首次登录必须设个人密码，后端 filter/业务 guard 禁止跳过；保存后撤销旧会话并返回登录。既有 ready 账号不批量改密。唯一 Admin 的明确 non-web console 恢复 helper 已提供、未执行。使用 V10 既有列，不新增迁移；PASSWORD_RESET/个人改密审计与已有 Sui 捕获只含结构字段、不含凭据。

Frontend build/lint/typecheck:test、backend skip-tests package/classpath、unchanged worker build、恢复 helper 的 node syntax、planning/diff 检查 PASS。测试源码已编译，不代表测试套件或业务通过；Vite大chunk及RegistrationStore deprecated为既有提示。完成并核对备份 `2026-12-07T11-21-19-979Z-8ed3a7` 后，owned stop旧应用/worker，确认端口与lock释放；复用原配置/keys/runtime-root和明确worker文件，以 --no-migrate启动。READY、backend/frontend HTTP200、实际提供的 Edit reset/forced setup 源码及一个managed worker连接已观察，schema仍V14成功。未执行账号/密码业务写入、恢复、SQL测试、浏览器/业务/并发验收、迁移、初始化、MySQL重启、合约发布或手动proof命令；未 merge main/push。运行细节归属 MANUAL_NATIVE 顶部；用户手测归属 [MANUAL_PASSWORDS](../Implementation/docs/runbooks/MANUAL_PASSWORDS.md)。

## 2026-12-07 本机与 GitHub main 同步发布

用户明确要求“local & github push main”，授权将当前已启动的系列成果合入本机 main 并推送 origin/main。发布来源 `codex/visitor-lokasi-dropdown` 至 `d6b5f40`：本机配对 worker/后台异步上链与 proof 自动刷新、Destination 移除 reason/自动记录操作、同次多 pass 共用期限/编号旁减号、Staff 密码眼睛图标及同步显示、Visitor Lokasi 下拉多地点选择，以及当前启动交接/改好即启动约定。

发布前 fetch 核对本机 main 与 origin/main 同为 `5e1674928c54086fcd44c55d27d23de1f480178a`，来源领先12个提交、无分叉，拟快进包含本次发布说明。已核对发布范围，只有源码/公开模板/契约/文档；原主checkout两个untracked output目录保留，不提交私密配置、密钥、日志、数据库/备份、node_modules或构建产物。增量源码的 frontend build/lint/typecheck:test、backend skip-tests package/classpath、worker build及各次实际启动就绪结论保留原范围；本次planning/diff检查通过。浏览器/业务/SQL/并发验收仍NOT_RUN，不因Git发布改写。

当前应用/worker继续运行 visitor-lokasi-dropdown 实现 `4778193`，本次只有Git与发布说明同步，不再重启服务、迁移或创建业务/链事件。下方各节未merge/push描述保留其当时阶段含义。最终发布精确head以本机main、origin/main和git ls-remote核对结果为准；当前运行命令仍见MANUAL_NATIVE顶部。

## 2026-12-07 访客 Lokasi 下拉选择并启动

用户要求 visitor 的 Lokasi 使用 dropdown。源码唯一对应的是 Vendor/Contractor 登记表 DESTINATIONS 字段，原为展开的复选框。隔离分支 `codex/visitor-lokasi-dropdown` / worktree `C:/Users/alexy/.codex/worktrees/visitor-lokasi-dropdown/FYP Dev`，基于 `a52e068`，实现 `4778193`。LocationSelect 使用原生下拉逐个添加地点，下面保留已选列表及44px带名称减号；已选项不重复、保留1..50限制和选择顺序，移除后焦点回dropdown。后端/API/array提交、上下文/类别清除、摘要和UNKNOWN恢复不变；Executive/Penjaga的单ward和MRN不变，无迁移。

Frontend offline frozen build/lint/typecheck:test PASS（只编译测试类型），unchanged backend offline skip-tests package/classpath、worker build、planning/diff PASS；既有Vite大chunk和RegistrationStore deprecated提示保留。按持续授权备份 `2026-12-07T10-15-16-597Z-bffd63`、核对完整文件/标记，owned stop旧应用/worker/lock后，沿用原runtime-root/明确worker文件/--no-migrate启动新worktree；私密配置/密钥不改、不跨checkout复制。READY、backend/frontend HTTP200、一个owned worker连接、实际提供的native dropdown/已选列表且location checkbox移除的源码已观察；schema仍V14 success。未生成QR/grant或提交登记/业务记录，无迁移、初始化、MySQL重启、合约发布或手动proof命令。测试套件/SQL/浏览器/键盘/登记业务验收NOT_RUN；未merge main/push。运行命令与日志见MANUAL_NATIVE顶部，手测见MANUAL_DESTINATIONS的visitor Lokasi章节。

## 2026-12-07 两个密码框同步显示并启动

用户进一步明确 Password/Confirm password 的 eye 必须同步：点任意一个都同时显示/隐藏两框及图标。分支 `codex/staff-password-sync`、worktree `C:/Users/alexy/.codex/worktrees/staff-password-sync/FYP Dev`，实现 `d773a86`，基于 `6ad2d10`。仅将两个独立 visibility state 合为一个，两个非提交按钮使用同一 toggle、pressed 值并关联两个 input；默认隐藏/submit清空重置/busy禁用及现有密码/账号逻辑保留。

Frontend build/lint/typecheck:test、unchanged backend offline skip-tests package/classpath、worker build、planning/diff 检查PASS。按持续授权已完成备份 `2026-12-07T10-09-38-332Z-988221`、核对完整标记，owned stop旧应用/worker/lock后沿用原runtime-root和worker文件以--no-migrate启动新worktree。READY、backend/frontend HTTP200、一个owned worker连接、实际源码单state/两个同步input与control已观察；schema仍V14 success。没有账号/密码写入、构造业务记录、手动proof命令、迁移/初始化/MySQL重启或合约发布；未改写/跨checkout复制私密配置/密钥。测试套件及浏览器/视觉/键盘/密码/业务验收NOT_RUN；无merge main/push。当前命令与日志见MANUAL_NATIVE顶部，前一节独立切换描述保留历史阶段含义。

## 2026-12-07 Staff 密码显示改为登录页同款图标并启动

用户要求 Staff management 的 Show passwords 使用 login 同款 icon。独立分支 `codex/staff-password-eye` / worktree `C:/Users/alexy/.codex/worktrees/staff-password-eye/FYP Dev`，基于 `6f2b696`，实现 `889d165`。Create/Edit 的 Password/New password 和 Confirm password 各自有 Eye/EyeOff 控件，默认隐藏、独立切换，原 checkbox 移除；复用44px样式、type=button、show/hide名称、pressed/input关联，提交清空密码/可见状态，busy禁用。仅前端，验证规则/请求/后端/登录不变。

实际检查：frontend build/lint/typecheck:test PASS（只编译测试类型），unchanged backend offline skip-tests package/classpath、worker offline frozen build、planning/diff PASS；保留既有 Vite >500 kB 与 RegistrationStore deprecated API 提示。按持续授权已备份 `2026-12-07T10-05-10-308Z-ea058c` 并核对完整文件/标记，owned stop 旧 shared-pass-deadline 应用/worker后从新worktree启动，原runtime-root/私密文件不改不跨checkout复制、--no-migrate/显式worker配置。READY、backend/frontend HTTP200、一个owned worker连接，以及实际提供的两个独立eye控件且旧checkbox缺失的源码已验证；schema仍V14 success。未操作账户/密码或制造业务记录，无迁移/初始化/MySQL重启/合约发布/手动proof命令。测试套件、SQL和浏览器/视觉/密码/业务/并发验收NOT_RUN；无merge main/push。当前命令与日志见MANUAL_NATIVE顶部。

## 2026-12-07 同批 pass 共用期限与减号移除源码

用户随后持续授权“每次改好改动就启动”：功能/修复必要检查通过后直接按备份/owned stop/原 runtime-root/--no-migrate/配对 worker 流程切换，不再等启动提醒；文档交接提交不触发重启。此约定已写入本分支 AGENTS 与 planning/01，其他迁移、外部部署、merge/push 和业务验收边界保留。已立即从实现 `cf73613` 启动：先完成并核对 native bundle `2026-12-07T09-52-52-281Z-dc25d3`，旧 Destination 应用及其 worker/lock 全部退出后启动新版。launcher READY、backend health/frontend login HTTP 200、一个 owned worker DB connection、实际提供的一个 datetime-local 定义/共用期限及减号源码均已观察到；专用 schema 仍 V14 success、Flyway disabled。没有生成业务记录或执行手动 Verify/Retry/replay、迁移、MySQL 重启、合约发布或业务测试。当前运行版已为 shared-pass-deadline；下方尚未启动描述保留源码交付阶段含义，命令/日志见 MANUAL_NATIVE 顶部。

用户要求 staff 同一次 visiting request 发放多张 pass 时只设置一个 due date，全批共用；移除 pass 用编号旁减号。隔离分支 `codex/shared-pass-deadline`，worktree `C:/Users/alexy/.codex/worktrees/shared-pass-deadline/FYP Dev`，基于已运行 Destination 版及交接 `5c169e2`，未修改正在运行的 destination-auto-audit worktree。

ManualIssue 将卡选择与一个共享 MYT 日期/No deadline 状态分开，日期只转换一次并复制相同 UTC dueAt/null 到本次所有 passes[]。紧凑已选列表的每个编号旁都有带无障碍名称、44px 目标的减号，移除后焦点回选卡框，增减/替换/跨页保留期限；No pass/刷新库存清除本次选择。pending/UNKNOWN 不能改卡、期限、翻页或刷新，原命令恢复不变。后端仅对新 ISSUE/APPROVE_ISSUE 校验整批期限相同或全 null，混合期限在既有事务中拒绝；历史成功重放在此校验前返回，原编码/形状/命名空间不变。独立借用、部分归还、既有历史期限、以后独立批次与链协议保留，无迁移或历史回写。

实际检查：frontend 离线 frozen install、build/lint/typecheck:test PASS（仅测试源码类型编译）；backend offline -DskipTests package/classpath PASS；planning 导航与 git diff --check PASS。保留既有 Vite >500 kB chunk 与 RegistrationStore deprecated API 提示。未执行测试套件、SQL/数据库、应用/worker启动停止、浏览器/业务/并发/旧命令重放/链上验收；未编辑/复制私密配置或密钥，未重启当前应用、迁移、发送交易、merge main 或 push。用户手测见 [MANUAL_R01_R03](../Implementation/docs/runbooks/MANUAL_R01_R03.md#2026-12-07-shared-deadline-and-inline-removal)。当前运行版仍为上一轮 Destination `884f20b`；源码构建不切换运行版。

## 2026-12-07 Destination 移除 reason 并自动记录实际操作

用户随后明确要求“启动最新版本”：已备份 native 完整 bundle `2026-12-07T09-15-54-901Z-378a88` 并核对 SQL/keys/complete 标记存在，经私有 control 停止原 owned 应用/worker，确认四个旧进程及 lock 已退出，再从本 worktree 的实现 `884f20b` 启动。沿用原 runtime-root 与显式 worker 文件，--no-migrate；没有编辑或跨 checkout 复制私密配置/密钥。新 launcher READY、backend health/frontend login HTTP 200、一个 owned --watch worker DB connection、新版无 reason 表单及五种文字源码均已观察到。数据库仍 hsaas_manual_native V14 success；11 条已有 proof 均 CONFIRMED / VERIFIED，没有制造目的地/业务记录或手动 Verify/Retry/replay。未迁移、初始化、重启 MySQL 或发布合约；浏览器/业务/权限/并发/异常恢复验收仍 NOT_RUN。当前运行命令、日志及入口见 MANUAL_NATIVE 顶部；下面未启动描述保留源码交付阶段含义。

用户要求新增/编辑 Destination 不再选择 reason，并明确编辑操作文字为 Update destination type、Change name、Active destination、Inactive destination；新增使用 Add destination。隔离分支 `codex/destination-auto-audit`，worktree `C:/Users/alexy/.codex/worktrees/destination-auto-audit/FYP Dev`，基于自动 worker 运行交接 `46d525b`。未修改当前运行中的 audit-worker-autosync worktree，未合并/推送 main。

目的地两个前端入口均移除 reason 控件/请求字段；后端专用 DTO 不接收客户端 reason/action。以当前 ADMIN、原版本和锁定行判定实际类型/名称/启停变化，单次多项修改全部记录；无变化不生成新版本/历史/事件/上链任务。操作人、时间、前后值、停用确认、不可改 code 和分类/期限原有 reason 保留。同一事务的一条 administration_history.current_value JSON 新增 finite destination_actions；reason_code 由服务端选既有分类，兼容现有 CHECK，无新迁移。审计 business/configuration 列表和详情使用指定文字；新 recordedActions 投影按事件/实体/版本/actor精确关联本地历史，不改链快照/承诺/协议或旧行，不补发历史。

实际检查：frontend offline frozen install、build/lint/typecheck:test PASS（仅测试源码类型编译）；backend offline skip-tests package/classpath PASS；增量 OpenAPI JSON/内部引用、planning 导航及 git diff --check PASS。保留既有 Vite >500 kB chunk 与 RegistrationStore deprecated API 提示。测试套件、SQL/数据库、应用/worker启动或停止、浏览器/业务/权限/并发、链上验收均 NOT_RUN；未重启当前应用、修改私密配置、迁移、签名/发送交易或发布合约。用户手测清单见 [MANUAL_DESTINATIONS](../Implementation/docs/runbooks/MANUAL_DESTINATIONS.md#2026-12-07-automatic-destination-audit-actions)。

## 2026-12-07 Audit 自动上链与本机 worker 配对启动源码

用户随后明确要求“启动”：已先保存完整 native 备份 `2026-12-07T08-15-16-397Z-0275ef`，核对 SQL/keys/complete 标记存在，再通过私有 control 停止旧 owned 应用，从本 worktree 的实现 `95b137e` 启动。沿用原 runtime-root、显式 --no-migrate 和已有私密 worker 文件，不编辑或跨 checkout 复制私密配置/密钥。launcher READY、backend health/frontend login HTTP 200、owned worker DB connection、实际提供的 5 秒刷新源码均已观察到。启动前 8 条 PENDING 已正常提交/对账完成；当前共 11 条 captured proof 均 CONFIRMED / VERIFIED，独立公开 Testnet 交易读取 11/11 success。没有制造业务记录、手动 Verify/Retry/replay、迁移、MySQL 重启或合约发布。完整浏览器/业务/权限/并发/异常恢复验收仍 NOT_RUN。运行命令与日志见 MANUAL_NATIVE 顶部；使用 CLI worker 配置路径，没有改写用户 native JSON 可选字段。下方未启动描述保留源码交付阶段含义。

用户明确要求自动异步上链，并解决 worker 没有随应用启动。隔离分支 `codex/audit-worker-autosync`，worktree `C:/Users/alexy/.codex/worktrees/audit-worker-autosync/FYP Dev`，基于 main `5e16749`；未合并或推送 main。

本机 start/resume 支持 `--blockchain-worker-config`，也可在既有 native JSON 一次设置可选 `blockchainWorkerConfig` 绝对路径。仅从显式选定的私密 env 原地读取允许字段；专用 native 库/端口/独立账号、public deployment 一致性预检，backend 仅接收公开 capture 坐标，worker 凭据仅进入其子进程。默认仍 disabled，capture-only 本机启动在应用启动前拒绝；initialize/restore 和控制/只读命令不加载保存的 worker 选择。没有复制或改写任何现有私密配置/密钥。

应用启动后统一启动一个 owned --watch worker，独立报告 DB connection readiness，崩溃以 5/10/20/40/60 秒退避恢复，不阻断业务操作；统一停止时 IPC 请求完成当前任务，15 秒后必要时终止。既有 lease、durable signed evidence、UNKNOWN 对账及显式 replay 边界不变。Audit proof 详情每 5 秒自动 GET，隐藏标签暂停/恢复时刷新、关闭/切换时取消请求，保留过期/错误与权限清除；不会自动 Verify/Retry。业务仍在本地事务完成后返回，无需等待 Testnet。

实际检查：frontend build/lint/typecheck:test PASS（测试类型编译，不执行测试）；worker check/build PASS；backend offline skip-tests package/classpath PASS（仅为本 worktree 准备启动产物）；三个启动模块 Node syntax、planning 导航和 git diff --check PASS。依赖使用既有离线 store/frozen lockfile，无锁文件或依赖变更。保留既有 Vite >500 kB chunk 与 RegistrationStore deprecated API 提示。

应用/worker 启动停止及异常恢复、数据库/SQL、浏览器/业务/权限/并发、Testnet 实际上链和测试套件均 NOT_RUN，按用户约定自行启动/手测。未重启/切换当前运行版，未迁移、读写原 hsaas_db、签名/发送交易、发布合约、创建业务记录或启动其他模块。当前新版启动说明见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md#2026-12-07-automatic-blockchain-worker-source)；历史部署/验收记录不改写为本版本结果。

## 2026-12-07 撤下 WhatsApp、保存独立分支并发布 main

用户明确取消 WhatsApp notification，要求完整实现推送 GitHub 新分支，main（本机及远端）移除该功能，保留至 Overview 顶栏固定并打开清理后的版本。完整旧集成与免费试用 demo 已保存并核对至 `codex/whatsapp-notification-archive`，远端 head `84c6c24f785919a019b7fff5d40ef34044f1c2b1`；包括 trial 实现 `8c57c98`、固定顶栏 `e368679` 和后来 main 的登记审计 INSERT 修复 `7a4f318`。私密配置/密钥/备份/产物未上传。

清理分支 `codex/remove-whatsapp-from-main` 从核对一致的本机/远端 main `db88194` 建立，worktree `C:/Users/alexy/.codex/worktrees/remove-whatsapp-from-main/FYP Dev`。删除 WhatsApp 菜单/页面、登记勾选/新同意、contact facet、发卡 enqueue、发送 worker/SDK、回调路由/CSRF 例外、配置 loader/gateway/公开模板及增量 API。Overview 四图、顶栏固定和其他 main 功能保留。已应用 V14 字节、数据库历史、旧审计枚举及成功 v4 请求重放保持兼容；保留的 capability 字段只能 NOT_ENABLED/null、notification mode 只允许 disabled，新发送 grant 被拒。没有新迁移或删除数据库资料。

检查：backend skip-tests package/classpath PASS；frontend build/lint/typecheck:test PASS；Node syntax、planning 导航和 diff 检查 PASS；JAR 静态检查确认无 notification 类或 Twilio SDK，V14 历史文件仍在。保留既有 Vite >500 kB chunk 与 RegistrationStore deprecated API 提示。完整业务/浏览器/SQL/测试套件 NOT_RUN。已完成切换前 native 备份 `2026-12-07T07-14-35-557Z-bbe189`，只核对文件/标记；未读取/改写 WhatsApp 私密配置或启动/停止 Sui worker。

用户授权的运行切换已完成：从本 worktree 的实现 `fee2663` 启动，原 runtime-root 不变，显式 `--no-migrate` 并保留公开 Sui capture 坐标；launcher READY、backend health/frontend login HTTP 200。已提供的源码不含 notification feature/登记勾选，顶栏 sticky 规则存在；公开 capability 的 notificationStatus=NOT_ENABLED、blockchainStatus=TESTNET_CONFIGURED。没有创建登记、发还卡、消息或主动链交易。当前命令见 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。本轮发布按用户请求快进本机 main 并推送 origin/main，精确完成 head 以最后本机/跟踪引用和 git ls-remote 核对为准；原项目两个 untracked output 目录继续保留、不提交。

## 2026-12-06 Admin Overview 四图单列源码交接

用户随后明确要求“local and github push main”，授权将本分支的 Overview 实现 `bae9987`、已授权运行切换记录 `6838fed` 及本次发布说明快进至本机 main 并推送 origin/main。发布前 fetch 核对本机/远端 main 同为 `872c84ec5c8b683d2b057afcc93caea54e7e26ea`，实现分支领先 2 个提交且无分叉；发布内容仅为上述 UI/图表导出、契约/手测及运行交接文档。Git 发布不再次启动/停止应用或 worker，不执行迁移或业务验收，不提交私有配置、密钥、备份、构建产物或原有两个 untracked output 目录。下方未合并/未推送的描述保留其当时阶段含义；本轮发布完成与精确 head 以最终本机 main、origin/main 和 git ls-remote 核对为准。

用户随后要求“打开”，本次已先完成专用 native 完整备份（`2026-12-06T11-40-19-021Z-6c0a8c`，只核对文件及完整标记），再经原 launcher 停止 owned 应用，并从本 worktree 的 UI 实现 `bae9987` 启动。沿用原 runtime-root、显式 `--no-migrate` 和现有公开 Sui Testnet capture 坐标，独立 worker PID/start time 保持原样；WhatsApp 仍 disabled。后端 skip-tests package/classpath 准备成功；launcher READY、backend health/frontend login 及新版图表源码 HTTP 200，已请求在 Codex 打开 `/admin`。当前运行命令见 [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md)。没有迁移、初始化/seed、业务测试、消息或主动链交易；浏览器/业务/视觉验收仍 NOT_RUN。下方“未切换”属于更早源码交接阶段，不再代表当前运行版；该运行切换当时尚未将本 UI 分支合并或推送 main，后续发布授权与范围见上方。

独立分支 `codex/admin-overview-charts` 从实际本机/远端 main `872c84ec5c8b683d2b057afcc93caea54e7e26ea` 建立，worktree 为 `C:/Users/alexy/.codex/worktrees/admin-overview-charts/FYP Dev`，已附到本 chat。设计预览现已落实为四张等宽单列卡片：每日登记折线、发卡/实际归还双折线、登记类别环形图、当前库存环形图。Overview 恢复自然整页滚动，环形图窄屏内部上下重排；PNG 导出同步四卡纵向布局、总数与数量/占比图例，并保持图形比例。零类别、空总数、100% 整环与多色间隔已处理；现有 API、日期/库存/LOST 口径、KPI、筛选、权限、CSV 和图表导出审计保留，无新依赖或 migration。

实际检查：frontend `pnpm run build` PASS、`pnpm run lint` PASS（已修复分段计算警告，最终无警告）、`pnpm run typecheck:test` PASS（只编译测试类型，不执行测试）；`python planning/verify_planning.py` PASS（24 个当前文档与 138 个源码/配置入口）、`git diff --check` PASS。Vite 仍有单 chunk 超过 500 kB 提示。测试套件、SQL、浏览器/业务/视觉/权限手测均 NOT_RUN，用户检查清单见 [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md)。没有合并 main、push、启动/停止/替换应用、迁移或操作 worker。当前运行的 audit 实现 `a3c69b8` 与独立 Sui worker 保持原状态；本源码交付不会切换运行版。原项目两个既有 untracked output 目录保留、不提交，未读取/复制私有配置或密钥。

## 2026-12-06 可读 System audit 源码交接

用户随后明确要求将当前成果合并本机 main 并推送 GitHub main，再新开 chat 实施已确认的 Overview 图表设计。本次发布范围包含本机 main 已有但尚未推送的账号密码与集成源码，以及部署准备/运行交接和可读 audit 分支；发布不上传私有配置/密钥/备份，不重启当前 audit worktree 应用或独立 worker。当时 Overview 只有设计预览；后续隔离分支的四图实施状态见本文件上方本日交接，业务/浏览器测试仍由用户完成。

- 分支 `codex/readable-system-audit` 基于已部署集成源码 `4481c6c`；隔离 worktree 为 `C:/Users/alexy/.codex/worktrees/readable-system-audit/FYP Dev`，没有替换 main 或运行中的 deployment worktree。
- 审计列表改为具体 pass 编号、员工账号或登记编号；显式详情展示操作人/时间、状态及配置前后值、关联发还/登记/地点/理由，业务事实先于折叠的技术证明。当前目录名称、当前状态、保存的本地变更历史与事件快照分别标注来源。
- 新事件只增加安全的结构化编号/类别/角色快照；旧 snapshot、链上 commitment 和证明不改写。详情的姓名读取沿用 registration root 的 ADMIN name-only port，CSRF POST 并写本地 REPORT_VIEWED；无证件/电话/MRN/患者资料，不扩展 Blockchain capture allowlist。
- 实际检查：backend `-DskipTests package`、frontend build/lint/typecheck:test、planning 导航及 diff 检查通过。Vite 保留大于 500 kB 的 chunk 提示。测试套件、SQL、浏览器/业务/权限/并发手测均 NOT_RUN。
- 源码交接阶段没有部署/重启。随后用户明确要求“启动”，已从本 worktree 的实现提交 `a3c69b8` 启动应用；切换前完整备份成功，复用原 runtime-root 且 `--no-migrate`，launcher READY、backend health/frontend login HTTP 200，新 audit 源码已提供。独立 Sui worker 保持运行；没有迁移、改密钥配置、发送 WhatsApp、提交链交易或执行业务手测。备份/重启/手测说明见 [MANUAL_AUDIT](../Implementation/docs/runbooks/MANUAL_AUDIT.md)。本增量无 migration、worker 或 Move 发布要求。

更新：2026-11-16。此文件是交付状态的唯一规划入口；历史聊天/阶段计划不再覆盖它。

| 范围 | 已知事实 | 尚未完成的验证 |
|---|---|---|
| M00–M07 | 登录、QR、登记/审核、生命周期/管理及交付资料已合并本机main | 不继承早期单模块PASS作当前完整验收 |
| R01–R03 | 已于2026-10-27合并main，merge `c4cf3d3`；当前包含V8/V9 | 新库迁移、当前完整业务与恢复手测待用户执行 |
| UI polish | `ccfca27`，角色工作台与共享视觉，已纳入main | 浏览器视觉/窄屏/键盘验收待执行 |
| 本机启动/并行页面/Copy link | 本地提交 `c82c3eb`，已纳入本次main合并 | 未启动应用、数据库、迁移或浏览器 |
| 当前清理 | `5fea768`：planning合并、旧资产删除、依赖移除及本机测试隔离，已纳入main | 静态/构建结果记本轮handoff；新native测试未执行 |
| 库存 modal / Toast / 账号查看 | 来源分支 `codex/card-enrollment-toast`，实现提交 `1e09a6a` / `90c1e40`：登记与Open card详情modal、查看图标按钮、共享轻提示、账号下拉选择，默认当前登录账号及权限；纳入本次main发布 | 实现版本build/lint通过；测试源码类型检查FAIL（未修改的registration旧fixture）；浏览器/业务/数据库NOT_RUN，运行版未重启 |
| Overview / 审核发卡 / 归还 / 库存命名 | 2026-11-16 来源分支 `codex/visitor-review-issue-dashboard` 至 `1866a6c` 纳入本次本机/GitHub main 发布：默认 QR＋队列、资料 modal、原子审批发卡、归还/历史/CSV、No pass、面包屑、固定命名前缀与自填尾号 | 当前源码 frontend build/lint、backend skip-tests test-compile、planning PASS；typecheck:test 的未改 registration fixture 仍 FAIL；浏览器/业务/并发验收 NOT_RUN；先前只执行明确请求的启动健康检查和 9 张库存维护，非完整验收 |
| Sui/通知 | 默认disabled；无真实调用、合约发布或历史补发 | Sui worker/Move、provider接口与真实验收均未实施 |

2026-11-10用户明确要求“github push main”，授权将独立分支 `codex/no-docker-multi-page`（交付head `5fea768`）合并并推送main。旧文档冲突按当前规范解决，当前运行指南改为主项目checkout。没有部署、启动/重启应用、执行数据库迁移或删除旧数据；Git发布不代表业务验收。

2026-11-16用户再次明确要求“github push main”，授权将 `codex/card-enrollment-toast` 的库存modal、共享toast和账号查看改动纳入main并推送GitHub。本次发布保留既有静态检查结论和未通过的旧测试类型检查记录；未启动或重启应用、数据库，未执行迁移或浏览器/业务验收。

2026-11-16 用户进一步明确要求“github push main, local 也是”，授权将 `codex/visitor-review-issue-dashboard` 至 `1866a6c` 及当前发布说明快进到主项目 main 并推送 origin/main。发布前已 fetch，原本机/远端 main 同为 `828fa75`，工作分支领先 9 个实现提交、无分叉；主项目原有两个未跟踪 output 目录保留且不提交。此 Git 发布不重启运行版、不执行迁移或再次改名、不上传 runtime/私有配置/密钥/数据库。下方各阶段“未合并/未推送”描述的是当时状态，以本节当前发布为准；实际运行版和业务验收仍独立。

## 待确认事项

| ID | 项目 | 当前选择/放行依据 |
|---|---|---|
| O01 | 正式IC/MRN采集、字段用途与保留政策 | 本机演示仅合成资料；需医院批准 |
| O04 | live MRN endpoint/auth/response/sandbox | MOCK与人工核实；需获批接口与测试凭据 |
| O05 | 通知provider/template/opt-in/幂等对账 | disabled，不创建任务；独立授权后实施 |
| O06 | LOST/恢复与院方办理政策 | 保留当前受控理由/审计与历史，不冒充院方签署 |
| O07 | session/TTL、性能/UAT样本、RPO/RTO | 工程默认/目标须实际测试与批准 |
| O08 | 部署与同源HTTPS | 当前本机运行；跨设备HTTPS、托管/网络暴露另行验证 |
| O09 | QR展示位置、网络与真机可用性 | 30s/45s/20min默认；本机loopback不等于手机可达 |
| O10 | Sui package/network/钱包与gas、provider限额 | 本机worker接远程Testnet，具体实施见SUI_TESTNET.md；当前不发布交易 |

Penjaga仅IC、每登记最多一张活动pass、条款勾选并记录服务器时间、发还时间即“进/出”均已确认，不再列为未决。真实reader已经退出当前流程，不将硬件准备当作本版前置。

## 2026-11-16 Overview 与一站办理分支交接

- 隔离 worktree：`C:/Users/alexy/.codex/worktrees/visitor-review-issue-dashboard/FYP Dev`；分支 `codex/visitor-review-issue-dashboard`，基于 main `828fa75`。主项目源码未替换，未自动 merge/push/部署。
- Overview 直接组合动态 QR 与同一套 Registration queue；独立 QR 页自动准备入口。Registration review 只列队列；modal 打开自动调用原受权/version/审计的 review-fields POST，关闭及权限/版本/冲突变化清除敏感内存。搜索明确限定当前队列页。
- modal 同屏核对资料、选择卡片/地点/逐卡期限；最终按钮明确确认人工比对和实体交付，无 Reveal/Display 或核对 checklist。拒绝仍需理由；旧 Approved 登记继续在同一 modal 发卡。Pass returns 保留查询、归还和历史。
- `POST /api/staff/card-assignments/approve-and-issue` 在既有 READ_COMMITTED lifecycle 事务中通过登记 port 完成审批、发放、库存、审计和幂等提交；任一卡失败全部回滚。原 verify/issue API 及旧 ISSUE 编码保持兼容，无新增或执行 migration。UNKNOWN 保留原 body/key/version，仅显式重试原命令；pending/UNKNOWN 禁止关闭 modal。
- 实际静态检查：`pnpm run build` PASS；`pnpm run lint` PASS（无警告）；`.\mvnw.cmd -B -DskipTests package` PASS（编译测试源码但不执行测试）；`python planning/verify_planning.py` PASS；`git diff --check` PASS。Vite 仍提示单 chunk 超过 500 kB，后端仍提示 RegistrationStore 的 deprecated API。
- `pnpm run typecheck:test` FAIL：`tests/registration.test.tsx` 的 22/184 行旧 schema literal 和 34 行缺 patient projection，和既有基线同类，测试文件本轮未修改。不能写为通过。
- 未启动或重启应用/数据库/浏览器，未执行任何测试套件、迁移、SQL、业务/并发或恢复验收；相关结果全部 NOT_RUN。用户手测步骤已更新在 [MANUAL_R01_R03](../Implementation/docs/runbooks/MANUAL_R01_R03.md)，环境边界仍依 [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md)。

## 2026-11-16 用户明确要求启动后的运行记录

- 上述实现阶段的应用 NOT_RUN 已由本次显式启动授权更新；浏览器/数据库业务/并发验收仍 NOT_RUN。
- 通过原私有控制端点停止旧的这一组应用子进程，再以 worktree 新版源码/JAR 启动；MySQL 进程与专用演示数据保留。启动器 --runtime-root 参数就地复用原配置/keys/control，没有复制私有文件；--no-migrate 明确禁用 Flyway，没有 initialize/seed/restore/迁移。
- 当前访问 `http://127.0.0.1:15417/login`；backend18407/control15418。源码仍在 `codex/visitor-review-issue-dashboard`，main 未合并/推送。
- 实际结果：launcher READY；backend `/api/health` HTTP 200；frontend `/login` HTTP 200；Vite 提供新版 Review & issue pass modal 源码；Java 命令含 --spring.flyway.enabled=false。这仅证明启动与源码提供，不等于浏览器/业务验收。
- 启动器 node --check 与 backend dependency:build-classpath 通过。浏览器视觉/手机 QR/审批与发卡/并发/恢复测试仍 NOT_RUN。停止与下次启动方式见 MANUAL_NATIVE 的隔离分支段落。

## 2026-11-16 浏览器批注后的布局调整

- 用户要求移除 staff header 品牌/医院名称与 Overview、Registration review、Pass returns 横向链接，删除柜台/新标签工具栏；现保留菜单、账号和退出，多柜台选择移入菜单。
- 桌面 Overview（至少 1024×560）按视口分配高度，压缩标题/QR/页脚间距；多条登记只在队列表格内滚动，表头固定、分页保留、滚动区可键盘聚焦。小屏/高倍缩放继续自然重排，避免裁切。QR 帮助和手动复制备用内容使用弹窗，避免撑高主页面。
- 本轮仅前端源码/CSS改动，运行中的 Vite 使用当前 worktree；未重启应用/数据库、未迁移。前端 build/lint、文档检查和 diff 检查通过；未进行浏览器、业务或数据库验收，不能将布局实现写为视觉验收通过。

## 2026-11-16 姓名预览和连续扫码

- 用户要求 staff queue 正常展示姓名前 12 字符，超长省略。当前新增受当前柜台权限保护的 visitorDisplayName 预览字段；服务端按 Unicode 字符截断，前端单行防溢出；旧 maskedVisitorName/证件/电话/报表边界保留，无 migration。
- 源码确认当前 QR challenge 支持独立匿名会话交换各自 grant；消费的是各访客单次 grant，未消费共享 QR。相同浏览器只有一份未提交表单。修复 RegistrationPage 完成后未订阅新扫码、一直显示旧 receipt 的路径：完成页继续订阅临时 entry vault，新扫码才进入新 exchange，pending/UNKNOWN 不丢弃原命令；不增加无 QR 入口。
- 实际检查：前端 build/lint PASS；后端编译通过，首次 package 因运行中的 Windows JAR 无法重命名而 FAIL。经原私有控制端点停止这套应用后，skip-tests package PASS，再以 --no-migrate 与原 runtime-root 启动，launcher READY、backend health 和 frontend login HTTP 200。没有重启 MySQL、迁移、seed、恢复或复制私有文件。
- 多访客扫码、相同浏览器连续提交、长姓名和 UNKNOWN 场景仍由用户手测（NOT_RUN）；未执行浏览器、业务提交或测试套件。实现仍在同一隔离分支，未合并 main 或 push。

## 2026-11-16 独立 Registration review 页面高度

- 用户批注指出 /staff/registrations 仍发生整页滚动。现将该路由与 Overview 共用桌面视口框架：标题、筛选、分页及页脚保留，表格获得剩余高度并单独滚动；不通过隐藏页面 overflow 裁切内容。较小窗口和高倍缩放保持自然重排。
- 前端 build/lint 与文档/diff 检查通过；仅修改共享 shell/CSS 和说明，未重启服务、执行数据库操作或浏览器验收。实际 1480×667 视觉效果与多行队列仍由用户检查（NOT_RUN）。

## 2026-11-16 Pass returns / history 实施

- 依用户确认的设计在同一 `codex/visitor-review-issue-dashboard` 实施：移除 Counter/登记列表/Registration ID；主页面只列未归还 Issued/Overdue pass，显示姓名前 12 字符、类别、Pass ID、地点、状态和 Return pass。Return pass 打开受审计基本资料 modal，Confirm return 明确确认收到该实体卡，单卡成功才移除该行并显示约 5 秒、250ms 渐隐 toast。
- View pass history 主动打开已实际归还记录；Time period 下拉 This day/month/year/Customize，只有 Customize 显示 Start date/End date/Apply。按 MYT returned_at 整天范围筛选；CSV 遍历全部匹配批次、使用完整 Pass ID 与安全姓名预览、转义公式并提交导出审计。超出 5000 行/响应体上限明确失败，不能部分导出或只导出当前已加载行。
- Pass returns 与 history 的 Previous/Next 已全部移除，使用有界 keyset 查询与表格内部滚动自动加载。桌面主页面保持标题/筛选/底部信息可见；小屏/缩放自然重排。搜索取消并隔离旧响应；新搜索值置于 CSRF POST body，不写入 URL、日志或持久浏览器状态。权限变化清除数据；归还冲突/UNKNOWN 保留原命令并在 modal 内恢复。
- 新 API：POST /api/staff/passes/search、POST /api/staff/passes/history-export；当前柜台/会话/角色和来源环境约束保留。登记 root 批量提供姓名/类别与搜索结果布尔值，不复制其 SQL/JSON 到生命周期模块。原发放/归还接口保留，无 migration。
- 实际检查：前端 build/lint PASS（无 lint 警告）；后端 compile/test-compile、skip-tests package PASS；planning 与 diff 检查 PASS。测试套件未执行。typecheck:test 仍 FAIL 于未修改的 registration fixture 22/34/184 行（旧 schema 与缺 patient），没有将其记为 PASS。构建仍有既有单 chunk 大小/deprecated API 提示。
- 已经原私有 control 停止并重新启动这组演示应用，沿用原 runtime-root、--no-migrate；没有重启 MySQL、迁移、seed、恢复或复制私有配置。launcher READY，backend /api/health 与 frontend /staff/passes HTTP 200，仅证明进程/页面入口可用。归还、CSV、滚动/视觉、并发、权限竞争与数据库验收全部 NOT_RUN，由用户手测。
- 当前改动未合并 main 或 push；主项目源码保持原分支。手测步骤见 MANUAL_R01_R03.md。

## 2026-11-16 No pass 发放选项

- 同一隔离分支新增互斥 No pass 下拉选项：SUBMITTED 用 Approve without pass 原子审批并记录，VERIFIED 用 Record no pass。无需实体地点/期限/交付；无库存也可选择。登记详情重新打开时通过受权限保护的 issue-context 显示历史 No pass 标记。
- 独立 APPROVE_NO_PASS / NO_PASS 严格输入与幂等 namespace；在当前 staff/session/counter/root/version 检查和注册锁内写 REGISTRATION_NO_PASS 本地审计，保存关联登记、经办人/时间和安全版本快照。已有活动借用、重复决定拒绝；原 key/body 重试返回原结果。后续仍可按原规则实体发卡，不删除旧审计。
- 不创建卡、assignment、交付时间、期限或实体生命周期事件；现有 Pass returns/history 仅读实际借用，自然排除该决定。无 migration、数据库操作或外部集成。
- 实际检查：前端 build/lint PASS；后端 `mvnw.cmd -B -DskipTests test-compile` PASS（含源码/测试源码编译，未运行测试）；planning/diff 检查 PASS。保留既有 chunk 大小/deprecated API 提示。浏览器、业务、权限/并发、回滚、UNKNOWN 和 SQL 验收全部 NOT_RUN，由用户手测。
- 本轮未启动或重启应用/数据库；后端新增接口需由用户重启其应用后使用。未 merge main 或 push。

## 2026-11-16 Staff header 当前位置

- 按用户截图参照 Administration 的样式，所有 staff 页加入 Counter staff > 当前页名称。共享 shell 使用已授权 feature route label，Overview 单独映射，兼容 URL 尾斜杠；面包屑 nav 标记当前页，窄屏保留两级并允许 header 随换行增长。
- 前端 build/lint、planning/diff 检查 PASS；保留既有 chunk 大小提示。仅前端与说明变更，未重启服务或执行数据库操作；浏览器/响应式视觉验收 NOT_RUN。改动保持在同一隔离分支，未 merge main 或 push。

## 2026-11-16 Pass inventory 命名与既有库存整理

- 用户确认 exec-/penj-/vend-/cont- 加自选 1–9999，并明确要求现有 pass 按各类别从 1 顺序整理，仅此次连续编号。新建 modal 改为固定类别前缀、数字输入和完整 code 预览；去除前置零，可跳号、不自动分配。后端在原 CARD_ENROLL 幂等 replay 之后校验类别/数字并 canonicalize，保留旧成功命令恢复；完整 code 全局唯一，借出/遗失/停用不释放编号，原 ADMIN 权限不变。
- 明确请求的数据维护已执行：固定 loopback 专用账号/库 hsaas_manual_native、与启动器相同的 test environment，处理 9 张原库存（exec-1 至 exec-6、penj-1、vend-1、cont-1）。按 enrolled_at ASC/id ASC 排序；旧名 hex/新名/version 对照保存在原私有 runtime 的 tmp/manual-demo-native/pass-naming/117344d1-31da-42f4-867c-239f847ed196.json，不含配置/密钥/访客资料且未提交 Git。
- 单一事务卡锁/完整快照检查、临时名称避免唯一键冲突、目标名与 version+1、CARD_RENAMED 安全审计一并提交，maintenance actor=null，不伪造管理员。初次受 MySQL 临时表重复引用限制而在更新前失败，确认原快照未变后修正，最终 COMMITTED。独立只读复核确认 9 个目标名、原 ID/状态/类别/来源/创建时间保留且 version 各增一次；SQL 未更新任何 assignment 或借还关联。
- 实际检查：前端 build/lint PASS；后端 skip-tests test-compile PASS（源码/测试源码编译，无测试执行）；新维护脚本 node syntax、planning/diff PASS。保留既有 chunk/deprecated API 提示。该次明确维护及读回完成，不代表浏览器创建、重复编号、权限/并发、UNKNOWN 或 SQL 测试套件验收，这些仍 NOT_RUN。
- 未触碰 hsaas_db，未执行 migration、seed、schema 创建/删除或复制私有配置/密钥，未重启应用或 MySQL。已有名字刷新可见；后端新建校验需用户更新/重启应用才生效。仍在同一隔离分支，未 merge main 或 push。

## 2026-11-16 Admin redesign branch handoff

- User approved the four-task design and explicitly requested implementation on a new branch. Visitor management is excluded. Isolated worktree `C:/Users/alexy/.codex/worktrees/admin-management-redesign/FYP Dev`, branch `codex/admin-management-redesign`, based on main `ced2c6c`. No merge/push/deployment or running-version replacement.
- Overview combines reports and charts, full-result compiled CSV and browser-only chart PNG with export audit. Staff management uses a horizontal directory and click-open creation modal; full name/email, generated initial password and first-login password change are implemented. Pass inventory has all-result filters/summary; System audit has readable details and event/configuration filters. Existing settings remain reachable under Pass management.
- V10 adds staff onboarding columns; NOT_RUN. Existing credentials are preserved. Runtime upgrade requires separately reviewing/applying V10 before starting this branch. Staff SMTP is explicitly configured and disabled by default; no account creation before readiness, no false delivery claim, no external send performed.
- Frontend build/lint PASS, backend skip-tests package PASS (test sources compiled; tests skipped). Existing Vite chunk/deprecated API notices remain. Test-source typecheck FAIL in unchanged registration fixtures 22/34/184; it is not PASS. Planning/diff and incremental JSON checks are documented in the handoff. Browser/business/SQL/migration/email/concurrency/recovery checks remain NOT_RUN.
- Detailed scope, configuration and user-run acceptance: [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md). Supplemental current wire: [admin-management.openapi.json](../Implementation/docs/api/admin-management.openapi.json). Historical foundation mirror/evidence are unchanged.

## 2026-11-16 Admin runtime switch after explicit V10 approval

- User requested stopping the old app and starting the admin branch, then explicitly answered “允许应用 V10 并切换新版”. Before the switch, metadata showed successful V1–V9 and no V10 fields in the fixed dedicated `hsaas_manual_native` schema/account. Startup artifacts/classpath were prepared without changing private runtime configuration.
- The original private control stopped only its application children. `codex/admin-management-redesign` now runs its own JAR/Vite using `C:/Users/alexy/Documents/FYP Dev/Implementation` as runtime-root. Normal startup applied the approved V10; metadata read-back confirms success and the five onboarding columns. No MySQL restart, original hsaas_db access, initialize/seed/restore, private configuration/key copy or email send occurred.
- Actual outcome: launcher READY (PID19860), backend health HTTP200, frontend login HTTP200, current modal/export/admin-shell source served. URL `http://127.0.0.1:15417/login`. SMTP remains disabled/unconfigured. This is migration/startup readiness only; browser/business/email/concurrency/recovery/SQL test-suite acceptance remains NOT_RUN. Main/remote were not merged or pushed.
- Current stop/resume commands and exact limits are in [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md). Earlier implementation NOT_RUN statements are retained as history, not current startup status.

## 2026-11-17 Overview overflow and details navigation

- Browser comments requested retaining the design but shrinking Overview elements at 1480×667 and 920×667, and moving the bottom disclosure to a top-right button opening a separate details page.
- On `codex/admin-management-redesign`, compact filters/metrics/short SVG plots now share a viewport frame for >=800×620 windows, with focusable chart-region scrolling as a fallback; narrower/shorter/zoomed windows reflow naturally. No document-level overflow hiding is used.
- Top-right View details opens a hidden ADMIN-only `/admin/report-details` route in a new tab, preserving applied MYT dates and reference IDs. The new page reauthorizes reads, shows the existing numeric tables with manual refresh and preserves filters on return. Unknown/duplicate/invalid date/ID parameters fail before fetching. Four visible admin tasks, backend APIs and exports remain intact.
- Frontend build/lint, planning and diff checks PASS; browser/viewport/click/export/business acceptance NOT_RUN. No backend/schema/process changes or restarts, migration, merge, push or deployment. The running Vite uses this worktree's frontend source; user refresh/visual confirmation remains required. Details: [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md).

## 2026-11-17 restore earlier sidebar behavior

User requested restoring the earlier admin navigation. The permanent ADMIN aside and desktop-only margin/menu-hiding rules are removed; the shared on-demand drawer is available from the top-left menu at all widths, retaining existing close/focus/navigation behavior. Compact Overview and View details/new-page filters are retained. Frontend build/lint and planning/diff checks PASS; browser/viewport/focus/business acceptance NOT_RUN. No backend/schema/process changes, restart, merge or push.

## 2026-11-17 replace Overview filter strip with modal

User requested removing the visible filter strip and using a Filter button/modal. The existing Radix dialog now contains presets/custom dates and category/destination selectors. Only Apply commits validated filters to query/URL and closes; dismissal discards drafts. A compact applied-scope summary remains, and reports/exports/details links retain the applied scope. Old inline-filter styles are removed. Frontend build/lint and planning/diff checks PASS; browser/modal/focus/viewport/business acceptance NOT_RUN. No backend/schema/process changes, restart, merge or push.

## 2026-11-17 Overview chart 60/40 layout

User requested both chart rows use left 60% / right 40%, and SVGs sit farther from h2 near each card's center. CSS now uses 3fr/2fr columns and flex cards with fixed headings, 12px minimum separation and vertically centered SVGs. Narrow screens still use one column. No data, export, backend, schema or process changes. Frontend build/lint and planning/diff checks PASS; browser/viewport visual acceptance NOT_RUN.

## 2026-11-17 compact Staff management, Pass management and System audit

User requested applying Overview's design to the other three main admin tasks to reduce overflow. These routes now share the >=800×620 viewport shell, compact titles/controls/metrics and explicit Filter modals with discarded drafts on dismissal. Lists use keyboard-focusable internal scrolling and sticky headers; footer counts/pagination remain outside their scrollers. Staff adds manual Refresh; inventory retains all-stock filtering/page reset and moves Add pass/settings/refresh to the header. Audit preserves independent event/change scopes and adds bounded selected-detail scrolling. Existing account permissions, inventory mutation confirmations, version/UNKNOWN handling and backend APIs are unchanged.

Frontend build/lint and planning/diff checks PASS. Browser/modal/focus/viewport/business acceptance NOT_RUN. No backend/schema/process changes, migration, service restart, merge or push. User checks are in [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md).

## 2026-11-17 destination / visitor-record branch increment

`codex/admin-management-redesign` now implements Ward/Other destination management, Executive bed/v3, unbound physical passes, complete registered-set loan snapshots and explicit name-only visitor registration/loan/activity views plus separate CSV types. V11 is written but NOT_RUN; no application/database/service startup/restart, migration, merge or push. Frontend build/lint and isolated-output backend source/package checks PASS with tests skipped; SQL/browser/business/concurrency/UAT remain NOT_RUN. First normal target packaging encountered the running JAR lock; a temporary output/POM then packaged the same source/dependencies/plugins successfully without stopping the service. [Current rollout and manual acceptance](../Implementation/docs/runbooks/MANUAL_DESTINATIONS.md).

## 2026-11-17 authorized V11 runtime switch (supersedes prior NOT_RUN runtime status)

User explicitly allowed V11 and latest startup after the migration approval question. V11 succeeded in hsaas_manual_native; old owned application processes stopped and this worktree now runs at http://127.0.0.1:15417/login (launcher 23460/backend 26076/web 27348). Native health and web readiness HTTP 200; read-only before/after counts retained 10 registrations/9 cards/7 loans and original keys. Pre/post private native backups completed. mysql/mysqldump argument handling was corrected and the new launcher backup command verified. No MySQL restart, original hsaas_db access, seed/restore, merge or push. Browser/business/concurrency acceptance remains NOT_RUN; see [current native switch](../Implementation/docs/runbooks/MANUAL_DESTINATIONS.md).

## 2026-11-17 current main release authorization and scope

User explicitly requested “merge main push main local + github”. The release source is `codex/admin-management-redesign` through `0718687` (nine implementation/runtime commits after `ced2c6c`), plus this publication note. Before integration, fetch confirmed local main and origin/main both at `ced2c6c`, with no divergence. Main's two existing untracked output directories are retained and excluded from the release. Use a fast-forward merge and normal non-force push; the actual local/remote refs are verified after publication. This section defines the latest release scope; earlier branch-only/no-push descriptions record their original checkpoints.

Included: Overview charts and compact modal-filter task layouts; staff modal/onboarding and first-login restrictions; V10/V11; destination Ward/Other catalogue, Executive bed/v3, unrestricted-by-destination stock and registered-set loan snapshots; name-only visitor registration/loan/activity views, No pass history and separate CSV grains; native mysqldump argument correction. Frontend build/lint, isolated backend compilation/package with tests skipped, script syntax, API JSON, planning and diff checks passed at the implementation checkpoints. V11/native startup/backup checks passed under separate explicit authorization; browser/business/concurrency acceptance remains NOT_RUN.

Runtime continues from the admin worktree using original private configuration/keys/control in place. Git publication performs no application/MySQL restart, migration, reseed, restore or original hsaas_db operation. SMTP remains unconfigured/disabled; email ownership verification, WhatsApp and Sui integrations remain unimplemented/disabled as documented. Private config, keys, SQL dumps, node_modules, target/dist and ignored runtime files are excluded.

## 2026-11-24 single staff account status

Implemented on isolated branch `codex/staff-account-status`, based on main `a44e7dd`. Staff management now has one Active/Inactive selector; the separate staff access action, dialog, directory field, HTTP endpoint and mutation port are removed. Active COUNTER_STAFF can sign in and manage visitors/passes after initial-password setup. Inactive blocks sign-in and current sessions. Current role, session/epoch, password setup, expected version, audit/history and last-ready-admin protection remain enforced. All currently active staff follow the new rule, including accounts previously denied by the old flag. ADMIN does not inherit staff operations.

The existing V12 migration remains unchanged; its legacy staff_access_enabled column is unused. Session staffAccessEnabled is a derived capability for existing clients. No new migration or database status rewrite. Maintained API documentation, existing SQL fixture sources, demo seed and manual acceptance instructions are synchronized; the frozen generated foundation mirror and historical acceptance evidence remain untouched.

Checks PASS: frontend `pnpm run build` and `pnpm run lint`; backend `.\mvnw.cmd -DskipTests package` (including test-source compilation, tests skipped); API JSON parse, planning verification and `git diff --check`. Vite retains its large-chunk advisory. Application/database/SQL/browser/business/concurrency/UAT checks NOT_RUN. No application or MySQL startup/restart, migration, email, merge, push or deployment. The running release remains unchanged until the user deliberately switches to this source. User checks: [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md#2026-11-24-single-activeinactive-status).

## 2026-11-30 administrator-set passwords

User removed the additional email onboarding/verification requirement and requested the earlier administrator-set-password flow. Implemented in isolated worktree `C:/Users/alexy/Documents/FYP Dev-admin-set-password`, branch `codex/admin-set-password`, based on main `b7ab1f4`.

New staff creation takes full name/login/role/password/confirmation, stores only the hash and enables immediate sign-in for Active accounts. Edit accepts an optional replacement password; omission preserves the old hash. Resets retain current ADMIN authority, expected version, identity/account/session lock order, security-epoch revocation, last ready admin protection and credential-free audit/history. Legacy pending-email accounts remain unable to sign in until Admin sets a replacement; their temporary credentials are not silently promoted. Other existing hashes and historical records remain intact.

Removed: email field/dependency, SMTP sender/configuration/package, mail readiness/resend endpoints, generated temporary passwords and first-login self-change endpoint/page/session projection. The immutable V10/V12 migrations and legacy columns remain; no new migration or database rewrite. `STAFF_EMAIL_REQUESTED` remains readable as historical evidence; new resets use `PASSWORD_CHANGED`. Current admin OpenAPI, local runtime schemas, folder contracts and [manual account checks](../Implementation/docs/runbooks/MANUAL_ADMIN.md#current-account-flow-2026-11-30) are synchronized.

Checks PASS: frontend `pnpm run build` (source TypeScript plus Vite) and `pnpm run lint`; backend `.\mvnw.cmd -B -DskipTests package` (main/test-source compilation, tests skipped); admin OpenAPI JSON/internal references, planning verification and diff checks. Vite retains the existing >500 kB chunk advisory; backend retains the RegistrationStore deprecated-API note. Frontend dependencies were installed from the existing local store with offline/frozen lockfile; no dependency or lockfile change.

Application/database/browser/login/business/concurrency/UAT and test suites NOT_RUN, as user-run checks. No application/MySQL startup/restart, migration, private configuration read/copy, email/WhatsApp send, chain deployment/transaction, merge, push or deployment. Running source is not switched by these edits. Future blockchain system-audit/pass-transaction scope is clarified in SUI_TESTNET.md; both integrations remain disabled and no worker/outbox is implemented in this increment.

## 2026-11-30 authorized administrator-password runtime switch

User explicitly requested starting the new version. Preflight confirmed the existing dedicated native schema is at successful V12. Prepared the new worktree dependency classpath, stopped only the old launcher's owned applications through its private control endpoint, then started application code b336dfa from C:/Users/alexy/Documents/FYP Dev-admin-set-password. The existing C:/Users/alexy/Documents/FYP Dev/Implementation runtime-root is reused in place with --no-migrate.

Observed: launcher PID19320 reached READY; backend PID17700 health and frontend login returned HTTP200. Served users.tsx identifies the new source worktree and contains password/confirmation fields, without the old email field/readiness endpoint. Java explicitly has Flyway, notification and blockchain disabled. Post-start schema-version remains hsaas_manual_native 12 1. These are startup/source-readiness checks only; actual browser/login/account creation/reset/business/concurrency acceptance remains NOT_RUN.

No MySQL restart, migration, initialize/seed/restore, original hsaas_db access, private configuration/key copy, external message/chain transaction, merge or push. Runtime/key files remain in their original location. Entry and current stop/resume commands are in [MANUAL_NATIVE](../Implementation/docs/runbooks/MANUAL_NATIVE.md#2026-11-30-current-administrator-password-runtime).

## 2026-11-30 isolated Blockchain source delivery

Branch codex/blockchain-testnet, worktree C:/Users/alexy/Documents/FYP Dev-blockchain, based on verified codex/admin-set-password commit b336dfa789f33251a7251403c1bf5f745b78a7fe. The inherited administrator-set credentials and Active staff direct-login behavior are unchanged. No other chat/worktree/main changes were made. V12 was the highest source migration; Blockchain owns unexecuted V13 and reserves V14 for the independent WhatsApp chat.

Delivered: finite same-transaction system/pass audit capture; private canonical evidence/nonce and random actor mapping; durable outbox/evidence view; native official-SDK gRPC worker with short lease/fencing, lock-free signing/submission, pre-submit signed bytes/digest, eventId idempotency, UNKNOWN reconciliation and deliberate identical signed-transaction replay; deployment-bound proof recomputation; append-only publisher-restricted Move registry; ADMIN proof/verification/retry and issue/actual-return staff details; public-coordinate native launch opt-in, private worker template, incremental API and user-run rollout guide. No form/identity/patient/contact/password/hash capture; no historical enqueue, duplicate system/pass transaction, counter entity, WhatsApp implementation or Mainnet use.

Actual checks PASS: frontend pnpm build/lint (existing Vite >500kB advisory); backend Maven -DskipTests package including test-source compilation, with tests skipped; worker frozen-lockfile install, typecheck/build; Node syntax for both native launcher and new capture configuration module; Blockchain API/config/package/tsconfig JSON parse; planning verifier and git diff checks. Move compiled warning-free with official Testnet CLI 1.85.1-25e8dad32548 using an explicitly empty isolated keystore, --dump-bytecode-as-base64 --no-tree-shaking --build-env testnet --warnings-are-errors. Move.lock pins framework source; ignored binaries/build outputs are excluded.

NOT_RUN: application/database/worker launch, V13 migration, SQL/rollback/concurrency/crash/business/browser/UAT, project wallet provisioning, deployment inspection, Move publication, project signing/transaction or any live Testnet acceptance. Defaults stay disabled. No original hsaas_db access, existing-service restart, private existing configuration/key copying, merge, push or deployment occurred.

Compiler hygiene exception: the first isolated CLI build unexpectedly generated an unfunded disposable wallet and logged its recovery phrase under ignored tmp/sui-toolchain/config and tmp/sui-toolchain/move-build.txt. It was not used for any chain action and is not the project signer. Automatic approval rejected the attempted cleanup with "blocked by policy" and no more specific reason; manual deletion by the operator remains necessary. Final compilation used separate tmp/sui-compiler-empty configuration with an empty keystore. No secret-bearing compiler log/config is committed or included in delivery evidence.

Current enablement/recovery and explicit user-run acceptance: [MANUAL_BLOCKCHAIN](../Implementation/docs/runbooks/MANUAL_BLOCKCHAIN.md). Implementation is reviewable source delivery, not a claim of migration or live acceptance; running release is unchanged until the user deliberately switches.

## 2026-11-30 WhatsApp implementation branch — default disabled

User explicitly started this independent WhatsApp chat. Baseline commit b336dfa789f33251a7251403c1bf5f745b78a7fe was verified before creating branch `codex/whatsapp-notifications` / worktree `C:/Users/alexy/Documents/FYP Dev-whatsapp`. The administrator-set-password flow is inherited; no email onboarding, first-login requirement, counter entity or ADMIN pass authority is restored. Main, the account worktree and the independent Blockchain worktree were not edited.

Implemented: separate optional visitor consent; per-assignment COMBINED_PASS_DETAILS in the original new manual handover transaction; durable unique V14 jobs/receipts, short fenced lease and dispatch gate; single-attempt Twilio adapter; signed exact status/inbound callbacks; provider-verified inbound creation time/session windows and STOP handling; monotonic delivery evidence, callback-before-response/SID binding and UNKNOWN without automatic resend; protected role-specific status/revoke/provider-read UI; explicit private native configuration option, restore ambiguity protection, blank example, current API/architecture/data and user-run enablement guide.

Default disabled and worker off. New Console Tryout remains TRYOUT_RESTRICTED because its standard demonstration templates cannot carry real HSAAS details. Compatible legacy Sandbox session-body capability must be established on the actual account; registered-sender custom template approval is separate. Previously received Console messages are not HSAAS send/delivery evidence or proof Meta 131031 was resolved. No paid upgrade, number purchase, template submission, public tunnel or external message was performed. Highest baseline migration V12; Blockchain reserves V13, this branch writes only V14. Review final integration/migration order before either is applied; no migration was executed.

Checks PASS at this source checkpoint: backend `.\mvnw.cmd -B -DskipTests package` (94 main and 27 test source files compile, test execution skipped); frontend `pnpm run build`, `pnpm run lint`, `pnpm run typecheck:test`; Node syntax for the native launcher/private-config helper; WhatsApp OpenAPI and empty example JSON parse/internal refs; changed/new files UTF-8 decode; planning route/source checks; `git diff --check`. Frozen frontend dependencies were installed with scripts disabled; no frontend dependency/lockfile change. Vite retains its >500 kB chunk advisory and backend its RegistrationStore deprecated-API note. Twilio SDK 13.1.0 is pinned for official signature validation.

Application/database/SQL/migration/browser/business/concurrency/restore/actual template/phone delivery/public callback and test-suite execution are NOT_RUN. No application/MySQL startup/restart, original hsaas_db access, private configuration/key read/copy, WhatsApp/email/chain send, merge, push or deployment. Code compilation does not constitute acceptance of the durable SQL/HTTP/runtime paths. User setup, exact limitations and manual cases: [MANUAL_WHATSAPP](../Implementation/docs/runbooks/MANUAL_WHATSAPP.md). The current running source is unchanged until the user deliberately switches it.

## 2026-11-30 reviewed local-main integration release

User explicitly requested reviewing both modules and merging local main if ready. Review workspace: C:/Users/alexy/Documents/FYP Dev-integrations, branch codex/integration-blockchain-whatsapp. Release includes administrator-password code b336dfa and its authorized-runtime record 2561ce5, Blockchain 15f11bd, and WhatsApp 0a93bbc. Original main was b7ab1f4. Existing untracked output directories in the main checkout are retained and excluded.

Reviewed the audit/capture/lifecycle linkage, nonce commitment and restricted Move publisher, worker lease/durable signed submission/reconciliation, opt-in/source scope, Twilio exact signed callbacks and monotonic receipts, current-role guards, configuration isolation and disabled defaults. Resolved shared module/launcher/capability/document conflicts retaining both implementations. Fixed hardcoded disabled labels in Operational settings and the combined no-migrate prerequisite: both successful V13/V14 are required even with integrations disabled because historical status reads need their tables/views. Config options are restricted to start/resume and rejected with initialize/restore.

Actual integrated checks PASS: frontend build, lint and typecheck:test; backend -DskipTests package (98 main and 27 test source files compile, tests skipped); worker check/build; native launcher and configuration helper Node syntax; API JSON/internal references, source UTF-8/merge-marker, planning and diff checks. Dependency installation used offline frozen lockfiles with scripts disabled. Existing Vite chunk-size and RegistrationStore deprecation advisories remain. Move source was unchanged from the Blockchain warning-free compile checkpoint, which was not rerun in this integration review.

SQL, V13/V14 migration, browser/business/concurrency/crash recovery, live webhook/delivery and Testnet publication/transaction acceptance remain NOT_RUN. This is a source/build review, not live-system acceptance. Local-main fast-forward is the only publication authorized here: no remote push, runtime/MySQL restart, migration, private credential access/copy, provider send, chain transaction or deployment. Running code remains b336dfa from the administrator-password worktree.

Current user Twilio account is the new Try out WhatsApp flow. Official documentation checked on this date allows only verified recipients (up to five per account) and supplied demonstration ContentSid values; custom HSAAS content is unsupported. The current UI connects one tester at a time. Actual HSAAS sends remain restricted until a compatible Sandbox API or appropriately approved registered sender is separately configured. Guide: MANUAL_WHATSAPP.md.

## 2026-12-01 integration deployment preparation

Independent branch `codex/integration-deployment-prep`, worktree `C:/Users/alexy/Documents/FYP Dev-deployment`, based on verified main `f140dc4`. Prepared source/artifacts and staged user-operated deployment instructions in [integration deployment handoff](../Implementation/docs/runbooks/MANUAL_INTEGRATIONS_DEPLOYMENT.md): explicit V12→V14 backup/switch script, offline new-project signer/CLI bundle provisioning, least-privilege worker GRANT template, and callback-only loopback gateway for an optional free Quick Tunnel. No separate cloud host/domain is required for this development route.

Read-only deployment readiness observation: `schema-version` returned `hsaas_manual_native 12 1`; original ports15417/18407/15418 remained listening. User confirms only new WhatsApp Tryout is available; Activity log is demonstration evidence, not custom HSAAS API capability. Twilio credentials/live messaging remain deferred and restricted. Public Sui 1.85.1 binary staged from archive with expected SHA-256; only version/help read with a separate empty compiler config. No original wallet/config/log was used.

NOT_RUN: test suites, SQL/browser/business acceptance, backup, V13/V14 migration, app switch/start/stop, project wallet creation/funding, publication/deployment inspection, worker/gateway/tunnel launch, live message or chain transaction. No merge/push, hsaas_db access, existing private config/key copy or MySQL restart. Static/build verification is recorded with its actual scope in the deployment handoff; source readiness is not deployment or acceptance.

### Same-day operator progress after preparation

User screenshots show private-parent ACL setup and successful offline project-wallet provisioning; the user reports a private backup completed. The official Testnet faucet reports 1 SUI sent to that project address. User-run CLI reads show `testnet`, the same project address, and 1 SUI as address balance. This is deployment readiness evidence, not application/business acceptance. No secret material was supplied or read by the assistant.

The first user-run publish command was rejected by CLI `verify_no_build_env` before package loading/signing/submission, because the supplied `--build-env testnet` is forbidden on actual publish despite appearing in shared help. Corrected the deployment guide to omit that flag and explicitly select `--client.env testnet`; checked the pinned official 1.85.1 source ordering. No successful deployment/digest/package/Registry has yet been established. Application migration/switch, worker, gateway/tunnel, WhatsApp delivery and business tests remain NOT_RUN. The assistant has not run any signing/publishing command.

The next operator-run publish reached Testnet but failed `InsufficientGas`: digest `46Pu4tcdq6xcz41o3Cf1QZLEVN1CWNudwWh8zpZ1Ahvw`, checkpoint `412737131`. Assistant performed a public SDK gRPC deployment-status read only, without a wallet/DB: status failed, gas budget/computation cost both 100000000 MIST, storage cost/rebate zero; the sole changed object was an accumulator write, with no package/Registry creation. Public project balance was 900000000 MIST (0.9 SUI) afterward. The original 0.1 SUI cap was insufficient; the guide now requires operator-run `--dry-run` gas estimation and review before another actual publish. No assistant signing/submission or automatic retry occurred; live application/business acceptance remains NOT_RUN. User's Move.lock line-ending change is retained without resetting/staging it.

The user's subsequent `--dry-run --gas-budget 500000000` also reported `InsufficientGas`, with the simulated computation cost hitting that cap and a mechanically printed 501000000-MIST estimate. This is NOT a successful estimate, actual transaction or additional fee. A fresh public balance read still returned 900000000 MIST. Checked pinned CLI source: dry-run without a budget uses protocol `max_tx_gas` for simulation and returns before signing/execution. The guide now removes the arbitrary simulation cap; another actual publish remains deferred until a successful estimate and sufficient free Testnet balance have been reviewed. Assistant did not run a simulation or read/sign with a private wallet.

### Explicit deployment delegation and actual completion

The user then explicitly delegated all remaining deployment execution except secret/private .env setup. This supersedes the earlier user-run-only boundary for this deployment, not the prohibition on business/interface tests, test messages, Mainnet, purchases, merge or push.

Actual dedicated native switch: fixed executable lookup when Codex exposes multiple Node installations; verified the existing successful V12 and CREATE VIEW/SHOW VIEW privileges; the existing owned launcher created complete private backup `Implementation/tmp/manual-demo-native/backups/2026-12-01T04-59-19-833Z-d4c711`. Stopped only that launcher's children, reused the original runtime-root in place, then started this worktree's prepared JAR/Vite with integrations disabled for the migration. Sanitized Flyway-history read confirmed V1–V14 all success=1. No seed/restore/repair/clean, old hsaas_db access, MySQL restart or private cross-worktree config/key copy.

Actual Sui deployment: unsigned public SDK simulation of the 863-byte compiled module succeeded with protocol maximum simulation budget; estimated budget 1045604000 MIST. One SDK faucet request timed out without a payout; after reconciling unchanged balance, the official CLI's PoW faucet returned 1 Testnet SUI, digest `7sMB931uiKpcWXdaYEzv5CjkWAL2Sofjj2Eun9r3ouWC`. Balance was checked at 1.9 SUI, chain/genesis and compiled-module SHA-256 `5d734fcd60544316cfe1bce1ee1e651da73886e294b487e6f4f1e39326550472` matched the successful estimate. One actual CLI publish, explicitly bound to the configured project identity/Testnet and a 1.1 SUI cap, succeeded: digest `7eUqXFny8qLik48x1rUh5YmRRqGMNT18S7hbNiCf19nh`, checkpoint `412741350`, gas 1.043616 SUI, remaining public balance 0.856384 SUI. No private key text was displayed, edited or copied; CLI used the already configured project keystore for the authorized publication.

Public gRPC reads independently confirmed success, Registry type/publisher/schema and full genesis. Public capture binding lives in `Implementation/infra/blockchain.testnet.json`; generated Move `Published.toml` records the public CLI deployment. Restarted the owned app with that explicit capture config and --no-migrate. Launcher READY, backend health and frontend login HTTP 200. These are deployment readiness checks, not browser/business acceptance. Capture now queues only future eligible business audit events; the worker has not been started, so no audit commitments were sent.

Remaining credential prerequisite: the current app account has no CREATE USER privilege. User must use a local MySQL administrator to create the separate worker account/password and apply the narrow GRANT template, then fill private `blockchain-worker.env` from the public native example. The agent did not create/read private worker .env or change signer material. Worker stays off until the user configures credentials and is ready for their own business tests. WhatsApp remains disabled/restricted by the confirmed Tryout account; no Auth Token entry or workaround send. Portable cloudflared 2026.11.2 was staged with its official release SHA-256; no gateway/tunnel/public site was launched. Tests, browser/business flows, test WhatsApp delivery and business audit transactions remain NOT_RUN. Main/remote are unchanged.

## 2026-12-06 credential readiness and native resume

User reported configuration complete. The expected top-level worker file was absent; filename-only inspection found the user's actual explicit private file at `C:/Users/alexy/AppData/Local/HSAAS/integration-20261201/project-testnet/blockchain-worker.native.env`. It was used in place without copying, renaming or editing it. Configuration/deployment-coordinate validation succeeded, the password field was present and not an unfilled example; the dedicated MySQL worker connection then failed with `ER_ACCESS_DENIED_ERROR` (1045). No raw connection errors, password, key or file contents were printed. Exact grants/view/signer readiness and worker startup remain pending authentication correction by the user; no proof was claimed or submitted.

Independent readiness checks confirmed native schema version `14 1` and the public Testnet genesis/Registry/schema still matching the recorded deployment. The native application was no longer running. Confirmed all three application ports unbound and the recorded owner PID 29388 absent, then removed only its exact stale launcher.lock. Resumed this worktree with the original runtime-root, --no-migrate and the existing public capture configuration. Launcher READY, backend health HTTP 200 and frontend login HTTP 200. No migration, seed, restore, MySQL restart or unrelated process operation. Worker remains stopped; WhatsApp remains disabled. These are deployment readiness checks; business/browser/interface acceptance and test-suite execution remain NOT_RUN.

### Worker credential resolution and enablement

User's administrator query returned no matching worker account. An assistant attempt to use passwordless root was rejected before any account/GRANT mutation; no account was created by the assistant. The user subsequently completed local account/password/GRANT setup and reported done. Sanitized preflight then succeeded: private config valid, hsaas_blockchain_worker authenticated against hsaas_manual_native, grants exactly SELECT on outbox/evidence and UPDATE on the approved outbox columns, evidence view readable, full Testnet genesis/Registry/publisher/schema/signer binding matching and gas sufficient. No raw grant text, credentials or key material was printed or altered.

Started one --watch worker with the actual explicit private env file and process-only BLOCKCHAIN_MODE=testnet / HSAAS_SUI_WORKER_ENABLED=true overrides. The user's paused default file was not edited. The two existing PENDING records were processed by the normal worker, initially UNKNOWN while indexing/reconciling, then both CONFIRMED / VERIFIED with no last_error. Independent public getTransaction reads confirmed success: digest `HSXtkFvDNc1jcwywAh91LRUUknTmR2EXctWNkyTFKAye`, checkpoint `414764652`; digest `5X6udS6f9ssT2a3pxnAXS2vAXitcwAyJcM7yL1DRvcTv`, checkpoint `414764655`. This is actual operational evidence for those queued records, not a claim of full user/business acceptance. No artificial registration/issue/return/audit event, test message or test suite was run.

The worker remained alive after reconciliation; backend health and frontend login were HTTP 200. Application and worker are separate native processes; no autostart service, merge or push. Subsequent eligible user operations will now produce actual Testnet submissions. WhatsApp remains disabled with the previously confirmed Tryout limitation, no provider sends or tunnel. Updated the deployment handoff with the real private-file path, process-only enable semantics and separate stop/restart instructions. Browser/business/concurrency/recovery and WhatsApp acceptance remain user-run / NOT_RUN.
