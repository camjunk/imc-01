<script setup lang="ts">
import { computed, h, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  createDiscreteApi,
  NButton,
  NDropdown,
  NForm,
  NFormItem,
  NIcon,
  NInput,
  NLayout,
  NLayoutContent,
  NLayoutHeader,
  NLayoutSider,
  NMenu,
  NModal,
  NText,
  type MenuOption,
} from "naive-ui";
import { apiClient, ROLE_KEY, TOKEN_KEY } from "../api/client";
import type { Result } from "../api/types";

const { message } = createDiscreteApi(["message"]);

const route = useRoute();
const router = useRouter();
const collapsed = ref(false);

function getUsername(): string {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return "未登录";

  try {
    const payload = token.split(".")[1];
    if (!payload) return "未登录";

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const decoded = JSON.parse(atob(padded)) as { username?: string };
    return decoded.username || "未登录";
  } catch {
    return "未登录";
  }
}

function renderIcon(path: string) {
  return () =>
    h(
      NIcon,
      { size: 18 },
      {
        default: () =>
          h(
            "svg",
            {
              viewBox: "0 0 24 24",
              width: "18",
              height: "18",
              fill: "currentColor",
            },
            [h("path", { d: path })],
          ),
      },
    );
}

const baseMenuOptions: MenuOption[] = [
  {
    label: "仪表盘",
    key: "/dashboard",
    icon: renderIcon(
      "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
    ),
  },
  {
    label: "设备台账",
    key: "/devices",
    icon: renderIcon(
      "M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Zm3 2v2h10V7H7Zm0 4v2h10v-2H7Zm0 4v2h6v-2H7Z",
    ),
  },
  {
    label: "系统设置",
    key: "/settings",
    disabled: true,
    icon: renderIcon(
      "M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.2 7.2 0 0 0-1.62-.94L14.38 2.8a.49.49 0 0 0-.49-.42h-3.78a.49.49 0 0 0-.49.42l-.36 2.52c-.58.24-1.12.56-1.62.94l-2.39-.96a.49.49 0 0 0-.61.22L2.72 9.86a.49.49 0 0 0 .12.64l2.03 1.58c-.05.31-.09.65-.09.94s.02.63.07.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.23.39.32.61.22l2.39-.96c.5.38 1.04.7 1.62.94l.36 2.52c.04.24.24.42.49.42h3.78c.25 0 .46-.18.49-.42l.36-2.52c.58-.24 1.12-.56 1.62-.94l2.39.96c.22.1.48.01.61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.01-1.58ZM12 15.5A3.5 3.5 0 1 1 12 8a3.5 3.5 0 0 1 0 7.5Z",
    ),
  },
];

const menuOptions = computed<MenuOption[]>(() => {
  if (localStorage.getItem(ROLE_KEY) !== "ADMIN") {
    return baseMenuOptions;
  }

  return [
    baseMenuOptions[0],
    baseMenuOptions[1],
    {
      label: "审计日志",
      key: "/audit-logs",
      icon: renderIcon(
        "M6 2h8l5 5v15H5V3a1 1 0 0 1 1-1Zm2 2v16h9V8h-4V4H8Zm2 7h5v2h-5v-2Zm0 4h5v2h-5v-2Z",
      ),
    },
    {
      label: "用户管理",
      key: "/users",
      icon: renderIcon(
        "M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.69-8 6v1h16v-1c0-3.31-3.58-6-8-6Z",
      ),
    },
    baseMenuOptions[2],
  ];
});

const activeKey = computed(() => {
  if (route.path.startsWith("/dashboard")) return "/dashboard";
  if (route.path.startsWith("/devices")) return "/devices";
  if (route.path.startsWith("/audit-logs")) return "/audit-logs";
  if (route.path.startsWith("/users")) return "/users";
  return route.path;
});
const pageTitle = computed(() =>
  typeof route.meta.title === "string" ? route.meta.title : "机房设备管理",
);
const username = computed(getUsername);

const dropdownOptions = [
  {
    label: "修改密码",
    key: "change-password",
  },
  {
    label: "退出登录",
    key: "logout",
  },
];

function handleMenuSelect(key: string) {
  if (key.startsWith("/") && route.path !== key) {
    void router.push(key);
  }
}

