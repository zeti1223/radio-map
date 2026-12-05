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
  <form class="card narrow" @submit.prevent="submit">
    <h2>{{ registering ? "Registration" : "Login" }}</h2>
    <label class="f">E-mail</label>
    <input v-model="f.email" type="email" autocomplete="email" required />
    <template v-if="registering">
      <label class="f">Name</label>
      <input v-model="f.username" required />
      <label class="f">Call sign (optional)</label>
      <input v-model="f.callsign" placeholder="HA5ABC" />
    </template>
    <label class="f">Password</label>
    <input v-model="f.password" type="password" required />
    <button class="btn" type="submit">
      {{ registering ? "Create Account" : "Login" }}
    </button>
    <button class="btn ghost" type="button" @click="registering = !registering">
      {{ registering ? "I already have an account" : "New Account" }}
    </button>
    <div v-if="err" class="err">{{ err }}</div>
  </form>
</template>
