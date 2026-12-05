import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { router } from "./router";
import { useAuth } from "./stores/auth";
import "./style.css";

const app = createApp(App);
app.use(createPinia());

// Mielőtt a router dolgozik, betöltjük a belépett felhasználót
useAuth()
  .loadMe()
  .finally(() => {
    app.use(router);
    app.mount("#app");
  });
