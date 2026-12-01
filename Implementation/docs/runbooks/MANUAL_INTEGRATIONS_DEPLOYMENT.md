# 本机接口部署交接：Sui Testnet 与 WhatsApp

2026-12-01。本次源码基于本机 main `f140dc4`，独立分支 `codex/integration-deployment-prep`，工作目录 `C:/Users/alexy/Documents/FYP Dev-deployment`。这份指南按阶段执行，每次只推进当前阶段。完整业务验收仍由用户执行，分别见 [Blockchain](MANUAL_BLOCKCHAIN.md) 和 [WhatsApp](MANUAL_WHATSAPP.md)。

准备后的用户进展：已创建/备份项目钱包并领取 1 Testnet SUI。首次命令因 `--build-env` 被拒绝；第二次真实部署交易因 0.1 SUI gas cap 不足而失败，消耗 0.1 Testnet SUI，目前余额 0.9，未创建 package/Registry。下文增加用户运行的 gas 估算阶段，再决定实际发布上限；助手没有重发交易。其余 NOT_RUN 描述保留准备阶段的执行范围，当前状态见 [baseline operator progress](../../../planning/10_BASELINE_REVIEW.md#same-day-operator-progress-after-preparation)。

## 当前准备与实际部署

| 范围 | 2026-12-01 核对结果 |
|---|---|
| 原应用 | 15417 / 18407 / 15418 仍有原进程监听；未停止或替换 |
| 专用库 | 只读 `schema-version` 返回 `hsaas_manual_native 12 1`；V13/V14 未执行 |
| 新版产物 | 本 worktree frontend、backend JAR/classpath、worker 已准备；不是正在运行的版本 |
| Sui 工具 | 本 worktree `tmp/sui-toolchain/sui.exe` 为 `1.85.1-25e8dad32548`，从 SHA-256 已匹配的官方公开归档提取；没有复制旧配置/钱包/日志 |
| 项目 signer / Move 发布 | NOT_RUN；Slush 个人钱包不能作为已配置的项目 signer |
| WhatsApp | 用户确认只有新版 Try out WhatsApp，继续 TRYOUT_RESTRICTED；不要求现在填写 Token |
| 公网入口 | 限定路径 gateway 源码已准备；gateway、cloudflared、隧道均未启动 |

本轮只做源码、语法、类型、lint、构建和上述只读部署状态检查。没有执行测试套件、SQL 测试、浏览器/业务、消息发送、链交易、迁移、备份或应用切换；不能据此写真实验收 PASS。

实际静态/构建检查 PASS：frontend frozen install、build/lint/typecheck:test（只编译测试类型，不运行测试）；backend `-DskipTests package dependency:build-classpath`；worker frozen install/typecheck/build；Node syntax；PowerShell parser；planning 文档路由与 `git diff --check`。新增 provisioning 最初的 SDK 字段名类型错误已按锁定 SDK 修正为 `scheme`，重新类型检查/构建通过。仍有既有 Vite >500kB chunk 提示和 RegistrationStore deprecated API 提示。新脚本与钱包工具实际执行均 NOT_RUN。

## 第一阶段：用户创建项目 signer（离线，不花 gas）

先只执行本节。不要提供 Google 密码、Slush 私钥或助记词。工具直接生成新的专用 Ed25519 身份，同时准备 worker key 和仅含该身份的 Testnet CLI keystore；不会读取/导入现有密钥，不会联网。

在普通 PowerShell 执行；若目录已经存在，先停下核对，不删除/覆盖现有钱包：

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-deployment/Implementation/sui-worker'
$privateParent = Join-Path $env:LOCALAPPDATA 'HSAAS/integration-20261201'
New-Item -ItemType Directory -Path $privateParent -ErrorAction Stop | Out-Null
$projectOwner = [Security.Principal.WindowsIdentity]::GetCurrent().Name
icacls.exe $privateParent /inheritance:r /grant:r "${projectOwner}:(OI)(CI)F"
if ($LASTEXITCODE -ne 0) { throw 'Private directory ACL failed; stop before creating keys.' }
node dist/provision.js (Join-Path $privateParent 'project-testnet')
```

完成标志：输出 `Project Testnet address: 0x...` 和 `Offline bundle complete`；目录中存在最后写入的 `wallet-public.json`。只可分享这个公开地址。`project-testnet.key` 和 `sui.keystore` 都含同一项目私钥，必须私下备份；两者都不要打开截图/粘贴到聊天。应用 native backup 不包含它们。失败会保留部分文件，先本机核对，不盲目重跑或创建替代身份。

下一步由用户在 [官方 faucet](https://faucet.sui.io/) 选择 **Testnet** 并为这个新的公开地址领取测试 SUI。之前 Slush 地址的余额不会自动转到这里，不需要购买或发送 Mainnet 资金。

## 第二阶段：用户检查身份并发布 Move（真实部署交易）

仅在第一阶段完成、私下备份好钱包且项目地址已获 Testnet gas 后进行。以下命令不会读取默认 Slush/CLI 钱包，始终显式选择刚生成的 client.yaml。CLI 使用 [官方发布命令](https://docs.sui.io/references/cli/client)。固定 1.85.1 的 publish help 虽列出共享 build flags，但实际 publish 明确拒绝 `--build-env`，必须通过 client 的 Testnet 环境选择发布目标；见 [固定版本参数检查](https://github.com/MystenLabs/sui/blob/testnet-v1.85.1/crates/sui/src/client_commands.rs)。准备阶段未执行 publish 或 dry-run。

```powershell
$releaseRoot = 'C:/Users/alexy/Documents/FYP Dev-deployment'
$suiExecutable = Join-Path $releaseRoot 'tmp/sui-toolchain/sui.exe'
$projectDir = Join-Path $env:LOCALAPPDATA 'HSAAS/integration-20261201/project-testnet'
$clientConfig = Join-Path $projectDir 'client.yaml'
$projectAddress = (Get-Content -LiteralPath (Join-Path $projectDir 'wallet-public.json') -Raw | ConvertFrom-Json).address
if (!(Test-Path -LiteralPath $clientConfig -PathType Leaf)) { throw 'Missing explicit project client.yaml; stop.' }
& $suiExecutable client --client.config $clientConfig active-env
& $suiExecutable client --client.config $clientConfig active-address
& $suiExecutable client --client.config $clientConfig envs
& $suiExecutable client --client.config $clientConfig gas
```

这些是用户执行的身份/部署就绪读取，不是业务测试。逐项检查：active-env 为 `testnet`；active-address 与 `$projectAddress` 完全相同；唯一 RPC 为 `https://fullnode.testnet.sui.io:443`；gas 非空。出现自动生成钱包提示、Mainnet、另一个地址、RPC 或任何失败，立即停下。不要继续粘贴发布命令。

先由用户执行发布费用估算，明确带 `--dry-run`：不提交链交易、不消耗 gas，不是业务验收或测试套件。不要人为指定 `--gas-budget`：已知 0.5 SUI 模拟上限也不足。固定 CLI 会在 dry-run 缺省预算时采用链上协议最大模拟预算，并在签名/执行路径之前返回。保留输出并检查估算状态与 gas；失败的 dry-run 输出不是有效预算，模拟显示的扣款/对象/digest 不代表链上真实变更。

```powershell
& $suiExecutable client --client.config $clientConfig --client.env testnet publish `
  --warnings-are-errors --dry-run --sender $projectAddress `
  (Join-Path $releaseRoot 'Implementation/move/hsaas_audit') `
  2>&1 | Tee-Object -FilePath (Join-Path $projectDir 'publish-estimate-auto.txt')
```

只有估算明确成功且用户核对 gas 成本/余额之后，才决定下一次实际部署预算，并在同一个 PowerShell 设置整数 `$reviewedBudgetMIST`。预算必须覆盖成功估算并不超过余额；若余额不足，由用户通过官方 faucet 免费领取，不购买或转移个人钱包资金。实际发布会签名并花费 **Testnet** gas；失败也可能消耗 gas。不能沿用下面未赋值的变量、旧失败预算或凭余额足够就跳过估算。不会插入业务审计事件或运行 worker。

```powershell
& $suiExecutable client --client.config $clientConfig --client.env testnet publish `
  --warnings-are-errors --gas-budget $reviewedBudgetMIST `
  --sender $projectAddress --json (Join-Path $releaseRoot 'Implementation/move/hsaas_audit') `
  > (Join-Path $projectDir 'publish-result.json')
if ($LASTEXITCODE -ne 0) { throw 'Publish failed/uncertain. Inspect the retained result; do not publish again blindly.' }
```

完成标志：结果为 successful transaction；记录发布 digest、Published Package ID、该 package 下创建的共享 `audit::Registry` object ID、UpgradeCap object ID。CLI 成功退出本身不足以代替检查 effects。不要选 UpgradeCap 作为 Registry。结果不确定时先查询原 digest，不重复发布。保留 UpgradeCap 在项目钱包，后续升级另行评审。

把公开 Registry ID 填入 `$env:SUI_REGISTRY_ID` 后，在本 worktree `Implementation/sui-worker` 执行 `node dist/inspect.js`。这是公开 Testnet 读取；输出的 `type` 必须是新 Package ID 的 `::audit::Registry`，publisher 必须等于项目地址，schema 为 1。保存其完整 base58 `chainIdentifier`，不使用 CLI 的短 chain ID。该读取及所有链部署仍是用户执行项，当前 NOT_RUN。

## 第三阶段：用户备份并切换 V13/V14（一次性）

两个模块即使 disabled 也需要 V13/V14。先在本机 MySQL 管理工具中核对固定库 `hsaas_manual_native`、当前账号和授权；迁移账号需要该库的 `CREATE VIEW`，后续 mysqldump 需要 `SHOW VIEW`，另有既有建表/ALTER/读写权限。DBA 只在这个库补齐缺少的权限，不授权全局、不连接 `hsaas_db`。不要把数据库密码写到命令行。

切换期间暂停本机业务操作，保持原 launcher 可用以生成切换前备份；不要同时从其他终端启动/停止应用或执行迁移。

本次已准备以下 **用户运行** 命令，它会创建完整私有备份，核对 complete marker/SQL/key 文件，停止原 launcher 所属应用，再启动新产物并让 Flyway 顺序安装 V13/V14。MySQL 服务不停止；原配置/keys/control 原地复用，不复制到 worktree。两个接口仍 disabled。

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-deployment'
& './Implementation/scripts/switch-native-integrations.ps1' `
  -RuntimeRoot 'C:/Users/alexy/Documents/FYP Dev/Implementation' -ApplyV13V14
```

保持此终端打开。完成标志：先有 `Verified private backup`，再有 launcher `READY`。在第二个终端执行：

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-deployment'
node Implementation/scripts/manual-demo.mjs schema-version --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
```

应返回 `hsaas_manual_native 14 1`，并由用户核对 Flyway history 的 V13、V14 都成功、无失败记录。该脚本只接受迁移前 V12，不用于后续重复启动。如果失败，保留备份/日志/keys，MySQL DDL 可能部分生效；不自动 repair、clean、restore、重跑或降级旧 JAR。完整恢复需单独计划并由用户执行，不能把旧 JAR 当成数据库回滚。

## 第四阶段：填写配置，先保持 worker 关闭

仅复制公开空模板至第一阶段的私密父目录，不复制其他 checkout 的私有配置。用本机文本编辑器填写，秘密不进聊天/命令行/前端/截图。

| 私密文件（位于 `%LOCALAPPDATA%/HSAAS/integration-20261201`） | 从哪个公开模板创建 | 字段与完成标志 |
|---|---|---|
| `blockchain-capture.json` | `Implementation/infra/blockchain.example.json` | `mode=testnet`；`chainIdentifier` / `packageId` / `registryId` 使用第二阶段公开检查值 |
| `blockchain-worker.env` | `Implementation/sui-worker/.env.example` | `BLOCKCHAIN_MODE=testnet`；`HSAAS_SUI_WORKER_ENABLED=false`；相同三坐标；`SUI_SIGNER_FILE` 指向 `project-testnet/project-testnet.key`；`SUI_WORKER_DB_NAME=hsaas_manual_native`；实际端口；独立 worker 用户/密码 |
| `.env.whatsapp.json`（当前暂缓） | `Implementation/infra/.env.whatsapp.example.json` | 新版 Tryout 不支持真实 HSAAS 内容，当前无需提供 Token 或启用；将来能力确认后才填 |

DBA 在本机管理工具创建独立 `hsaas_blockchain_worker` 账号，Host 为 `127.0.0.1`，用私下选择的独立密码；然后审阅并执行 [最小权限 SQL](../../infra/blockchain-worker-grants.example.sql)。该文件没有 CREATE USER/库，也未执行；不授予原始访客/账号表权限。用户可用管理工具核对该账号 grants，不能用 root/app 账号替代。

配置不会自动启用外部调用。待用户准备好开始自己的链测试，再停止 app，以相同 runtime-root、`--no-migrate --blockchain-config <私密文件绝对路径>` 启动；`--no-migrate` 只在 V13/V14 已成功后使用。capture 开启后，后续业务操作会创建持久队列；即使 worker 暂停，之后启用时仍会处理这些启用后记录。旧的启用前历史不补发。

```powershell
Set-Location -LiteralPath 'C:/Users/alexy/Documents/FYP Dev-deployment'
node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'
# Wait for the owned launcher to release its lock before starting the next foreground process.
$captureConfig = Join-Path $env:LOCALAPPDATA 'HSAAS/integration-20261201/blockchain-capture.json'
node Implementation/scripts/manual-demo.mjs start --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation' --no-migrate --blockchain-config $captureConfig
```

用户要开始真实链提交时，才在私密 worker env 中把 `HSAAS_SUI_WORKER_ENABLED=true`，从本 worktree `Implementation/sui-worker` 运行：

```powershell
$workerConfig = Join-Path $env:LOCALAPPDATA 'HSAAS/integration-20261201/blockchain-worker.env'
node --env-file=$workerConfig dist/main.js --watch
```

Ctrl+C 只停止 worker；应用与 MySQL 继续运行。停止应用：从本 worktree 根运行 `node Implementation/scripts/manual-demo.mjs stop --runtime-root 'C:/Users/alexy/Documents/FYP Dev/Implementation'`。暂停全部链活动需要停止 worker，并在下次 app 启动时不传 capture 配置；保留现有队列/部署绑定。

## WhatsApp 后续阶段：能力确认后才部署回调

用户 2026-12-01 已确认目前只有新版 Try out WhatsApp。[官方说明](https://www.twilio.com/docs/usage/trials/try-out-whatsapp) 只允许 supplied ContentSid；没有自定义 Body/ContentVariables。Activity log 和收到 Appointment Reminders 只证明演示通路，不证明 HSAAS 消息可用。部署整站不会解除限制。不购买号码、不升级付费、不用演示模板冒充 pass 详情。

如后续获得可用的传统 Sandbox API，才按 [WhatsApp 配置表](MANUAL_WHATSAPP.md#private-configuration) 本机填写 SID/Auth Token/from 等字段：`accountType=sandbox-api`、`deliveryMode=session`、`contentSid` 留空、`workerEnabled=false`。Auth Token 在 Twilio Console 的 Account credentials 本机查看，只写进上述私密 JSON。正式获批 HSAAS 模板是另一种模式，须另行确认费用/审批；不自动切换。

免费临时 HTTPS 入口采用 [Cloudflare Quick Tunnel](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)，不需要域名/Cloudflare 账号。它的 hostname 每次重启改变、无 uptime 保证。电脑必须保持运行。当前未安装/启动 cloudflared；用户到此阶段可用官方 Windows 包 `winget install --id Cloudflare.cloudflared --exact`，核对安装提示。

从本 worktree 根，在单独终端手动启动限定入口：

```powershell
node Implementation/scripts/whatsapp-webhook-gateway.mjs --serve
```

再在另一个终端启动 tunnel，**只连 gateway 15419**：

```powershell
cloudflared tunnel --url http://127.0.0.1:15419
```

gateway 只允许 POST `/api/integrations/whatsapp/inbound` 和 `/api/integrations/whatsapp/status/<UUID>/<UUID>`，保留 form 原字节及 X-Twilio-Signature；其他路径、query、方法全部拒绝，后台仍负责验签/账号绑定。它不会公开 staff/Admin/登录/健康页面。不加邮件登录/JS challenge，否则 Twilio 无法回调。不要直接 tunnel 到 15417、18407 或控制端口。

将生成的 HTTPS origin（无尾斜线）写入私密 JSON `callbackBaseUrl`；Twilio 的 Inbound → Auto-Reply → Custom（新版）或 Sandbox settings → When a message comes in（兼容 Sandbox）设 POST `https://<origin>/api/integrations/whatsapp/inbound`。StatusCallback 由应用按真实 job/attempt 自动提供，不编造 UUID/通用回调。修改 origin 后必须手动重启 backend 读入配置，同时更新 Twilio；不能让带旧 callback URL 的任务继续派发。每次重开临时 tunnel 都需复核。

用户在受支持账号完成能力与回调配置后，才开启 WhatsApp worker。后续新建且主动 opt-in 的 assignment 会触发真实消息；旧记录不补发。Inbound 需要用户手机主动发送以建立真实 24h session，gateway 不代发回复。只关闭 tunnel 不会停止 worker 发送；暂停发送需 `workerEnabled=false` 并手动重启 app。Ctrl+C 分别停止 tunnel/gateway。手机扫码访问整站是另一个部署范围，当前未公开 QR/注册站点。

## 用户自行测试的顺序与通过标志

1. 先完成迁移和默认 disabled 启动；检查原本本机功能，再检查新状态页。READY/HTTP 200 仅代表启动就绪。
2. Sui：公开检查 package/Registry/publisher/genesis → 开 capture → 用户自行操作 → 开 worker → 检查相同 eventId 的实际 digest、CONFIRMED 与 VERIFIED。System/pass 两处不能重复交易；UNKNOWN 不盲目重发。完整项见 MANUAL_BLOCKCHAIN。
3. WhatsApp：当前先确认 TRYOUT_RESTRICTED；兼容账号后再验证 inbound/回调 → 用户新建 consent/assignment → 开 worker → 核对真实 HSAAS 内容及实际 DELIVERED。ACCEPTED 或 Console 演示消息不等于通过。完整项见 MANUAL_WHATSAPP。

以上真实执行/业务结果全部 **NOT_RUN**。本指南不预先确认账号升级、Webhook 可达、合约发布、链验证、消息送达或恢复成功。
