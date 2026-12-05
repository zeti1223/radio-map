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
  <div class="two">
    <div>
      <div v-if="stats" class="card">
        <h2>Statistics</h2>
        <p class="mu">
          {{ stats.totalCheckins }} check-ins · {{ stats.totalMinutes }} minutes
          total
        </p>
        <h3>Bands</h3>
        <div v-for="b in stats.byBand" :key="b.key">
          <div class="mu">{{ b.key }} · {{ b.minutes }} minutes</div>
          <div
            class="bar"
            :style="{ width: (b.minutes / max) * 100 + '%' }"
          ></div>
        </div>
        <h3 style="margin-top: 12px">Most Common Frequencies</h3>
        <div v-for="f in stats.topFreqs" :key="f.key">
          {{ f.key }} MHz <span class="mu">· {{ f.minutes }} minutes</span>
        </div>
      </div>
      <div class="card" style="margin-top: 12px">
        <h2>Logs</h2>
        <ul class="list">
          <li v-for="c in rows" :key="c.id">
            <b>{{ fmtFreq(c.freqMhz) }}</b> {{ modeLabel(c.mode) }}
            <div class="mu">
              {{ fmtTime(c.startedAt) }} · {{ c.locationName ?? "—" }}
            </div>
          </li>
        </ul>
      </div>
    </div>
    <RadioMap :markers="markers" fit />
  </div>
</template>
