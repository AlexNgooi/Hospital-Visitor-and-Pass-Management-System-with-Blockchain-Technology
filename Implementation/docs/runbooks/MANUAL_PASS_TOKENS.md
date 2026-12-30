# 实体 Pass 活动与 Testnet 切换

## 2026-12-30 本机运行

本机已安装 V15，使用 [hsaas_pass](../../move/hsaas_pass/Published.toml) 的 Testnet 发布版本。原 runtime-root、患者查询配置和专用 worker 原地使用，启动参数为 --no-migrate。已通过三张试点卡的 27 条活动核验，再补齐其余 73 条。逐卡读取链上对象和活动，确认 14 个独立 token、100 条活动、47 条旧凭证关联和 53 条历史补录。32 条旧凭证的交易详情不可用，保留 RECEIPT_ONLY 标记。新活动采用同一实体卡的连续序号。System Audit 只存本地。

本机现有部署无需重复发布、迁移或补录。管理员可在 Pass details 查看活动，按卡进入本地审计。Pass settings 仅保留默认归还期限，地点在 Destination management 管理。工作人员的列表、历史和归还确认使用实体卡号，CSV 保留借用编号。访客手机支持本地 01、1、601 和带 + 的国际格式。浏览器和业务手测由用户执行。

## V14 本地兼容与手测

V14 兼容模式使用原始生命周期和改名记录，管理端 Pass details 按创建到最新顺序分页。旧交易摘要取自本地 V13，独立 token 确认数单独显示。System Audit 只读本地记录。旧 worker 文件启动时只检查数据库连接。测试时先查看 exec-1 的 13 条活动、exec-2 的 13 条活动和 vend-123 的创建记录。Open Audit 按实体卡过滤所有日期。新增、借还、停用、恢复和跟进后刷新详情，检查完整时间线和原本的权限保护。

## 其他环境经单独授权后的切换

1. 经授权备份并核对完整标记，停 owned 应用及旧 worker。确认旧队列没有待发送或结果未知的 Pass 事务。复核 V15 存储过程权限及 MySQL 版本，在获准的专用环境执行前向迁移。旧 V13 记录仅用于关联。
2. 单独批准发布新 Move 包 hsaas_pass 后核对 Testnet 网络、PassIndex 类型和发布账户。使用新的私有 worker 配置，SUI_PACKAGE_ID 为新包，SUI_REGISTRY_ID 为新 PassIndex，SUI_PASS_TOKENS=true。保留原配置和密钥。参照 [worker 授权](../../infra/pass-token-worker-grants.sql)，独立 worker 账户需要读 pass_tokens、pass_activities，更新 pass_tokens 的 token_id、confirmed_count 及 pass_activities 的状态、重试、租约、签名、交易和确认列。移除旧队列写权限。
3. 使用受控环境加载明确选定的新 worker 文件。历史命令需要 BLOCKCHAIN_MODE=testnet、HSAAS_SUI_WORKER_ENABLED=true 和 SUI_PASS_TOKENS=true。以下命令在 Implementation/sui-worker 下执行，第二个参数是原 runtime-root 下 infra/.env.native.json 的绝对路径。不要在命令或日志中放入凭据。
   - `node dist/history.js --preview <native-config>` 只读检查源数据、旧凭证和新部署，输出清单摘要。按盘点核对 14 张、100 条、47 条旧凭证及 53 条补录，有新增时单独核对。
   - `node dist/history.js --stage <native-config> <fingerprint>` 仅写本地映射和暂停队列。必须在业务停止时执行。按原始事件去重，核对最新清单和序号。再次预演后可恢复中断的准备工作。
   - `node dist/history.js --release <native-config> vend-123` 仅释放指定卡，实际发送由已授权 worker 执行。先试点 vend-123，随后 exec-1、exec-2，再逐卡核对其余卡。释放后按原 runtime-root、患者配置和新 worker 配置以 --no-migrate 启动。
4. 以 Object ID 检查动态字段中的序号及摘要，并核对本地 pass_activities 与 pass_tokens。旧凭证只读核对，交易详情缺失单独标识。已确认活动不能重复创建。出现 UNKNOWN 或 BLOCKED 时暂停该卡，保留签名和摘要，结合链上对象对账后再决定恢复。禁止清空队列或重建标识。
5. 已上线的新卡由业务事务登记并自动排队。新活动不依赖管理员点击验证。浏览器、SQL、迁移与链上验收需单独执行。
