import { describe, expect, it, vi } from 'vitest';
import {
  buildDeviceScopeWhere,
  parseScopeList,
  resolveDeviceScope,
  type DeviceScope,
} from './device-scope.js';

const admin = { id: 'admin-1', username: 'admin', role: 'ADMIN' } as const;
const user = { id: 'user-1', username: 'user', role: 'USER' } as const;

describe('parseScopeList', () => {
  it('splits and trims Chinese or English separators', () => {
    expect(parseScopeList('A机房, B机房，C机房;D机房； E机房')).toEqual([
      'A机房',
      'B机房',
      'C机房',
      'D机房',
      'E机房',
    ]);
  });

  it('returns an empty array for null or blank values', () => {
    expect(parseScopeList(null)).toEqual([]);
    expect(parseScopeList('  ')).toEqual([]);
  });
});

describe('resolveDeviceScope', () => {
  it('never restricts an ADMIN and skips the user query', async () => {
    const prisma = { user: { findUnique: vi.fn() } };

    await expect(
      resolveDeviceScope(prisma as never, admin),
    ).resolves.toEqual({
      unrestricted: true,
      denyAll: false,
      machineRooms: [],
      projects: [],
    });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it('reads a USER scope from the database', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          machineRooms: 'A机房',
          projects: 'P1,P2',
        }),
      },
    };

    await expect(
      resolveDeviceScope(prisma as never, user),
    ).resolves.toEqual({
      unrestricted: false,
      denyAll: false,
      machineRooms: ['A机房'],
      projects: ['P1', 'P2'],
    });
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { machineRooms: true, projects: true },
    });
  });

  it('keeps a USER without configured scope unrestricted', async () => {
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          machineRooms: null,
          projects: '',
        }),
      },
    };

    await expect(
      resolveDeviceScope(prisma as never, user),
    ).resolves.toMatchObject({
      unrestricted: true,
      denyAll: false,
    });
  });

  it('denies access when the logged-in user no longer exists', async () => {
    const prisma = {
      user: { findUnique: vi.fn().mockResolvedValue(null) },
    };

    await expect(
      resolveDeviceScope(prisma as never, user),
    ).resolves.toMatchObject({
      unrestricted: false,
      denyAll: true,
    });
  });
});

describe('buildDeviceScopeWhere', () => {
  it('returns no condition when unrestricted', () => {
    const scope: DeviceScope = {
      unrestricted: true,
      denyAll: false,
      machineRooms: [],
      projects: [],
    };

    expect(buildDeviceScopeWhere(scope)).toEqual({});
  });

  it('denies everything when configured', () => {
    const scope: DeviceScope = {
      unrestricted: false,
      denyAll: true,
      machineRooms: [],
      projects: [],
    };

    expect(buildDeviceScopeWhere(scope)).toEqual({ id: { in: [] } });
  });

  it('builds an OR condition across machine rooms and projects', () => {
    const scope: DeviceScope = {
      unrestricted: false,
      denyAll: false,
      machineRooms: ['A机房'],
      projects: ['P1'],
    };

    expect(buildDeviceScopeWhere(scope)).toEqual({
      OR: [
        { machineRoom: { in: ['A机房'] } },
        { project: { in: ['P1'] } },
      ],
    });
  });

  it('only uses the configured dimension', () => {
    const scope: DeviceScope = {
      unrestricted: false,
      denyAll: false,
      machineRooms: [],
      projects: ['P1'],
    };

    expect(buildDeviceScopeWhere(scope)).toEqual({
      OR: [{ project: { in: ['P1'] } }],
    });
  });
});
