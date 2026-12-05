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
      <RouterLink to="/">Map</RouterLink>
      <template v-if="auth.user">
        <RouterLink to="/checkin">Check-in</RouterLink>
        <RouterLink to="/new-location">New location</RouterLink>
        <RouterLink to="/log">Log</RouterLink>
        <RouterLink to="/profile">{{
          auth.user.callsign || auth.user.username
        }}</RouterLink>
        <a href="#" @click.prevent="logout">Logout</a>
      </template>
      <RouterLink v-else to="/login">Login</RouterLink>
    </nav>
  </header>
  <main><RouterView /></main>
</template>
