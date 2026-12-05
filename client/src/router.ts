import { createRouter, createWebHistory } from "vue-router";
import { useAuth } from "./stores/auth";

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", component: () => import("./views/MapView.vue") },
    { path: "/belepes", component: () => import("./views/LoginView.vue") },
    {
      path: "/checkin",
      component: () => import("./views/CheckinView.vue"),
      meta: { auth: true },
    },
    {
      path: "/naplo",
      component: () => import("./views/HistoryView.vue"),
      meta: { auth: true },
    },
    {
      path: "/profil",
      component: () => import("./views/ProfileView.vue"),
      meta: { auth: true },
    },
    {
      path: "/uj-helyszin",
      component: () => import("./views/SubmitPlaceView.vue"),
      meta: { auth: true },
    },
  ],
});

router.beforeEach((to) => {
  if (to.meta.auth && !useAuth().user) return "/belepes";
});
