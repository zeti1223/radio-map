<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { MapMarker } from "../types";

const props = defineProps<{
  markers: MapMarker[];
  pickable?: boolean;
  picked?: { lat: number; lon: number } | null;
  fit?: boolean;
}>();
const emit = defineEmits<{
  select: [id: string];
  pick: [pos: { lat: number; lon: number }];
  bounds: [bbox: string];
}>();

const el = ref<HTMLDivElement>();
// We intentionally do not place Leaflet instances in Vue's reactive state
let map: L.Map;
let layer: L.LayerGroup;
let pickMarker: L.CircleMarker | null = null;

function render() {
  layer.clearLayers();
  for (const m of props.markers) {
    const c = L.circleMarker([m.lat, m.lon], {
      radius: 8,
      color: "oklch(0.96 0.04 223)",
      weight: 2,
      fillColor: m.color,
      fillOpacity: 1,
    });
    if (m.label) c.bindTooltip(m.label);
    c.on("click", () => emit("select", m.id));
    c.addTo(layer);
  }
  if (props.fit && props.markers.length) {
    const b = L.latLngBounds(
      props.markers.map((m) => [m.lat, m.lon] as [number, number]),
    );
    map.fitBounds(b.pad(0.2), { maxZoom: 12 });
  }
}

function renderPick() {
  if (pickMarker) {
    pickMarker.remove();
    pickMarker = null;
  }
  if (props.picked) {
    pickMarker = L.circleMarker([props.picked.lat, props.picked.lon], {
      radius: 11,
      color: "oklch(0.76 0.1 43)",
      weight: 3,
      fillOpacity: 0.15,
    }).addTo(map);
  }
}

function emitBounds() {
  const b = map.getBounds();
  emit(
    "bounds",
    [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]
      .map((n) => n.toFixed(4))
      .join(","),
  );
}

onMounted(() => {
  map = L.map(el.value!).setView([47.1, 19.5], 7);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  map.on("moveend", emitBounds);
  map.on("click", (e: L.LeafletMouseEvent) => {
    if (props.pickable) emit("pick", { lat: e.latlng.lat, lon: e.latlng.lng });
  });
  render();
  renderPick();
  emitBounds();
});

watch(() => props.markers, render);
watch(() => props.picked, renderPick);
onBeforeUnmount(() => map?.remove());
</script>

<template>
  <div
    ref="el"
    class="h-[70vh] min-h-[360px] rounded-xl overflow-hidden border border-border"
  ></div>
</template>
