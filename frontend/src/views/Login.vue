<script setup lang="ts">
import axios from 'axios'
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  NButton,
  NCard,
  NForm,
  NFormItem,
  NInput,
  NSpace,
  useMessage,
  type FormRules,
} from 'naive-ui'
import {
  apiClient,
  ROLE_KEY,
  TOKEN_KEY,
  type UserRole,
} from '../api/client'
import type { Result } from '../api/types'

interface LoginData {
  accessToken: string
  role: UserRole
}

const router = useRouter()
const message = useMessage()
const formRef = ref<InstanceType<typeof NForm>>()
const submitting = ref(false)
const form = reactive({
  username: 'admin',
  password: '',
})

const rules: FormRules = {
  username: {
    required: true,
    message: '请输入账号',
    trigger: ['input', 'blur'],
  },
  password: {
    required: true,
    message: '请输入密码',
    trigger: ['input', 'blur'],
  },
}

async function handleLogin() {
  try {
    await formRef.value?.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    const response = await apiClient.post<Result<LoginData>>('/auth/login', form)
    const result = response.data
    if (result.code !== 0) {
      throw new Error(result.message)
    }

    localStorage.setItem(TOKEN_KEY, result.data.accessToken)
    localStorage.setItem(ROLE_KEY, result.data.role)
    message.success('登录成功')
    await router.replace('/dashboard')
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const result = error.response?.data as Result<null> | undefined
      message.error(result?.message ?? '登录失败，请稍后重试')
      return
    }
    message.error(error instanceof Error ? error.message : '登录失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <n-card class="login-card" title="数据中心设备管理" :bordered="false">
      <n-form ref="formRef" :model="form" :rules="rules" label-placement="top">
        <n-form-item label="账号" path="username">
          <n-input
            v-model:value="form.username"
            placeholder="请输入账号"
            autocomplete="username"
            @keyup.enter="handleLogin"
          />
        </n-form-item>
        <n-form-item label="密码" path="password">
          <n-input
            v-model:value="form.password"
            type="password"
            show-password-on="mousedown"
            placeholder="请输入密码"
            autocomplete="current-password"
            @keyup.enter="handleLogin"
          />
        </n-form-item>
        <n-space vertical>
          <n-button
            type="primary"
            block
            :loading="submitting"
            @click="handleLogin"
          >
            登录
          </n-button>
        </n-space>
      </n-form>
    </n-card>
  </div>
</template>
