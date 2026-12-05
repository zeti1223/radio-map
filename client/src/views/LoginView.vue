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
    class="bg-bg border border-border rounded-xl p-3 max-w-[420px] my-6 mx-auto"
    @submit.prevent="submit"
  >
    <h2 class="m-0 mb-2 text-lg font-bold text-text">
      {{ registering ? "Registration" : "Login" }}
    </h2>
    <label class="block text-xs text-text-muted mt-2 mb-0.5">E-mail</label>
    <input
      v-model="f.email"
      type="email"
      autocomplete="email"
      required
      class="w-full px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text"
    />
    <template v-if="registering">
      <label class="block text-xs text-text-muted mt-2 mb-0.5">Name</label>
      <input
        v-model="f.username"
        required
        class="w-full px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text"
      />
      <label class="block text-xs text-text-muted mt-2 mb-0.5"
        >Call sign (optional)</label
      >
      <input
        v-model="f.callsign"
        placeholder="HA5ABC"
        class="w-full px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text placeholder:text-text-muted/60"
      />
    </template>
    <label class="block text-xs text-text-muted mt-2 mb-0.5">Password</label>
    <input
      v-model="f.password"
      type="password"
      required
      class="w-full px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text"
    />
    <div class="flex gap-2 mt-2.5">
      <button
        class="bg-primary text-bg-dark font-semibold border-0 px-3.5 py-2 rounded-lg cursor-pointer hover:bg-secondary transition-colors"
        type="submit"
      >
        {{ registering ? "Create Account" : "Login" }}
      </button>
      <button
        class="bg-bg-light text-text border border-border hover:border-highlight px-3.5 py-2 rounded-lg cursor-pointer transition-colors"
        type="button"
        @click="registering = !registering"
      >
        {{ registering ? "I already have an account" : "New Account" }}
      </button>
    </div>
    <div v-if="err" class="text-danger mt-2">{{ err }}</div>
  </form>
</template>
