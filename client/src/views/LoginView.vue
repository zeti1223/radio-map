<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useAuth } from "../stores/auth";

const auth = useAuth();
const router = useRouter();
const registering = ref(false);
const err = ref("");
const f = reactive({ callsign: "", username: "", email: "", password: "" });

async function submit() {
  err.value = "";
  try {
    if (registering.value) await auth.register({ ...f });
    else await auth.login(f.email, f.password);
    router.push("/");
  } catch (e) {
    err.value = (e as Error).message;
  }
}
</script>

<template>
  <form
    class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3 max-w-[420px] my-6 mx-auto"
    @submit.prevent="submit"
  >
    <h2 class="m-0 mb-2 text-lg font-bold">
      {{ registering ? "Registration" : "Login" }}
    </h2>
    <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
      >E-mail</label
    >
    <input
      v-model="f.email"
      type="email"
      autocomplete="email"
      required
      class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
    />
    <template v-if="registering">
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Name</label
      >
      <input
        v-model="f.username"
        required
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Call sign (optional)</label
      >
      <input
        v-model="f.callsign"
        placeholder="HA5ABC"
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
    </template>
    <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
      >Password</label
    >
    <input
      v-model="f.password"
      type="password"
      required
      class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
    />
    <div class="flex gap-2 mt-2.5">
      <button
        class="bg-accent dark:bg-accent-dark text-white border-0 px-3.5 py-2 rounded-lg cursor-pointer"
        type="submit"
      >
        {{ registering ? "Create Account" : "Login" }}
      </button>
      <button
        class="bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark border border-line dark:border-line-dark px-3.5 py-2 rounded-lg cursor-pointer"
        type="button"
        @click="registering = !registering"
      >
        {{ registering ? "I already have an account" : "New Account" }}
      </button>
    </div>
    <div v-if="err" class="text-danger mt-2">{{ err }}</div>
  </form>
</template>
