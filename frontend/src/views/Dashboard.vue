<script setup lang="ts">
import axios from 'axios'
import { computed, h, onMounted, ref } from 'vue'
import type { Component } from 'vue'
import {
  NButton,
  NCard,
  NEmpty,
  NGrid,
  NGridItem,
  NSpin,
  NStatistic,
  NText,
} from 'naive-ui'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { LegendComponent, TooltipComponent } from 'echarts/components'
import type { EChartsOption } from 'echarts'
import { apiClient } from '../api/client'
import type { Result } from '../api/types'

use([
  CanvasRenderer,
  PieChart,
  LegendComponent,
  TooltipComponent,
])

interface DashboardStats {
  total: number
  active: number
  maintenance: number
  offline: number
}

const stats = ref<DashboardStats>({
  total: 0,
  active: 0,
  maintenance: 0,
  offline: 0,
})
const loading = ref(true)
const errorMessage = ref('')

const statusColors = {
  active: '#18a058',
  maintenance: '#f0a020',
  offline: '#909399',
}

function svgIcon(paths: string[]): Component {
  return () =>
    h(
      'svg',
      {
        viewBox: '0 0 24 24',
        width: 24,
        height: 24,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      paths.map((d) => h('path', { d })),
    )
}

const icons = {
  total: svgIcon(['M4 4h16v6H4z', 'M4 14h16v6H4z', 'M8 7h.01', 'M8 17h.01']),
  active: svgIcon(['M22 11.08V12a10 10 0 1 1-5.93-9.14', 'M22 4 12 14.01l-3-3']),
  maintenance: svgIcon([
    'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z',
  ]),
  offline: svgIcon(['M18.36 6.64a9 9 0 1 1-12.73 0', 'M12 2v10']),
}

const summaryCards = computed(() => [
  {
    label: '设备总数',
    value: stats.value.total,
    className: 'dashboard-stat-total',
    icon: icons.total,
  },
  {
    label: '运行中',
    value: stats.value.active,
    className: 'dashboard-stat-active',
    icon: icons.active,
  },
  {
    label: '维护中',
    value: stats.value.maintenance,
    className: 'dashboard-stat-maintenance',
    icon: icons.maintenance,
  },
  {
    label: '离线',
    value: stats.value.offline,
    className: 'dashboard-stat-offline',
    icon: icons.offline,
  },
])

const chartOption = computed<EChartsOption>(() => ({
  backgroundColor: 'transparent',
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c} 台 ({d}%)',
  },
  legend: {
    bottom: 0,
    icon: 'circle',
  },
  series: [
    {
      name: '设备状态',
      type: 'pie',
      radius: ['42%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: {
        borderRadius: 8,
        borderColor: '#fff',
        borderWidth: 2,
      },
      label: {
        formatter: '{b}\n{d}%',
      },
      data: [
        {
          name: '运行中',
          value: stats.value.active,
          itemStyle: { color: statusColors.active },
        },
        {
          name: '维护中',
          value: stats.value.maintenance,
          itemStyle: { color: statusColors.maintenance },
        },
        {
          name: '离线',
          value: stats.value.offline,
          itemStyle: { color: statusColors.offline },
        },
      ],
    },
  ],
}))

function readError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const result = error.response?.data as Result<null> | undefined
    return result?.message ?? '统计数据加载失败'
  }
  return error instanceof Error ? error.message : '统计数据加载失败'
}

async function loadStats() {
  loading.value = true
  errorMessage.value = ''

  try {
    const response = await apiClient.get<Result<DashboardStats>>(
      '/dashboard/stats',
    )
    if (response.data.code !== 0) {
      throw new Error(response.data.message)
    }
    stats.value = response.data.data
  } catch (error) {
    errorMessage.value = readError(error)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void loadStats()
})
</script>

<template>
  <n-spin :show="loading">
    <div class="dashboard-page">
      <div v-if="errorMessage" class="dashboard-error">
        <n-text type="error">{{ errorMessage }}</n-text>
        <n-button type="primary" @click="loadStats">重新加载</n-button>
      </div>

      <template v-else>
        <n-grid cols="1 s:2 l:4" responsive="screen" :x-gap="16" :y-gap="16">
          <n-grid-item v-for="card in summaryCards" :key="card.label">
            <n-card hoverable :class="['dashboard-stat-card', card.className]">
              <div class="dashboard-stat-body">
                <div class="dashboard-stat-icon">
                  <component :is="card.icon" />
                </div>
                <n-statistic :label="card.label" :value="card.value" />
              </div>
            </n-card>
          </n-grid-item>
        </n-grid>

        <n-card
          class="dashboard-chart-card"
          title="设备状态分布"
          hoverable
        >
          <v-chart
            v-if="stats.total > 0"
            class="dashboard-chart"
            :option="chartOption"
            autoresize
          />
          <n-empty v-else description="暂无设备状态数据" />
        </n-card>
      </template>
    </div>
  </n-spin>
</template>
