<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import RadioMap from "../components/RadioMap.vue";
import { api } from "../api";
import { useAuth } from "../stores/auth";
import { BANDS, MODES, TYPE_META, fmtFreq, fmtTime, modeLabel } from "../types";
import type { ActiveCheckin, MapMarker, Place } from "../types";

const auth = useAuth();
const bbox = ref("");
const types = ref<string[]>(Object.keys(TYPE_META));
const band = ref("");
const mode = ref("");
const q = ref("");
const places = ref<Place[]>([]);
const checkins = ref<ActiveCheckin[]>([]);
const selectedId = ref("");
const reason = ref("");
const msg = ref("");

async function load() {
  if (!bbox.value) return;
  const qs = new URLSearchParams({ bbox: bbox.value });
  if (band.value) qs.set("band", band.value);
  if (mode.value) qs.set("mode", mode.value);
  if (q.value) qs.set("q", q.value);
  const placeTypes = types.value.filter((t) => t !== "USER");
  const [pl, ck] = await Promise.all([
    placeTypes.length
      ? api<Place[]>("/places?" + qs + "&type=" + placeTypes.join(","))
      : Promise.resolve([]),
    types.value.includes("USER")
      ? api<ActiveCheckin[]>("/checkins/active?" + qs)
      : Promise.resolve([]),
  ]);
  places.value = pl;
  checkins.value = ck;
}

let timer: ReturnType<typeof setTimeout>;
watch(
  [bbox, types, band, mode, q],
  () => {
    clearTimeout(timer);
    timer = setTimeout(load, 250);
  },
  { deep: true },
);

// Real-time update: the server sends an SSE notification if something has changed
let es: EventSource | null = null;
onMounted(() => {
  es = new EventSource("/api/stream");
  es.addEventListener("changed", load);
});
onBeforeUnmount(() => {
  es?.close();
  clearTimeout(timer);
});

const markers = computed<MapMarker[]>(() => [
  ...places.value.map((p) => ({
    id: "p" + p.id,
    lat: p.lat,
    lon: p.lon,
    color: TYPE_META[p.type].color,
    label: p.callsign ?? p.name,
  })),
  ...checkins.value.map((c) => ({
    id: "c" + c.id,
    lat: c.lat,
    lon: c.lon,
    color: TYPE_META.USER.color,
    label: c.user.callsign ?? c.user.username,
  })),
]);

const items = computed(() => [
  ...checkins.value.map((c) => ({
    id: "c" + c.id,
    color: TYPE_META.USER.color,
    title: c.user.callsign
      ? c.user.callsign + " · " + c.user.username
      : c.user.username,
    sub: fmtFreq(c.freqMhz) + " · " + modeLabel(c.mode),
  })),
  ...places.value.map((p) => ({
    id: "p" + p.id,
    color: TYPE_META[p.type].color,
    title: (p.callsign ? p.callsign + " · " : "") + p.name,
    sub: fmtFreq(p.freqMhz) + " · " + modeLabel(p.mode),
  })),
]);

const selPlace = computed(() =>
  selectedId.value.startsWith("p")
    ? places.value.find((p) => "p" + p.id === selectedId.value)
    : undefined,
);
const selCheckin = computed(() =>
  selectedId.value.startsWith("c")
    ? checkins.value.find((c) => "c" + c.id === selectedId.value)
    : undefined,
);

const statusLabel = {
  PENDING: "Pending review",
  VERIFIED: "Verified",
  DISPUTED: "Disputed data",
};

const statusClass = {
  PENDING: "text-warning border-warning",
  VERIFIED: "text-success border-success",
  DISPUTED: "text-danger border-danger",
};

