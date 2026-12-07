# frontend 契约

2026-12-07 current account security: Me includes passwordChangeRequired. Login and RoleGate render the shared PasswordSetupPage outside business shells for either pending role. Matching personal passwords clear pending setup through a CSRF POST and return to sign-in; either eye button toggles both fields. ADMIN account create/reset live in the administration AccountDialog. No email, persistent credential storage, migration or automatic business acceptance. Detailed manual: ../docs/runbooks/MANUAL_PASSWORDS.md.

2026-12-07: main removes WhatsApp routes/navigation, opt-in UI/drafts/payload, settings/status display and sending-related copy. Overview topbar remains sticky at top:0 below modal/drawer layers, with natural document scrolling and the four existing charts. Historical capability fields are fixed to NOT_ENABLED/null for wire compatibility. Actual browser acceptance is user-run / NOT_RUN.

## 2026-12-06 Admin Overview chart redesign (supersedes its compact viewport rules below)

Admin Overview now scrolls with the document at every size. Its equal-width cards are always one column: daily registration line, issue/actual-return lines, visitor-type donut, current inventory donut. Only a donut's ring and semantic count/share table may share a row; they stack at <=650px. Existing header, applied filters, date range, details, polling/stale handling, KPI semantics and export permissions remain. Other admin lists and staff queue viewport frames are unchanged. See the administration CONTEXT and MANUAL_ADMIN for source boundaries and user-run acceptance; source checks do not constitute browser/business acceptance.

## 2026-11-16 dashboard space and scrolling

All staff headers now include the shared location breadcrumb: Counter staff > current route label (Overview, Registration review, Pass returns or Registration QR). Labels come from role-filtered feature slots and handle trailing slashes. The current page is marked with aria-current; both location levels remain visible on narrow screens, where the header can grow to accommodate wrapping. Branding and inline route tabs remain omitted. Browser visual acceptance is user-run / NOT_RUN.

Pass returns now also uses the desktop viewport frame. Its active table and explicitly opened history dialog scroll and automatically load further batches, with no Previous/Next controls. Shared toast cards retain their existing duration/hover/focus handling and now use a 250ms exit fade (reduced-motion supported). The return confirmation modal holds its exact unresolved command and keeps recovery inside its focus boundary.

Staff headers retain the menu/account/sign-out controls and omit branding and inline route tabs. Counter and parallel-tab tools are removed from the main page; authorized multi-counter selection remains in the drawer. Desktop Overview and standalone Registration review use the available viewport height (at least 1024px wide and 560px high); their queues scroll internally with sticky headers, visible pagination and keyboard access. Smaller or highly zoomed windows retain natural page reflow instead of clipping controls. Compact QR help and manual-copy fallback use dialogs to avoid enlarging the dashboard. Browser visual/business acceptance remains user-run / NOT_RUN.

- **输入规范**：[需求与验收](../../planning/03_REQUIREMENTS_AND_TEST_PLAN.md)、[数据/API](../../planning/04_DATA_MODEL_AND_API_PLAN.md)、[UI v4](../../output/ui-redesign-v4/README.md)；目录边界见 [目录计划](../../planning/09_FOLDER_STRUCTURE.md)。
- **单一职责**：React + TypeScript + Vite Web 公共框架、角色导航、登录与 typed API/CSRF client。M01 独立 UI/client 检查已有证据；真实 M00 session/CSRF 联调和业务页面尚未验收。授权与业务规则以服务端为准。
- **输出**：src/ 内界面与客户端代码、public/ 内公开资源、package.json 与 pnpm-lock.yaml；dist/ 为构建产物，不提交。后续验证证据保存到 ../docs/evidence/。
- **验证命令**：在本目录执行 `pnpm run build`、`pnpm run lint`、`pnpm run typecheck:test`、`pnpm test`、`pnpm run test:proxy`；proxy 测试使用显式 synthetic HTTP fixture，不是后端业务验收。开发启动执行 `pnpm run dev`，以终端显示的地址访问；只使用 pnpm 管理依赖。
- **共享接入**：本模块唯一维护入口/router/CSS/依赖/client/generated/proxy；后续模块按 README 的 FeatureSlot、useAuth、useCounterScope 与 memory entryVault 契约接入，跨模块决定由 coordinator 管理，不直接改共享入口。所有新写/修改代码有英文注释。
- **人工检查**：按阶段核对四类别、权限、loading/error 与 UI v4；批准不提前承诺 Pass ID；客户端资源和环境变量不包含数据库密码、私钥或真实 PII。

