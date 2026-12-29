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
