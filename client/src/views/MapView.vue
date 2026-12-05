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
  <div class="split">
    <aside class="card">
      <h3>Filters</h3>
      <div class="chips">
        <label v-for="(m, k) in TYPE_META" :key="k" class="chip">
          <input v-model="types" type="checkbox" :value="k" />
          <i class="dot" :style="{ background: m.color }"></i>{{ m.label }}
        </label>
      </div>
      <input v-model="q" placeholder="Search: call sign, name" />
      <div class="row" style="margin-top: 8px">
        <select v-model="band">
          <option value="">All bands</option>
          <option v-for="b in BANDS" :key="b">{{ b }}</option>
        </select>
        <select v-model="mode">
          <option value="">All mode</option>
          <option v-for="m in MODES" :key="m.value" :value="m.value">
            {{ m.label }}
          </option>
        </select>
      </div>
      <h3 style="margin-top: 14px">Results ({{ items.length }})</h3>
      <ul class="list">
        <li v-for="it in items" :key="it.id" @click="selectedId = it.id">
          <i class="dot" :style="{ background: it.color }"></i>
          <b>{{ it.title }}</b>
          <div class="mu">{{ it.sub }}</div>
        </li>
      </ul>
    </aside>

    <section class="mapcol">
      <RadioMap
        :markers="markers"
        @select="selectedId = $event"
        @bounds="bbox = $event"
      />
      <div v-if="selPlace" class="card detail">
        <b>{{ selPlace.callsign }}</b> {{ selPlace.name }}
        <div>
          <span class="tag">{{ TYPE_META[selPlace.type].label }}</span>
          <span class="tag">{{ fmtFreq(selPlace.freqMhz) }}</span>
          <span class="tag">{{ modeLabel(selPlace.mode) }}</span>
          <span v-if="selPlace.shiftMhz" class="tag"
            >Shift: {{ selPlace.shiftMhz }} MHz</span
          >
          <span v-if="selPlace.tone" class="tag">{{ selPlace.tone }}</span>
          <span class="tag">{{ statusLabel[selPlace.status] }}</span>
        </div>
        <div v-if="selPlace.note" class="mu">{{ selPlace.note }}</div>
        <div v-if="auth.user" class="row" style="margin-top: 8px">
          <input
            v-model="reason"
            placeholder="What's the problem? (e.g., the frequency is different)"
          />
          <button
            class="btn ghost"
            style="flex: 0; margin: 0; white-space: nowrap"
            @click="report"
          >
            Report a Problem
          </button>
        </div>
        <div v-if="msg" class="mu">{{ msg }}</div>
      </div>
      <div v-if="selCheckin" class="card detail">
        <b>{{ selCheckin.user.callsign ?? selCheckin.user.username }}</b>
        <template v-if="selCheckin.user.callsign">{{
          selCheckin.user.username
        }}</template>
        <div>
          <span class="tag">{{ fmtFreq(selCheckin.freqMhz) }}</span>
          <span class="tag">{{ modeLabel(selCheckin.mode) }}</span>
          <span v-if="selCheckin.locationName" class="tag">{{
            selCheckin.locationName
          }}</span>
          <span class="tag">Until: {{ fmtTime(selCheckin.expiresAt) }}</span>
        </div>
        <div v-if="selCheckin.note" class="mu">{{ selCheckin.note }}</div>
      </div>
    </section>
  </div>
</template>
