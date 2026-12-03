# IMC-01 项目现状与交接文档 (AI Context)

> 面向 AI Agent 的代码交接说明。内容以仓库实际代码为准，不是需求设想。
> 项目：**IMC-01 数据中心机房设备管理系统**（Web 管理后台 + 扫码查看）。
> 仓库中不存在 Navidrome / 音频播放器 / React / TailwindCSS。
> 最后更新：2026-12-03（用户管理 + 数据权限 UI）。
> **功能验证约定**：每完成一个功能，交付时必须说明验证方法（自动化：命令+预期结果；手动：前置条件/操作步骤/预期结果），详见 AGENTS.md「功能验证约定」；P0 已完成项的验证方法见第 3 节。

---

## 1. 技术栈锁定

### 后端 `backend/`

| 依赖 | 实际安装版本 | 用途 |
|---|---|---|
| Node.js | 20+（tsconfig target ES2023，`module: nodenext`） | 运行时 |
| @nestjs/core / common | **12.6.3** | 框架 |
| @nestjs/config | 12.1.1 | 环境变量 |
| @nestjs/jwt | 12.0.5 | JWT 签发/校验 |
| @nestjs/passport + passport-jwt | 12.0.2 / 4.0.1 | JWT Strategy |
| @prisma/client / prisma | **6.19.3** | ORM（MySQL） |
| TypeScript | **6.0.3** | 语言 |
| bcrypt | 6.0.0 | 密码哈希 |
| class-validator / class-transformer | 0.15.1 / 0.5.1 | DTO 校验 |
| minio | 8.0.7 | 对象存储 |
| qrcode | 1.5.4 | 设备二维码 DataURL |
| vitest | 4.1.12 | 单元 + e2e 测试 |
| oxlint | 1.58.0 | Lint |

- 后端是 **ESM**，相对导入必须带 `.js` 后缀（如 `./device.service.js`）。
- 全局前缀 `/api/v1`，默认端口 `3000`。
- 数据库：**MySQL 8.4**（Docker，本机映射 `3307`）。

### 前端 `frontend/`

| 依赖 | 实际安装版本 | 用途 |
|---|---|---|
| vue | **3.5.46** | 框架（`<script setup>`） |
| vue-router | **5.6.0** | 路由 |
| naive-ui | **2.45.3** | 唯一 UI 组件库 |
| vite | **8.4.0** | 构建/开发服务器 |
| TypeScript | **6.0.3** | 类型 |
| vue-tsc | 3.3.14 | 构建前类型检查 |
| axios | **1.21.1** | HTTP |
| echarts | **6.1.0** | 图表 |
| vue-echarts | **8.3.2** | ECharts Vue 封装 |

- 前端 tsconfig 开启 `erasableSyntaxOnly`：**不能使用 enum / 参数属性**。
- 未使用 Pinia / Vuex、未使用 ESLint、未引入图标库（图标为内联 SVG path）。
- 未使用 TailwindCSS、Element Plus、Arco。

### 基础设施

| 组件 | 版本/镜像 | 端口 |
|---|---|---|
| MySQL | `mysql:8.4` | `3307 -> 3306` |
| MinIO | `pgsty/silo:RELEASE.2026-10-26T00-00-00Z` | `9000`（API）/ `9001`（控制台） |

---

## 2. 已完成的模块与核心文件路径

### 认证与权限 (Auth & RBAC)

已实现账号密码登录、JWT 鉴权、`ADMIN` / `USER` 角色分离、路由守卫。

- 后端
  - `backend/src/auth/auth.controller.ts` — `POST /auth/login`、`PATCH /auth/change-password`
  - `backend/src/auth/auth.service.ts` — bcrypt 校验 + 签发 JWT
  - `backend/src/auth/jwt.strategy.ts` — Bearer Token 解析，payload `{ sub, username, role }`
  - `backend/src/auth/jwt-auth.guard.ts` — 全局守卫，`@Public()` 放行，失败返回 401/`40101`
  - `backend/src/auth/roles.guard.ts` — `@Roles('ADMIN')` 校验，失败返回 403/`40301`
  - `backend/src/auth/public.decorator.ts` — `@Public()`
  - `backend/src/auth/roles.decorator.ts` — `@Roles(...)`
  - `backend/src/auth/auth.module.ts` — 注册 `APP_GUARD`
  - `backend/src/auth/auth.types.ts` — `JwtPayload` / `AuthUser`
