import { createRouter, createWebHistory } from 'vue-router'
import { TOKEN_KEY } from '../api/client'
import DeviceList from '../components/DeviceList.vue'
import MainLayout from '../layouts/MainLayout.vue'
import AuditLogList from '../views/AuditLogList.vue'
import Login from '../views/Login.vue'
import ScanDetail from '../views/ScanDetail.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        {
          path: '',
          redirect: '/devices',
        },
        {
          path: 'devices',
          component: DeviceList,
          meta: { title: '设备台账' },
        },
        {
          path: 'audit-logs',
          component: AuditLogList,
          meta: { title: '审计日志' },
        },
      ],
    },
    {
      path: '/login',
      component: Login,
      meta: { public: true },
    },
    {
      path: '/scan/:id',
      component: ScanDetail,
      meta: { public: true },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/devices',
    },
  ],
})

router.beforeEach((to) => {
  const hasToken = Boolean(localStorage.getItem(TOKEN_KEY))

  if (to.path === '/login' && hasToken) {
    return '/devices'
  }

  if (to.meta.public) {
    return true
  }

  if (!hasToken) {
    return '/login'
  }

  return true
})
