<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { api } from "../api";
import { useAuth } from "../stores/auth";
import type { Equipment } from "../types";

const auth = useAuth();
const form = reactive({ username: "", bio: "" });
const equipment = ref<Equipment[]>([]);
const eq = reactive({ kind: "RADIO", name: "" });
const msg = ref("");

const kindLabel = { RADIO: "Rádió", ANTENNA: "Antenna", OTHER: "Egyéb" };

async function load() {
  const me = await api<{
    username: string;
    bio: string | null;
    equipment: Equipment[];
  }>("/me");
  form.username = me.username;
  form.bio = me.bio ?? "";
  equipment.value = me.equipment;
}
onMounted(load);

async function save() {
  const u = await api<typeof auth.user>("/me", {
    method: "PATCH",
    body: { username: form.username, bio: form.bio },
  });
  auth.user = u;
  msg.value = "Mentve.";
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
  <div class="two">
    <form class="card" @submit.prevent="save">
      <h2>{{ auth.user?.callsign }}</h2>
      <label class="f">Név</label>
      <input v-model="form.username" required />
      <label class="f">Bemutatkozás</label>
      <textarea v-model="form.bio" rows="4" maxlength="500"></textarea>
      <button class="btn" type="submit">Mentés</button>
      <div v-if="msg" class="ok">{{ msg }}</div>
    </form>
    <div class="card">
      <h2>Felszerelés</h2>
      <ul class="list">
        <li v-for="e in equipment" :key="e.id" style="cursor: default">
          <span class="tag">{{ kindLabel[e.kind] }}</span> {{ e.name }}
          <a href="#" style="float: right" @click.prevent="delEq(e.id)"
            >Törlés</a
          >
        </li>
      </ul>
      <div class="row" style="margin-top: 8px">
        <select v-model="eq.kind" style="max-width: 110px">
          <option v-for="(l, k) in kindLabel" :key="k" :value="k">
            {{ l }}
          </option>
        </select>
        <input
          v-model="eq.name"
          placeholder="pl. Yaesu FT-818"
          @keyup.enter="addEq"
        />
        <button class="btn ghost" style="flex: 0; margin: 0" @click="addEq">
          Hozzáad
        </button>
      </div>
    </div>
  </div>
</template>
