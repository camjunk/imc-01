import { SetMetadata } from '@nestjs/common';

export const AUDIT_ACTION_KEY = 'auditAction';
export const AUDIT_TARGET_KEY = 'auditTarget';

export type AuditTarget = 'device' | 'user';

/**
 * 审计标记。target 决定拦截器取 before 快照与请求脱敏白名单的规则，
 * 缺省 'device'，保持对既有 @Audit(action) 调用的完全兼容。
 */
export const Audit = (action: string, target: AuditTarget = 'device') => {
  const actionMeta = SetMetadata(AUDIT_ACTION_KEY, action);
  const targetMeta = SetMetadata(AUDIT_TARGET_KEY, target);
  return (
    targetObject: object,
    propertyKey?: string | symbol,
    descriptor?: PropertyDescriptor,
  ): void => {
    (actionMeta as (
      t: object,
      k?: string | symbol,
      d?: PropertyDescriptor,
    ) => void)(targetObject, propertyKey, descriptor);
    (targetMeta as (
      t: object,
      k?: string | symbol,
      d?: PropertyDescriptor,
    ) => void)(targetObject, propertyKey, descriptor);
  };
};