- 前端
  - `frontend/src/views/Login.vue` — 登录表单，token/role 写入 `localStorage`
  - `frontend/src/router/index.ts` — 登录态与 ADMIN 路由守卫
  - `frontend/src/api/client.ts` — `TOKEN_KEY` / `ROLE_KEY`、请求头注入
- 数据模型：`backend/prisma/schema.prisma` → `User`
- 测试：`backend/src/auth/auth.service.spec.ts`、`roles.guard.spec.ts`

### 设备台账 (Device CRUD)

已实现分页、名称/资产编号/机房/项目模糊搜索、状态筛选、新增、编辑、删除、上下线、详情抽屉、图片上传、URL query 状态同步。设备已扩展资产属性字段，列表与表单均已接入。

- 后端
  - `backend/src/device/device.controller.ts` — 全部设备接口，列表注入 `@CurrentUser()` 做数据权限
  - `backend/src/device/device.service.ts` — 查询/CRUD/二维码/更新图片，查询自动叠加数据权限
  - `backend/src/device/device-fields.ts` — 扩展字段清单、最大长度、`pickDeviceTextFields()` 归一化
  - `backend/src/device/device-scope.ts` — 数据权限解析与 Prisma where 构造
  - `backend/src/device/create-device.dto.ts` — `CreateDeviceDto`（class-validator）+ `DeviceStatus` + `DEVICE_STATUSES`
  - `backend/src/device/update-device.dto.ts` — 全部可更新字段
  - `backend/src/device/update-device-status.dto.ts`
  - `backend/src/device/query-device.dto.ts` — `page` / `pageSize` / `name` / `status` / `assetNo` / `machineRoom` / `project`
  - `backend/src/storage/storage.service.ts` — MinIO 上传
  - `backend/src/storage/storage.module.ts`
- 前端
  - `frontend/src/components/DeviceList.vue` — 台账页面全部逻辑（表格、搜索、弹窗、抽屉、二维码、上传）
  - `frontend/src/api/client.ts` — axios 实例
  - `frontend/src/api/types.ts` — `Result<T>`
  - `frontend/src/style.css` — 设备表单弹窗滚动、抽屉/图片样式
- 数据模型：`backend/prisma/schema.prisma` → `Device`
- 扩展字段（均可空）：`assetNo`（资产编号，**唯一**）、`serialNo`、`category`、`machineRoom`、`cabinet`、`uPosition`、`project`、`contractNo`、`supplier`、`owner`、`remark`
- 查询行为：`name` / `assetNo` / `machineRoom` / `project` 为包含匹配，`status` 为等值匹配
- 唯一性冲突：重复 `assetNo` 返回 `400 / code 40001 / 资产编号已存在`
- 状态值：`ACTIVE` / `MAINTENANCE` / `OFFLINE`
- 测试：`device.service.spec.ts`、`device.controller.spec.ts`、`device-scope.spec.ts`、`test/app.e2e-spec.ts`

### 数据权限 (Data Scope)

已实现按**机房 / 项目**维度的数据过滤，列表与仪表盘统计共用同一套范围规则。

- `User.machineRooms` / `User.projects`：逗号分隔的授权范围（`String?`，支持中英文逗号/分号），seed 账号默认为 `null`。
- `ADMIN`：不受限，且不额外查库。
- `USER`：按当前登录用户 id 实时读取权限字段，**旧 Token 修改权限后立即生效**，无需重新登录。
- 规则：`ADMIN` 不受限；用户记录不存在 → 拒绝全部；两个范围都为空 → 不受限（兼容历史账号）；否则按已配置维度生成 `OR` 条件（机房命中或项目命中）。
- 生效接口：`GET /devices`、`GET /dashboard/stats`。
- 权限配置界面：已提供「用户管理」页（ADMIN），可直接分配 `machineRooms` / `projects`，无需再改库。

