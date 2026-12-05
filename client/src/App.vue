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
    class="flex items-center gap-4 px-4 py-2.5 bg-surface dark:bg-surface-dark border-b border-line dark:border-line-dark flex-wrap"
  >
    <RouterLink
      to="/"
      class="text-[20px] font-bold text-ink dark:text-ink-dark"
      >Radio<span class="text-accent dark:text-accent-dark">Hub</span></RouterLink
    >
    <nav class="ml-auto flex gap-3.5 flex-wrap">
      <RouterLink to="/" exact-active-class="font-bold underline"
        >Map</RouterLink
      >
      <template v-if="auth.user">
        <RouterLink to="/checkin" exact-active-class="font-bold underline"
          >Check-in</RouterLink
        >
        <RouterLink to="/new-location" exact-active-class="font-bold underline"
          >New location</RouterLink
        >
        <RouterLink to="/log" exact-active-class="font-bold underline"
          >Log</RouterLink
        >
        <RouterLink to="/profile" exact-active-class="font-bold underline">{{
          auth.user.callsign || auth.user.username
        }}</RouterLink>
        <a href="#" @click.prevent="logout">Logout</a>
      </template>
      <RouterLink v-else to="/login" exact-active-class="font-bold underline"
        >Login</RouterLink
      >
    </nav>
  </header>
  <main class="max-w-[1300px] mx-auto p-3"><RouterView /></main>
</template>
