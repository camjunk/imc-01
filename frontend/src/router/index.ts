import { createRouter, createWebHistory } from 'vue-router'
import { TOKEN_KEY } from '../api/client'
import DeviceList from '../components/DeviceList.vue'
import Layout from '../components/Layout.vue'
import Login from '../views/Login.vue'
import ScanDetail from '../views/ScanDetail.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: Layout,
      children: [
        {
          path: '',
          redirect: '/devices',
        },
        {
          path: 'devices',
          component: DeviceList,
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
