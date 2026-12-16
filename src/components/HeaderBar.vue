<!-- Top bar: app title, status counters and language switch. -->
<template>
  <header class="bar">
    <h1>{{ t.title }}</h1>
    <div class="counters">
      <StatusBadge v-for="s in statuses" :key="s" :status="s" :label="`${t[s]}: ${counts[s] || 0}`" />
      <span v-if="counts.background" class="bg">{{ t.background }}: {{ counts.background }}</span>
    </div>
    <button :title="t.resetHideHint" @click="$emit('reset-hide')">{{ t.resetHide }}</button>
    <select :value="language" @change="onLanguageChange">
      <option value="en">English</option>
      <option value="ja">日本語</option>
    </select>
  </header>
</template>
<script lang="ts">
import { defineComponent, type PropType } from "vue";
import StatusBadge from "./StatusBadge.vue";
import type { Language, Messages } from "../Locales.ts";

export default defineComponent({
  name: "HeaderBar",
  components: { StatusBadge },
  props: {
    t: { type: Object as PropType<Messages>, required: true },
    counts: { type: Object as PropType<Record<string, number>>, required: true },
    language: { type: String as PropType<Language>, required: true },
  },
  emits: ["change-language", "reset-hide"],
  data: () => ({ statuses: ["attention", "busy", "idle"] as const }),
  methods: {
    onLanguageChange(event: Event): void {
      this.$emit("change-language", (event.target as HTMLSelectElement).value as Language);
    },
  },
});
</script>
<style scoped>
.bar {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 12px 24px;
  border-bottom: 1px solid #2a2f3a;
  position: sticky;
  top: 0;
  background: #0f1218;
  z-index: 1;
}
h1 {
  margin: 0;
  font-size: 18px;
  flex: none;
}
.counters {
  display: flex;
  gap: 8px;
  flex: 1;
  flex-wrap: wrap;
}
.bg {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #93c5fd;
  background: #172554;
}
select,
button {
  cursor: pointer;
  background: #181c24;
  color: #e2e8f0;
  border: 1px solid #2a2f3a;
  border-radius: 6px;
  padding: 4px 8px;
}
</style>
