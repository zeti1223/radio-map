import { createRouter, createWebHistory } from "vue-router";
import { useAuth } from "./stores/auth";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: () => import("./views/MapView.vue") },
    { path: "/login", component: () => import("./views/LoginView.vue") },
    {
      path: "/checkin",
      component: () => import("./views/CheckinView.vue"),
      meta: { auth: true },
    },
    {
      path: "/log",
      component: () => import("./views/HistoryView.vue"),
      meta: { auth: true },
    },
    {
      path: "/profile",
      component: () => import("./views/ProfileView.vue"),
      meta: { auth: true },
    },
    {
      path: "/new-location",
      component: () => import("./views/SubmitPlaceView.vue"),
      meta: { auth: true },
    },
  ],
});

router.beforeEach((to) => {
  if (to.meta.auth && !useAuth().user) return "/login";
});
