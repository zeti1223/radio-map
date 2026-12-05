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
    else await auth.login(f.callsign, f.password);
    router.push("/");
  } catch (e) {
    err.value = (e as Error).message;
  }
}
</script>

<template>
  <form class="card narrow" @submit.prevent="submit">
    <h2>{{ registering ? "Regisztráció" : "Belépés" }}</h2>
    <label class="f">Hívójel</label>
    <input v-model="f.callsign" placeholder="HA5ABC" required />
    <template v-if="registering">
      <label class="f">Név</label>
      <input v-model="f.username" required />
      <label class="f">E-mail</label>
      <input v-model="f.email" type="email" required />
    </template>
    <label class="f">Jelszó</label>
    <input v-model="f.password" type="password" required />
    <button class="btn" type="submit">
      {{ registering ? "Fiók létrehozása" : "Belépés" }}
    </button>
    <button class="btn ghost" type="button" @click="registering = !registering">
      {{ registering ? "Van már fiókom" : "Új fiók" }}
    </button>
    <div v-if="err" class="err">{{ err }}</div>
    <p class="mu">Seed után: HA5DEMO / demo1234</p>
  </form>
</template>
