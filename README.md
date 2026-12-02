# IMC-01 数据中心机房设备管理系统

这是一个面向数据中心/机房场景的设备全生命周期管理系统规划仓库，当前主要用于沉淀项目需求、架构设计、数据库设计、接口设计与实施计划。

## 项目目标

建设一个支持 **Web + 手机端 + 小程序** 的机房设备管理系统，实现：

- 设备资产统一台账
- 出入库管理
- 设备位置管理
- 上下线管理
- 维修记录管理
- 维保与续保管理
- 到期提醒
- 用户、角色、权限管理
- 微信扫码登录
- 统一身份认证平台登录
- 二维码与扫码能力预留

## 当前仓库内容

```text
.
├── README.md
└── docs/
    ├── PRD.md
    ├── system-architecture.md
    ├── database-design.md
    ├── mysql-schema-v1.sql
    ├── api-design-v1.md
    └── project-plan.md
```

## 文档说明

- `docs/PRD.md`：产品需求说明书初稿
- `docs/system-architecture.md`：系统模块结构图与页面菜单结构设计
- `docs/database-design.md`：数据库表结构设计草案
- `docs/mysql-schema-v1.sql`：MySQL 核心建表 SQL 草案
- `docs/api-design-v1.md`：REST API 接口设计草案
- `docs/project-plan.md`：项目开发排期计划表

## 建议技术路线

### 前端
- Web：Vue 3 + Naive UI
- H5 / 小程序：UniApp

### 后端
- Node.js NestJS

### 数据存储
- MySQL 8.x
- Redis
- MinIO / OSS

## 分期建议

### 一期
- 用户与权限
- 设备台账
- 项目/合同/供应商
- 位置管理
- 出入库
- 上下线
- 维修记录
- 维保与续保记录
- 到期提醒
- 附件管理
- 日志管理

### 二期
- 微信扫码登录
- 企业微信扫码登录
- 统一身份认证平台接入
- 设备二维码生成
- 标签打印
- 手机扫码查看设备信息
- 统计分析

### 三期
- 扫码辅助入库
- 扫码盘点
- 扫码位置变更
- OCR 标签识别
- 审批流
- 巡检系统

## 说明

当前仓库以需求与设计文档为主，后续可继续补充：

- 权限矩阵
- 页面原型结构
- 开发任务拆分
- 后端工程初始化
- Web 前端工程初始化
- 小程序工程初始化

## 本地最小骨架启动

```bash
# 启动 MySQL 8
docker compose up -d mysql

# 初始化并启动后端
cd backend
npm install
npx prisma generate
npm run start:dev

# 新开终端启动前端
cd frontend
npm install
npm run dev
```

- 前端地址：`http://localhost:5173`
- 后端地址：`http://localhost:3000`
- 健康检查：`http://localhost:3000/api/v1/health`
- 数据库端口：`3307`

后端可复制 `backend/.env.example` 为 `backend/.env`；示例账号仅用于本地开发。
