import * as T from "three";
import { geo, paintEarth } from "./earth";
import { preferLite } from "./quality";
import { disposeScene } from "./dispose";

export function globe(frame, locations, failed) {
  const $ = (id) => frame.querySelector("#" + id),
    pane = $("globePane"),
    lite = preferLite(navigator),
    pi = Math.PI,
    V = () => new T.Vector3(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const gl = pane.querySelector("canvas");
  const renderer = new T.WebGLRenderer({
    canvas: gl,
    antialias: !lite,
    powerPreference: "low-power",
  });
  const mesh = (p, g, x, y, z, m) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const solid = (color) => new T.MeshBasicMaterial({ color });
  function canvas(w, h, paint) {
    let a = document.createElement("canvas");
    a.width = w;
    a.height = h;
    paint(a.getContext("2d"), w, h);
    let t = new T.CanvasTexture(a);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  const sky = new T.Scene(),
    root = new T.Group(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  sky.background = new T.Color(0x0c1022);
  camera.position.z = 6;
  sky.add(root);
  const map = canvas(1536, 768, (g, W, H) => {
    paintEarth(g, W, H, true);
    let data = g.getImageData(0, 0, W, H),
      pix = data.data;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let i = (y * W + x) * 4,
          land = pix[i + 1] > 110,
          grid = x % 64 < 2 || y % 64 < 2 ? 10 : 0;
        let v = land ? (x % 6 < 3 && y % 6 < 3 ? 1 : 0.7) : 0;
        pix[i] = 16 + 52 * v + grid;
        pix[i + 1] = 34 + 126 * v + grid;
        pix[i + 2] = 70 + 99 * v + grid;
      }
    g.putImageData(data, 0, 0);
  });
  mesh(root, new T.SphereGeometry(1, 64, 48), 0, 0, 0, new T.MeshBasicMaterial({ map }));
  mesh(
    sky,
    new T.SphereGeometry(1.006, 58, 36),
    0,
    0,
    0,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        "varying vec3 n; void main(){ n=normalMatrix*normal; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec3 n; void main(){float v=pow(1.-abs(normalize(n).z),3.); gl_FragColor=vec4(.32,.83,1.,.8*v);}",
    }),
  );

  const markers = locations.map(({ lon: x, lat: y }, i) => {
    let p = geo(x, y, 1.015);
    const dot = mesh(
      root,
      new T.SphereGeometry(i === 0 ? 0.032 : 0.021, 16, 12),
      ...p.toArray(),
      solid(i === 0 ? 0xffca78 : 0x82ffda),
    );
    if (!i) {
      const halo = mesh(
        root,
        new T.TorusGeometry(0.056, 0.005, 8, 38),
        ...p.toArray(),
        solid(0xffca78),
      );
      halo.lookAt(p.clone().multiplyScalar(2));
    }
    if (i !== 0) {
      let a = geo(locations[0].lon, locations[0].lat, 1.012),
        axis = a.clone().cross(p).normalize(),
        angle = a.angleTo(p);
      let path = new T.CatmullRomCurve3(
        Array.from({ length: 45 }, (_, i) =>
          a
            .clone()
            .applyAxisAngle(axis, (angle * i) / 44)
            .multiplyScalar(1 + 0.105 * Math.sin((pi * i) / 44)),
        ),
      );
      mesh(root, new T.TubeGeometry(path, 64, 0.003, 5, false), 0, 0, 0, solid(0x70dfc4));
    }
    return dot;
  });

  const hand = new Map(),
    dispose = new AbortController();
  let raf = 0,
    last = 0,
    yaw = -1.25,
    pitch = 0.32,
    zoomLevel = 0.91,
    goalY = yaw,
    goalP = pitch,
    goalZ = 0.99,
    spin = false,
    w,
    h,
    refresh = true;
  const listen = (name, fn) =>
    pane.addEventListener(name, fn, { signal: dispose.signal, passive: false });
  gl.addEventListener("webglcontextlost", failed, { signal: dispose.signal });
  const tags = Array.from(pane.querySelectorAll(".mapTag"), (d, i) => ({
    d,
    line: pane.querySelectorAll("path")[i],
  }));
  function focus(i) {
    if (i < 0) return;
    const { lon, lat } = locations[i];
    goalY = -pi / 2 - (lon * pi) / 180;
    goalY += Math.round((yaw - goalY) / (2 * pi)) * 2 * pi;
    goalP = (lat * pi) / 180;
    goalZ = i === 0 ? 0.97 : 1.09;
    spinning(false);
    markers.forEach((dot, j) => dot.scale.setScalar(j === i ? 1.4 : 1));
    refresh = true;
  }
  function size() {
    w = pane.clientWidth;
    h = pane.clientHeight;
    let scale = Math.min(devicePixelRatio, lite ? 1.15 : 1.65);
    renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    refresh = true;
  }
  function spinning(on) {
    spin = on;
    $("rotate").textContent = on ? "Stop spin" : "Spin";
  }
  function magnify(f) {
    goalZ = T.MathUtils.clamp(goalZ * f, 0.68, 2.9);
    refresh = true;
  }
  $("zin").onclick = () => magnify(1.23);
  $("zout").onclick = () => magnify(1 / 1.23);
  $("rotate").onclick = () => spinning(!spin);
  function dist() {
    let [a, b] = Array.from(hand.values());
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  listen("wheel", (e) => {
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.002));
  });
  listen("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    spinning(false);
    goalY = yaw;
    goalP = pitch;
    pane.setPointerCapture(e.pointerId);
    hand.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  listen("pointermove", (e) => {
    let v = hand.get(e.pointerId);
    if (!v) return;
    let a = hand.size === 2 ? dist() : 0;
    let dx = e.clientX - v.x,
      dy = e.clientY - v.y;
    v.x = e.clientX;
    v.y = e.clientY;
    if (a) magnify(dist() / a);
    else {
      goalY += (dx * 0.009) / zoomLevel;
      goalP = T.MathUtils.clamp(goalP + (dy * 0.009) / zoomLevel, -1.52, 1.52);
    }
    refresh = true;
  });
  for (let n of ["pointerup", "pointercancel", "lostpointercapture"])
    listen(n, (e) => hand.delete(e.pointerId));
  const observer = new ResizeObserver(size);
  observer.observe(pane);
  function draw(now) {
    raf = requestAnimationFrame(draw);
    if (document.hidden || now - last < 30) return;
    let dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if (spin) goalY += dt * 0.27;
    let delta =
      Math.abs(goalY - yaw) + Math.abs(goalP - pitch) + Math.abs(goalZ - zoomLevel);
    if (!refresh && !spin && delta < 0.0001) return;
    refresh = false;
    let a = reduced.matches ? 1 : 1 - Math.exp(-dt * (hand.size ? 17 : 5));
    yaw += (goalY - yaw) * a;
    pitch += (goalP - pitch) * a;
    zoomLevel += (goalZ - zoomLevel) * a;
    root.rotation.set(pitch, yaw, 0, "XYZ");
    let R = Math.min(w * 0.43, h * 0.382) * zoomLevel;
    camera.right = w / 2 / R;
    camera.left = -camera.right;
    camera.top = h / 2 / R;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.render(sky, camera);
    const clusters = [];
    tags.forEach(({ d, line }, i) => {
      let p = markers[i].getWorldPosition(V()),
        x = w * 0.5 + p.x * R,
        y = h * 0.5 - p.y * R;
      let hide = p.z < 0.06 || x < 3 || x > w - 3 || y < 4 || y > h - 4;
      d.hidden = hide;
      line.style.display = hide ? "none" : "";
      if (!hide) clusters.push({ d, line, i, x, y });
    });
    clusters.sort((a, b) => a.y - b.y);
    const rows = [[], []];
    for (const el of clusters) {
      let side = el.x < w * 0.49 ? 0 : 1;
      if (el.i === 0) side = 0;
      else if (locations[el.i].label === "Jakarta") side = 1;
      rows[side].push(el);
    }
    rows.forEach((items, side) => {
      // Keep the focused city first when the available height is limited.
      // Every company also remains available in the role list.
      let space = h - 8;
      const priority = (el) => (markers[el.i].scale.x > 1 ? 2 : el.i === 0 ? 1 : 0);
      for (const el of [...items].sort((a, b) => priority(b) - priority(a))) {
        const size = el.d.offsetHeight + 8;
        if (size > space) {
          el.d.hidden = true;
          el.line.style.display = "none";
        } else space -= size;
      }
      items = items.filter((el) => !el.d.hidden);
      let prev = 8;
      for (let el of items) {
        let height = el.d.offsetHeight;
        el.y2 = Math.max(prev, el.y - height * 0.5);
        prev = el.y2 + height + 9;
      }
      let bottom = h - 8;
      for (let el of items.reverse()) {
        let { d, line, x, y } = el;
        let height = d.offsetHeight;
        let top = Math.min(el.y2, bottom - height);
        bottom = top - 8;
        let width = d.offsetWidth,
          xx = side ? w - width - 8 : 8,
          edge = side ? xx : xx + width;
        d.style.transform = "translate(" + xx + "px," + top + "px)";
        line.setAttribute(
          "d",
          "M" + x + " " + y + " L" + edge + " " + (top + height / 2),
        );
      }
    });
  }

  size();
  raf = requestAnimationFrame(draw);
  return {
    focus,
    destroy() {
      cancelAnimationFrame(raf);
      observer.disconnect();
      dispose.abort();
      disposeScene(sky);
      renderer.dispose();
    },
  };
}
