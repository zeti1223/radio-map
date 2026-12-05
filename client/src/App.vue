<script setup lang="ts">
import { useRouter } from "vue-router";
import { useAuth } from "./stores/auth";

const auth = useAuth();
const router = useRouter();

function logout() {
  auth.logout();
  router.push("/");
}
</script>

<template>
  <header class="top">
    <RouterLink to="/" class="brand">Radio<span>Hub</span></RouterLink>
    <nav>
      <RouterLink to="/">Térkép</RouterLink>
      <template v-if="auth.user">
        <RouterLink to="/checkin">Check-in</RouterLink>
        <RouterLink to="/uj-helyszin">Új helyszín</RouterLink>
        <RouterLink to="/naplo">Napló</RouterLink>
        <RouterLink to="/profil">{{ auth.user.callsign }}</RouterLink>
        <a href="#" @click.prevent="logout">Kilépés</a>
      </template>
      <RouterLink v-else to="/belepes">Belépés</RouterLink>
    </nav>
  </header>
  <main><RouterView /></main>
</template>
