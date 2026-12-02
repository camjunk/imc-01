<script setup lang="ts">
import { h, onMounted, reactive, ref } from 'vue'
import {
  NButton,
  NCard,
  NDataTable,
  NEmpty,
  NForm,
  NFormItem,
  NInput,
  NModal,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  NText,
  useMessage,
  type DataTableColumns,
  type FormRules,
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

type DeviceStatus = 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE'

const message = useMessage()
const devices = ref<Device[]>([])
const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')
const modalVisible = ref(false)
const formRef = ref<InstanceType<typeof NForm>>()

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

function openModal() {
  modalVisible.value = true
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
    const response = await fetch('http://localhost:3000/api/v1/devices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: form.name.trim(),
        model: form.model.trim(),
        status: form.status,
      }),
    })
    const result = await response.json() as Result<Device>

    if (!response.ok || result.code !== 0) {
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

onMounted(loadDevices)
</script>

<template>
  <n-card title="设备台账" :bordered="false" segmented>
    <template #header-extra>
      <n-button type="primary" @click="openModal">新增设备</n-button>
    </template>

    <n-space vertical>
      <n-text depth="3">设备列表只读与新增视图。</n-text>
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
  </n-card>
</template>
