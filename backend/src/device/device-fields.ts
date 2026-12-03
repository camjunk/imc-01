/**
 * 设备可选文本字段的唯一定义来源。
 * 新增字段时同步更新：schema.prisma、CreateDeviceDto、UpdateDeviceDto、
 * AuditInterceptor（本文件的 DEVICE_MUTABLE_FIELDS）以及前端 DeviceList.vue。
 */
export const DEVICE_TEXT_FIELDS = [
  'assetNo',
  'serialNo',
  'category',
  'machineRoom',
  'cabinet',
  'uPosition',
  'project',
  'contractNo',
  'supplier',
  'owner',
  'remark',
] as const;

export type DeviceTextField = (typeof DEVICE_TEXT_FIELDS)[number];

export const DEVICE_TEXT_FIELD_MAX_LENGTHS: Record<DeviceTextField, number> = {
  assetNo: 64,
  serialNo: 128,
  category: 64,
  machineRoom: 64,
  cabinet: 64,
  uPosition: 32,
  project: 128,
  contractNo: 64,
  supplier: 128,
  owner: 64,
  remark: 1000,
};

/** 创建/更新接口接受的全部可写字段，用于「至少提供一个字段」校验与审计脱敏。 */
export const DEVICE_MUTABLE_FIELDS = [
  'name',
  'model',
  'status',
  ...DEVICE_TEXT_FIELDS,
] as const;

/**
 * 提取请求中的可选文本字段，去除首尾空格，空字符串归一化为 null（便于清空字段）。
 * 未提供的字段不会出现在返回值中。
 */
export function pickDeviceTextFields(input: {
  assetNo?: string | null;
  serialNo?: string | null;
  category?: string | null;
  machineRoom?: string | null;
  cabinet?: string | null;
  uPosition?: string | null;
  project?: string | null;
  contractNo?: string | null;
  supplier?: string | null;
  owner?: string | null;
  remark?: string | null;
}): Record<string, string | null> {
  const data: Record<string, string | null> = {};

  for (const field of DEVICE_TEXT_FIELDS) {
    const value = input[field];
    if (value === undefined) continue;
    if (value === null) {
      data[field] = null;
      continue;
    }
    const trimmed = value.trim();
    data[field] = trimmed ? trimmed : null;
  }

  return data;
}
