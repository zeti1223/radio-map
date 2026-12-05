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
  <div class="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 items-start">
    <form
      class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3"
      @submit.prevent="submit"
    >
      <h2 class="m-0 mb-2 text-lg font-bold">Submit a New Location</h2>
      <div class="flex gap-2">
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Type</label
          >
          <select
            v-model="f.type"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          >
            <option value="REPEATER">Repeater</option>
            <option value="PARROT">Parrot</option>
            <option value="SDR">SDR-receiver</option>
            <option value="STATION">Station</option>
          </select>
        </div>
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Call sign</label
          ><input
            v-model="f.callsign"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
      </div>
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Name</label
      >
      <input
        v-model="f.name"
        required
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <div class="flex gap-2">
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Frequency (MHz)</label
          ><input
            v-model="f.freqMhz"
            type="number"
            step="0.0001"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >Shift (MHz)</label
          ><input
            v-model="f.shiftMhz"
            type="number"
            step="0.001"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
      </div>
      <div class="flex gap-2">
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
        <div class="flex-1 min-w-0">
          <label
            class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
            >CTCSS / DCS</label
          ><input
            v-model="f.tone"
            placeholder="88.5 Hz"
            class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          />
        </div>
      </div>
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Note</label
      >
      <input
        v-model="f.note"
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <p class="text-muted dark:text-muted-dark text-xs mt-2">
        Location:
        {{
          pos
            ? pos.lat.toFixed(4) + ", " + pos.lon.toFixed(4)
            : "click on the map"
        }}
      </p>
      <button
        class="bg-accent dark:bg-accent-dark text-white border-0 px-3.5 py-2 rounded-lg cursor-pointer mt-2.5"
        type="submit"
      >
        Send
      </button>
      <div v-if="msg" class="text-success mt-2">{{ msg }}</div>
      <div v-if="err" class="text-danger mt-2">{{ err }}</div>
    </form>
    <RadioMap :markers="[]" pickable :picked="pos" @pick="pos = $event" />
  </div>
</template>