### 用户管理 (Users)

已实现用户 CRUD、角色分配、数据权限范围配置与密码管理，ADMIN 专属；所有用户可自助修改密码。

- 后端
  - `backend/src/users/users.controller.ts` — `GET/POST /users`、`PATCH /users/:id`、`PATCH /users/:id/password`、`DELETE /users/:id`（全部 `ADMIN`）
  - `backend/src/users/users.service.ts` — 分页查询、创建、更新、重置密码、删除；响应 `SafeUser` 剔除 password
  - `backend/src/users/create-user.dto.ts` / `update-user.dto.ts` / `query-user.dto.ts` / `reset-user-password.dto.ts`
  - `backend/src/users/users.module.ts`，在 `app.module.ts` 注册
  - `backend/src/audit/audit.decorator.ts` — `@Audit(action, target)`，`target` 取 `'device' | 'user'`
  - `backend/src/audit/audit.interceptor.ts` — 按 target 选择快照与 request 白名单（`USER_AUDIT_FIELDS = username/role/machineRooms/projects`，password 不入审计）
  - `backend/src/audit/audit.service.ts` — 新增 `findUserSnapshot()`
  - `backend/src/auth/auth.controller.ts` — `PATCH /auth/change-password`（自助改密，旧密码错返回 `40101 原密码错误`）
- 前端
  - `frontend/src/components/UserList.vue` — 用户管理页：分页、用户名/角色筛选、新建/编辑（机房/项目多选标签）、重置密码、删除、当前账号标记
  - `frontend/src/layouts/MainLayout.vue` — 侧边栏「用户管理」（仅 ADMIN 可见）+ 顶栏用户下拉「修改密码」对话框（成功后清除 token 并跳登录）
  - `frontend/src/router/index.ts` — `/users` 路由 + ADMIN 守卫
  - `frontend/src/views/AuditLogList.vue` — 补充 `UPDATE_IMAGE` / `RESET_PASSWORD` / `CHANGE_PASSWORD` 标签；目标列改名「目标 ID」
- 防护规则：不能修改自己的角色；不能删除当前登录账号；不能降权/删除最后一个 ADMIN（`40001`）；用户名重复 `40001 用户名已存在`；用户不存在 `40401 用户不存在`。
- 测试：`backend/src/users/users.service.spec.ts`（13）、`backend/src/audit/audit.interceptor.spec.ts`（5）、`test/app.e2e-spec.ts`（17）。

### 仪表盘 (Dashboard)

- `backend/src/dashboard/dashboard.controller.ts` — `GET /dashboard/stats`，注入 `@CurrentUser()`
- `backend/src/dashboard/dashboard.service.ts` — `count` + `groupBy`，统计范围与设备列表一致
- `frontend/src/views/Dashboard.vue` — 4 张统计卡 + ECharts 环形饼图
- 需要登录，非公开接口；USER 只能统计其授权范围内的设备。

### 移动端扫码 (Scan)

已实现二维码生成、公开只读详情页、404/网络错误处理。

- `backend/src/device/device.service.ts` → `generateQrCode()`，内容为 `${FRONTEND_URL}/scan/{deviceId}`
- `backend/src/device/device.controller.ts` → `GET /devices/:id` 标记 `@Public()`；`GET /devices/:id/qrcode` 需登录
- `frontend/src/views/ScanDetail.vue` — 公开扫码页，使用 `publicApiClient`；已展示资产编号、SN、分类、机房、机柜、U 位、项目、负责人、备注
- `frontend/src/router/index.ts` — `/scan/:id` 配置 `meta: { public: true }`
- `frontend/src/style.css` — `.scan-page` / `.scan-card` / 640px 断点

### 审计日志 (Audit Log)

已实现全局拦截、before/after/request 记录、ADMIN 分页查询与前端展示。

