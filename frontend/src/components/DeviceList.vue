<script setup lang="ts">
import axios from 'axios'
import {
  computed,
  h,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NDataTable,
  NDescriptions,
  NDescriptionsItem,
  NDrawer,
  NDrawerContent,
  NEmpty,
  NForm,
  NFormItem,
  NImage,
  NInput,
  NModal,
  NPagination,
  NPopconfirm,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  NText,
  NUpload,
  useMessage,
  type DataTableColumns,
  type FormRules,
  type UploadCustomRequestOptions,
  type UploadFileInfo,
} from 'naive-ui'
import { apiClient, ROLE_KEY, type UserRole } from '../api/client'
import type { Result } from '../api/types'

interface Device {
  id: string
  name: string
  model: string
  status: string
  imageUrl?: string | null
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
const detailDrawerVisible = ref(false)
const detailDevice = ref<Device | null>(null)
const updateLoading = ref(false)
const imageUploadLoading = ref(false)
const statusLoadingIds = ref<Set<string>>(new Set())
const deleteLoadingIds = ref<Set<string>>(new Set())
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchName = ref('')
const searchStatus = ref<string | null>(null)
const formRef = ref<InstanceType<typeof NForm>>()
const editFormRef = ref<InstanceType<typeof NForm>>()
const mobileMedia = window.matchMedia('(max-width: 640px)')
const isMobile = ref(mobileMedia.matches)
const role = ref<UserRole | null>(
  localStorage.getItem(ROLE_KEY) as UserRole | null,
)
const isAdmin = computed(() => role.value === 'ADMIN')

function updateMobileState(event: MediaQueryListEvent) {
  isMobile.value = event.matches
}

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
    width: 300,
    render(row) {
      const actions = [
        h(
          NButton,
          {
            size: 'small',
            onClick: () => openDetailDrawer(row),
          },
          { default: () => '详情' },
        ),
        h(
          NButton,
          {
            size: 'small',
            onClick: () => void openQrModal(row),
          },
          { default: () => '二维码' },
        ),
      ]

      if (isAdmin.value) {
        actions.push(
          h(
            NButton,
            {
              size: 'small',
              text: true,
              type: 'primary',
              loading: statusLoadingIds.value.has(row.id),
              disabled: deleteLoadingIds.value.has(row.id),
              onClick: () => void toggleDeviceStatus(row),
            },
            {
              default: () =>
                row.status === 'ACTIVE' ? '下线' : '上架',
            },
          ),
          h(
            NPopconfirm,
            {
              positiveText: '删除',
              negativeText: '取消',
              onPositiveClick: () => deleteDevice(row),
            },
            {
              trigger: () => h(
                NButton,
                {
                  size: 'small',
                  text: true,
                  type: 'error',
                  loading: deleteLoadingIds.value.has(row.id),
                  disabled: statusLoadingIds.value.has(row.id),
                },
                { default: () => '删除' },
              ),
              default: () => `确认删除设备“${row.name}”？删除后不可恢复。`,
            },
          ),
        )
      }

      return h(
        NSpace,
        { size: 6, wrap: false },
        {
          default: () => actions,
        },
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
  if (!ensureAdmin()) return
  modalVisible.value = true
}

function setRowLoading(
  target: typeof statusLoadingIds,
  id: string,
  loading: boolean,
) {
  const next = new Set(target.value)
  if (loading) {
    next.add(id)
  } else {
    next.delete(id)
  }
  target.value = next
}

async function toggleDeviceStatus(device: Device) {
  if (!ensureAdmin()) return
  if (statusLoadingIds.value.has(device.id)) return

  const nextStatus: DeviceStatus = device.status === 'ACTIVE'
    ? 'OFFLINE'
    : 'ACTIVE'
  setRowLoading(statusLoadingIds, device.id, true)

  try {
    const response = await apiClient.patch<Result<Device>>(
      `/devices/${device.id}/status`,
      { status: nextStatus },
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }

    message.success(nextStatus === 'ACTIVE' ? '设备已上架' : '设备已下线')
    await loadDevices()
  } catch (error) {
    if (!isForbidden(error)) {
      message.error(getErrorMessage(error, '设备状态更新失败'))
    }
  } finally {
    setRowLoading(statusLoadingIds, device.id, false)
  }
}

async function deleteDevice(device: Device) {
  if (!ensureAdmin()) return false
  if (deleteLoadingIds.value.has(device.id)) return false

  setRowLoading(deleteLoadingIds, device.id, true)
  try {
    const response = await apiClient.delete<Result<{ id: string }>>(
      `/devices/${device.id}`,
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }

    message.success('设备删除成功')
    await loadDevices()
    return true
  } catch (error) {
    if (!isForbidden(error)) {
      message.error(getErrorMessage(error, '设备删除失败'))
    }
    return false
  } finally {
    setRowLoading(deleteLoadingIds, device.id, false)
  }
}

const editForm = reactive({
  name: '',
  model: '',
  status: 'ACTIVE' as DeviceStatus,
})

function openDetailDrawer(device: Device) {
  detailDevice.value = device
  editForm.name = device.name
  editForm.model = device.model
  editForm.status = device.status as DeviceStatus
  detailDrawerVisible.value = true
}

function closeDetailDrawer() {
  detailDrawerVisible.value = false
}

function resetDetailDrawer() {
  detailDevice.value = null
  editForm.name = ''
  editForm.model = ''
  editForm.status = 'ACTIVE'
  updateLoading.value = false
  imageUploadLoading.value = false
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const result = error.response?.data as Result<null> | undefined
    return result?.message ?? fallback
  }
  return error instanceof Error ? error.message : fallback
}

function ensureAdmin(): boolean {
  if (isAdmin.value) return true
  message.error('无权限执行此操作')
  return false
}

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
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

function beforeImageUpload({ file }: { file: UploadFileInfo }): boolean {
  if (
    !file.type
    || !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(
      file.type,
    )
  ) {
    message.error('仅支持 JPG、PNG、WebP 或 GIF 图片')
    return false
  }
  if ((file.file?.size ?? 0) > 2 * 1024 * 1024) {
    message.error('图片大小不能超过 2MB')
    return false
  }
  return true
}

async function uploadDeviceImage(options: UploadCustomRequestOptions) {
  const rawFile = options.file.file

  if (!detailDevice.value || !rawFile) {
    message.error('未读取到图片文件，请重新选择')
    options.onError()
    return
  }
  if (!ensureAdmin()) {
    options.onError()
    return
  }

  imageUploadLoading.value = true
  const formData = new FormData()
  formData.append('file', rawFile)

  try {
    const response = await apiClient.post<Result<Device>>(
      `/devices/${detailDevice.value.id}/image`,
      formData,
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }

    detailDevice.value = response.data.data
    editForm.name = response.data.data.name
    editForm.model = response.data.data.model
    editForm.status = response.data.data.status as DeviceStatus
    message.success('设备图片上传成功')
    await loadDevices()
    options.onProgress({ percent: 100 })
    options.onFinish()
  } catch (error) {
    if (!isForbidden(error)) {
      message.error(getErrorMessage(error, '设备图片上传失败'))
    }
    options.onError()
  } finally {
    imageUploadLoading.value = false
  }
}

function resetForm() {
  form.name = ''
  form.model = ''
  form.status = 'ACTIVE'
}

async function submitCreate() {
  if (!ensureAdmin()) return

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
    if (!isForbidden(error)) {
      message.error(
        getErrorMessage(error, '创建设备失败'),
      )
    }
  } finally {
    submitting.value = false
  }
}

