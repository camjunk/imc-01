/**
 * 用户审计请求字段的唯一定义来源。
 * 密码类字段（password/oldPassword/newPassword）不进入审计 request 快照。
 */
export const USER_AUDIT_FIELDS = [
  'username',
  'role',
  'machineRooms',
  'projects',
] as const;
