<!-- Dashboard root: polls the server and renders one card per live Claude Code session. -->
<template>
  <HeaderBar :t="t" :counts="counts" :language="language" @change-language="setLanguage" @reset-hide="resetHide" />
  <p v-if="isOffline" class="notice">{{ t.offline }}</p>
  <p v-else-if="!sessions.length" class="notice">{{ t.empty }}</p>
  <main class="grid">
    <SessionCard v-for="s in sortedSessions" :key="s.sessionId" :session="s" :t="t" :now="now" @open="openWindow" @hide="hideCard" />
  </main>
</template>
<script lang="ts">
import { defineComponent } from "vue";
import HeaderBar from "./components/HeaderBar.vue";
import SessionCard from "./components/SessionCard.vue";
import { fetchSessions, requestHide, requestOpen, requestResetHidden } from "./ApiClient.ts";
import { messages, detectLanguage, type Language, type Messages } from "./Locales.ts";
import type { SessionInfo } from "../Shared/Types.ts";

const POLL_MS = 2000;
const STATUS_ORDER: Record<string, number> = { attention: 0, busy: 1, idle: 2 };

export default defineComponent({
  name: "App",
  components: { HeaderBar, SessionCard },
  data: () => ({ sessions: [] as SessionInfo[], now: Date.now(), isOffline: false, language: detectLanguage(), timer: undefined as ReturnType<typeof setInterval> | undefined }),
  computed: {
    t(): Messages {
      return messages[this.language];
    },
    sortedSessions(): SessionInfo[] {
      return [...this.sessions].sort((a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || Number(Boolean(b.backgroundTasks)) - Number(Boolean(a.backgroundTasks)) || a.name.localeCompare(b.name));
    },
    counts(): Record<string, number> {
      const counts: Record<string, number> = {};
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
    async refresh(): Promise<void> {
      try {
        const data = await fetchSessions();
        this.sessions = data.sessions;
        this.isOffline = false;
      } catch {
        this.isOffline = true;
      }
      this.now = Date.now();
    },
    setLanguage(language: Language): void {
      this.language = language;
      localStorage.setItem("language", language);
      document.documentElement.lang = language;
    },
    async hideCard(sessionId: string): Promise<void> {
      await requestHide(sessionId);
      this.sessions = this.sessions.filter((s) => s.sessionId !== sessionId);
    },
    async resetHide(): Promise<void> {
      await requestResetHidden();
      await this.refresh();
    },
    openWindow(sessionId: string): void {
      requestOpen(sessionId);
    },
  },
});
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
