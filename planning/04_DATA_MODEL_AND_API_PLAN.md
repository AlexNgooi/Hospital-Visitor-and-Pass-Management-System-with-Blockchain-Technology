# 数据、API 与事务契约

2026-12-08 Pass recent-events increment: GET /api/admin/cards/{id}/recent-events retains current ADMIN authority/epoch and card environment guards with no-store. It selects the newest ISSUED, RETURNED and CARD_REGISTERED independently across the complete lifecycle_events history, ordered occurred_at DESC/id DESC, returning at most three id/eventType/occurredAt rows; absent types are omitted. The Admin modal shows summary/time and directs full details to Audit, preserving pending/UNKNOWN navigation guards. Existing history/staff feeds, audit/evidence, schema and all writes are unchanged. [API](../Implementation/docs/api/card-recent-events.openapi.json).

2026-12-08 patient database source increment: explicit local-only `hsaas_patient_dummy.penjaga_patient_lookup` access uses a separate view-only account/pool outside application transaction locks. Exact MRN lookup selects patient_name/ward_code/bed_number; HSAAS supplies its matching active Ward label. Source view filters current open admissions; same patient MRN can span distinct admission numbers. Current MRN field rule is MRN with 1–25 ASCII letters/digits/hyphens and an alphanumeric first character; leading zeroes remain. Historical v1/v2 fields and replay encodings stay unchanged. Existing proof scope/context/adapter/schema/expiry and manual staff approval boundaries remain; submission consumes the at-most-five-minute snapshot without a second source query under locks. Compatibility mode/source remain mock/SYNTHETIC while stored patientSource is PATIENT_DATABASE_SYNTHETIC. No app migration, dataset rewrite, clinical/public-list endpoint or real hospital integration. [API increment](../Implementation/docs/api/patient-lookup.openapi.json) / [operator rollout](../Implementation/docs/runbooks/MANUAL_PATIENT_DATABASE.md).
2026-12-07 shared issue deadline supersedes per-pass selection for new commands: one ISSUE/APPROVE_ISSUE operation uses one explicit UTC dueAt for every passes[] entry, or null on every entry. The existing per-entry wire shape and canonical encoding remain for compatibility; a new mixed-deadline batch fails DEADLINE_INVALID after successful-replay lookup, rolling back any approval/issue mutation. UI converts the chosen MYT wall time once and copies the same instant/null to every selected pass. Existing successful idempotency results, historical assignment deadlines, per-pass return/lost/overdue records and later independent issue operations are not rewritten. No schema or Blockchain protocol change.

2026-12-07 destination automatic audit: POST /api/admin/destinations accepts code/name/kind; PATCH /api/admin/destinations/{id} accepts version/name/active/kind. Client reason/action fields are not accepted. The service compares normalized input with the version-checked locked row, then atomically saves one new version, ADMIN_CHANGED/proof capture and one history row containing all applicable finite destination_actions in current_value JSON. Creation records ADD_DESTINATION; edits record UPDATE_DESTINATION_TYPE, CHANGE_DESTINATION_NAME and DESTINATION_ACTIVE/DESTINATION_INACTIVE only for actual differences; a no-change edit is a no-op after authority/version validation. Existing reason_code is assigned internally using its existing constrained vocabulary, with no DDL/history rewrite. Audit events optionally project recordedActions from the exact entity/version/actor history match without modifying safe_snapshot, canonical evidence or Blockchain protocol. API details: admin-management.openapi.json and audit.openapi.json under Implementation/docs/api. Category and return-rule reason requirements are unchanged.

2026-12-07: WhatsApp functionality is removed from main. Existing V14 migration bytes and database tables/history are retained without mutation. Registration keeps the retired v4 encoder solely for already-successful command replay and rejects new opt-in properties after replay lookup. Reserved capability fields return NOT_ENABLED/null. No active notification read/write/send API or CSRF exemption remains; the incremental WhatsApp OpenAPI is archived with its implementation.

## 2026-12-06 Overview 图表投影（无 wire 或数据变更）

继续使用受 ADMIN 授权的现有 reports 聚合：day/category 来自日期范围内 submitted_at，dayIssued 来自 issued_at，dayReturned 仅 closure_reason=RETURNED 的 returned_at；库存 available/issuedCards/lostCards/disabledCards 是现有类别范围内当前快照、不使用日期/地点。前端只改变折线/环形图和纵向布局；零分母不产生百分比，零类别仍保留，LOST 不合并进实际归还。PNG 使用点击时同一已呈现快照的四张 SVG（含环形图图例）并保留 CSRF chart-exports 审计、过期/权限/重复点击限制。CSV、查询参数、后端、迁移、链/通知边界不变。

## 2026-12-06 audit context 与类型化快照

沿用现有 audit_events.snapshot_version / safe_snapshot JSON；未来 v2 仅新增经有限值验证的 canonical pass code、系统生成的借用/登记 reference、category 与 before/after role，不迁移或重写旧行。Blockchain canonical/Move 协议不变，既有 worker 对冻结 JSON 精确核验，capture allowlist 不扩展。

GET audit-events 以有界 owner read facets 组合可读对象，标记 RECORDED / REFERENCE / CURRENT / UNAVAILABLE；registration facet 不读取 form JSON，列表不含访客姓名。POST `/api/admin/audit-events/{UUID}/details` 只接受空对象，保留 ADMIN/current-session/CSRF/no-store，按实体+版本+actor关联配置历史，明确选择后才经注册 root 读取姓名并同事务记 REPORT_VIEWED 后返回。角色/状态/未来 staff display name 的本地变更历史不含 credential/hash，姓名变更值不加入链快照。接口见 [audit.openapi.json](../Implementation/docs/api/audit.openapi.json)；不改变业务请求/幂等 encoding、发还事务或既有迁移。

更新：2026-11-10。当前主流程为 R01–R03 的新表单、手动库存、多 pass 与可选期限。业务来源见 [03](03_REQUIREMENTS_AND_TEST_PLAN.md)，结构边界见 [02](02_TECHNICAL_ARCHITECTURE.md)。

V1–V9 已存在于 `Implementation/backend/src/main/resources/db/migration/`；不改已应用 SQL、不预留虚构 V10、不自动执行迁移。实际执行和当前源码交付分开记录。旧 schema、扫描来源和已有记录必须兼容读取；下文旧 scan 协议仅用于已有迁移/记录兼容，不是新办理入口。通知/链状态机是未来协议，当前不创建任务。

实际 wire 以 controller、前端 feature contracts 和 `Implementation/docs/api/openapi.json` 为准。下面保留当前仍适用的安全/幂等/QR契约以及已审阅 R01–R03 决定，删除过时发卡请求示例和聊天执行台账。

### 新字段和 MRN 查询

新 form schema 必须版本化；Penjaga 加 current address 和条款 acknowledgement，姓名/电话/证件/MRN 由 visitor 填，patient name/ward/bed 从受控 mock lookup 取得。Executive 改为 name、IC/Lesen type+number、phone、ward、patient name；Vendor/Contractor 为 name、IC、phone、company、多个 locations。旧 relationship/organisation/contactPerson/purpose 不再是新表单必填；历史按原 schema 读取，不能重新解释或删除。

Penjaga仅IC，Executive可IC/Lesen；当前schema为manual-registration-v2，IC为12位数字、Lesen为5–30字符白名单，具体校验由RegistrationFields维护；旧 TEST_ID/DEMO 输入限制保持旧版本语义。演示 fixtures 一律合成数据，不能把允许新字段的设计当成真实资料采集/保留批准。

