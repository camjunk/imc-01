# REST API 接口设计草案（V1）

## 一、接口设计原则

### 1. 基本风格
- RESTful 风格
- JSON 传输
- UTF-8 编码
- HTTPS
- Token 鉴权

### 2. 统一前缀建议
`/api/v1`

### 3. 统一返回格式建议

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "traceId": "xxx"
}
```

### 4. 分页返回格式建议

```json
{
  "code": 0,
  "message": "success",
  "data": {
    "list": [],
    "pageNum": 1,
    "pageSize": 20,
    "total": 100
  }
}
```

### 5. 鉴权方式
请求头：
`Authorization: Bearer {token}`

## 二、接口模块总览

1. 认证登录接口
2. 用户与权限接口
3. 设备管理接口
4. 项目/合同/供应商接口
5. 位置管理接口
6. 出入库接口
7. 上下线接口
8. 维修接口
9. 维保/续保接口
10. 附件接口
11. 通知提醒接口
12. 日志接口
13. 二维码/扫码接口（二期）
14. 统计报表接口（二期）

## 三、认证登录接口

### 1. 账号密码登录
`POST /api/v1/auth/login`

请求参数：
```json
{
  "username": "admin",
  "password": "123456",
  "captchaCode": "abcd",
  "captchaKey": "xxxx"
}
```

### 2. 获取当前登录用户信息
`GET /api/v1/auth/me`

### 3. 退出登录
`POST /api/v1/auth/logout`

### 4. 刷新 Token
`POST /api/v1/auth/refresh-token`

### 5. 微信扫码登录二维码获取
`GET /api/v1/auth/wechat/qrcode`

### 6. 查询微信扫码登录状态
`GET /api/v1/auth/wechat/qrcode/status`

### 7. 企业微信扫码登录入口
`GET /api/v1/auth/wecom/login-url`

### 8. 统一身份认证平台登录入口
`GET /api/v1/auth/sso/login-url`

### 9. SSO 登录回调
`GET /api/v1/auth/sso/callback`

### 10. 用户绑定第三方登录
`POST /api/v1/auth/bind`

### 11. 解绑第三方登录
`POST /api/v1/auth/unbind`

## 四、用户与权限接口

- `GET /api/v1/users`
- `POST /api/v1/users`
- `GET /api/v1/users/{id}`
- `PUT /api/v1/users/{id}`
- `POST /api/v1/users/{id}/status`
- `POST /api/v1/users/{id}/reset-password`
- `GET /api/v1/roles`
- `POST /api/v1/roles`
- `PUT /api/v1/roles/{id}`
- `POST /api/v1/roles/{id}/permissions`
- `GET /api/v1/permissions/tree`

## 五、设备管理接口

- `GET /api/v1/devices`
- `POST /api/v1/devices`
- `GET /api/v1/devices/{id}`
- `PUT /api/v1/devices/{id}`
- `DELETE /api/v1/devices/{id}`
- `POST /api/v1/devices/import`
- `GET /api/v1/devices/export`
- `GET /api/v1/device-categories`
- `POST /api/v1/device-categories`
- `PUT /api/v1/device-categories/{id}`

## 六、项目、合同、供应商接口

### 项目
- `GET /api/v1/projects`
- `POST /api/v1/projects`
- `GET /api/v1/projects/{id}`
- `PUT /api/v1/projects/{id}`

### 合同
- `GET /api/v1/contracts`
- `POST /api/v1/contracts`
- `GET /api/v1/contracts/{id}`
- `PUT /api/v1/contracts/{id}`

### 供应商
- `GET /api/v1/suppliers`
- `POST /api/v1/suppliers`
- `GET /api/v1/suppliers/{id}`
- `PUT /api/v1/suppliers/{id}`

## 七、位置管理接口

- `GET /api/v1/locations/tree`
- `POST /api/v1/locations`
- `PUT /api/v1/locations/{id}`
- `DELETE /api/v1/locations/{id}`
- `GET /api/v1/locations/{id}/devices`

## 八、出入库接口

- `POST /api/v1/device-stock/in`
- `POST /api/v1/device-stock/out`
- `POST /api/v1/device-stock/return`
- `POST /api/v1/device-stock/transfer`
- `GET /api/v1/device-stock/records`

## 九、上下线接口

- `POST /api/v1/device-online/online`
- `POST /api/v1/device-online/offline`
- `GET /api/v1/device-online/records`

## 十、维修接口

- `GET /api/v1/device-repairs`
- `POST /api/v1/device-repairs`
- `GET /api/v1/device-repairs/{id}`
- `PUT /api/v1/device-repairs/{id}`
- `POST /api/v1/device-repairs/{id}/complete`

## 十一、维保与续保接口

- `GET /api/v1/devices/{id}/maintenance`
- `GET /api/v1/device-renewals`
- `POST /api/v1/device-renewals`
- `GET /api/v1/device-renewals/{id}`
- `PUT /api/v1/device-renewals/{id}`
- `GET /api/v1/maintenance/expiring`

## 十二、附件接口

- `POST /api/v1/attachments/upload`
- `GET /api/v1/attachments`
- `DELETE /api/v1/attachments/{id}`

## 十三、通知提醒接口

- `GET /api/v1/notifications/my`
- `GET /api/v1/notifications/{id}`
- `POST /api/v1/notifications/{id}/read`
- `POST /api/v1/notifications/read-all`

## 十四、日志接口

- `GET /api/v1/logs/operations`
- `GET /api/v1/logs/logins`

## 十五、二期接口：二���码与扫码

- `POST /api/v1/device-qrcodes/generate`
- `GET /api/v1/device-qrcodes/{deviceId}`
- `POST /api/v1/device-qrcodes/{deviceId}/print`
- `GET /api/v1/scan/device-info`
- `POST /api/v1/scan/stock-in/parse`

## 十六、二期接口：统计分析

- `GET /api/v1/statistics/dashboard`
- `GET /api/v1/statistics/devices/status`
- `GET /api/v1/statistics/devices/brand`
- `GET /api/v1/statistics/devices/project`
- `GET /api/v1/statistics/repairs`
- `GET /api/v1/statistics/maintenance-expire`
- `GET /api/v1/statistics/renewal-cost`

## 十七、接口权限建议

### 设备模块
- `device:view`
- `device:add`
- `device:edit`
- `device:delete`
- `device:import`
- `device:export`

### 出入库
- `stock:in`
- `stock:out`
- `stock:return`
- `stock:transfer`
- `stock:record:view`

### 维修
- `repair:view`
- `repair:add`
- `repair:edit`
- `repair:complete`

### 续保
- `renewal:view`
- `renewal:add`
- `renewal:edit`

### 日志
- `log:operation:view`
- `log:login:view`

### 认证配置
- `auth-config:view`
- `auth-config:edit`

## 十八、推荐错误码规范

- `0`：成功
- `40001`：参数错误
- `40002`：数据不存在
- `40003`：状态不允许操作
- `40004`：重复数据
- `40101`：未登录
- `40102`：Token 无效
- `40301`：无权限
- `50000`：系统异常