- `backend/src/audit/audit.decorator.ts` — `@Audit(action, target = 'device')`
- `backend/src/audit/audit.interceptor.ts` — 全局 `APP_INTERCEPTOR`，before 快照按 target 分流
- `backend/src/audit/audit.service.ts` — 写日志、分页、设备快照、用户快照
- `backend/src/audit/audit.controller.ts` — `GET /audit-logs`（ADMIN）
- `backend/src/audit/query-audit-log.dto.ts` — `page` / `pageSize` / `startTime` / `endTime`
- `backend/src/audit/audit.module.ts`
- `frontend/src/views/AuditLogList.vue` — 表格 + 日期筛选 + 详情 Popover
- 数据模型：`backend/prisma/schema.prisma` → `AuditLog`（无物理外键）
- 已记录动作：设备 `CREATE` / `UPDATE` / `DELETE` / `CHANGE_STATUS` / `UPDATE_IMAGE`；用户 `CREATE` / `UPDATE` / `DELETE` / `RESET_PASSWORD` / `CHANGE_PASSWORD`
- 用户类审计的 request 快照只含 `username` / `role` / `machineRooms` / `projects`，密码字段不落库

### 全局布局与基础设施 (Layout & Infra)

- `frontend/src/layouts/MainLayout.vue` — 侧边栏（含仅 ADMIN 可见的「用户管理」）+ 顶栏用户下拉（修改密码 / 退出登录）+ 内容区
- `frontend/src/App.vue` — `NConfigProvider` + `NMessageProvider`
- `frontend/src/style.css` — 全局样式与布局类
- `backend/src/main.ts` — `/api/v1`、ValidationPipe、CORS、端口
- `backend/src/app.module.ts` — 模块聚合
- `backend/src/common/result.ts` — `Result<T>` / `successResult`
- `backend/src/common/validation-pipe.ts` — 全局 ValidationPipe 工厂（统一 40001 错误包装）
- `backend/src/auth/current-user.decorator.ts` — `@CurrentUser()` 读取 `request.user`
- `backend/src/prisma/prisma.service.ts` — Prisma 生命周期
- `backend/src/health/health.controller.ts` — `GET /health`（`@Public()`）执行 `SELECT 1`
- `backend/prisma/schema.prisma` — 唯一表结构来源
- `backend/prisma/seed.js` — 初始化 `admin` / `user`，密码 `123456`
- `docker-compose.yml` — MySQL + MinIO
- `mysql/init/01-prisma-migration.sql` — 授予 `imc` 用户 `CREATE, DROP`
- `backend/.env.example` — 全部环境变量模板

### 现有 API 清单

| 方法 | 路径 | 权限 |
|---|---|---|
| POST | `/api/v1/auth/login` | 公开 |
| PATCH | `/api/v1/auth/change-password` | 登录 |
| GET | `/api/v1/health` | 公开 |
| GET | `/api/v1/dashboard/stats` | 登录 |
| GET | `/api/v1/devices` | 登录 |
| GET | `/api/v1/devices/:id` | **公开** |
| GET | `/api/v1/devices/:id/qrcode` | 登录 |
| POST | `/api/v1/devices` | ADMIN |
| PATCH | `/api/v1/devices/:id` | ADMIN |
| PATCH | `/api/v1/devices/:id/status` | ADMIN |
| POST | `/api/v1/devices/:id/image` | ADMIN |
| DELETE | `/api/v1/devices/:id` | ADMIN |
| GET | `/api/v1/users` | ADMIN |
| POST | `/api/v1/users` | ADMIN |
| PATCH | `/api/v1/users/:id` | ADMIN |
| PATCH | `/api/v1/users/:id/password` | ADMIN |
| DELETE | `/api/v1/users/:id` | ADMIN |
| GET | `/api/v1/audit-logs` | ADMIN |

> 数据权限：`GET /devices` 与 `GET /dashboard/stats` 会按当前用户 `machineRooms` / `projects` 过滤；ADMIN 不受限。
> `GET /devices` 可选查询参数：`page`、`pageSize`、`name`、`status`、`assetNo`、`machineRoom`、`project`。
> 写接口 `POST /devices`、`PATCH /devices/:id` 支持全部扩展字段；重复 `assetNo` 返回 40001。

---

## 3. 未实现 / 待开发模块 (Roadmap)

### P0 — 已完成（2026-12-03）

