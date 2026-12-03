import type { CallHandler, ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { lastValueFrom, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuditInterceptor } from './audit.interceptor.js';
import type { AuditService } from './audit.service.js';
import { AUDIT_ACTION_KEY } from './audit.decorator.js';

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

  function keyAwareReflector(action: string, target?: string): Reflector {
    return {
      getAllAndOverride: vi.fn((key: string) =>
        key === AUDIT_ACTION_KEY ? action : target,
      ),
    } as unknown as Reflector;
  }

  it('writes user-target audit with user snapshot and password excluded', async () => {
    const reflector = keyAwareReflector('RESET_PASSWORD', 'user');
    const create = vi.fn().mockResolvedValue({ id: 'audit-1' });
    const findUserSnapshot = vi.fn().mockResolvedValue({
      id: 'device-1',
      username: 'zhang',
      role: 'USER',
      machineRooms: '机房A',
      projects: null,
    });
    const findDeviceSnapshot = vi.fn();
    const service = {
      findUserSnapshot,
      findDeviceSnapshot,
      create,
    } as unknown as AuditService;
    const interceptor = new AuditInterceptor(reflector, service);
    const result = {
      code: 0,
      data: { id: 'device-1' },
    };

    await expect(lastValueFrom(
      await interceptor.intercept(
        createContext({ password: 'new-pass', machineRooms: '机房B' }),
        { handle: () => of(result) } as CallHandler,
      ),
    )).resolves.toEqual(result);
    expect(findUserSnapshot).toHaveBeenCalledWith('device-1');
    expect(findDeviceSnapshot).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith({
      userId: 'user-1',
      username: 'admin',
      action: 'RESET_PASSWORD',
      targetId: 'device-1',
      details: {
        before: {
          id: 'device-1',
          username: 'zhang',
          role: 'USER',
          machineRooms: '机房A',
          projects: null,
        },
        after: { id: 'device-1' },
        request: { machineRooms: '机房B' },
      },
    });
  });

  it('falls back to the device snapshot path when target metadata is absent', async () => {
    const reflector = keyAwareReflector('UPDATE');
    const create = vi.fn().mockResolvedValue({ id: 'audit-1' });
    const findUserSnapshot = vi.fn();
    const findDeviceSnapshot = vi.fn().mockResolvedValue({ id: 'device-1' });
    const service = {
      findUserSnapshot,
      findDeviceSnapshot,
      create,
    } as unknown as AuditService;
    const interceptor = new AuditInterceptor(reflector, service);
    const result = { code: 0, data: { id: 'device-1', name: 'n' } };

    await expect(lastValueFrom(
      await interceptor.intercept(createContext({ name: 'n' }), {
        handle: () => of(result),
      } as CallHandler),
    )).resolves.toEqual(result);
    expect(findDeviceSnapshot).toHaveBeenCalledWith('device-1');
    expect(findUserSnapshot).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'UPDATE',
        details: expect.objectContaining({
          before: { id: 'device-1' },
          request: { name: 'n' },
        }),
      }),
    );
  });
});
