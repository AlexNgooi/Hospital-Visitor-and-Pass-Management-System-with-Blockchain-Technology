# Sui Testnet：本机实现与启用边界

当前分支的 Pass token 与本地审计方案见[运行指南](../Implementation/docs/runbooks/MANUAL_PASS_TOKENS.md)。以下为 V13 历史说明。

更新：2026-11-30。本分支已实现 Blockchain 源码，默认仍 disabled。没有执行 V13、运行应用/数据库/worker、配置项目签名钱包、发布 Move 或提交项目交易。当前交付状态与检查范围见 [10](10_BASELINE_REVIEW.md)，完整启用/恢复/手测见 [MANUAL_BLOCKCHAIN](../Implementation/docs/runbooks/MANUAL_BLOCKCHAIN.md)。

## 已确认范围与当前实现

- System audit 仅选明确 action/target allowlist：账号创建、Active/Inactive、角色和密码变更，pass 新增/受控状态变更，地点/类别/期限规则变更；不把报告、个人资料 reveal、底层扫描及所有日志无差别上链。精确清单以 runbook 和 BlockchainCapture 为准。
- Pass transaction 使用同一 audit eventId，关联 pass/assignment/registration、发放/实际归还时间、期限、状态与独立 issuedBy/returnedBy；两个视图不重复提交。Counter staff 是账号角色，不重建 counter。LOST 关闭不是实际归还。
- 私有数据库保存固定 canonical snapshot、32-byte nonce 和随机 actor mapping。密码及 hash、姓名、IC、MRN、电话、患者/登记原文不进入快照或链；链只有随机 event/actor 标识和 commitment/schema。配置绑定 full genesis/package/registry，核验还检查实际 registry 类型、publisher 和 receipt。
- LocalAuditPort 与业务同事务写 V13 durable outbox；disabled 不写 queue/mapping；旧事件不补发。worker 使用 45-second lease/fencing，释放数据库锁后才签名/查询/提交。签名 bytes/signature/digest 在提交前持久保存；UNKNOWN 先对账，只有显式恢复命令可重播原签名原 digest，不重签。
- ADMIN 的 proof read/verify/retry 已接入 System audit，显示实际状态、错误、deployment、checkpoint 和发还经办职员；配置完成不等于链成功。新接口由 [实体 Pass 活动](../Implementation/docs/runbooks/MANUAL_PASS_TOKENS.md) 描述，既有基础生成镜像不改写。
- 本机 Node/官方 SDK/CLI 访问远程 Testnet，不自建 fullnode/validator、不引入容器、Mainnet或真实币。Testnet 可清空，数据库/匹配证据备份不可替代；证明不能独立证明实体交付。

## 工具与钱包

SDK 锁定 @mysten/sui 3.0.1，使用官方 gRPC，mysql2 3.24.6；CLI 为官方 testnet-v1.85.1，Move.lock 锁定 framework revision。worker typecheck/build 和空隔离 keystore 下的 Move 警告零容忍编译已完成；实际 Testnet/SQL/业务验收 NOT_RUN。首次 CLI 编译意外生成的临时未注资钱包及日志需要用户清理，详见 runbook；它未用于任何链操作，不是项目钱包。

用户已通过 Google 登录创建 Slush 个人钱包并从 faucet 取得 1 Testnet SUI；这是外部准备，不代表项目签名钱包已经配置。项目使用另一个专用 Ed25519 钱包，私钥只在本机明确指定的仓库外私密文件；不向聊天粘贴私钥/助记词。后端和原生启动器只接收公共部署坐标；worker 独立显式启用并持有 signer。

本模块保留 V13，WhatsApp 保留 V14；不实施或调用另一个 chat 的 Twilio 模块，不合并/推送/执行迁移或重启服务。原生启动器新增 --blockchain-config，未提供仍 disabled。历史本地事件不自动补发；旧部署的行不能静默改指新部署。

## 官方依据（2026-11-30核对）

- [官方 gRPC 客户端](https://sdk.mystenlabs.com/sui/clients/grpc) 与 [执行结果语义](https://sdk.mystenlabs.com/sui/clients/executing)。已安装官方 SDK 的类型用于核对 3.0.1 实际接口；不继续使用已退役的 SuiClient/JSON-RPC 设计。
- [Dynamic fields](https://docs.sui.io/develop/objects/dynamic-fields)：按 registry + vector eventId 存唯一 Receipt。
- [Testnet CLI 1.85.1](https://github.com/MystenLabs/sui/releases/tag/testnet-v1.85.1)、[安装](https://docs.sui.io/getting-started/onboarding/sui-install) 与 [CLI](https://docs.sui.io/references/cli/client)：本机工具，不需要自建节点。
- [官方 faucet](https://faucet.sui.io/)：只用 Testnet 测试 SUI。完整 genesis digest 使用 SDK gRPC 返回的 base58 值，与旧 CLI 短 hex 值分开。
