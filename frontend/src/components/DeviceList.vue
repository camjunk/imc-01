<script setup lang="ts">
import { h, onMounted, ref } from 'vue'
import {
  NCard,
  NDataTable,
  NEmpty,
  NSpace,
  NSpin,
  NTag,
  NText,
  type DataTableColumns,
} from 'naive-ui'

interface Device {
  id: string
  name: string
  model: string
  status: string
  createdAt: string
  updatedAt: string
}

interface Result<T> {
  code: number
  message: string
  data: T
  traceId: string
}

const devices = ref<Device[]>([])
const loading = ref(true)
const errorMessage = ref('')

const columns: DataTableColumns<Device> = [
  { title: '设备名称', key: 'name' },
  { title: '型号', key: 'model' },
  {
    title: '状态',
    key: 'status',
    render(row) {
      const type = row.status === 'ACTIVE'
        ? 'success'
        : row.status === 'MAINTENANCE'
          ? 'warning'
          : 'default'
      return h(NTag, { type, bordered: false }, { default: () => row.status })
    },
  },
  {
    title: '创建时间',
    key: 'createdAt',
    render(row) {
      return new Date(row.createdAt).toLocaleString()
    },
  },
]

async function loadDevices() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await fetch('http://localhost:3000/api/v1/devices')
    if (!response.ok) {
      throw new Error(`请求失败：${response.status}`)
    }

    const result = await response.json() as Result<Device[]>
    if (result.code !== 0) {
      throw new Error(result.message)
    }
    devices.value = result.data
  } catch (error) {
    errorMessage.value = error instanceof Error
      ? error.message
      : '加载设备列表失败'
  } finally {
    loading.value = false
  }
}

onMounted(loadDevices)
</script>

<template>
  <n-card title="设备台账" :bordered="false" segmented>
    <n-space vertical>
      <n-text depth="3">设备列表只读视图。</n-text>
      <n-spin :show="loading">
        <n-text v-if="errorMessage" type="error">{{ errorMessage }}</n-text>
        <n-data-table
          v-else-if="devices.length"
          :columns="columns"
          :data="devices"
          :bordered="false"
        />
        <n-empty v-else description="暂无设备数据" />
      </n-spin>
    </n-space>
  </n-card>
</template>
