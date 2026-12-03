import {
  CallHandler,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { concatMap, from, type Observable } from 'rxjs';
import type { AuthUser } from '../auth/auth.types.js';
import type { Result } from '../common/result.js';
import { DEVICE_MUTABLE_FIELDS } from '../device/device-fields.js';
import { AUDIT_ACTION_KEY } from './audit.decorator.js';
import { AuditService } from './audit.service.js';

type AuditRequest = Request & { user?: AuthUser };
type ResultWithDevice = Result<Record<string, unknown>>;

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const action = this.reflector.getAllAndOverride<string | undefined>(
      AUDIT_ACTION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!action) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<AuditRequest>();
    if (!request.user) {
      throw new HttpException(
        {
          code: 50001,
          message: '审计上下文缺少登录用户',
          data: null,
          traceId: crypto.randomUUID(),
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const routeTargetId = this.readString(request.params?.id);
    const before = routeTargetId && action !== 'CREATE'
      ? await this.auditService.findDeviceSnapshot(routeTargetId)
      : null;

    return next.handle().pipe(
      concatMap((result: ResultWithDevice) => from((async () => {
        const resultTargetId = this.readString(result?.data?.id);
        const targetId = routeTargetId || resultTargetId;
        if (!targetId) {
          throw new HttpException(
            {
              code: 50001,
              message: '审计上下文缺少目标设备 ID',
              data: null,
              traceId: crypto.randomUUID(),
            },
            HttpStatus.INTERNAL_SERVER_ERROR,
          );
        }

        await this.auditService.create({
          userId: request.user!.id,
          username: request.user!.username,
          action,
          targetId,
          details: {
            before,
            after: action === 'DELETE' ? null : result.data ?? null,
            request: this.pickRequestFields(request.body),
          },
        });

        return result;
      })())),
    );
  }

  private readString(value: unknown): string | undefined {
    return typeof value === 'string' && value ? value : undefined;
  }

  private pickRequestFields(body: unknown): Record<string, unknown> {
    if (!body || typeof body !== 'object') {
      return {};
    }

    const input = body as Record<string, unknown>;
    return Object.fromEntries(
      DEVICE_MUTABLE_FIELDS
        .filter((key) => input[key] !== undefined)
        .map((key) => [key, input[key]]),
    );
  }
}
