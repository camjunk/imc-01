<script setup lang="ts">
import axios from 'axios'
import { h, onMounted, ref } from 'vue'
import {
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NEmpty,
  NPagination,
  NPopover,
  NSpace,
  NSpin,
  NTag,
  NText,
  useMessage,
  type DataTableColumns,
} from 'naive-ui'
import { apiClient } from '../api/client'
import type { Result } from '../api/types'

interface AuditLog {
  id: string
  userId: string
  username: string
  action: string
  targetId: string
  details: string
  createdAt: string
}

const message = useMessage()
const logs = ref<AuditLog[]>([])
const loading = ref(false)
const errorMessage = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const dateRange = ref<[number, number] | null>(null)

const actionLabels: Record<string, string> = {
  CREATE: '创建',
  UPDATE: '编辑',
  UPDATE_IMAGE: '更新图片',
  DELETE: '删除',
  CHANGE_STATUS: '状态变更',
  RESET_PASSWORD: '重置密码',
  CHANGE_PASSWORD: '修改密码',
}

function actionType(action: string) {
  switch (action) {
    case 'CREATE':
      return 'success' as const
    case 'DELETE':
      return 'error' as const
    case 'CHANGE_STATUS':
      return 'warning' as const
    case 'RESET_PASSWORD':
      return 'warning' as const
    case 'CHANGE_PASSWORD':
      return 'success' as const
    default:
      return 'info' as const
  }
}

function formatDetails(details: string): string {
  try {
    return JSON.stringify(JSON.parse(details), null, 2)
  } catch {
    return details
  }
}

const columns: DataTableColumns<AuditLog> = [
  { title: '操作人', key: 'username', width: 120 },
  {
    title: '操作类型',
    key: 'action',
    width: 120,
    render(row) {
      return h(
        NTag,
        { type: actionType(row.action), bordered: false },
        { default: () => actionLabels[row.action] ?? row.action },
      )
    },
  },
  { title: '目标 ID', key: 'targetId', ellipsis: { tooltip: true } },
  {
    title: '操作时间',
    key: 'createdAt',
    width: 190,
    render(row) {
      return new Date(row.createdAt).toLocaleString()
    },
  },
  {
    title: '详情',
    key: 'details',
    width: 110,
    render(row) {
      return h(
        NPopover,
        {
          trigger: 'click',
          placement: 'bottom-end',
          style: { maxWidth: '520px' },
        },
        {
          trigger: () => h(
            NButton,
            { text: true, type: 'primary', size: 'small' },
            { default: () => '查看详情' },
          ),
          default: () => h(
            'pre',
            { class: 'audit-detail-content' },
            formatDetails(row.details),
          ),
        },
      )
    },
  },
]

function errorText(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const result = error.response?.data as Result<null> | undefined
    return result?.message ?? '加载审计日志失败'
  }
  return error instanceof Error ? error.message : '加载审计日志失败'
}

async function loadLogs() {
  loading.value = true
  errorMessage.value = ''

  try {
    const params: Record<string, string> = {
      page: String(page.value),
      pageSize: String(pageSize.value),
    }
    if (dateRange.value) {
      params.startTime = new Date(dateRange.value[0]).toISOString()
      const endTime = new Date(dateRange.value[1])
      endTime.setHours(23, 59, 59, 999)
      params.endTime = endTime.toISOString()
    }

    const response = await apiClient.get<Result<{
      list: AuditLog[]
      total: number
    }>>('/audit-logs', { params })
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }

    logs.value = response.data.data.list
    total.value = response.data.data.total
  } catch (error) {
    errorMessage.value = errorText(error)
    message.error(errorMessage.value)
  } finally {
    loading.value = false
  }
}

function queryLogs() {
  page.value = 1
  void loadLogs()
}

function resetQuery() {
  dateRange.value = null
  page.value = 1
  pageSize.value = 10
  void loadLogs()
}

function handlePageChange(nextPage: number) {
  page.value = nextPage
  void loadLogs()
}

function handlePageSizeChange(nextPageSize: number) {
  pageSize.value = nextPageSize
  page.value = 1
  void loadLogs()
}

onMounted(() => {
  void loadLogs()
})
</script>

<template>
  <n-card title="系统审计日志" :bordered="false" segmented>
    <n-space vertical>
      <n-space align="center">
        <n-date-picker
          v-model:value="dateRange"
          type="daterange"
          clearable
          style="width: 320px"
        />
        <n-button type="primary" @click="queryLogs">查询</n-button>
        <n-button @click="resetQuery">重置</n-button>
      </n-space>

      <n-spin :show="loading">
        <n-text v-if="errorMessage" type="error">{{ errorMessage }}</n-text>
        <n-data-table
          v-else-if="logs.length"
          :columns="columns"
          :data="logs"
          :bordered="false"
          :scroll-x="880"
        />
        <n-empty v-else description="暂无审计日志" />
      </n-spin>

      <n-pagination
        :page="page"
        :page-size="pageSize"
        :item-count="total"
        :page-sizes="[10, 20, 50]"
        show-size-picker
        @update:page="handlePageChange"
        @update:page-size="handlePageSizeChange"
      />
    </n-space>
  </n-card>
</template>