保留 `POST /api/public/mrn-validations` 的职责边界，当前输入为有效 formContext + visitor 输入 MRN，不要求 visitor 先手动选 ward 才能查。成功响应包含 safe feedback、source/mode、最少 patient name/ward/bed、验证凭据及 expiry；不可用字段明确 nullable。当前受控mock响应包含最少患者姓名/ward/bed与绑定proof，实际字段由RegistrationService及前端contracts维护；不向一般列表/报表泄露患者资料。

凭据必须绑定 anonymous scope、原 formContext、MRN fingerprint、最少患者结果、adapter/schema version 和 expiry；MRN/context 变化或凭据过期不得沿用旧结果。服务端提交不能信任 caller 自填 patient name/ward。lookup 需要有效 grant/CSRF/限流，不提供 public patient list；mock miss/timeout 不伪造字段，保留旧人工核实路径。mock 结果仍不满足 staff verified predicate，不进入日志/QR/原文审计。

条款 acknowledgement 与原 privacy acknowledgement 区分 purpose/policy version/server captured time；不建立 signature 图片或电子签名字段。旧 consents 与 schema 读取兼容。

### 库存、借用和 manual 命令

| 对象 | 当前数据/约束 |
|---|---|
| cards | 以唯一 pass/card code、类别、地点和状态供手动维护/选择；不要求新 manual 库存具备 normalized_uid/profile/enrollment scan。旧 UID/profile/证据仍保留历史，不创建虚假值绕过旧 NOT NULL/CHECK |
| card_assignments | 保留每张卡的 assignment/Pass ID/registration、issued_by/at、returned_by/at、closed_at、状态/柜台/本地审计；每张新增或明确 destination 引用/必要历史快照与 nullable due_at |
| 活动唯一性 | 保留 active_card 唯一；替换 V6 的全类别 active_registration 唯一，Vendor/Contractor 可多条。Executive 在同一 registration 锁下限制最多一条活动借用；Penjaga同样限制一条活动借用。不能只删 UNIQUE 而不补类别及并发保护 |
| 时间约束 | due_at=null 明确无期限；非空须晚于 issued_at。returned_at 只在实体收回确认后由服务器时钟写入；lost closed_at 不能冒充 returned_at |
| 来源 | 区分手动操作方式与数据真实性。manual 不等于 PHYSICAL/live hospital verification；合成患者和库存保留 SYNTHETIC 来源，旧 SIMULATED 记录不改写 |
| reader/scan | 旧表/外键保留历史；manual 新写路径不要求 scan_result_id，不制造 CONSUMED job/result。遗失找回/库存恢复中旧必需扫描约束也需前向迁移兼容，由现有 Admin 权限办理 |
| due/settings/monitoring | 设置可支持无期限默认/选择；新命令明确选择有/无期限，不静默继承24小时。scheduler/overdue/报表只对非空 due_at 判断到期；原历史期限不回写 |

当前 `POST /api/staff/card-assignments` 为手动库存选择与原子批次发放。具体请求/响应字段和有限批次数量以LifecycleRequests、LifecycleService与前端contracts为准；actor/counter/status由服务器校验，不能照搬旧scan请求示例。

多选 issue 使用同一 Idempotency-Key 原子提交并返回每张 assignment 的结果；任一卡冲突则整批回滚。同 key/body 重放原结果；不同 body 409，UNKNOWN 保留原命令。保留真实当前权限检查，绝不能让 caller 自选 source、actor 或扫描结果冒充证据。

归还命令改为 staff 手动选择该登记下实际收到的活动 assignment(s)，带版本/physical received confirmation，不带伪造 RETURN scan。支持只归还一部分；每张关闭、库存 AVAILABLE、returned_at/by、事件/审计/幂等同事务，其余不变。正常借用状态与 LOST 恢复仍分开。

Manual 锁图保留 accounts/authority/counter 前缀，随后 registration → 按稳定 ID 排序的 cards → assignments → 事件/审计/幂等；return/overdue/lost/restore 使用一致相对顺序，先发现 IDs、锁后重读，不能持后序锁追新资源。R01–R03已落实该批次锁序；静态审阅不证明所有并发交错均无死锁。

### 时间/读模型/迁移

每张 assignment 的 issued_at=进、returned_at=出，due_at 只表示预计期限；UI/历史/导出提供完整 MYT 日期时间、操作职员、location 和未归还状态。多卡登记摘要如显示最后出时间，仅在全部正常归还后由最后 returned_at 派生；遗失显示独立状态。登记数与 pass 数使用不同分母。

当前staff DTO支持人工核实字段，并按角色/柜台授权控制PII显示；不得在public reference上增加个人资料查询。Admin聚合/导出保留授权、掩码和导出审计。后续修改实际wire时同步前后端contracts/OpenAPI，不从旧示例生成客户端。

V8/V9已包含新表单/consent/location、nullable due_at、分类活动借用唯一性和manual来源/历史兼容变化。V1–V7不重写，未来只追加forward migration，先核对实际schema与历史数据。迁移文件存在不代表已执行；当前数据库执行与完整新业务验收仍NOT_RUN。

## 1. 聚合与实体（旧实现/长期模型，冲突处以上方增量为准）

当前V1–V9包含核心数据、QR、幂等、手动pass、历史扫描兼容和本地审计。notification_jobs/receipts 已在 WhatsApp 独立分支 V14 编写（未执行），audit_outbox、proof_verification_jobs 仍由独立链模块规范维护；disabled 时不建新任务。下面长表同时列出长期模型，不能据此声称当前已存在这些表。

