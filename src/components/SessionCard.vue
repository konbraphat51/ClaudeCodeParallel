<!-- One card summarizing a single Claude Code session. -->
<template>
  <article class="card" :class="[session.status, { hasBackground: session.backgroundTasks }]">
    <header>
      <div class="names">
        <h2>{{ session.projectName }}</h2>
        <div class="title">{{ session.title || session.name }}</div>
      </div>
      <StatusBadge :status="session.status" :label="statusLabel" />
    </header>
    <div class="meta">
      <span :title="session.cwd">{{ session.cwd }}</span>
      <span>{{ elapsed }}</span>
    </div>
    <div v-if="session.backgroundTasks" class="background"><span class="spinner"></span>{{ t.backgroundRunning.replace("{n}", String(session.backgroundTasks)) }}</div>
    <section v-if="session.status !== 'idle' && session.pendingTool">
      <h3>{{ t.currentTool }}</h3>
      <p class="mono">{{ session.pendingTool }}</p>
    </section>
    <section v-if="session.lastPrompt">
      <h3>{{ t.lastPrompt }}</h3>
      <p>{{ session.lastPrompt }}</p>
    </section>
    <section v-if="session.lastText">
      <h3>{{ t.lastReply }}</h3>
      <p>{{ session.lastText }}</p>
    </section>
    <div class="actions">
      <button @click="$emit('open', session.sessionId)">{{ t.open }}</button>
      <button class="secondary" :title="t.hideHint" @click="$emit('hide', session.sessionId)">{{ t.hide }}</button>
    </div>
  </article>
</template>
<script lang="ts">
import { defineComponent, type PropType } from "vue";
import StatusBadge from "./StatusBadge.vue";
import { formatElapsed } from "../FormatDuration.ts";
import type { Messages } from "../Locales.ts";
import type { SessionInfo } from "../../Shared/Types.ts";

export default defineComponent({
  name: "SessionCard",
  components: { StatusBadge },
  props: {
    session: { type: Object as PropType<SessionInfo>, required: true },
    t: { type: Object as PropType<Messages>, required: true },
    now: { type: Number, required: true },
  },
  emits: ["open", "hide"],
  computed: {
    statusLabel(): string {
      return (this.t as Record<string, string>)[this.session.status] || this.session.status;
    },
    elapsed(): string {
      return `${this.t.since} ${formatElapsed(this.now - this.session.statusUpdatedAt, this.t)}`.trim();
    },
  },
});
</script>
<style scoped>
.card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border-radius: 12px;
  background: #181c24;
  border: 1px solid #2a2f3a;
  border-left: 4px solid #475569;
}
.card.hasBackground {
  border-color: #3b82f6aa;
}
.card.busy {
  border-left-color: #4ade80;
}
.background {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 8px;
  background: #172554;
  color: #93c5fd;
  font-size: 13px;
  font-weight: 600;
}
.spinner {
  width: 12px;
  height: 12px;
  border: 2px solid #93c5fd55;
  border-top-color: #93c5fd;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.card.attention {
  border-left-color: #fbbf24;
  box-shadow: 0 0 0 1px #fbbf2455;
}
header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
h2 {
  margin: 0;
  font-size: 18px;
}
.title {
  color: #94a3b8;
  font-size: 13px;
  margin-top: 2px;
}
.meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  color: #64748b;
}
.meta span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
h3 {
  margin: 0 0 2px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #64748b;
}
p {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.mono {
  font-family: ui-monospace, Consolas, monospace;
  color: #fbbf24;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
}
button {
  background: #2a2f3a;
  color: #e2e8f0;
  border: 0;
  border-radius: 6px;
  padding: 6px 12px;
  cursor: pointer;
}
button.secondary {
  background: transparent;
  color: #94a3b8;
}
button:hover {
  background: #3a4150;
}
</style>
