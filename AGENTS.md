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

## 接口约定
- 列表分页参数统一使用 `page` (默认1) 和 `pageSize` (默认10)。
- 分页响应格式统一为 `Result<{ list: T[], total: number }>`。
- 前端表格需配合 Naive UI 的 NPagination 组件。
