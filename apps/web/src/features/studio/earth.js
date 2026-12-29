// Simplified Natural Earth 1:110m land polygons (public domain).
import land from "./land";
import { Vector3 } from "three";
export function paintEarth(g, W, H, sphere = true) {
  const xy = ([x, y]) => [((180 + x) * W) / 360, ((90 - y) * H) / 180];
  g.fillStyle = sphere ? "#103153" : "#11162e";
  g.fillRect(0, 0, W, H);
  g.fillStyle = sphere ? "#367f9c" : "#34476d";
  for (const shape of land) {
    g.beginPath();
    shape.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...xy(p)));
    g.closePath();
    g.fill();
  }
  g.strokeStyle = "#ffffff1a";
  g.lineWidth = 1;
  for (let j = 1; j < 12; j++) {
    g.beginPath();
    g.moveTo((j * W) / 12, 0);
    g.lineTo((j * W) / 12, H);
    g.stroke();
    g.beginPath();
    g.moveTo(0, (j * H) / 6);
    g.lineTo(W, (j * H) / 6);
    g.stroke();
  }
}
export function geo(lon, lat, r) {
  let a = (lon * Math.PI) / 180,
    b = (lat * Math.PI) / 180;
  return new Vector3(
    Math.cos(a) * Math.cos(b),
    Math.sin(b),
    -Math.sin(a) * Math.cos(b),
  ).multiplyScalar(r);
}
