<script setup lang="ts">
import axios from 'axios'
import { h, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NDataTable,
  NEmpty,
  NForm,
  NFormItem,
  NInput,
  NModal,
  NPagination,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  NText,
  useMessage,
  type DataTableColumns,
  type FormRules,
} from 'naive-ui'
import { apiClient } from '../api/client'
import type { Result } from '../api/types'

interface Device {
  id: string
  name: string
  model: string
  status: string
  createdAt: string
  updatedAt: string
}

type DeviceStatus = 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE'

const route = useRoute()
const router = useRouter()
const message = useMessage()
const devices = ref<Device[]>([])
const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')
const modalVisible = ref(false)
const qrModalVisible = ref(false)
const qrLoading = ref(false)
const qrImage = ref('')
const qrDevice = ref<Device | null>(null)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchName = ref('')
const searchStatus = ref<string | null>(null)
const formRef = ref<InstanceType<typeof NForm>>()

function readQueryValue(value: unknown): string {
  return Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '')
}

function applyRouteQuery() {
  const routePage = Number(readQueryValue(route.query.page))
  const routePageSize = Number(readQueryValue(route.query.pageSize))
  const routeStatus = readQueryValue(route.query.status)

  page.value = Number.isInteger(routePage) && routePage >= 1 ? routePage : 1
  pageSize.value = Number.isInteger(routePageSize)
    && routePageSize >= 1
    && routePageSize <= 100
    ? routePageSize
    : 10
  searchName.value = readQueryValue(route.query.name)
  searchStatus.value = ['ACTIVE', 'MAINTENANCE', 'OFFLINE'].includes(routeStatus)
    ? routeStatus
    : null
}

async function syncUrl() {
  const query: Record<string, string> = {}
  query.page = String(page.value)
  query.pageSize = String(pageSize.value)
  if (searchName.value.trim()) query.name = searchName.value.trim()
  if (searchStatus.value) query.status = searchStatus.value

  await router.replace({
    path: route.path,
    query,
  })
}

const form = reactive({
  name: '',
  model: '',
  status: 'ACTIVE' as DeviceStatus,
})

const statusOptions = [
  { label: 'ACTIVE', value: 'ACTIVE' },
  { label: 'MAINTENANCE', value: 'MAINTENANCE' },
  { label: 'OFFLINE', value: 'OFFLINE' },
]

const searchStatusOptions = statusOptions

const rules: FormRules = {
  name: {
    required: true,
    message: '请输入设备名称',
    trigger: ['input', 'blur'],
  },
  model: {
    required: true,
    message: '请输入设备型号',
    trigger: ['input', 'blur'],
  },
  status: {
    required: true,
    message: '请选择设备状态',
    trigger: ['change', 'blur'],
  },
}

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
  {
    title: '操作',
    key: 'actions',
    width: 100,
    render(row) {
      return h(
        NButton,
        {
          size: 'small',
          onClick: () => void openQrModal(row),
        },
        { default: () => '二维码' },
      )
    },
  },
]

async function loadDevices() {
  loading.value = true
  errorMessage.value = ''

  try {
    const params = new URLSearchParams({
      page: String(page.value),
      pageSize: String(pageSize.value),
    })
    if (searchName.value.trim()) {
      params.set('name', searchName.value.trim())
    }
    if (searchStatus.value) {
      params.set('status', searchStatus.value)
    }

    const response = await apiClient.get<Result<{ list: Device[]; total: number }>>(
      '/devices',
      { params },
    )
    const result = response.data
    if (result.code !== 0) {
      throw new Error(result.message)
    }
    devices.value = result.data.list
    total.value = result.data.total
  } catch (error) {
    errorMessage.value = error instanceof Error
      ? error.message
      : '加载设备列表失败'
  } finally {
    loading.value = false
  }
}

function queryDevices() {
  page.value = 1
  void syncUrl()
}

function resetSearch() {
  searchName.value = ''
  searchStatus.value = null
  page.value = 1
  pageSize.value = 10
  void router.replace({ path: route.path, query: {} })
}

function handlePageChange(nextPage: number) {
  page.value = nextPage
  void syncUrl()
}

function handlePageSizeChange(nextPageSize: number) {
  pageSize.value = nextPageSize
  page.value = 1
  void syncUrl()
}

function openModal() {
  modalVisible.value = true
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const result = error.response?.data as Result<null> | undefined
    return result?.message ?? fallback
  }
  return error instanceof Error ? error.message : fallback
}

