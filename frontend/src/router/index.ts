import { createRouter, createWebHistory } from "vue-router";
import { ROLE_KEY, TOKEN_KEY } from "../api/client";
import DeviceList from "../components/DeviceList.vue";
import UserList from "../components/UserList.vue";
import MainLayout from "../layouts/MainLayout.vue";
import AuditLogList from "../views/AuditLogList.vue";
import Dashboard from "../views/Dashboard.vue";
import Login from "../views/Login.vue";
import ScanDetail from "../views/ScanDetail.vue";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      component: MainLayout,
      children: [
        {
          path: "",
          redirect: "/dashboard",
        },
        {
          path: "dashboard",
          component: Dashboard,
          meta: { title: "仪表盘" },
        },
        {
          path: "devices",
          component: DeviceList,
          meta: { title: "设备台账" },
        },
        {
          path: "audit-logs",
          component: AuditLogList,
          meta: { title: "审计日志" },
        },
        {
          path: "users",
          component: UserList,
          meta: { title: "用户管理" },
        },
      ],
    },
    {
      path: "/login",
      component: Login,
      meta: { public: true },
    },
    {
      path: "/scan/:id",
      component: ScanDetail,
      meta: { public: true },
    },
    {
      path: "/:pathMatch(.*)*",
      redirect: "/dashboard",
    },
  ],
});

router.beforeEach((to) => {
  const hasToken = Boolean(localStorage.getItem(TOKEN_KEY));

  if (to.path === "/login" && hasToken) {
    return "/dashboard";
  }

  if (to.meta.public) {
    return true;
  }

  if (!hasToken) {
    return "/login";
  }

  if (
    (to.path.startsWith("/audit-logs") || to.path.startsWith("/users")) &&
    localStorage.getItem(ROLE_KEY) !== "ADMIN"
  ) {
    return "/dashboard";
  }

  return true;
});
