import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import { router } from "./router";
import { useAuth } from "./stores/auth";
import "./style.css";

const app = createApp(App);
app.use(createPinia());

// Before the router starts running, we load the logged-in user
useAuth()
  .loadMe()
  .finally(() => {
    app.use(router);
    app.mount("#app");
  });
