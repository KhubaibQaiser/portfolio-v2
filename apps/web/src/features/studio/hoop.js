// Room coordinates are in metres. Place the arcade target beside the window.
export const rim = { x: -8.15, y: 2.34, z: 5.94, radius: 0.83, thickness: 0.049 };
export function makeHoop({ world, group, box, ring, tube, solid, shadow }) {
  const stand = group(world, rim.x, 0, rim.z);
  const ink = 0x24243f,
    mint = solid(0x71efdc);
  shadow(stand, -1.04, 0.018, 0, 2.05, 2.53);
  box(stand, -1.09, 0.12, 0, 1.17, 0.23, 1.65, ink, 0.095);
  box(stand, -1.13, 1.41, 0, 0.15, 2.68, 0.18, ink, 0.045);
  box(stand, -1.03, 2.89, 0, 0.13, 1.59, 2.53, ink, 0.065);
  for (const z of [-1.15, 1.15]) box(stand, -0.95, 2.89, z, 0.03, 1.38, 0.03, mint);
  for (const y of [2.2, 3.58]) box(stand, -0.95, y, 0, 0.03, 0.03, 2.32, mint);
  for (const z of [-0.45, 0.45]) box(stand, -0.94, 2.78, z, 0.03, 0.73, 0.032, 0xfff7f0);
  box(stand, -0.94, 3.14, 0, 0.03, 0.035, 0.93, 0xfff7f0);
  box(stand, -0.89, rim.y, 0, 0.21, 0.105, 0.28, ink);
  ring(stand, 0, rim.y, 0, rim.radius, rim.thickness, solid(0xff7d56)).rotation.x =
    Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    for (const side of [-1, 1]) {
      const points = [0, 0.5, 1].map((f) => {
        const r = rim.radius - 0.29 * f;
        return [
          r * Math.cos(a + side * f * 0.56),
          rim.y - f * 0.67,
          r * Math.sin(a + side * f * 0.56),
        ];
      });
      tube(stand, points, 0.012, 0xd2cef9);
    }
  }
  ring(stand, 0, rim.y - 0.67, 0, 0.54, 0.015, 0xd2cef9).rotation.x = Math.PI / 2;
  return stand;
}
