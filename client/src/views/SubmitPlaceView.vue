<script setup lang="ts">
import { reactive, ref } from "vue";
import RadioMap from "../components/RadioMap.vue";
import { api } from "../api";
import { MODES } from "../types";

const pos = ref<{ lat: number; lon: number } | null>(null);
const f = reactive({
  type: "REPEATER",
  name: "",
  callsign: "",
  freqMhz: "",
  shiftMhz: "",
  mode: "FM",
  tone: "",
  note: "",
});
const msg = ref("");
const err = ref("");

async function submit() {
  err.value = msg.value = "";
  if (!pos.value) {
    err.value = "Select the location on the map.";
    return;
  }
  try {
    await api("/places", {
      method: "POST",
      body: {
        type: f.type,
        name: f.name,
        mode: f.mode,
        lat: pos.value.lat,
        lon: pos.value.lon,
        callsign: f.callsign || undefined,
        tone: f.tone || undefined,
        note: f.note || undefined,
        freqMhz: f.freqMhz ? Number(f.freqMhz) : undefined,
        shiftMhz: f.shiftMhz ? Number(f.shiftMhz) : undefined,
      },
    });
    msg.value = "Submitted! It will become official after review.";
    f.name = f.callsign = f.freqMhz = f.shiftMhz = f.tone = f.note = "";
    pos.value = null;
  } catch (e) {
    err.value = (e as Error).message;
  }
}
</script>

<template>
  <div class="two">
    <form class="card" @submit.prevent="submit">
      <h2>Submit a New Location</h2>
      <div class="row">
        <div>
          <label class="f">Type</label>
          <select v-model="f.type">
            <option value="REPEATER">Repeater</option>
            <option value="PARROT">Parrot</option>
            <option value="SDR">SDR-receiver</option>
            <option value="STATION">Station</option>
          </select>
        </div>
        <div>
          <label class="f">Call sign</label><input v-model="f.callsign" />
        </div>
      </div>
      <label class="f">Name</label>
      <input v-model="f.name" required />
      <div class="row">
        <div>
          <label class="f">Frequency (MHz)</label
          ><input v-model="f.freqMhz" type="number" step="0.0001" />
        </div>
        <div>
          <label class="f">Shift (MHz)</label
          ><input v-model="f.shiftMhz" type="number" step="0.001" />
        </div>
      </div>
      <div class="row">
        <div>
          <label class="f">Mode</label>
          <select v-model="f.mode">
            <option v-for="m in MODES" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </div>
        <div>
          <label class="f">CTCSS / DCS</label
          ><input v-model="f.tone" placeholder="88.5 Hz" />
        </div>
      </div>
      <label class="f">Note</label>
      <input v-model="f.note" />
      <p class="mu">
        Location:
        {{
          pos
            ? pos.lat.toFixed(4) + ", " + pos.lon.toFixed(4)
            : "click on the map"
        }}
      </p>
      <button class="btn" type="submit">Send</button>
      <div v-if="msg" class="ok">{{ msg }}</div>
      <div v-if="err" class="err">{{ err }}</div>
    </form>
    <RadioMap :markers="[]" pickable :picked="pos" @pick="pos = $event" />
  </div>
</template>