- **用户管理 + 数据权限 UI**：ADMIN 可在「用户管理」页完成用户新增/编辑/删除、角色分配、机房/项目范围配置、重置密码；所有用户可从顶栏「修改密码」自助改密。验证方式：admin 建 `testuser`（机房=信息中心4楼机房）→ testuser 登录仅见该机房设备、仪表盘 total=1 → admin 改为其他机房后旧 Token 立即只剩新范围数据 → 删除用户后无法登录。
- **设备字段扩展**：已新增资产编号（唯一）、SN、分类、机房、机柜、U 位、项目、合同号、供应商、负责人、备注；表单、列表、详情、扫码页、审计 request 均已接入。
- **数据权限**：已支持按机房/项目过滤设备列表与仪表盘；ADMIN 不受限，USER 权限实时生效。验证方式：赋权前可见 A+B，赋权后旧 Token 仅可见 A，仪表盘 total 同步为 1。
- 自动化验证：后端 `npm run build` / `npm run lint` 通过，单元测试 70/70、e2e 17/17；前端 `npm run build` 通过。
- 手动验证（用户管理）：admin/123456 登录 → 侧边栏「用户管理」→ 新建用户（填角色、机房/项目多选）→ 用新账号登录验证设备列表/仪表盘范围 → 修改其范围后旧 Token 立即生效 → 重置密码后旧密码失效 → 删除用户后无法登录；审计日志出现 `CREATE/UPDATE/RESET_PASSWORD/DELETE` 且目标 ID 正确、details 不含密码。恢复方法：删除测试用户；若改动了 `user` 账号范围，将其 `machineRooms`/`projects` 置回 `null`。
- 手动验证（自助改密）：顶栏下拉「修改密码」→ 原密码错提示「原密码错误」→ 正确修改后自动退出 → 新密码可登录。
- 手动验证（设备字段扩展）：admin/123456 登录后新增/编辑设备填 11 个扩展字段，保存后回显正常；列表新列与搜索可用；重复 assetNo 返回 `40001 资产编号已存在`；扫码页 `/scan/{deviceId}` 展示新字段；审计日志 request 含新字段。
- 手动验证（数据权限）：在「用户管理」把 `user` 账号的 `machineRooms` 设为某机房 → user/123456 旧 Token 下设备列表与仪表盘仅见范围内数据；ADMIN 不受限；置回空恢复。

### P0 — 待开发

- **系统设置页面**：侧边栏菜单已存在但 `disabled: true`（`MainLayout.vue`），无路由与页面。
- **设备导入 / 导出**：Excel 导入导出未实现。
- **移动端工程**：UniApp（H5 + 微信小程序）目录尚不存在。
- **前端移动端适配**：仅设备抽屉/表单和扫码页有 640px 处理；侧边栏不会自动折叠，表格未卡片化。

### P1 — 一期业务模块

- **出入库管理**：入库 / 出库 / 归还 / 调拨及流水查询。
- **上下线流水**：当前只有 `Device.status`，无历史记录表。
- **维修记录**：维修单、故障描述、处理结果。
- **维保 / 续保**：合同、到期计算、到期提醒任务。
- **到期提醒**：定时任务/通知机制未搭建。
- **位置管理**：机房 → 机柜 → U 位树结构。
- **项目 / 合同 / 供应商管理**。
- **附件管理**：目前仅单张设备图片，无多附件。
- **登录日志**：当前只有操作审计，无登录成功/失败日志。
- **Redis**：README/架构提到，但 Compose 与代码均未接入。
- **审计增强**：按操作人/动作/目标筛选；登录日志；导出。

### P2 — 二期 / 三期

- 微信扫码登录、企业微信扫码登录、统一身份认证平台。
- 标签打印、扫码入库/盘点/位置变更、OCR 标签识别。
- 审批流、巡检系统。
- 更完整的统计分析报表（当前仅状态饼图）。

---

## 4. AI 开发避坑指南 (Gotchas)

### 网络与联调

