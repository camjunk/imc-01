# 数据库表结构设计草案（V1）

## 一、设计原则

建议按“主数据 + 业务流水 + 关系关联 + 审计日志”四类表来设计。

### 1. 主数据
- 用户
- 角色
- 权限
- 设备
- 项目
- 合同
- 供应商
- 位置
- 设备分类

### 2. 业务流水
- 出入库记录
- 上下线记录
- 维修记录
- 维保记录
- 续保记录
- 位置变更记录
- 提醒记录
- 扫码记录

### 3. 关系关联
- 用户角色关系
- 角色权限关系
- 用户认证绑定关系
- 设备项目关系
- 设备合同关系

### 4. 审计日志
- 操作日志
- 登录日志
- 审计日志

## 二、建议核心表清单

### A. 组织与权限
1. `sys_user`
2. `sys_role`
3. `sys_permission`
4. `sys_user_role`
5. `sys_role_permission`
6. `sys_data_scope`
7. `sys_user_auth_binding`

### B. 基础业务主数据
8. `asset_device`
9. `asset_device_category`
10. `asset_device_status_dict`
11. `asset_project`
12. `asset_contract`
13. `asset_supplier`
14. `asset_location`

### C. 设备业务记录
15. `asset_device_stock_record`
16. `asset_device_online_record`
17. `asset_device_location_change`
18. `asset_device_repair_record`
19. `asset_device_maintenance_record`
20. `asset_device_renewal_record`

### D. 扫码与二维码
21. `asset_device_qrcode`
22. `asset_device_scan_record`

### E. 附件与提醒
23. `sys_attachment`
24. `biz_notification`
25. `biz_notification_send_log`

### F. 日志审计
26. `sys_operation_log`
27. `sys_login_log`
28. `sys_audit_log`

## 三、核心表摘要说明

### 用户表 `sys_user`
用于存储系统内部用户主档。

建议字段：
- id
- username
- password_hash
- real_name
- mobile
- email
- employee_no
- department_name
- position_name
- status
- is_admin
- last_login_at
- last_login_ip
- remark
- created_at
- updated_at
- deleted_flag

### 角色表 `sys_role`
建议字段：
- id
- role_code
- role_name
- role_type
- status
- remark

### 权限表 `sys_permission`
建议字段：
- id
- permission_code
- permission_name
- permission_type
- parent_id
- path
- component
- icon
- sort_no
- status

### 用户认证绑定表 `sys_user_auth_binding`
用于微信、企业微信、统一认证、账号密码等绑定。

建议字段：
- id
- user_id
- auth_type（LOCAL/WECHAT/WECOM/SSO）
- auth_app_id
- auth_open_id
- auth_union_id
- auth_subject
- auth_account
- bind_status
- bound_at
- last_login_at

### 设备分类表 `asset_device_category`
建议字段：
- id
- parent_id
- category_code
- category_name
- category_level
- sort_no
- status

### 项目表 `asset_project`
建议字段：
- id
- project_code
- project_name
- project_manager
- project_manager_user_id
- department_name
- status
- description
- start_date
- end_date

### 合同表 `asset_contract`
建议字段：
- id
- contract_no
- contract_name
- contract_type
- supplier_id
- amount
- sign_date
- start_date
- end_date
- status

### 供应商表 `asset_supplier`
建议字段：
- id
- supplier_code
- supplier_name
- contact_person
- contact_mobile
- contact_phone
- contact_email
- address
- status

### 位置表 `asset_location`
建议字段：
- id
- parent_id
- location_code
- location_name
- location_type
- full_path
- level_no
- sort_no
- status

### 设备主表 `asset_device`
建议字段：
- id
- device_code
- device_name
- brand
- model
- specification
- function_type
- category_id
- serial_no
- manufacturer_code
- original_barcode
- original_qrcode
- project_id
- contract_id
- manager_user_id
- manager_name
- department_name
- current_status
- current_location_id
- current_online_status
- current_stock_status
- purchase_date
- stock_in_date
- stock_out_date
- first_online_at
- last_online_at
- last_offline_at
- scrap_date
- current_maintenance_status
- current_maintenance_start_date
- current_maintenance_end_date
- current_maintenance_supplier_id
- current_maintenance_contract_id
- device_qrcode_no
- qrcode_status
- label_printed_flag
- remark

### 出入库记录表 `asset_device_stock_record`
建议字段：
- id
- record_no
- device_id
- operation_type
- before_status
- after_status
- operation_at
- operator_user_id
- operator_name
- receiver_name
- source_location
- target_location
- source_project_id
- target_project_id
- reason
- remark

### 上下线记录表 `asset_device_online_record`
建议字段：
- id
- record_no
- device_id
- operation_type
- operation_at
- operator_user_id
- operator_name
- project_id
- location_id
- reason
- remark

### 维修记录表 `asset_device_repair_record`
建议字段：
- id
- repair_no
- device_id
- fault_time
- report_time
- fault_level
- fault_description
- repair_status
- repair_vendor_id
- repair_user_name
- repair_start_at
- repair_end_at
- repair_result
- replaced_parts
- repair_cost
- remark

### 续保记录表 `asset_device_renewal_record`
建议字段：
- id
- renewal_no
- device_id
- renewal_type
- supplier_id
- contract_id
- start_date
- end_date
- cost_amount
- contact_person
- contact_mobile
- status
- remark

### 二维码表 `asset_device_qrcode`
建议字段：
- id
- device_id
- qrcode_no
- qrcode_content
- qrcode_url
- qrcode_image_path
- print_status
- print_count
- last_print_at
- status

### 扫码记录表 `asset_device_scan_record`
建议字段：
- id
- device_id
- scan_type
- scan_content
- scan_result
- terminal_type
- operator_user_id
- operator_name
- scan_at

### 附件表 `sys_attachment`
建议字段：
- id
- biz_type
- biz_id
- file_name
- file_original_name
- file_path
- file_url
- file_size
- file_suffix
- mime_type
- uploaded_by
- uploaded_at

### 通知表 `biz_notification`
建议字段：
- id
- notification_type
- title
- content
- biz_type
- biz_id
- receiver_user_id
- receiver_name
- read_flag
- read_at
- status

### 操作日志表 `sys_operation_log`
建议字段：
- id
- module_name
- business_type
- operation_type
- biz_id
- operator_user_id
- operator_name
- request_method
- request_url
- request_params
- response_result
- ip_address
- terminal_type
- operation_at

### 登录日志表 `sys_login_log`
建议字段：
- id
- user_id
- username
- login_type
- login_result
- ip_address
- user_agent
- device_info
- login_at
- fail_reason

## 四、关键设计建议

1. 设备主表只保留当前状态和摘要信息，历史必须进流水表。
2. 维保与续保一定保留历史，不要覆盖旧数据。
3. 第三方登录要通过绑定表实现，不要把 openid/subject 直接写到用户表。
4. 二维码建议独立成表，便于重生成、打印计数和后续扩展。
5. 附件建议统一表，通过 `biz_type + biz_id` 关联业务。