## 2026-11-11 UI feedback and account selection

- Card enrollment uses a controlled Radix modal with visible code/category/destination fields, cancellation, initial input focus and pending/UNKNOWN close guards. Recovery keeps the original command inside the modal's focus boundary.
- `components/ui/toast.tsx` owns transient error/success/info feedback, native form-validation feedback and a shared live viewport above dialogs. Toasts expire after 5 seconds (success) or 9 seconds (error/info), pause while being read, and allow dismissal. Recovery controls and required business records remain in their pages. Invalid fields retain accessible descriptions; input values and backend error bodies never become toast text.
- Staff accounts default to the signed-in administrator. A dropdown selects an account's details, role permissions and explicit counter grants; existing account editing and counter-access commands retain server-side version and revocation checks.
- Build/lint passed on this branch. Test-source typechecking fails in the unchanged registration fixtures (old schema literal and missing patient projection). Application, browser, business and database checks remain user-run / NOT_RUN.

## 2026-11-16 admin branch

The ADMIN shell now exposes exactly Overview, Staff management, Pass management and System audit, with a desktop sidebar and responsive drawer. `/admin` renders the real overview; `/admin/reports` remains compatible. Existing settings remain reachable from Pass management without a fifth nav task. RoleGate renders the initial-password page for restricted new staff; business APIs independently enforce this restriction. Staff UI changes and first-login metadata are documented in docs/runbooks/MANUAL_ADMIN.md from Implementation. Staff QR/review/return workflows and No pass semantics are unchanged.

## 2026-11-17 Overview density

Only `/admin` receives the compact viewport shell at >=800px wide and >=620px high. Header/footer/filter/metric spacing is reduced; charts retain a keyboard-focusable internal overflow fallback. Other routes and smaller/zoomed viewports keep natural scrolling. `/admin/report-details` is a hidden ADMIN-only route associated with Overview; current filters travel as bounded date/reference parameters to a new tab. No backend, role, database or process changes were made. Browser visual acceptance is NOT_RUN.

## 2026-11-17 restore on-demand admin navigation

User requested the earlier sidebar behavior. Both ADMIN and COUNTER_STAFF now use the existing Radix drawer at every width: navigation is hidden until the top-left menu opens it; Close/Escape/outside interaction and route navigation retain existing dismissal/focus behavior. The permanent ADMIN aside and its desktop width/menu-hiding overrides are removed, so the workspace uses its full available width. Compact Overview, its four tasks and the independent details page are unchanged. Frontend build/lint and browser acceptance are recorded separately.

## 2026-11-17 compact remaining administrator tasks

Staff management, Pass management and System audit now opt into the same >=800×620 viewport shell/density as Overview, with natural reflow below that threshold. Shared AdminFilterDialog moves list criteria into explicit Apply/Cancel modals with discard-on-close drafts. Tables keep sticky headers and independent keyboard-focusable scrolling; pagination/counts remain outside those regions. Audit details have their own bounded scroll area, including a side-by-side layout at tablet widths. Dialog and lifecycle commands retain their original version/permission/UNKNOWN behavior. Frontend build/lint and current planning/diff checks PASS; browser/focus/viewport/business acceptance NOT_RUN. No backend/database/process changes.

## 2026-11-17 destination increment

Destination management is the fifth ADMIN drawer task and uses the existing compact viewport shell. New registration metadata is v3 (Executive bed and Ward kind), staff reveal accepts v1/v2/v3, stock enrollment and pass selection omit per-card destination. Overview details and CSV offer explicitly audited name-only visitor records; no patient/contact/identity data enters admin reports. Generated foundation files are unchanged. See docs/runbooks/MANUAL_DESTINATIONS.md from Implementation; V11 and user acceptance NOT_RUN.

## Shared staff workspace

The signed-in account controls staff access. The drawer no longer has a counter chooser, and registration QR, review and pass pages use the shared current-environment workspace. Workspace identity still fences previously loaded details and unresolved commands. The new backend session and API contracts require V12.