| 表 / 模型 | 主要字段与约束 |
|---|---|
| users | id、login UNIQUE、password_hash、role、active、version、timestamps；最后管理员保护用事务锁 |
| user_counter_permissions | user_id + counter_id UNIQUE、active、version；职员对象/QR 操作只在当前获授权的 counter 范围，停用/修改触发能力撤销；M00 基础模型，M06 后续管理 |
| visitor_categories / destinations / counters | code UNIQUE、名称、active、字段规则或位置配置版本；历史引用不能级联删除 |
| visitor_registrations | id、public_reference UNIQUE、counter_id（来自 grant）、category/destination、status、field_schema_version、按批准字段白名单保存的 form_data、MRN status/mode、reviewer/review time/reason、version；M03 根模型 owner，M04 通过领域接口审核 |
| registration_qr_sessions | id、actor_id、counter_id、category_scope（可空=四类选择）、environment、created_at、revoked_at；只允许授权职员绑定柜台，保留来源以撤销未提交 grant |
| registration_qr_challenges | id、display_session_id、rotation_slot、nonce、token_version/key_version、issued_at、rotate_at、expires_at、revoked_at；UNIQUE(display_session_id, rotation_slot)，scope 从 session 决定，不存 PII |
| registration_entry_grants | id、grant_reference UNIQUE、binding_version、anonymous_session_binding、challenge/display FK、counter/category_scope、environment、issued_at、expires_at、consumed_at、registration_id UNIQUE nullable、revoked_at；nullable replaces_grant_id / replaces_binding_version 成对出现，确认替换关联；每 grant 最多登记一次，关联 session 使用服务端安全映射而非泄露 cookie |
| registration_entry_contexts | anonymous_scope_id UNIQUE/PK、current_grant_id nullable、binding_version BIGINT、updated_at；M02 所有，M00 登记迁移；单份表单指针/版本参与领域事务，不放 HttpSession 属性独立提交 |
| registration_consents | registration_id、purpose、granted、policy_version、captured_at、revoked_at；隐私 acknowledgement 和 WhatsApp opt-in 分开 |
| cards | id、normalized_uid UNIQUE、card_code UNIQUE、category_id、approved profile mapping、status、version、enrolled_by/time、data_origin=SIMULATED/PHYSICAL、environment；掩码呈现 UID |
| card_assignments | id、pass_reference UNIQUE、card_id、registration_id、issued_by/at、due_at、return_rule_version、handover_confirmed_at、returned_by/at、closed_at、closure_reason、return_counter_id、operation_origin/environment；模拟交付不作真实实体交付证据 |
| lifecycle_events | id、assignment/card/registration FK、event_type、actor 或 SYSTEM、occurred_at、safe reason、commitment_event_id；业务历史不可变 |
| audit_events | eventId UUID UNIQUE、target、action、actor、snapshot_version、canonical_bytes、private nonce、payload_hash、occurred_at；敏感快照受访问和 retention 控制 |
| audit_outbox | audit_event_id UNIQUE、event_type/version/hash/time、status、attempts、next_attempt_at、lease_token/owner/expiry、submitted_digest、confirmed_digest、network/package/registry、checkpoint、safe error；不复制 PII |
| reader_devices | id、counter_id、allowed profile、token_verifier、active、last_seen；设备 token 可轮换、不可当 user session |
| scan_jobs / scan_results | device/actor/counter、purpose、target_id、nonce、expires_at、lease_token/expiry、status；UID/profile/result/error、consumed_at、source=SIMULATED/PHYSICAL、environment；来源由 adapter/服务端决定，每 job 至多一个 accepted result |
| idempotency_records | scope_kind(ANONYMOUS/USER)、server scope_id、operation、target_ref NOT NULL、key 的联合 UNIQUE；request_hash、encoding_version、hash_key_version、成功HTTP status/最少安全结果、created/expiry；原 body/canonical bytes 不存储 |
| notification_jobs | assignment_id + kind UNIQUE、consent_id、template_version、payload受控快照、status、lease_token/expiry、attempt phase、provider_message_id UNIQUE nullable、safe error、timestamps |
| notification_receipts | provider callback event ID UNIQUE、job FK、verified status、occurred_at；不存完整 raw callback/PII |
| overdue_alerts / staff_followups | assignment_id + alert kind UNIQUE、opened/closed time；actor、disposition、safe note；closing LOST 结束普通 overdue alert，遗失 case 独立保留 |
| lost_cases | assignment/card、opened_by/time、resolution、resolved_by/time/reason；找到卡前不 Restore |
| proof_verification_jobs | audit_event_id、requester、status、lease、observed hash/event/version/network/package/registry/digest、checked_at、safe error；worker 不读取 PII snapshot |
| system_settings / setting_history | key、typed value、version、actor、timestamp、safe old/new；配置修改不回写旧 due_at |
| Spring Session JDBC tables | 使用所选 Spring Session 官方兼容 schema，由 Flyway 管理，含 expiration cleanup |

访客信息按一次登记存储，起步不做以姓名/IC/手机号跨登记自动合并的“人员主档”。完整 IC 是否必要、加密字段和搜索 token 设计在医院批准后确定；浏览器和报表 DTO 默认掩码。2026-11-16 用户明确要求的例外仅为当前授权 staff queue 的 visitorDisplayName：前 12 个 Unicode 字符，超长加省略号；旧 maskedVisitorName、证件/电话/患者/报表边界不变。保存临床数据不在允许字段中。

## 2. MySQL 一致性约束

