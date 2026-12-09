<!-- Colored pill showing a session status. -->
<template>
  <span class="badge" :class="status"> <span class="dot"></span>{{ label }} </span>
</template>
<script lang="ts">
import { defineComponent } from "vue";

export default defineComponent({
  name: "StatusBadge",
  props: { status: { type: String, required: true }, label: { type: String, required: true } },
});
</script>
<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: #2a2f3a;
  color: #aab;
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
}
.busy {
  color: #4ade80;
  background: #14301f;
}
.busy .dot {
  animation: pulse 1.2s infinite;
}
.attention {
  color: #fbbf24;
  background: #3a2d10;
}
.attention .dot {
  animation: pulse 0.7s infinite;
}
.idle {
  color: #94a3b8;
}
@keyframes pulse {
  50% {
    opacity: 0.25;
  }
}
</style>
