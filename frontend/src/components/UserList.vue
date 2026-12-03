<script setup lang="ts">
import axios from 'axios'
import { computed, h, onMounted, reactive, ref } from 'vue'
import {
  NButton,
  NCard,
  NDataTable,
  NEmpty,
  NForm,
  NFormItemGi,
  NGrid,
  NInput,
  NModal,
  NPagination,
  NPopconfirm,
  NSelect,
  NSpace,
  NSpin,
  NTag,
  NText,
  useMessage,
  type DataTableColumns,
  type FormRules,
} from 'naive-ui'
import { apiClient, TOKEN_KEY } from '../api/client'
import type { Result } from '../api/types'

interface SafeUser {
  id: string
  username: string
  role: 'ADMIN' | 'USER'
  machineRooms: string | null
  projects: string | null
}

interface UserForm {
  username: string
  password: string
  role: 'ADMIN' | 'USER'
  machineRooms: string[]
  projects: string[]
}

const roleOptions = [
  { label: 'ADMIN', value: 'ADMIN' },
  { label: 'USER', value: 'USER' },
]

function emptyForm(): UserForm {
  return {
    username: '',
    password: '',
    role: 'USER',
    machineRooms: [],
    projects: [],
  }
}

function parseScopeList(value: string | null | undefined): string[] {
  if (!value) return []
  return value
    .split(/[,，;；]/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function formatScopeList(list: string[]): string {
  return list
    .map((item) => item.trim())
    .filter(Boolean)
    .join(',')
}

function currentUsername(): string {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return ''
  try {
    const payload = token.split('.')[1]
    if (!payload) return ''
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      '=',
    )
    const decoded = JSON.parse(atob(padded)) as { username?: string }
    return decoded.username ?? ''
  } catch {
    return ''
  }
}

function errorText(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const result = error.response?.data as Result<null> | undefined
    return result?.message ?? fallback
  }
  return error instanceof Error ? error.message : fallback
}

const message = useMessage()
const users = ref<SafeUser[]>([])
const loading = ref(true)
const submitting = ref(false)
const errorMessage = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchUsername = ref('')
const searchRole = ref<string | null>(null)

const modalVisible = ref(false)
const editingId = ref<string | null>(null)
const formRef = ref<InstanceType<typeof NForm>>()
const form = reactive<UserForm>(emptyForm())

const passwordModalVisible = ref(false)
const passwordSubmitting = ref(false)
const passwordTarget = ref<SafeUser | null>(null)
const newPassword = ref('')

const loginName = currentUsername()
const isEditing = computed(() => editingId.value !== null)

const formRules = computed<FormRules>(() => {
  const rules: FormRules = {
    role: {
      required: true,
      message: '请选择角色',
      trigger: ['change', 'blur'],
    },
  }
  if (!editingId.value) {
    rules.username = [
      {
        required: true,
        message: '请输入用户名',
        trigger: ['input', 'blur'],
      },
      {
        min: 2,
        max: 50,
        message: '用户名长度需为 2-50 位',
        trigger: ['input', 'blur'],
      },
    ]
    rules.password = [
      {
        required: true,
        message: '请输入密码',
        trigger: ['input', 'blur'],
      },
      {
        min: 6,
        max: 64,
        message: '密码长度需为 6-64 位',
        trigger: ['input', 'blur'],
      },
    ]
  }
  return rules
})

function renderScope(list: string[]) {
  if (list.length === 0) return '-'
  return h(
    NSpace,
    { size: 4, wrap: true },
    {
      default: () =>
        list.map((item) =>
          h(
            NTag,
            { size: 'small', bordered: false },
            { default: () => item },
          ),
        ),
    },
  )
}

