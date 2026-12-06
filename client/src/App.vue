<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuth } from "./stores/auth";

const auth = useAuth();
const router = useRouter();
const route = useRoute();

function logout() {
  auth.logout();
  router.push("/");
}

const items = computed(() => [
  { to: "/", label: "Map" },
  ...(auth.user
    ?[
      { to: "/checkin", label: "Check-in"},
      { to: "/new-location", label: "New location"},
      { to: "/log", label:"Log"},
      { to: "/profile", label: auth.user.callsign || auth.user.username },
    ]
  : []),
]);

const activeIndex = computed(() =>
  items.value.findIndex((i) => i.to === route.path),
);

const linkEls = ref<HTMLElement[]>([]);
const navEl = ref<HTMLElement | null>(null);
const indicator = ref({ left: 0, width:0, visible: false});
const animate = ref(false);

function setLinkEl(el: any, i: number) {
  if (el) linkEls.value[i] = (el.$el ?? el) as HTMLElement;
}

function updateIndicator() {
  const el = linkEls.value[activeIndex.value];
  if (!el) {
    indicator.value.visible = false;
    return;
  }
  indicator.value = {
    left: el.offsetLeft,
    width: el.offsetWidth,
    visible: true,
  };
}

watch([activeIndex, items], async () => {
  await nextTick();
  updateIndicator();
});

let ro: ResizeObserver | null = null;
onMounted(async () => {
  await nextTick();
  updateIndicator();
  requestAnimationFrame(() => (animate.value =true));
  ro = new ResizeObserver(updateIndicator);
  if (navEl.value) ro.observe(navEl.value);
  linkEls.value.forEach((el) => el && ro!.observe(el));
});
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <header
    class="flex items-center gap-4 px-4 py-2.5 bg-bg border-b border-border flex-wrap"
  >
    <RouterLink to="/" class="text-[20px] font-bold text-text"
      >Radio<span class="text-secondary">Hub</span></RouterLink
    >

    <div class="ml-auto flex items-center gap-3.5">
      <nav
        ref="navEl"
        class="relative flex p-1 rounded-xl border border-border bg-bg-dark"
      >
        <span
          class="absolute top-1 bottom-1 rounded-lg bg-bg-light border border-highlight pointer-events-none"
          :class="animate ? 'transition-[left,width] duration-300 ease-out' : ''"
          :style="{
            left: indicator.left + 'px',
            width: indicator.width + 'px',
            opacity: indicator.visible ? 1 : 0,
          }"
        />
        <RouterLink
          v-for="(item, i) in items"
          :key="item.to"
          :ref="(el) => setLinkEl(el, i)"
          :to="item.to"
          class="relative z-10 px-3 py-1 rounded-lg whitespace-nowrap text-text-muted hover:text-text transition-colors"
          exact-active-class="!text-primary font-bold"
          >{{ item.label }}</RouterLink
        >
      </nav>

      <a
        v-if="auth.user"
        href="#"
        class="text-text-muted hover:text-danger"
        @click.prevent="logout"
        >Logout</a
      >
      <RouterLink
        v-else
        to="/login"
        class="text-text-muted hover:text-primary"
        exact-active-class="!text-primary font-bold underline"
        >Login</RouterLink
      >
    </div>
  </header>
  <main class="max-w-[1300px] mx-auto p-3"><RouterView /></main>
</template>