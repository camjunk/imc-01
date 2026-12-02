export type DeviceStatus = 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE';

export interface CreateDeviceDto {
  name: string;
  model: string;
  status: DeviceStatus;
}

export const DEVICE_STATUSES: DeviceStatus[] = [
  'ACTIVE',
  'MAINTENANCE',
  'OFFLINE',
];
