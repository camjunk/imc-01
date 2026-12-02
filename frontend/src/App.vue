<script setup lang="ts">
import { NConfigProvider, NLayout, NLayoutContent, NLayoutHeader, NText } from 'naive-ui'
import DeviceList from './components/DeviceList.vue'
</script>

<template>
  <n-config-provider>
    <n-layout class="app-layout">
      <n-layout-header bordered class="app-header">
        <n-text strong>数据中心设备管理</n-text>
      </n-layout-header>
      <n-layout-content class="app-content">
        <DeviceList />
      </n-layout-content>
    </n-layout>
  </n-config-provider>
</template>