1. **真机扫码必须用局域网 IP**
   - `FRONTEND_URL` 决定二维码内容，默认 `http://localhost:5173`，手机扫码会指向手机自身。
   - 改为 `http://<电脑局域网IP>:5173`，同时把 `FRONTEND_ORIGIN` 改成同一地址以通过 CORS。
   - 手机打不开页面时先查网络面：确认手机 Wi-Fi 与本机同网段（本机为 `172.20.10.0/28`，IP 需落在 `.1~.14`）、同 Wi-Fi、非蜂窝；路由器「AP 隔离/客户端隔离」会直接拦掉。排查方法：`ss -tan` 看有无手机 IP 连接、`ip neigh` 看 ARP 表有无手机，两者皆无即包没到本机，属手机侧网络问题而非服务端。
2. **`MINIO_PUBLIC_URL` 也必须是局域网 IP**
   否则手机能拿到图片 URL 但加载失败（`127.0.0.1:9000` 只在本机有效）。
3. **前端必须监听 0.0.0.0**
   `vite.config.ts` 已配置 `server.host: '0.0.0.0'`；若移除，需用 `npm run dev -- --host 0.0.0.0`。
4. **没有 Vite 代理**
   前端直连 `http://<hostname>:3000/api/v1`，CORS 必须放行；改后端端口时前端会失联，需设 `VITE_API_BASE_URL`。
5. **Axios baseURL 必须动态读取**
   `frontend/src/api/client.ts` 优先 `VITE_API_BASE_URL`，否则用 `window.location.hostname` 拼 `:3000/api/v1`。
   **绝对禁止硬编码 `localhost:3000`**，否则真机扫码无法请求后端。

### Naive UI

6. **`NUpload` 自定义上传要取 `options.file.file`**
   `options.file` 是 `UploadFileInfo`，真正的 `File` 在 `.file`：
   ```ts
   const rawFile = options.file.file
   ```
   直接用 `options.file` 会导致 `FormData.append` 失败。
7. **`useMessage()` 必须在 `NMessageProvider` 内**
   `App.vue` 已包裹；`api/client.ts` 在组件外用 `createDiscreteApi(['message'])`。
8. **表格操作列用 `h()` 渲染**
   `DeviceList.vue` / `AuditLogList.vue` 的操作列、标签、Popconfirm 都是 `h(NButton, ...)` 写法。
9. **弹窗/抽屉关闭后要重置状态**
   参考 `@after-leave="resetDetailDrawer"` / `@after-leave="closeQrModal"`。
10. **`NConfigProvider` 未设置 theme**
    当前无暗黑模式；如需暗色需传 `darkTheme` 并统一主题变量。

### 后端与数据库

11. **Prisma 用 `db push`，不要手写 SQL 改表**
    改 `backend/prisma/schema.prisma` → `npx prisma db push`。
12. **MySQL 用户需要 CREATE/DROP 权限**
    `mysql/init/01-prisma-migration.sql` 已授权；已有 volume 时脚本不会重跑，需手动 `GRANT`。
13. **后端 ESM 相对导入必须带 `.js`**
    如 `import { DeviceService } from './device.service.js'`。
14. **`@Audit` 接口必须同时有 `JwtAuthGuard`**
    拦截器依赖 `request.user`，否则抛 `50001`。
15. **`AuditInterceptor.pickRequestFields` 使用 `DEVICE_MUTABLE_FIELDS`**
    设备写请求会记录全部扩展字段；图片上传等非设备接口的 `request` 仍为 `{}`。新增敏感字段时注意脱敏。
16. **状态值三处重复，必须同步改**
    后端 `DEVICE_STATUSES`、前端 `DeviceStatus/statusOptions`、仪表盘 `statusColors`。
17. **`DeviceService.findAll()` 是死代码**
    没有路由调用，不要误以为已暴露。
18. **`GET /devices/:id` 是公开接口**
    拿到 UUID 即可读设备名称/型号/图片；敏感场景需改为扫码令牌或裁剪字段。
19. **筛选查询可能不刷新**
    `DeviceList.vue` 的 `queryDevices()` 仅 `syncUrl()`；URL query 未变化时 `watch(route.query)` 不触发。
    修复：同步后显式调用 `loadDevices()`。

### 工程细节

