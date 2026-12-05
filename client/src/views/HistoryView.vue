<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import RadioMap from "../components/RadioMap.vue";
import { api } from "../api";
import { TYPE_META, fmtFreq, fmtTime, modeLabel } from "../types";
import type { MapMarker, MyCheckin } from "../types";

interface Stats {
  totalCheckins: number;
  totalMinutes: number;
  byBand: { key: string; minutes: number }[];
  topFreqs: { key: string; minutes: number }[];
}

const rows = ref<MyCheckin[]>([]);
const stats = ref<Stats | null>(null);

onMounted(async () => {
  [rows.value, stats.value] = await Promise.all([
    api<MyCheckin[]>("/me/checkins"),
    api<Stats>("/me/stats"),
  ]);
});

const markers = computed<MapMarker[]>(() =>
  rows.value.map((c) => ({
    id: String(c.id),
    lat: c.lat,
    lon: c.lon,
    color: TYPE_META.USER.color,
    label: fmtFreq(c.freqMhz),
  })),
);
const max = computed(() =>
  Math.max(1, ...(stats.value?.byBand.map((b) => b.minutes) ?? [1])),
);
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 items-start">
    <div>
      <div
        v-if="stats"
        class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3"
      >
        <h2 class="m-0 mb-2 text-lg font-bold">Statistics</h2>
        <p class="text-muted dark:text-muted-dark text-xs mb-2">
          {{ stats.totalCheckins }} check-ins · {{ stats.totalMinutes }} minutes
          total
        </p>
        <h3
          class="m-0 mb-2 text-[13px] font-bold uppercase tracking-[0.05em] text-muted dark:text-muted-dark"
        >
          Bands
        </h3>
        <div v-for="b in stats.byBand" :key="b.key">
          <div class="text-muted dark:text-muted-dark text-xs">
            {{ b.key }} · {{ b.minutes }} minutes
          </div>
          <div
            class="h-2 bg-accent dark:bg-accent-dark rounded"
            :style="{ width: (b.minutes / max) * 100 + '%' }"
          ></div>
        </div>
        <h3
          class="mt-3 mb-2 text-[13px] font-bold uppercase tracking-[0.05em] text-muted dark:text-muted-dark"
        >
          Most Common Frequencies
        </h3>
        <div v-for="f in stats.topFreqs" :key="f.key">
          {{ f.key }} MHz
          <span class="text-muted dark:text-muted-dark text-xs"
            >· {{ f.minutes }} minutes</span
          >
        </div>
      </div>
      <div
        class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3 mt-3"
      >
        <h2 class="m-0 mb-2 text-lg font-bold">Logs</h2>
        <ul class="list-none p-0 m-0 max-h-[50vh] overflow-y-auto">
          <li
            v-for="c in rows"
            :key="c.id"
            class="py-[7px] border-b border-line dark:border-line-dark"
          >
            <b>{{ fmtFreq(c.freqMhz) }}</b> {{ modeLabel(c.mode) }}
            <div class="text-muted dark:text-muted-dark text-xs">
              {{ fmtTime(c.startedAt) }} · {{ c.locationName ?? "—" }}
            </div>
          </li>
        </ul>
      </div>
    </div>
    <RadioMap :markers="markers" fit />
  </div>
</template>
