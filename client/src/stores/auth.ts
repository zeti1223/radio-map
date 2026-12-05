import { defineStore } from "pinia";
import { ref } from "vue";
import { api, hasToken, setToken } from "../api";
import type { User } from "../types";

export const useAuth = defineStore("auth", () => {
  const user = ref<User | null>(null);

  async function loadMe() {
    if (!hasToken()) return;
    try {
      user.value = await api<User>("/me");
    } catch {
      setToken(null);
    }
  }

  async function login(callsign: string, password: string) {
    const r = await api<{ token: string; user: User }>("/auth/login", {
      method: "POST",
      body: { callsign, password },
    });
    setToken(r.token);
    user.value = r.user;
  }

  async function register(data: {
    callsign: string;
    username: string;
    email: string;
    password: string;
  }) {
    const r = await api<{ token: string; user: User }>("/auth/register", {
      method: "POST",
      body: data,
    });
    setToken(r.token);
    user.value = r.user;
  }

  function logout() {
    setToken(null);
    user.value = null;
  }

  return { user, loadMe, login, register, logout };
});
