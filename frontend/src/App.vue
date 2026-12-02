<script setup lang="ts">
import { h } from 'vue'
import {
  NCard,
  NConfigProvider,
  NDataTable,
  NLayout,
  NLayoutContent,
  NLayoutHeader,
  NSpace,
  NTag,
  NText,
  type DataTableColumns,
} from 'naive-ui'

interface DeviceRow {
  id: number
  code: string
  name: string
  status: '正常' | '维护中' | '下线'
}

const columns: DataTableColumns<DeviceRow> = [
  { title: '设备编号', key: 'code' },
  { title: '设备名称', key: 'name' },
  {
    title: '状态',
    key: 'status',
    render(row) {
      const type = row.status === '正常'
        ? 'success'
        : row.status === '维护中'
          ? 'warning'
          : 'default'
      return h(NTag, { type, bordered: false }, { default: () => row.status })
    },
  },
]

const devices: DeviceRow[] = []
</script>

<template>
  <n-config-provider>
    <n-layout class="app-layout">
      <n-layout-header bordered class="app-header">
        <n-text strong>数据中心设备管理</n-text>
      </n-layout-header>
      <n-layout-content class="app-content">
        <n-card title="设备台账" :bordered="false" segmented>
          <n-space vertical>
            <n-text depth="3">设备列表占位页，后续在此接入查询与管理功能。</n-text>
            <n-data-table
              :columns="columns"
              :data="devices"
              :bordered="false"
              empty-text="暂无设备数据"
            />
          </n-space>
        </n-card>
      </n-layout-content>
    </n-layout>
  </n-config-provider>
</template>
