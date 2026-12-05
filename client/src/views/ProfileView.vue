<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { api } from "../api";
import { useAuth } from "../stores/auth";
import type { Equipment } from "../types";

const auth = useAuth();
const form = reactive({ username: "", callsign: "", bio: "" });
const equipment = ref<Equipment[]>([]);
const eq = reactive({ kind: "RADIO", name: "" });
const msg = ref("");

const kindLabel = { RADIO: "Radio", ANTENNA: "Antenna", OTHER: "Other" };

async function load() {
  const me = await api<{
    username: string;
    callsign: string | null;
    bio: string | null;
    equipment: Equipment[];
  }>("/me");
  form.username = me.username;
  form.callsign = me.callsign ?? "";
  form.bio = me.bio ?? "";
  equipment.value = me.equipment;
}
onMounted(load);

async function save() {
  try {
    const u = await api<typeof auth.user>("/me", {
      method: "PATCH",
      body: { username: form.username, callsign: form.callsign, bio: form.bio },
    });
    auth.user = u;
    msg.value = "Saved.";
  } catch (e) {
    msg.value = (e as Error).message;
  }
}

async function addEq() {
  if (!eq.name.trim()) return;
  await api("/me/equipment", {
    method: "POST",
    body: { kind: eq.kind, name: eq.name },
  });
  eq.name = "";
  await load();
}

async function delEq(id: number) {
  await api("/me/equipment/" + id, { method: "DELETE" });
  await load();
}
</script>

<template>
  <div class="grid grid-cols-1 md:grid-cols-[340px_1fr] gap-3 items-start">
    <form
      class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3"
      @submit.prevent="save"
    >
      <h2 class="m-0 mb-2 text-lg font-bold">
        {{ auth.user?.callsign || auth.user?.username }}
      </h2>
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Name</label
      >
      <input
        v-model="form.username"
        required
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Call sign (optional)</label
      >
      <input
        v-model="form.callsign"
        placeholder="HA5ABC"
        maxlength="12"
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      />
      <label class="block text-xs text-muted dark:text-muted-dark mt-2 mb-0.5"
        >Introduction</label
      >
      <textarea
        v-model="form.bio"
        rows="4"
        maxlength="500"
        class="w-full px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
      ></textarea>
      <button
        class="bg-accent dark:bg-accent-dark text-white border-0 px-3.5 py-2 rounded-lg cursor-pointer mt-2.5"
        type="submit"
      >
        Save
      </button>
      <div v-if="msg" class="text-success mt-2">{{ msg }}</div>
    </form>
    <div
      class="bg-surface dark:bg-surface-dark border border-line dark:border-line-dark rounded-xl p-3"
    >
      <h2 class="m-0 mb-2 text-lg font-bold">Equipment</h2>
      <ul class="list-none p-0 m-0 max-h-[50vh] overflow-y-auto">
        <li
          v-for="e in equipment"
          :key="e.id"
          class="py-[7px] border-b border-line dark:border-line-dark flex items-center justify-between gap-2"
        >
          <span>
            <span
              class="inline-block bg-bg dark:bg-bg-dark border border-line dark:border-line-dark rounded-md px-1.5 my-0.5 mr-1 text-xs"
              >{{ kindLabel[e.kind] }}</span
            >
            {{ e.name }}
          </span>
          <a href="#" @click.prevent="delEq(e.id)">Delete</a>
        </li>
      </ul>
      <div class="flex gap-2 mt-2">
        <select
          v-model="eq.kind"
          class="max-w-[110px] px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
        >
          <option v-for="(l, k) in kindLabel" :key="k" :value="k">
            {{ l }}
          </option>
        </select>
        <input
          v-model="eq.name"
          placeholder="pl. Yaesu FT-818"
          class="flex-1 min-w-0 px-[9px] py-[7px] border border-line dark:border-line-dark rounded-lg bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark"
          @keyup.enter="addEq"
        />
        <button
          class="bg-bg dark:bg-bg-dark text-ink dark:text-ink-dark border border-line dark:border-line-dark px-3.5 py-2 rounded-lg cursor-pointer shrink-0"
          @click="addEq"
        >
          Add
        </button>
      </div>
    </div>
  </div>
</template>
