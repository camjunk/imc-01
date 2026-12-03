<script setup lang="ts">
import axios from 'axios'
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  NCard,
  NDescriptions,
  NDescriptionsItem,
  NImage,
  NResult,
  NSpin,
  NTag,
  NText,
} from 'naive-ui'
import { publicApiClient } from '../api/client'
import type { Result } from '../api/types'

interface Device {
  id: string
  assetNo?: string | null
  name: string
  model: string
  serialNo?: string | null
  category?: string | null
  machineRoom?: string | null
  cabinet?: string | null
  uPosition?: string | null
  project?: string | null
  owner?: string | null
  remark?: string | null
  status: string
  imageUrl?: string | null
  createdAt: string
  updatedAt: string
}

const route = useRoute()
const device = ref<Device | null>(null)
const loading = ref(true)
const resultTitle = ref('找不到该设备')
const resultDescription = ref('设备不存在或暂时无法获取设备信息')

function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function isDevice(value: unknown): value is Device {
  if (!value || typeof value !== 'object') return false

  const candidate = value as Partial<Device>
  return [
    candidate.id,
    candidate.name,
    candidate.model,
    candidate.status,
    candidate.createdAt,
    candidate.updatedAt,
  ].every((field) => typeof field === 'string')
}

async function loadDevice() {
  const routeId = route.params.id
  const id = (Array.isArray(routeId) ? routeId[0] : routeId)?.trim()
  if (!id) {
    loading.value = false
    device.value = null
    resultTitle.value = '找不到该设备'
    resultDescription.value = '设备 ID 无效'
    return
  }

  loading.value = true
  device.value = null
  resultTitle.value = '找不到该设备'
  resultDescription.value = '设备不存在或暂时无法获取设备信息'

  try {
    const response = await publicApiClient.get<Result<Device | null>>(
      `/devices/${id}`,
    )
    const result = response.data

    if (!result || result.code !== 0 || !isDevice(result.data)) {
      return
    }

    device.value = result.data
  } catch (error: unknown) {
    console.error('Failed to load scan device detail', {
      deviceId: id,
      error,
    })

    if (axios.isAxiosError(error)) {
      if (error.response?.status === 404) {
        resultTitle.value = '设备不存在'
        resultDescription.value = '找不到该设备'
      } else if (!error.response) {
        resultTitle.value = '网络连接失败'
        resultDescription.value = '请检查后端服务是否已启动及网络连接'
      } else {
        resultTitle.value = '找不到该设备'
        resultDescription.value = '暂时无法获取设备信息'
      }
    } else {
      resultTitle.value = '网络连接失败'
      resultDescription.value = '请检查后端服务是否已启动及网络连接'
    }
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, () => void loadDevice(), { immediate: true })
</script>

<template>
  <main class="scan-page">
    <n-card class="scan-card" title="设备详情" :bordered="false">
      <div v-if="loading" class="scan-loading">
        <n-spin size="large" />
      </div>
      <n-result
        v-else-if="!device"
        status="404"
        :title="resultTitle"
        :description="resultDescription"
      />
      <n-descriptions
        v-else
        bordered
        label-placement="left"
        :column="1"
      >
        <n-descriptions-item label="设备 ID">
          {{ device.id || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="设备名称">
          {{ device.name || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="资产编号">
          {{ device.assetNo || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="设备型号">
          {{ device.model || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="SN">
          {{ device.serialNo || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="分类">
          {{ device.category || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="状态">
          <n-tag :bordered="false">{{ device.status || '-' }}</n-tag>
        </n-descriptions-item>
        <n-descriptions-item label="机房">
          {{ device.machineRoom || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="机柜">
          {{ device.cabinet || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="U 位">
          {{ device.uPosition || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="项目">
          {{ device.project || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="负责人">
          {{ device.owner || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="备注">
          {{ device.remark || '-' }}
        </n-descriptions-item>
        <n-descriptions-item label="创建时间">
          {{ formatDate(device.createdAt) }}
        </n-descriptions-item>
        <n-descriptions-item label="更新时间">
          {{ formatDate(device.updatedAt) }}
        </n-descriptions-item>
        <n-descriptions-item label="设备图片">
          <n-image
            v-if="device.imageUrl"
            class="scan-device-image"
            :src="device.imageUrl"
            :alt="`${device.name}设备图片`"
            width="100%"
            object-fit="contain"
          />
          <n-text v-else depth="3">暂无图片</n-text>
        </n-descriptions-item>
      </n-descriptions>
    </n-card>
  </main>
</template>
