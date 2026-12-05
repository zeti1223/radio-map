<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import RadioMap from "../components/RadioMap.vue";
import { api } from "../api";
import { MODES, TYPE_META, fmtFreq, fmtTime, modeLabel } from "../types";
import type { MapMarker, MyCheckin } from "../types";

const pos = ref({ lat: 47.4979, lon: 19.0402 });
const f = reactive({
  freqMhz: 145.5,
  mode: "FM",
  durationMin: 60,
  locationName: "Budapest",
  note: "",
});
const active = ref<MyCheckin | null>(null);
const msg = ref("");
const err = ref("");

async function loadActive() {
  const rows = await api<MyCheckin[]>("/me/checkins");
  active.value =
    rows.find((c) => !c.endedAt && new Date(c.expiresAt) > new Date()) ?? null;
}
onMounted(loadActive);

const markers = computed<MapMarker[]>(() =>
  active.value
    ? [
        {
          id: "me",
          lat: active.value.lat,
          lon: active.value.lon,
          color: TYPE_META.USER.color,
          label: "Active check-in",
        },
      ]
    : [],
);

async function submit() {
  err.value = msg.value = "";
  try {
    await api("/checkins", {
      method: "POST",
      body: {
        freqMhz: Number(f.freqMhz),
        mode: f.mode,
        durationMin: Number(f.durationMin),
        lat: pos.value.lat,
        lon: pos.value.lon,
        locationName: f.locationName || undefined,
        note: f.note || undefined,
      },
    });
    msg.value = "You logged in, you'll appear on the map.";
    await loadActive();
  } catch (e) {
    err.value = (e as Error).message;
  }
}

async function end() {
  await api("/checkins/end", { method: "POST" });
  await loadActive();
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 items-start">
    <form
      class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3"
      @submit.prevent="submit"
    >
      <h2 class="m-0 mb-2 text-lg font-bold">Check-in</h2>
      <div
        v-if="active"
        class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3 mb-2"
      >
        <b>Active:</b> {{ fmtFreq(active.freqMhz) }} ·
        {{ modeLabel(active.mode) }}
        <div class="text-muted dark:text-muted-dark text-xs">
          Until: {{ fmtTime(active.expiresAt) }}
        </div>
        <button
          class="bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark border border-line dark:border-line-dark px-3.5 py-2 rounded-lg cursor-pointer mt-2.5"
          type="button"
          @click="end"
        >
          End
        </button>
      </div>
      <div class="flex gap-2">
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Frequency (MHz)</label
          ><input
            v-model="f.freqMhz"
            type="number"
            step="0.0001"
            required
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Mode</label
          >
          <select
            v-model="f.mode"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          >
            <option v-for="m in MODES" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </div>
      </div>
      <div class="flex gap-2">
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Duration (minutes)</label
          ><input
            v-model="f.durationMin"
            type="number"
            min="5"
            max="720"
            required
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Name of Location</label
          ><input
            v-model="f.locationName"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
      </div>
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Note</label
      >
      <input
        v-model="f.note"
        maxlength="300"
        placeholder="e.g., CQ call"
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <p class="text-muted dark:text-muted-dark text-xs mt-2">
        Click on the map to go to the location ({{ pos.lat.toFixed(3) }},
        {{ pos.lon.toFixed(3) }}). We'll round the distance to ~100 m.
      </p>
      <button
        class="bg-accent dark:bg-accent-dark text-white border-0 px-3.5 py-2 rounded-lg cursor-pointer mt-2.5"
        type="submit"
      >
        Login
      </button>
      <div v-if="msg" class="text-success mt-2">{{ msg }}</div>
      <div v-if="err" class="text-danger mt-2">{{ err }}</div>
    </form>
    <RadioMap :markers="markers" pickable :picked="pos" @pick="pos = $event" />
  </div>
</template>
