@PROJECT_STATUS.md
# imc-01 开发约定

## 技术栈（锁定，勿改）
- 后端：Node.js + NestJS + TypeScript
- ORM：Prisma（或 TypeORM，二选一并锁定）
- 前端：Vue 3 + Naive UI + TypeScript + Vite
- 移动端：UniApp（微信小程序 + H5）
- 存储：MySQL 8 / Redis / MinIO

## UI 原则
- 简洁、扁平、现代
- 优先使用 Naive UI 原生主题变量，避免零散 CSS 覆盖
- 不引入 Element Plus 或 Arco，保持组件库单一

## 必读文档
@docs/architecture.md
@docs/db-schema-v1.sql
@docs/api-draft.md

## 编码规范
- Controller 返回统一 Result<T> 包装
- 所有查询必须考虑数据权限（机房/项目维度）
- 审计日志字段：operator, action, target, timestamp, detail

## 工程结构
- `backend/`: NestJS 后端，Prisma ORM，全局前缀 `/api/v1`
- `frontend/`: Vite + Vue3 + Naive UI，默认运行在 5173 端口
- `docker-compose.yml`: 管理本地 MySQL（及其他后续加入的中间件）

## 数据库约定
- 使用 Prisma 管理表结构，业务修改必须通过修改 `backend/prisma/schema.prisma` 并执行 `npx prisma db push` 完成。

## 后端环境变量约定
- 环境文件：后端运行配置位于 `backend/.env`，该文件已由 `.gitignore` 排除，不得提交到 Git；提交前请同步更新 `backend/.env.example`。
- `PORT`：NestJS 后端监听端口。默认值为 `3000`。
- `FRONTEND_ORIGIN`：前端允许的 CORS 来源。本地默认值为 `http://localhost:5173`。
- `FRONTEND_URL`：生成设备二维码及允许 CORS 的前端完整根地址。局域网真机扫码时应设为当前电脑的可访问地址（例如 `http://172.20.10.2:5173`），扫码地址格式固定为 `${FRONTEND_URL}/scan/{deviceId}`。
- `VITE_API_BASE_URL`：前端可选的 API 根地址（含 `/api/v1`）。未设置时，前端自动使用当前访问主机名拼接 `http://{hostname}:3000/api/v1`，从而支持局域网真机访问。
- `DATABASE_URL`：Prisma MySQL 连接串。本地 Docker Compose 开发环境使用 `mysql://<username>:<password>@localhost:3307/imc`，其中用户、密码以本地 `backend/.env` 为准，不得提交真实密码。
- `JWT_SECRET`：JWT 签名和校验密钥；必须在所有环境中设置为足够长的随机值。不得提交、记录或在日志中输出真实值；可用 `openssl rand -hex 32` 生成。
- `JWT_EXPIRES_IN`：JWT 有效期，单位为秒；本地默认值为 `86400`（24 小时）。
- `MINIO_ENDPOINT` / `MINIO_PORT` / `MINIO_USE_SSL`：后端连接 MinIO 的地址、端口和 SSL 开关；本地 Docker 默认 `127.0.0.1:9000`。
- `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY`：MinIO 访问凭据；真实值仅保留在未跟踪的 `.env`，必须与 Compose 服务配置一致。
- `MINIO_BUCKET`：设备附件 Bucket，默认 `imc-assets`；StorageModule 启动时自动创建并配置公开只读。
- `MINIO_PUBLIC_URL`：浏览器访问 MinIO 图片的公开根地址。局域网联调时必须使用前端可访问的主机地址，不能使用 `localhost`。
- 新增环境变量时，必须同时在 `backend/.env.example` 中补充变量名、用途和安全占位值，并在此处说明默认值或约定。
- 密钥和数据库凭据不得写入源码、提交信息、测试夹具或提交到仓库；测试可使用仅限测试进程使用的固定占位密钥。

## 接口约定
- 列表分页参数统一使用 `page` (默认1) 和 `pageSize` (默认10)。
- 分页响应格式统一为 `Result<{ list: T[], total: number }>`。
- 前端表格需配合 Naive UI 的 NPagination 组件。


## 真机联调约定
- 前端 Axios baseURL 必须使用环境变量或动态读取 `window.location.hostname`，绝对禁止硬编码 `localhost:3000`，否则真机扫码会无法请求后端。
- 移动端扫码页路由为 `/scan/:id`，前端需配置 `meta: { public: true }` 放行，后端详情接口需加 `@Public()`。

## 审计日志约定
- 所有涉及数据的增删改接口，必须加上 `@Audit` 装饰器。
- 审计日志结构包含 before（修改前）、after（修改后）和 request（原始请求体），不设物理外键。

## 功能验证约定
- 每完成一个功能，必须在交付回复中说明验证方法：
  - 自动化验证：给出执行的命令与预期结果（后端 `npm run build` / `npm test` / `npm run test:e2e`；前端 `npm run build`）。
  - 手动验证：给出前置条件（服务、数据库、账号）、操作步骤与预期结果；涉及数据权限等需改库验证的功能，说明改动方式与恢复方法。
- 无法自动化覆盖的部分，必须显式标注「需手动验证」。
