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
  <header
    class="flex items-center gap-4 px-4 py-2.5 bg-bg border-b border-border flex-wrap"
  >
    <RouterLink to="/" class="text-[20px] font-bold text-text"
      >Radio<span class="text-secondary">Hub</span></RouterLink
    >
    <nav class="ml-auto flex gap-3.5 flex-wrap">
      <RouterLink
        to="/"
        class="text-text-muted hover:text-primary"
        exact-active-class="!text-primary font-bold underline"
        >Map</RouterLink
      >
      <template v-if="auth.user">
        <RouterLink
          to="/checkin"
          class="text-text-muted hover:text-primary"
          exact-active-class="!text-primary font-bold underline"
          >Check-in</RouterLink
        >
        <RouterLink
          to="/new-location"
          class="text-text-muted hover:text-primary"
          exact-active-class="!text-primary font-bold underline"
          >New location</RouterLink
        >
        <RouterLink
          to="/log"
          class="text-text-muted hover:text-primary"
          exact-active-class="!text-primary font-bold underline"
          >Log</RouterLink
        >
        <RouterLink
          to="/profile"
          class="text-text-muted hover:text-primary"
          exact-active-class="!text-primary font-bold underline"
          >{{ auth.user.callsign || auth.user.username }}</RouterLink
        >
        <a
          href="#"
          class="text-text-muted hover:text-danger"
          @click.prevent="logout"
          >Logout</a
        >
      </template>
      <RouterLink
        v-else
        to="/login"
        class="text-text-muted hover:text-primary"
        exact-active-class="!text-primary font-bold underline"
        >Login</RouterLink
      >
    </nav>
  </header>
  <main class="max-w-[1300px] mx-auto p-3"><RouterView /></main>
</template>
