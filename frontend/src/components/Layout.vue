<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import {
  NButton,
  NDropdown,
  NLayout,
  NLayoutContent,
  NLayoutHeader,
  NText,
} from 'naive-ui'
import { TOKEN_KEY } from '../api/client'

const router = useRouter()

function getUsername(): string {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) return '未登录'

  try {
    const payload = token.split('.')[1]
    if (!payload) return '未登录'

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - base64.length % 4) % 4), '=')
    const decoded = JSON.parse(atob(padded)) as { username?: string }
    return decoded.username || '未登录'
  } catch {
    return '未登录'
  }
}

const username = computed(getUsername)

const dropdownOptions = [
  {
    label: '退出登录',
    key: 'logout',
  },
]

function handleDropdown(key: string) {
  if (key !== 'logout') return

  localStorage.removeItem(TOKEN_KEY)
  void router.replace('/login')
}
</script>

<template>
  <n-layout class="app-layout">
    <n-layout-header bordered class="app-header">
      <n-text strong>数据中心设备管理</n-text>
      <n-dropdown
        trigger="click"
        :options="dropdownOptions"
        @select="handleDropdown"
      >
        <n-button text>
          {{ username }}
        </n-button>
      </n-dropdown>
    </n-layout-header>
    <n-layout-content class="app-content">
      <router-view />
    </n-layout-content>
  </n-layout>
</template>