20. **前端 tsconfig `erasableSyntaxOnly`**
    禁止 `enum`、构造函数参数属性；用 `as const` 对象或联合类型代替。
21. **JWT 存在 `localStorage`**
    有 XSS 风险；后续可评估 httpOnly Cookie。
22. **`index.html` 的 `lang="en"`**
    内容为中文，建议改 `zh-CN`。
23. **提交范围核对**
    历史改动已全部提交（P0 `02c500b`，用户管理见最新提交）。新增功能提交前请 `git status` 确认无临时文件/日志；`AGENTS.md` 首行由用户添加，勿动。
24. **DTO 必须值导入，不能 `import type`**
    `@Body() input: CreateDeviceDto` 的类若用 `import type` 引入，`design:paramtypes` 会退化为 `Object/Function`，ValidationPipe 不转换、不校验，字段还可能被 whitelist 丢弃。本轮曾因此导致创建接口报“设备名称和型号不能为空”。
25. **`assetNo` 唯一冲突用 P2002 映射**
    `DeviceService` 捕获 Prisma `P2002` → `400 / 40001 / 资产编号已存在`；用户 `username` 重复同理 → `40001 用户名已存在`。新增唯一字段时沿用该模式。
26. **`@Audit` 第二参数区分审计目标**
    `@Audit(action, 'user')` 才会用用户快照与 `USER_AUDIT_FIELDS`；漏写第二参数会按设备处理，before 快照查错表。
27. **审计要求响应 data 含 `id`**
    `targetId` 取自响应 `data.id`；用户删除返回 `{ id }`（不是 `null`），否则拦截器抛 `50001 审计上下文缺少目标 ID`。
28. **密码字段绝不进审计**
    `USER_AUDIT_FIELDS` 只含 `username/role/machineRooms/projects`；重置/修改密码只记录动作，details 不落明文或哈希。
29. **用户管理页在 `components/` 下**
    `frontend/src/components/UserList.vue`（与 `DeviceList.vue` 一致），路由已按该路径导入；挪到 `views/` 需同步改 `router/index.ts`。

---

## 5. 常用启动与运行命令

### 首次启动

```bash
# 1) 基础设施：MySQL(3307) + MinIO(9000/9001)
docker compose up -d

# 2) 后端
cd backend
npm install
cp .env.example .env        # 修改 JWT_SECRET；真机联调改 FRONTEND_URL / MINIO_PUBLIC_URL
npx prisma generate
npx prisma db push
node prisma/seed.js         # 创建 admin / user，密码 123456
npm run start:dev           # http://localhost:3000/api/v1

# 3) 前端（新终端）
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

### 日常命令

```bash
# 后端
cd backend
npm run start:dev     # 开发热重载
npm run build         # nest build
npm run lint          # oxlint
npm test              # vitest 单元测试
npm run test:e2e      # vitest e2e（mock Prisma / MinIO）
npx prisma studio     # 可选：数据可视化

# 前端
cd frontend
npm run dev
npm run build         # vue-tsc 类型检查 + vite build
npm run preview

# 基础设施
docker compose up -d
docker compose ps
docker compose logs -f mysql
docker compose down          # 保留数据卷
docker compose down -v       # 删除数据卷（慎用）
```

### 默认账号

| 账号 | 密码 | 角色 |
|---|---|---|
| `admin` | `123456` | ADMIN |
| `user` | `123456` | USER |

### 关键地址

- 前端：`http://localhost:5173`
- 后端：`http://localhost:3000/api/v1`
- 健康检查：`http://localhost:3000/api/v1/health`
- MinIO 控制台：`http://localhost:9001`（`minioadmin` / `minioadmin123`）
- MySQL：`localhost:3307`，库 `imc`

### 局域网真机联调

```env
# backend/.env
FRONTEND_ORIGIN=http://172.20.10.2:5173
FRONTEND_URL=http://172.20.10.2:5173
MINIO_PUBLIC_URL=http://172.20.10.2:9000
```

重启后端；手机访问 `http://172.20.10.2:5173`；二维码内容自动变为
`http://172.20.10.2:5173/scan/{deviceId}`。
