// Hardware reports are coarse and sometimes deliberately capped. A narrow
// viewport or missing RAM reading alone tells us nothing about GPU speed.
export function preferLite({
  deviceMemory,
  hardwareConcurrency: cores,
}: {
  deviceMemory?: number;
  hardwareConcurrency?: number;
}) {
  if (deviceMemory && deviceMemory <= 2) return true;
  if (!cores) return false;
  return cores === 1 || Boolean(deviceMemory && deviceMemory <= 4 && cores <= 4);
}

/** One sample per renderer. Ignore gaps while paused, hidden or under a modal. */
export function createFrameSample() {
  let previous: number | null = null;
  let elapsed = 0;
  let frames = 0;
  let slow = 0;
  const duration = 5000;
  return {
    get done() {
      return elapsed >= duration;
    },
    suspend() {
      previous = null;
    },
    frame(now: number) {
      if (elapsed >= duration) return;
      if (previous !== null) {
        const gap = now - previous;
        elapsed += gap;
        frames++;
        if (gap > 74) slow++;
      }
      previous = now;
      if (elapsed >= duration) {
        return {
          phase: "sample",
          fps: Math.round((1000 * frames) / elapsed),
          slow_frame_percent: Math.round((100 * slow) / frames),
        };
      }
    },
  };
}