1. `normalized_uid`、`card_code`、public reference、pass reference、eventId 唯一。
2. `card_assignments` 对 `closed_at IS NULL` 生成 `active_card_id` 与 `active_registration_id`，各建 UNIQUE。其他历史行生成 NULL。MySQL 的 unique index 允许多个 NULL，可支持这种策略；实施在实际 MySQL 上验证，[MySQL 官方索引说明](https://dev.mysql.com/doc/refman/8.4/en/create-index.html)。
3. 活动扫描以 `reader_devices.active_scan_job_id` 在锁住 device 的事务中分配/清除，并辅以 job 状态约束；租约到期和上传均校验 fencing token。
4. 每个 assignment 的 OVERDUE 事件唯一；每个事件 outbox 唯一；每个 assignment 仅一个 COMBINED_PASS_DETAILS notification_job。
5. 发卡统一锁顺序：registration -> card -> assignment -> scan result -> idempotency record，返回/逾期/遗失先发现 IDs，再按同一相对顺序锁并重读。幂等预登记/唯一插入竞争有显式协议，不能在两个路径中倒置锁顺序。
6. 业务状态限制不能只靠前端下拉框；所有更新带旧 state/version 条件并检查 affected rows。FK、NOT NULL、枚举/检查约束和索引由 migration 管理。
7. 事务内写所有业务变更、审计、outbox、条件消息任务和幂等最终结果；提交失败一起回滚。扫描证据不能提前消耗导致用户无法重试。

第 7 条的 outbox/notification 是启用后的目标：当前 disabled 只写本地事件/审计/幂等，不产生空队列或外部 job。synthetic origin 由服务端环境/fixture/adapter 决定，不接受前端自行选择或把真实登记挂到模拟卡；不同 origin/environment 的 evidence 不可互换。

8. 登记事务锁住 grant，校验 session/scope/environment、`now < expires_at`、未撤销/消费、counter active，再插入 registration/consent/idempotency result 并消费 grant，失败同回滚。相同 actor-scope/key/body 的成功重放先返回受限原结果，不能因 grant 已消费而失败；其他 key/body 再用此 grant 为 409。跨匿名会话不得取得原结果。
9. 轮换创建与撤销均锁定 display session；撤销会话/停用 counter 与 exchange/submit 的 QR 域顺序统一为 counter（升序）→ display session（升序）→ entry context（升序）→ challenge/grant（固定类型/ID顺序）→ registration/idempotency。context 在 grant 前，协调 M03 的提交编排与 M02 单份指针，不混用双方旧候选顺序。非锁预读只发现 IDs，锁后重读当前 pointer/version；发现绑定已变到未锁资源时回滚/返回冲突，不持锁追锁。owner auth-session guard/账号权限撤销加入此顺序的准确位置仍待 M00/M02 联合提交所有写路径的锁图并经真实 MySQL 竞争测试；在完成前不放行关联实施。自然 QR 过期只影响新 exchange，显式撤销检查同样影响已有未提交 grant。

主要索引：registration(status, registered_at)、card(status, category_id)、assignment(closed_at, due_at)、event(assignment_id, occurred_at)、outbox(status, next_attempt_at)、job(device_id, status, expiry)、notification(status, next_attempt_at)、report(category/destination/time)。

## 3. 状态与恢复

| 对象 | 状态 |
|---|---|
| Registration | SUBMITTED、VERIFIED、REJECTED、CANCELLED |
| Card | AVAILABLE、ISSUED、OVERDUE、LOST、DISABLED |
| Assignment | 用 closed_at + closure_reason 派生 OPEN / CLOSED_RETURNED / CLOSED_LOST；不和 Card status 混用 |
| ScanJob | CREATED -> CLAIMED -> SUCCEEDED / FAILED；任一未完成可 CANCELLED / EXPIRED；accepted result 后才可 CONSUMED |
| Audit outbox | PENDING -> PROCESSING -> CONFIRMED；可恢复失败回 PENDING；未知提交 RECONCILING；达到限额 FAILED |
| Notification | QUEUED -> SUBMITTING -> ACCEPTED -> SENT -> DELIVERED；明确失败 FAILED；提交可能成功但未知 UNKNOWN；mock 为 MOCK_RECORDED；撤销且尚未提交 CANCELLED |
| Proof verification | REQUESTED -> PROCESSING -> MATCH / MISMATCH / PENDING / FAILED / RPC_UNAVAILABLE / LOCAL_EVIDENCE_UNAVAILABLE |
| QR display / challenge | session ACTIVE → REVOKED；challenge ACTIVE → EXPIRED / REVOKED，server now >= expires_at 即过期，不依赖 scheduler 是否已写状态 |
| Registration grant | OPEN → CONSUMED / EXPIRED / REVOKED；grant 不随 challenge 自然过期而失效，但显式 session/counter 撤销与绝对 expiry 有效 |

模式关闭返回的 NOT_ENABLED（消息/链）、LOCAL_ONLY（审计）是 derived capability/UI 状态，没有 job row；不要给 job 状态机硬加 fake CONFIRMED。mock 启用是未来 adapter 测试状态，不等于 disabled。

Outbox worker claim 用短事务和 lease fencing，不持有 DB lock 等待 provider。审计 PROCESSING lease 过期可重新对账；消息 SUBMITTING lease 过期转 UNKNOWN，不能简单回 QUEUED。撤回消息同意：发送前重查当前 consent，未提交任务 CANCELLED；已被 provider 受理则不能声称能撤回发送。

## 4. API 清单与权限

实际 HTTP 形状以当前 controller、feature contracts 和生成 OpenAPI 为准；下文同时包含明确标示的保留/后续协议。浏览器写请求带 CSRF；重要命令带 `Idempotency-Key`。设备上传带独立 device token 和 lease_token。role 控制之外还校验 counter/job ownership。

### 公共安全契约 C01–C06

- C01 Auth/CSRF：`GET /api/public/csrf` 返回 `{headerName, token}`，headerName 初值 `X-CSRF-TOKEN`；M00 使用框架生成/校验 token，不自制 CSRF。`POST /api/auth/login` 为 JSON `{login,password}`，成功 200；login 成功与 `GET /api/auth/me` 均返回 `{id,login,role,counterIds}`，role 单值 `COUNTER_STAFF / ADMIN`，counterIds 由当前授权计算。logout 成功 204；匿名/失效 me 为 401。登录/注销后重新 bootstrap CSRF。U01 用户确认 login 为用户名/职员账号，不强制邮箱；UI 使用 Username / Staff account 标签，账号语法/归一化由 M00 准备统一规则，不能套用 email validator。
- C02 安全错误：fieldErrors 固定为 `{field,code,message}` 数组，未有字段错误时 `[]`，不含 rejectedValue/raw input；其余字段按 §6。filter/controller 都使用同一安全格式。错误码最低集 `VALIDATION_FAILED / INVALID_CREDENTIALS / AUTHENTICATION_REQUIRED / ACCESS_DENIED / CSRF_INVALID / INTEGRATION_DISABLED / SERVICE_UNAVAILABLE`，QR/grant 专有码按后文。无网络或非 JSON 是 client fallback，不冒充 backend 错误对象。
- C03 权限：ADMIN 不默认拥有 review 或柜台操作；错误角色 endpoint 为 403；角色正确但对象不存在/超出 counter scope 为 404；staff 列表只筛当前授权柜台。counter 来源从 grant/服务端记录取得，不能 caller 自选替换。用户绑定/停用变化要求 session 与 QR 能力撤销接口，M00 管权限决定，M02 管其 display/grant 执行。
- C04 Review：`verify/reject` 命令带 `expectedVersion` 与 Idempotency-Key，核实依据/批准或必填拒绝理由、version、本地 audit 与幂等结果同事务。manual evidence 仅有服务端 actor/time、结构化核实方法/安全依据码，可选受限 safe note；精确 enum/长度由 M03/M04 提交 synthetic v1 契约再经 coordinator 评审，患者详情/病历不进入 note。U03 用户确认：synthetic Penjaga 必须由职员模拟人工核实后才可批准，mock 匹配/成功本身不改变 verified predicate；模拟核实保留 SYNTHETIC_MANUAL 来源、actor/time/依据，不能标为真实患者核验。
- C05 Grant/幂等：M03 通过 M02 port 加入同一外层事务，锁序按 §2，不独立提前消费；幂等 scope 用服务端稳定 anonymousScopeId + operation，不能用 caller 自填 scope 或暴露 cookie。会话 ID 轮换保留服务端 scope 属性；会话丢失不能用 reference 重建授权。相同 scope/key/body 的已成功命令，在安全响应保留窗口内可返回原非敏感 reference，即便 grant 已自然过期/消费/撤销；新命令仍按当前状态拒绝。幂等保留期初值 24h，匿名授权会话本身必须仍有效，清理/过期后不得伪造原结果或创建第二个登记。
- C06 本地审计：M00 提供可参与外层事务的 LocalAuditPort，当前包含 `REGISTRATION_SUBMITTED / REGISTRATION_VERIFIED / REGISTRATION_REJECTED` 本地 action；只含所需安全关联/状态/version/actor/time，不复制表单/证件/MRN/note 原文。审计失败业务回滚，不自动加入链 catalogue 或发消息。schema 与 OpenAPI 由各 backend owner 提供，M01 管 generated client 入口，不手改生成代码；冻结前只能使用明确的 mock port。

C01 wire ID 补充（M01 实施问题）：login/me 的 `id` 为 JSON string，`counterIds` 为 JSON string 数组；数值主键在 HTTP 层输出十进制字符串，前端按 opaque string 保存/比较，不转 JavaScript Number，避免 Java long 超出精确整数范围。其他 DTO 的数据库主键遵循同一 string 原则；此决定不改变 version/期限等非 ID 字段契约。C10 scope 精确 DTO 现已在下文冻结；共享 restart 组件保留适配入口，接收业务模块校验后的安全标签/context，未知 details 不渲染或回显原对象，不代 M02 实现 exchange。

C07/U02 单份表单：同一 anonymousScopeId 最多一条有效未提交 grant；exchange 发现不同入口已有有效表单先返回 409 `REGISTRATION_ENTRY_RESTART_REQUIRED` 与最小旧/新 scope 信息，不自动覆盖。客户端只在明确确认重新开始后重试（绑定 expected old grant reference/version）；服务端同时校验当前绑定与新 entry 有效性，原子撤销旧 grant/创建新 grant。取消/替换失败保留原 grant，旧页以原 grant reference/version 提交必须被拒，不能借共享 cookie 误用新 grant。成功重放按 C05，不把新的 grant 身份作为 PII 查询授权；同码同会话重试保持原 expiry。QR与registration使用同一已绑定上下文，并在提交时显式校验。

C08 职员命令幂等：先验证当前 session/role、CSRF、对象/counter 权限，再按 server actorId + operation + targetId + key 查成功记录并比较 request_hash。同 key/body 返回原安全结果、不重新验证旧 SUBMITTED/version、不写第二份审计；同 key 不同 body 为 409 IDEMPOTENCY_CONFLICT。未成功记录才检查合法状态/expectedVersion，分别为 REGISTRATION_STATE_CONFLICT / VERSION_CONFLICT。保留初值 24h；撤销角色/counter 权限后禁止借重放绕过权限。M00 提供 request hash 的版本化 DTO encoding，保留 null/缺失语义，不能用原始 JSON 属性顺序直接散列；日志不得记录原 body/hash 输入中的 PII。

C09 synthetic manual evidence v1：统一 M03/M04 的候选字段，verify payload 使用 `expectedVersion / identityConfirmed / manualEvidence`；Penjaga 加 `mrnConfirmed / wardConfirmed`。manualEvidence 为 `{methodCode,basisCodes}`，当前 synthetic methodCode=`SYNTHETIC_RECORD_COMPARISON`；basisCodes 白名单为 `IDENTITY_MATCH_CONFIRMED / MRN_MATCH_CONFIRMED / WARD_MATCH_CONFIRMED`，Penjaga 必须完整三项，其他类别仅身份项并拒绝 MRN/ward 注入。enum 最大 64 ASCII chars，未知字段/码拒绝，不开放自由 note/附件。schemaVersion=1、actor/time/environment/source/registration版本由服务端产生，source=SYNTHETIC_MANUAL；这不定义未来医院 manual 证据政策。拒绝 reasonCode 初值 `INFORMATION_INCOMPLETE / IDENTITY_NOT_CONFIRMED / MRN_WARD_NOT_CONFIRMED / INFORMATION_NOT_CONFIRMED`（MRN码仅Penjaga），必填且映射可读理由，当前不另加自由文本。

C10 单份表单 DTO/CAS 决定：

- `formContext={grantReference,bindingVersion}`。grantReference 是随机非敏感引用，不是授权 bearer；exchange/GET entry 返回此 context、scope/serverNow/grantExpiresAt，M03 schema 由其 owner 定义。schema/MRN/submission 都传表单最初的 context；不能先 GET 新 context 把旧输入悄悄换绑。request hash 同时覆盖 formContext。
- C10 wire scope 已于 2026-10-09 冻结为 `{environment:string,counterId:string,categoryScope:string|null}`。counterId/categoryScope 为对应数据库主键的十进制字符串；categoryScope 唯一表示 visitor_categories ID，不混用 code 或显示名称。null 表示本环境当前四类允许类别的选择入口，非 NULL 限于指定类别；服务器校验其存在/启用与入口授权，不接受 details 改写 grant。environment 来自服务端配置/入口，仅用作范围比较，不由客户端切环境。`bindingVersion` 保持 JSON number，但必须为 0–9007199254740991 内整数；客户端严格校验，服务端 CAS/递增不得越界或回绕，达到上限须拒绝状态变更。`RestartDetails={currentFormContext,currentScope,requestedScope}` 只用于 RESTART_REQUIRED，其他错误不输出 details；不加 name/token/PII，M01 使用受控适配得到展示标签。
- exchange 确认重试带 `restartConfirmed=true`、`expectedFormContext`；未确认不得自选 counter/category。已有不同 canonical scope 的有效 grant 返回 RESTART_REQUIRED，不修改 version/pointer；canonical scope 包括 environment/counter/categoryScope，同 scope 的另一 display 可复用原有效 grant，但保留原 display/owner 来源与撤销语义，不延长 expiry、不换绑。
- 首次与 replace 在领域事务中更新 entry_context，CAS 检查 pointer/version，成功一次才撤销旧 grant/创建新 grant；失败完整回滚。消费成功清 current_grant_id 并增加 binding_version，保留原 grant 与幂等历史。未知提交结果不能宣称“替换失败、旧 grant 有效”，客户端先 GET entry 核对，只在明确新绑定后清旧输入。
- 统一 409 `REGISTRATION_ENTRY_CONTEXT_CHANGED` 表示预期 pointer/version 已改变。RESTART_REQUIRED 的统一安全错误允许可选 typed `details={currentFormContext,currentScope,requestedScope}`，仅此白名单形状，无 PII/token/raw input；其他错误默认 details 缺省。不要把 JSON 塞 message/fieldErrors，M00/M01 按 error code 解析明确类型。
- 确认的网络重试：同一匿名 scope 的当前 grant 必须能证明创建自同一 confirmation transition（绑定 expected old context、新 challenge、当前新 context）。新 entry 仍有效时只返回这份新 grant，不再创建/续期；entry 已过期则返回 410 并引导 GET entry 恢复，GET 返回不是接受过期码的新 exchange。不得任意通过同 scope 相似字符串接受确认重放，transition 关联字段由 M02 提交，跨 expiry 幂等扩展不在当前契约。

C12 最小确认关联（采纳 M02 补充）：只在新 grant 增 `replaces_grant_id`（FK旧 grant）与 `replaces_binding_version`（首次提示时的 expected version），两者同空/同非空；同 anonymous scope + 非 NULL replaces_binding_version 唯一。V4维护该关联；没有新 confirmation 表/endpoint/token。关联、旧 grant 撤销、新 grant 与 context CAS 在同一领域事务更新。

确认重试必须在有效匿名会话中，new entry 签名/期限有效；当前 pointer/version 指向同一未撤销、未消费、20分钟未过期的新 grant；该 grant 的 challenge_id 等于本次新 challenge，replaces_grant_id 的引用与 expectedFormContext.grantReference 相同，replaces_binding_version 相同，scope/env/new display owner 能力全部有效。只返回这一已有 grant，不续期/增版本；不匹配返回 CONTEXT_CHANGED 或对应状态错误。旧 display 后来失效不影响以另一 owner/display 正常创建的新 grant，不能把新旧来源混用。entry 已过期按 C10 返回 410 后 GET 恢复，不新增跨 expiry 确认幂等协议。

M00/M02 合并锁图已采用为实现验证基线：identity_policy_gate（仅身份/最后管理员路径）→ users/principals（ID升序）→ counters（ID升序）→ user_counter_permissions（修改权限时，user/counter升序）→ app_session_bindings（ID升序）→ auth_session_contexts（ID升序）→ display（ID升序）→ entry_context（ID升序）→ challenge/grant（固定类型/ID）→ registration/idempotency → local audit。2026-10-09 coordinator 审核 M00 后将 counter/permission 位置同步为实际已测试的 counter 在先；其他模块不得保留反序。各路径取其子序列；先非锁发现全部 actor/target/新旧 owner 与 counter ID，按序锁后重读。绑定指向未锁资源时完整回滚/重试或冲突，不持 binding/context 锁追锁 counter。M00 安全前缀与 M02 当前 QR/消费 port 的指定竞争场景已有真实 MySQL 测试；实际登记图、生产负载与所有交错情形的无死锁保证不由局部测试推断。

C15登记增量：新submit/MRN反馈在grant前缀之后、登记根写入之前按category→destination持active reference共享锁；需要的MRN反馈行锁在reference之后、root之前。现有已持有grant/context更新属于重入，不能追新grant。审核root仅SELECT根行FOR UPDATE，不用JOIN destinations扩大锁。未来配置路径取相同子序列，不能持reference后回调QR/grant或追登记根；先完整发现/锁序设计后修改共享路径。具体竞争与原事务grant receipt SQL0拒绝须真实MySQL验证；本记录只固定实现方向。

M00 owner guard 采用“先冻结 port，再做登录持久化/失效 spike”：M00 port 封装实际 Session metadata 的非锁读取，M02 不锁/依赖框架表。app_session_bindings / auth_session_contexts 与 users.security_epoch 的实际DDL由V2/V3维护，执行验证须单独记录。auth context 的 confirmed_idle_expires_at 是成功保存确认后的保守期限上限；guard 取它、8h绝对期限、实际持久化 Session expiry 的最早值，同时检查真实 Session 存在、principal/mapping/current pointer/generation/epoch/当前授权，不把该字段当框架期限的权威副本。

framework save/flush/delete 阶段不持领域锁、不在领域事务内；成功 save 后用有界 REQUIRED 领域事务按 user→binding→context 重新校验并激活 PENDING 或续期 ACTIVE，hook 不再调用 save。首次登录必须确认持久化和激活才响应成功，PENDING 使用独立短 activation TTL。续期只允许正常已登录 owner 的成功 save；必须尚未超过旧 confirmed/absolute deadline 且全部映射有效，新上限不得超过持久化 expiry/absolute deadline。匿名 exchange/submit 不续 owner 期限，失败保存、迟到/旧 generation 保存不得复活失效或撤销能力。8h/24h 起点固定。

职员访问public entry可能携带staff Session；public capabilities/exchange/schema/submit/poll均不得通过框架保存激活或续期staff owner。正常staff请求续期保留，所有保存前映射/撤销/期限检查不能跳过；不因此禁止同浏览器访问匿名入口。

logout 先按 user→binding→context 提交逻辑撤销，再删除框架 Session；delete 失败仍拒绝能力。账号/角色/权限更新与 target user epoch/audit 同事务；counter 关闭按 actor user→counter→actor binding/context 校验并停用，不反向追锁所有 owner。grant/display 可依据当前权威 guard 逻辑失效，物理清理为后续工作；API 不把仍 OPEN 的失效 grant 显示为有效。业务已提交但请求结束自动 save 失败为响应 UNKNOWN，不宣称业务回滚或换幂等 key；按 C05/C08 在有效会话内核查原命令。框架 reaper 不直接调用领域 hook。

C11 M00 公共工程契约：

- 账号 canonical login：首尾仅去 U+0020 空格，Locale.ROOT 小写，3–64 ASCII 字符，`[a-z0-9][a-z0-9._-]{2,63}`；其他空白/控制/非ASCII/@拒绝，不做 Unicode 模糊转换。所有创建/修改/bootstrap/login/唯一约束/限流共享入口，me 返回 canonical login；password 原样，不 trim/casefold/normalize。不存在/错误密码/停用统一 INVALID_CREDENTIALS，非法语法为安全 VALIDATION_FAILED。MySQL collation 与 UNIQUE 须实测。
- 幂等唯一 namespace 为 `(scope_kind,server_scope_id,operation,target_ref,key)`；匿名 registration submit target_ref 固定 `REGISTER`，不能随 grant 换 namespace；staff verify/reject 用 registrationId 为 target，operation 区分。Idempotency-Key 是严格 UUID v4 文本、canonical 小写；新命令新 key，unknown/重试保留原 key/body/expectedVersion；auth/CSRF 不套用此业务协议。
- request hash 采用独立 key 的 HMAC-SHA-256（至少 256-bit 随机秘密，不能复用 QR 签名 key）；encoding/version/key_version 持久化，原 body/canonical bytes 不保存或写日志。编码 v1 按每 operation 的显式 DTO 字段 schema、固定次序/UTF-8、presence(MISSING/NULL/VALUE)/type/value，包含 scope/operation/target/dtoSchemaVersion/formContext/expectedVersion/全部业务字段。JSON 属性顺序/等价转义不影响已解析语义，普通数组保序，C09 basisCodes 集合排序且重复拒绝；未知/重复属性、非法 Unicode/数值拒绝，不进行未定义全局 trim。精确 wire encoding 固定样例须在 M00 验证，不宣称这就是通用 canonical JSON 标准。
- 旧 key/version 保留到相关 24h 记录和有界在途窗口结束；无法取得旧 key 时为 503、禁止当新命令执行。初次成功记录读查不是领域锁；缺记录时先按领域顺序锁，locking current-read 重查成功记录要优先旧 state/version 判定，以处理等锁期间成功提交。所有变更/幂等成功结果/audit 在一个外层事务，无独立 claim/REQUIRES_NEW PROCESSING 状态。UNIQUE 冲突必须完整回滚，在新事务重新鉴权并读取结果，不在 rollback-only 事务继续写。
- 每域依其已冻结对象锁序执行，M00 不代实现业务；并发/权限撤销/回滚/key轮换等验证必须真实 MySQL留证，当前 NOT_RUN。C11 技术方案不代表模块开发批准。
- 2026-10-09 公共领域事务 manager 统一为 JpaTransactionManager（同 EntityManagerFactory/DataSource、READ_COMMITTED），JPA 聚合写与 JdbcTemplate audit/idempotency 加入同一 REQUIRED 外层事务；不混用两个默认 manager 分别提交。实际共享连接、flush/缓存边界与失败回滚由 M00 测试证明，后续模块沿此 port/事务契约实施，详见02。framework Session 持久化仍独立，不参加 grant/registration/audit/idempotency 原子提交。

| 边界 | 当前入口 | 约束 |
|---|---|---|
| Public | `/api/public/csrf`、`/api/public/registration-entry`、`.../capabilities`、`.../exchange` | CSRF/有效challenge与匿名grant；无公开PII查询 |
| Public | `POST /api/public/registration-schema`、`/mrn-validations`、`/registrations` | 以RegistrationController为准；schema/lookup需有效formContext，提交带幂等key |
| Human session | `/api/auth/login`、`/logout`、`/me` | 服务端当前角色/柜台、session/CSRF，无public signup |
| COUNTER_STAFF | `/api/staff/registration-qr-sessions` 及 `/{id}/current`、`/{id}/revoke` | owner/counter权限，动态期限与撤销 |
| COUNTER_STAFF | `/api/staff/registrations` 及 `/{id}`、`/review-fields`、`/verify`、`/reject`、`/issue-context` | 队列/普通详情掩码读取；modal 打开自动 POST 审阅字段并审计，version/权限仍校验；issue-context 支持 SUBMITTED/VERIFIED 预览库存；旧 verify 只批准 |
| COUNTER_STAFF | `POST /api/staff/card-assignments/approve-and-issue` | 原子审批与多卡发放；严格 registrationId/expectedVersion/reviewConfirmed/handoverConfirmed/passes，独立 APPROVE_ISSUE 幂等 namespace；失败全部回滚，无新增 migration |
| COUNTER_STAFF | `POST /api/staff/card-assignments/approve-without-pass` | APPROVE_NO_PASS：严格 registrationId/expectedVersion/reviewConfirmed/noPassConfirmed；原子审批 SUBMITTED 与 REGISTRATION_NO_PASS 本地审计，无实体交付/assignment/期限 |
| COUNTER_STAFF | `POST /api/staff/card-assignments/no-pass` | NO_PASS：严格 registrationId/expectedVersion/noPassConfirmed；已 VERIFIED 且无活动借用时记录无卡决定；独立幂等 namespace，重复决定拒绝，原 key/body 返回原 VERIFIED/version receipt |
| COUNTER_STAFF | `POST /api/staff/passes/search` | 只读、CSRF/current-counter；严格 counterId/history/category/status/search/from/to/cursor JSON；50 条匹配记录与 keyset continuation；active 与实际 returned history 分开，搜索值不进 URL |
| COUNTER_STAFF | `POST /api/staff/passes/history-export` | 同范围/姓名/类别条件扫描全部匹配 history；按 MYT returned_at 整天边界；安全 CSV 与导出审计；5000 行/响应体上限超限明确失败，不部分导出；不扩大 ADMIN 权限 |
| COUNTER_STAFF | `/api/staff/card-assignments` 及 `/{id}`、`/return`、`/history`；`/api/staff/overdue` | 手动原子发放、逐张归还、nullable due、当前版本/柜台/来源 |
| COUNTER_STAFF | `/api/staff/assignments/{id}/followups`、`/contact-reveal` | 内部跟进与受审计限时reveal，不发消息 |
| ADMIN | `/api/admin/cards`、`/references`、`/{id}/mark-lost`、`/disable`、`/restore`、`/history` | 手动库存与原因/版本；新建 cardCode 由类别固定 exec-/penj-/vend-/cont- 与自选 1–9999 组成，服务端校验并去前置零，全局唯一含停用/遗失；保留原 CARD_ENROLL 字段/幂等编码与旧成功重放；不能任意PATCH状态 |
| ADMIN | accounts/settings/reports/audit的当前controller | 当前权限、CAS、safe history、脱敏和CSV防护；精确路径与payload以对应controller/contracts为准 |

No pass 两条命令沿用当前 staff/session/counter/root 锁、来源/环境、version 与原命令 UNKNOWN 规则。审批、REGISTRATION_VERIFIED/REGISTRATION_NO_PASS 审计和幂等 receipt 同事务提交或回滚；不创建 cards/card_assignments/lifecycle_events、不占库存、不发送消息。issue-context 增加受权限保护的 noPassRecorded 历史布尔标记；后续实体发卡不删除旧无卡审计。Pass returns/history 仍只读实际借用，自动排除此决定，无 migration。Admin 本地 audit 的 All actions 能查看 REGISTRATION_NO_PASS。

旧scan API仅保留兼容能力，不是manual发还的前置。未实现的通知/区块链endpoint不在当前API清单中；后续启用另行定义，不将设计状态机当可调用接口。

公共 config/CSRF 可以无 grant 读取最低 bootstrap；MRN validation、表单 schema/scope、登记提交要求有效 grant，避免动态入口被直接 API 绕过。entry token 在 QR URL fragment 中，页面清除 fragment 后经 POST body exchange；grant 身份用匿名会话 cookie，不放 URL/localStorage。exchange 同一有效 challenge 对同匿名会话重试重用有效 grant，不延长 grant 初始 expiry；多人各建自己的 grant。登记 payload 的 counter/category 必须匹配服务端 grant，不能自选柜台或脱离 category scope。

动态 QR 错误码：QR_ENTRY_INVALID（400，签名/未知/篡改）、QR_ENTRY_EXPIRED（410）、QR_ENTRY_REVOKED（410）；REGISTRATION_ENTRY_REQUIRED（403）、REGISTRATION_ENTRY_EXPIRED/REVOKED（410）、REGISTRATION_ENTRY_USED（409）；限流 429、服务不可用 503。响应只含安全原因与重扫码动作，不回显 token/PII。匿名会话丢失时重扫码，不能用 public_reference 取回个人资料。

当前生产禁用模拟 scan/issue；synthetic demo/test 由受保护 adapter 提供结果，保留 C02 绑定/lease/expiry 校验。同一业务 API 不能接受客户端 UID/source 假造扫描。proof verify/retry、notification webhook 与 provider poller 在 disabled 模式不执行，操作请求返回 409 INTEGRATION_DISABLED，读取返回 capability 未启用。


## 6. 时间、错误与隐私契约

所有业务 timestamp 存 UTC Instant / DATETIME(6)，API 以 ISO8601 Z 返回，报表范围为 `[from, to)`；逾期为 `now >= due_at`，显示 MYT。canonical encoding 使用固化微秒精度，不依赖 Java/JS 默认序列化。

统一错误：`timestamp/status/code/message/correlationId/fieldErrors`；400=输入校验，401=未登录，403=授权/CSRF/缺 grant，404=不存在或隐藏受限资源，409=状态/版本/幂等/未启用，410=QR/grant 过期或撤销，429=限流，503=服务暂不可用。外部失败有内部安全诊断，前端无 SQL、stack trace、token、原始 PII。

审计 snapshot 的精确字段应只包含证明需要的业务属性（随机内部关联 ID、事件类型、时间、due_at、规则版本、actor pseudonymous ID等）；除非有医院明确批准，不承诺 IC/姓名/MRN。读取 PII 快照、联系方式 reveal、导出和删除都审计。保留规则区分 registration、contact、scan UID、message payload、commitment snapshot、日志与备份；未解决 lost case/legal hold 不能被自动清理。仅保留链上 hash 不保证清除本地证据后还能验证。


## R01–R03 已审阅的共享决定

### C-R01 nullable settings and separate pass reports

- Preserve `return_hours_<CATEGORY>` keys; V9 widens `value_int` to nullable with `value_int IS NULL OR value_int BETWEEN 1 AND 720`. NULL explicitly means default no deadline; no separate deadline_mode column or numeric sentinel. Preserve existing numeric defaults and historical assignment deadlines.
- Settings GET uses nullable Integer, never getInt NULL→0. PATCH requires explicit present version/value/reason keys; null value means no deadline, missing value is rejected. Keep required version/reason, CAS and safe history including explicit JSON null. Staff per-pass explicit date/no-deadline choice overrides defaults.
- R03 may add passPreview and ADMIN+CSRF `POST /api/admin/reports/pass-exports`, using the same bounded, audited Export envelope, safe CSV and actual escaped-JSON UTF8 response bound as registration exports. Use a separate hsaas-passes filename; preserve old registration export.
- Submitted registrations, distinct issued registrations and current open registrations are different from issued/current/returned pass counts. Use EXISTS for requested multi-location filtering, never fan-out registration counts. Pass activity preview/export selects assignments with issue OR actual return OR lost closure in the selected MYT period, once per assignment; current metrics ignore historic dates. Null due is separate from overdue.

### C-R02 normalized locations, lifecycle port and source boundaries

- R01 V8 approved: `registration_destinations(registration_id,destination_id)` composite PK with both FKs, backfill old root singleton, retain root primary destination. Additional proposed temporary mock patient/bed/schema columns and PASS_TERMS consent purpose are approved; old schema/idempotent replays retain their canonical meaning. No real hospital integration or patient report fields.
- Exact R01-owned port: `Destination(String id,String code,String label)` and Access `fieldSchemaVersion()`, `destinations()`, `multipleActivePassesAllowed()`; only Vendor/Contractor permit multiple active passes. Retain existing source-compatible constructor/callers.
- After current authority is re-entered and before root/card locks, R01 lockLifecycle internally discovers immutable category/requested destination IDs, locks category then destination rows in ascending numeric ID FOR SHARE, locks root and revalidates coordinates/reference set. Changed IDs cause conflict rather than chasing earlier locks. New issue eligibility exposes active allowed choices (empty if category inactive); inactive references must not block return/lost/history. R02 takes no reverse-order reference locks after root/card; enrollment uses the same reference-type ordering.
- Narrow ownership exception: R01 may append only `Action.REGISTRATION_REVIEW_FIELDS_VIEWED` and its English explanation to common/LocalAuditPort.java. No widening snapshot/state/origin whitelists. Staff review-fields POST requires current role/counter authority, CSRF, expected version, bounded schema-aware fields and no-store. Audit uses REGISTRATION/current allowed state/version/SYNTHETIC_MANUAL, commits before response and contains no raw PII; revealed values never enter idempotency or persistent browser storage and clear on auth/selection/version changes.
- V9 assignments retain issued_by/at and actual returned_by/at, add closed_by, category_code, data_origin and destination_id/code/name snapshots. New method operation_origin=MANUAL pairs with data_origin=SYNTHETIC and required destination fields. Historical SIMULATED/SIMULATED remains distinct; fallback to root destination is allowed only for SIMULATED rows whose issued destination is null.
- New MANUAL inventory has synthetic provenance, no fabricated UID/profile and a required destination. Historical SCAN/SIMULATED unbound inventory remains readable and can be manually issued only to an eligible root-approved location; new bound inventory must match the selected destination. Reports enforce configured environment and explicit allowed method/source pairs, never a live/PHYSICAL wildcard.

### C-R03 V9 approval and export history

- Reviewed R02 evidence `V9_DRAFT.sql`: nullable settings/card UID/profile, enrollment method/destination, nullable due, source/snapshot/category fields, generated single-active Executive/Penjaga constraint, retained active-card uniqueness/nonunique active-registration lookup and manual lost recovery are approved for the actual forward V9.
- Required correction before copying: open assignments always have closed_by NULL; all new MANUAL closures require the current server actor. Backfill historical normal closures from returned_by and lost closures from lost_cases.opened_by where known, but allow genuinely unavailable historical SIMULATED closed_by to remain NULL. Do not fabricate actors or returned_at. R02 may implement this correction without another permission round; actual migration execution remains NOT_RUN.
- Exact allowed export administration_history.current_value: `{exportKind:REGISTRATIONS|PASSES,rowCount:int,from:YYYY-MM-DD,to:YYYY-MM-DD,categoryId:decimalString|null,destinationId:decimalString|null}`. Values are service-derived/validated; no CSV/body/references/PII. report_exports stays unchanged, finite local audit remains REPORT_EXPORTED/EXPORTED/LOCAL. No V10 is required for this plan.
- R01/R02 must provide small compatible dependency commit SHAs before R03 final SQL integration. Draft approval is not evidence that code is complete, imports succeeded, migrations ran or business checks passed.

R02 isolated schema checkpoint `5b80b0ac22aba150d1aabd024cc50302ff967c2d` was then source-reviewed: only actual V9 migration plus R02 contract/draft evidence, including the required legacy closed_by correction. Coordinator approved R03 importing this checkpoint into its isolated branch; R01 V8/port checkpoint remains pending. No SQL/migration execution occurred. Cards exact inventory pairs are enrollment_method SCAN/data_origin SIMULATED or enrollment_method MANUAL/data_origin SYNTHETIC, always configured environment. Correlated destination-name JSON aggregation with deterministic Java sorting is accepted for registration previews/CSV, retaining inactive referenced history labels and avoiding fan-out/truncated concatenation.


## 迁移与本机验证

当前版本依序 V1 identity/reference、V2 JDBC session、V3 capability guards、V4 dynamic entry、V5 registration、V6 lifecycle、V7 administration、V8 form/location、V9 manual pass lifecycle。未来仅追加经审阅的 forward migration。现有记录的来源、nullable due_at、单卡唯一性及旧版本幂等结果不能被改写。

测试使用本机专用测试账号与随机 `hsaas_test_<random>` schema；helper 只能删除它自己创建的精确库名。应用运行库、原 `hsaas_db` 与测试库严格分开。恢复、clean/upgrade 和并发验收仍需实际执行证据，静态打包不能替代。

## 2026-11-16 authorized administrator increment

V10 appends users.full_name/email/password_change_required/temporary_password_expires_at/onboarding_delivery; existing accounts keep passwords and complete setup status. Email is unique and normalized; initial plaintext credentials are never stored or returned. Initial change/resend increments account version/security epoch; pending setup cannot use business APIs. New staff metadata and current Me are covered by [the incremental OpenAPI](../Implementation/docs/api/admin-management.openapi.json), with matching runtime frontend schemas; the old foundation mirror/generated definitions stay historical. Account metadata edits retain old-session revocation and the last ready admin invariant. Staff reason inputs are replaced by automatic reason codes, while existing reference/settings reasons remain required.

Reporting adds daily issue/actual-return groups and current lost/disabled inventory. Compiled CSV preserves REGISTRATION/PASS/METRIC grains; chart audit stores only filters and snapshot time. Inventory search/type/destination/status and audit module predicates stay parameter-bound or fixed allowlists. Visitor management, configurable registration fields and single/multiple pass policies are not included; four visitor form/identity/No pass rules remain unchanged. Migration, SMTP delivery, SQL and business acceptance are NOT_RUN; see [MANUAL_ADMIN](../Implementation/docs/runbooks/MANUAL_ADMIN.md).

## 2026-11-17 V11 and visitor report contracts

Forward V11 adds destination_kind Ward/Other, registration destination code/name snapshots, destination-free physical manual stock and explicit LEGACY/REGISTRATION loan scope with assignment_destinations. Existing bindings, old assignment snapshots, active-card and single-active Executive/Penjaga indexes remain. New loans capture the entire registered destination set; destination filtering uses EXISTS without count fan-out. Migration-time labels cannot reconstruct older names. Fresh form/HMAC v3 adds Executive bed; v1/v2 historical fields and replay encodings remain. RegistrationReportingPort returns only full visitor names under current ADMIN authority/environment in <=200-row batches; reporting never parses root form JSON. CSRF POST tables (50/page) and table-exports (all matching or error) separate registrations by submitted time, loans by issued time, activities by event time and summary. No raw PII enters read/export audit/history or diagnostics. New source requires coordinated V11 and frontend/backend switch. Execution remains NOT_RUN. API increment and exact user-run rollout: [admin OpenAPI](../Implementation/docs/api/admin-management.openapi.json), [manual destinations](../Implementation/docs/runbooks/MANUAL_DESTINATIONS.md).

## Shared-counter removal (V12)

This branch removes the physical counter entity. V12 preserves registration, assignment, actor and historical audit identities, and backfills the account's staff_access_enabled from effective legacy grants. QR owner and anonymous session authority, category scope and configured environment remain enforced. The common lock prefix is account, binding and owner context, followed by existing domain locks. Account status changes increment account version/security epoch and invalidate old sessions. The V12 flag backfill is retained as migration history; the flag no longer governs current authorization.

Current auth retains staffAccessEnabled as a derived capability: active AND COUNTER_STAFF AND completed password setup. Admin edits only active through versioned PATCH /api/admin/users/{id}; the separate /staff-access endpoint is removed. Inactive blocks authentication and existing-session use. Active staff can manage visitors and passes after setup, irrespective of the unused legacy flag. The staff directory and new history snapshots omit that flag; historical audit rows remain unchanged. No new migration is required. QR and staff review/pass DTOs and requests omit the counter selector. Existing issued/returned/closed staff IDs remain independent of the current shift. The generated foundation API remains a historical mirror. See the [V12 upgrade](../Implementation/docs/runbooks/MANUAL_COUNTER_REMOVAL.md) for migration order and user-run checks.

## 2026-12-07 temporary credentials and restricted setup

CreateStaff 只接收 login/fullName/role；Create/独立 Reset 返回一次性 no-store 的 login/temporaryPassword/expiresAt，用于现场交付，不提供读取密码接口。EditStaff 只修改 profile/role/active。Me 包含 passwordChangeRequired；临时认证仅允许身份、登出和 POST /api/auth/password/setup，后端 business guard 同样拒绝未完成账号。使用已有 V10 flag/expiry（24小时）和 hash，不新增/执行迁移；现有 ready 账号不变。Reset 必须为不同 ADMIN 操作，重新验证操作者密码、目标 version 和身份确认；更新 version/security_epoch 撤销旧会话。个人密码保存校验至少12字符/最多72 UTF-8字节且不同于临时密码，替换 hash/清 flag 与期限/撤销会话并记录无密码的 PASSWORD_CHANGED；重设记录 PASSWORD_RESET。旧邮件凭据不自动认领。增量契约：[admin-management.openapi.json](../Implementation/docs/api/admin-management.openapi.json)，维护和手测：[MANUAL_PASSWORDS](../Implementation/docs/runbooks/MANUAL_PASSWORDS.md)。

## 2026-11-30 Blockchain source increment

This branch owns forward-only V13 after verified V12; V14 is reserved for the independent WhatsApp chat. V13 is NOT_RUN. Earlier future-only descriptions above are superseded for Blockchain source; notification contracts remain unchanged. blockchain_identities, blockchain_outbox and blockchain_worker_evidence implement finite same-transaction capture, private nonce/canonical evidence, lease fencing, pre-submit signed bytes/digest, separate verification and known-failure recovery. No historical enqueue. System/pass views share the existing audit eventId. Password/hash/PII fields are never selected. Only random event/actor IDs and a deployment-bound commitment reach Testnet.

Actual protocol, allowlist/encoding, state transitions and user-run rollout: [MANUAL_BLOCKCHAIN](../Implementation/docs/runbooks/MANUAL_BLOCKCHAIN.md). HTTP wire: [blockchain.openapi.json](../Implementation/docs/api/blockchain.openapi.json). Default disabled; no migration/publication/transaction/application/SQL/browser/business/concurrency acceptance executed. Applied migrations and historical evidence are unchanged.