async function report() {
  msg.value = "";
  try {
    await api("/places/" + selPlace.value!.id + "/reports", {
      method: "POST",
      body: { reason: reason.value },
    });
    msg.value = "Thank you for the report!";
    reason.value = "";
    load();
  } catch (e) {
    msg.value = (e as Error).message;
  }
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-[320px_1fr] gap-3">
    <aside class="bg-bg border border-border rounded-xl p-3">
      <h3
        class="m-0 mb-2 text-[13px] font-bold uppercase tracking-[0.05em] text-text-muted"
      >
        Filters
      </h3>
      <div class="flex flex-wrap gap-1.5 mb-2">
        <label
          v-for="(m, k) in TYPE_META"
          :key="k"
          class="flex items-center gap-1 bg-bg-light border border-border-muted hover:border-highlight px-2 py-0.5 rounded-full cursor-pointer text-xs transition-colors"
        >
          <input
            v-model="types"
            type="checkbox"
            :value="k"
            class="w-auto accent-primary"
          />
          <i
            class="w-2.5 h-2.5 rounded-full inline-block shrink-0"
            :style="{ background: m.color }"
          ></i
          >{{ m.label }}
        </label>
      </div>
      <input
        v-model="q"
        placeholder="Search: call sign, name"
        class="w-full px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text placeholder:text-text-muted/60"
      />
      <div class="flex gap-2 mt-2">
        <select
          v-model="band"
          class="flex-1 min-w-0 px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text"
        >
          <option value="">All bands</option>
          <option v-for="b in BANDS" :key="b">{{ b }}</option>
        </select>
        <select
          v-model="mode"
          class="flex-1 min-w-0 px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text"
        >
          <option value="">All mode</option>
          <option v-for="m in MODES" :key="m.value" :value="m.value">
            {{ m.label }}
          </option>
        </select>
      </div>
      <h3
        class="mt-3.5 mb-2 text-[13px] font-bold uppercase tracking-[0.05em] text-text-muted"
      >
        Results ({{ items.length }})
      </h3>
      <ul class="list-none p-0 m-0 max-h-[50vh] overflow-y-auto">
        <li
          v-for="it in items"
          :key="it.id"
          class="py-[7px] px-1 border-b border-border-muted hover:bg-bg-light cursor-pointer rounded transition-colors"
          @click="selectedId = it.id"
        >
          <i
            class="w-2.5 h-2.5 rounded-full inline-block mr-1.5"
            :style="{ background: it.color }"
          ></i>
          <b class="text-text">{{ it.title }}</b>
          <div class="text-text-muted text-xs">
            {{ it.sub }}
          </div>
        </li>
      </ul>
    </aside>

    <section class="relative">
      <RadioMap
        :markers="markers"
        @select="selectedId = $event"
        @bounds="bbox = $event"
      />
      <div
        v-if="selPlace"
        class="bg-bg border border-border rounded-xl p-3 mt-3"
      >
        <b class="text-primary">{{ selPlace.callsign }}</b> {{ selPlace.name }}
        <div class="mt-1">
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs"
            >{{ TYPE_META[selPlace.type].label }}</span
          >
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs text-secondary"
            >{{ fmtFreq(selPlace.freqMhz) }}</span
          >
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs text-info"
            >{{ modeLabel(selPlace.mode) }}</span
          >
          <span
            v-if="selPlace.shiftMhz"
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs"
            >Shift: {{ selPlace.shiftMhz }} MHz</span
          >
          <span
            v-if="selPlace.tone"
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs"
            >{{ selPlace.tone }}</span
          >
          <span
            class="inline-block bg-bg-light border rounded-md px-1.5 my-0.5 mr-1 text-xs"
            :class="statusClass[selPlace.status]"
            >{{ statusLabel[selPlace.status] }}</span
          >
        </div>
        <div v-if="selPlace.note" class="text-text-muted text-xs mt-1">
          {{ selPlace.note }}
        </div>
        <div v-if="auth.user" class="flex gap-2 mt-2">
          <input
            v-model="reason"
            placeholder="What's the problem? (e.g., the frequency is different)"
            class="flex-1 min-w-0 px-[9px] py-[7px] border border-border focus:border-highlight focus:outline-none rounded-lg bg-bg-dark text-text placeholder:text-text-muted/60"
          />
          <button
            class="bg-bg-light text-text border border-border hover:border-highlight px-3.5 py-2 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            @click="report"
          >
            Report a Problem
          </button>
        </div>
        <div v-if="msg" class="text-info text-xs mt-1">
          {{ msg }}
        </div>
      </div>
      <div
        v-if="selCheckin"
        class="bg-bg border border-border rounded-xl p-3 mt-3"
      >
        <b class="text-secondary">{{
          selCheckin.user.callsign ?? selCheckin.user.username
        }}</b>
        <template v-if="selCheckin.user.callsign">{{
          selCheckin.user.username
        }}</template>
        <div class="mt-1">
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs text-secondary"
            >{{ fmtFreq(selCheckin.freqMhz) }}</span
          >
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs text-info"
            >{{ modeLabel(selCheckin.mode) }}</span
          >
          <span
            v-if="selCheckin.locationName"
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs"
            >{{ selCheckin.locationName }}</span
          >
          <span
            class="inline-block bg-bg-light border border-border-muted rounded-md px-1.5 my-0.5 mr-1 text-xs text-text-muted"
            >Until: {{ fmtTime(selCheckin.expiresAt) }}</span
          >
        </div>
        <div v-if="selCheckin.note" class="text-text-muted text-xs mt-1">
          {{ selCheckin.note }}
        </div>
      </div>
    </section>
  </div>
</template>
