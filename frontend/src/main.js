// SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
//
// SPDX-License-Identifier: MIT

import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router.js";
import "./theme.js";
import "./style.css";

// When this is false, the build drops the line and updates.js with it
if (import.meta.env.UPDATER) import("./updates.js").then(({ startUpdates }) => startUpdates(router));

createApp(App).use(router).mount("#app");