function handleDropdown(key: string) {
  if (key === "change-password") {
    showPasswordModal.value = true;
    return;
  }
  if (key !== "logout") return;

  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  void router.replace("/login");
}

const showPasswordModal = ref(false);
const pwdSubmitting = ref(false);
const oldPassword = ref("");
const newPassword = ref("");
const confirmPassword = ref("");
const pwdMessage = ref("");

function resetPasswordForm() {
  oldPassword.value = "";
  newPassword.value = "";
  confirmPassword.value = "";
  pwdMessage.value = "";
}

async function handleChangePassword() {
  if (!oldPassword.value || !newPassword.value) {
    pwdMessage.value = "请填写原密码和新密码";
    return;
  }
  if (newPassword.value.length < 6 || newPassword.value.length > 64) {
    pwdMessage.value = "新密码长度需为 6-64 位";
    return;
  }
  if (newPassword.value !== confirmPassword.value) {
    pwdMessage.value = "两次输入的新密码不一致";
    return;
  }

  pwdSubmitting.value = true;
  pwdMessage.value = "";
  try {
    const response = await apiClient.patch<Result<null>>(
      "/auth/change-password",
      {
        oldPassword: oldPassword.value,
        newPassword: newPassword.value,
      },
    );
    if (response.data.code !== 0) {
      pwdMessage.value = response.data.message;
      return;
    }
    showPasswordModal.value = false;
    resetPasswordForm();
    message.success("密码修改成功，请重新登录");
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    void router.replace("/login");
  } catch (error) {
    pwdMessage.value =
      error instanceof Error ? error.message : "密码修改失败";
  } finally {
    pwdSubmitting.value = false;
  }
}
</script>

<template>
  <n-layout has-sider class="main-layout">
    <n-layout-sider
      bordered
      collapse-mode="width"
      :collapsed="collapsed"
      :collapsed-width="64"
      :width="240"
      :native-scrollbar="false"
      show-trigger="arrow-circle"
      @update:collapsed="collapsed = $event"
    >
      <div class="sider-brand">
        <n-text strong>
          {{ collapsed ? "机房" : "机房设备管理" }}
        </n-text>
      </div>
      <n-menu
        :collapsed="collapsed"
        :collapsed-width="64"
        :collapsed-icon-size="18"
        :options="menuOptions"
        :value="activeKey"
        @update:value="handleMenuSelect"
      />
    </n-layout-sider>

    <n-layout class="main-layout-body">
      <n-layout-header bordered class="main-layout-header">
        <n-text strong>{{ pageTitle }}</n-text>
        <n-dropdown
          trigger="click"
          :options="dropdownOptions"
          @select="handleDropdown"
        >
          <n-button text>{{ username }}</n-button>
        </n-dropdown>
      </n-layout-header>
      <n-layout-content class="main-layout-content" :native-scrollbar="false">
        <router-view />
      </n-layout-content>
    </n-layout>

    <n-modal
      v-model:show="showPasswordModal"
      preset="card"
      title="修改密码"
      style="width: 420px"
      @close="resetPasswordForm"
    >
      <n-form label-placement="left" label-width="90">
        <n-form-item label="原密码">
          <n-input
            v-model:value="oldPassword"
            type="password"
            show-password-on="click"
            placeholder="请输入原密码"
          />
        </n-form-item>
        <n-form-item label="新密码">
          <n-input
            v-model:value="newPassword"
            type="password"
            show-password-on="click"
            placeholder="6-64 位"
          />
        </n-form-item>
        <n-form-item label="确认新密码">
          <n-input
            v-model:value="confirmPassword"
            type="password"
            show-password-on="click"
            placeholder="再次输入新密码"
          />
        </n-form-item>
      </n-form>
      <n-text v-if="pwdMessage" type="error">{{ pwdMessage }}</n-text>
      <div class="pwd-actions">
        <n-button size="small" @click="showPasswordModal = false">
          取消
        </n-button>
        <n-button
          size="small"
          type="primary"
          :loading="pwdSubmitting"
          @click="handleChangePassword"
        >
          确认修改
        </n-button>
      </div>
    </n-modal>
  </n-layout>
</template>