const columns: DataTableColumns<SafeUser> = [
  {
    title: '用户名',
    key: 'username',
    width: 200,
    render(row) {
      return h(
        NSpace,
        { size: 6, align: 'center', wrap: false },
        {
          default: () => [
            row.username,
            row.username === loginName
              ? h(
                  NTag,
                  { size: 'small', type: 'info', bordered: false },
                  { default: () => '当前账号' },
                )
              : null,
          ],
        },
      )
    },
  },
  {
    title: '角色',
    key: 'role',
    width: 100,
    render(row) {
      return h(
        NTag,
        {
          type: row.role === 'ADMIN' ? 'warning' : 'default',
          bordered: false,
        },
        { default: () => row.role },
      )
    },
  },
  {
    title: '机房范围',
    key: 'machineRooms',
    render(row) {
      return renderScope(parseScopeList(row.machineRooms))
    },
  },
  {
    title: '项目范围',
    key: 'projects',
    render(row) {
      return renderScope(parseScopeList(row.projects))
    },
  },
  {
    title: '操作',
    key: 'actions',
    width: 230,
    fixed: 'right',
    render(row) {
      const isSelf = row.username === loginName
      return h(
        NSpace,
        { size: 6, wrap: false },
        {
          default: () => [
            h(
              NButton,
              {
                size: 'small',
                text: true,
                type: 'primary',
                onClick: () => openEdit(row),
              },
              { default: () => '编辑' },
            ),
            h(
              NButton,
              {
                size: 'small',
                text: true,
                disabled: isSelf,
                onClick: () => openPasswordModal(row),
              },
              { default: () => '重置密码' },
            ),
            h(
              NPopconfirm,
              {
                positiveText: '删除',
                negativeText: '取消',
                disabled: isSelf,
                onPositiveClick: () => deleteUser(row),
              },
              {
                trigger: () =>
                  h(
                    NButton,
                    {
                      size: 'small',
                      text: true,
                      type: 'error',
                      disabled: isSelf,
                    },
                    { default: () => '删除' },
                  ),
                default: () =>
                  `确认删除用户“${row.username}”？删除后不可恢复。`,
              },
            ),
          ],
        },
      )
    },
  },
]

async function loadUsers() {
  loading.value = true
  errorMessage.value = ''

  try {
    const params: Record<string, string> = {
      page: String(page.value),
      pageSize: String(pageSize.value),
    }
    if (searchUsername.value.trim()) {
      params.username = searchUsername.value.trim()
    }
    if (searchRole.value) {
      params.role = searchRole.value
    }

    const response = await apiClient.get<Result<{
      list: SafeUser[]
      total: number
    }>>('/users', { params })
    const result = response.data
    if (result.code !== 0) {
      throw new Error(result.message)
    }
    users.value = result.data.list
    total.value = result.data.total
  } catch (error) {
    errorMessage.value = errorText(error, '加载用户列表失败')
  } finally {
    loading.value = false
  }
}

function queryUsers() {
  page.value = 1
  void loadUsers()
}

function resetSearch() {
  searchUsername.value = ''
  searchRole.value = null
  page.value = 1
  void loadUsers()
}

function handlePageChange(nextPage: number) {
  page.value = nextPage
  void loadUsers()
}

function handlePageSizeChange(nextPageSize: number) {
  pageSize.value = nextPageSize
  page.value = 1
  void loadUsers()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, emptyForm())
  formRef.value?.restoreValidation()
  modalVisible.value = true
}

function openEdit(row: SafeUser) {
  editingId.value = row.id
  Object.assign(form, {
    username: row.username,
    password: '',
    role: row.role,
    machineRooms: parseScopeList(row.machineRooms),
    projects: parseScopeList(row.projects),
  })
  formRef.value?.restoreValidation()
  modalVisible.value = true
}

async function submitForm() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    if (editingId.value) {
      const response = await apiClient.patch<Result<SafeUser>>(
        `/users/${editingId.value}`,
        {
          role: form.role,
          machineRooms: formatScopeList(form.machineRooms),
          projects: formatScopeList(form.projects),
        },
      )
      if (response.data.code !== 0) {
        throw new Error(response.data.message)
      }
      message.success('用户更新成功')
    } else {
      const response = await apiClient.post<Result<SafeUser>>('/users', {
        username: form.username.trim(),
        password: form.password,
        role: form.role,
        machineRooms: formatScopeList(form.machineRooms),
        projects: formatScopeList(form.projects),
      })
      if (response.data.code !== 0) {
        throw new Error(response.data.message)
      }
      message.success('用户创建成功')
    }
    modalVisible.value = false
    await loadUsers()
  } catch (error) {
    message.error(errorText(error, '保存用户失败'))
  } finally {
    submitting.value = false
  }
}

function openPasswordModal(row: SafeUser) {
  passwordTarget.value = row
  newPassword.value = ''
  passwordModalVisible.value = true
}

async function submitPasswordReset() {
  if (!passwordTarget.value) return
  if (newPassword.value.length < 6 || newPassword.value.length > 64) {
    message.warning('密码长度需为 6-64 位')
    return
  }

  passwordSubmitting.value = true
  try {
    const response = await apiClient.patch<Result<SafeUser>>(
      `/users/${passwordTarget.value.id}/password`,
      { password: newPassword.value },
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }
    passwordModalVisible.value = false
    message.success('密码重置成功')
  } catch (error) {
    message.error(errorText(error, '密码重置失败'))
  } finally {
    passwordSubmitting.value = false
  }
}

