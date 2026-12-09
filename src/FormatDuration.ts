// Formats elapsed milliseconds as a short relative time string.
/** @param {number} ms elapsed milliseconds @param {object} t locale messages */
export function formatElapsed(ms, t) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  if (seconds < 5) return t.justNow;
  if (seconds < 60) return `${seconds}${t.sec} ${t.ago}`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}${t.min} ${t.ago}`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}${t.hour} ${t.ago}`;
  return `${Math.floor(hours / 24)}${t.day} ${t.ago}`;
}