async function openQrModal(device: Device) {
  qrDevice.value = device
  qrImage.value = ''
  qrModalVisible.value = true
  qrLoading.value = true

  try {
    const response = await apiClient.get<Result<string>>(
      `/devices/${device.id}/qrcode`,
    )
    qrImage.value = response.data.data
  } catch (error) {
    message.error(getErrorMessage(error, '二维码加载失败'))
  } finally {
    qrLoading.value = false
  }
}

function closeQrModal() {
  qrModalVisible.value = false
  qrDevice.value = null
  qrImage.value = ''
}

function downloadQrCode() {
  if (!qrImage.value || !qrDevice.value) return

  const link = document.createElement('a')
  link.href = qrImage.value
  link.download = `${qrDevice.value.name}-${qrDevice.value.id}.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function resetForm() {
  form.name = ''
  form.model = ''
  form.status = 'ACTIVE'
}

async function submitCreate() {
  try {
    await formRef.value?.validate()
  } catch {
    message.error('请完整填写设备名称、型号和状态')
    return
  }

  submitting.value = true
  try {
    const response = await apiClient.post<Result<Device>>('/devices', {
      name: form.name.trim(),
      model: form.model.trim(),
      status: form.status,
    })
    const result = response.data

    if (result.code !== 0) {
      throw new Error(result.message || `请求失败：${response.status}`)
    }

    message.success('设备创建成功')
    modalVisible.value = false
    resetForm()
    await loadDevices()
  } catch (error) {
    message.error(error instanceof Error ? error.message : '创建设备失败')
  } finally {
    submitting.value = false
  }
}

watch(
  () => route.query,
  () => {
    applyRouteQuery()
    void loadDevices()
  },
)

onMounted(() => {
  applyRouteQuery()
  void loadDevices()
})
</script>

<template>
  <n-card title="设备台账" :bordered="false" segmented>
    <template #header-extra>
      <n-button type="primary" @click="openModal">新增设备</n-button>
    </template>

    <n-space vertical>
      <n-space align="center">
        <n-input
          v-model:value="searchName"
          placeholder="搜索设备名称"
          clearable
          style="width: 240px"
        />
        <n-select
          v-model:value="searchStatus"
          :options="searchStatusOptions"
          clearable
          placeholder="筛选状态"
          style="width: 180px"
        />
        <n-button type="primary" @click="queryDevices">查询</n-button>
        <n-button @click="resetSearch">重置</n-button>
      </n-space>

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

    <n-modal
      v-model:show="modalVisible"
      preset="card"
      title="新增设备"
      :mask-closable="false"
      style="max-width: 520px"
    >
      <n-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-placement="top"
      >
        <n-form-item label="设备名称" path="name">
          <n-input v-model:value="form.name" placeholder="请输入设备名称" />
        </n-form-item>
        <n-form-item label="型号" path="model">
          <n-input v-model:value="form.model" placeholder="请输入设备型号" />
        </n-form-item>
        <n-form-item label="状态" path="status">
          <n-select v-model:value="form.status" :options="statusOptions" />
        </n-form-item>
      </n-form>

      <template #footer>
        <n-space justify="end">
          <n-button :disabled="submitting" @click="modalVisible = false">取消</n-button>
          <n-button
            type="primary"
            :loading="submitting"
            @click="submitCreate"
          >
            提交
          </n-button>
        </n-space>
      </template>
    </n-modal>
    <n-modal
      v-model:show="qrModalVisible"
      preset="card"
      :title="qrDevice ? `${qrDevice.name} 二维码` : '设备二维码'"
      :mask-closable="!qrLoading"
      style="max-width: 420px"
      @after-leave="closeQrModal"
    >
      <n-spin :show="qrLoading">
        <div v-if="qrImage" class="qr-code-panel">
          <img
            class="qr-code-image"
            :src="qrImage"
            :alt="`${qrDevice?.name ?? '设备'}二维码`"
          >
          <n-text depth="3">扫码后可查看设备详情</n-text>
        </div>
        <n-empty v-else-if="!qrLoading" description="二维码加载失败" />
      </n-spin>

      <template #footer>
        <n-space justify="end">
          <n-button @click="closeQrModal">关闭</n-button>
          <n-button
            type="primary"
            :disabled="!qrImage"
            @click="downloadQrCode"
          >
            下载图片
          </n-button>
        </n-space>
      </template>
    </n-modal>
  </n-card>
</template>
