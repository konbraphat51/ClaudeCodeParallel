<!-- Dashboard root: polls the server and renders one card per live Claude Code session. -->
<template>
  <HeaderBar :t="t" :counts="counts" :language="language" @change-language="setLanguage" />
  <p v-if="isOffline" class="notice">{{ t.offline }}</p>
  <p v-else-if="!sessions.length" class="notice">{{ t.empty }}</p>
  <main class="grid">
    <SessionCard v-for="s in sortedSessions" :key="s.sessionId" :session="s" :t="t" :now="now" @open="openWindow" />
  </main>
</template>
<script>
import HeaderBar from "./components/HeaderBar.vue";
import SessionCard from "./components/SessionCard.vue";
import { fetchSessions, requestOpen } from "./ApiClient.js";
import { messages, detectLanguage } from "./Locales.js";

const POLL_MS = 2000;
const STATUS_ORDER = { attention: 0, busy: 1, idle: 2 };

export default {
  name: "App",
  components: { HeaderBar, SessionCard },
  data: () => ({ sessions: [], now: Date.now(), isOffline: false, language: detectLanguage(), timer: null }),
  computed: {
    t() {
      return messages[this.language];
    },
    sortedSessions() {
      return [...this.sessions].sort((a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || Boolean(b.backgroundTasks) - Boolean(a.backgroundTasks) || a.name.localeCompare(b.name));
    },
    counts() {
      const counts = {};
      for (const s of this.sessions) {
        counts[s.status] = (counts[s.status] || 0) + 1;
        if (s.backgroundTasks) counts.background = (counts.background || 0) + 1;
      }
      return counts;
    },
  },
  mounted() {
    this.refresh();
    this.timer = setInterval(this.refresh, POLL_MS);
  },
  unmounted() {
    clearInterval(this.timer);
  },
  methods: {
    async refresh() {
      try {
        const data = await fetchSessions();
        this.sessions = data.sessions;
        this.isOffline = false;
      } catch {
        this.isOffline = true;
      }
      this.now = Date.now();
    },
    setLanguage(language) {
      this.language = language;
      localStorage.setItem("language", language);
      document.documentElement.lang = language;
    },
    openWindow(sessionId) {
      requestOpen(sessionId);
    },
  },
};
</script>
<style>
body {
  margin: 0;
  background: #0f1218;
  color: #e2e8f0;
  font-family: system-ui, "Segoe UI", sans-serif;
}
</style>
<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 16px;
  padding: 20px 24px;
}
.notice {
  text-align: center;
  color: #64748b;
  margin-top: 40px;
}
</style>