async function deleteUser(row: SafeUser) {
  try {
    const response = await apiClient.delete<Result<{ id: string }>>(
      `/users/${row.id}`,
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }
    message.success('用户删除成功')
    if (users.value.length === 1 && page.value > 1) {
      page.value -= 1
    }
    await loadUsers()
  } catch (error) {
    message.error(errorText(error, '删除用户失败'))
  }
}

onMounted(() => {
  void loadUsers()
})
</script>

<template>
  <n-card class="table-card" title="用户管理">
    <template #header-extra>
      <n-button type="primary" size="small" @click="openCreate">
        新建用户
      </n-button>
    </template>

    <n-space :size="12" align="center" class="search-row">
      <n-input
        v-model:value="searchUsername"
        placeholder="用户名"
        clearable
        style="width: 200px"
        @keyup.enter="queryUsers"
      />
      <n-select
        v-model:value="searchRole"
        :options="roleOptions"
        placeholder="角色"
        clearable
        style="width: 140px"
      />
      <n-button type="primary" @click="queryUsers">查询</n-button>
      <n-button @click="resetSearch">重置</n-button>
    </n-space>

    <n-spin :show="loading">
      <n-text v-if="errorMessage" type="error">{{ errorMessage }}</n-text>
      <n-data-table
        v-else-if="users.length"
        :columns="columns"
        :data="users"
        :bordered="false"
        :scroll-x="1000"
      />
      <n-empty v-else description="暂无用户数据" />
    </n-spin>

    <n-pagination
      class="table-pagination"
      :page="page"
      :page-size="pageSize"
      :item-count="total"
      :page-sizes="[10, 20, 50]"
      show-size-picker
      @update:page="handlePageChange"
      @update:page-size="handlePageSizeChange"
    />

    <n-modal
      v-model:show="modalVisible"
      preset="card"
      :title="isEditing ? '编辑用户' : '新建用户'"
      :mask-closable="false"
      style="width: 560px"
    >
      <n-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-placement="left"
        label-width="100"
      >
        <n-grid :cols="1">
          <n-form-item-gi label="用户名" path="username">
            <n-input
              v-model:value="form.username"
              :disabled="isEditing"
              placeholder="2-50 位"
            />
          </n-form-item-gi>
          <n-form-item-gi v-if="!isEditing" label="密码" path="password">
            <n-input
              v-model:value="form.password"
              type="password"
              show-password-on="click"
              placeholder="6-64 位"
            />
          </n-form-item-gi>
          <n-form-item-gi label="角色" path="role">
            <n-select
              v-model:value="form.role"
              :options="roleOptions"
              :disabled="isEditing && form.username === loginName"
            />
          </n-form-item-gi>
          <n-form-item-gi
            label="机房范围"
            path="machineRooms"
            :feedback="'留空表示不限；输入后回车确认，可填多个'"
          >
            <n-select
              v-model:value="form.machineRooms"
              multiple
              filterable
              tag
              placeholder="留空表示不限"
            />
          </n-form-item-gi>
          <n-form-item-gi
            label="项目范围"
            path="projects"
            :feedback="'留空表示不限；输入后回车确认，可填多个'"
          >
            <n-select
              v-model:value="form.projects"
              multiple
              filterable
              tag
              placeholder="留空表示不限"
            />
          </n-form-item-gi>
        </n-grid>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button size="small" @click="modalVisible = false">取消</n-button>
          <n-button
            size="small"
            type="primary"
            :loading="submitting"
            @click="submitForm"
          >
            保存
          </n-button>
        </n-space>
      </template>
    </n-modal>

    <n-modal
      v-model:show="passwordModalVisible"
      preset="card"
      title="重置密码"
      :mask-closable="false"
      style="width: 420px"
    >
      <n-form label-placement="left" label-width="90">
        <n-form-item label="用户">
          <n-text>{{ passwordTarget?.username }}</n-text>
        </n-form-item>
        <n-form-item label="新密码">
          <n-input
            v-model:value="newPassword"
            type="password"
            show-password-on="click"
            placeholder="6-64 位"
          />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button size="small" @click="passwordModalVisible = false">
            取消
          </n-button>
          <n-button
            size="small"
            type="primary"
            :loading="passwordSubmitting"
            @click="submitPasswordReset"
          >
            确认重置
          </n-button>
        </n-space>
      </template>
    </n-modal>
  </n-card>
</template>

<style scoped>
.search-row {
  margin-bottom: 16px;
}

.table-pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
