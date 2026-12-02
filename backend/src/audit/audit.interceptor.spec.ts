import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { lastValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuditInterceptor } from './audit.interceptor.js';
import type { AuditService } from './audit.service.js';

describe('AuditInterceptor', () => {
  function createContext(body: Record<string, unknown> = {}) {
    return {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { id: 'user-1', username: 'admin', role: 'ADMIN' },
          params: { id: 'device-1' },
          body,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  it('writes a successful audited request with before and after data', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue('UPDATE'),
    } as unknown as Reflector;
    const create = vi.fn().mockResolvedValue({ id: 'audit-1' });
    const service = {
      findDeviceSnapshot: vi.fn().mockResolvedValue({
        id: 'device-1',
        name: '旧名称',
      }),
      create,
    } as unknown as AuditService;
    const interceptor = new AuditInterceptor(reflector, service);
    const result = {
      code: 0,
      data: { id: 'device-1', name: '新名称' },
    };

    await expect(lastValueFrom(
      await interceptor.intercept(createContext({ name: '新名称' }), {
        handle: () => of(result),
      } as CallHandler),
    )).resolves.toEqual(result);
    expect(create).toHaveBeenCalledWith({
      userId: 'user-1',
      username: 'admin',
      action: 'UPDATE',
      targetId: 'device-1',
      details: {
        before: { id: 'device-1', name: '旧名称' },
        after: { id: 'device-1', name: '新名称' },
        request: { name: '新名称' },
      },
    });
  });

  it('does not write when the handler fails', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue('UPDATE'),
    } as unknown as Reflector;
    const create = vi.fn();
    const service = {
      findDeviceSnapshot: vi.fn().mockResolvedValue(null),
      create,
    } as unknown as AuditService;
    const interceptor = new AuditInterceptor(reflector, service);

    const observable = await interceptor.intercept(createContext(), {
      handle: () => throwError(() => new Error('handler failed')),
    } as CallHandler);

    await expect(lastValueFrom(observable)).rejects.toThrow('handler failed');
    expect(create).not.toHaveBeenCalled();
  });

  it('skips handlers without audit metadata', async () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const create = vi.fn();
    const service = {
      findDeviceSnapshot: vi.fn(),
      create,
    } as unknown as AuditService;
    const interceptor = new AuditInterceptor(reflector, service);
    const result = { code: 0, data: null };

    await expect(lastValueFrom(
      await interceptor.intercept(createContext(), {
        handle: () => of(result),
      } as CallHandler),
    )).resolves.toEqual(result);
    expect(create).not.toHaveBeenCalled();
  });
});
