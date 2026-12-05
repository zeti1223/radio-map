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
          label: "Aktív check-in",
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
    msg.value = "Bejelentkeztél, megjelensz a térképen.";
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
        <b>Aktív:</b> {{ fmtFreq(active.freqMhz) }} ·
        {{ modeLabel(active.mode) }}
        <div class="mu">Eddig: {{ fmtTime(active.expiresAt) }}</div>
        <button class="btn ghost" type="button" @click="end">Befejezés</button>
      </div>
      <div class="row">
        <div>
          <label class="f">Frekvencia (MHz)</label
          ><input v-model="f.freqMhz" type="number" step="0.0001" required />
        </div>
        <div>
          <label class="f">Üzemmód</label>
          <select v-model="f.mode">
            <option v-for="m in MODES" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </div>
      </div>
      <div class="row">
        <div>
          <label class="f">Időtartam (perc)</label
          ><input
            v-model="f.durationMin"
            type="number"
            min="5"
            max="720"
            required
          />
        </div>
        <div>
          <label class="f">Helyszín neve</label
          ><input v-model="f.locationName" />
        </div>
      </div>
      <label class="f">Megjegyzés</label>
      <input v-model="f.note" maxlength="300" placeholder="pl. CQ hívás" />
      <p class="mu">
        Kattints a térképre a helyszínhez ({{ pos.lat.toFixed(3) }},
        {{ pos.lon.toFixed(3) }}). A helyet ~100 m-re kerekítjük.
      </p>
      <button class="btn" type="submit">Bejelentkezés</button>
      <div v-if="msg" class="ok">{{ msg }}</div>
      <div v-if="err" class="err">{{ err }}</div>
    </form>
    <RadioMap :markers="markers" pickable :picked="pos" @pick="pos = $event" />
  </div>
</template>
