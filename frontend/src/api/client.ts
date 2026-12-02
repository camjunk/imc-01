import axios from 'axios'
import { createDiscreteApi } from 'naive-ui'

export const TOKEN_KEY = 'token'
export const ROLE_KEY = 'role'

export type UserRole = 'ADMIN' | 'USER'

const { message } = createDiscreteApi(['message'])

function resolveApiBaseUrl(): string {
  const configuredUrl = import.meta.env.VITE_API_BASE_URL
  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '')
  }

  const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:'
  return `${protocol}//${window.location.hostname}:3000/api/v1`
}

export const API_BASE_URL = resolveApiBaseUrl()

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const publicApiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 403) {
      message.error('无权限执行此操作')
    }
    return Promise.reject(error)
  },
)
