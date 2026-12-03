import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../auth/auth.types.js';
import type { PrismaService } from '../prisma/prisma.service.js';

export interface DeviceScope {
  /** 不限制数据范围。 */
  unrestricted: boolean;
  /** 明确禁止访问任何设备（例如登录用户已不存在）。 */
  denyAll: boolean;
  machineRooms: string[];
  projects: string[];
}

/**
 * User.machineRooms / User.projects 以逗号分隔存储（兼容中英文逗号与分号）。
 */
export function parseScopeList(value: string | null | undefined): string[] {
  return (value ?? '')
    .split(/[,，;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * 解析当前用户的数据权限范围：
 * - ADMIN 始终不限制；
 * - USER 读取自身配置，机房与项目为「或」关系；
 * - USER 未配置任何范围时保持历史行为（不限制），便于平滑升级；
 * - 用户记录不存在时拒绝访问，避免已删除账号的旧 Token 继续读数据。
 */
export async function resolveDeviceScope(
  prisma: PrismaService,
  user: AuthUser,
): Promise<DeviceScope> {
  if (user.role === 'ADMIN') {
    return {
      unrestricted: true,
      denyAll: false,
      machineRooms: [],
      projects: [],
    };
  }

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { machineRooms: true, projects: true },
  });

  if (!record) {
    return {
      unrestricted: false,
      denyAll: true,
      machineRooms: [],
      projects: [],
    };
  }

  const machineRooms = parseScopeList(record.machineRooms);
  const projects = parseScopeList(record.projects);

  return {
    unrestricted: machineRooms.length === 0 && projects.length === 0,
    denyAll: false,
    machineRooms,
    projects,
  };
}

/**
 * 生成 Prisma 查询条件。返回空对象表示不限制；id in [] 表示拒绝全部。
 */
export function buildDeviceScopeWhere(
  scope: DeviceScope,
): Prisma.DeviceWhereInput {
  if (scope.unrestricted) {
    return {};
  }

  if (scope.denyAll) {
    return { id: { in: [] } };
  }

  const filters: Prisma.DeviceWhereInput[] = [];

  if (scope.machineRooms.length) {
    filters.push({ machineRoom: { in: scope.machineRooms } });
  }
  if (scope.projects.length) {
    filters.push({ project: { in: scope.projects } });
  }

  return filters.length ? { OR: filters } : { id: { in: [] } };
}
