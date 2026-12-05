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
  <div class="two">
    <form class="card" @submit.prevent="submit">
      <h2>Check-in</h2>
      <div v-if="active" class="card" style="margin-bottom: 8px">
        <b>Active:</b> {{ fmtFreq(active.freqMhz) }} ·
        {{ modeLabel(active.mode) }}
        <div class="mu">Until: {{ fmtTime(active.expiresAt) }}</div>
        <button class="btn ghost" type="button" @click="end">End</button>
      </div>
      <div class="row">
        <div>
          <label class="f">Frequency (MHz)</label
          ><input v-model="f.freqMhz" type="number" step="0.0001" required />
        </div>
        <div>
          <label class="f">Mode</label>
          <select v-model="f.mode">
            <option v-for="m in MODES" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </div>
      </div>
      <div class="row">
        <div>
          <label class="f">Duration (minutes)</label
          ><input
            v-model="f.durationMin"
            type="number"
            min="5"
            max="720"
            required
          />
        </div>
        <div>
          <label class="f">Name of Location</label
          ><input v-model="f.locationName" />
        </div>
      </div>
      <label class="f">Note</label>
      <input v-model="f.note" maxlength="300" placeholder="e.g., CQ call" />
      <p class="mu">
        Click on the map to go to the location ({{ pos.lat.toFixed(3) }},
        {{ pos.lon.toFixed(3) }}). We'll round the distance to ~100 m.
      </p>
      <button class="btn" type="submit">Login</button>
      <div v-if="msg" class="ok">{{ msg }}</div>
      <div v-if="err" class="err">{{ err }}</div>
    </form>
    <RadioMap :markers="markers" pickable :picked="pos" @pick="pos = $event" />
  </div>
</template>