async function submitUpdate() {
  if (!ensureAdmin()) return
  if (!detailDevice.value) return

  try {
    await editFormRef.value?.validate()
  } catch {
    return
  }

  updateLoading.value = true
  try {
    const response = await apiClient.patch<Result<Device>>(
      `/devices/${detailDevice.value.id}`,
      {
        name: editForm.name.trim(),
        model: editForm.model.trim(),
        status: editForm.status,
      },
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }

    message.success('设备更新成功')
    detailDrawerVisible.value = false
    await loadDevices()
  } catch (error) {
    if (!isForbidden(error)) {
      message.error(getErrorMessage(error, '设备更新失败'))
    }
  } finally {
    updateLoading.value = false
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
  mobileMedia.addEventListener('change', updateMobileState)
})

onUnmounted(() => {
  mobileMedia.removeEventListener('change', updateMobileState)
})
</script>

<template>
  <n-card title="设备台账" :bordered="false" segmented>
    <template #header-extra>
      <n-button v-if="isAdmin" type="primary" @click="openModal">
        新增设备
      </n-button>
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
    <n-drawer
      v-model:show="detailDrawerVisible"
      placement="right"
      :width="isMobile ? '100%' : 400"
      :mask-closable="!updateLoading"
      @after-leave="resetDetailDrawer"
    >
      <n-drawer-content
        title="设备详情"
        :closable="!updateLoading"
        :native-scrollbar="false"
      >
        <template v-if="detailDevice">
          <n-descriptions
            bordered
            label-placement="left"
            :column="1"
            class="device-detail-descriptions"
          >
            <n-descriptions-item label="设备 ID">
              {{ detailDevice.id }}
            </n-descriptions-item>
            <n-descriptions-item label="创建时间">
              {{ new Date(detailDevice.createdAt).toLocaleString() }}
            </n-descriptions-item>
            <n-descriptions-item label="更新时间">
              {{ new Date(detailDevice.updatedAt).toLocaleString() }}
            </n-descriptions-item>
          </n-descriptions>

          <section class="device-image-section">
            <div class="device-image-heading">设备图片</div>
            <n-image
              v-if="detailDevice.imageUrl"
              :src="detailDevice.imageUrl"
              :alt="`${detailDevice.name}设备图片`"
              width="100%"
              class="device-image-preview"
              object-fit="contain"
            />
            <n-empty v-else description="暂无设备图片" />
            <n-upload
              v-if="isAdmin"
              accept="image/*"
              :max="1"
              :show-file-list="false"
              :disabled="imageUploadLoading"
              :custom-request="uploadDeviceImage"
              @before-upload="beforeImageUpload"
            >
              <n-button :loading="imageUploadLoading">
                {{ detailDevice.imageUrl ? '更换图片' : '上传图片' }}
              </n-button>
            </n-upload>
          </section>

          <n-form
            ref="editFormRef"
            :model="editForm"
            :rules="rules"
            label-placement="top"
            class="device-edit-form"
          >
            <n-form-item label="设备名称" path="name">
              <n-input
                v-model:value="editForm.name"
                placeholder="请输入设备名称"
                :disabled="!isAdmin"
              />
            </n-form-item>
            <n-form-item label="型号" path="model">
              <n-input
                v-model:value="editForm.model"
                placeholder="请输入设备型号"
                :disabled="!isAdmin"
              />
            </n-form-item>
            <n-form-item label="状态" path="status">
              <n-select
                v-model:value="editForm.status"
                :options="statusOptions"
                :disabled="!isAdmin"
              />
            </n-form-item>
          </n-form>
        </template>

        <template #footer>
          <n-space justify="end">
            <n-button :disabled="updateLoading" @click="closeDetailDrawer">
              取消
            </n-button>
            <n-button
              v-if="isAdmin"
              type="primary"
              :loading="updateLoading"
              :disabled="!detailDevice"
              @click="submitUpdate"
            >
              保存
            </n-button>
          </n-space>
        </template>
      </n-drawer-content>
    </n-drawer>
  </n-card>
</template>
